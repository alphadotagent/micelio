import {createHash,randomUUID,createPrivateKey,createPublicKey,verify} from 'node:crypto'
import {signer} from './sign.js'
import {pilot} from './pilot-data.js'
import {controller,storage} from './pilot.js'
const sha=s=>createHash('sha256').update(s).digest('hex')
export function normalizeTx(tx){
 if(/^[a-f0-9]{64}$/.test(tx.hash))return tx
 const bytes=tx.hash.split(',').map(Number)
 if(bytes.length!==32||bytes.join(',')!==tx.hash||!bytes.every(n=>Number.isInteger(n)&&n>=0&&n<=255))throw Error('Invalid transaction hash')
 return {...tx,hash:Buffer.from(bytes).toString('hex')}
}
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status})}
export function evidence(rows,ref,reel){
 const shop=rows.find(x=>x.id===ref&&!x.event&&!x.story)
 const hits=shop?.timeline?.filter(x=>x.kind==='Difusión'&&/^https:\/\/(?:www\.)?instagram\.com\/(?:reel|p)\/([\w-]+)\/?(?:\?[^#]*)?$/.exec(x.url)?.[1]===reel)||[]
 if(!hits.length)fail('El hito no está publicado en Trama.',404)
 if(hits.length!==1)fail('Revisa las publicaciones duplicadas en Trama.')
 const {date,title,summary,url}=hits[0]
 return {origin:'Trama',ref,name:shop.name,date,title,summary,url:url.split('?')[0]}
}
export async function runHit({ref,reel,action,db,network,rows,key}){
 const source=evidence(rows,ref,reel)
 const doc=db.collection('hitos').doc(sha(JSON.stringify([ref,reel])))
 const appKey=createPrivateKey({key:Buffer.from(key.trim(),'base64'),format:'der',type:'pkcs8'})
 const get=async()=> (await doc.get()).data()
 const change=fn=>db.runTransaction(async tx=>{
  const old=(await tx.get(doc)).data()
  const next=fn(old)
  if(next!==old)tx.set(doc,next)
  return next
 })
 const lock=randomUUID()
 let x=await get()
 if(!x&&action==='issue'){
  const proof=signer(appKey).issue({version:1,kind:'reel',folio:randomUUID(),source,issued:new Date().toISOString()})
  x=await change(old=>old||{proof,history:[]})
 }
 if(!x)fail('Todavía no hay constancia.',404)
 if(action==='check'&&x.history.some(r=>r.transactions.some(t=>t.hash.includes(',')))){
  x=await change(old=>({...old,history:old.history.map(r=>({...r,transactions:r.transactions.map(normalizeTx)}))}))
 }
 const [body,sig]=x.proof.split('.')
 if(!verify(null,Buffer.from(body),createPublicKey(appKey),Buffer.from(sig,'base64url')))fail('Firma desconocida.')
 if(JSON.stringify(JSON.parse(Buffer.from(body,'base64url')).source)!==JSON.stringify(source))fail('El hito cambió. Revisa la versión firmada antes de continuar.')
 const digest=sha(x.proof)
 if(x.review?.digest===digest&&['declined','correction'].includes(x.review.state))fail('Constancia retirada o en revisión.',409)
 const store={read:get,change:fn=>change(old=>({...fn(old),proof:old.proof,...(old.review?{review:old.review}:{})}))}
 const c=controller({store,probe:r=>network.probe(r,digest),renew:cb=>network.renew(cb,digest)})
 const result=v=>({...v,history:v.history.map(r=>({...r,transactions:r.transactions.map(normalizeTx)})),digest,proof:x.proof,source,confirmed:x.review?.digest===digest&&x.review?.state==='confirmed'})
 if(action==='renew'){
  if(!x.history.length)fail('Primero debes registrar el hito.')
  return result(await c.replace(x.history.at(-1).contract))
 }
 if(x.history.length||x.pending||x.until>Date.now())return result(await c.inspect(action!=='read'))
 if(action!=='issue')fail('Emisión no iniciada.',404)
 await change(old=>{
  if(old.pending||old.history.length||old.until>Date.now())fail('Ya hay una operación en curso.')
  return {...old,lock,until:Date.now()+240000}
 })
 try{
  const current=await storage(db).read()
  if(current.pending||current.until>Date.now())fail('El contrato piloto está en revisión.')
  const base=current.history.at(-1)
  if((await network.probe(base)).state!=='active')fail('Revisa el contrato piloto desde Micelio.')
  let issued
  try{issued=await network.renew(pending=>change(old=>{
   if(old.lock!==lock||old.pending||old.until<=Date.now())fail('Otro envío está en curso.')
   return {...old,pending}
  }),digest,base.contract===pilot.contract?pilot.contract:null)}catch(error){
   if((await get()).pending)return result(await c.inspect(true))
   throw error
  }
  await change(old=>old.lock===lock?{...old,pending:issued}:old)
  return result(await c.inspect(true))
 }finally{
  await change(old=>old.lock===lock&&!old.pending?{proof:old.proof,history:old.history}:old)
 }
}
