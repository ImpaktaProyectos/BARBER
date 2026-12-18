import { json } from '@/lib/helpers';
import { storageMode } from '@/lib/store';
import { emailConfigured } from '@/lib/email';
export const dynamic = 'force-dynamic';
export async function GET() {
  return json({ ok: true, app: 'mavia-hair', storage: storageMode(), persistent: storageMode() !== 'file', authSecretSet: !!process.env.AUTH_SECRET, emailConfigured: emailConfigured() });
}
