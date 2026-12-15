// the old address of «مساعد المعلّم»: removes itself so the page can forward to https://motazsmarthub.github.io/teacher-helper/
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('muallim-')).map(k => caches.delete(k)))).then(() => self.registration.unregister())));
