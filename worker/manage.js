// Deo Visual: API jadwal penuh (availability) & harga/promo (Cloudflare D1 + Edge Cache)
const SEC_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'cross-origin-resource-policy': 'same-origin',
  'x-frame-options': 'DENY',
  'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
};
const reply = (d, s = 200, extra = {}) =>
  new Response(JSON.stringify(d), {
    status: s,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...SEC_HEADERS, ...extra },
  });
const no = (s, message, extra = {}) => reply({ ok: false, message }, s, extra);
const clean = (v, n) =>
  String(v ?? '')
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\ufeff<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n);

const edge = () => (typeof caches !== 'undefined' && caches.default ? caches.default : null);
const cacheKey = (origin, path) => new Request(origin + path, { method: 'GET' });
async function purge(origin, paths) {
  const c = edge();
  if (!c) return;
  await Promise.all(paths.map((p) => c.delete(cacheKey(origin, p)).catch(() => false)));
}
async function weakEtag(str) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)));
  return 'W/"' + [...h.slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('') + '"';
}
const todayBali = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);

function validDay(s) {
  const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const y = +m[1], mo = +m[2], d = +m[3];
  if (y < 2024 || y > 2035 || mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

let availReady = false;
async function ensureAvail(env) {
  if (availReady) return;
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS booked_dates (day TEXT PRIMARY KEY, note TEXT NOT NULL DEFAULT '')").run();
  availReady = true;
}

let kvReady = false;
async function ensureKv(env) {
  if (kvReady) return;
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)').run();
  kvReady = true;
}

async function readJson(req, maxBytes) {
  if (!(req.headers.get('content-type') || '').includes('application/json')) return { err: no(415, 'Format tidak didukung.') };
  const len = Number(req.headers.get('content-length') || 0);
  if (len > maxBytes) return { err: no(413, 'Data terlalu besar.') };
  const raw = await req.text();
  if (raw.length > maxBytes) return { err: no(413, 'Data terlalu besar.') };
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { err: no(400, 'Data tidak valid.') };
    return { data };
  } catch {
    return { err: no(400, 'Data tidak valid.') };
  }
}

// ---------- Availability (Tanggal Penuh) ----------
export async function publicAvailability(req, url, env, ctx) {
  const c = edge();
  const key = c ? cacheKey(url.origin, '/api/availability') : null;
  if (c) {
    const hit = await c.match(key);
    if (hit) {
      const etag = hit.headers.get('etag');
      if (etag && req.headers.get('if-none-match') === etag) {
        return new Response(null, { status: 304, headers: { etag, 'cache-control': hit.headers.get('cache-control') || '', ...SEC_HEADERS } });
      }
      return hit;
    }
  }
  let rows = [];
  try {
    const r = await env.DB.prepare('SELECT day FROM booked_dates WHERE day >= ? ORDER BY day ASC LIMIT 120').bind(todayBali()).all();
    rows = r.results || [];
    availReady = true;
  } catch {
    await ensureAvail(env);
  }
  const body = JSON.stringify({ dates: rows.map((r) => r.day) });
  const etag = await weakEtag(body);
  const cc = 'public, max-age=60, s-maxage=300, stale-while-revalidate=600';
  if (req.headers.get('if-none-match') === etag) {
    return new Response(null, { status: 304, headers: { etag, 'cache-control': cc, ...SEC_HEADERS } });
  }
  const res = new Response(body, {
    status: 200,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cc, etag, ...SEC_HEADERS },
  });
  if (c && ctx) ctx.waitUntil(c.put(key, res.clone()));
  return res;
}

export async function adminAvailability(req, url, env, ctx, dayParam) {
  await ensureAvail(env);
  if (!dayParam && req.method === 'GET') {
    const r = await env.DB.prepare('SELECT day, note FROM booked_dates ORDER BY day ASC LIMIT 200').all();
    return reply({ today: todayBali(), items: r.results || [] });
  }
  if (!dayParam && req.method === 'POST') {
    const parsed = await readJson(req, 1024);
    if (parsed.err) return parsed.err;
    const day = String(parsed.data.day || '').trim();
    const note = clean(parsed.data.note, 60);
    if (!validDay(day)) return no(400, 'Tanggal tidak valid.');
    const cnt = await env.DB.prepare('SELECT COUNT(*) AS n FROM booked_dates').first();
    if (cnt && cnt.n >= 200) return no(409, 'Daftar tanggal penuh sudah mencapai batas.');
    await env.DB.prepare(
      'INSERT INTO booked_dates (day, note) VALUES (?, ?) ON CONFLICT(day) DO UPDATE SET note = excluded.note'
    ).bind(day, note).run();
    await purge(url.origin, ['/api/availability']);
    return reply({ ok: true, day, note }, 201);
  }
  if (dayParam && req.method === 'DELETE') {
    if (!validDay(dayParam)) return no(400, 'Tanggal tidak valid.');
    const r = await env.DB.prepare('DELETE FROM booked_dates WHERE day = ?').bind(dayParam).run();
    if (!r.meta.changes) return no(404, 'Tanggal tidak ditemukan.');
    await purge(url.origin, ['/api/availability']);
    return reply({ ok: true });
  }
  return no(405, 'Metode tidak didukung.', { allow: dayParam ? 'DELETE' : 'GET, POST' });
}

