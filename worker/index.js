import { listWorks, photo, adminWorks } from './works.js';
import { publicAvailability, adminAvailability, publicPackages, adminPackages } from './manage.js';
// Deo Visual: API ulasan & karya (Cloudflare Worker + D1 + Edge Cache hemat kuota Free Tier).
const LIMIT = { nameMin: 2, nameMax: 40, textMin: 10, textMax: 500, perIpPerDay: 2, perHour: 20, body: 4096 };
const URLISH = /https?:\/\/|www\.|[a-z0-9]\.(com|net|org|id|io|xyz|ru|cn|top|info|biz|me|co|ly|gg|link)\b/i;

// buang karakter kontrol & pembalik arah teks (bidi spoofing), rapikan spasi
const strip = (s) =>
  String(s ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u2028\u2029\u202A-\u202E\u2060-\u2069\uFEFF]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

const BASE = {
  'content-type': 'application/json; charset=utf-8',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'cross-origin-resource-policy': 'same-origin',
  'x-frame-options': 'DENY',
  'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
};
const json = (data, status = 200, cache = 'no-store', extra = {}) =>
  new Response(JSON.stringify(data), { status, headers: { ...BASE, 'cache-control': cache, ...extra } });
const fail = (status, message, extra = {}) => json({ ok: false, message }, status, 'no-store', extra);

const edge = () => (typeof caches !== 'undefined' && caches.default ? caches.default : null);
const revCacheKey = (origin) => new Request(origin + '/api/reviews?limit=6', { method: 'GET' });
async function purgeReviewsCache(origin) {
  const c = edge();
  if (c) await c.delete(revCacheKey(origin)).catch(() => false);
}

async function sha256(s) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
}
async function weakEtag(s) {
  const h = await sha256(s);
  return 'W/"' + [...h.slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('') + '"';
}
async function ipHash(ip, salt) {
  const h = await sha256(`${salt || 'deovisual'}|${ip}`);
  return [...h.slice(0, 12)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// cek origin ketat pada semua operasi tulis (anti-CSRF lintas situs)
function checkSameOrigin(req, url) {
  if (req.headers.get('origin') !== url.origin) return fail(403, 'Permintaan ditolak.');
  const sfs = req.headers.get('sec-fetch-site');
  if (sfs && sfs !== 'same-origin' && sfs !== 'none') return fail(403, 'Permintaan ditolak.');
  return null;
}

// bandingkan token constant-time
async function isAdmin(given, env) {
  const secret = String(env.ADMIN_TOKEN || '').trim();
  if (!secret || secret.length < 16) return null;
  const [a, b] = await Promise.all([sha256(given), sha256(secret)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

// lindungi endpoint admin: tolak scanner tanpa Bearer SEBELUM menyentuh D1 (hemat kuota!)
let authReady = false;
async function ensureAuthTable(env) {
  if (authReady) return;
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS auth_fail (ip TEXT NOT NULL, at INTEGER NOT NULL)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_auth_fail_ip ON auth_fail (ip, at)'),
  ]);
  authReady = true;
}

async function guard(req, url, env) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const blocked = checkSameOrigin(req, url);
    if (blocked) return blocked;
  }
  const secret = String(env.ADMIN_TOKEN || '').trim();
  if (!secret || secret.length < 16) return fail(503, 'ADMIN_TOKEN belum diatur.');

  const authHeader = req.headers.get('authorization') || '';
  if (!/^Bearer\s+\S+/i.test(authHeader)) return fail(401, 'Kata sandi diperlukan.');
  const given = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (given.length > 256) return fail(401, 'Kata sandi salah.');

  const now = Math.floor(Date.now() / 1000);
  const ip = await ipHash(req.headers.get('cf-connecting-ip') || 'unknown', env.IP_SALT);

  // cek lockout dulu sebelum terima token, hemat query dengan lazy table create
  let f;
  try {
    f = await env.DB.prepare('SELECT COUNT(*) AS n FROM auth_fail WHERE ip = ? AND at > ?').bind(ip, now - 900).first();
    authReady = true;
  } catch {
    await ensureAuthTable(env);
    f = { n: 0 };
  }
  if (f && f.n >= 8) return fail(429, 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.', { 'retry-after': '900' });

  const ok = await isAdmin(given, env);
  if (ok) return null;

  await ensureAuthTable(env);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM auth_fail WHERE at <= ?').bind(now - 900),
    env.DB.prepare('INSERT INTO auth_fail (ip, at) VALUES (?, ?)').bind(ip, now),
  ]);
  return fail(401, 'Kata sandi salah.');
}

const int = (v, def, min, max) => Math.min(max, Math.max(min, Number.isFinite(+v) ? Math.trunc(+v) : def));

async function listPublic(req, url, env, ctx) {
  const limit = int(url.searchParams.get('limit'), 6, 1, 20);
  const offset = int(url.searchParams.get('offset'), 0, 0, 2000);
  const cacheable = offset === 0 && limit === 6;
  const c = cacheable ? edge() : null;
  const key = c ? revCacheKey(url.origin) : null;

  if (c) {
    const hit = await c.match(key);
    if (hit) {
      const etag = hit.headers.get('etag');
      if (etag && req.headers.get('if-none-match') === etag) {
        return new Response(null, { status: 304, headers: { etag, 'cache-control': hit.headers.get('cache-control') || '', ...BASE } });
      }
      return hit;
    }
  }

  // 1 batch round-trip D1 alih-alih 2 query berurutan
  const [statRes, rowsRes] = await env.DB.batch([
    env.DB.prepare("SELECT COUNT(*) AS n, COALESCE(AVG(rating),0) AS avg FROM reviews WHERE status='approved'"),
    env.DB.prepare(
      "SELECT id, name, rating, text, created_at FROM reviews WHERE status='approved' ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?"
    ).bind(limit, offset),
  ]);
  const stat = (statRes.results && statRes.results[0]) || { n: 0, avg: 0 };
  const payload = JSON.stringify({
    count: stat.n,
    avg: Math.round(stat.avg * 10) / 10,
    items: (rowsRes.results || []).map((r) => ({ id: r.id, name: r.name, rating: r.rating, text: r.text, date: r.created_at })),
  });
  const etag = await weakEtag(payload);
  const cc = cacheable ? 'public, max-age=60, s-maxage=300, stale-while-revalidate=600' : 'public, max-age=30';

  if (req.headers.get('if-none-match') === etag) {
    return new Response(null, { status: 304, headers: { etag, 'cache-control': cc, ...BASE } });
  }
  const res = new Response(payload, { status: 200, headers: { ...BASE, 'cache-control': cc, etag } });
  if (c && ctx) ctx.waitUntil(c.put(key, res.clone()));
  return res;
}

async function readJson(req, maxBytes) {
  if (!(req.headers.get('content-type') || '').includes('application/json')) return { err: fail(415, 'Format tidak didukung.') };
  const len = Number(req.headers.get('content-length') || 0);
  if (len > maxBytes) return { err: fail(413, 'Data terlalu panjang.') };
  const raw = await req.text();
  if (raw.length > maxBytes) return { err: fail(413, 'Data terlalu panjang.') };
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { err: fail(400, 'Data tidak valid.') };
    return { data };
  } catch {
    return { err: fail(400, 'Data tidak valid.') };
  }
}

