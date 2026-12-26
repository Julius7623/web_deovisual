// Foto & video karya Deo Visual di Cloudflare D1 + Edge Cache (hemat kuota Free Tier)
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
const no = (s, message) => reply({ ok: false, message }, s);
const clean = (v, n) =>
  String(v || '')
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\ufeff<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n);

const MAX_WORKS = 200;
const MAX_FULL = 950000;
const MAX_THUMB = 300000;
const MAX_JSON_BODY = 16384;
const edge = () => (typeof caches !== 'undefined' && caches.default ? caches.default : null);

function cacheKey(origin, path) {
  return new Request(origin + path, { method: 'GET' });
}

async function purgeCache(origin, paths) {
  const c = edge();
  if (!c) return;
  await Promise.all(paths.map((p) => c.delete(cacheKey(origin, p)).catch(() => false)));
}

let ready = false;
async function setup(env) {
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS works (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, category TEXT NOT NULL, full BLOB NOT NULL, thumb BLOB NOT NULL, pos INTEGER NOT NULL DEFAULT 0, video TEXT, inall INTEGER NOT NULL DEFAULT 1)').run();
  await env.DB.prepare('ALTER TABLE works ADD COLUMN pos INTEGER NOT NULL DEFAULT 0').run().catch(() => {});
  await env.DB.prepare('ALTER TABLE works ADD COLUMN video TEXT').run().catch(() => {});
  await env.DB.prepare('ALTER TABLE works ADD COLUMN inall INTEGER NOT NULL DEFAULT 1').run().catch(() => {});
  await env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_works_order ON works (pos DESC, id DESC)').run().catch(() => {});
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS flags (name TEXT PRIMARY KEY)').run();
  if (await env.DB.prepare("SELECT 1 FROM flags WHERE name = 'seeded'").first()) return;
  const get = async (p) => {
    const r = await env.ASSETS.fetch(new Request('https://a.local' + p));
    if (!r.ok) throw new Error('aset ' + p);
    return r;
  };
  const { items = [] } = await (await get('/content/portfolio.json')).json();
  const stmts = [env.DB.prepare("INSERT INTO flags (name) VALUES ('seeded')")];
  for (const [i, w] of items.entries()) {
    const full = await (await get(w.image)).arrayBuffer();
    const thumb = await (await get(w.thumb2 || w.thumb || w.image)).arrayBuffer();
    stmts.push(
      env.DB.prepare('INSERT INTO works (title, category, full, thumb, pos) VALUES (?, ?, ?, ?, ?)')
        .bind(w.title, w.category, full, thumb, -i - 1)
    );
  }
  await env.DB.batch(stmts).catch((e) => {
    if (!/UNIQUE/i.test(e.message)) throw e;
  });
}

async function ensureTable(env) {
  if (ready) return;
  await setup(env);
  ready = true;
}

// Fast-path: 1 batch D1 untuk cek seeded + ambil daftar karya tanpa DDL berulang tiap cold start
async function fetchWorksRows(env) {
  if (ready) {
    const r = await env.DB.prepare('SELECT id, title, category, video, inall FROM works ORDER BY pos DESC, id DESC').all();
    return r.results;
  }
  try {
    const [wRes, fRes] = await env.DB.batch([
      env.DB.prepare('SELECT id, title, category, video, inall FROM works ORDER BY pos DESC, id DESC'),
      env.DB.prepare("SELECT 1 AS ok FROM flags WHERE name = 'seeded'"),
    ]);
    if (fRes.results && fRes.results.length) {
      ready = true;
      return wRes.results;
    }
  } catch {
    // tabel/kolom belum ada -> jalankan migrasi satu kali
  }
  await ensureTable(env);
  const r = await env.DB.prepare('SELECT id, title, category, video, inall FROM works ORDER BY pos DESC, id DESC').all();
  return r.results;
}

