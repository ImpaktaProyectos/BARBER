'use client';
import { useEffect, useState } from 'react';

const toKey = (s: string) => {
  const pad = '='.repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
};

// Activar notificaciones web en ESTE dispositivo (panel del salón o cliente tras reservar).
export default function PushOptIn({ audience, slug, code }: { audience: 'panel' | 'client'; slug?: string; code?: string }) {
  const [state, setState] = useState('cargando');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    (async () => {
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) { setState('no-soportado'); return; }
      try {
        const reg = await navigator.serviceWorker.register('/sw.js');
        const cfg = await fetch('/api/push/config').then((r) => r.json()).catch(() => ({}));
        if (!cfg.configured) { setState('sin-vapid'); setNote(cfg.note || ''); return; }
        const existing = await reg.pushManager.getSubscription();
        setState(existing ? 'activo' : Notification.permission === 'denied' ? 'bloqueado' : 'inactivo');
      } catch { setState('error'); }
    })();
  }, []);
  async function enable() {
    setBusy(true); setNote('');
    try {
      const cfg = await fetch('/api/push/config').then((r) => r.json());
      if (!cfg.configured || !cfg.publicKey) { setState('sin-vapid'); setNote(cfg.note || ''); return; }
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { setState('bloqueado'); return; }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(cfg.publicKey) });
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
  const ios = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone);
  return (
    <div className="card" style={{ marginTop: 10 }}>
      <b>Notificaciones web {audience === 'panel' ? 'en este dispositivo' : 'de tu cita'}</b>
      <p className="muted small">
        {audience === 'panel'
          ? 'Avisos de nuevas reservas y recordatorios sin WhatsApp, directo a este móvil u ordenador.'
          : 'Confirmación y recordatorios de tu cita directo a este móvil, sin WhatsApp.'}
      </p>
      {ios && !standalone && <p className="small">En iPhone/iPad: toca <b>Compartir → Añadir a pantalla de inicio</b>, abre MAVIA HAIR desde el icono y activa aquí las notificaciones. Sin instalarla, iOS no permite avisos web.</p>}
      {state === 'no-soportado' && <p className="muted small">Este navegador no admite notificaciones web. En iPhone hace falta añadir la web a la pantalla de inicio (iOS 16.4 o superior).</p>}
      {state === 'sin-vapid' && <p className="muted small">Sin activar en el servidor todavía: faltan las claves VAPID. En cuanto estén, este botón las enciende.</p>}
      {state === 'bloqueado' && <p className="muted small">Las notificaciones están bloqueadas para esta web en tu navegador. Actívalas en los ajustes del sitio y vuelve.</p>}
      {state === 'activo' && <p className="small">Activadas en este dispositivo.</p>}
      <div className="row" style={{ marginTop: 8 }}>
        {state !== 'activo' && state !== 'no-soportado' && (
          <button type="button" className="btn small" disabled={busy || state === 'cargando'} onClick={enable}>Activar notificaciones</button>)}
        {state === 'activo' && <button type="button" className="btn small secondary" disabled={busy} onClick={disable}>Desactivar</button>}
        {audience === 'panel' && <button type="button" className="btn small secondary" disabled={busy} onClick={test}>Enviar prueba a este dispositivo</button>}
      </div>
      {note && <p className="muted small" role="status">{note}</p>}
    </div>
  );
}
