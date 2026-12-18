import { json } from '@/lib/helpers';
import { vapidConfig, pushPublicStatus } from '@/lib/push';
export const dynamic = 'force-dynamic';
export async function GET() {
  const c = vapidConfig();
  return json({ ...pushPublicStatus(), publicKey: c.configured ? c.publicKey : null });
}
