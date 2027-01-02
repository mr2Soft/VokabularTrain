// Offline-Cache: die App funktioniert auch ohne Netz, sobald sie einmal geladen wurde.
// Die Vokabeln liegen im localStorage und werden vom Cache nicht berührt.
// Bei jeder Änderung an einer der Dateien die Nummer erhöhen, sonst behält das Handy die alte Fassung.
const CACHE = 'vokabel-huepfball-v7';
const FILES = [
  './', './index.html', './manifest.json', './icon.svg',
  './css/app.css', './css/games.css', './css/practice.css', './css/stories.css',
  './js/core.js', './js/learn.js', './js/game.js', './js/planner.js', './js/backup.js', './js/scene.js',
  './js/speak.js', './js/practice.js', './js/stories.js', './js/games.js', './js/train.js', './js/app.js',
  './js/bundles.js', './js/extras.js', './js/prompts.js', './js/sentences.js', './js/plans.js'
];
self.addEventListener('install', e => {
  self.skipWaiting();
  // 'reload': am Zwischenspeicher des Browsers vorbei, damit wirklich die neuen Dateien geladen werden.
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  // Alte Cache-Versionen entfernen, damit die neuen Dateien auch offline geladen werden.
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  // Nur normale Abrufe der App; blob: (eigene Aufnahme) und alles andere bleibt unangetastet.
  if (e.request.method !== 'GET' || !/^https?:/.test(e.request.url)) return;
  e.respondWith(caches.match(e.request, { cacheName: CACHE }).then(r => r || fetch(e.request)));
});
