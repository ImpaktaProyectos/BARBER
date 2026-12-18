import { json, err } from '@/lib/helpers';
import { processPushQueue } from '@/lib/push';
import { processWhatsAppQueue } from '@/lib/whatsapp';
export const dynamic = 'force-dynamic';
// Un solo cron para avisos web + WhatsApp. Authorization: Bearer $CRON_SECRET.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) return err('No autorizado.', 401);
  const push = await processPushQueue().catch((e: any) => ({ error: e?.message }));
  const whatsapp = await processWhatsAppQueue().catch(() => []);
  return json({ ok: true, push, whatsapp: { processed: whatsapp.length } });
}
export const POST = GET;