async function submit(req, url, env) {
  const blocked = checkSameOrigin(req, url);
  if (blocked) return blocked;
  const parsed = await readJson(req, LIMIT.body);
  if (parsed.err) return parsed.err;
  const b = parsed.data;
  if (b.website) return json({ ok: true, status: 'pending' }, 201); // honeypot

  const name = strip(b.name);
  const text = strip(b.text);
  const rating = b.rating;
  if (name.length < LIMIT.nameMin || name.length > LIMIT.nameMax) return fail(400, 'Nama harus 2 sampai 40 karakter.');
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return fail(400, 'Pilih 1 sampai 5 bintang.');
  if (text.length < LIMIT.textMin || text.length > LIMIT.textMax) return fail(400, 'Ulasan harus 10 sampai 500 karakter.');
  if (URLISH.test(name) || URLISH.test(text)) return fail(400, 'Tautan tidak diperbolehkan di dalam ulasan.');

  const now = Math.floor(Date.now() / 1000);
  const hash = await ipHash(req.headers.get('cf-connecting-ip') || 'unknown', env.IP_SALT);

  // 1 batch round-trip untuk cek kedua batas rate-limit sekaligus
  const [mineRes, allRes] = await env.DB.batch([
    env.DB.prepare('SELECT COUNT(*) AS n FROM reviews WHERE ip_hash = ? AND created_at > ?').bind(hash, now - 86400),
    env.DB.prepare('SELECT COUNT(*) AS n FROM reviews WHERE created_at > ?').bind(now - 3600),
  ]);
  const mine = (mineRes.results && mineRes.results[0]) || { n: 0 };
  const all = (allRes.results && allRes.results[0]) || { n: 0 };
  if (mine.n >= LIMIT.perIpPerDay) return fail(429, 'Kamu sudah mengirim ulasan hari ini. Coba lagi besok.');
  if (all.n >= LIMIT.perHour) return fail(429, 'Sedang ramai. Coba lagi beberapa saat lagi.');

  await env.DB.prepare("INSERT INTO reviews (name, rating, text, status, created_at, ip_hash) VALUES (?, ?, ?, 'pending', ?, ?)")
    .bind(name, rating, text, now, hash)
    .run();
  return json({ ok: true, status: 'pending' }, 201);
}

