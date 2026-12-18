export type NotifTemplate = { key: string; label: string; when: string; audience: 'cliente' | 'dueno'; text: string };
export const NOTIF_DEFAULTS: NotifTemplate[] = [
 {key:'confirmacion',label:'Confirmación de reserva',when:'Al reservar',audience:'cliente',text:'Hola {nombre}, tu cita en {salon} está confirmada: {servicio} el {fecha} a las {hora} con {profesional}. Si necesitas cambiarla o cancelarla: {enlace}'},
 {key:'recordatorio_24h',label:'Recordatorio 24 h antes',when:'24 horas antes',audience:'cliente',text:'Hola {nombre}, te recordamos tu cita mañana en {salon}: {servicio} el {fecha} a las {hora}. Si no puedes venir, avísanos aquí: {enlace}'},
 {key:'recordatorio_2h',label:'Recordatorio 2 h antes',when:'2 horas antes',audience:'cliente',text:'Hola {nombre}, tu cita en {salon} es hoy a las {hora} ({servicio}). Te esperamos. Para cualquier cambio: {enlace}'},
 {key:'confirmacion_asistencia',label:'Confirmación de asistencia',when:'Antes de la cita',audience:'cliente',text:'Hola {nombre}, ¿confirmas tu cita en {salon} el {fecha} a las {hora} para {servicio}? Respóndenos a este mensaje, por favor.'},
 {key:'cambio',label:'Cambio de cita',when:'Al mover la cita',audience:'cliente',text:'Hola {nombre}, tu cita en {salon} se ha cambiado: {servicio} el {fecha} a las {hora} con {profesional}. Detalle: {enlace}'},
 {key:'cancelacion_cliente',label:'Cancelación por el cliente',when:'Al cancelar el cliente',audience:'cliente',text:'Hola {nombre}, tu cita en {salon} del {fecha} a las {hora} ({servicio}) ha quedado cancelada. Cuando quieras, reserva de nuevo aquí: {enlace}'},
 {key:'cancelacion_salon',label:'Cancelación por el salón',when:'Al cancelar el salón',audience:'cliente',text:'Hola {nombre}, sentimos decirte que tenemos que cancelar tu cita en {salon} del {fecha} a las {hora} ({servicio}). Elige otro momento aquí: {enlace} Perdona las molestias.'},
 {key:'hueco_espera',label:'Hueco libre · lista de espera',when:'Al liberarse un hueco',audience:'cliente',text:'Hola {nombre}, se ha liberado un hueco en {salon} el {fecha} a las {hora} para {servicio}. Es para la primera persona que lo confirme: {enlace}'},
 {key:'no_presentado',label:'No presentado',when:'Tras no venir',audience:'cliente',text:'Hola {nombre}, hoy no has podido venir a tu cita en {salon} de las {hora} ({servicio}). Si quieres, reserva otro momento aquí: {enlace}'},
 {key:'gracias_resena',label:'Gracias y reseña',when:'Tras la visita',audience:'cliente',text:'Gracias por venir a {salon}, {nombre}. Si te ha gustado el {servicio}, nos ayudas mucho con una reseña aquí: {resenas} Y para tu próxima cita: {enlace}'},
 {key:'proximo_corte',label:'Próximo corte',when:'A las semanas del corte',audience:'cliente',text:'Hola {nombre}, ya toca repasar el corte en {salon}. Reserva tu momento aquí: {enlace}'},
 {key:'mantenimiento_color',label:'Mantenimiento de color',when:'Al tocar el color',audience:'cliente',text:'Hola {nombre}, es buen momento para el mantenimiento de tu color en {salon}. Reserva aquí: {enlace}'},
 {key:'inactivo',label:'Cliente inactivo',when:'Sin venir un tiempo',audience:'cliente',text:'Hola {nombre}, hace tiempo que no te vemos por {salon}. Te guardamos sitio: reserva aquí {enlace}'},
 {key:'cumpleanos',label:'Cumpleaños',when:'El día de su cumpleaños',audience:'cliente',text:'¡Feliz cumpleaños, {nombre}! Desde {salon} te deseamos un gran día. Cuando quieras celebrarlo con un buen corte: {enlace}'},
 {key:'resumen_diario_dueno',label:'Resumen diario · dueño',when:'Cada mañana',audience:'dueno',text:'Resumen de hoy en {salon}: revisa tus citas del {fecha} y los huecos libres en tu panel: {enlace}'},
 {key:'nueva_reserva_dueno',label:'Nueva reserva · dueño',when:'Al entrar una reserva',audience:'dueno',text:'Nueva reserva en {salon}: {nombre} · {servicio} el {fecha} a las {hora} con {profesional}. Panel: {enlace}'},
];
export type NotifSettings = Record<string, { text: string; enabled: boolean }>;
export const fillTemplate = (text: string, vars: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? `{${k}}`);
export const waLink = (phone: string, text: string) => {
  const d = (phone || '').replace(/\D/g, '');
  const full = d.length === 9 ? '34' + d : d;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
};
