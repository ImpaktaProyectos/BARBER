import { json, err } from '@/lib/helpers';
import { processPushQueue } from '@/lib/push';
export const dynamic = 'force-dynamic';
// Cola vencida. Vercel Cron / cron externo: Authorization: Bearer $CRON_SECRET, cada 5 min si se puede.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) return err('No autorizado.', 401);
  return json({ ok: true, ...(await processPushQueue()) });
}
export const POST = GET;
