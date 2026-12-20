/* Daily routine service worker: the app opens offline and updates when you tap Reload.
   BUILD is replaced with the commit id when GitHub Pages deploys, so every deploy is a new version. */
const BUILD = '__BUILD__';
const SHELL = 'dr-shell-' + BUILD;
const FILES = ['./', 'index.html', 'plan.html', 'manifest.webmanifest', 'favicon.svg',
  'fonts/instrument-sans-regular.woff2',
  'fonts/instrument-sans-medium.woff2',
  'fonts/instrument-sans-semibold.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-192.png', 'icons/maskable-512.png',
  'icons/apple-touch-icon.png', 'icons/favicon-32.png'];

self.addEventListener('install', e => {
  // ?v=BUILD skips GitHub's CDN cache, so a new version never stores an old page
  e.waitUntil(caches.open(SHELL).then(c => Promise.all(FILES.map(async f => {
    const res = await fetch(new Request(f + (f.includes('?') ? '&' : '?') + 'v=' + BUILD, { cache: 'reload' }));
    if (!res.ok) throw new Error('could not fetch ' + f);
    await c.put(f, res);
  }))));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('dr-') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // other sites go straight to the network
  e.respondWith((async () => {
    const c = await caches.open(SHELL);
    const hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      return await fetch(req);
    } catch (err) {
      // offline and not an app file: open the app itself for page loads
      if (req.mode === 'navigate') { const app = await c.match('index.html'); if (app) return app; }
      return new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } });
    }
  })());
});
