// 2FA por email: OTP 6 dígitos hasheado (HMAC), 10 min, 5 intentos, rate limit,
// dispositivo reconocido (cookie firmada 90 días), step-up y auditoría.
// Si el correo no está activo NO se bloquea el piloto: se entra con aviso honesto
// y queda auditado como fallback (sin marcar dispositivo como reconocido).
import crypto from 'crypto';
import { cookies } from 'next/headers';
import { store, uid, type Business } from './store';
import { emailConfigured, sendOtpEmail } from './email';
const secret = () => process.env.AUTH_SECRET || 'dev-secret-solo-para-local-cambiar-en-produccion';
export const DEVICE_COOKIE = 'mh_device';
export const STEPUP_COOKIE = 'mh_stepup';
const sign = (p: string) => crypto.createHmac('sha256', secret()).update(p).digest('base64url');
function makeSigned(data: any, days: number) {
  const payload = Buffer.from(JSON.stringify({ ...data, exp: Date.now() + days * 86400e3 })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}
function parseSigned(token?: string): any | null {
  if (!token) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig || sign(payload) !== sig) return null;
  try { const d = JSON.parse(Buffer.from(payload, 'base64url').toString()); return d.exp > Date.now() ? d : null; } catch { return null; }
}
const cookieOpts = (days: number) => ({ httpOnly: true, sameSite: 'lax' as const, path: '/', maxAge: days * 86400, secure: process.env.NODE_ENV === 'production' });
export function setDeviceCookie(businessId: string) { cookies().set(DEVICE_COOKIE, makeSigned({ bid: businessId, dev: crypto.randomUUID() }, 90), cookieOpts(90)); }
export function deviceRecognized(businessId: string): boolean {
  const d = parseSigned(cookies().get(DEVICE_COOKIE)?.value);
  return !!d && d.bid === businessId;
}
export function setStepUpCookie(businessId: string) { cookies().set(STEPUP_COOKIE, makeSigned({ bid: businessId, stepup: true }, 10 / 1440), cookieOpts(10 / 1440)); }
export function stepUpFresh(businessId: string): boolean {
  const d = parseSigned(cookies().get(STEPUP_COOKIE)?.value);
  return !!d && d.bid === businessId && d.stepup === true;
}
export const ipHashOf = (req: Request) => {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  return ip ? crypto.createHash('sha256').update(secret() + ip).digest('hex').slice(0, 16) : null;
};
export async function audit(businessId: string, event: string, req: Request, detail?: string) {
  await store.addAudit({ id: uid(), businessId, event, detail: detail || null, ipHash: ipHashOf(req),
    userAgent: (req.headers.get('user-agent') || '').slice(0, 160) || null, createdAt: new Date().toISOString() }).catch(() => {});
}
const codeHash = (challengeId: string, code: string) =>
  crypto.createHmac('sha256', secret()).update(`${challengeId}:${code}`).digest('hex');
export type Purpose = 'login' | 'password_change' | 'recovery' | 'disable_2fa';
export async function issueChallenge(b: Business, purpose: Purpose, req: Request):
  Promise<{ ok: true; challengeId: string; expiresInSec: number; emailStatus: string } | { ok: false; error: string; status: number }> {
  if (!emailConfigured()) return { ok: false, error: 'El correo corporativo aún no está activo: no se puede enviar el código.', status: 503 };
  const hourAgo = new Date(Date.now() - 3600e3).toISOString();
  if ((await store.recentChallenges(b.id, purpose, hourAgo)) >= 5)
    return { ok: false, error: 'Demasiados códigos pedidos. Espera una hora e inténtalo de nuevo.', status: 429 };
  const id = uid();
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  await store.createChallenge({ id, businessId: b.id, purpose, codeHash: codeHash(id, code), attempts: 0, maxAttempts: 5,
    expiresAt: new Date(Date.now() + 10 * 60e3).toISOString(), usedAt: null, createdAt: new Date().toISOString(), ipHash: ipHashOf(req) });
  const sent = await sendOtpEmail({ brand: b, code, purpose });
  await audit(b.id, 'otp_issued', req, `${purpose} email:${sent.status}`);
  if (sent.status !== 'sent') return { ok: false, error: 'No se pudo enviar el código por correo. Inténtalo de nuevo.', status: 502 };
  return { ok: true, challengeId: id, expiresInSec: 600, emailStatus: sent.status };
}
export async function verifyChallenge(challengeId: string, code: string, purpose: Purpose, req: Request):
  Promise<{ ok: true; businessId: string } | { ok: false; error: string; status: number }> {
  const c = challengeId ? await store.getChallenge(challengeId) : null;
  if (!c || c.purpose !== purpose) return { ok: false, error: 'Código no válido.', status: 400 };
  if (c.usedAt) return { ok: false, error: 'Ese código ya se usó o fue sustituido. Pide uno nuevo.', status: 400 };
  if (new Date(c.expiresAt) < new Date()) return { ok: false, error: 'El código ha caducado. Pide uno nuevo.', status: 400 };
  if (c.attempts >= c.maxAttempts) return { ok: false, error: 'Demasiados intentos. Pide un código nuevo.', status: 429 };
  const clean = String(code || '').replace(/\D/g, '');
  const ok = clean.length === 6 && crypto.timingSafeEqual(Buffer.from(codeHash(c.id, clean)), Buffer.from(c.codeHash));
  if (!ok) {
    await store.updateChallenge(c.id, { attempts: c.attempts + 1 });
    await audit(c.businessId, 'otp_failed', req, `${purpose} intento ${c.attempts + 1}/${c.maxAttempts}`);
    return { ok: false, error: `Código incorrecto. Te quedan ${c.maxAttempts - c.attempts - 1} intentos.`, status: 400 };
  }
  await store.updateChallenge(c.id, { usedAt: new Date().toISOString(), attempts: c.attempts + 1 });
  await audit(c.businessId, 'otp_verified', req, purpose);
  return { ok: true, businessId: c.businessId };
}
export const maskedEmail = (email: string) => {
  const [u, d] = email.split('@'); if (!d) return email;
  return `${u.slice(0, 2)}•••@${d}`;
};
export const twoFactorRequired = (b: Business) => b.twoFactorEnabled !== false;
