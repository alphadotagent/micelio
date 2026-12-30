import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {signer} from '../src/sign.js'
import {createPrivateKey,generateKeyPairSync,randomUUID} from 'node:crypto'
import {connect,namespace,initialize,checkSnapshot,transact} from '../src/firestore.js'
import {route} from '../src/cloud.js'
import {directory} from '../src/directory.js'

const host=process.env.FIRESTORE_EMULATOR_HOST
if(!/^127\.0\.0\.1:\d+$/.test(host||''))throw Error('Solo con emulador local')
const projectId='demo-micelio',dataset='lab-'+randomUUID()
Object.assign(process.env,{MICELIO_STORAGE:'firestore',MICELIO_FIREBASE_PROJECT:projectId,MICELIO_DATASET:dataset,
 LEGACY_REVIEW:randomUUID(),MICELIO_CLOUD:generateKeyPairSync('ed25519').privateKey.export({format:'der',type:'pkcs8'}).toString('base64')})
const db=connect(),root=namespace(db,dataset)
test('Dos respuestas simultáneas consumen una sola invitación',async()=>{
 const {respond,sha}=await import('../src/reviews.js')
 const id=sha(randomUUID()),doc=db.collection('hitos').doc(id)
 const source={origin:'Trama',ref:'dicreme',name:'Taller QA',date:'2026-12-29',title:'Taller',summary:'Contenido autorizado',url:'https://instagram.com/p/qa0000/'}
 const rows=[{id:'dicreme',name:source.name,timeline:[{...source,kind:'Difusión'}]}]
 await doc.create({proof:Buffer.from(JSON.stringify({source})).toString('base64url')+'.prueba',history:[{}]})
 const {raw:token}=await respond(db,{action:'invite',version:0,id},rows)
 const results=await Promise.allSettled(['confirmed','declined'].map(decision=>respond(db,{action:'reply',id,token,decision},rows)))
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1)
 await assert.rejects(respond(db,{action:'open',id,token},rows))
 const records=await doc.collection('decisions').get()
 assert.equal(records.size,2)
 assert.ok(!JSON.stringify(records.docs.map(d=>d.data())).includes(token))
 assert.equal((await doc.get()).data().review.version,2)
})
after(async()=>{await db.terminate()})
const empty={events:[],accounts:[]}
async function call(body,headers={'x-operator':'admin'},endpoint='legacy'){
 const res={code:200,setHeader(){},status(n){this.code=n;return this},json(out){this.data=out}}
 await route(endpoint)({method:body?'POST':'GET',headers:{'content-type':'application/json',authorization:'Bearer '+process.env.LEGACY_REVIEW,...headers},body},res)
 if(res.code!==200)throw Error(res.code+' '+res.data.error)
 return res.data
}
test('inicialización única y acceso de cliente denegado por reglas',async()=>{
 await assert.rejects(transact(root,{readOnly:true},()=>{}),/Dataset/)
 await initialize(root,empty)
 await assert.rejects(initialize(root,empty))
 const url='http://'+host+'/v1/projects/'+projectId+'/databases/(default)/documents/micelio/'+dataset
 assert.equal((await fetch(url)).status,403)
 assert.equal((await fetch(url,{method:'PATCH',headers:{'Content-Type':'application/json'},body:'{"fields":{}}'})).status,403)
})
test('flujo de API real · emisión, consentimiento, corrección y retiro',async()=>{
 const input={title:'Taller de prueba local',date:'2026-01-01',ref:'a'}
 const fields={name:'Ficticia',role:'Mentoría',work:'Preparó equipos'}
 const first=await call({action:'create',...input,...fields})
 const p=first.people[0]
 const act=async(action,extra={})=>{
  const {internal}= (await call()).people[0]
  return call({...input,event:p.event,personKey:p.personKey,version:internal.version,action,...extra})
 }
 await act('confirm',{reviewer:'Equipo',basis:'Registro de prueba'})
 const {people}=await act('issue',{approved:true})
 const proof=people[0].link.split('#')[1]
 const verify=()=>call({proof},{},'verify')
 const result=await verify()
 assert.equal(result.status,'vigente');assert.equal(result.valid,true)
 const pub=(action,token,other={})=>call({action,token,...other},{'x-portfolio':'1'})
 const {profileToken}=await act('openProfile')
 const review=await pub('review',profileToken)
 const {publicId}=await pub('publish',profileToken,{consent:true,ids:review.items.map(i=>i.id)})
 assert.equal((await pub('view',publicId)).items.length,1)
 await act('showEvent',{visible:true})
 assert.equal((await pub('institution')).events.length,1)
 const {invitation}=await act('invite',{institution:'Entidad ficticia'})
 await call({decision:'Solicito corrección',by:'Testigo',position:'Guía'},{'x-guest':invitation})
 await assert.rejects(pub('view',publicId),/400/)
 const paused=await verify()
 assert.equal(paused.valid,false);assert.equal(paused.status,'en_revision')
 await act('withdraw',{reason:'Corregir'})
 assert.equal((await verify()).status,'revocada')
})
test('catálogo y operador persisten y las importaciones fallidas son atómicas',async()=>{
 const s=await call({action:'team',name:'Operador local'})
 const opts={action:'directory',kind:'companies',version:s.directory.version,name:'Demo local'}
 await call(opts)
 const privateState=await call()
 assert.equal(privateState.directory.companies.length,1)
 assert(!JSON.stringify(await call(null,{'x-operator':s.issuedKey})).includes('Demo local'))
 const before=privateState.people.length
 await assert.rejects(call({action:'import',event:privateState.events[0].id,rows:[
 {ref:'p2',name:'Persona local',role:'Panelista',work:'Conversatorio'},{ref:'p3',name:''}
 ]}),/Fila/)
 assert.equal((await call()).people.length,before)
})
test('dos escrituras con la misma versión conservan solo una decisión',async()=>{
 const v=(await call()).directory.version
 const save=name=>call({action:'directory',version:v,kind:'companies',name})
 const results=await Promise.allSettled([save('Primera'),save('Segunda')])
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1)
 assert.match(results.find(r=>r.status==='rejected').reason.message,/catálogo cambió|409/)
 assert.equal((await call()).directory.companies.length,2)
})
test('migración completa · 1000 aportes y catálogo con datos privados',async()=>{
 const target=namespace(db,'bulk-'+randomUUID())
 const company=directory({get:()=>null})
 company.companies.push({id:'org',name:'Ficticia',contact:'demo@example.org'})
 const events=Array.from({length:10},(_,i)=>({id:'e'+i,title:'Jornada '+i,people:Array.from({length:100},(_,j)=>({id:'p'+j,name:'Persona '+j,internal:{version:1}}))}))
 const snapshot={events,accounts:[company]}
 const imported=await initialize(target,snapshot)
 assert(imported.documents>1000)
 assert.deepEqual(await checkSnapshot(target,snapshot),{events:10,accounts:1})
})

test('una firma sin registro no equivale a una constancia vigente',async()=>{
 const key=createPrivateKey({key:Buffer.from(process.env.MICELIO_CLOUD,'base64'),format:'der',type:'pkcs8'})
 const proof=signer(key).issue({version:1,folio:randomUUID()})
 const state=await call({proof},{},'verify')
 assert.equal(state.signatureValid,true);assert.equal(state.valid,false);assert.equal(state.status,'desconocida')
})
test('pausa de migración deja consultas disponibles y conserva el orden de eventos',async()=>{
 const data={action:'event',title:'Nueva jornada',date:'2025-12-01'}
 process.env.MICELIO_WRITES_PAUSED='1'
 try{
  await assert.rejects(call(data),/503/)
  assert.equal((await call()).events.length,1)
 }finally{delete process.env.MICELIO_WRITES_PAUSED}
 const {events}=await call(data)
 assert.equal(events[0].title,data.title)
 assert.deepEqual((await call()).events,events)
})
