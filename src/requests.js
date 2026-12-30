import {simulation,inReview} from './integrity.js'
const clean=v=>typeof v==='string'?v.trim().replace(/\s+/g,' '):''
export function submissions(app,store,origin,b){
 const own=app.list().filter(e=>e.integration===origin)
 if(b){
  const ref=clean(b.ref),title=clean(b.title),date=clean(b.date)
  if(!/^[\w-]{1,80}$/.test(ref)||!title)throw Error('Revisa la referencia y la actividad.')
  let e=own.find(x=>x.title===title&&x.date===date)
  if(!e){
   e=app.create({title,date,simulation:b.simulation,space:origin==='trama'?'Encuentro comercial':'Proyecto o delegación'})
   e.integration=origin;e.origin=origin;store.save(e)
  }
  const data={name:clean(b.name),role:origin==='trama'?'Emprendimiento participante':clean(b.role),work:clean(b.work),group:origin==='legacy'?clean(b.group):''}
  const old=e.people.find(p=>p.ref===ref)
  if(old){
   if(Object.keys(data).some(k=>data[k]!==old[k]))throw Error('Ya existe una solicitud distinta para esa referencia y actividad.')
  }else{
   const p=app.register(e.id,data)
   const updated=store.get(e.id);updated.people.find(x=>x.id===p.id).ref=ref;store.save(updated)
  }
 }
 return app.list().filter(e=>e.integration===origin).flatMap(e=>e.people.filter(p=>p.ref).map(p=>({
  ref:p.ref,title:e.title,date:e.date,name:p.name,role:p.role,group:p.group,work:p.work,
  status:inReview(p)?'En revisión':p.proof&&!simulation(e)?'Emitida':p.attended?'Confirmada':'Pendiente',
  link:p.proof&&!simulation(e)&&!inReview(p)?'https://micelio-alpha-docere.vercel.app/#'+p.proof:null
 })))
}
