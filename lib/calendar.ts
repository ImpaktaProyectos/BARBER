// Calendario nativo 1 clic: .ics (Apple/Android/Outlook) + enlaces Google/Outlook.
// Hora local Europe/Madrid con VTIMEZONE; UID estable por cita para actualizar/cancelar.
export type CalEvent = { uid: string; title: string; description?: string; location?: string; url?: string;
  date: string; startMin: number; endMin: number; organizerName: string; organizerEmail?: string;
  attendeeName?: string; attendeeEmail?: string | null; method?: 'REQUEST'|'CANCEL'; sequence?: number };
const pad=(n:number)=>String(n).padStart(2,'0');
const local=(date:string,min:number)=>`${date.replace(/-/g,'')}T${pad(Math.floor(min/60)%24)}${pad(min%60)}00`;
// Madrid -> UTC (CET/CEST) sin dependencias
export function madridUtc(date:string,min:number):Date{
  const [y,m,d]=date.split('-').map(Number);
  const guess=Date.UTC(y,m-1,d,Math.floor(min/60),min%60);
  const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Madrid',hour12:false,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}).formatToParts(new Date(guess));
  const p:any={}; for(const x of parts)p[x.type]=x.value;
  const asUtc=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour%24,+p.minute);
  return new Date(guess-(asUtc-guess));
}
const utcFmt=(d:Date)=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
const esc=(s:string)=>s.replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
function fold(line:string){ // RFC5545: líneas <=75 octetos
  const out:string[]=[]; let cur='';
  for(const ch of line){ if(Buffer.byteLength(cur+ch)>73){out.push(cur);cur=' '+ch;} else cur+=ch; }
  out.push(cur); return out.join('\r\n');
}
const VTIMEZONE=['BEGIN:VTIMEZONE','TZID:Europe/Madrid','X-LIC-LOCATION:Europe/Madrid',
 'BEGIN:DAYLIGHT','TZOFFSETFROM:+0100','TZOFFSETTO:+0200','TZNAME:CEST','DTSTART:19700329T020000','RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU','END:DAYLIGHT',
 'BEGIN:STANDARD','TZOFFSETFROM:+0200','TZOFFSETTO:+0100','TZNAME:CET','DTSTART:19701025T030000','RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU','END:STANDARD','END:VTIMEZONE'];
export function buildIcs(e:CalEvent):string{
  const method=e.method||'REQUEST';
  const lines=['BEGIN:VCALENDAR','PRODID:-//MAVIA HAIR//Reservas//ES','VERSION:2.0','CALSCALE:GREGORIAN',`METHOD:${method}`,
   'X-WR-CALNAME:MAVIA HAIR','X-WR-TIMEZONE:Europe/Madrid',...VTIMEZONE,'BEGIN:VEVENT',
   `UID:${e.uid}`,`DTSTAMP:${utcFmt(new Date())}`,`SEQUENCE:${e.sequence??(method==='CANCEL'?1:0)}`,
   `DTSTART;TZID=Europe/Madrid:${local(e.date,e.startMin)}`,`DTEND;TZID=Europe/Madrid:${local(e.date,e.endMin)}`,
   `SUMMARY:${esc(e.title)}`, e.description?`DESCRIPTION:${esc(e.description)}`:'', e.location?`LOCATION:${esc(e.location)}`:'',
   e.url?`URL:${e.url}`:'', `STATUS:${method==='CANCEL'?'CANCELLED':'CONFIRMED'}`, 'TRANSP:OPAQUE',
   `ORGANIZER;CN=${esc(e.organizerName)}:mailto:${e.organizerEmail||'citas@mavia-hair.vercel.app'}`,
   e.attendeeEmail?`ATTENDEE;CN=${esc(e.attendeeName||'Cliente')};ROLE=REQ-PARTICIPANT;PARTSTAT=ACCEPTED;RSVP=FALSE:mailto:${e.attendeeEmail}`:'',
   ...(method==='CANCEL'?[]:[
     'BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${esc('Recordatorio: '+e.title)}`,'TRIGGER:-P1D','END:VALARM',
     'BEGIN:VALARM','ACTION:DISPLAY',`DESCRIPTION:${esc('En 2 horas: '+e.title)}`,'TRIGGER:-PT2H','END:VALARM']),
   'END:VEVENT','END:VCALENDAR'].filter(Boolean);
  return lines.map(fold).join('\r\n')+'\r\n';
}
export function calendarLinks(e:CalEvent, icsUrl:string){
  const s=utcFmt(madridUtc(e.date,e.startMin)), en=utcFmt(madridUtc(e.date,e.endMin));
  const q=new URLSearchParams({action:'TEMPLATE',text:e.title,dates:`${s}/${en}`,details:e.description||'',location:e.location||'',ctz:'Europe/Madrid'});
  const o=new URLSearchParams({path:'/calendar/action/compose',rru:'addevent',subject:e.title,startdt:madridUtc(e.date,e.startMin).toISOString(),enddt:madridUtc(e.date,e.endMin).toISOString(),body:e.description||'',location:e.location||''});
  return { ics:icsUrl, apple:icsUrl, android:icsUrl,
    google:`https://calendar.google.com/calendar/render?${q}`,
    outlook:`https://outlook.live.com/calendar/0/deeplink/compose?${o}` };
}
