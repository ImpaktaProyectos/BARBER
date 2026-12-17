'use client';
import { useState } from 'react';
export default function Register() {
  const [f, setF] = useState({ name: '', slug: '', email: '', password: '' }); const [error, setError] = useState('');
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  async function submit(e: any) {
    e.preventDefault(); setError('');
    const r = await fetch('/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
    if (r.ok) location.href = '/panel'; else setError((await r.json()).error || 'Error al registrar.');
  }
  return <main className="wrap"><div className="logo">MAVIA HAIR</div><h1>Crea tu peluquería</h1>
    <p className="muted">En un minuto tendrás tu enlace público de reservas.</p>
    <form className="card" onSubmit={submit}>
      {error && <div className="error">{error}</div>}
      <label>Nombre del negocio<input required value={f.name} onChange={set('name')} placeholder="Barbería Central" /></label>
      <label>Tu enlace (opcional)<input value={f.slug} onChange={set('slug')} placeholder="barberia-central" /></label>
      <p className="small muted">Será tudominio.com/{f.slug || 'tu-negocio'}</p>
      <label>Email<input type="email" required value={f.email} onChange={set('email')} /></label>
      <label>Contraseña (mín. 8)<input type="password" required minLength={8} value={f.password} onChange={set('password')} /></label>
      <button className="btn full">Crear cuenta</button>
      <p className="small muted">¿Ya tienes cuenta? <a href="/login">Entra</a></p>
    </form></main>;
}
