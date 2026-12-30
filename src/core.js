import {randomUUID} from 'node:crypto'
import {simulation,requireIssuable} from './integrity.js'
const field=(v,max=80,required=false)=>{
 const s=String(v??'').trim().replace(/\s+/g,' ')
 if((required&&!s)||s.length>max)throw Error('Revisa los campos obligatorios y su extensión.')
 return s
}
export function registry(store,issuer,today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'America/Santiago'})){
 function event(id){const e=store.get(id);if(!e)throw Error('Evento inexistente.');return e}
 return {
  list:()=>store.list(),
  create(input){
   const date=field(input.date,10,true)
   if(!/^\d{4}-\d\d-\d\d$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw Error('Fecha inválida.')
   const e={id:randomUUID(),title:field(input.title,90,true),date,space:field(input.space,40),place:field(input.place),people:[]}
   if(input.simulation!==undefined&&typeof input.simulation!=='boolean')throw Error('Indica si se trata de una simulación.')
   e.simulation=input.simulation===true||simulation(e)
   store.save(e);return e
  },
  register(id,input){
   const e=event(id)
   const person={id:randomUUID(),name:field(input.name,70,true),role:field(input.role,42,true),organization:field(input.organization,70),group:field(input.group,60),work:field(input.work,105),attended:false}
   if(e.people.some(p=>p.name.toLowerCase()===person.name.toLowerCase()&&p.organization===person.organization))throw Error('Ya existe ese nombre en la misma institución. Revisa el registro.')
   e.people.push(person);store.save(e);return person
  },
  confirm(id,pid){
   const e=event(id),p=e.people.find(x=>x.id===pid)
   if(!p||e.date>today())throw Error('Solo puedes confirmar una participación existente en una actividad ya iniciada.')
   p.attended=true;store.save(e)
  },
  action(id,description){
   const e=event(id)
   requireIssuable(e)
   if(e.date>today())throw Error('La actividad aún no ocurre.')
   const work=field(description,105,true)
   if(e.action&&e.action.work!==work)throw Error('Ya existe una constancia para el evento.')
   if(!e.action){
    const proof=issuer.issue({version:1,kind:'activity',place:e.place,space:e.space,folio:randomUUID(),event:e.title,date:e.date,work,issued:today()})
    e.action={proof,work};store.save(e)
   }
   return e.action.proof
  },
  issue(id,pid){
   const e=event(id),p=e.people.find(x=>x.id===pid)
   requireIssuable(e,p)
   if(!p?.attended)throw Error('Primero confirma la participación.')
   if(!p.proof){
    p.proof=issuer.issue({version:1,folio:randomUUID(),event:e.title,date:e.date,name:p.name,role:p.role,work:p.work,issued:today()})
    store.save(e)
   }
   return p.proof
  }
 }
}
