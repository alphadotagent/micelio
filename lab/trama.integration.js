import test from 'node:test'
import assert from 'node:assert/strict'
import {generateKeyPairSync,randomUUID} from 'node:crypto'
import {connect,namespace,initialize} from '../src/firestore.js'
import {route} from '../src/cloud.js'
import proxy from '../../navidad/api/micelio.js'

test('Trama → Micelio → Firestore → constancia y consulta de retorno',async t=>{
 assert.match(process.env.FIRESTORE_EMULATOR_HOST||'',/^127\.0\.0\.1:\d+$/)
 const env=process.env
 Object.assign(env,{MICELIO_STORAGE:'firestore',MICELIO_FIREBASE_PROJECT:'demo-micelio',MICELIO_DATASET:'lab-'+randomUUID(),FERIA_ADMIN:randomUUID(),MICELIO_ADMIN:randomUUID(),MICELIO_TRAMA:randomUUID(),MICELIO_CLOUD:generateKeyPairSync('ed25519').privateKey.export({format:'der',type:'pkcs8'}).toString('base64')})
 const db=connect()
 t.after(()=>db.terminate())
 await initialize(namespace(db,env.MICELIO_DATASET),{events:[],accounts:[]})
 async function run(fn,body,key,method=body?'POST':'GET'){
  const res={code:200,status(n){this.code=n;return this},setHeader(){},end(){},json(out){this.data=out}}
  await fn({body,method,headers:{'content-type':'application/json',authorization:'Bearer '+key}},res)
  return res
 }
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
  assert.equal(url,'https://micelio-alpha-docere.vercel.app/api/requests')
  assert.equal(opts.headers.Authorization,'Bearer '+env.MICELIO_TRAMA)
  const payload=opts.body&&JSON.parse(opts.body)
  if(payload)assert.deepEqual(Object.keys(payload).sort(),['date','name','ref','title','work'])
  const result=await run(route('requests'),payload,env.MICELIO_TRAMA,opts.method)
  return Response.json(result.data,{status:result.code})
 })
 const trama=body=>run(proxy,body,env.FERIA_ADMIN)
 const admin=async(endpoint,body)=>{
  const r=await run(route(endpoint),body,env.MICELIO_ADMIN)
  assert.equal(r.code,200,r.data?.error);return r.data
 }
 const sample={ref:'local-1',name:'Taller QA',title:'Encuentro QA local',date:'2025-10-05',work:'Mostró su oficio',wa:'privado',notes:'privado'}
 assert.equal((await run(proxy,sample,'')).code,401)
 assert.equal((await trama(sample)).data[0].status,'Pendiente')
 assert.equal((await trama(sample)).data.length,1)
 assert.equal((await trama({...sample,work:'Cambio'})).code,400)
 const [e]=await admin('events'),body={event:e.id,person:e.people[0].id}
 assert.equal((await run(route('diplomas'),body,env.MICELIO_ADMIN)).code,400)
 await admin('confirm',body)
 assert.equal((await trama()).data[0].status,'Confirmada')
 const {link}=await admin('diplomas',body)
 const [status]=(await trama()).data
 assert.equal(status.status,'Emitida');assert.equal(status.link,link)
 assert.equal((await run(route('verify'),{proof:link},'')).data.valid,true)
 assert.equal(JSON.stringify(status).includes('privado'),false)
})
