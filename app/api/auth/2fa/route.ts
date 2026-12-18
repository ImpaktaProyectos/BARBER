import { json, err } from '@/lib/helpers';
import { store } from '@/lib/store';
import { currentBusiness } from '@/lib/auth';
import { emailConfigured } from '@/lib/email';
import { deviceRecognized, issueChallenge, verifyChallenge, stepUpFresh, setStepUpCookie, audit, twoFactorRequired, maskedEmail } from '@/lib/twofactor';
export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  const b = await currentBusiness(); if (!b) return err('Sin sesión.', 401);
  return json({ enabled: twoFactorRequired(b), emailConfigured: emailConfigured(), deviceRecognized: deviceRecognized(b.id),
    maskedEmail: maskedEmail(b.email), audit: await store.listAudit(b.id, 20) });
}
// Activar/desactivar 2FA. Desactivar es acción sensible: step-up con código si el correo está activo.
export async function PATCH(req: Request) {
  const b = await currentBusiness(); if (!b) return err('Sin sesión.', 401);
  const { enabled, challengeId, code } = await req.json().catch(() => ({}));
  if (typeof enabled !== 'boolean') return err('Indica si activas o desactivas la verificación.');
  if (!enabled && emailConfigured() && !stepUpFresh(b.id)) {
    if (!challengeId || !code) {
      const ch = await issueChallenge(b, 'disable_2fa', req);
      if (!ch.ok) return err(ch.error, ch.status);
      return json({ stepUpRequired: true, challengeId: ch.challengeId, maskedEmail: maskedEmail(b.email) }, 202);
    }
    const v = await verifyChallenge(challengeId, code, 'disable_2fa', req);
    if (!v.ok || v.businessId !== b.id) return err(v.ok ? 'Código no válido.' : v.error, v.ok ? 400 : v.status);
    setStepUpCookie(b.id);
  }
  await store.setTwoFactor(b.id, enabled);
  await audit(b.id, enabled ? '2fa_enabled' : '2fa_disabled', req, emailConfigured() ? '' : 'correo sin activar');
  return json({ ok: true, enabled, emailConfigured: emailConfigured() });
}
