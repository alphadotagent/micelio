import {directory,changeDirectory,projectDirectory} from './directory.js'
import {manage,panelData,allowed} from './portfolio.js'
import {randomBytes,randomUUID,createHash} from 'node:crypto'
import {legacy} from './legacy.js'
import {simulation,inReview,requireIssuable} from './integrity.js'
const digest=s=>createHash('sha256').update(s).digest('hex')
const secret=()=>randomBytes(32).toString('base64url')
function label(s,n=90){
 if(typeof s!=='string'||!s.trim()||s.length>n)throw Error('Completa todos los campos obligatorios.')
 return s.trim().replace(/\s+/g,' ')
}
function record(proof){return JSON.parse(Buffer.from(proof.split('.')[0],'base64url'))}
export function status(store,folio){
 for(const e of store.list()){
  if(e.action?.proof&&record(e.action.proof).folio===folio)return simulation(e)?'simulacion':'vigente'
  for(const p of e.people){
   if(p.withdrawn?.some(w=>w.folio===folio))return 'revocada'
   if(p.proof&&record(p.proof).folio===folio)return simulation(e)?'simulacion':inReview(p)?'en_revision':'vigente'
  }
 }
 return 'desconocida'
}
export function guest(store,token,b){
 if(!token)throw Error('Falta enlace.')
 for(const e of store.list().filter(x=>x.integration==='legacy')){
  const p=e.people.find(x=>x.invite?.hash===digest(token))
  if(!p)continue
  const r=p.invite
  if(simulation(e)||r.until<=Date.now()||r.decision||!p.proof||r.folio!==record(p.proof).folio)break
  if(!b?.decision)return {title:e.title,date:e.date,name:p.name,role:p.role,work:p.work,institution:r.institution}
  if(!['Confirmo','Solicito corrección','No puedo confirmar'].includes(b.decision))throw Error('Respuesta inválida.')
  r.by=label(b.by,70);r.position=label(b.position,70);r.decision=b.decision;r.at=new Date().toISOString()
  delete r.hash;p.internal.version++;store.save(e)
  return {done:true}
 }
 throw Error('Enlace vencido, retirado o ya utilizado.')
}
export function workspace(app,store,accounts,access,b){
 const admin=access==='admin'
 const d=directory(accounts),badges=d.medals.filter(x=>!x.archived).map(x=>x.name)
 const staff=accounts.list().filter(x=>x.id!==d.id)
 const operator=admin?{id:'admin',name:'Administración'}:staff.find(u=>!u.disabled&&u.hash===digest(access))
 if(!operator)throw Error('Acceso inválido o desactivado.')
 const actor=operator.id,now=new Date().toISOString()
 const events=()=>app.list().filter(e=>e.integration==='legacy')
 let issuedKey,invitation,profileToken
 if(b&&b.action!=='print'){
  const action=b.action||'create'
  if(!admin&&!['create','event','import','edit','sent'].includes(action))throw Error('Solo administración puede realizar esta acción.')
  if(action==='directory')changeDirectory(accounts,d,events(),b)
  else if(['showEvent','openProfile','closeProfile','relink','badge'].includes(action)){profileToken=manage(store,b,badges)}else if(action==='team'){
   const name=label(b.name,60)
   if(staff.some(u=>!u.disabled&&u.name.toLowerCase()===name.toLowerCase()))throw Error('Ese nombre ya existe.')
   issuedKey=secret()
   accounts.save({id:randomUUID(),name,hash:digest(issuedKey),created:now})
  }else if(action==='disable'){
   const u=staff.find(u=>u.id===b.id)
   if(!u)throw Error('Usuario inexistente.')
   u.disabled=now;accounts.save(u)
  }else if(action==='event'){
   const title=label(b.title)
   if(events().some(e=>e.title===title&&e.date===b.date))throw Error('La actividad ya existe.')
   const e=app.create({...b,title});e.integration=e.origin='legacy';e.createdBy=actor;store.save(e)
  }else if(action==='import'){
   const e=events().find(e=>e.id===b.event)
   if(!e||!Array.isArray(b.rows)||!b.rows.length||b.rows.length>100)throw Error('Selecciona un evento y entre 1 y 100 filas.')
   for(const [i,row] of b.rows.entries()){
    try{legacy(app,store,{...row,personKey:undefined,title:e.title,date:e.date,action:'create',actor})}
    catch(err){throw Error('Fila '+(i+2)+' · '+err.message)}
   }
  }else if(['withdraw','invite','cancelInvite'].includes(action)){
   const e=events().find(x=>x.title===b.title&&x.date===b.date)
   const p=e?.people.find(x=>x.ref===b.ref&&x.ref)
   if(!p||p.internal?.version!==b.version)throw Error('Actualiza la participación.')
   if(action==='withdraw'){
    if(!p.attended)throw Error('La participación aún está pendiente.')
    const reason=label(b.reason,150)
    if(p.proof)(p.withdrawn??=[]).push({folio:record(p.proof).folio,reason,at:now,actor,review:p.invite?.decision?p.invite:null})
    delete p.badge;delete p.proof;p.attended=false
    for(const k of ['approved','sent','channel','checked','reviewer','basis'])delete p.internal[k]
    delete p.invite
   }else if(action==='invite'){
    requireIssuable(e,p)
    if(!p.proof||p.invite?.decision)throw Error('Emite la constancia o consulta la respuesta existente.')
    invitation=secret()
    p.invite={institution:label(b.institution,85),folio:record(p.proof).folio,hash:digest(invitation),until:Date.now()+48*3600000}
   }else{
    if(p.invite?.decision)throw Error('La respuesta ya existe.')
    delete p.invite
   }
   p.internal.version++;p.internal.actor=actor;store.save(e)
   if(action==='withdraw')manage(store,{action:'closeProfile',personKey:p.internal.personKey||p.id})
  }else{
   if(action==='create'&&b.personKey&&!events().some(e=>e.people.some(p=>(p.internal?.personKey||p.id)===b.personKey&&p.ref)))throw Error('Referencia de persona no válida.')
   legacy(app,store,{...b,actor})
  }
 }
 const calendar=events()
 const people=legacy(app,store).map(x=>{
  const e=calendar.find(e=>e.title===x.title&&e.date===x.date)
  const p=e.people.find(p=>p.ref===x.ref)
  const {hash,...response}=p.invite||{}
  return {...x,badge:p.badge,eligible:allowed(e),event:e.id,personKey:p.internal?.personKey||p.id,response,withdrawn:p.withdrawn||[]}
 })
 return {people,directory:projectDirectory(d,admin),profileToken,...(admin?{...panelData(store),badges:d.medals.filter(x=>!x.archived).map(x=>x.name)}:{}),events:calendar.map(e=>({id:e.id,title:e.title,date:e.date,space:e.space,place:e.place,listed:e.listed,eligible:allowed(e)})),admin,operator:operator.name,
 staff:admin?accounts.list().filter(x=>x.id!==d.id).map(({id,name,disabled})=>({id,name,disabled})):[],issuedKey,invitation}
}