async function webp(f, max) {
  if (!f || typeof f.arrayBuffer !== 'function' || f.size === 0 || f.size > max) return null;
  const b = await f.arrayBuffer();
  if (b.byteLength < 12 || b.byteLength > max) return null;
  const t = new TextDecoder().decode(b.slice(0, 12));
  return t.startsWith('RIFF') && t.endsWith('WEBP') ? b : null;
}

function isJpeg(buf) {
  const u = new Uint8Array(buf);
  return u.length > 3 && u[0] === 0xff && u[1] === 0xd8 && u[2] === 0xff;
}

function detectMime(bytes) {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

const ytId = (u) =>
  (String(u || '').match(/(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/) || [])[1];

async function cover(id) {
  for (const name of ['maxresdefault', 'mqdefault']) {
    try {
      const r = await fetch(`https://i.ytimg.com/vi/${id}/${name}.jpg`, {
        signal: AbortSignal.timeout(5000),
      });
      if (!r.ok) continue;
      const ct = r.headers.get('content-type') || '';
      if (!ct.includes('image/jpeg')) continue;
      const b = await r.arrayBuffer();
      if (b.byteLength > 0 && b.byteLength < 900000 && isJpeg(b)) return b;
    } catch {
      // timeout atau jaringan gagal -> coba resolusi fallback
    }
  }
  return null;
}

async function weakEtag(str) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)));
  return 'W/"' + [...h.slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('') + '"';
}

export async function listWorks(req, url, env, ctx) {
  const isAuth = req.headers.has('authorization');
  const c = !isAuth ? edge() : null;
  const key = c ? cacheKey(url.origin, '/api/works') : null;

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

  const rows = await fetchWorksRows(env);
  const body = JSON.stringify({
    seeded: true,
    items: rows.map((w) => ({
      ...w,
      video: w.video ? 'https://youtu.be/' + w.video : '',
      image: `/api/works/${w.id}/full`,
      thumb: `/api/works/${w.id}/thumb`,
    })),
  });

  if (isAuth) {
    return new Response(body, {
      status: 200,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...SEC_HEADERS },
    });
  }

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

export async function photo(req, url, env, ctx, id, size) {
  if (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647) return no(400, 'ID tidak valid.');
  const etag = `"w-${id}-${size}"`;
  const cc = 'public, max-age=31536000, immutable';
  if (req.headers.get('if-none-match') === etag) {
    return new Response(null, { status: 304, headers: { etag, 'cache-control': cc, ...SEC_HEADERS } });
  }

  const c = edge();
  const key = c ? cacheKey(url.origin, `/api/works/${id}/${size}`) : null;
  if (c) {
    const hit = await c.match(key);
    if (hit) return hit;
  }

  const col = size === 'full' ? 'full' : 'thumb';
  const r = await env.DB.prepare(`SELECT ${col} AS img FROM works WHERE id = ?`).bind(id).first();
  if (!r || !r.img) return no(404, 'Foto tidak ditemukan.');
  const bytes = new Uint8Array(r.img);
  const mime = detectMime(bytes);
  if (!mime) return no(415, 'Format media tidak valid.');

  const res = new Response(bytes, {
    status: 200,
    headers: {
      'content-type': mime,
      'cache-control': cc,
      etag,
      ...SEC_HEADERS,
    },
  });
  if (c && ctx) ctx.waitUntil(c.put(key, res.clone()));
  return res;
}

