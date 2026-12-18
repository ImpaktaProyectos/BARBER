import { json, err } from '@/lib/helpers';
import { store } from '@/lib/store';
import { hashPassword, setSession, publicBusiness } from '@/lib/auth';
import { emailConfigured } from '@/lib/email';
import { issueChallenge, verifyChallenge, audit, setDeviceCookie } from '@/lib/twofactor';
export const dynamic = 'force-dynamic';
// Recuperación: respuesta genérica (no revela si la cuenta existe).
export async function POST(req: Request) {
  const { email, challengeId, code, newPassword } = await req.json().catch(() => ({}));
  if (challengeId && code) {
    if (!newPassword || String(newPassword).length < 8) return err('La nueva contraseña debe tener al menos 8 caracteres.');
    const v = await verifyChallenge(challengeId, code, 'recovery', req);
    if (!v.ok) return err(v.error, v.status);
    const b = await store.businessById(v.businessId);
    if (!b) return err('Cuenta no encontrada.', 404);
    await store.updatePassword(b.id, hashPassword(String(newPassword)));
    await audit(b.id, 'password_recovered', req);
    setSession(b.id); setDeviceCookie(b.id);
    return json({ ok: true, business: publicBusiness(b) });
  }
  const b = email ? await store.businessByEmail(String(email).toLowerCase().trim()) : null;
  if (b && emailConfigured()) {
    const ch = await issueChallenge(b, 'recovery', req);
    if (ch.ok) return json({ ok: true, challengeId: ch.challengeId, note: 'Si la cuenta existe, te hemos enviado un código.' }, 202);
    return err(ch.error, ch.status);
  }
  if (b) await audit(b.id, 'recovery_blocked_no_email', req, 'correo corporativo sin activar');
  return json({ ok: true, note: emailConfigured()
    ? 'Si la cuenta existe, te hemos enviado un código.'
    : 'La recuperación por correo estará disponible al activar el correo corporativo. Contacta con MAVIA para recuperar el acceso.' }, 202);
}
