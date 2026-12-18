import { json, err } from '@/lib/helpers';
import { processWhatsAppQueue } from '@/lib/whatsapp';
export const dynamic = 'force-dynamic';
// Procesa la cola vencida. Pensado para Vercel Cron (Authorization: Bearer CRON_SECRET) cada 5-15 min.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) return err('No autorizado.', 401);
  const results = await processWhatsAppQueue();
  return json({ ok: true, processed: results.length, results });
}
export const POST = GET;
