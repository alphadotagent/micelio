import {simulation,inReview} from './integrity.js'
import {randomBytes,randomUUID,createHash} from 'node:crypto'
const token=()=>randomBytes(32).toString('base64url')
const hash=s=>createHash('sha256').update(s).digest('hex')
const key=p=>p.internal?.personKey||p.id

const now=()=>new Date().toISOString()
function context(store){
 const events=store.list().filter(e=>e.integration==='legacy')
 const rows=events.flatMap(e=>e.people.filter(p=>p.ref).map(p=>({p,e})))
 const profiles=events.flatMap(e=>(e.portfolios||[]).map(profile=>({e,profile})))
 return {events,rows,profiles}
}
const itemId=p=>hash(JSON.stringify([p.proof,p.badge]))
function eligible(rows,id){
 return rows.filter(({p,e})=>key(p)===id&&p.proof&&p.attended&&!simulation(e)&&!inReview(p))
 .map(({p,e})=>({id:itemId(p),name:p.name,title:e.title,date:e.date,role:p.role,work:p.work,badge:p.badge||'',link:'https://micelio-alpha-docere.vercel.app/#'+p.proof}))
 .sort((a,b)=>b.date.localeCompare(a.date))
}
export function panelData(store){
 const {profiles,rows}=context(store)
 const held=new Set(rows.filter(({p})=>p.proof&&inReview(p)).map(({p})=>itemId(p)))
 return {profiles:profiles.map(({profile:f})=>({personKey:f.id,active:!!f.publicId,selected:(f.selected||[]).filter(id=>!held.has(id)).length,until:f.until}))}
}
export function allowed(e){return !simulation(e)}
export function manage(store,b,badges=[]){
 const {events,rows,profiles}=context(store)
 const e=events.find(e=>e.id===b.event)
 const close=id=>{
  for(const item of profiles.filter(i=>i.profile.id===id)){
   const f=item.profile
   f.history.push({action:'closed',at:now()})
   delete f.revoke;delete f.publicId;delete f.owner;f.until=0;f.selected=[]
   store.save(item.e)
  }
 }
 if(b.action==='showEvent'){
  if(!e||typeof b.visible!=='boolean'||(b.visible&&(simulation(e)||e.date>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Santiago'}))))throw Error('Selecciona una actividad realizada fuera de simulación.')
  e.listed=b.visible;e.listedAt=now();store.save(e);return
 }
 const members=rows.filter(({p})=>key(p)===b.personKey)
 if(typeof b.personKey!=='string'||!members.length)throw Error('Actualiza la trayectoria.')
 if(b.action==='closeProfile'){close(b.personKey);return}
 if(b.action==='openProfile'){
  const items=eligible(rows,b.personKey)
  if(!items.length)throw Error('Primero emite una constancia fuera de simulación.')
  const old=profiles.find(i=>i.profile.id===b.personKey)
  const host=old?.e||members[0].e
  const f=old?.profile||{id:b.personKey,history:[],selected:[]}
  if(!old)(host.portfolios??=[]).push(f)
  const secret=token()
  f.owner=hash(secret);f.until=Date.now()+48*3600000;f.scope=items.map(x=>x.id)
  f.history.push({action:'invited',at:now()})
  store.save(host);return secret
 }
 const p=members.find(x=>x.e===e&&x.p.ref===b.item)?.p
 if(!p||p.internal?.version!==b.version)throw Error('Actualiza la ficha.')
 if(b.action==='badge'){
  if(!p.attended||!['',...badges].includes(b.badge))throw Error('Confirma primero el aporte.')
  if(p.badge===b.badge)return
  close(b.personKey);p.badge=b.badge
 }else if(b.action==='relink'){
  const dest=b.target?rows.filter(r=>key(r.p)===b.target):[]
  if(b.target&&(!dest.length||dest.some(r=>r.e===e)))throw Error('Destino inexistente o ya vinculado a este evento.')
  if(!b.target&&members.length===1)throw Error('Ya es una ficha independiente.')
  if(dest.some(r=>simulation(r.e)!==simulation(e)))throw Error('Mantén las simulaciones separadas.')
  close(b.personKey);if(b.target)close(b.target)
  ;(p.internal.moves??=[]).push({from:b.personKey,at:now()})
  p.internal.personKey=b.target||randomUUID()
 }else throw Error('Operación inválida.')
 p.internal.version++;store.save(e)
}
export function visit(store,b){
 const {events,rows,profiles}=context(store)
 if(b.action==='institution'){
  return {events:events.filter(e=>e.listed&&!simulation(e)).map(({title,date,space,place})=>({title,date,space,place})).sort((a,b)=>b.date.localeCompare(a.date))}
 }
 const fail=()=>{throw Error('Enlace vencido, retirado o no disponible.')}
 if(typeof b.token!=='string'||!/^[-_a-zA-Z0-9]{43}$/.test(b.token))fail()
 const view=b.action==='view'
 const found=profiles.find(({profile:f})=>view?f.publicId===b.token:(f.owner===hash(b.token)&&f.until>Date.now())||(b.action==='remove'&&f.revoke===hash(b.token)))
 if(!found)fail()
 const {e,profile:f}=found
 const items=eligible(rows,f.id).filter(i=>f.scope.includes(i.id))
 const selected=items.filter(i=>f.selected.includes(i.id))
 if(view){
  const held=rows.filter(({p})=>key(p)===f.id&&p.proof&&inReview(p)&&f.selected.includes(itemId(p))).length
  if(selected.length+held!==f.selected.length)fail()
  if(!selected.length&&held)throw Error('Perfil en revisión. Vuelve a consultarlo cuando el equipo resuelva la solicitud.')
  if(!selected.length)fail()
  return {items:selected,at:f.at}
 }
 if(b.action==='remove'){
  f.history.push({action:'removed',at:now()})
  delete f.revoke;delete f.owner;delete f.publicId;f.selected=[];f.until=0;store.save(e)
  return {removed:true}
 }
 let cancel
 if(b.action==='publish'){
  const chosen=items.filter(i=>Array.isArray(b.ids)&&b.ids.includes(i.id))
  if(b.consent!==true||!chosen.length||chosen.length!==b.ids.length||new Set(chosen.map(i=>i.name)).size!==1)throw Error('Selecciona aportes vigentes de un mismo nombre y autoriza su publicación.')
  cancel=token();f.revoke=hash(cancel)
  f.selected=chosen.map(i=>i.id);f.publicId=token();f.at=now()
  f.history.push({action:'consent-v1',at:f.at,ids:f.selected})
  store.save(e)
 }else if(b.action!=='review')fail()
 return {items,cancel,selected:f.selected,publicId:f.publicId,until:f.until}
}
