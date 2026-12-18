import { json, err } from '@/lib/helpers';
import { store } from '@/lib/store';
import { verifyPassword, setSession, publicBusiness } from '@/lib/auth';
import { emailConfigured } from '@/lib/email';
import { deviceRecognized, issueChallenge, maskedEmail, twoFactorRequired, audit, setDeviceCookie } from '@/lib/twofactor';
export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  const b = email ? await store.businessByEmail(String(email).toLowerCase().trim()) : null;
  if (!b || !password || !verifyPassword(password, b.passwordHash)) {
    if (b) await audit(b.id, 'login_failed_password', req);
    return err('Email o contraseña incorrectos.', 401);
  }
  // Dispositivo reconocido o 2FA desactivado por el salón: entrada directa.
  if (!twoFactorRequired(b) || deviceRecognized(b.id)) {
    setSession(b.id);
    await audit(b.id, 'login_ok', req, deviceRecognized(b.id) ? 'dispositivo reconocido' : '2FA desactivado');
    return json({ business: publicBusiness(b), twoFactor: deviceRecognized(b.id) ? 'device_recognized' : 'disabled' });
  }
  // Piloto sin correo activo: no bloquear, aviso honesto y auditoría (sin reconocer dispositivo).
  if (!emailConfigured()) {
    setSession(b.id);
    await audit(b.id, 'login_ok_fallback_no_email', req, '2FA no aplicado: correo corporativo sin activar');
    return json({ business: publicBusiness(b), twoFactor: 'unavailable_email_not_configured',
      warning: 'Verificación en dos pasos pendiente de activar el correo corporativo. En cuanto esté, los dispositivos nuevos pedirán código.' });
  }
  // Dispositivo no reconocido: código de un solo uso al correo del salón.
  const ch = await issueChallenge(b, 'login', req);
  if (!ch.ok) return err(ch.error, ch.status);
  await audit(b.id, 'login_challenge_unrecognized_device', req);
  return json({ twoFactorRequired: true, challengeId: ch.challengeId, maskedEmail: maskedEmail(b.email), expiresInSec: ch.expiresInSec }, 202);
}