// ---------- Packages & Promo (Harga dinamis di D1 dengan fallback statis) ----------
function sanitizePackages(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.items) || !raw.items.length || raw.items.length > 20) return null;
  const note = clean(raw.note, 180);
  const items = [];
  for (const it of raw.items) {
    if (!it || typeof it !== 'object') return null;
    const title = clean(it.title, 60);
    const subtitle = clean(it.subtitle, 120);
    const cols = Array.isArray(it.columns) ? it.columns.map((c) => clean(c, 30)).filter(Boolean).slice(0, 6) : [];
    const vs = Array.isArray(it.variants) ? it.variants.slice(0, 12) : [];
    if (!title || !cols.length || !vs.length) return null;
    const variants = [];
    for (const v of vs) {
      if (!v || typeof v !== 'object' || !Array.isArray(v.rows) || !v.rows.length || v.rows.length > 20) return null;
      const rows = [];
      for (const r of v.rows) {
        if (!r || typeof r !== 'object' || !Array.isArray(r.values) || r.values.length !== cols.length) return null;
        const label = clean(r.label, 40);
        const values = r.values.map((val) => clean(typeof val === 'string' ? val : (val && val.harga) || '', 30));
        if (!label || values.some((x) => !x)) return null;
        rows.push({ label, values });
      }
      variants.push({ name: clean(v.name, 50), rows });
    }
    const obj = { title, subtitle, columns: cols, tabs: Boolean(it.tabs), variants };
    const itemNote = clean(it.note, 160);
    if (itemNote) obj.note = itemNote;
    items.push(obj);
  }
  return { note, items };
}

export async function publicPackages(req, url, env, ctx) {
  const c = edge();
  const key = c ? cacheKey(url.origin, '/api/packages') : null;
  if (c) {
    const hit = await c.match(key);
    if (hit) {
      const etag = hit.headers.get('etag');
      if (etag && req.headers.get('if-none-match') === etag) {
        return new Response(null, { status: 304, headers: { etag, 'cache-control': hit.headers.get('cache-control') || '', ...SEC_HEADERS } });
      }
      return hit;
    }
  }
  let row = null;
  try {
    row = await env.DB.prepare("SELECT v FROM kv WHERE k = 'packages'").first();
    kvReady = true;
  } catch {
    await ensureKv(env);
  }
  let payload = { custom: false };
  if (row && row.v) {
    try {
      const parsed = JSON.parse(row.v);
      if (parsed && Array.isArray(parsed.items)) payload = { custom: true, ...parsed };
    } catch { /* fallback ke packages.json */ }
  }
  const body = JSON.stringify(payload);
  const etag = await weakEtag(body);
  const cc = 'public, max-age=60, s-maxage=300, stale-while-revalidate=600';
  if (req.headers.get('if-none-match') === etag) {
    return new Response(null, { status: 304, headers: { etag, 'cache-control': cc, ...SEC_HEADERS } });
  }
  const res = new Response(body, {
    status: 200,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': cc, etag, ...SEC_HEADERS },
  });
  if (c && ctx) ctx.waitUntil(c.put(key, res.clone()));
  return res;
}

export async function adminPackages(req, url, env) {
  await ensureKv(env);
  if (req.method === 'GET') {
    const row = await env.DB.prepare("SELECT v FROM kv WHERE k = 'packages'").first();
    if (row && row.v) {
      try {
        const parsed = JSON.parse(row.v);
        if (parsed && Array.isArray(parsed.items)) return reply({ custom: true, data: parsed });
      } catch { /* ignore */ }
    }
    return reply({ custom: false, data: null });
  }
  if (req.method === 'PUT') {
    const parsed = await readJson(req, 32768);
    if (parsed.err) return parsed.err;
    const cleanPkg = sanitizePackages(parsed.data);
    if (!cleanPkg) return no(400, 'Format harga tidak valid. Pastikan semua kolom terisi.');
    await env.DB.prepare("INSERT INTO kv (k, v) VALUES ('packages', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v")
      .bind(JSON.stringify(cleanPkg))
      .run();
    await purge(url.origin, ['/api/packages']);
    return reply({ ok: true, data: cleanPkg });
  }
  if (req.method === 'DELETE') {
    await env.DB.prepare("DELETE FROM kv WHERE k = 'packages'").run();
    await purge(url.origin, ['/api/packages']);
    return reply({ ok: true });
  }
  return no(405, 'Metode tidak didukung.', { allow: 'GET, PUT, DELETE' });
}
