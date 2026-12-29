// Offline-Cache: die App funktioniert auch ohne Netz, sobald sie einmal geladen wurde.
const CACHE = 'vokabel-huepfball-v1';
const FILES = ['./', './index.html', './js/core.js', './js/app.js', './manifest.json', './icon.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))));
self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
