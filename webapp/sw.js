/* AquaGuard service worker: offline app shell + runtime cache for model files.
   Live device/relay data (/api, 192.168.4.1) is never cached. */
const CACHE = 'aquaguard-v5';
const SHELL = [
  './',
  'index.html',
  'app.js',
  'ai-engine.js',
  'vision-model.js',
  'vendor/tailwindcss.min.js',
  'vendor/fonts.css',
  'vendor/fonts/plus-jakarta-sans-var.woff2',
  'vendor/tf.min.js',
  'vendor/coco-ssd.min.js',
  'icon.svg',
  'manifest.webmanifest'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // Live data: local device AP and relay /api must always hit the network.
  if (url.hostname === '192.168.4.1' || url.pathname.endsWith('/api') || url.pathname.endsWith('/history')) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(e.request).then((res) => {
        if (res.ok && url.origin === location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      }).catch(() => hit);
    })
  );
});

self.addEventListener('push', (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; }
  catch (_) { data = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(
    self.registration.showNotification(data.title || 'AquaGuard', {
      body: data.body || 'Pond alert — open AquaGuard to check.',
      icon: 'icon.svg',
      tag: 'aquaguard-alert'
    })
  );
});
