const CACHE_NAME = 'core-shell-v4';
const OFFLINE_URL = '/offline.html';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll([OFFLINE_URL]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => (key.startsWith('core-shell-') || key.startsWith('freelancer-os-shell-')) && key !== CACHE_NAME).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    const isPrivate = url.pathname === '/app' || url.pathname.startsWith('/app/')
      || url.pathname === '/account' || url.pathname.startsWith('/account/')
      || url.pathname === '/black' || url.pathname.startsWith('/black/');
    const isPublicHome = url.pathname === '/' && !url.search;
    if (isPublicHome) {
      // The public landing page can be shown from cache immediately while a
      // fresh copy is fetched in the background. Only this known-public route
      // is cached; tokenized and authenticated pages are never stored here.
      const refresh = fetch(request, { cache: 'no-cache' }).then(async (response) => {
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      });
      event.waitUntil(refresh.then(() => undefined).catch(() => undefined));
      event.respondWith((async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          return await refresh;
        } catch {
          return (await cache.match(OFFLINE_URL));
        }
      })());
      return;
    }

    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        return await fetch(request, { cache: isPrivate ? 'no-store' : 'default' });
      } catch {
        return (await cache.match(OFFLINE_URL));
      }
    })());
    return;
  }

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      const update = fetch(request).then((response) => {
        if (response.ok) cache.put(request, response.clone());
        return response;
      }).catch(() => cached);
      return cached || update;
    })());
  }
});
