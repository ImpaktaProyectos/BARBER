import { json, err } from '@/lib/helpers';
import { processQueues } from '@/lib/queues';
export const dynamic = 'force-dynamic';
// Un solo cron para avisos web + WhatsApp. Authorization: Bearer $CRON_SECRET.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) return err('No autorizado.', 401);
  const r: any = await processQueues(true);
  return json({ ok: true, push: r.push, whatsapp: r.whatsapp });
}
export const POST = GET;
