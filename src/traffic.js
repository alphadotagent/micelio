import {createHmac,randomBytes} from 'node:crypto'

// Límites por instancia. El registro solo contiene etiquetas constantes y contadores.
const secret=randomBytes(32)
let signalDb
const recent=new Map()
async function signal(reason){
 if(process.env.VERCEL_ENV!=='production'||process.env.MICELIO_WRITES_PAUSED==='1')return
 const now=Date.now()
 if(now-(recent.get(reason)||0)<300000)return
 recent.set(reason,now)
 let timer
 try{
  await Promise.race([(async()=>{
  const {connect}=await import('./firestore.js')
  signalDb??=connect()
  await signalDb.collection('operations').doc('micelio').set({at:Date.now(),reason})
  })(),new Promise(done=>{timer=setTimeout(done,1500)})])
 }catch{}finally{clearTimeout(timer)}
}
export function budget(label,{perMinute,capacity,parallel,bytes},clock=Date.now,report=console.info){
 const clients=new Map()
 let start=clock(),active=0,left=capacity,lastLog=-Infinity
 const empty=()=>({accepted:0,limited:0,busy:0,oversize:0,errors:0,peak:0})
 let counts=empty()
 function emit(now,reason){
  report(JSON.stringify({event:'traffic_guard',group:label,reason,windowStart:start,...counts}))
  lastLog=now
 }
 return async function protect(req,res,run){
  const now=clock()
  if(now-start>=60000){
   if(Object.values(counts).some(Boolean))emit(now,'summary')
   clients.clear();start=now;left=capacity;counts=empty();lastLog=-Infinity
  }
  async function stop(code,reason,wait){
   await signal(reason)
   counts[reason]++
   if(now-lastLog>=10000)emit(now,reason)
   res.setHeader('Cache-Control','private, no-store')
   if(wait)res.setHeader('Retry-After',String(wait))
   return res.status(code).json({error:code===413?'Solicitud demasiado grande.':'Demasiadas consultas. Espera unos segundos antes de volver a intentar.'})
  }
  const seconds=Math.max(1,Math.ceil((start+60000-now)/1000))
  if(left<=0)return stop(503,'busy',seconds)
  const address=req.headers['x-real-ip']||req.socket?.remoteAddress||'local'
  const id=createHmac('sha256',secret).update(String(address)).digest('base64url')
  const used=clients.get(id)||0
  if(used>=perMinute)return stop(429,'limited',seconds)
  if(active>=parallel)return stop(503,'busy',3)
  clients.set(id,used+1);left--
  if(Number(req.headers['content-length'])>bytes||
     (req.body!=null&&Buffer.byteLength(typeof req.body==='string'||Buffer.isBuffer(req.body)?req.body:JSON.stringify(req.body))>bytes)){
   return stop(413,'oversize')
  }
  active++;counts.accepted++;counts.peak=Math.max(counts.peak,active)
  const window=counts
  try{
   if(used+1===Math.ceil(perMinute*.8)||left===Math.floor(capacity*.2))await signal('pressure')
   const result=await run()
   if(res.statusCode>=500){window.errors++;if(window.errors===2)await signal('errors')}
   return result
  }catch(e){window.errors++;if(window.errors===2)await signal('errors');throw e}
  finally{
   active--
   if(window===counts&&(counts.accepted===1||counts.errors>0&&clock()-lastLog>=10000)){
    if(!counts.errors)report(JSON.stringify({event:'traffic_guard',group:label,reason:'first',windowStart:start,...counts}))
    else emit(clock(),'errors')
   }
  }
 }
}
export function guard(name,fn){
 const build=(group,perMinute,capacity,parallel,bytes)=>budget(group,{perMinute,capacity,parallel,bytes})
 const regular=build(name,name==='legacy'?180:60,600,16,name==='libreta'?1200000:256000)
 if(name!=='feria')return (req,res)=>regular(req,res,()=>fn(req,res))
 const photos=build('photos',240,2400,40,1024)
 const contacts=build('contacts',15,240,8,1024)
 const changes=build('directory_changes',30,240,8,2200000)
 const links=build('directory_links',30,240,8,32000)
 return (req,res)=>{
  const action=req.body?.action
  const policy=req.method==='GET'&&req.query?.foto?photos:req.method!=='POST'?regular:
    action==='viewInfo'?contacts:['readLink','saveLink','hideLink','discardLink','issueLink','cancelLink'].includes(action)?links:changes
  return policy(req,res,()=>fn(req,res))
 }
}
