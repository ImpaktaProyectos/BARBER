import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

// Capa de datos con dos adaptadores reales:
// - Postgres (pg) si existe DATABASE_URL  -> persistente, apto para Vercel.
// - Archivo JSON local si no existe        -> solo desarrollo/prueba.
//   En Vercel sin DATABASE_URL el filesystem es efímero: los datos se pierden.

export type Business = { id: string; name: string; slug: string; email: string; passwordHash: string; openHour: number; closeHour: number; openDays: number[]; createdAt: string; themeColor?: string|null; address?: string|null; coverUrl?: string|null; notifications?: any; ownerPhone?: string|null; reviewUrl?: string|null; twoFactorEnabled?: boolean|null; ownerName?: string|null; professionals?: string[]|null; isTest?: boolean|null };
export type Service = { id: string; businessId: string; name: string; priceCents: number; durationMin: number; featured: boolean; offerPriceCents: number | null; active: boolean; photoUrl?: string|null };
export type Appointment = { id: string; businessId: string; serviceId: string; clientName: string; clientPhone: string; clientEmail?: string | null; date: string; startMin: number; endMin: number; status: string; code: string; createdAt: string };
export type WaitlistEntry = { id: string; businessId: string; serviceId: string | null; clientName: string; clientPhone: string; clientEmail?: string | null; preferredDate: string | null; status: string; createdAt: string };
export type WaQueueItem = { id: string; businessId: string; slug: string; appointmentId: string | null; templateKey: string; category: string; toPhone: string; text: string; vars: Record<string,string>; sendAt: string; status: string; messageId: string | null; error: string | null; dedupeKey: string; createdAt: string };
export type PushSubscription = { id: string; businessId: string; audience: string; endpoint: string; p256dh: string; auth: string; appointmentId: string | null; clientPhone: string | null; userAgent: string | null; active: boolean; createdAt: string; lastSeenAt: string };
export type PushQueueItem = { id: string; businessId: string; subscriptionId: string; appointmentId: string | null; templateKey: string; title: string; body: string; url: string; sendAt: string; status: string; attempts: number; error: string | null; dedupeKey: string; createdAt: string };
export type AuthChallenge = { id: string; businessId: string; purpose: string; codeHash: string; attempts: number; maxAttempts: number; expiresAt: string; usedAt: string|null; createdAt: string; ipHash: string|null };
export type AuditEntry = { id: string; businessId: string; event: string; detail: string|null; ipHash: string|null; userAgent: string|null; createdAt: string };
export type Offer = { id: string; businessId: string; waitlistId: string; date: string; startMin: number; expiresAt: string; status: string; createdAt: string };

export const uid = () => crypto.randomUUID();
export const storageMode = (): 'postgres' | 'blob' | 'file' => (process.env.DATABASE_URL ? 'postgres' : process.env.BLOB_READ_WRITE_TOKEN ? 'blob' : 'file');

