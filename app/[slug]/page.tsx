'use client';
import { useEffect, useMemo, useState } from 'react';
import PushOptIn from '../components/PushOptIn';
const eur=(c:number)=>{const v=c/100;return (Number.isInteger(v)?String(v):v.toFixed(2).replace('.',','))+' €';};
const iso=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const parse=(s:string)=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12);};
const addDays=(s:string,n:number)=>{const d=parse(s);d.setDate(d.getDate()+n);return iso(d);};
const fmtMin=(m:number)=>`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
const DOW=['D','L','M','X','J','V','S'];
export default function PublicPage({params}:{params:{slug:string}}){
 const [biz,setBiz]=useState<any>(null);const [services,setServices]=useState<any[]>([]);
 const [step,setStep]=useState(1);const [serviceId,setServiceId]=useState('');
 const [date,setDate]=useState(iso(new Date()));const [slots,setSlots]=useState<any[]>([]);
 const [startMin,setStartMin]=useState<number|null>(null);
 const [name,setName]=useState('');const [phone,setPhone]=useState('');const [email,setEmail]=useState('');
 const [error,setError]=useState('');const [done,setDone]=useState<any>(null);const [waitDone,setWaitDone]=useState<any>(null);
 const [showWait,setShowWait]=useState(false);const [showManage,setShowManage]=useState(false);
 const [code,setCode]=useState('');const [saveData,setSaveData]=useState(true);const [hasSaved,setHasSaved]=useState(false);const [isFav,setIsFav]=useState(false);const [managed,setManaged]=useState<any>(null);const [busy,setBusy]=useState(false);
 const svc=services.find(s=>s.id===serviceId);
 const price=svc?(svc.offerPriceCents??svc.priceCents):0;
 const salon=/^#[0-9a-f]{6}$/i.test(biz?.themeColor||'')?biz.themeColor:(/barber[ií]a norte/i.test(biz?.name||'')?'#245445':'#2451DC');
 const location=biz?.address||biz?.location||biz?.city||'';
 const cover=biz?.coverUrl||biz?.photoUrl||biz?.imageUrl||'';
 useEffect(()=>{try{const d=JSON.parse(localStorage.getItem('mh-client-data')||'null');
   if(d){setName(d.name||'');setPhone(d.phone||'');setEmail(d.email||'');setHasSaved(true);}
   const f=JSON.parse(localStorage.getItem('mh-favorite-salon')||'null');if(f?.slug===params.slug)setIsFav(true);}catch{}},[params.slug]);
 useEffect(()=>{fetch(`/api/public/${params.slug}`).then(async r=>{
  if(!r.ok){setError('Esta peluquería no existe.');return;}
  const d=await r.json();setBiz(d.business);setServices(d.services);
  const q=new URLSearchParams(location.search).get('servicio');
  const pre=d.services.find((s:any)=>s.id===q);if(pre)setServiceId(pre.id);else if(d.services[0])setServiceId(d.services[0].id);});},[params.slug]);
 useEffect(()=>{if(!serviceId||!date)return;setStartMin(null);
  fetch(`/api/public/${params.slug}/slots?date=${date}&serviceId=${serviceId}`).then(r=>r.json()).then(d=>setSlots(d.slots||[]));},[params.slug,serviceId,date]);
 const week=useMemo(()=>{const d=parse(date);const monday=addDays(date,-((d.getDay()+6)%7));
  return Array.from({length:7},(_,i)=>addDays(monday,i));},[date]);
 const monthLabel=parse(date).toLocaleDateString('es-ES',{month:'long'}).replace(/^./,c=>c.toUpperCase());
 const dateLabel=parse(date).toLocaleDateString('es-ES',{weekday:'long',day:'numeric'}).replace(/^./,c=>c.toUpperCase());
 async function firstSlot(){setBusy(true);setError('');
  for(let i=0;i<21;i++){const d=addDays(iso(new Date()),i);
   const r=await fetch(`/api/public/${params.slug}/slots?date=${d}&serviceId=${serviceId}`);const j=await r.json();
   if(j.slots?.length){setDate(d);setTimeout(()=>setStartMin(j.slots[0].startMin),350);setBusy(false);return;}}
  setBusy(false);setError('No hay huecos en los próximos 21 días. Apúntate a la lista de espera.');}
 function persistData(){try{if(saveData){localStorage.setItem('mh-client-data',JSON.stringify({name:name.trim(),phone:phone.trim(),email:email.trim()}));setHasSaved(true);}
   else localStorage.removeItem('mh-client-data');}catch{}}
 function saveFavorite(){try{localStorage.setItem('mh-favorite-salon',JSON.stringify({slug:params.slug,name:biz?.name||params.slug}));setIsFav(true);}catch{}}
 function forgetData(){try{localStorage.removeItem('mh-client-data');}catch{}setHasSaved(false);setSaveData(false);}
 async function book(e:any){e.preventDefault();setError('');if(startMin===null){setError('Elige una hora.');setStep(2);return;}
  setBusy(true);
  const r=await fetch(`/api/public/${params.slug}/book`,{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({clientName:name,clientPhone:phone,clientEmail:email||undefined,serviceId,date,startMin})});
  const d=await r.json();setBusy(false);
  if(r.ok){persistData();saveFavorite();setDone(d);}else{setError(d.error||'No se pudo reservar.');if(r.status===409)setStep(2);}}
 async function joinWaitlist(){setError('');
  if(!name.trim()||!phone.trim()){setError('Escribe tu nombre y teléfono para apuntarte.');return;}
  const r=await fetch(`/api/public/${params.slug}/waitlist`,{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({clientName:name,clientPhone:phone,clientEmail:email||undefined,serviceId,preferredDate:date})});
  const d=await r.json();if(r.ok){persistData();saveFavorite();setWaitDone(d);}else setError(d.error||'No se pudo apuntar.');}
 async function manage(action?:string){setError('');
  const r2=action
   ?await fetch(`/api/public/${params.slug}/manage`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,action})})
   :await fetch(`/api/public/${params.slug}/manage`,{headers:{'x-booking-code':code.trim().toUpperCase()}});
  const d=await r2.json();if(r2.ok)setManaged(d);else setError(d.error||'No encontramos esa cita.');}
 const style={'--salon':salon} as any;
 if(error&&!biz)return <main className="wrap"><div className="error">{error}</div></main>;
 if(!biz)return <main className="wrap"><p className="muted">Cargando…</p></main>;
 if(done)return(<main className="pub" style={style}><div className="card success"><h2>Reserva confirmada</h2>
  <p>{done.service} en {done.business}<br/>{done.date} a las {done.time}</p>
  {done.emailStatus==='sent'&&<p className="small">Te hemos enviado la confirmación por correo.</p>}
  <p className="small muted">Tu código privado (guárdalo):</p><p className="code">{done.code}</p>
  {done.calendar&&<div style={{marginTop:14}}><b>Añadir a mi calendario</b>
   <p className="small muted">Un toque y queda guardada con recordatorios 24 h y 2 h antes.</p>
   <div className="row" style={{flexWrap:'wrap'}}>
    <a className="btn small pub-btn" href={done.calendar.ics}>iPhone / Android</a>
    <a className="btn small secondary" href={done.calendar.google} target="_blank" rel="noreferrer">Google Calendar</a>
    <a className="btn small secondary" href={done.calendar.outlook} target="_blank" rel="noreferrer">Outlook</a>
   </div></div>}
  <p className="small muted">Este salón queda guardado como tu barbería en este dispositivo{saveData?' y tus datos listos para la próxima reserva':''}.</p>
  <PushOptIn audience="client" slug={params.slug} code={done.code}/></div></main>);
 return(<main className="pub" style={style}>
  {step===1&&<>
   <header className="pub-cover" style={cover?{backgroundImage:`linear-gradient(rgb(0 0 0/18%),rgb(0 0 0/42%)),url(${cover})`}:{background:salon}}>
    <div><span className="pub-eyebrow">Reserva online</span><h1 className="pub-name">{biz.name}</h1></div>
   </header>
   {location&&<div className="pub-loc"><span>◎ {location}</span>
    <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`} target="_blank" rel="noreferrer">Cómo llegar</a></div>}
   <div className="pub-head"><h2>Elige servicio</h2><span>1 de 3</span></div>
   {error&&<div className="error" role="alert">{error}</div>}
   <div className="pub-list">{services.map(s=>{const on=serviceId===s.id;const img=s.photoUrl||s.imageUrl;
    return(<button key={s.id} type="button" className={`pub-svc ${on?'on':''}`} onClick={()=>setServiceId(s.id)} aria-pressed={on}>
     {img?<img src={img} alt=""/>:<span className="pub-thumb" aria-hidden="true">{s.name.slice(0,1)}</span>}
     <span className="pub-svc-main"><b>{s.name}</b>{s.featured&&<> <span className="pill">Destacado</span></>}
      <span>{s.durationMin} min · {s.offerPriceCents!=null&&<span className="strike">{eur(s.priceCents)}</span>}{eur(s.offerPriceCents??s.priceCents)}</span></span>
     <span className="pub-check" aria-hidden="true">{on?'✓':'+'}</span></button>);})}
   </div>
   {services.length===0&&<p className="muted">Este salón aún no tiene servicios online.</p>}
   <button type="button" className="pub-link" onClick={()=>setShowManage(!showManage)}>▦ Gestionar mi cita</button>
   {showManage&&<div className="card"><label>Código privado de tu reserva
    <input value={code} onChange={e=>setCode(e.target.value)} placeholder="ABC123"/></label>
    <button type="button" className="btn full pub-btn" onClick={()=>manage()}>Ver mi cita</button>
    {managed&&<div style={{marginTop:12}}><p><b>{managed.service}</b><br/>{managed.date} · {managed.time} · {managed.status==='cancelled'?'Cancelada':'Confirmada'}</p>
     {managed.status!=='cancelled'&&managed.calendar&&<div className="row" style={{flexWrap:'wrap',margin:'10px 0'}}>
       <a className="btn small pub-btn" href={managed.calendar.ics}>Añadir a mi calendario</a>
       <a className="btn small secondary" href={managed.calendar.google} target="_blank" rel="noreferrer">Google</a>
       <a className="btn small secondary" href={managed.calendar.outlook} target="_blank" rel="noreferrer">Outlook</a></div>}
     {managed.status!=='cancelled'&&<button type="button" className="btn full secondary" onClick={()=>manage('cancel')}>Cancelar cita</button>}</div>}
   </div>}
   <div className="card" style={{marginTop:16}}>
    <b>{isFav?'✓ Es tu barbería guardada':'Guarda esta barbería en tu móvil'}</b>
    <p className="muted small">Sin crear cuenta: si añades esta página a tu pantalla de inicio, el icono abrirá siempre {biz.name}. Y si activas los avisos, te recordamos tu cita solos.</p>
    {!isFav&&<button type="button" className="btn small pub-btn" onClick={saveFavorite}>Guardar como mi barbería</button>}
    <PushOptIn audience="client" slug={params.slug}/>
   </div>
   {svc&&<div className="pub-summary"><div className="pub-sum-row"><span><b>{svc.name}</b><small>{svc.durationMin} min</small></span><b>{eur(price)}</b></div>
    <button type="button" className="btn full pub-btn" onClick={()=>setStep(2)}>Ver horarios <span aria-hidden="true">→</span></button></div>}
  </>}
  {step===2&&svc&&<>
   <button type="button" className="pub-back" onClick={()=>setStep(1)} aria-label="Volver">←</button>
   <div className="pub-head"><h2 className="pub-title">Elige hora</h2><span>2 de 3</span></div>
   {error&&<div className="error" role="alert">{error}</div>}
   {waitDone&&<div className="success">Estás en la lista de espera (posición {waitDone.position}). Te avisaremos si se libera un hueco.</div>}
   <div className="pub-chosen">{(svc.photoUrl||svc.imageUrl)?<img src={svc.photoUrl||svc.imageUrl} alt=""/>:<span className="pub-thumb" aria-hidden="true">{svc.name.slice(0,1)}</span>}
    <span className="pub-svc-main"><b>{svc.name}</b><span>{svc.durationMin} min · {eur(price)}</span></span>
    <button type="button" className="pub-change" onClick={()=>setStep(1)}>Cambiar</button></div>
   <div className="pub-head"><h3>{monthLabel}</h3>
    <button type="button" className="pub-change" disabled={busy} onClick={firstSlot}>Primer hueco</button></div>
   <div className="pub-weeknav"><button type="button" aria-label="Semana anterior" disabled={week[0]<=iso(new Date())} onClick={()=>setDate(addDays(date,-7))}>‹</button>
    <div className="pub-week">{week.map(d=>{const dt=parse(d);const past=d<iso(new Date());
     return(<button key={d} type="button" disabled={past} className={d===date?'on':''} onClick={()=>setDate(d)}>
      <small>{DOW[dt.getDay()]}</small><b>{dt.getDate()}</b></button>);})}</div>
    <button type="button" aria-label="Semana siguiente" onClick={()=>setDate(addDays(date,7))}>›</button></div>
   <h3 className="pub-h3">Horas disponibles</h3>
   {slots.length===0?<p className="muted">No hay huecos este día. Prueba otro día o apúntate a la lista de espera.</p>
    :<div className="pub-slots">{slots.map(s=>(<button key={s.startMin} type="button" className={startMin===s.startMin?'on':''}
      onClick={()=>setStartMin(s.startMin)} aria-pressed={startMin===s.startMin}>{s.time}</button>))}</div>}
   <button type="button" className="pub-link" onClick={()=>setShowWait(!showWait)}>▦ Apuntarme a la lista de espera</button>
   {showWait&&!waitDone&&<div className="card">
    <label>Nombre<input value={name} onChange={e=>setName(e.target.value)}/></label>
    <label>Teléfono<input type="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="600 123 456"/></label>
    <label>Correo (opcional)<input type="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
    <label className="save-toggle"><input type="checkbox" checked={saveData} onChange={e=>setSaveData(e.target.checked)}/>
     <span><b>Guardar mis datos para la próxima vez</b><small>Solo en este dispositivo, sin crear cuenta. Puedes borrarlos cuando quieras.</small></span></label>
    <button type="button" className="btn full pub-btn" onClick={joinWaitlist}>Apuntarme</button></div>}
   <div className="pub-summary"><div className="pub-sum-row">
    <span><b>{startMin!==null?`${dateLabel} · ${fmtMin(startMin)} – ${fmtMin(startMin+svc.durationMin)}`:dateLabel}</b>
    <small>{svc.name} · {svc.durationMin} min</small></span><b>{eur(price)}</b></div>
    <button type="button" className="btn full pub-btn" disabled={startMin===null} onClick={()=>setStep(3)}>Continuar <span aria-hidden="true">→</span></button></div>
  </>}
  {step===3&&svc&&startMin!==null&&<>
   <button type="button" className="pub-back" onClick={()=>setStep(2)} aria-label="Volver">←</button>
   <div className="pub-head"><h2 className="pub-title">Tus datos</h2><span>3 de 3</span></div>
   {error&&<div className="error" role="alert">{error}</div>}
   <div className="pub-chosen"><span className="pub-svc-main"><b>{svc.name}</b>
    <span>{dateLabel} · {fmtMin(startMin)} – {fmtMin(startMin+svc.durationMin)} · {eur(price)}</span></span>
    <button type="button" className="pub-change" onClick={()=>setStep(2)}>Cambiar</button></div>
   <form onSubmit={book} style={{marginTop:16}}>
    <label>Nombre<input required value={name} onChange={e=>setName(e.target.value)} autoComplete="name"/></label>
    <label>Teléfono<input required type="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="600 123 456" autoComplete="tel"/></label>
    <label>Correo (opcional, para confirmarte la cita)<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="tu@correo.es" autoComplete="email"/></label>
    <label className="save-toggle"><input type="checkbox" checked={saveData} onChange={e=>setSaveData(e.target.checked)}/>
     <span><b>Guardar mis datos para la próxima vez</b><small>Nombre, teléfono y correo quedan solo en este dispositivo, sin crear cuenta, para reservar en segundos la próxima vez.</small></span></label>
    {hasSaved&&<button type="button" className="pub-link" onClick={forgetData}>Borrar mis datos guardados de este dispositivo</button>}
    <div className="pub-summary"><div className="pub-sum-row"><span><b>{svc.name}</b><small>{svc.durationMin} min</small></span><b>{eur(price)}</b></div>
     <button className="btn full pub-btn" disabled={busy}>{busy?'Confirmando…':'Confirmar reserva'}</button></div>
   </form>
  </>}
 </main>);
}
