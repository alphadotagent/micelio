import test from 'node:test'
import assert from 'node:assert/strict'
import {registry} from '../src/core.js'
import {workspace,guest,status} from '../src/workspace.js'
import {sqlite} from '../src/store.js'
import {visit} from '../src/portfolio.js'
const date='2025-01-01'
const local=()=>sqlite(':memory:')
const issuer={issue:r=>Buffer.from(JSON.stringify(r)).toString('base64url')+'.test'}
const folio=link=>JSON.parse(Buffer.from(link.split('#')[1].split('.')[0],'base64url')).folio
test('la práctica explícita o heredada bloquea las dos rutas de emisión sin confundir Demo Day',()=>{
 const store=local(),app=registry(store,issuer)
 const create=b=>{
  const e=app.create({date,...b})
  const p=app.register(e.id,{name:'Ada',role:'Guía'})
  app.confirm(e.id,p.id)
  return {e,p}
 }
 for(const b of [{title:'Taller',simulation:true},{title:'SIMULACIÓN · Evento'},{title:'Práctica · Demo Micelio'},{title:'Delegación de ejemplo'},{title:'Laboratorio · Ensayo'}]){
  const {e,p}=create(b)
  if(!b.simulation){const record=store.get(e.id);delete record.simulation;store.save(record)}
  assert.throws(()=>app.action(e.id,'Taller'),/simulaciones/)
  assert.throws(()=>app.issue(e.id,p.id),/simulaciones/)
  assert(!store.get(e.id).people[0].proof)
 }
 const {e,p}=create({title:'Demo Day de innovación'})
 assert(app.action(e.id,'Taller'));assert(app.issue(e.id,p.id))
})
function setup(two=false){
 const store=local(),accounts=local(),app=registry(store,issuer)
 const run=b=>workspace(app,store,accounts,'admin',b)
 const get=ref=>run().people.find(p=>p.ref===ref)
 const act=(ref,action,fields={})=>{
  const p=get(ref)
  return run({ref,action,title:p.title,date,personKey:p.personKey,version:p.internal.version,...fields})
 }
 for(const ref of two?['A','B']:['A']){
  run({action:'create',date,title:'Taller '+ref,ref,name:'Ada',role:'Guía',work:'Facilitación',personKey:get('A')?.personKey})
  act(ref,'confirm',{reviewer:'Equipo',basis:'Prueba'})
  act(ref,'issue',{approved:true})
 }
 const owner=act('A','openProfile').profileToken,review=()=>visit(store,{action:'review',token:owner})
 const ids=review().items.map(x=>x.id)
 const publicId=visit(store,{action:'publish',token:owner,ids,consent:true}).publicId
 const link=get('A').link
 const {invitation}=act('A','invite',{institution:'Entidad ficticia'})
 guest(store,invitation,{decision:'Solicito corrección',by:'Testigo',position:'Simulación'})
 return {store,get,act,link,review,view:()=>visit(store,{action:'view',token:publicId})}
}
test('solicitar corrección pausa, revocar conserva evidencia, la nueva emisión exige nueva autorización',()=>{
 const {get,act,store,link,review,view}=setup()
 assert.equal(get('A').status,'En revisión')
 assert.equal(get('A').link,null)
 assert.equal(status(store,folio(link)),'en_revision')
 assert.throws(view,/revisión/)
 assert.equal(review().items.length,0)
 assert.throws(()=>act('A','issue',{approved:true}),/revisión/)
 assert.throws(()=>act('A','sent',{channel:'Correo'}),/revisión/)
 act('A','withdraw',{reason:'Aporte incorrecto'})
 assert.equal(get('A').withdrawn[0].review.decision,'Solicito corrección')
 assert.equal(status(store,folio(link)),'revocada')
 act('A','edit',{work:'Mediación',name:'Ada',role:'Moderadora'})
 act('A','confirm',{reviewer:'Equipo',basis:'Registro corregido'})
 act('A','issue',{approved:true})
 assert.equal(status(store,folio(get('A').link)),'vigente')
 assert.notEqual(get('A').link,link)
 assert.throws(view);assert.throws(review)
})
test('una solicitud no oculta los demás aportes autorizados',()=>{
 const {view,review}=setup(true)
 for(const read of [view,review])assert.deepEqual(read().items.map(i=>i.title),['Taller B'])
})
