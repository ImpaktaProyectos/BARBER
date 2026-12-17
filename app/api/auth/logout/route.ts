import { json } from '@/lib/helpers';
import { clearSession } from '@/lib/auth';
export async function POST() { clearSession(); return json({ ok: true }); }
