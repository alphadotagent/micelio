import {submissions} from './requests.js'
import {requireIssuable} from './integrity.js'
const clean=(v,n,required=false)=>{
 const s=String(v??'').trim().replace(/\s+/g,' ')
 if((required&&!s)||s.length>n)throw Error('Revisa los datos y su longitud.')
 return s
}
function contact(b){
 const email=clean(b.email,120),phone=clean(b.phone,24).replace(/[ ()+-]/g,'')
 if(email&&!/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(email))throw Error('Correo inválido.')
 if(phone&&!/^\d{8,15}$/.test(phone))throw Error('WhatsApp debe incluir el código de país.')
 return {email,phone,institution:clean(b.institution,85)}
}
export function legacy(app,store,b){
 if(b){
  const action=b.action||'create'
  if(action==='create'){
   contact(b)
   clean(b.work,105,true)
   submissions(app,store,'legacy',b)
  }
  const e=app.list().find(x=>x.integration==='legacy'&&x.title===clean(b.title,90,true)&&x.date===b.date)
  const p=e?.people.find(x=>x.ref&&x.ref===b.ref)
  if(!p)throw Error('Participación inexistente.')
  const previous=p.internal
  if(action!=='create'&&(previous?.version||0)!==b.version)throw Error('La ficha cambió. Actualiza antes de continuar.')
  const info=previous||{version:0}
  if(b.actor)info.actor=b.actor
  const now=new Date().toISOString()
  switch(action){
   case 'create':
    if(previous||p.attended)break
    Object.assign(info,contact(b),{created:now,personKey:b.personKey||p.id})
    break
   case 'edit':
    Object.assign(info,contact(b))
    if(!p.attended){
     const name=clean(b.name,70,true)
     if(e.people.some(x=>x.id!==p.id&&x.name.toLowerCase()===name.toLowerCase()))throw Error('Ya existe ese nombre.')
     Object.assign(p,{name,role:clean(b.role,42,true),work:clean(b.work,105,true),group:clean(b.group,60)})
    }
    break
   case 'confirm':
    if(p.attended)throw Error('Ya confirmada.')
    info.reviewer=clean(b.reviewer,70,true)
    info.basis=clean(b.basis,150,true)
    info.checked=now;info.checkedBy=b.actor
    break
   case 'issue':
    requireIssuable(e,p)
    if(!p.attended||b.approved!==true)throw Error('Confirma la asistencia y la autorización.')
    if(p.proof)break
    info.approved=now;info.issuedBy=b.actor
    break
   case 'sent':
    requireIssuable(e,p)
    if(!p.proof||!['WhatsApp','Correo','Otro'].includes(b.channel))throw Error('Se requiere emisión y canal.')
    info.sent=now;info.channel=b.channel
    break
   default:throw Error('Acción inválida.')
  }
  if(!(action==='create'&&previous)){
   p.internal={...info,version:info.version+1};store.save(e)
   if(action==='confirm')app.confirm(e.id,p.id)
   if(action==='issue')app.issue(e.id,p.id)
  }
 }
 const extras=new Map()
 for(const e of app.list().filter(e=>e.integration==='legacy'))for(const p of e.people)
  extras.set(JSON.stringify([e.title,e.date,p.ref]),p.internal||{version:0})
 return submissions(app,store,'legacy').map(x=>({...x,internal:extras.get(JSON.stringify([x.title,x.date,x.ref]))}))
}
