'use strict';
// Updated by the local authoring tools when public files change.
const REVISION = 'e08479b9d0eb64adff13';
const PREFIX = 'scipnet-holiday:' + self.registration.scope + ':';
const CACHE = PREFIX + REVISION;
const FILES = [
  './index.html', './styles.css', './app.js', './window-shell.js',
  './cipher.js', './verifier.js', './identity.js', './recipients.js', './release.js', './offline.js',
  './assets/scipnet-window.css', './assets/sigil.svg',
  './assets/fonts/JetBrainsMono-Regular.woff2', './assets/fonts/JetBrainsMono-Bold.woff2',
  './assets/fonts/VT323-Regular.ttf'
];
const absolute = file => new URL(file, self.registration.scope).href;
const urls = new Set(FILES.map(absolute));
const index = absolute('./index.html');
self.addEventListener('install', event => {
  // Installation succeeds only when the complete version is available.
  // Updates activate after the old tabs close, so files cannot mix versions.
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES.map(file => new Request(absolute(file), { cache: 'reload' })))));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(PREFIX) && name !== CACHE).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin) return;
  const appNavigation = event.request.mode === 'navigate' && (url.pathname === scope.pathname || url.pathname === new URL(index).pathname);
  const key = appNavigation ? index : url.href;
  if (!appNavigation && !urls.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(key);
    // Never mix a missing file with a newer, possibly incompatible version.
    if (cached) return cached;
    if (!appNavigation) return Response.error();
    return fetch(event.request);
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type !== 'CHECK_OFFLINE' || !event.ports[0]) return;
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const responses = await Promise.all(FILES.map(file => cache.match(absolute(file))));
    event.ports[0].postMessage({ complete: responses.every(response => response?.ok) });
  })());
});
