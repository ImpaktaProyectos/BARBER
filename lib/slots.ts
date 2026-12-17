import { store, Business, Service } from './store';
import { fmtMin } from './helpers';

// Huecos reales: horario del negocio, paso de 30 min, duración del servicio,
// sin solapar citas activas. Día cerrado -> [].
export async function freeSlots(b: Business, service: Service, date: string) {
  const dow = new Date(date + 'T12:00:00Z').getUTCDay();
  if (!b.openDays.includes(dow)) return [];
  const day = await store.listAppointments(b.id, date);
  const busy = day.filter((a) => a.status !== 'cancelled');
  const now = new Date();
  const isToday = date === now.toISOString().slice(0, 10);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const slots: { startMin: number; time: string }[] = [];
  for (let start = b.openHour * 60; start + service.durationMin <= b.closeHour * 60; start += 30) {
    const end = start + service.durationMin;
    if (isToday && start <= nowMin) continue;
    if (busy.some((a) => start < a.endMin && end > a.startMin)) continue;
    slots.push({ startMin: start, time: fmtMin(start) });
  }
  return slots;
}
