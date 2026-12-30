import {visit} from './portfolio.js'
import {workspace,status,guest} from './workspace.js'
import {legacy} from './legacy.js'
import {submissions} from './requests.js'
import {readFileSync} from 'node:fs'
import {persist} from './storage.js'
import {registry} from '../src/core.js'
import {signer} from '../src/sign.js'
import {createPrivateKey,createPublicKey} from 'node:crypto'
import {verify} from '../verificador/check.mjs'
import QR from 'qrcode'
const url='https://micelio-alpha-docere.vercel.app/'
export function route(endpoint){
 return async(req,res)=>{
 res.setHeader('Cache-Control','private,no-store')
 const fail=(code,error)=>res.status(code).json({error})
 try{
 const b=req.body||{}
 const token=req.headers.authorization
 const auth=k=>!!process.env[k]?.trim()&&token==='Bearer '+process.env[k].trim()
 const admin=auth('MICELIO_ADMIN'),integration=auth('MICELIO_TRAMA')
 const source=integration?'trama':auth('MICELIO_LEGACY')?'legacy':null
 const read=req.method==='GET'&&['events','requests','legacy'].includes(endpoint)
 if(!read&&req.method!=='POST')return fail(405,'Método no permitido')
 if(endpoint==='legacy'){if(!auth('LEGACY_REVIEW'))return fail(403,'Acceso interno requerido')}else if(endpoint==='requests'){if(!source)return fail(403,'Usa una clave de integración')}else if(endpoint!=='verify'){
  if(!admin&&!integration)return fail(401,'Clave incorrecta o ausente')
  if(!admin&&(read||!['events','participants'].includes(endpoint)))return fail(403,'Operación reservada a administración')
 }
 if(!read&&(!req.headers['content-type']?.startsWith('application/json')||JSON.stringify(b).length>(endpoint==='legacy'?130000:8192)))return fail(400,'Envía un JSON de hasta 8192 caracteres')
 const publicOp=endpoint==='legacy'&&req.headers['x-portfolio']==='1'
 if(process.env.MICELIO_WRITES_PAUSED==='1'&&!read&&endpoint!=='verify'&&!(publicOp&&['view','institution','review'].includes(b.action)))return fail(503,'Mantenimiento de datos. Reintenta más tarde.')
 const key=createPrivateKey({key:Buffer.from(process.env.MICELIO_CLOUD.trim(),'base64'),format:'der',type:'pkcs8'})

 const lookup=folio=>persist({folio,readOnly:true},store=>status(store,folio))
 if(endpoint==='verify'){
  if(typeof b.folio==='string')return res.json({status:await lookup(b.folio)})
  let record
  try{record=await verify(String(b.proof||'').split('#').at(-1),createPublicKey(key).export({format:'jwk'}))||await verify(String(b.proof||'').split('#').at(-1),JSON.parse(readFileSync('verificador/key.json','utf8')))}catch{}
  const state=record?await lookup(record.folio):'desconocida'
  return res.json({valid:!!record&&state==='vigente',signatureValid:!!record,status:state,record:record||null})
 }

 const portfolio=publicOp
 const options={
  accounts:endpoint==='legacy'&&!portfolio&&!req.headers['x-guest']&&!!req.headers['x-operator'],
  readOnly:read||portfolio&&['institution','view','review'].includes(b.action),
  institution:portfolio&&b.action==='institution',
  owner:portfolio&&['publish','review','remove'].includes(b.action)?{action:b.action,token:b.token}:undefined,
  guestToken:endpoint==='legacy'&&req.headers['x-guest']||undefined,
  view:portfolio&&b.action==='view'?(typeof b.token==='string'?b.token:''):undefined
 }
 const http=(code,message)=>Object.assign(Error(message),{http:code})
 const result=await persist(options,async(store,accounts)=>{
  const app=registry(store,signer(key))
  if(read&&endpoint==='events')return app.list()
  let result,proof
  try{
  if(endpoint==='legacy'&&req.headers['x-portfolio']==='1'){
   result={portfolioVersion:1,...visit(store,b)}
  }else if(endpoint==='legacy'&&req.headers['x-guest'])result=guest(store,req.headers['x-guest'],b)
  else if(endpoint==='legacy'&&req.headers['x-operator']){
   result=workspace(app,store,accounts,req.headers['x-operator'],read?null:b)
  }
  else if(endpoint==='legacy')result=legacy(app,store,read?null:b)
  else if(endpoint==='requests')result=submissions(app,store,source,read?null:b)
  else if(endpoint==='events'){
   const event=app.create(b)
   event.origin=admin?'admin':'trama'
   result={id:event.id}
  }else{
   if(!admin&&store.get(b.event)?.origin!=='trama')throw http(403,'Evento fuera de tu integración')
   if(endpoint==='participants')result={id:app.register(b.event,b).id}
   else if(endpoint==='confirm'){app.confirm(b.event,b.person);result={confirmed:true}}
   else if(endpoint==='activities')proof=app.action(b.event,b.work)
   else if(endpoint==='diplomas')proof=app.issue(b.event,b.person)
   else throw http(404,'Ruta inexistente')
  }
  }catch(e){throw e.http?e:http(400,e.message)}
  if(proof){
   const link=url+'#'+proof
   result={link,record:JSON.parse(Buffer.from(proof.split('.')[0],'base64url'))}
  }

  return result
 })
 if(options.view)result.qr=await QR.toDataURL('https://alpha-legacy-app.vercel.app/perfil.html#'+b.token,{width:400})
 if(options.accounts&&(b.action==='issue'||b.action==='print')){
  const row=result.people.find(x=>x.title===b.title&&x.date===b.date&&x.ref===b.ref)
  if(row?.link)result.qr=await QR.toDataURL(row.link,{width:700,errorCorrectionLevel:'M'})
 }
 if(result?.link&&result?.record)result.qr=await QR.toDataURL(result.link,{width:720,errorCorrectionLevel:'M'})
 return res.json(result)
 }catch(e){
  if(e.http)return fail(e.http,e.message)
  if(e.code===10||/precondition|conflict|already exists|etag/i.test(e.message))return fail(409,'El registro cambió. Recarga antes de reintentar.')
  console.error('Micelio',e.name);return fail(503,'Servicio temporalmente no disponible')
 }
 }
}
