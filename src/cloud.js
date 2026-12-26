import {visit} from './portfolio.js'
import {workspace,status,guest} from './workspace.js'
import {legacy} from './legacy.js'
import {submissions} from './requests.js'
import {readFileSync} from 'node:fs'
import {get,put,head,BlobNotFoundError} from '@vercel/blob'
import {registry} from '../src/core.js'
import {signer} from '../src/sign.js'
import {createPrivateKey,createPublicKey} from 'node:crypto'
import {verify} from '../verificador/check.mjs'
import QR from 'qrcode'
const url='https://micelio-alpha-docere.vercel.app/'
async function open(path='pilot/events-v1.json'){
 const current=await head(path).catch(e=>{if(e instanceof BlobNotFoundError)return null;throw e})
 const blob=await get(path,{access:'private',useCache:false})
 if(!!current!==!!blob||current&&!current.etag)throw Error('Inconsistent storage')
 const events=blob?JSON.parse(await new Response(blob.stream).text()):[]
 let dirty=false
 return {list:()=>events,get:id=>events.find(e=>e.id===id),
 save:e=>{dirty=true;if(!events.includes(e))events.unshift(e)},
 async commit(){
  if(!dirty)return
  await put(path,JSON.stringify(events),{access:'private',contentType:'application/json',addRandomSuffix:false,allowOverwrite:!!blob,...(blob?{ifMatch:current.etag}:{})})
 }}
}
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
 const key=createPrivateKey({key:Buffer.from(process.env.MICELIO_CLOUD.trim(),'base64'),format:'der',type:'pkcs8'})
 if(endpoint==='verify'){
  if(typeof b.folio==='string')return res.json({status:status(await open(),b.folio)})
  let record
  try{record=await verify(String(b.proof||'').split('#').at(-1),createPublicKey(key).export({format:'jwk'}))||await verify(String(b.proof||'').split('#').at(-1),JSON.parse(readFileSync('verificador/key.json','utf8')))}catch{}
  const state=record?status(await open(),record.folio):'desconocida'
  return res.json({valid:!!record&&state!=='revocada',signatureValid:!!record,status:state,record:record||null})
 }
 const store=await open()
 const app=registry(store,signer(key))
 if(read&&endpoint==='events')return res.json(app.list())
 let result,proof
 try{
 if(endpoint==='legacy'&&req.headers['x-portfolio']==='1'){
  result={portfolioVersion:1,...visit(store,b)}
  if(b.action==='view')result.qr=await QR.toDataURL('https://alpha-legacy-app.vercel.app/perfil.html#'+b.token,{width:400})
 }else if(endpoint==='legacy'&&req.headers['x-guest'])result=guest(store,req.headers['x-guest'],b)
 else if(endpoint==='legacy'&&req.headers['x-operator']){
  const accounts=await open('pilot/operators-v1.json')
  result=workspace(app,store,accounts,req.headers['x-operator'],read?null:b)
  if(b.action==='issue'||b.action==='print'){
   const row=result.people.find(x=>x.title===b.title&&x.date===b.date&&x.ref===b.ref)
   if(row?.link)result.qr=await QR.toDataURL(row.link,{width:700,errorCorrectionLevel:'M'})
  }
  await accounts.commit()
 }
 else if(endpoint==='legacy')result=legacy(app,store,read?null:b)
 else if(endpoint==='requests')result=submissions(app,store,source,read?null:b)
 else if(endpoint==='events'){
  const event=app.create(b)
  event.origin=admin?'admin':'trama'
  result={id:event.id}
 }else{
  if(!admin&&store.get(b.event)?.origin!=='trama')return fail(403,'Evento fuera de tu integración')
  if(endpoint==='participants')result={id:app.register(b.event,b).id}
  else if(endpoint==='confirm'){app.confirm(b.event,b.person);result={confirmed:true}}
  else if(endpoint==='activities')proof=app.action(b.event,b.work)
  else if(endpoint==='diplomas')proof=app.issue(b.event,b.person)
  else return fail(404,'Ruta inexistente')
 }
 }catch(e){return fail(400,e.message)}
 if(proof){
  const link=url+'#'+proof
  result={link,qr:await QR.toDataURL(link,{width:720,errorCorrectionLevel:'M'}),record:JSON.parse(Buffer.from(proof.split('.')[0],'base64url'))}
 }
 try{await store.commit()}catch(e){
  if(/precondition|conflict|already exists|etag/i.test(e.message))return fail(409,'El registro cambió. Recarga antes de reintentar.')
  throw e
 }
 return res.json(result)
 }catch(e){console.error('Micelio',e.name);return fail(503,'Servicio temporalmente no disponible')}
 }
}
