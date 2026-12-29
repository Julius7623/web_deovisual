// Deo Visual Service Worker — Cross-Platform PWA (iOS, Android, Desktop) & Offline-Friendly Cache
const SHELL = 'dv-shell-v2';
const DATA = 'dv-data-v1';
const MEDIA = 'dv-media-v1';
const KEEP = new Set([SHELL, DATA, MEDIA]);
const MAX_MEDIA = 64;

const PRECACHE = [
  '/',
  '/offline',
  '/manifest.webmanifest?v=1',
  '/assets/theme.js?v=5',
  '/assets/style.css?v=26',
  '/assets/app.js?v=21',
  '/assets/favicon.svg?v=1',
  '/assets/apple-touch-icon.png?v=1',
  '/assets/icon-192.png',
  '/content/settings.json',
  '/content/packages.json',
];

const cleanRes = async (r) => {
  if (!r || !r.redirected) return r;
  const body = await r.arrayBuffer();
  return new Response(body, { status: r.status, statusText: r.statusText, headers: r.headers });
};

const fetchTimeout = (req, ms) => {
  const ac = new AbortController();
  const id = setTimeout(() => ac.abort(), ms);
  return fetch(req, { signal: ac.signal }).finally(() => clearTimeout(id));
};

const trimCache = async (name, max) => {
  const c = await caches.open(name);
  const keys = await c.keys();
  if (keys.length > max) {
    await Promise.all(keys.slice(0, keys.length - max).map((k) => c.delete(k)));
  }
};

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(SHELL).then((c) =>
      Promise.all(
        PRECACHE.map((u) =>
          fetch(u, { cache: 'reload' })
            .then(async (r) => (r.ok ? c.put(u, await cleanRes(r)) : null))
            .catch(() => null)
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => !KEEP.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Keamanan: jangan pernah cache API admin atau request ber-Authorization
  if (url.pathname.startsWith('/api/admin/') || req.headers.has('authorization')) return;

  // Halaman admin: network-only agar selalu mutakhir, fallback /offline jika benar-benar offline
  if (url.pathname === '/admin' || url.pathname === '/admin.html') {
    if (req.mode === 'navigate') {
      e.respondWith(fetch(req).catch(() => caches.match('/offline')));
    }
    return;
  }

  // Navigasi halaman publik: Network-First (timeout 4s) -> fallback cache '/' -> '/offline'
  if (req.mode === 'navigate') {
    e.respondWith(
      fetchTimeout(req, 4000)
        .then(async (r) => {
          if (r && r.ok && !r.redirected && (url.pathname === '/' || url.pathname === '/index.html')) {
            const copy = r.clone();
            caches.open(SHELL).then((c) => c.put('/', copy));
          }
          return r;
        })
        .catch(async () => (await caches.match('/')) || (await caches.match('/offline')))
    );
    return;
  }

  // Foto portofolio D1 (immutable): Cache-First + LRU cap; jika /full belum ter-cache saat offline, pakai /thumb
  const workMedia = url.pathname.match(/^\/api\/works\/(\d+)\/(full|thumb)$/);
  if (workMedia) {
    e.respondWith(
      caches.open(MEDIA).then(async (c) => {
        const hit = await c.match(req);
        if (hit) return hit;
        try {
          const r = await fetch(req);
          if (r && r.ok) {
            c.put(req, r.clone());
            trimCache(MEDIA, MAX_MEDIA);
          }
          return r;
        } catch {
          if (workMedia[2] === 'full') {
            const thumbHit = await c.match('/api/works/' + workMedia[1] + '/thumb');
            if (thumbHit) return thumbHit;
          }
          return new Response('', { status: 503, statusText: 'Offline' });
        }
      })
    );
    return;
  }

  // API publik & konten JSON: Network-First (4s) -> simpan ke DATA -> fallback cache saat offline
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/content/')) {
    e.respondWith(
      fetchTimeout(req, 4000)
        .then((r) => {
          if (r && r.ok) {
            const copy = r.clone();
            caches.open(DATA).then((c) => c.put(req, copy));
          }
          return r;
        })
        .catch(async () => {
          const cached = (await caches.match(req)) || (await caches.open(SHELL).then((c) => c.match(url.pathname)));
          if (cached) return cached;
          return new Response(JSON.stringify({ ok: false, offline: true, items: [], dates: [] }), {
            status: 503,
            headers: { 'content-type': 'application/json; charset=utf-8' },
          });
        })
    );
    return;
  }

  // Aset statis berversi (/assets/*, /vendor/*, manifest): Cache-First
  if (
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/vendor/') ||
    url.pathname.endsWith('.webmanifest')
  ) {
    e.respondWith(
      caches.open(SHELL).then(async (c) => {
        const hit = await c.match(req);
        if (hit) return hit;
        const r = await fetch(req);
        if (r && r.ok) c.put(req, r.clone());
        return r;
      })
    );
  }
});
