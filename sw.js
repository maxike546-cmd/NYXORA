/* NYXORA service worker - instant open, background update.
   Bump CACHE each release (nyxora-v22, v23...) so phones drop the old copy. */
const CACHE = 'nyxora-v22';
const CORE = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then(cache =>
      Promise.all(CORE.map(url =>
        fetch(url, { cache: 'no-store' })
          .then(res => { if (res && res.ok) return cache.put(url, res); })
          .catch(() => {})
      ))
    )
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isPage = req.mode === 'navigate' || req.destination === 'document' ||
    url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');

  if (isPage) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match('./index.html');

      // refresh quietly in the background, never block the first paint
      const fresh = fetch(req, { cache: 'no-store' })
        .then(res => {
          if (res && res.ok) cache.put('./index.html', res.clone());
          return res;
        })
        .catch(() => null);

      if (cached) { event.waitUntil(fresh); return cached; }
      return (await fresh) || Response.error();
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req);
    const fresh = fetch(req)
      .then(res => {
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      })
      .catch(() => cached);
    if (cached) { event.waitUntil(fresh); return cached; }
    return fresh;
  })());
});
