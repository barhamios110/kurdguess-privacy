// Keeps the game on the phone, so it also opens without internet. The newest version always comes first when there is internet.
const BOX = 'wara-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/health') || u.pathname.endsWith('/play')) return;
  const key = u.origin + u.pathname;
  e.respondWith((async () => {
    const box = await caches.open(BOX), old = await box.match(key);
    try { const now = await fetch(r); if (now.status === 200 && (!old || old.headers.get('etag') !== now.headers.get('etag'))) e.waitUntil(box.put(key, now.clone())); return now; } catch (err) { if (old) return old; throw err; }
  })());
});
