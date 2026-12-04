// PSDP Pulse service worker: the app opens instantly and works offline.
// App files are saved on install; everything else (workspace pages, the Tailwind CDN they use) is saved the
// first time it is opened. Saved copies are served at once and refreshed in the background.
const VERSION = 'pulse-v7-glass-2026-12-04';
const CORE = ['./pulse.html', './manifest.json', './src/cc/pulse.css', './src/pulse-glass.css', './brand/pulse-emblem-128.png', './fonts/newsreader-latin-opsz-normal.woff2', './fonts/inter-latin-opsz-normal.woff2', './src/pulse.js', './src/switch.js', './src/pages.js', './src/fin.js', './src/xlsx.full.min.js', './data/bundle.js',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin && url.hostname !== 'cdn.tailwindcss.com') return;
  e.respondWith(caches.open(VERSION).then(async (cache) => {
    // Network first, so an update to the site shows on the next open; the cache is the offline fallback.
    const net = await fetch(req, req.mode === 'navigate' ? { cache: 'no-cache' } : {}).then((res) => { if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()); return res; }).catch(() => null);
    if (net) return net;
    const hit = await cache.match(req, { ignoreSearch: url.origin === location.origin });
    if (hit) return hit;
    if (req.mode === 'navigate') return (await cache.match('./pulse.html')) || Response.error();
    return Response.error();
  }));
});