/* ---------------- Postgres ---------------- */
let pool: any = null;
let schemaReady: Promise<void> | null = null;
async function db() {
  if (!pool) {
    const { Pool } = await import('pg');
    pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL || '') ? undefined : { rejectUnauthorized: false } });
  }
  if (!schemaReady) {
    schemaReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS businesses (id TEXT PRIMARY KEY, name TEXT NOT NULL, slug TEXT UNIQUE NOT NULL, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, open_hour INT NOT NULL DEFAULT 10, close_hour INT NOT NULL DEFAULT 20, open_days TEXT NOT NULL DEFAULT '[1,2,3,4,5,6]', created_at TIMESTAMPTZ NOT NULL DEFAULT now());
        CREATE TABLE IF NOT EXISTS services (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE, name TEXT NOT NULL, price_cents INT NOT NULL, duration_min INT NOT NULL, featured BOOLEAN NOT NULL DEFAULT false, offer_price_cents INT, active BOOLEAN NOT NULL DEFAULT true);
        CREATE TABLE IF NOT EXISTS appointments (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE, service_id TEXT NOT NULL, client_name TEXT NOT NULL, client_phone TEXT NOT NULL, date TEXT NOT NULL, start_min INT NOT NULL, end_min INT NOT NULL, status TEXT NOT NULL DEFAULT 'booked', code TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
        CREATE TABLE IF NOT EXISTS waitlist (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE, service_id TEXT, client_name TEXT NOT NULL, client_phone TEXT NOT NULL, preferred_date TEXT, status TEXT NOT NULL DEFAULT 'waiting', created_at TIMESTAMPTZ NOT NULL DEFAULT now());
        CREATE TABLE IF NOT EXISTS offers (id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE, waitlist_id TEXT NOT NULL, date TEXT NOT NULL, start_min INT NOT NULL, expires_at TIMESTAMPTZ NOT NULL, status TEXT NOT NULL DEFAULT 'pending', created_at TIMESTAMPTZ NOT NULL DEFAULT now());
        ALTER TABLE appointments ADD COLUMN IF NOT EXISTS client_email TEXT;
        ALTER TABLE waitlist ADD COLUMN IF NOT EXISTS client_email TEXT;
        ALTER TABLE businesses ADD COLUMN IF NOT EXISTS theme_color TEXT;
        ALTER TABLE businesses ADD COLUMN IF NOT EXISTS address TEXT;
        ALTER TABLE businesses ADD COLUMN IF NOT EXISTS cover_url TEXT;
        ALTER TABLE services ADD COLUMN IF NOT EXISTS photo_url TEXT;
        ALTER TABLE businesses ADD COLUMN IF NOT EXISTS notifications TEXT;
        ALTER TABLE businesses ADD COLUMN IF NOT EXISTS owner_phone TEXT;
        ALTER TABLE businesses ADD COLUMN IF NOT EXISTS review_url TEXT;
        ALTER TABLE businesses ADD COLUMN IF NOT EXISTS two_factor_enabled BOOLEAN;
        ALTER TABLE businesses ADD COLUMN IF NOT EXISTS owner_name TEXT;
        ALTER TABLE businesses ADD COLUMN IF NOT EXISTS professionals TEXT;
        ALTER TABLE businesses ADD COLUMN IF NOT EXISTS is_test BOOLEAN NOT NULL DEFAULT false;
        CREATE TABLE IF NOT EXISTS auth_challenges (id TEXT PRIMARY KEY, business_id TEXT NOT NULL, purpose TEXT NOT NULL, code_hash TEXT NOT NULL, attempts INT NOT NULL DEFAULT 0, max_attempts INT NOT NULL DEFAULT 5, expires_at TIMESTAMPTZ NOT NULL, used_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), ip_hash TEXT);
        CREATE INDEX IF NOT EXISTS idx_auth_ch_biz ON auth_challenges(business_id, purpose, created_at);
        CREATE TABLE IF NOT EXISTS auth_audit (id TEXT PRIMARY KEY, business_id TEXT NOT NULL, event TEXT NOT NULL, detail TEXT, ip_hash TEXT, user_agent TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
        CREATE INDEX IF NOT EXISTS idx_auth_audit_biz ON auth_audit(business_id, created_at DESC);
        CREATE TABLE IF NOT EXISTS push_subscriptions (id TEXT PRIMARY KEY, business_id TEXT NOT NULL, audience TEXT NOT NULL, endpoint TEXT UNIQUE NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, appointment_id TEXT, client_phone TEXT, user_agent TEXT, active BOOLEAN NOT NULL DEFAULT true, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now());
        CREATE TABLE IF NOT EXISTS push_queue (id TEXT PRIMARY KEY, business_id TEXT NOT NULL, subscription_id TEXT NOT NULL, appointment_id TEXT, template_key TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, url TEXT NOT NULL, send_at TIMESTAMPTZ NOT NULL, status TEXT NOT NULL DEFAULT 'pending', attempts INT NOT NULL DEFAULT 0, error TEXT, dedupe_key TEXT UNIQUE NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
        CREATE INDEX IF NOT EXISTS idx_push_due ON push_queue(status, send_at);
        CREATE INDEX IF NOT EXISTS idx_push_sub_biz ON push_subscriptions(business_id, audience, active);
        CREATE TABLE IF NOT EXISTS whatsapp_queue (id TEXT PRIMARY KEY, business_id TEXT NOT NULL, slug TEXT NOT NULL, appointment_id TEXT, template_key TEXT NOT NULL, category TEXT NOT NULL, to_phone TEXT NOT NULL, text TEXT NOT NULL, vars TEXT NOT NULL, send_at TIMESTAMPTZ NOT NULL, status TEXT NOT NULL DEFAULT 'pending', message_id TEXT, error TEXT, dedupe_key TEXT UNIQUE NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
        CREATE INDEX IF NOT EXISTS idx_wa_due ON whatsapp_queue(status, send_at);
        CREATE INDEX IF NOT EXISTS idx_appt_biz_date ON appointments(business_id, date);
      `);
    })();
  }
  await schemaReady;
  return pool;
}
const bRow = (r: any): Business => ({ id: r.id, name: r.name, slug: r.slug, email: r.email, passwordHash: r.password_hash, openHour: r.open_hour, closeHour: r.close_hour, openDays: JSON.parse(r.open_days), createdAt: String(r.created_at), themeColor: r.theme_color ?? null, address: r.address ?? null, coverUrl: r.cover_url ?? null, notifications: r.notifications ? JSON.parse(r.notifications) : null, ownerPhone: r.owner_phone ?? null, reviewUrl: r.review_url ?? null, twoFactorEnabled: r.two_factor_enabled ?? null, ownerName: r.owner_name ?? null, professionals: r.professionals ? JSON.parse(r.professionals) : null, isTest: r.is_test ?? null });
const sRow = (r: any): Service => ({ id: r.id, businessId: r.business_id, name: r.name, priceCents: r.price_cents, durationMin: r.duration_min, featured: r.featured, offerPriceCents: r.offer_price_cents, active: r.active, photoUrl: r.photo_url ?? null });
const aRow = (r: any): Appointment => ({ id: r.id, businessId: r.business_id, serviceId: r.service_id, clientName: r.client_name, clientPhone: r.client_phone, clientEmail: r.client_email ?? null, date: r.date, startMin: r.start_min, endMin: r.end_min, status: r.status, code: r.code, createdAt: String(r.created_at) });
const wRow = (r: any): WaitlistEntry => ({ id: r.id, businessId: r.business_id, serviceId: r.service_id, clientName: r.client_name, clientPhone: r.client_phone, clientEmail: r.client_email ?? null, preferredDate: r.preferred_date, status: r.status, createdAt: String(r.created_at) });
const qRow = (r: any): WaQueueItem => ({ id: r.id, businessId: r.business_id, slug: r.slug, appointmentId: r.appointment_id ?? null, templateKey: r.template_key, category: r.category, toPhone: r.to_phone, text: r.text, vars: JSON.parse(r.vars), sendAt: new Date(r.send_at).toISOString(), status: r.status, messageId: r.message_id ?? null, error: r.error ?? null, dedupeKey: r.dedupe_key, createdAt: String(r.created_at) });
const psRow = (r: any): PushSubscription => ({ id: r.id, businessId: r.business_id, audience: r.audience, endpoint: r.endpoint, p256dh: r.p256dh, auth: r.auth, appointmentId: r.appointment_id ?? null, clientPhone: r.client_phone ?? null, userAgent: r.user_agent ?? null, active: r.active, createdAt: String(r.created_at), lastSeenAt: String(r.last_seen_at) });
const pqRow = (r: any): PushQueueItem => ({ id: r.id, businessId: r.business_id, subscriptionId: r.subscription_id, appointmentId: r.appointment_id ?? null, templateKey: r.template_key, title: r.title, body: r.body, url: r.url, sendAt: new Date(r.send_at).toISOString(), status: r.status, attempts: r.attempts, error: r.error ?? null, dedupeKey: r.dedupe_key, createdAt: String(r.created_at) });
const oRow = (r: any): Offer => ({ id: r.id, businessId: r.business_id, waitlistId: r.waitlist_id, date: r.date, startMin: r.start_min, expiresAt: new Date(r.expires_at).toISOString(), status: r.status, createdAt: String(r.created_at) });

/* ---------------- Archivo JSON (dev) ---------------- */
type FileDb = { businesses: Business[]; services: Service[]; appointments: Appointment[]; waitlist: WaitlistEntry[]; offers: Offer[]; waQueue: WaQueueItem[]; pushSubs: PushSubscription[]; pushQueue: PushQueueItem[]; authChallenges: AuthChallenge[]; auditLog: AuditEntry[] };
const empty = (): FileDb => ({ businesses: [], services: [], appointments: [], waitlist: [], offers: [], waQueue: [], pushSubs: [], pushQueue: [], authChallenges: [], auditLog: [] });
function filePath() {
  const dir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
  try { fs.mkdirSync(dir, { recursive: true }); return path.join(dir, 'db.json'); }
  catch { return path.join('/tmp', 'mavia-hair-db.json'); }
}
function readFile(): FileDb {
  try { return { ...empty(), ...JSON.parse(fs.readFileSync(filePath(), 'utf8')) }; } catch { return empty(); }
}
function writeFile(d: FileDb) { fs.writeFileSync(filePath(), JSON.stringify(d, null, 2)); }

/* ---------------- Vercel Blob privado (persistente) ----------------
   Documento JSON único en un store privado. Suficiente para piloto;
   con DATABASE_URL se usa Postgres (recomendado a escala). */
const BLOB_PATH = 'mavia-hair/db.json';
async function readDb(): Promise<FileDb> {
  if (storageMode() !== 'blob') return readFile();
  const { get } = await import('@vercel/blob');
  const r: any = await get(BLOB_PATH, { access: 'private', useCache: false }).catch(() => null);
  if (!r) return empty();
  const text = await new Response(r.stream).text();
  return { ...empty(), ...JSON.parse(text) };
}
async function writeDb(d: FileDb) {
  if (storageMode() !== 'blob') { writeFile(d); return; }
  const { put } = await import('@vercel/blob');
  await put(BLOB_PATH, JSON.stringify(d), { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 0 });
}

/* ---------------- API común ---------------- */
export const store = {
  async createBusiness(b: Business) {
    if (storageMode() === 'postgres') {
      const p = await db();
      await p.query('INSERT INTO businesses(id,name,slug,email,password_hash,open_hour,close_hour,open_days,is_test) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',
        [b.id, b.name, b.slug, b.email, b.passwordHash, b.openHour, b.closeHour, JSON.stringify(b.openDays), !!b.isTest]);
    } else { const d = await readDb(); d.businesses.push(b); await writeDb(d); }
    return b;
  },
  async businessByEmail(email: string): Promise<Business | null> {
    if (storageMode() === 'postgres') { const p = await db(); const r = await p.query('SELECT * FROM businesses WHERE email=$1', [email]); return r.rows[0] ? bRow(r.rows[0]) : null; }
    return (await readDb()).businesses.find((x) => x.email === email) || null;
  },
  async businessBySlug(slug: string): Promise<Business | null> {
    if (storageMode() === 'postgres') { const p = await db(); const r = await p.query('SELECT * FROM businesses WHERE slug=$1', [slug]); return r.rows[0] ? bRow(r.rows[0]) : null; }
    return (await readDb()).businesses.find((x) => x.slug === slug) || null;
  },
  async businessById(id: string): Promise<Business | null> {
    if (storageMode() === 'postgres') { const p = await db(); const r = await p.query('SELECT * FROM businesses WHERE id=$1', [id]); return r.rows[0] ? bRow(r.rows[0]) : null; }
    return (await readDb()).businesses.find((x) => x.id === id) || null;
  },
  async listBusinesses(): Promise<Business[]> {
    if (storageMode() === 'postgres') { const p = await db(); const r = await p.query('SELECT * FROM businesses ORDER BY name'); return r.rows.map(bRow); }
    return (await readDb()).businesses;
  },
  async updateHours(id: string, openHour: number, closeHour: number, openDays: number[]) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('UPDATE businesses SET open_hour=$2,close_hour=$3,open_days=$4 WHERE id=$1', [id, openHour, closeHour, JSON.stringify(openDays)]); }
    else { const d = await readDb(); const b = d.businesses.find((x) => x.id === id); if (b) { b.openHour = openHour; b.closeHour = closeHour; b.openDays = openDays; } await writeDb(d); }
  },
  async updateNotifications(id: string, notifications: any, ownerPhone: string | null) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('UPDATE businesses SET notifications=$2,owner_phone=$3 WHERE id=$1', [id, JSON.stringify(notifications), ownerPhone]); }
    else { const d = await readDb(); const b = d.businesses.find((x) => x.id === id); if (b) { b.notifications = notifications; b.ownerPhone = ownerPhone; } await writeDb(d); }
  },
  async createService(s: Service) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('INSERT INTO services(id,business_id,name,price_cents,duration_min,featured,offer_price_cents,active) VALUES($1,$2,$3,$4,$5,$6,$7,$8)', [s.id, s.businessId, s.name, s.priceCents, s.durationMin, s.featured, s.offerPriceCents, s.active]); }
    else { const d = await readDb(); d.services.push(s); await writeDb(d); }
    return s;
  },
  async listServices(businessId: string, activeOnly = false): Promise<Service[]> {
    if (storageMode() === 'postgres') { const p = await db(); const r = await p.query(`SELECT * FROM services WHERE business_id=$1 ${activeOnly ? 'AND active=true' : ''} ORDER BY featured DESC, name`, [businessId]); return r.rows.map(sRow); }
    return (await readDb()).services.filter((s) => s.businessId === businessId && (!activeOnly || s.active));
  },
  async getService(businessId: string, id: string): Promise<Service | null> {
    const all = await this.listServices(businessId); return all.find((s) => s.id === id) || null;
  },
  async updateService(businessId: string, id: string, patch: Partial<Service>) {
    const cur = await this.getService(businessId, id); if (!cur) return null;
    const next = { ...cur, ...patch, id: cur.id, businessId };
    if (storageMode() === 'postgres') { const p = await db(); await p.query('UPDATE services SET name=$3,price_cents=$4,duration_min=$5,featured=$6,offer_price_cents=$7,active=$8 WHERE id=$1 AND business_id=$2', [id, businessId, next.name, next.priceCents, next.durationMin, next.featured, next.offerPriceCents, next.active]); }
    else { const d = await readDb(); const i = d.services.findIndex((s) => s.id === id && s.businessId === businessId); if (i >= 0) d.services[i] = next; await writeDb(d); }
    return next;
  },
  async listAppointments(businessId: string, date?: string): Promise<Appointment[]> {
    if (storageMode() === 'postgres') {
      const p = await db();
      const r = date ? await p.query('SELECT * FROM appointments WHERE business_id=$1 AND date=$2 ORDER BY start_min', [businessId, date])
                     : await p.query('SELECT * FROM appointments WHERE business_id=$1 ORDER BY date, start_min', [businessId]);
      return r.rows.map(aRow);
    }
    return (await readDb()).appointments.filter((a) => a.businessId === businessId && (!date || a.date === date)).sort((x, y) => x.date.localeCompare(y.date) || x.startMin - y.startMin);
  },
  async getAppointment(businessId: string, id: string): Promise<Appointment | null> {
    const all = await this.listAppointments(businessId); return all.find((a) => a.id === id) || null;
  },
  async hasOverlap(businessId: string, date: string, startMin: number, endMin: number): Promise<boolean> {
    const day = await this.listAppointments(businessId, date);
    return day.some((a) => a.status !== 'cancelled' && startMin < a.endMin && endMin > a.startMin);
  },
  async createAppointment(a: Appointment) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('INSERT INTO appointments(id,business_id,service_id,client_name,client_phone,client_email,date,start_min,end_min,status,code) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)', [a.id, a.businessId, a.serviceId, a.clientName, a.clientPhone, a.clientEmail ?? null, a.date, a.startMin, a.endMin, a.status, a.code]); }
    else { const d = await readDb(); d.appointments.push(a); await writeDb(d); }
    return a;
  },
  async setAppointmentStatus(businessId: string, id: string, status: string) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('UPDATE appointments SET status=$3 WHERE id=$1 AND business_id=$2', [id, businessId, status]); }
    else { const d = await readDb(); const a = d.appointments.find((x) => x.id === id && x.businessId === businessId); if (a) a.status = status; await writeDb(d); }
  },
  async addWaitlist(w: WaitlistEntry) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('INSERT INTO waitlist(id,business_id,service_id,client_name,client_phone,client_email,preferred_date,status) VALUES($1,$2,$3,$4,$5,$6,$7,$8)', [w.id, w.businessId, w.serviceId, w.clientName, w.clientPhone, w.clientEmail ?? null, w.preferredDate, w.status]); }
    else { const d = await readDb(); d.waitlist.push(w); await writeDb(d); }
    return w;
  },
  async listWaitlist(businessId: string): Promise<WaitlistEntry[]> {
    if (storageMode() === 'postgres') { const p = await db(); const r = await p.query('SELECT * FROM waitlist WHERE business_id=$1 ORDER BY created_at ASC', [businessId]); return r.rows.map(wRow); }
    return (await readDb()).waitlist.filter((w) => w.businessId === businessId).sort((x, y) => x.createdAt.localeCompare(y.createdAt));
  },
  async setWaitlistStatus(businessId: string, id: string, status: string) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('UPDATE waitlist SET status=$3 WHERE id=$1 AND business_id=$2', [id, businessId, status]); }
    else { const d = await readDb(); const w = d.waitlist.find((x) => x.id === id && x.businessId === businessId); if (w) w.status = status; await writeDb(d); }
  },
  async createOffer(o: Offer) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('INSERT INTO offers(id,business_id,waitlist_id,date,start_min,expires_at,status) VALUES($1,$2,$3,$4,$5,$6,$7)', [o.id, o.businessId, o.waitlistId, o.date, o.startMin, o.expiresAt, o.status]); }
    else { const d = await readDb(); d.offers.push(o); await writeDb(d); }
    return o;
  },
  async listOffers(businessId: string): Promise<Offer[]> {
    if (storageMode() === 'postgres') { const p = await db(); const r = await p.query('SELECT * FROM offers WHERE business_id=$1 ORDER BY created_at DESC', [businessId]); return r.rows.map(oRow); }
    return (await readDb()).offers.filter((o) => o.businessId === businessId).sort((x, y) => y.createdAt.localeCompare(x.createdAt));
  },
  async setOfferStatus(businessId: string, id: string, status: string) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('UPDATE offers SET status=$3 WHERE id=$1 AND business_id=$2', [id, businessId, status]); }
    else { const d = await readDb(); const o = d.offers.find((x) => x.id === id && x.businessId === businessId); if (o) o.status = status; await writeDb(d); }
  },

  async enqueueWhatsApp(q: WaQueueItem): Promise<WaQueueItem> {
    if (storageMode() === 'postgres') { const p = await db();
      const r = await p.query('INSERT INTO whatsapp_queue(id,business_id,slug,appointment_id,template_key,category,to_phone,text,vars,send_at,status,dedupe_key) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT(dedupe_key) DO UPDATE SET dedupe_key=EXCLUDED.dedupe_key RETURNING *',
        [q.id,q.businessId,q.slug,q.appointmentId,q.templateKey,q.category,q.toPhone,q.text,JSON.stringify(q.vars),q.sendAt,q.status,q.dedupeKey]);
      return qRow(r.rows[0]); }
    const d = await readDb(); const ex = d.waQueue.find((x) => x.dedupeKey === q.dedupeKey);
    if (ex) return ex; d.waQueue.push(q); await writeDb(d); return q;
  },
  async dueWhatsApp(nowIso: string, limit = 50): Promise<WaQueueItem[]> {
    if (storageMode() === 'postgres') { const p = await db(); const r = await p.query("SELECT * FROM whatsapp_queue WHERE status='pending' AND send_at<=$1 ORDER BY send_at LIMIT $2", [nowIso, limit]); return r.rows.map(qRow); }
    return (await readDb()).waQueue.filter((q) => q.status === 'pending' && q.sendAt <= nowIso).sort((a,b)=>a.sendAt.localeCompare(b.sendAt)).slice(0, limit);
  },
  async updateWhatsApp(id: string, patch: Partial<WaQueueItem>) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('UPDATE whatsapp_queue SET status=COALESCE($2,status),message_id=COALESCE($3,message_id),error=$4 WHERE id=$1', [id, patch.status ?? null, patch.messageId ?? null, patch.error ?? null]); }
    else { const d = await readDb(); const q = d.waQueue.find((x) => x.id === id); if (q) Object.assign(q, patch); await writeDb(d); }
  },
  async updateWhatsAppByMessageId(messageId: string, status: string) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('UPDATE whatsapp_queue SET status=$2 WHERE message_id=$1', [messageId, status]); }
    else { const d = await readDb(); const q = d.waQueue.find((x) => x.messageId === messageId); if (q) q.status = status; await writeDb(d); }
  },
  async listWhatsApp(businessId: string): Promise<WaQueueItem[]> {
    if (storageMode() === 'postgres') { const p = await db(); const r = await p.query('SELECT * FROM whatsapp_queue WHERE business_id=$1 ORDER BY send_at DESC LIMIT 50', [businessId]); return r.rows.map(qRow); }
    return (await readDb()).waQueue.filter((q) => q.businessId === businessId).sort((a,b)=>b.sendAt.localeCompare(a.sendAt)).slice(0,50);
  },

  async updateBranding(id: string, patch: { themeColor?: string|null; address?: string|null; coverUrl?: string|null; ownerName?: string|null; professionals?: string[]|null; isTest?: boolean|null }) {
    if (storageMode() === 'postgres') { const p = await db();
      await p.query('UPDATE businesses SET theme_color=COALESCE($2,theme_color),address=COALESCE($3,address),cover_url=COALESCE($4,cover_url),owner_name=$5,professionals=$6 WHERE id=$1',
        [id, patch.themeColor ?? null, patch.address ?? null, patch.coverUrl ?? null, patch.ownerName ?? null, patch.professionals ? JSON.stringify(patch.professionals) : null]); }
    else { const d = await readDb(); const b = d.businesses.find((x) => x.id === id);
      if (b) { if (patch.themeColor !== undefined) b.themeColor = patch.themeColor; if (patch.address !== undefined) b.address = patch.address; if (patch.coverUrl !== undefined) b.coverUrl = patch.coverUrl; if (patch.ownerName !== undefined) b.ownerName = patch.ownerName; if (patch.professionals !== undefined) b.professionals = patch.professionals; }
      await writeDb(d); }
  },
  async updateReviewUrl(id: string, reviewUrl: string | null) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('UPDATE businesses SET review_url=$2 WHERE id=$1', [id, reviewUrl]); }
    else { const d = await readDb(); const b = d.businesses.find((x) => x.id === id); if (b) b.reviewUrl = reviewUrl; await writeDb(d); }
  },
  async upsertPushSub(sub: PushSubscription): Promise<PushSubscription> {
    if (storageMode() === 'postgres') { const p = await db();
      const r = await p.query(`INSERT INTO push_subscriptions(id,business_id,audience,endpoint,p256dh,auth,appointment_id,client_phone,user_agent,active,last_seen_at)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,true,now())
        ON CONFLICT(endpoint) DO UPDATE SET business_id=EXCLUDED.business_id,audience=EXCLUDED.audience,p256dh=EXCLUDED.p256dh,auth=EXCLUDED.auth,appointment_id=EXCLUDED.appointment_id,client_phone=EXCLUDED.client_phone,user_agent=EXCLUDED.user_agent,active=true,last_seen_at=now() RETURNING *`,
        [sub.id,sub.businessId,sub.audience,sub.endpoint,sub.p256dh,sub.auth,sub.appointmentId,sub.clientPhone,sub.userAgent]);
      return psRow(r.rows[0]); }
    const d = await readDb(); const ex = d.pushSubs.find((x) => x.endpoint === sub.endpoint);
    if (ex) { Object.assign(ex, sub, { id: ex.id, createdAt: ex.createdAt, active: true }); await writeDb(d); return ex; }
    d.pushSubs.push(sub); await writeDb(d); return sub;
  },
  async listPushSubs(businessId: string, audience?: string): Promise<PushSubscription[]> {
    if (storageMode() === 'postgres') { const p = await db(); const r = audience
      ? await p.query('SELECT * FROM push_subscriptions WHERE business_id=$1 AND audience=$2 AND active=true', [businessId, audience])
      : await p.query('SELECT * FROM push_subscriptions WHERE business_id=$1 AND active=true', [businessId]); return r.rows.map(psRow); }
    return (await readDb()).pushSubs.filter((x) => x.businessId === businessId && x.active && (!audience || x.audience === audience));
  },
  async getPushSub(id: string): Promise<PushSubscription | null> {
    if (storageMode() === 'postgres') { const p = await db(); const r = await p.query('SELECT * FROM push_subscriptions WHERE id=$1', [id]); return r.rows[0] ? psRow(r.rows[0]) : null; }
    return (await readDb()).pushSubs.find((x) => x.id === id) || null;
  },
  async deactivatePushSub(id: string) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('UPDATE push_subscriptions SET active=false WHERE id=$1', [id]); }
    else { const d = await readDb(); const x = d.pushSubs.find((s) => s.id === id); if (x) x.active = false; await writeDb(d); }
  },
  async deactivatePushByEndpoint(endpoint: string) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('UPDATE push_subscriptions SET active=false WHERE endpoint=$1', [endpoint]); }
    else { const d = await readDb(); const x = d.pushSubs.find((s) => s.endpoint === endpoint); if (x) x.active = false; await writeDb(d); }
  },
  async enqueuePush(q: PushQueueItem): Promise<PushQueueItem> {
    if (storageMode() === 'postgres') { const p = await db();
      const r = await p.query(`INSERT INTO push_queue(id,business_id,subscription_id,appointment_id,template_key,title,body,url,send_at,status,dedupe_key)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) ON CONFLICT(dedupe_key) DO UPDATE SET dedupe_key=EXCLUDED.dedupe_key RETURNING *`,
        [q.id,q.businessId,q.subscriptionId,q.appointmentId,q.templateKey,q.title,q.body,q.url,q.sendAt,q.status,q.dedupeKey]);
      return pqRow(r.rows[0]); }
    const d = await readDb(); const ex = d.pushQueue.find((x) => x.dedupeKey === q.dedupeKey);
    if (ex) return ex; d.pushQueue.push(q); await writeDb(d); return q;
  },
  async duePush(nowIso: string, limit = 50): Promise<PushQueueItem[]> {
    if (storageMode() === 'postgres') { const p = await db(); const r = await p.query("SELECT * FROM push_queue WHERE status='pending' AND send_at<=$1 ORDER BY send_at LIMIT $2", [nowIso, limit]); return r.rows.map(pqRow); }
    return (await readDb()).pushQueue.filter((q) => q.status === 'pending' && q.sendAt <= nowIso).sort((a,b)=>a.sendAt.localeCompare(b.sendAt)).slice(0, limit);
  },
  async updatePush(id: string, patch: Partial<PushQueueItem>) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('UPDATE push_queue SET status=COALESCE($2,status),attempts=COALESCE($3,attempts),error=$4,send_at=COALESCE($5,send_at) WHERE id=$1', [id, patch.status ?? null, patch.attempts ?? null, patch.error ?? null, patch.sendAt ?? null]); }
    else { const d = await readDb(); const q = d.pushQueue.find((x) => x.id === id); if (q) Object.assign(q, patch); await writeDb(d); }
  },
  async listPushQueue(businessId: string): Promise<PushQueueItem[]> {
    if (storageMode() === 'postgres') { const p = await db(); const r = await p.query('SELECT * FROM push_queue WHERE business_id=$1 ORDER BY send_at DESC LIMIT 50', [businessId]); return r.rows.map(pqRow); }
    return (await readDb()).pushQueue.filter((q) => q.businessId === businessId).sort((a,b)=>b.sendAt.localeCompare(a.sendAt)).slice(0,50);
  },
  async cancelPushForAppointment(appointmentId: string) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query("UPDATE push_queue SET status='cancelled' WHERE appointment_id=$1 AND status='pending' AND template_key LIKE 'recordatorio%'", [appointmentId]); }
    else { const d = await readDb(); d.pushQueue.forEach((q) => { if (q.appointmentId === appointmentId && q.status === 'pending' && q.templateKey.startsWith('recordatorio')) q.status = 'cancelled'; }); await writeDb(d); }
  },
  async updatePassword(id: string, passwordHash: string) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('UPDATE businesses SET password_hash=$2 WHERE id=$1', [id, passwordHash]); }
    else { const d = await readDb(); const b = d.businesses.find((x) => x.id === id); if (b) b.passwordHash = passwordHash; await writeDb(d); }
  },
  async setTwoFactor(id: string, enabled: boolean) {
    if (storageMode() === 'postgres') { const p = await db(); await p.query('UPDATE businesses SET two_factor_enabled=$2 WHERE id=$1', [id, enabled]); }
    else { const d = await readDb(); const b = d.businesses.find((x) => x.id === id); if (b) b.twoFactorEnabled = enabled; await writeDb(d); }
  },
  async createChallenge(c: AuthChallenge) {
    if (storageMode() === 'postgres') { const p = await db();
      await p.query("UPDATE auth_challenges SET used_at=now() WHERE business_id=$1 AND purpose=$2 AND used_at IS NULL", [c.businessId, c.purpose]);
      await p.query('INSERT INTO auth_challenges(id,business_id,purpose,code_hash,attempts,max_attempts,expires_at,used_at,created_at,ip_hash) VALUES($1,$2,$3,$4,0,$5,$6,NULL,$7,$8)',
        [c.id,c.businessId,c.purpose,c.codeHash,c.maxAttempts,c.expiresAt,c.createdAt,c.ipHash]); }
    else { const d = await readDb(); d.authChallenges.forEach((x)=>{ if(x.businessId===c.businessId&&x.purpose===c.purpose&&!x.usedAt) x.usedAt=new Date().toISOString(); });
      d.authChallenges.push(c); d.authChallenges=d.authChallenges.slice(-200); await writeDb(d); }
    return c;
  },
  async getChallenge(id: string): Promise<AuthChallenge|null> {
    if (storageMode() === 'postgres') { const p = await db(); const r = await p.query('SELECT * FROM auth_challenges WHERE id=$1',[id]);
      if(!r.rows[0]) return null; const x=r.rows[0];
      return { id:x.id,businessId:x.business_id,purpose:x.purpose,codeHash:x.code_hash,attempts:x.attempts,maxAttempts:x.max_attempts,expiresAt:new Date(x.expires_at).toISOString(),usedAt:x.used_at?new Date(x.used_at).toISOString():null,createdAt:new Date(x.created_at).toISOString(),ipHash:x.ip_hash??null }; }
    return (await readDb()).authChallenges.find((x)=>x.id===id)||null;
  },
  async updateChallenge(id: string, patch: Partial<AuthChallenge>) {
    if (storageMode() === 'postgres') { const p = await db();
      await p.query('UPDATE auth_challenges SET attempts=COALESCE($2,attempts),used_at=COALESCE($3,used_at) WHERE id=$1',[id,patch.attempts??null,patch.usedAt??null]); }
    else { const d=await readDb(); const c=d.authChallenges.find((x)=>x.id===id); if(c) Object.assign(c,patch); await writeDb(d); }
  },
  async recentChallenges(businessId: string, purpose: string, sinceIso: string): Promise<number> {
    if (storageMode() === 'postgres') { const p=await db(); const r=await p.query('SELECT count(*)::int AS n FROM auth_challenges WHERE business_id=$1 AND purpose=$2 AND created_at>=$3',[businessId,purpose,sinceIso]); return r.rows[0].n; }
    return (await readDb()).authChallenges.filter((x)=>x.businessId===businessId&&x.purpose===purpose&&x.createdAt>=sinceIso).length;
  },
  async addAudit(e: AuditEntry) {
    if (storageMode() === 'postgres') { const p=await db(); await p.query('INSERT INTO auth_audit(id,business_id,event,detail,ip_hash,user_agent,created_at) VALUES($1,$2,$3,$4,$5,$6,$7)',[e.id,e.businessId,e.event,e.detail,e.ipHash,e.userAgent,e.createdAt]); }
    else { const d=await readDb(); d.auditLog.push(e); d.auditLog=d.auditLog.slice(-500); await writeDb(d); }
  },
  async listAudit(businessId: string, limit=30): Promise<AuditEntry[]> {
    if (storageMode() === 'postgres') { const p=await db(); const r=await p.query('SELECT * FROM auth_audit WHERE business_id=$1 ORDER BY created_at DESC LIMIT $2',[businessId,limit]);
      return r.rows.map((x:any)=>({id:x.id,businessId:x.business_id,event:x.event,detail:x.detail??null,ipHash:x.ip_hash??null,userAgent:x.user_agent??null,createdAt:new Date(x.created_at).toISOString()})); }
    return (await readDb()).auditLog.filter((x)=>x.businessId===businessId).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,limit);
  },

};

// Solo barberías reales en el buscador público: fuera cuentas de prueba/demo/smoke.
// No borra nada: las oculta. Heurística para las creadas antes del flag isTest.
export function isTestBusiness(b: Business): boolean {
  if (b.isTest) return true;
  const email = (b.email || '').toLowerCase(), slug = (b.slug || '').toLowerCase(), name = (b.name || '').toLowerCase();
  if (/@(test|example|demo|smoke)\./.test(email) || email.endsWith('@test.es')) return true;
  if (/^(a|b|demo|test|smoke|prueba)-[a-z0-9]{5,}$/.test(slug)) return true;
  if (/\b(demo|smoke|prueba|test)\b/.test(name) || /^barber[ií]a [ab] [a-z0-9]{5,}$/.test(name)) return true;
  return false;
}
