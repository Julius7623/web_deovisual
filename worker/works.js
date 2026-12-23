// Foto karya yang diunggah dari panel admin, disimpan di D1
const reply = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const no = (s, message) => reply({ ok: false, message }, s);
const clean = (v, n) => String(v || '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);
// buat tabel, lalu pindahkan foto bawaan projek satu kali saja
let ready = false;
async function table(env) {
  if (ready) return;
  await setup(env);
  ready = true;
}
async function setup(env) {
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS works (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, category TEXT NOT NULL, full BLOB NOT NULL, thumb BLOB NOT NULL)').run();
  await env.DB.prepare('ALTER TABLE works ADD COLUMN pos INTEGER NOT NULL DEFAULT 0').run().catch(() => {});
  await env.DB.prepare('ALTER TABLE works ADD COLUMN video TEXT').run().catch(() => {});
  await env.DB.prepare('ALTER TABLE works ADD COLUMN inall INTEGER NOT NULL DEFAULT 1').run().catch(() => {});
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS flags (name TEXT PRIMARY KEY)').run();
  if (await env.DB.prepare("SELECT 1 FROM flags WHERE name = 'seeded'").first()) return;
  const get = async (p) => { const r = await env.ASSETS.fetch(new Request('https://a.local' + p)); if (!r.ok) throw new Error('aset ' + p); return r; };
  const { items = [] } = await (await get('/content/portfolio.json')).json();
  const stmts = [env.DB.prepare("INSERT INTO flags (name) VALUES ('seeded')")];
  for (const [i, w] of items.entries()) {
    const full = await (await get(w.image)).arrayBuffer(), thumb = await (await get(w.thumb2 || w.thumb || w.image)).arrayBuffer();
    stmts.push(env.DB.prepare('INSERT INTO works (title, category, full, thumb, pos) VALUES (?, ?, ?, ?, ?)').bind(w.title, w.category, full, thumb, -i - 1));
  }
  // satu transaksi: kalau dua permintaan bersamaan, yang kedua dibatalkan utuh
  await env.DB.batch(stmts).catch((e) => { if (!/UNIQUE/i.test(e.message)) throw e; });
}
async function webp(f, max) {
  if (!f || typeof f.arrayBuffer !== 'function' || f.size > max) return null;
  const b = await f.arrayBuffer(), t = new TextDecoder().decode(b.slice(0, 12));
  return t.startsWith('RIFF') && t.endsWith('WEBP') ? b : null;
}
const ytId = (u) => (String(u || '').match(/(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/) || [])[1];
// gambar sampul diambil dari YouTube lalu disimpan, videonya tetap di YouTube
async function cover(id) {
  for (const name of ['maxresdefault', 'mqdefault']) {
    const r = await fetch(`https://i.ytimg.com/vi/${id}/${name}.jpg`);
    if (r.ok) { const b = await r.arrayBuffer(); if (b.byteLength < 900000) return b; }
  }
  return null;
}
export async function listWorks(env) {
  await table(env);
  const r = await env.DB.prepare('SELECT id, title, category, video, inall FROM works ORDER BY pos DESC, id DESC').all();
  return reply({ seeded: true, items: r.results.map((w) => ({ ...w, video: w.video ? 'https://youtu.be/' + w.video : '', image: `/api/works/${w.id}/full`, thumb: `/api/works/${w.id}/thumb` })) });
}
export async function photo(env, id, size) {
  const col = size === 'full' ? 'full' : 'thumb';
  const r = await env.DB.prepare(`SELECT ${col} AS img FROM works WHERE id = ?`).bind(id).first();
  if (!r) return no(404, 'Foto tidak ditemukan.');
  return new Response(new Uint8Array(r.img), { headers: { 'content-type': new Uint8Array(r.img)[0] === 255 ? 'image/jpeg' : 'image/webp', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
}
// hanya dipanggil setelah kata sandi admin dicek
export async function adminWorks(req, url, env, id) {
  await table(env);
  if (req.method !== 'GET' && req.headers.get('origin') !== url.origin) return no(403, 'Permintaan ditolak.');
  if (!id && req.method === 'POST') {
    if (Number(req.headers.get('content-length') || 0) > 1400000) return no(413, 'File terlalu besar.');
    const f = await req.formData();
    const title = clean(f.get('title'), 60), category = clean(f.get('category'), 30);
    const link = f.get('video');
    let video = null, pic = null;
    if (link) {
      video = ytId(link);
      if (!video) return no(400, 'Link YouTube tidak dikenali.');
      pic = await cover(video);
      if (!pic) return no(400, 'Video tidak ditemukan. Pastikan videonya publik atau tidak publik (unlisted).');
    }
    const full = pic || await webp(f.get('full'), 950000), thumb = pic || await webp(f.get('thumb'), 300000);
    if (!title || !category) return no(400, 'Nama dan kategori wajib diisi.');
    if (!full || !thumb) return no(400, 'File foto tidak bisa dipakai.');
    const c = await env.DB.prepare('SELECT COUNT(*) AS n FROM works').first();
    if (c.n >= 200) return no(409, 'Sudah 200 foto. Hapus beberapa dulu.');
    await env.DB.prepare('INSERT INTO works (title, category, full, thumb, video, pos) VALUES (?, ?, ?, ?, ?, (SELECT COALESCE(MAX(pos),0)+1 FROM works))').bind(title, category, full, thumb, video).run();
    return reply({ ok: true }, 201);
  }
  // urutan baru hasil geser, plus mana saja yang tampil di "Semua"
  if (!id && req.method === 'PATCH') {
    const b = await req.json().catch(() => ({}));
    const ids = (a) => (Array.isArray(a) ? [...new Set(a)].filter((v) => Number.isInteger(v) && v > 0).slice(0, 300) : []);
    const order = ids(b.order), all = ids(b.all);
    if (!order.length) return no(400, 'Urutan kosong.');
    // aman disisipkan langsung: semua nilai sudah dipastikan bilangan bulat
    await env.DB.prepare(`UPDATE works SET pos = CASE id ${order.map((v, n) => `WHEN ${v} THEN ${order.length - n}`).join(' ')} ELSE pos END, inall = CASE WHEN id IN (${all.join(',') || 0}) THEN 1 ELSE 0 END WHERE id IN (${order.join(',')})`).run();
    return reply({ ok: true });
  }
  if (id && req.method === 'PATCH') {
    const b = await req.json().catch(() => ({})), title = clean(b.title, 60);
    if (b.front) await env.DB.prepare('UPDATE works SET pos = (SELECT COALESCE(MAX(pos),0)+1 FROM works) WHERE id = ?').bind(id).run();
    else {
      const category = clean(b.category, 30);
      if (!title || !category) return no(400, 'Nama dan kategori wajib diisi.');
      await env.DB.prepare('UPDATE works SET title = ?, category = ? WHERE id = ?').bind(title, category, id).run();
    }
    return reply({ ok: true });
  }
  if (id && req.method === 'DELETE') {
    await env.DB.prepare('DELETE FROM works WHERE id = ?').bind(id).run();
    return reply({ ok: true });
  }
  return no(405, 'Metode tidak didukung.');
}
