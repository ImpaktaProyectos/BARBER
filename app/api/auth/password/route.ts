import { json, err } from '@/lib/helpers';
import { store } from '@/lib/store';
import { currentBusiness, verifyPassword, hashPassword } from '@/lib/auth';
import { emailConfigured } from '@/lib/email';
import { issueChallenge, verifyChallenge, stepUpFresh, setStepUpCookie, audit, maskedEmail } from '@/lib/twofactor';
export const dynamic = 'force-dynamic';
// Cambio de contraseña = acción sensible: contraseña actual + step-up OTP si el correo está activo.
export async function POST(req: Request) {
  const b = await currentBusiness(); if (!b) return err('Sin sesión.', 401);
  const { currentPassword, newPassword, challengeId, code } = await req.json().catch(() => ({}));
  if (!newPassword || String(newPassword).length < 8) return err('La nueva contraseña debe tener al menos 8 caracteres.');
  if (!currentPassword || !verifyPassword(currentPassword, b.passwordHash)) {
    await audit(b.id, 'password_change_failed_current', req);
    return err('La contraseña actual no es correcta.', 401);
  }
  if (emailConfigured() && !stepUpFresh(b.id)) {
    if (!challengeId || !code) {
      const ch = await issueChallenge(b, 'password_change', req);
      if (!ch.ok) return err(ch.error, ch.status);
      return json({ stepUpRequired: true, challengeId: ch.challengeId, maskedEmail: maskedEmail(b.email) }, 202);
    }
    const v = await verifyChallenge(challengeId, code, 'password_change', req);
    if (!v.ok || v.businessId !== b.id) return err(v.ok ? 'Código no válido.' : v.error, v.ok ? 400 : v.status);
    setStepUpCookie(b.id);
  }
  await store.updatePassword(b.id, hashPassword(String(newPassword)));
  await audit(b.id, 'password_changed', req, emailConfigured() ? 'con step-up' : 'sin step-up: correo sin activar');
  return json({ ok: true, stepUp: emailConfigured() ? 'verified' : 'unavailable_email_not_configured' });
}
