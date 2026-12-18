'use client';
import { useEffect, useState } from 'react';
const eur=(c:number)=>{const v=c/100;return (Number.isInteger(v)?String(v):v.toFixed(2).replace('.',','))+' €';};
const fmtMin=(m:number)=>`${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;
const localToday=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
export default function PublicPage({params}:{params:{slug:string}}){
 const [biz,setBiz]=useState<any>(null);const [services,setServices]=useState<any[]>([]);
 const [serviceId,setServiceId]=useState('');const [date,setDate]=useState(localToday());
 const [slots,setSlots]=useState<any[]>([]);const [startMin,setStartMin]=useState<number|null>(null);
 const [name,setName]=useState('');const [phone,setPhone]=useState('');const [email,setEmail]=useState('');
 const [error,setError]=useState('');const [done,setDone]=useState<any>(null);const [waitDone,setWaitDone]=useState<any>(null);
 const [step,setStep]=useState(1);
 useEffect(()=>{fetch(`/api/public/${params.slug}`).then(async r=>{
  if(!r.ok){setError('Esta peluquería no existe.');return;}
  const d=await r.json();setBiz(d.business);setServices(d.services);},);},[params.slug]);
 useEffect(()=>{if(!serviceId||!date)return;setStartMin(null);
  fetch(`/api/public/${params.slug}/slots?date=${date}&serviceId=${serviceId}`).then(r=>r.json()).then(d=>setSlots(d.slots||[]));},[params.slug,serviceId,date]);
 const svc=services.find(s=>s.id===serviceId);
 async function book(e:any){e.preventDefault();setError('');
  if(startMin===null){setError('Elige una hora.');return;}
  const r=await fetch(`/api/public/${params.slug}/book`,{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({clientName:name,clientPhone:phone,clientEmail:email||undefined,serviceId,date,startMin})});
  const d=await r.json();if(r.ok)setDone(d);else{setError(d.error||'No se pudo reservar.');if(r.status===409)setStep(2);}}
 async function joinWaitlist(){setError('');
  if(!name.trim()||!phone.trim()){setError('Escribe tu nombre y teléfono para apuntarte.');setStep(3);return;}
  const r=await fetch(`/api/public/${params.slug}/waitlist`,{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({clientName:name,clientPhone:phone,clientEmail:email||undefined,serviceId,preferredDate:date})});
  const d=await r.json();if(r.ok)setWaitDone(d);else setError(d.error||'No se pudo apuntar.');}
 if(error&&!biz)return <main className="wrap"><div className="error">{error}</div></main>;
 if(!biz)return <main className="wrap"><p className="muted">Cargando…</p></main>;
 if(done)return(<main className="wrap"><div className="card success"><h2>Reserva confirmada</h2>
  <p>{done.service} en {done.business}<br/>{done.date} a las {done.time}</p>
  {done.emailStatus==='sent'&&<p className="small">Te hemos enviado la confirmación por correo.</p>}
  <p className="small muted">Tu código privado (guárdalo):</p><p className="code">{done.code}</p></div></main>);
 return(<main className="wrap" style={{paddingBottom:120}}>
  <h1>{biz.name}</h1><p className="muted">Reserva sin cuenta en 3 pasos.</p>
  {error&&<div className="error" role="alert">{error}</div>}
  {waitDone&&<div className="success">Estás en la lista de espera (posición {waitDone.position}). Te avisaremos si se libera un hueco.</div>}
  {step===1&&<><h2>1. Servicio</h2>
   {services.map(s=>(<button key={s.id} type="button" className={`card svc ${serviceId===s.id?'on':''}`} style={{padding:14,margin:'8px 0'}}
     onClick={()=>setServiceId(s.id)} aria-pressed={serviceId===s.id}>
    <span className="row"><span><b>{s.name}</b>{s.featured&&<> <span className="pill">Destacado</span></>}
     <br/><span className="muted small">{s.durationMin} min</span></span>
    <span className="price" style={{flex:'none'}}>{s.offerPriceCents!=null&&<span className="strike">{eur(s.priceCents)}</span>}{eur(s.offerPriceCents??s.priceCents)}</span></span></button>))}
   {svc&&<div className="summarybar"><div style={{flex:1}}><b>{svc.name}</b><br/><span className="muted small">{svc.durationMin} min · {eur(svc.offerPriceCents??svc.priceCents)}</span></div>
    <button className="btn" style={{width:'auto'}} onClick={()=>setStep(2)}>Ver horarios</button></div>}</>}
  {step===2&&<><h2>2. Día y hora</h2>
   <div className="card"><label>Día<input type="date" min={localToday()} value={date} onChange={e=>setDate(e.target.value)}/></label>
   {slots.length===0?<p className="muted">No hay huecos este día. Prueba otro día o apúntate a la lista de espera.</p>
    :<div className="slotgrid">{slots.map(s=>(<button key={s.startMin} type="button" className={`slot ${startMin===s.startMin?'on':''}`}
      onClick={()=>setStartMin(s.startMin)}>{s.time}</button>))}</div>}</div>
   <div className="summarybar"><button className="btn secondary" style={{width:'auto'}} onClick={()=>setStep(1)}>Atrás</button>
    <div style={{flex:1}} className="small">{svc?.name}{startMin!==null&&<> · {fmtMin(startMin)}–{fmtMin(startMin+(svc?.durationMin||0))}</>}</div>
    {slots.length===0?<button className="btn" style={{width:'auto'}} onClick={()=>setStep(3)}>Lista de espera</button>
     :<button className="btn" style={{width:'auto'}} disabled={startMin===null} onClick={()=>setStep(3)}>Continuar</button>}</div></>}
  {step===3&&<><h2>3. Tus datos</h2>
   <form className="card" onSubmit={book}>
    <p className="muted small">{svc?.name} · {date}{startMin!==null&&<> · {fmtMin(startMin)}–{fmtMin(startMin+(svc?.durationMin||0))}</>} · {svc&&eur(svc.offerPriceCents??svc.priceCents)}</p>
    <label>Nombre<input required value={name} onChange={e=>setName(e.target.value)}/></label>
    <label>Teléfono<input required type="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="600 123 456"/></label>
    <label>Correo (opcional)<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="tu@correo.es"/></label>
    <button className="btn full" disabled={startMin===null}>Confirmar reserva</button>
    <button type="button" className="btn full secondary" style={{marginTop:10}} onClick={joinWaitlist}>Apuntarme a la lista de espera</button>
    <button type="button" className="btn full secondary" style={{marginTop:10}} onClick={()=>setStep(2)}>Atrás</button>
   </form></>}
 </main>);
}
