/* Daily routine service worker: the app works offline and updates when you tap Update.
   BUILD is replaced with the commit id when GitHub Pages deploys, so every deploy is a new version. */
const BUILD = '__BUILD__';
const SHELL = 'dr-shell-' + BUILD;
const FONTS = 'dr-fonts-v1';
const FILES = ['./', 'index.html', 'plan.html', 'manifest.webmanifest', 'favicon.svg',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-192.png', 'icons/maskable-512.png',
  'icons/apple-touch-icon.png', 'icons/favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('dr-shell-') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // App files: answer from the cache so it opens instantly and offline.
    e.respondWith((async () => {
      const c = await caches.open(SHELL);
      const hit = await c.match(req, { ignoreSearch: true }) ||
        (req.mode === 'navigate' ? await c.match('index.html') : null);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok && url.pathname.includes('/shots/')) c.put(req, res.clone());
        return res;
      } catch (err) {
        return new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
      }
    })());
    return;
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    // Fonts: use the saved copy, refresh it in the background.
    e.respondWith((async () => {
      const c = await caches.open(FONTS);
      const hit = await c.match(req);
      const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(() => null);
      if (hit) { e.waitUntil(net); return hit; }
      return (await net) || new Response('', { status: 504 });
    })());
  }
  // Everything else (restful-api.dev saving) goes straight to the network.
});
