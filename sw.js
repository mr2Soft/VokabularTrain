// Offline-Cache: die App funktioniert auch ohne Netz, sobald sie einmal geladen wurde.
// Die Vokabeln liegen im localStorage und werden vom Cache nicht berührt.
const CACHE = 'vokabel-huepfball-v4';
const FILES = ['./', './index.html', './js/core.js', './js/app.js', './js/bundles.js', './js/sentences.js', './manifest.json', './icon.svg'];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});
self.addEventListener('activate', e => {
  // Alte Cache-Versionen entfernen, damit die neuen Dateien auch offline geladen werden.
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request, { cacheName: CACHE }).then(r => r || fetch(e.request)));
});
