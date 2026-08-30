const CACHE_NAME = 'pesca-lavine-v2.1.0';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/barquinho.svg',
  './icons/barquinho-192.png',
  './icons/barquinho-512.png',
  './assets/sky.hdr',
  './assets/waternormals.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const index = await fetch(new URL('./index.html', self.location.href), { cache: 'reload' });
    if (!index.ok) throw new Error('Game update unavailable');
    const html = await index.text();
    const bundles = [...html.matchAll(/(?:src|href)=["'](\.\/assets\/[^"']+)["']/g)].map((match) => match[1]);
    const cache = await caches.open(CACHE_NAME);
    // Cache the new JS/CSS before retiring the old version, including on updates.
    await cache.addAll([...APP_SHELL, ...bundles]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('pesca-lavine-') && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then(async (response) => {
          if (!response.ok) throw new Error('Game temporarily unavailable');
          const cache = await caches.open(CACHE_NAME);
          await cache.put('./index.html', response.clone());
          return response;
        })
        .catch(async () => (await caches.open(CACHE_NAME)).match('./index.html'))
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(event.request);
      if (cached) return cached;
      return fetch(event.request).then(async (response) => {
        if (response.ok) {
          const copy = response.clone();
          await cache.put(event.request, copy);
        }
        return response;
      });
    })
  );
});
