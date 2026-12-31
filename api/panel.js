import {snapshot,monitor} from '../src/health.js'
import {guard} from '../src/traffic.js'
import {connect} from '../src/firestore.js'
import {sourceOf,reviewState,respond,matches,sha,decode,transition} from '../src/reviews.js'
import {probe} from '../src/stellar.js'
import QR from 'qrcode'
import {checkFuji} from '../src/fuji.js'
let db
const origin='https://micelio-alpha-docere.vercel.app'
async function sources(){
 const res=await fetch('https://alpha-ferias-navidad.vercel.app/api/feria',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)})
 if(!res.ok)throw Error()
 const rows=await res.json()
 if(!Array.isArray(rows))throw Error()
 return rows
}
export default guard('panel',handler)
async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const fail=(n,error)=>res.status(n).json({error})
 const isAdmin=!!process.env.MICELIO_ADMIN?.trim()&&req.headers.authorization==='Bearer '+process.env.MICELIO_ADMIN.trim()
 const b=req.body||{}
 if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return fail(405,'Usa POST JSON.')
 if(b.action==='signal'){
  if(process.env.MICELIO_WRITES_PAUSED==='1')return fail(503,'Pausa')
  const valid=k=>!!process.env[k]?.trim()&&req.headers.authorization==='Bearer '+process.env[k].trim()
  const app=valid('LEGACY_REVIEW')?'legacy':valid('MICELIO_TRAMA')?'trama':null
  if(!app)return fail(401,'Acceso de integración requerido.')
  if(!['limited','busy','errors','pressure','oversize'].includes(b.reason))return fail(400,'Señal inválida.')
  try{
   db??=connect()
   await db.collection('operations').doc(app).set({at:Date.now(),reason:b.reason})
   return res.json({ok:true})
  }catch{return fail(503,'Sin registro')}
 }
 if(!['open','reply','qr'].includes(b.action)&&!isAdmin)return fail(401,'Acceso de equipo requerido.')
 if(!['open','list','qr','network','fuji','health'].includes(b.action)&&process.env.MICELIO_WRITES_PAUSED==='1')return fail(503,'Mantenimiento.')
 try{
  if(b.action==='health')return res.json(await monitor(db??=connect()))
  if(b.action==='usage'){
   let safe
   try{safe=snapshot(b.snapshot)}catch{return fail(400,'Resumen inválido')}
   db??=connect()
   await db.collection('operations').doc('usage').set(safe)
   return res.json({ok:true})
  }
  if(b.action==='fuji')return res.json(await checkFuji())
  if(b.action==='qr'){
   const {ref,reel}=b
   if(typeof ref!=='string'||typeof reel!=='string'||!/^(dicreme|[a-f0-9-]{36})$/.test(ref)||!/^[-\w]{5,40}$/.test(reel))return fail(400,'QR inválido.')
   const url=origin+'/hito?'+new URLSearchParams({ref,reel})
   return res.json({url,png:await QR.toDataURL(url,{width:810,margin:4,errorCorrectionLevel:'M'})})
  }
  db??=connect()
  if(b.action==='list'){
   const [snapshot,rows]=await Promise.all([db.collection('hitos').get(),sources().catch(()=>null)])
   const hits=[]
   for(const doc of snapshot.docs){
    const x=doc.data(),{source,ref,reel}=sourceOf(x),last=x.history.at(-1)
    hits.push({id:doc.id,source,ref,reel,issued:decode(x.proof).issued,version:x.review?.version||0,review:reviewState(x),note:x.review?.note||'',until:x.review?.until||0,published:rows?matches(x,rows):null,count:x.history.length,network:last?'unchecked':x.pending?'pending':'unissued',hash:last?.transactions.at(-1)?.hash})
   }
   return res.json({hits,trama:!!rows,legacy:!!process.env.MICELIO_LEGACY?.trim(),bridge:!!process.env.MICELIO_TRAMA?.trim()})
  }
  if(b.action==='network'&&typeof b.id==='string'&&/^[a-f0-9]{64}$/.test(b.id)){
   const x=(await db.collection('hitos').doc(b.id).get()).data()
   return res.json(await probe(x.history.at(-1),sha(x.proof)))
  }
  if(!['invite','open','reply','cancel'].includes(b.action))return fail(400,'Operación inválida.')
  if(['open','reply'].includes(b.action)&&(!/^[a-f0-9]{64}$/.test(b.id)||!/^[-\w]{43}$/.test(b.token)))return fail(410,'Enlace inválido.')
  if(['open','reply'].includes(b.action)){
   const row=(await db.collection('hitos').doc(b.id).get()).data()
   transition(row,b) // Validar antes de solicitar el directorio. La transacción vuelve a comprobar.
  }
  const out=await respond(db,b,b.action==='cancel'?[]:await sources())
  if(out.raw)return res.json({url:origin+'/confirmar#'+b.id+'.'+out.raw,until:out.until})
  return res.json(out)
 }catch(e){return e.review?fail(410,e.message):fail(503,'No se pudo comprobar el estado. Vuelve a consultar.')}
}
