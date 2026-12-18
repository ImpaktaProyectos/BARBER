'use client';
import { useEffect, useState } from 'react';
const toKey = (s: string) => {
  const pad = '='.repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
};
// Instalar PWA (pantalla de inicio) + activar notificaciones push en ESTE dispositivo.
export default function PushOptIn({ audience, slug, code }: { audience: 'panel' | 'client'; slug?: string; code?: string }) {
  const [state, setState] = useState('cargando');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [installEvt, setInstallEvt] = useState<any>(null);
  const [installed, setInstalled] = useState(false);
  const ios = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);
  useEffect(() => {
    const standalone = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone;
    setInstalled(!!standalone);
    const onPrompt = (e: any) => { e.preventDefault(); setInstallEvt(e); };
    const onInstalled = () => { setInstalled(true); setInstallEvt(null); setNote('App instalada. Ahora activa las notificaciones.'); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    (async () => {
      if (!('serviceWorker' in navigator)) { setState('no-soportado'); return; }
      try {
        const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
        await navigator.serviceWorker.ready;
        if (!('PushManager' in window) || !('Notification' in window)) { setState(ios && !standalone ? 'instalar-ios' : 'no-soportado'); return; }
        const cfg = await fetch('/api/push/config').then((r) => r.json()).catch(() => ({}));
        if (!cfg.configured) { setState('sin-vapid'); setNote(cfg.note || ''); return; }
        const existing = await reg.pushManager.getSubscription();
        if (existing && Notification.permission === 'granted') {
          // Re-registra la suscripción (renueva endpoint/claves si el navegador las rotó)
          await fetch('/api/push/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ audience, slug, code, subscription: existing.toJSON() }) }).catch(() => {});
          setState('activo');
        } else setState(Notification.permission === 'denied' ? 'bloqueado' : 'inactivo');
      } catch { setState('error'); }
    })();
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
  }, []);
  async function install() {
    if (!installEvt) return;
    installEvt.prompt();
    const choice = await installEvt.userChoice.catch(() => null);
    if (choice?.outcome === 'accepted') { setInstalled(true); setInstallEvt(null); }
  }
  async function enable() {
    setBusy(true); setNote('');
    try {
      const cfg = await fetch('/api/push/config').then((r) => r.json());
      if (!cfg.configured || !cfg.publicKey) { setState('sin-vapid'); setNote(cfg.note || ''); return; }
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { setState('bloqueado'); return; }
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(cfg.publicKey) });
      const r = await fetch('/api/push/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audience, slug, code, subscription: sub.toJSON() }) });
      const d = await r.json();
      if (!r.ok) { setNote(d.error || 'No se pudo activar.'); return; }
      setState('activo'); setNote(d.note || 'Notificaciones activadas en este dispositivo.');
    } catch { setNote('No se pudo activar en este dispositivo.'); } finally { setBusy(false); }
  }
  async function disable() {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) { await fetch('/api/push/unsubscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }); await sub.unsubscribe(); }
      setState('inactivo'); setNote('Notificaciones desactivadas en este dispositivo.');
    } catch { setNote('No se pudo desactivar.'); } finally { setBusy(false); }
  }
  async function test() {
    setBusy(true);
    try {
      const r = await fetch('/api/push/test', { method: 'POST' });
      const d = await r.json();
      setNote(d.note || (d.ok ? 'Prueba enviada.' : 'La prueba no salió.'));
    } catch { setNote('La prueba no salió.'); } finally { setBusy(false); }
  }
  return (
    <div className="card" style={{ marginTop: 10 }}>
      <b>{audience === 'panel' ? 'App en tu pantalla de inicio + avisos' : 'Avisos de tu cita en este móvil'}</b>
      <p className="muted small">
        {audience === 'panel'
          ? 'Instálala como una app (sin tienda) y recibe nuevas reservas y recordatorios automáticos, sin WhatsApp.'
          : 'Sin crear cuenta: activa los avisos y te recordamos tu cita solos (24 h y 2 h antes). Tu móvil te pedirá permiso una vez; sin ese permiso ningún navegador puede enviarlos.'}
      </p>
      {installed && <p className="small">✓ App instalada en este dispositivo.</p>}
      {!installed && ios && (
        <ol className="small" style={{ margin: '8px 0', paddingLeft: 20 }}>
          <li>Toca <b>Compartir</b> (el cuadrado con la flecha, abajo en Safari).</li>
          <li>Elige <b>Añadir a pantalla de inicio</b> y confirma con <b>Añadir</b>.</li>
          <li>Abre el icono nuevo de tu barbería y toca «Activar notificaciones» aquí.</li>
        </ol>)}
      {!installed && ios && <p className="muted small">En iPhone/iPad los avisos web solo funcionan desde la app instalada (iOS 16.4 o superior) y con tu permiso. Sin instalarla no pueden llegar.</p>}
      {!installed && !ios && installEvt && (
        <div className="row" style={{ marginTop: 8 }}>
          <button type="button" className="btn small" onClick={install}>Instalar app en este dispositivo</button>
        </div>)}
      {!installed && !ios && !installEvt && state !== 'activo' && (
        <p className="muted small">Para instalarla: menú del navegador (⋮) → «Instalar aplicación» o «Añadir a pantalla de inicio». En Android también puedes activar los avisos sin instalar.</p>)}
      {state === 'no-soportado' && <p className="muted small">Este navegador no admite notificaciones web.</p>}
      {state === 'sin-vapid' && <p className="muted small">Sin activar en el servidor todavía: faltan las claves VAPID.</p>}
      {state === 'bloqueado' && <p className="muted small">Notificaciones bloqueadas para esta web. Actívalas en Ajustes del teléfono → Notificaciones → MAVIA HAIR (o en los ajustes del sitio) y vuelve.</p>}
      {state === 'activo' && <p className="small">✓ Notificaciones activadas en este dispositivo.</p>}
      <div className="row" style={{ marginTop: 8, flexWrap: 'wrap' }}>
        {(state === 'inactivo' || state === 'error') && (
          <button type="button" className="btn small" disabled={busy} onClick={enable}>Activar notificaciones</button>)}
        {state === 'activo' && <button type="button" className="btn small secondary" disabled={busy} onClick={disable}>Desactivar</button>}
        {audience === 'panel' && state === 'activo' && <button type="button" className="btn small secondary" disabled={busy} onClick={test}>Enviar prueba a este dispositivo</button>}
      </div>
      {note && <p className="muted small" role="status">{note}</p>}
    </div>
  );
}
