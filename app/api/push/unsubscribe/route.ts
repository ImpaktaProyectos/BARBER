import { json, err } from '@/lib/helpers';
import { store } from '@/lib/store';
export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  const d = await req.json().catch(() => ({}));
  if (typeof d.endpoint !== 'string' || !d.endpoint) return err('Falta el endpoint.');
  await store.deactivatePushByEndpoint(d.endpoint);
  return json({ ok: true });
}
