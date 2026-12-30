import {guard} from '../src/traffic.js'
import {connect} from '../src/firestore.js'
import * as network from '../src/stellar.js'
import {runHit} from '../src/hitos.js'
let db
export default guard('hitos',handler)
async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Access-Control-Allow-Origin','https://alpha-ferias-navidad.vercel.app')
 const post=req.method==='POST',secret=process.env.MICELIO_TRAMA?.trim()
 const fail=(n,error)=>res.status(n).json({error})
 if(!post&&req.method!=='GET')return fail(405,'Método inválido.')
 if(post&&(!secret||req.headers.authorization!=='Bearer '+secret))return fail(403,'Solo Trama.')
 const {ref,reel}=post?req.body||{}:req.query
 const action=post?req.body?.action:'read'
 if(!/^(?:dicreme|[a-f0-9-]{36})$/.test(ref||'')||typeof reel!=='string'||!/^[-\w]{5,40}$/.test(reel))return fail(400,'Datos inválidos.')
 if(post){
  if(!['issue','renew','check'].includes(action)||!req.headers['content-type']?.startsWith('application/json')||(action!=='check'&&req.body.confirm!==true))return fail(400,'Falta confirmar el alcance.')
  if(process.env.MICELIO_WRITES_PAUSED==='1')return fail(503,'Mantenimiento.')
 }
 try{
  const upstream=await fetch('https://alpha-ferias-navidad.vercel.app/api/feria',{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(12000)})
  if(!upstream.ok)throw Error('Trama')
  db??=connect()
  const out=await runHit({ref,reel,action,network,db,rows:await upstream.json(),key:process.env.MICELIO_CLOUD})
  return res.json(out)
 }catch(e){
  if([404,409].includes(e.status)&&e.message.length<160&&e.constructor===Error)return fail(e.status,e.message)
  console.error('Hito',e.name,e.code||'unavailable')
  return fail(503,'No se pudo confirmar el registro. Consulta su estado antes de reintentar.')
 }
}
