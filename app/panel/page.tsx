'use client';
import { useEffect, useState, useCallback } from 'react';
import PushOptIn from '../components/PushOptIn';
const fmtMin=(m:number)=>`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
const eur=(c:number)=>{const v=c/100;return (Number.isInteger(v)?String(v):v.toFixed(2).replace('.',','))+' €';};
const localToday=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
const STATUS:any={booked:'Reservada',done:'Finalizada',cancelled:'Cancelada',blocked:'Bloqueo'};
const DAYS=['D','L','M','X','J','V','S'];
const I=({d}:{d:string})=>(<svg viewBox="0 0 24 24" aria-hidden="true"><path d={d}/></svg>);
const NAV=[['hoy','Hoy','M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z'],['agenda','Agenda','M5 5h14v16H5zM5 10h14M8 3v4M16 3v4'],['clientes','Clientes','M16 19c0-2-1.8-3-4-3s-4 1-4 3M12 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M19 19c0-1.6-1-2.6-2.5-3M17.5 4.5a3.5 3.5 0 0 1 0 6.5'],['servicios','Servicios','M6 6l12 12M18 6L6 18M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6'],['mas','Más','M5 12h.01M12 12h.01M19 12h.01']];
export default function Panel(){
 const [biz,setBiz]=useState<any>(null);const [tab,setTab]=useState('hoy');
 const [appts,setAppts]=useState<any[]>([]);const [services,setServices]=useState<any[]>([]);
 const [waitlist,setWaitlist]=useState<any[]>([]);const [offers,setOffers]=useState<any[]>([]);
 const [date,setDate]=useState(localToday());const [msg,setMsg]=useState('');
 const [svcForm,setSvcForm]=useState<any>({name:'',price:'',durationMin:30,featured:false,offerPrice:''});
 const [editId,setEditId]=useState<string|null>(null);const [now,setNow]=useState(new Date());
 const [nextOpen,setNextOpen]=useState(false);const [sheet,setSheet]=useState('');
 const [form,setForm]=useState<any>({clientName:'',clientPhone:'',serviceId:'',date:localToday(),time:'10:00',durationMin:30,label:''});
 const [theme,setTheme]=useState('sistema');const [notifs,setNotifs]=useState<any[]>([]);const [ownerPhone,setOwnerPhone]=useState('');const [openNotif,setOpenNotif]=useState('');const [notifPhone,setNotifPhone]=useState('');const [reviewUrl,setReviewUrl]=useState('');const [pushInfo,setPushInfo]=useState<any>(null);const [metric,setMetric]=useState('');const [sec,setSec]=useState<any>(null);const [pwForm,setPwForm]=useState<any>({current:'',next:'',code:'',challengeId:''});const [q,setQ]=useState('');const [agendaView,setAgendaView]=useState('dia');
 useEffect(()=>{const t=setInterval(()=>setNow(new Date()),30000);setTheme(localStorage.getItem('mh-theme')||'sistema');return()=>clearInterval(t);},[]);
 const load=useCallback(async()=>{const me=await fetch('/api/auth/me');if(!me.ok){location.href='/login';return;}
  setBiz((await me.json()).business);
  const [a,w]=await Promise.all([fetch('/api/appointments').then(r=>r.json()),fetch('/api/waitlist').then(r=>r.json())]);
  fetch('/api/auth/2fa').then(r=>r.json()).then(setSec).catch(()=>{});fetch('/api/notifications').then(r=>r.json()).then(n=>{setNotifs(n.templates||[]);setOwnerPhone(n.ownerPhone||'');setReviewUrl(n.reviewUrl||'');setPushInfo(n.push||null);}).catch(()=>{});setAppts(a.appointments||[]);setServices(a.services||[]);setWaitlist(w.waitlist||[]);setOffers(w.offers||[]);},[]);
 useEffect(()=>{load();},[load]);
 if(!biz)return <main className="wrap"><p className="muted">Cargando tu panel…</p></main>;
 const svc=(id:string)=>services.find(s=>s.id===id);const svcName=(id:string)=>id?svc(id)?.name||'Servicio':'Bloqueo';
 const today=localToday();const nowMin=now.getHours()*60+now.getMinutes();
 const dayAppts=appts.filter(a=>a.date===today&&a.status!=='cancelled').sort((x,y)=>x.startMin-y.startMin);
 const real=dayAppts.filter(a=>a.status!=='blocked');
 // Próxima = futura o en curso por hora, nunca cobrar una futura
 const upcoming=appts.filter(a=>a.status==='booked'&&(a.date>today||(a.date===today&&a.endMin>nowMin))).sort((x,y)=>x.date.localeCompare(y.date)||x.startMin-y.startMin);
 const next=upcoming[0]||null;const inCourse=!!next&&next.date===today&&next.startMin<=nowMin&&nowMin<next.endMin;
 const minsTo=next&&next.date===today?next.startMin-nowMin:null;
 const rel=!next?'':inCourse?'En curso':minsTo!==null&&minsTo>0&&minsTo<=120?`En ${minsTo} min`:next.date===today?`Hoy, ${fmtMin(next.startMin)}`:next.date;
 const priceOf=(a:any)=>{const s=svc(a.serviceId);return s?(s.offerPriceCents??s.priceCents):0;};
 const cobrado=real.filter(a=>a.status==='done').reduce((t,a)=>t+priceOf(a),0);
 const previsto=real.reduce((t,a)=>t+priceOf(a),0);
 const openMin=biz.openDays.includes(now.getDay())?(biz.closeHour-biz.openHour)*60:0;
 const busyMin=dayAppts.reduce((t,a)=>t+(a.endMin-a.startMin),0);
 const ocup=openMin?Math.min(100,Math.round(busyMin/openMin*100)):0;
 const tickets=real.filter(a=>a.status==='done');
 const clientes=new Set(real.map(a=>a.clientPhone||a.clientName)).size;
 // huecos libres hoy desde ahora
 const gaps:any[]=[];{let cur=Math.max(biz.openHour*60,nowMin);const sorted=[...dayAppts].sort((x,y)=>x.startMin-y.startMin);
  for(const a of sorted){if(a.startMin>cur)gaps.push({from:cur,to:a.startMin});cur=Math.max(cur,a.endMin);}
  if(cur<biz.closeHour*60)gaps.push({from:cur,to:biz.closeHour*60});}
 const huecoMin=gaps.reduce((t,g)=>t+(g.to-g.from),0);
 const fmtDur=(m:number)=>m>=60?`${Math.floor(m/60)} h${m%60?` ${m%60} min`:''}`:`${m} min`;
 const publicUrl=`${location.origin}/${biz.slug}`;
 const waPhone=(ph:string)=>{const d=(ph||'').replace(/\D/g,'');return d.length===9?'34'+d:d;};
 const dateLabel=new Intl.DateTimeFormat('es-ES',{weekday:'short',day:'numeric',month:'short'}).format(now);
 async function setStatus(id:string,status:string){const r=await fetch(`/api/appointments/${id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({status})});
  const data=await r.json();setMsg(data.offer?`Hueco ofrecido a ${data.offer.clientName}.`:'');load();}
 async function createAppt(e:any){e.preventDefault();const[h,m]=form.time.split(':').map(Number);
  const body=sheet==='bloquear'?{block:true,label:form.label,date:form.date,startMin:h*60+m,durationMin:Number(form.durationMin)}
   :{clientName:form.clientName,clientPhone:form.clientPhone,serviceId:form.serviceId||services[0]?.id,date:form.date,startMin:h*60+m};
  const r=await fetch('/api/appointments',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const d=await r.json();if(r.ok){setSheet('');setMsg(sheet==='bloquear'?'Tiempo bloqueado.':'Cita creada.');load();}else setMsg(d.error||'No se pudo crear.');}
 async function saveService(e:any){e.preventDefault();const url=editId?`/api/services/${editId}`:'/api/services';
  await fetch(url,{method:editId?'PATCH':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(svcForm)});
  setSvcForm({name:'',price:'',durationMin:30,featured:false,offerPrice:''});setEditId(null);load();}
 async function offerAction(id:string,action:string){const r=await fetch(`/api/offers/${id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({action})});
  const d=await r.json();setMsg(r.ok?'Hecho.':d.error);load();}
 async function saveHours(e:any){e.preventDefault();await fetch('/api/settings',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({openHour:biz.openHour,closeHour:biz.closeHour,openDays:biz.openDays})});setMsg('Horario guardado.');load();}
 async function saveBrand(){const r=await fetch('/api/settings',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({themeColor:biz.themeColor||'',address:biz.address||'',coverUrl:biz.coverUrl||'',ownerName:biz.ownerName||'',professionals:Array.isArray(biz.professionals)?biz.professionals.join(', '):(biz.professionals||'')})});setMsg(r.ok?'Marca guardada: se usa en reservas, correos y calendario.':'No se pudo guardar la marca.');if(r.ok)load();}
 async function toggle2fa(enabled:boolean,code?:string,challengeId?:string){const r=await fetch('/api/auth/2fa',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({enabled,code,challengeId})});const d=await r.json().catch(()=>({}));
  if(r.status===202&&d.stepUpRequired){const c=prompt(`Te hemos enviado un código a ${d.maskedEmail}. Escríbelo para desactivar la verificación:`);if(c)toggle2fa(false,c,d.challengeId);return;}
  setMsg(r.ok?(enabled?'Verificación en dos pasos activada.':'Verificación en dos pasos desactivada.'):(d.error||'No se pudo cambiar.'));load();}
 async function changePassword(e:any){e.preventDefault();const r=await fetch('/api/auth/password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({currentPassword:pwForm.current,newPassword:pwForm.next,code:pwForm.code||undefined,challengeId:pwForm.challengeId||undefined})});const d=await r.json().catch(()=>({}));
  if(r.status===202&&d.stepUpRequired){setPwForm({...pwForm,challengeId:d.challengeId});setMsg(`Te hemos enviado un código a ${d.maskedEmail}. Escríbelo y confirma el cambio.`);return;}
  if(r.ok){setPwForm({current:'',next:'',code:'',challengeId:''});setMsg('Contraseña cambiada.');load();}else setMsg(d.error||'No se pudo cambiar la contraseña.');}
 function applyTheme(t:string){setTheme(t);if(t==='sistema'){localStorage.removeItem('mh-theme');delete document.documentElement.dataset.theme;}
  else{localStorage.setItem('mh-theme',t);document.documentElement.dataset.theme=t;}}
 const fill=(text:string)=>{const a=next;const vars:any={nombre:a?.clientName||'cliente',salon:biz.name,servicio:a?svcName(a.serviceId):'tu servicio',fecha:a?a.date:today,hora:a?fmtMin(a.startMin):'',profesional:'el equipo',enlace:publicUrl,resenas:reviewUrl||publicUrl};return text.replace(/\{(\w+)\}/g,(_:any,k:string)=>vars[k]??`{${k}}`);};
 const saveNotifs=async(list:any[],phone:string)=>{const templates:any={};list.forEach(t=>templates[t.key]={text:t.text,enabled:t.enabled});
  const r=await fetch('/api/notifications',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({templates,ownerPhone:phone,reviewUrl})});
  const d=await r.json().catch(()=>({}));if(r.ok){setNotifs(d.templates||list);setReviewUrl(d.reviewUrl||'');setMsg('Avisos guardados.');}else setMsg(d.error||'No se pudieron guardar los avisos.');};
 const Row=({a}:any)=>(<div className="listrow"><div style={{flex:1}}><b className="nexttime">{fmtMin(a.startMin)}</b> · {a.clientName}
   <br/><span className="muted small">{svcName(a.serviceId)} · {a.endMin-a.startMin} min</span></div>
   <span className={`pill ${a.status}`}>{STATUS[a.status]}</span>
   {a.status==='booked'&&<><button className="btn small secondary" onClick={()=>setStatus(a.id,'done')}>Finalizar</button>
   <button className="btn small danger" onClick={()=>setStatus(a.id,'cancelled')}>Cancelar</button></>}
   {a.status==='blocked'&&<button className="btn small danger" onClick={()=>setStatus(a.id,'cancelled')}>Quitar</button>}</div>);
 const metrics:[string,string,string][]=[['Facturación',eur(cobrado),`Cobrado hoy ${eur(cobrado)} · Previsto ${eur(previsto)} · Pendiente ${eur(previsto-cobrado)}`],
  ['Ocupación',openMin?`${ocup} %`:'—',`${fmtDur(busyMin)} ocupados de ${fmtDur(openMin)} disponibles hoy`],
  ['Reservas',String(real.length),`${real.length===1?'1 reserva':'Reservas'} hoy: ${real.filter(a=>a.status==='booked').length} pendientes, ${tickets.length} finalizadas`],
  ['Ticket medio',tickets.length?eur(Math.round(cobrado/tickets.length)):'—',tickets.length?`Sobre ${tickets.length} ${tickets.length===1?'ticket cobrado':'tickets cobrados'} hoy`:'Sin tickets cobrados hoy todavía'],
  ['Clientes',String(clientes),`${clientes} ${clientes===1?'persona con cita':'personas con cita'} hoy`],
  ['Huecos',fmtDur(huecoMin),gaps.length?gaps.map(g=>`${fmtMin(g.from)}–${fmtMin(g.to)}`).join(' · '):'Sin huecos hoy']];
 return(<main className="wrap">
  {msg&&<div className="success" role="status">{msg}</div>}
  {tab==='hoy'&&<>
   <div className="toprow"><h1>Hoy</h1><span className="datebtn">{dateLabel}</span></div>
   <div className="sectionhead"><h2>{inCourse?'En curso':'Próxima cita'}</h2>{next&&<span className="rel">{rel}</span>}</div>
   {next?<>
    <div className="nextcard"><span className="bar"/><span className="nexttime">{fmtMin(next.startMin)}</span>
     <button type="button" className="nextmain" aria-expanded={nextOpen} onClick={()=>setNextOpen(!nextOpen)}>
      <b>{next.clientName}</b><span>{svcName(next.serviceId)} · {next.endMin-next.startMin} min</span></button>
     {inCourse?<button className="btn small" onClick={()=>setStatus(next.id,'done')}>Finalizar</button>
      :<button className="btn small secondary" onClick={()=>setNextOpen(!nextOpen)}>Ver cita</button>}
     <button type="button" className="chev" aria-label={nextOpen?'Plegar':'Desplegar'} onClick={()=>setNextOpen(!nextOpen)}>{nextOpen?'▴':'▾'}</button></div>
    {nextOpen&&<div className="detail"><p className="muted small">{fmtMin(next.startMin)}–{fmtMin(next.endMin)} · {STATUS[next.status]} · código {next.code}
      {svc(next.serviceId)&&<> · {eur(priceOf(next))}</>}<br/>{next.clientPhone}</p>
     <div className="row"><a className="btn small secondary" href={`tel:${next.clientPhone}`}>Llamar</a>
      <a className="btn small secondary" target="_blank" href={`https://wa.me/${waPhone(next.clientPhone)}`}>WhatsApp</a>
      <button className="btn small danger" onClick={()=>setStatus(next.id,'cancelled')}>Cancelar cita</button></div></div>}
   </>:<p className="muted">Sin próximas citas. Crea una o comparte tu enlace.</p>}
   <div className="actions2"><button className="btn" onClick={()=>setSheet('nueva')}>+ Nueva cita</button>
    <button className="btn secondary" onClick={()=>setSheet('bloquear')}>Bloquear</button></div>
   {sheet&&<form className="card" onSubmit={createAppt}><h2>{sheet==='bloquear'?'Bloquear tiempo':'Nueva cita'}</h2>
    {sheet==='nueva'?<><label>Nombre<input required value={form.clientName} onChange={e=>setForm({...form,clientName:e.target.value})}/></label>
     <label>Teléfono<input type="tel" value={form.clientPhone} onChange={e=>setForm({...form,clientPhone:e.target.value})}/></label>
     <label>Servicio<select value={form.serviceId||services[0]?.id||''} onChange={e=>setForm({...form,serviceId:e.target.value})}>
      {services.map(s=><option key={s.id} value={s.id}>{s.name} · {s.durationMin} min · {eur(s.offerPriceCents??s.priceCents)}</option>)}</select></label></>
    :<><label>Motivo<input value={form.label} onChange={e=>setForm({...form,label:e.target.value})} placeholder="Descanso"/></label>
     <label>Duración (min)<input type="number" min="5" step="5" value={form.durationMin} onChange={e=>setForm({...form,durationMin:e.target.value})}/></label></>}
    <div className="row"><label>Día<input type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/></label>
     <label>Hora<input type="time" value={form.time} onChange={e=>setForm({...form,time:e.target.value})}/></label></div>
    <div className="row"><button className="btn">{sheet==='bloquear'?'Bloquear':'Crear cita'}</button>
     <button type="button" className="btn secondary" onClick={()=>setSheet('')}>Cerrar</button></div></form>}
   <div className="metrics">{metrics.map(([label,value,detail])=>(
    <button key={label} className="metric" onClick={()=>setMetric(metric===label?'':label)} aria-expanded={metric===label}>
     <span>{label}<i>›</i></span><b>{value}</b></button>))}</div>
   {metric&&<p className="muted small" style={{marginTop:10}}>{metrics.find(m=>m[0]===metric)?.[2]}</p>}
   <div className="sectionhead"><h2>Huecos de hoy</h2><button className="datebtn" style={{color:'var(--accent)'}} onClick={()=>setTab('agenda')}>Ver agenda</button></div>
   {gaps.length===0?<p className="muted">Sin huecos hoy.</p>:gaps.slice(0,3).map((g,i)=>(
    <div className="listrow" key={i}><div style={{flex:1}}><b className="nexttime">{fmtMin(g.from)} – {fmtMin(g.to)}</b>
     <br/><span className="muted small">{fmtDur(g.to-g.from)} disponible</span></div>
     <button className="chev" aria-label="Reservar en este hueco" onClick={()=>{setForm({...form,date:today,time:fmtMin(g.from)});setSheet('nueva');}}>+</button></div>))}
  </>}
  {tab==='agenda'&&<><div className="toprow"><h1>Agenda</h1>
    <button className="btn small" onClick={()=>{setTab('hoy');setSheet('nueva');}}>+ Nueva cita</button></div>
   <div className="row">{[['dia','Día'],['semana','Semana']].map(([k,l])=>(<button key={k} className={`slot ${agendaView===k?'on':''}`} onClick={()=>setAgendaView(k)}>{l}</button>))}</div>
   <label>Día<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>
   {agendaView==='semana'&&<div className="card">{Array.from({length:7},(_,i)=>{const d=new Date(date+'T12:00:00');d.setDate(d.getDate()-((d.getDay()+6)%7)+i);
     const iso=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
     const n=appts.filter(a=>a.date===iso&&a.status==='booked').length;
     return <button key={iso} className="listrow" onClick={()=>{setDate(iso);setAgendaView('dia');}}>
      <span style={{flex:1}}><b>{new Intl.DateTimeFormat('es-ES',{weekday:'short',day:'numeric',month:'short'}).format(d)}</b></span>
      <span className="muted small">{n} {n===1?'cita':'citas'}</span></button>;})}</div>}
   {agendaView==='dia'&&date===today&&<p className="muted small">— Hora actual {fmtMin(nowMin)}</p>}
   {appts.filter(a=>a.date===date&&a.status!=='cancelled').length===0&&<p className="muted">Sin citas ese día.</p>}
   {appts.filter(a=>a.date===date&&a.status!=='cancelled').map(a=><Row key={a.id} a={a}/>)}</>}
  {tab==='clientes'&&<><h1>Clientes</h1>
   {[...new Map(appts.filter(a=>a.status!=='blocked').map(a=>[a.clientPhone||a.clientName,a])).values()].length===0&&<p className="muted">Aún no hay clientes con reserva.</p>}
   {[...new Map(appts.filter(a=>a.status!=='blocked').map(a=>[a.clientPhone||a.clientName,a])).values()].map((a:any)=>(
    <div className="listrow" key={a.id}><div style={{flex:1}}><b>{a.clientName}</b>
     <br/><span className="muted small">Última cita {a.date} · {svcName(a.serviceId)}</span></div>
     {a.clientPhone&&<a className="btn small secondary" href={`tel:${a.clientPhone}`}>Llamar</a>}</div>))}</>}
  {tab==='servicios'&&<><div className="toprow"><h1>Servicios</h1></div>
   <input type="search" placeholder="Buscar servicio" value={q} onChange={e=>setQ(e.target.value)} aria-label="Buscar servicio"/>
   {services.filter(s=>s.name.toLowerCase().includes(q.toLowerCase())).map(s=>(<button className="listrow" key={s.id} onClick={()=>{setEditId(s.id);setSvcForm({name:s.name,price:s.priceCents/100,durationMin:s.durationMin,featured:s.featured,offerPrice:s.offerPriceCents!=null?s.offerPriceCents/100:'',active:s.active});}}>
    <div style={{flex:1}}><b>{s.name}</b>{s.featured&&<> <span className="pill">Destacado</span></>}{!s.active&&<> <span className="pill cancelled">Oculto</span></>}
     <br/><span className="muted small">{s.durationMin} min · {s.active?'Online':'Oculto'}</span></div>
    <span className="price">{s.offerPriceCents!=null&&<span className="strike">{eur(s.priceCents)}</span>}{eur(s.offerPriceCents??s.priceCents)}</span></button>))}
   <form className="card" onSubmit={saveService}><h2>{editId?'Editar servicio':'+ Nuevo servicio'}</h2>
    <label>Nombre<input required value={svcForm.name} onChange={e=>setSvcForm({...svcForm,name:e.target.value})}/></label>
    <div className="row"><label>Precio €<input type="number" step="0.5" min="0" value={svcForm.price} onChange={e=>setSvcForm({...svcForm,price:e.target.value})}/></label>
     <label>Duración min<input type="number" min="5" step="5" value={svcForm.durationMin} onChange={e=>setSvcForm({...svcForm,durationMin:e.target.value})}/></label>
     <label>Oferta €<input type="number" step="0.5" min="0" value={svcForm.offerPrice} onChange={e=>setSvcForm({...svcForm,offerPrice:e.target.value})}/></label></div>
    <label className="small"><input type="checkbox" style={{width:'auto'}} checked={svcForm.featured} onChange={e=>setSvcForm({...svcForm,featured:e.target.checked})}/> Destacar</label>
    {editId&&<label className="small" style={{marginLeft:14}}><input type="checkbox" style={{width:'auto'}} checked={svcForm.active!==false} onChange={e=>setSvcForm({...svcForm,active:e.target.checked})}/> Visible</label>}
    <button className="btn full" style={{marginTop:10}}>{editId?'Guardar cambios':'Añadir servicio'}</button></form>
   <div className="row"><button className="btn secondary" onClick={()=>{navigator.clipboard?.writeText(publicUrl);setMsg('Enlace del catálogo copiado.');}}>Copiar enlace</button><a className="btn secondary" href={`/${biz.slug}`} target="_blank">Ver como cliente</a></div></>}
  {tab==='mas'&&<><h1>Más</h1><p className="muted">{biz.name}</p>
   <h2>Reservas</h2>
   <div className="listrow"><div style={{flex:1}}><b>Enlace de reservas</b><br/><span className="muted small" style={{wordBreak:'break-all'}}>{publicUrl}</span></div>
    <button className="btn small secondary" onClick={()=>{navigator.clipboard?.writeText(publicUrl);setMsg('Enlace copiado.');}}>Copiar</button>
    <a className="btn small secondary" href={`/${biz.slug}`} target="_blank">Ver</a></div>
   <h2>Gestión · Lista de espera ({waitlist.filter(w=>w.status==='waiting').length})</h2>
   {offers.filter(o=>o.status==='pending').map(o=>{const w=waitlist.find(x=>x.id===o.waitlistId);
    return <div className="listrow" key={o.id}><div style={{flex:1}}><b>{w?.clientName||'Cliente'}</b>
     <br/><span className="muted small">Hueco {o.date} {fmtMin(o.startMin)}</span></div>
     <button className="btn small" onClick={()=>offerAction(o.id,'accept')}>Confirmar</button>
     <button className="btn small danger" onClick={()=>offerAction(o.id,'reject')}>Rechazar</button></div>;})}
   {waitlist.map((w,i)=>(<div className="listrow" key={w.id}><div style={{flex:1}}><b>{i+1}. {w.clientName}</b>
     <br/><span className="muted small">{w.status}{w.serviceId?` · ${svcName(w.serviceId)}`:''}</span></div></div>))}
   <h2>Configuración · Tu marca (reservas, correos y calendario)</h2>
   <div className="card">
    <label>Color de tu salón<input type="color" value={/^#[0-9a-f]{6}$/i.test(biz.themeColor||'')?biz.themeColor:'#2451DC'} onChange={e=>setBiz({...biz,themeColor:e.target.value})} style={{height:48,padding:4}}/></label>
    <label>Dirección (sale en la reserva, el correo y el calendario)<input value={biz.address||''} onChange={e=>setBiz({...biz,address:e.target.value})} placeholder="Calle Mayor 1, Cuenca"/></label>
    <label>Tu nombre (para que te encuentren en el buscador)<input value={biz.ownerName||''} onChange={e=>setBiz({...biz,ownerName:e.target.value})} placeholder="Ej. Roberto"/></label>
    <label>Equipo / profesionales (separados por comas)<input value={Array.isArray(biz.professionals)?biz.professionals.join(', '):(biz.professionals||'')} onChange={e=>setBiz({...biz,professionals:e.target.value})} placeholder="Ej. Roberto, Lucía, Marco"/></label>
    <label>Foto de portada / logo (URL https)<input type="url" value={biz.coverUrl||''} onChange={e=>setBiz({...biz,coverUrl:e.target.value})} placeholder="https://…"/></label>
    <p className="muted small">Los correos salen con tu nombre y color desde el dominio de MAVIA; si el cliente responde, te llega a {biz.email}.</p>
    <button className="btn small" onClick={saveBrand}>Guardar marca</button>
   </div>
   <h2>Configuración · Reseñas</h2>
   <div className="card">
    <label>Enlace de reseñas de tu salón (Google, etc.)
     <input type="url" inputMode="url" value={reviewUrl} onChange={e=>setReviewUrl(e.target.value)} placeholder="https://g.page/r/tu-salon/review"/></label>
    <p className="muted small">Se guarda por salón y rellena la variable {'{resenas}'} en el aviso «Gracias y reseña». Sin enlace, {'{resenas}'} usa tu página de reservas.</p>
    {(()=>{const t=notifs.find(x=>x.key==='gracias_resena');return t?<p className="muted small">Vista previa: {fill(t.text)}</p>:null;})()}
    <div className="row" style={{marginTop:8}}>
     <button className="btn small" onClick={()=>saveNotifs(notifs,ownerPhone)}>Guardar enlace</button>
     {reviewUrl&&<a className="btn small secondary" href={reviewUrl} target="_blank" rel="noreferrer">Probar enlace</a>}
    </div>
   </div>
   <h2>Avisos y notificaciones</h2>
   <PushOptIn audience="panel"/>
   {pushInfo&&<p className="muted small">Dispositivos del panel suscritos: {pushInfo.panelDevices} · clientes suscritos: {pushInfo.clientDevices}. {pushInfo.note}</p>}
   <p className="muted small">Mensajes predeterminados editables por salón. Variables: {'{nombre} {salon} {servicio} {fecha} {hora} {profesional} {enlace} {resenas}'}. Hoy se envían en un toque por WhatsApp con el mensaje ya escrito; el envío automático directo por la Cloud API de Meta (sin GoHighLevel) está <b>sin conectar</b> hasta dar de alta el número del salón.</p>
   <label>Tu WhatsApp (avisos al dueño)<input type="tel" value={ownerPhone} onChange={e=>setOwnerPhone(e.target.value)} placeholder="600 000 000"/></label>
   {notifs.map(t=>{const phone=t.audience==='dueno'?ownerPhone:(notifPhone||next?.clientPhone||'');const text=fill(t.text);return(
    <div className="card" key={t.key} style={{marginTop:10}}>
     <button className="listrow" style={{width:'100%'}} aria-expanded={openNotif===t.key} onClick={()=>setOpenNotif(openNotif===t.key?'':t.key)}>
      <span style={{flex:1}}><b>{t.label}</b><br/><span className="muted small">{t.when} · {t.enabled?'Activo':'Desactivado'}</span></span><span>{openNotif===t.key?'▴':'▾'}</span></button>
     {openNotif===t.key&&<div>
      <label>Mensaje<textarea rows={4} value={t.text} onChange={e=>setNotifs(notifs.map(x=>x.key===t.key?{...x,text:e.target.value}:x))}/></label>
      <p className="muted small">Vista previa: {text}</p>
      <label className="small"><input type="checkbox" style={{width:'auto'}} checked={t.enabled} onChange={e=>setNotifs(notifs.map(x=>x.key===t.key?{...x,enabled:e.target.checked}:x))}/> Aviso activo</label>
      {t.audience==='cliente'&&<label>WhatsApp del cliente<input type="tel" value={notifPhone||next?.clientPhone||''} onChange={e=>setNotifPhone(e.target.value)} placeholder="600 000 000"/></label>}
      <div className="row" style={{marginTop:10}}>
       <a className="btn small" target="_blank" rel="noreferrer" href={phone?`https://wa.me/${waPhone(phone)}?text=${encodeURIComponent(text)}`:'#'} aria-disabled={!phone}>Enviar por WhatsApp</a>
       <button className="btn small secondary" onClick={()=>{navigator.clipboard?.writeText(text);setMsg('Mensaje copiado.');}}>Copiar</button>
       <button className="btn small secondary" onClick={()=>saveNotifs(notifs,ownerPhone)}>Guardar avisos</button>
      </div>{!phone&&<p className="muted small">Pon un teléfono para poder enviarlo en un toque.</p>}
     </div>}
    </div>);})}
   <h2>Gestión · Horario</h2>
   <form className="card" onSubmit={saveHours}><div className="row">
    <label>Abre<input type="number" min="0" max="23" value={biz.openHour} onChange={e=>setBiz({...biz,openHour:Number(e.target.value)})}/></label>
    <label>Cierra<input type="number" min="1" max="24" value={biz.closeHour} onChange={e=>setBiz({...biz,closeHour:Number(e.target.value)})}/></label></div>
    <div className="row">{DAYS.map((label,i)=>(<button type="button" key={i} className={`slot ${biz.openDays.includes(i)?'on':''}`}
     onClick={()=>setBiz({...biz,openDays:biz.openDays.includes(i)?biz.openDays.filter((x:number)=>x!==i):[...biz.openDays,i]})}>{label}</button>))}</div>
    <button className="btn full" style={{marginTop:14}}>Guardar horario</button></form>
   <h2>Seguridad · Verificación en dos pasos</h2>
   <div className="card">
    {sec?<>
     <p className="small"><b>{sec.enabled?'Activada':'Desactivada'}</b> · Correo corporativo: <b>{sec.emailConfigured?'activo':'sin activar'}</b> · Este dispositivo: <b>{sec.deviceRecognized?'reconocido':'no reconocido'}</b></p>
     <p className="muted small">{sec.emailConfigured
       ?`Al entrar desde un dispositivo nuevo pediremos un código de 6 dígitos enviado a ${sec.maskedEmail} (caduca en 10 minutos, 5 intentos). Cambiar la contraseña o desactivar esto también pide código.`
       :'El código por correo se activará en cuanto el correo corporativo esté activo. Mientras tanto no te bloqueamos la entrada y cada acceso queda registrado abajo.'}</p>
     <div className="row">{sec.enabled
       ?<button className="btn small secondary" onClick={()=>toggle2fa(false)}>Desactivar verificación</button>
       :<button className="btn small" onClick={()=>toggle2fa(true)}>Activar verificación</button>}</div>
     <form onSubmit={changePassword} style={{marginTop:14}}>
      <b>Cambiar contraseña</b>
      <label>Contraseña actual<input type="password" required value={pwForm.current} onChange={e=>setPwForm({...pwForm,current:e.target.value})} autoComplete="current-password"/></label>
      <label>Nueva contraseña<input type="password" required minLength={8} value={pwForm.next} onChange={e=>setPwForm({...pwForm,next:e.target.value})} autoComplete="new-password"/></label>
      {pwForm.challengeId&&<label>Código enviado a tu correo<input inputMode="numeric" maxLength={6} value={pwForm.code} onChange={e=>setPwForm({...pwForm,code:e.target.value.replace(/\D/g,'')})} placeholder="123456"/></label>}
      <button className="btn small">{pwForm.challengeId?'Confirmar con código':'Cambiar contraseña'}</button>
     </form>
     {sec.audit?.length>0&&<><b style={{display:'block',marginTop:14}}>Actividad reciente</b>
      {sec.audit.slice(0,8).map((a:any)=>(<p className="muted small" key={a.id}>{new Date(a.createdAt).toLocaleString('es-ES')} · {a.event}{a.detail?` · ${a.detail}`:''}</p>))}</>}
    </>:<p className="muted small">Cargando seguridad…</p>}
   </div>
   <h2>Preferencias · Apariencia</h2>
   <div className="row">{[['sistema','Sistema'],['light','Claro'],['dark','Oscuro']].map(([k,label])=>(
    <button key={k} className={`slot ${theme===k?'on':''}`} onClick={()=>applyTheme(k)}>{label}</button>))}</div>
   <button className="btn secondary full" style={{marginTop:20}} onClick={async()=>{await fetch('/api/auth/logout',{method:'POST'});location.href='/';}}>Salir</button></>}
  <nav className="bottomnav" aria-label="Principal">{NAV.map(([k,label,d])=>(
   <button key={k} className={tab===k?'on':''} aria-current={tab===k?'page':undefined} onClick={()=>setTab(k)}><I d={d}/>{label}</button>))}</nav>
 </main>);
}
