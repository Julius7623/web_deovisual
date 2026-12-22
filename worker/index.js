import { listWorks, photo, adminWorks } from './works.js';
// Deo Visual: API ulasan (Cloudflare Worker + D1). Semua file web lain disajikan sebagai static assets.
const LIMIT = { nameMin: 2, nameMax: 40, textMin: 10, textMax: 500, perIpPerDay: 2, perHour: 20, body: 4096 };
const URLISH = /https?:\/\/|www\.|[a-z0-9]\.(com|net|org|id|io|xyz|ru|cn|top|info|biz)\b/i;
// buang karakter kontrol & karakter pembalik arah teks (spoofing), rapikan spasi
const strip = (s) =>
  String(s ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u2028\u2029\u202A-\u202E\u2060-\u2069\uFEFF]/g, '')
    .replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

const BASE = {
  'content-type': 'application/json; charset=utf-8',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'cross-origin-resource-policy': 'same-origin',
};
const json = (data, status = 200, cache = 'no-store') =>
  new Response(JSON.stringify(data), { status, headers: { ...BASE, 'cache-control': cache } });
const fail = (status, message) => json({ ok: false, message }, status);

async function sha256(s) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
}
async function ipHash(ip, salt) {
  const h = await sha256(`${salt || 'deovisual'}|${ip}`);
  return [...h.slice(0, 12)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
// bandingkan token tanpa bocor lewat waktu respons
async function isAdmin(req, env) {
  const secret = String(env.ADMIN_TOKEN || '').trim(); // abaikan spasi/baris baru yang ikut tersimpan
  if (!secret || secret.length < 16) return null; // admin nonaktif sampai token diset
  const given = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
  const [a, b] = await Promise.all([sha256(given), sha256(secret)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
// batasi tebakan kata sandi: 8 kali salah = tunggu 15 menit (per alamat IP)
let authTable = false;
async function guard(req, env) {
  if (!authTable) { await env.DB.prepare('CREATE TABLE IF NOT EXISTS auth_fail (ip TEXT NOT NULL, at INTEGER NOT NULL)').run(); authTable = true; }
  const ok = await isAdmin(req, env);
  if (ok === null) return fail(503, 'ADMIN_TOKEN belum diatur.');
  const now = Math.floor(Date.now() / 1000), ip = await ipHash(req.headers.get('cf-connecting-ip') || 'unknown', env.IP_SALT);
  const f = await env.DB.prepare('SELECT COUNT(*) AS n FROM auth_fail WHERE ip = ? AND at > ?').bind(ip, now - 900).first();
  if (f.n >= 8) return fail(429, 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.');
  if (ok) return null;
  await env.DB.prepare('DELETE FROM auth_fail WHERE at <= ?').bind(now - 900).run();
  await env.DB.prepare('INSERT INTO auth_fail (ip, at) VALUES (?, ?)').bind(ip, now).run();
  return fail(401, 'Kata sandi salah.');
}
const int = (v, def, min, max) => Math.min(max, Math.max(min, Number.isFinite(+v) ? Math.trunc(+v) : def));

async function listPublic(url, env) {
  const limit = int(url.searchParams.get('limit'), 6, 1, 20);
  const offset = int(url.searchParams.get('offset'), 0, 0, 2000);
  const stat = await env.DB.prepare("SELECT COUNT(*) AS n, COALESCE(AVG(rating),0) AS avg FROM reviews WHERE status='approved'").first();
  const rows = await env.DB.prepare(
    "SELECT id, name, rating, text, created_at FROM reviews WHERE status='approved' ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?"
  ).bind(limit, offset).all();
  return json(
    {
      count: stat.n,
      avg: Math.round(stat.avg * 10) / 10,
      items: rows.results.map((r) => ({ id: r.id, name: r.name, rating: r.rating, text: r.text, date: r.created_at })),
    },
    200,
    'no-cache'
  );
}

async function submit(req, url, env) {
  if (req.headers.get('origin') !== url.origin) return fail(403, 'Permintaan ditolak.');
  if (!(req.headers.get('content-type') || '').includes('application/json')) return fail(415, 'Format tidak didukung.');
  const raw = await req.text();
  if (raw.length > LIMIT.body) return fail(413, 'Data terlalu panjang.');
  let b;
  try { b = JSON.parse(raw); } catch { return fail(400, 'Data tidak valid.'); }
  if (!b || typeof b !== 'object' || Array.isArray(b)) return fail(400, 'Data tidak valid.');
  if (b.website) return json({ ok: true, status: 'pending' }, 201); // honeypot: bot dikira berhasil, tidak disimpan

  const name = strip(b.name), text = strip(b.text), rating = b.rating;
  if (name.length < LIMIT.nameMin || name.length > LIMIT.nameMax) return fail(400, 'Nama harus 2 sampai 40 karakter.');
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return fail(400, 'Pilih 1 sampai 5 bintang.');
  if (text.length < LIMIT.textMin || text.length > LIMIT.textMax) return fail(400, 'Ulasan harus 10 sampai 500 karakter.');
  if (URLISH.test(name) || URLISH.test(text)) return fail(400, 'Tautan tidak diperbolehkan di dalam ulasan.');

  const now = Math.floor(Date.now() / 1000);
  const hash = await ipHash(req.headers.get('cf-connecting-ip') || 'unknown', env.IP_SALT);
  const mine = await env.DB.prepare('SELECT COUNT(*) AS n FROM reviews WHERE ip_hash = ? AND created_at > ?').bind(hash, now - 86400).first();
  if (mine.n >= LIMIT.perIpPerDay) return fail(429, 'Kamu sudah mengirim ulasan hari ini. Coba lagi besok.');
  const all = await env.DB.prepare('SELECT COUNT(*) AS n FROM reviews WHERE created_at > ?').bind(now - 3600).first();
  if (all.n >= LIMIT.perHour) return fail(429, 'Sedang ramai. Coba lagi beberapa saat lagi.');

  await env.DB.prepare("INSERT INTO reviews (name, rating, text, status, created_at, ip_hash) VALUES (?, ?, ?, 'pending', ?, ?)")
    .bind(name, rating, text, now, hash).run();
  return json({ ok: true, status: 'pending' }, 201);
}

const STATUSES = ['pending', 'approved', 'hidden'];
async function adminList(url, env) {
  const st = url.searchParams.get('status') || 'pending';
  if (st !== 'all' && !STATUSES.includes(st)) return fail(400, 'Status tidak dikenal.');
  const q = `SELECT id, name, rating, text, status, created_at FROM reviews ${st === 'all' ? '' : 'WHERE status = ?'} ORDER BY created_at DESC, id DESC LIMIT 100`;
  const rows = await env.DB.prepare(q).bind(...(st === 'all' ? [] : [st])).all();
  const c = await env.DB.prepare('SELECT status, COUNT(*) AS n FROM reviews GROUP BY status').all();
  const counts = { pending: 0, approved: 0, hidden: 0 };
  for (const r of c.results) counts[r.status] = r.n;
  return json({ counts, items: rows.results });
}
async function adminSet(req, env, id) {
  let b; try { b = await req.json(); } catch { return fail(400, 'Data tidak valid.'); }
  if (!b || !STATUSES.includes(b.status)) return fail(400, 'Status tidak dikenal.');
  const r = await env.DB.prepare('UPDATE reviews SET status = ? WHERE id = ?').bind(b.status, id).run();
  return r.meta.changes ? json({ ok: true }) : fail(404, 'Ulasan tidak ditemukan.');
}
async function adminDelete(env, id) {
  const r = await env.DB.prepare('DELETE FROM reviews WHERE id = ?').bind(id).run();
  return r.meta.changes ? json({ ok: true }) : fail(404, 'Ulasan tidak ditemukan.');
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    if (!path.startsWith('/api/')) return env.ASSETS.fetch(req);
    try {
      if (path === '/api/reviews') {
        if (req.method === 'GET') return await listPublic(url, env);
        if (req.method === 'POST') return await submit(req, url, env);
        return json({ ok: false, message: 'Metode tidak didukung.' }, 405);
      }
      if (path === '/api/works' && req.method === 'GET') return await listWorks(env);
      const pic = path.match(/^\/api\/works\/(\d+)\/(full|thumb)$/);
      if (pic && req.method === 'GET') return await photo(env, Number(pic[1]), pic[2]);
      const wm = path.match(/^\/api\/admin\/works(?:\/(\d+))?$/);
      if (wm) {
        const denied = await guard(req, env);
        if (denied) return denied;
        return await adminWorks(req, url, env, wm[1] && Number(wm[1]));
      }
      const m = path.match(/^\/api\/admin\/reviews(?:\/(\d+))?$/);
      if (m) {
        const denied = await guard(req, env);
        if (denied) return denied;
        const id = m[1] && Number(m[1]);
        if (!id && req.method === 'GET') return await adminList(url, env);
        if (id && req.method === 'PATCH') return await adminSet(req, env, id);
        if (id && req.method === 'DELETE') return await adminDelete(env, id);
        return fail(405, 'Metode tidak didukung.');
      }
      return fail(404, 'Tidak ditemukan.');
    } catch (e) {
      console.error('api error', e && e.message);
      return fail(500, 'Terjadi kesalahan. Coba lagi nanti.');
    }
  },
};
