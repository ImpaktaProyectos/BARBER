import { json, err } from '@/lib/helpers';
import { store } from '@/lib/store';
import { issueChallenge, maskedEmail } from '@/lib/twofactor';
export const dynamic = 'force-dynamic';
// Reenvío: exige challengeId previo (no revela cuentas) y respeta rate limit 5/hora.
export async function POST(req: Request) {
  const { challengeId } = await req.json().catch(() => ({}));
  const prev = challengeId ? await store.getChallenge(challengeId) : null;
  if (!prev || prev.purpose !== 'login') return err('Vuelve a iniciar sesión para pedir un código.', 400);
  const b = await store.businessById(prev.businessId);
  if (!b) return err('Cuenta no encontrada.', 404);
  const ch = await issueChallenge(b, 'login', req);
  if (!ch.ok) return err(ch.error, ch.status);
  return json({ twoFactorRequired: true, challengeId: ch.challengeId, maskedEmail: maskedEmail(b.email), expiresInSec: ch.expiresInSec }, 202);
}
