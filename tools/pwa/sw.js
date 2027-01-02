/* Sword Isles. Keeps the whole game on the device, so it opens and plays without a connection.
   VERSION changes with every build: the new files are fetched in the background and take over when the player next returns to the title screen. */
const VERSION = '%VERSION%', FILES = %FILES%;
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => /^(shield|sword)-isles-/.test(k) && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'take-over') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c => (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await c.match('./index.html')) || fetch(e.request)));
});
