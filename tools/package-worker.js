// The build script replaces the next two placeholders. Regenerate via tools/package-web.py.
const VERSION = '__DEADZONE_VERSION__';
const FILES = __DEADZONE_FILES__;
const BASE = self.registration.scope;
const NAME = 'deadzone-extraction:' + new URL(BASE).pathname + ':';
const CACHE = NAME + VERSION;
const URLS = new Set(FILES.map(([path]) => new URL(path, BASE).href));
const START = new URL('index.html', BASE).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    // addAll is atomic. A partial install leaves the last verified build active.
    const cache = await caches.open(CACHE);
    await cache.addAll(FILES.map(([path, integrity]) => new Request(new URL(path, BASE), {
      cache: 'reload', integrity, credentials: 'same-origin'
    })));
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(NAME) && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data === 'activate-update') event.waitUntil(self.skipWaiting());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(BASE)) return;
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  const key = url.href === BASE ? START : url.href;
  if (!URLS.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(key);
    if (hit) return hit;
    return fetch(request);
  })());
});