const STATUSES = ['pending', 'approved', 'hidden'];
async function adminList(url, env) {
  const st = url.searchParams.get('status') || 'pending';
  if (st !== 'all' && !STATUSES.includes(st)) return fail(400, 'Status tidak dikenal.');
  const q = `SELECT id, name, rating, text, status, created_at FROM reviews ${st === 'all' ? '' : 'WHERE status = ?'} ORDER BY created_at DESC, id DESC LIMIT 100`;
  const [rowsRes, countRes] = await env.DB.batch([
    env.DB.prepare(q).bind(...(st === 'all' ? [] : [st])),
    env.DB.prepare('SELECT status, COUNT(*) AS n FROM reviews GROUP BY status'),
  ]);
  const counts = { pending: 0, approved: 0, hidden: 0 };
  for (const r of countRes.results || []) counts[r.status] = r.n;
  return json({ counts, items: rowsRes.results || [] });
}
async function adminSet(req, url, env, ctx, id) {
  if (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647) return fail(400, 'ID tidak valid.');
  const parsed = await readJson(req, 512);
  if (parsed.err) return parsed.err;
  const b = parsed.data;
  if (!STATUSES.includes(b.status)) return fail(400, 'Status tidak dikenal.');
  const r = await env.DB.prepare('UPDATE reviews SET status = ? WHERE id = ?').bind(b.status, id).run();
  if (!r.meta.changes) return fail(404, 'Ulasan tidak ditemukan.');
  if (ctx) ctx.waitUntil(purgeReviewsCache(url.origin));
  return json({ ok: true });
}
async function adminDelete(url, env, ctx, id) {
  if (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647) return fail(400, 'ID tidak valid.');
  const r = await env.DB.prepare('DELETE FROM reviews WHERE id = ?').bind(id).run();
  if (!r.meta.changes) return fail(404, 'Ulasan tidak ditemukan.');
  if (ctx) ctx.waitUntil(purgeReviewsCache(url.origin));
  return json({ ok: true });
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    if (!path.startsWith('/api/')) return env.ASSETS.fetch(req);
    const isRead = req.method === 'GET' || req.method === 'HEAD';
    try {
      if (path === '/api/reviews') {
        if (isRead) {
          const res = await listPublic(req, url, env, ctx);
          return req.method === 'HEAD' ? new Response(null, { status: res.status, headers: res.headers }) : res;
        }
        if (req.method === 'POST') return await submit(req, url, env);
        return fail(405, 'Metode tidak didukung.', { allow: 'GET, HEAD, POST' });
      }
      if (path === '/api/works') {
        if (isRead) {
          const authHeader = req.headers.get('authorization') || '';
          const given = /^Bearer\s+\S+/i.test(authHeader) ? authHeader.replace(/^Bearer\s+/i, '').trim() : '';
          const bypass = given.length > 0 && given.length <= 256 && (await isAdmin(given, env)) === true;
          const res = await listWorks(req, url, env, ctx, bypass);
          return req.method === 'HEAD' ? new Response(null, { status: res.status, headers: res.headers }) : res;
        }
        return fail(405, 'Metode tidak didukung.', { allow: 'GET, HEAD' });
      }
      const pic = path.match(/^\/api\/works\/(\d+)\/(full|thumb)$/);
      if (pic) {
        if (isRead) {
          const res = await photo(req, url, env, ctx, Number(pic[1]), pic[2]);
          return req.method === 'HEAD' ? new Response(null, { status: res.status, headers: res.headers }) : res;
        }
        return fail(405, 'Metode tidak didukung.', { allow: 'GET, HEAD' });
      }
      if (path === '/api/availability') {
        if (isRead) {
          const res = await publicAvailability(req, url, env, ctx);
          return req.method === 'HEAD' ? new Response(null, { status: res.status, headers: res.headers }) : res;
        }
        return fail(405, 'Metode tidak didukung.', { allow: 'GET, HEAD' });
      }
      if (path === '/api/packages') {
        if (isRead) {
          const res = await publicPackages(req, url, env, ctx);
          return req.method === 'HEAD' ? new Response(null, { status: res.status, headers: res.headers }) : res;
        }
        return fail(405, 'Metode tidak didukung.', { allow: 'GET, HEAD' });
      }
      const avm = path.match(/^\/api\/admin\/availability(?:\/(\d{4}-\d{2}-\d{2}))?$/);
      if (avm) {
        const denied = await guard(req, url, env);
        if (denied) return denied;
        return await adminAvailability(req, url, env, ctx, avm[1] || null);
      }
      if (path === '/api/admin/packages') {
        const denied = await guard(req, url, env);
        if (denied) return denied;
        return await adminPackages(req, url, env);
      }
      const wm = path.match(/^\/api\/admin\/works(?:\/(\d+))?$/);
      if (wm) {
        const denied = await guard(req, url, env);
        if (denied) return denied;
        return await adminWorks(req, url, env, ctx, wm[1] ? Number(wm[1]) : null);
      }
      const m = path.match(/^\/api\/admin\/reviews(?:\/(\d+))?$/);
      if (m) {
        const denied = await guard(req, url, env);
        if (denied) return denied;
        const id = m[1] ? Number(m[1]) : null;
        if (!id && req.method === 'GET') return await adminList(url, env);
        if (id && req.method === 'PATCH') return await adminSet(req, url, env, ctx, id);
        if (id && req.method === 'DELETE') return await adminDelete(url, env, ctx, id);
        return fail(405, 'Metode tidak didukung.', { allow: id ? 'PATCH, DELETE' : 'GET' });
      }
      return fail(404, 'Tidak ditemukan.');
    } catch (e) {
      console.error('api error', e && e.message);
      return fail(500, 'Terjadi kesalahan. Coba lagi nanti.');
    }
  },
};
