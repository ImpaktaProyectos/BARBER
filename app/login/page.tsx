'use client';
import { useState } from 'react';
export default function Login() {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState('');
  async function submit(e: any) {
    e.preventDefault(); setError('');
    const r = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    if (r.ok) location.href = '/panel'; else setError((await r.json()).error || 'Error al entrar.');
  }
  return <main className="wrap"><div className="logo">MAVIA HAIR</div><h1>Entra en tu panel</h1>
    <form className="card" onSubmit={submit}>
      {error && <div className="error">{error}</div>}
      <label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label>Contraseña<input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      <button className="btn full">Entrar</button>
      <p className="small muted">¿Aún no tienes cuenta? <a href="/register">Crea tu peluquería</a></p>
    </form></main>;
}
