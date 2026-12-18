import crypto from 'crypto';
import { cookies } from 'next/headers';
import { store, Business } from './store';

const secret = () => process.env.AUTH_SECRET || 'dev-secret-solo-para-local-cambiar-en-produccion';
export const COOKIE = 'mh_session';

export function hashPassword(pw: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(pw, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}
export function verifyPassword(pw: string, stored: string): boolean {
  const [, salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const calc = crypto.scryptSync(pw, salt, 64);
  return crypto.timingSafeEqual(calc, Buffer.from(hash, 'hex'));
}
function sign(payload: string) {
  return crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
}
export function makeToken(businessId: string): string {
  const payload = Buffer.from(JSON.stringify({ bid: businessId, exp: Date.now() + 1000 * 60 * 60 * 24 * 30 })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}
export function parseToken(token?: string): string | null {
  if (!token) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig || sign(payload) !== sig) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (!data.bid || data.exp < Date.now()) return null;
    return data.bid;
  } catch { return null; }
}
export function setSession(businessId: string) {
  cookies().set(COOKIE, makeToken(businessId), { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30, secure: process.env.NODE_ENV === 'production' });
}
export function clearSession() { cookies().set(COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 }); }
export async function currentBusiness(): Promise<Business | null> {
  const bid = parseToken(cookies().get(COOKIE)?.value);
  if (!bid) return null;
  return store.businessById(bid);
}
export const publicBusiness = (b: Business) => ({ id: b.id, name: b.name, slug: b.slug, email: b.email, openHour: b.openHour, closeHour: b.closeHour, openDays: b.openDays, themeColor: b.themeColor ?? null, address: b.address ?? null, coverUrl: b.coverUrl ?? null, reviewUrl: b.reviewUrl ?? null, ownerName: b.ownerName ?? null, professionals: b.professionals ?? null });
