/* MAVIA HAIR service worker: instalable + Web Push. Sin caché de datos privados. */
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', (e) => {
  // Red primero siempre: panel y reservas nunca se sirven de caché.
  e.respondWith(fetch(e.request).catch(() => new Response('Sin conexión. Vuelve a intentarlo.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })));
});
self.addEventListener('push', (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch { data = { body: e.data ? e.data.text() : '' }; }
  const title = data.title || 'MAVIA HAIR';
  e.waitUntil(self.registration.showNotification(title, {
    body: data.body || 'Tienes un aviso de tu salón.',
    icon: '/icon-192.png', badge: '/icon-192.png',
    tag: data.tag || undefined,
    data: { url: data.url || '/panel' },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/panel';
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { if ('focus' in c) { c.navigate(url).catch(() => {}); return c.focus(); } }
    return self.clients.openWindow(url);
  })());
});
