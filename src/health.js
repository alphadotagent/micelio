import {controller,storage} from './pilot.js'
import {probe} from './stellar.js'
import {checkFuji} from './fuji.js'
const projects=['trama','micelio','legacy']
export const names=['CDN Requests','Fast Data Transfer','Active CPU','Fast Origin Transfer','Function Invocations','Provisioned Memory']
export const stats=['accepted','limited','busy','oversize','errors','peak']
const number=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<1e15
export function snapshot(raw){
 if(!Array.isArray(raw?.usage)||!raw.usage.length||raw.usage.length>6)throw Error()
 const usage=raw.usage.map(({name,used,limit,unit})=>{
  if(!names.includes(name)||!number(used)||!number(limit)||!limit||typeof unit!=='string'||!/^[-\w .\/]+$/.test(unit)||unit.length>32)throw Error()
  return {name,used,limit,unit}
 })
 const traffic={}
 for(const app of projects){
  const entry=raw.traffic?.[app]
  if(!entry){traffic[app]=null;continue}
  if(!stats.every(k=>Number.isSafeInteger(entry[k])&&number(entry[k])))throw Error()
  traffic[app]=Object.fromEntries(stats.map(k=>[k,entry[k]]))
 }
 return {usage,traffic,at:Date.now()}
}
export async function check(name,fn,timeout=12500){
 const start=Date.now()
 let timer
 try{
  const details=await Promise.race([fn(),new Promise((_,reject)=>{timer=setTimeout(reject,timeout)})])
  const ms=Date.now()-start
  return {name,ms,status:details.state&&details.state!=='active'?'issue':ms>5000?'slow':'ok',...details}
 }catch(e){return {name,status:e?.status===429?'limited':'issue',ms:Date.now()-start}}
 finally{clearTimeout(timer)}
}
async function json(url,options={}){
 const r=await fetch(url,{...options,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(11000)})
 if(!r.ok)throw Object.assign(Error(),{status:r.status})
 return r.json()
}
async function volumes(db){
 const key=process.env.MICELIO_TRAMA?.trim()
 const meta=key?json('https://alpha-ferias-navidad.vercel.app/api/micelio?health=storage',{headers:{Authorization:'Bearer '+key}}).then(x=>{
  if(number(x.directory)&&number(x.book)&&number(x.max)&&x.max)return {directory:x.directory,book:x.book,max:x.max}
  return null
 }).catch(()=>null):null
 const root=db.collection('micelio').doc(process.env.MICELIO_DATASET||'piloto-v1')
 const counts=Promise.all(['events','people','folios'].map(async k=>(await root.collection(k).count().get()).data().count)).catch(()=>null)
 const [trama,micelio]=await Promise.all([meta,counts])
 return {trama,micelio}
}
let last,pending
export async function health(db){
 if(last&&Date.now()-last.at<30000)return last
 if(pending)return pending
 pending=(async()=>{
  const volume=check('Firebase',()=>volumes(db))
  const checks=await Promise.all([
   check('Trama',async()=>{
    const rows=await json('https://alpha-ferias-navidad.vercel.app/api/feria')
    if(!Array.isArray(rows))throw Error()
    return {records:rows.length}
   }),
   check('Micelio',async()=>{
    const snap=await db.collection('hitos').count().get()
    return {records:snap.data().count}
   }),
   check('Alpha Legacy',async()=>{
    const r=await json('https://alpha-legacy-app.vercel.app/api/perfil',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'institution'})})
    if(!Array.isArray(r.events))throw Error()
    return {records:r.events.length}
   }),
   check('Stellar Testnet',async()=>({state:(await controller({store:storage(db),probe}).inspect(false)).state})),
   check('Avalanche Fuji',async()=>({state:(await checkFuji()).state}))
  ])
  return last={checks,volume:await volume,at:Date.now()}
 })().finally(()=>{pending=null})
 return pending
}
export async function monitor(db){
 const [result,usage,signals]=await Promise.all([
  health(db),db.collection('operations').doc('usage').get().then(d=>d.data()||null).catch(()=>null),
  Promise.all(projects.map(async app=>{
   const d=(await db.collection('operations').doc(app).get()).data()
   return d&&Date.now()-d.at<3600000?{app,...d}:null
  })).then(rows=>rows.filter(Boolean)).catch(()=>null)
 ])
 return {...result,usage,signals}
}
