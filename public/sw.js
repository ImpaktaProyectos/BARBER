/* MAVIA HAIR service worker: PWA instalable + Web Push. Sin caché de datos privados. */
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).catch(() => new Response('Sin conexión. Vuelve a intentarlo.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })));
});
self.addEventListener('push', (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch { data = { body: e.data ? e.data.text() : '' }; }
  const title = data.title || 'MAVIA HAIR';
  e.waitUntil((async () => {
    // iOS exige mostrar una notificación por cada push; si no, revoca el permiso.
    await self.registration.showNotification(title, {
      body: data.body || 'Tienes un aviso de tu salón.',
      icon: '/icon-192.png', badge: '/icon-192.png',
      tag: data.tag || undefined, renotify: !!data.tag,
      timestamp: Date.now(), vibrate: [80, 40, 80],
      data: { url: data.url || '/panel' },
    });
    if (self.navigator && 'setAppBadge' in self.navigator) { try { await self.navigator.setAppBadge(1); } catch {} }
  })());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/panel';
  e.waitUntil((async () => {
    if (self.navigator && 'clearAppBadge' in self.navigator) { try { await self.navigator.clearAppBadge(); } catch {} }
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { if ('focus' in c) { try { await c.navigate(url); } catch {} return c.focus(); } }
    return self.clients.openWindow(url);
  })());
});
/* Si el navegador rota la suscripción, re-suscribir con la misma clave VAPID.
   El servidor la re-registra al abrir la app (PushOptIn) o al recibir el nuevo endpoint. */
self.addEventListener('pushsubscriptionchange', (e) => {
  e.waitUntil((async () => {
    try {
      const cfg = await fetch('/api/push/config').then((r) => r.json());
      if (!cfg.publicKey) return;
      const pad = '='.repeat((4 - (cfg.publicKey.length % 4)) % 4);
      const raw = atob((cfg.publicKey + pad).replace(/-/g, '+').replace(/_/g, '/'));
      const key = Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
      await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    } catch {}
  })());
});
