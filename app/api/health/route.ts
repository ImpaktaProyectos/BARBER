import { json } from '@/lib/helpers';
import { storageMode } from '@/lib/store';
import { emailConfigured, emailDomain } from '@/lib/email';
import { pushConfigured } from '@/lib/push';
export const dynamic = 'force-dynamic';
export async function GET() {
  return json({ ok: true, app: 'mavia-hair', storage: storageMode(), persistent: storageMode() !== 'file', authSecretSet: !!process.env.AUTH_SECRET, emailConfigured: emailConfigured(), emailDomain: emailDomain() || null, pushConfigured: pushConfigured(), whatsappConfigured: !!(process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_ACCESS_TOKEN) || !!process.env.WHATSAPP_SALONS_JSON });
}
