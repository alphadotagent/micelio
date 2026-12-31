import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes,randomUUID,generateKeyPairSync} from 'node:crypto'
import {mkdir,writeFile} from 'node:fs/promises'
import QR from 'qrcode'
import {connect,initialize,namespace} from '../src/firestore.js'
import {route} from '../src/cloud.js'
import legacy from '../../alpha-legacy-app/api/micelio.js'
import {verify} from '../verificador/check.mjs'

const host=process.env.FIRESTORE_EMULATOR_HOST
if(process.env.TRAMA_FIRESTORE_TEST_ISOLATED!=='1'||!/^127\.0\.0\.1:\d+$/.test(host||'')||process.env.VERCEL)throw Error('Solo emulador aislado')
const {privateKey,publicKey}=generateKeyPairSync('ed25519')
const key=publicKey.export({format:'jwk'})
const secret=()=>randomBytes(32).toString('base64url')
Object.assign(process.env,{MICELIO_STORAGE:'firestore',MICELIO_FIREBASE_PROJECT:'demo-micelio',MICELIO_DATASET:'pilot-'+randomUUID(),
 LEGACY_ADMIN:secret(),LEGACY_REVIEW:secret(),MICELIO_CLOUD:privateKey.export({format:'der',type:'pkcs8'}).toString('base64')})
const cases=[
 ['yungay','AI Day Barrio Yungay','2026-12-11','Centro cultural','Teatro Comunitario Novedades','Álex','Moderación','Coordinó las preguntas de un conversatorio sobre tecnología y cultura.'],
 ['bulnes','Registro de Trama en Feria Paseo Bulnes','2026-12-22','Feria','Paseo Bulnes','Emilia','Vinculación','Presentó la guía de Trama a los emprendimientos de la feria.'],
 ['jaibot','Recreo con Jaibot','2026-12-23','Colegio','Colegio Cervantes','Lucas','Robótica','Preparó el robot para una demostración durante el recreo.']
]
async function request(fn,body,headers={}){
 const res={statusCode:200,setHeader(){},status(n){this.statusCode=n;return this},json(out){this.out=out}}
 await fn({method:body?'POST':'GET',headers:{'content-type':'application/json',...headers},body},res)
 return res
}
test('Tres actividades históricas · Legacy, Micelio, Firestore y verificación de práctica',async t=>{
 const db=connect()
 t.after(()=>db.terminate())
 await initialize(namespace(db,process.env.MICELIO_DATASET),{events:[],accounts:[]})
 const realFetch=global.fetch
 const upstream=route('legacy')
 t.mock.method(global,'fetch',async(url,options)=>{
  if(String(url).startsWith('http://'+host+'/'))return realFetch(url,options)
  assert.equal(url,'https://micelio-alpha-docere.vercel.app/api/legacy')
  const r=await request(upstream,options.body?JSON.parse(options.body):undefined,Object.fromEntries(new Headers(options.headers)))
  return Response.json(r.out,{status:r.statusCode})
 })
 async function send(body,code=200){
  const r=await request(legacy,body,{authorization:'Bearer '+process.env.LEGACY_ADMIN})
  assert.equal(r.statusCode,code,r.out?.error)
  return r.out
 }
 const verifyAPI=async proof=>(await request(route('verify'),{proof})).out
 const demos=[]
 for(const [ref,title,date,space,place,who,role,work] of cases){
  const name=who+' · Persona ficticia'
  const data=await send({action:'event',title,date,space,place})
  const event=data.events.find(e=>e.title===title).id
  const imported=await send({action:'import',event,rows:[{ref,name,role,work:'Práctica · '+work,group:'Laboratorio aislado'}]})
  const find=data=>data.people.find(x=>x.ref===ref)
  const act=(state,action,extra={},code)=>send({event,action,ref,title,date,version:find(state).internal.version,...extra},code)
  assert.equal(find(imported).status,'Pendiente')
  await act(imported,'issue',{approved:true},400)
  const checked=await act(imported,'confirm',{reviewer:'Revisión ficticia',basis:'Caso de laboratorio, sin asistencia acreditada'})
  assert.equal(find(checked).status,'Confirmada')
  await act(checked,'issue',{approved:false},400)
  const issued=await act(checked,'issue',{approved:true})
  const proof=find(issued).link.split('#')[1]
  const result=await verifyAPI(proof)
  assert.equal(result.status,'vigente');assert.equal(result.valid,true)
  assert.deepEqual(await verify(proof,key),result.record)
  assert.equal(result.record.name,name)
  assert.equal(result.record.event,title)
  assert.equal(result.record.date,date)
  assert.equal(result.record.group,undefined)
  assert.ok(!JSON.stringify(result.record).includes('Revisión ficticia'))
  const changed=Buffer.from(JSON.stringify({...result.record,role:'Otro'})).toString('base64url')+'.'+proof.split('.')[1]
  assert.equal((await verifyAPI(changed)).valid,false)
  const qr=await QR.toDataURL('https://micelio-alpha-docere.vercel.app/ensayo#'+ref,{width:460,margin:4})
  demos.push({ref,place,proof,qr})
  t.diagnostic(ref+' · '+result.record.folio+' · firma y registro verificados en emulador')
 }
 const state=await send()
 assert.equal(state.events.length,3)
 assert.equal(state.people.length,3)
 for(const p of demos)assert.equal((await verifyAPI(p.proof)).valid,true)
 const dir=new URL('../private/practica/',import.meta.url)
 await mkdir(dir,{recursive:true})
 await writeFile(new URL('muestras.json',dir),JSON.stringify({key,demos},null,2)+'\n')
})
