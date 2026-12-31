'use strict';
// Updated by the local authoring tools when public files change.
const REVISION = '5bed4a0cd668764eefe4';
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
async function needsClientRefresh() {
  const names = await caches.keys();
  for (const name of names.filter(name => name.startsWith(PREFIX) && name !== CACHE)) {
    const previous = await (await caches.open(name)).match(absolute('./identity.js'));
    if (previous && (await previous.text()).includes("'scipnet-holiday-userId'")) return true;
    const schedule = await (await caches.open(name)).match(absolute('./release.js'));
    if (schedule && (await schedule.text()).includes("'2026-12-31T23:55:00+03:00'")) return true;
  }
  return false;
}
self.addEventListener('install', event => {
  // Installation succeeds only when the complete version is available.
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(FILES.map(file => new Request(absolute(file), { cache: 'reload' })));
    // One-time recovery: replace the old namespace or Moscow-time schedule.
    // Later updates retain the usual activation-after-closing behaviour.
    if (await needsClientRefresh()) await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const reset = await needsClientRefresh();
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(PREFIX) && name !== CACHE).map(name => caches.delete(name)));
    await self.clients.claim();
    if (reset) {
      const tabs = await self.clients.matchAll({ type: 'window' });
      const scope = new URL(self.registration.scope);
      await Promise.allSettled(tabs.filter(tab => {
        const url = new URL(tab.url);
        return url.origin === scope.origin && url.pathname.startsWith(scope.pathname);
      }).map(tab => tab.navigate(tab.url)));
    }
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
