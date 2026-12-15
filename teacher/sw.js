// Works without internet in class: the app's own files are kept; pages come fresh when online (network first).
// Pupils' data never passes through here — it lives in IndexedDB on the device.
const C = 'muallim-v10';
const FILES = ['./', 'index.html', 'app.css', 'icon.svg', 'manifest.webmanifest', 'js/main.js', 'js/store.js', 'js/model.js', 'js/ui.js', 'js/sync.js', 'js/links.js', 'js/estimate.js', 'js/voice.js',
  'js/views/today.js', 'js/views/cls.js', 'js/views/pmenu.js', 'js/views/pupil.js', 'js/views/marks.js', 'js/views/tv.js', 'js/views/settings.js', 'js/views/tools.js', 'js/views/seats.js', 'js/views/importer.js', 'js/match.js', 'js/files.js', 'js/drive.js', 'js/install.js', 'js/views/tiers.js', 'js/views/review.js', 'privacy.html', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
