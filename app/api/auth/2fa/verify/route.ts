import { json, err } from '@/lib/helpers';
import { store } from '@/lib/store';
import { setSession, publicBusiness } from '@/lib/auth';
import { verifyChallenge, setDeviceCookie, setStepUpCookie, audit } from '@/lib/twofactor';
export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  const { challengeId, code, rememberDevice } = await req.json().catch(() => ({}));
  const v = await verifyChallenge(challengeId, code, 'login', req);
  if (!v.ok) return err(v.error, v.status);
  const b = await store.businessById(v.businessId);
  if (!b) return err('Cuenta no encontrada.', 404);
  setSession(b.id); setStepUpCookie(b.id);
  if (rememberDevice !== false) setDeviceCookie(b.id);
  await audit(b.id, 'login_ok_2fa', req, rememberDevice !== false ? 'dispositivo reconocido 90 días' : 'sin recordar dispositivo');
  return json({ business: publicBusiness(b), twoFactor: 'verified' });
}
