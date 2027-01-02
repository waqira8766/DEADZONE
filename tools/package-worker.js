// The build script replaces the next two placeholders. Regenerate via tools/package-web.py.
const VERSION = '__DEADZONE_VERSION__';
const FILES = __DEADZONE_FILES__;
const BASE = self.registration.scope;
const NAME = 'deadzone-extraction:' + new URL(BASE).pathname + ':';
const CACHE = NAME + VERSION;
// A shared HTTP cache can still have the previous deploy at the same path.
// Use the expected content as its cache key, independent of game query flags.
const ASSETS = new Map(FILES.map(([path, integrity]) => {
  const url = new URL(path, BASE);
  const key = url.href;
  url.searchParams.set('dz', integrity);
  return [key, new Request(url, { cache: 'reload', integrity, credentials: 'same-origin' })];
}));
const START = new URL('index.html', BASE).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    // addAll is atomic. A partial install leaves the last verified build active.
    const cache = await caches.open(CACHE);
    await cache.addAll([...ASSETS.values()]);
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
  const asset = ASSETS.get(url.href === BASE ? START : url.href);
  if (!asset) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(asset);
    if (hit) return hit;
    // An evicted asset must still match this build, including WASM and modules.
    return fetch(asset);
  })());
});
