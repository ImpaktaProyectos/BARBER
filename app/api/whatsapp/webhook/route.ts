import { json } from '@/lib/helpers';
import { store } from '@/lib/store';
export const dynamic = 'force-dynamic';
// Verificación del webhook de Meta: hub.verify_token debe coincidir con WHATSAPP_VERIFY_TOKEN.
export async function GET(req: Request) {
  const u = new URL(req.url);
  const mode = u.searchParams.get('hub.mode'), token = u.searchParams.get('hub.verify_token'), challenge = u.searchParams.get('hub.challenge');
  if (mode === 'subscribe' && process.env.WHATSAPP_VERIFY_TOKEN && token === process.env.WHATSAPP_VERIFY_TOKEN)
    return new Response(challenge || '', { status: 200, headers: { 'Content-Type': 'text/plain' } });
  return new Response('Forbidden', { status: 403 });
}
// Estados de entrega (sent/delivered/read/failed) -> cola. Mensajes entrantes: se registran, no se responde solo.
export async function POST(req: Request) {
  const d: any = await req.json().catch(() => ({}));
  for (const entry of d.entry || []) for (const change of entry.changes || []) {
    for (const st of change.value?.statuses || []) {
      if (st.id && st.status) await store.updateWhatsAppByMessageId(st.id, st.status === 'failed' ? 'error' : st.status);
    }
    for (const msg of change.value?.messages || []) console.log('[whatsapp] entrante de', msg.from, msg.type);
  }
  return json({ ok: true });
}
