'use client';
import { useState } from 'react';
export default function Login() {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [error, setError] = useState(''); const [note, setNote] = useState('');
  const [challenge, setChallenge] = useState<any>(null); const [code, setCode] = useState('');
  const [recover, setRecover] = useState(false); const [newPassword, setNewPassword] = useState('');
  async function submit(e: any) {
    e.preventDefault(); setError(''); setNote('');
    const r = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    const d = await r.json().catch(() => ({}));
    if (r.status === 202 && d.twoFactorRequired) { setChallenge(d); setNote(`Dispositivo no reconocido. Te hemos enviado un código a ${d.maskedEmail}.`); return; }
    if (r.ok) location.href = '/panel'; else setError(d.error || 'Error al entrar.');
  }
  async function verify(e: any) {
    e.preventDefault(); setError('');
    const url = recover ? '/api/auth/recover' : '/api/auth/2fa/verify';
    const body = recover ? { challengeId: challenge.challengeId, code, newPassword } : { challengeId: challenge.challengeId, code, rememberDevice: true };
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (r.ok) location.href = '/panel'; else setError(d.error || 'Código no válido.');
  }
  async function resend() {
    setError('');
    const r = await fetch('/api/auth/2fa/resend', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ challengeId: challenge.challengeId }) });
    const d = await r.json().catch(() => ({}));
    if (r.ok) { setChallenge(d); setNote('Código nuevo enviado. El anterior ya no sirve.'); } else setError(d.error || 'No se pudo reenviar.');
  }
  async function startRecover() {
    setError(''); setNote('');
    if (!email) { setError('Escribe tu email y toca «He olvidado mi contraseña».'); return; }
    const r = await fetch('/api/auth/recover', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
    const d = await r.json().catch(() => ({}));
    if (d.challengeId) { setRecover(true); setChallenge(d); setNote('Te hemos enviado un código. Escribe el código y tu nueva contraseña.'); }
    else setNote(d.note || d.error || 'Revisa tu correo.');
  }
  return <main className="wrap"><div className="logo">MAVIA HAIR</div><h1>Entra en tu panel</h1>
    {!challenge ? (
    <form className="card" onSubmit={submit}>
      {error && <div className="error">{error}</div>}{note && <p className="small">{note}</p>}
      <label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
      <label>Contraseña<input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></label>
      <button className="btn full">Entrar</button>
      <p className="small"><button type="button" className="pub-link" onClick={startRecover}>He olvidado mi contraseña</button></p>
      <p className="small muted">¿Aún no tienes cuenta? <a href="/register">Crea tu peluquería</a></p>
    </form>) : (
    <form className="card" onSubmit={verify}>
      {error && <div className="error">{error}</div>}{note && <p className="small">{note}</p>}
      <label>Código de 6 dígitos<input inputMode="numeric" autoComplete="one-time-code" required maxLength={6} value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="123456" style={{ fontSize: 22, letterSpacing: 6, textAlign: 'center' }} /></label>
      {recover && <label>Nueva contraseña<input type="password" required minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" /></label>}
      <button className="btn full">{recover ? 'Cambiar contraseña y entrar' : 'Verificar y entrar'}</button>
      {!recover && <p className="small"><button type="button" className="pub-link" onClick={resend}>Reenviar código</button></p>}
      <p className="small muted">Caduca en 10 minutos, un solo uso. Este dispositivo quedará reconocido 90 días.</p>
    </form>)}
  </main>;
}
