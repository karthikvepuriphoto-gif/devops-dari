// Offline support: app shell is cached on install; data files are cached as they are used.
const VERSION = 'dari-v9-2026-12-19';
const SHELL = ['./', 'index.html', 'css/app.css?v=9', 'js/app.js?v=9', 'js/md.js?v=9', 'js/i18n.js?v=9', 'data/videos.json', 'data/video-notes.json', 'data/diagrams.json', 'manifest.webmanifest', 'icon.svg', 'icon-192.png',
  'data/catalog.json', 'data/paths.json', 'data/projects.json'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // network first (so updates show), fall back to cache when offline
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