async function readJsonBody(req, maxBytes) {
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

// hanya dipanggil setelah kata sandi admin & origin dicek
export async function adminWorks(req, url, env, ctx, id) {
  await ensureTable(env);
  if (id != null && (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647)) {
    return no(400, 'ID tidak valid.');
  }

  if (!id && req.method === 'POST') {
    if (Number(req.headers.get('content-length') || 0) > 1400000) return no(413, 'File terlalu besar.');
    const ct = req.headers.get('content-type') || '';
    if (!ct.includes('multipart/form-data')) return no(415, 'Format unggahan tidak didukung.');
    const f = await req.formData();
    const title = clean(f.get('title'), 60);
    const category = clean(f.get('category'), 30);
    const link = f.get('video');
    let video = null;
    let pic = null;
    if (link) {
      video = ytId(link);
      if (!video) return no(400, 'Link YouTube tidak dikenali.');
      pic = await cover(video);
      if (!pic) return no(400, 'Video tidak ditemukan. Pastikan videonya publik atau tidak publik (unlisted).');
    }
    const full = pic || (await webp(f.get('full'), MAX_FULL));
    const thumb = pic || (await webp(f.get('thumb'), MAX_THUMB));
    if (!title || !category) return no(400, 'Nama dan kategori wajib diisi.');
    if (!full || !thumb) return no(400, 'File foto tidak bisa dipakai.');
    const c = await env.DB.prepare('SELECT COUNT(*) AS n FROM works').first();
    if (c.n >= MAX_WORKS) return no(409, `Sudah ${MAX_WORKS} foto. Hapus beberapa dulu.`);
    await env.DB.prepare(
      'INSERT INTO works (title, category, full, thumb, video, pos) VALUES (?, ?, ?, ?, ?, (SELECT COALESCE(MAX(pos),0)+1 FROM works))'
    )
      .bind(title, category, full, thumb, video)
      .run();
    if (ctx) ctx.waitUntil(purgeCache(url.origin, ['/api/works']));
    return reply({ ok: true }, 201);
  }

  // urutan baru hasil geser + filter tab "Semua"
  if (!id && req.method === 'PATCH') {
    const parsed = await readJsonBody(req, MAX_JSON_BODY);
    if (parsed.err) return parsed.err;
    const b = parsed.data;
    const ids = (a) =>
      Array.isArray(a)
        ? [...new Set(a)].filter((v) => Number.isSafeInteger(v) && v > 0 && v <= 2147483647).slice(0, MAX_WORKS)
        : [];
    const order = ids(b.order);
    const all = ids(b.all);
    if (!order.length) return no(400, 'Urutan kosong.');
    await env.DB.prepare(
      `UPDATE works SET pos = CASE id ${order.map((v, n) => `WHEN ${v} THEN ${order.length - n}`).join(' ')} ELSE pos END, inall = CASE WHEN id IN (${all.join(',') || 0}) THEN 1 ELSE 0 END WHERE id IN (${order.join(',')})`
    ).run();
    if (ctx) ctx.waitUntil(purgeCache(url.origin, ['/api/works']));
    return reply({ ok: true });
  }

  if (id && req.method === 'PATCH') {
    const parsed = await readJsonBody(req, 2048);
    if (parsed.err) return parsed.err;
    const b = parsed.data;
    if (b.front) {
      const r = await env.DB.prepare('UPDATE works SET pos = (SELECT COALESCE(MAX(pos),0)+1 FROM works) WHERE id = ?').bind(id).run();
      if (!r.meta.changes) return no(404, 'Karya tidak ditemukan.');
    } else {
      const title = clean(b.title, 60);
      const category = clean(b.category, 30);
      if (!title || !category) return no(400, 'Nama dan kategori wajib diisi.');
      const r = await env.DB.prepare('UPDATE works SET title = ?, category = ? WHERE id = ?').bind(title, category, id).run();
      if (!r.meta.changes) return no(404, 'Karya tidak ditemukan.');
    }
    if (ctx) ctx.waitUntil(purgeCache(url.origin, ['/api/works']));
    return reply({ ok: true });
  }

  if (id && req.method === 'DELETE') {
    const r = await env.DB.prepare('DELETE FROM works WHERE id = ?').bind(id).run();
    if (!r.meta.changes) return no(404, 'Karya tidak ditemukan.');
    if (ctx) ctx.waitUntil(purgeCache(url.origin, ['/api/works', `/api/works/${id}/full`, `/api/works/${id}/thumb`]));
    return reply({ ok: true });
  }

  return no(405, 'Metode tidak didukung.');
}
