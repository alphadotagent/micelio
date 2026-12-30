import {randomUUID} from 'node:crypto'
import {pilot} from './pilot-data.js'
const initial={history:[pilot]}
export function controller({store,probe,renew,now=Date.now}){
 const get=async record=>{
  try{return await probe(record)}catch{return {state:'offline'}}
 }
 const busy=x=>x.pending||x.until>now()
 const view=(x,reading)=>({...reading,digest:pilot.digest,history:x.history,checked:now()})
 async function finish(id,record){
  const reading=await get(record)
  if(reading.state!=='active')return view(await store.read(),{state:'pending'})
  const saved=await store.change(x=>{
   if(x.lock!==id||x.pending?.contract!==record.contract)throw Error('changed')
   return {history:[...x.history,{...record,confirmedAt:now(),ledger:reading.ledger}]}
  })
  return view(saved,reading)
 }
 async function inspect(admin=false){
  const x=await store.read()
  if(x.pending&&admin)return finish(x.lock,x.pending)
  if(busy(x))return view(x,{state:'pending'})
  const last=x.history.at(-1)
  const reading=await get(last)
  if(admin&&reading.state==='missing'){
   await store.change(current=>{
    if(current.history.at(-1).contract!==last.contract||busy(current))throw Error('changed')
    return {...current,missing:{ledger:reading.ledger,time:now()}}
   })
  }
  return view(x,reading)
 }
 async function replace(contract){
  const id=randomUUID()
  const x=await store.change(current=>{
   if(busy(current)||current.history.at(-1).contract!==contract||!current.missing||now()-current.missing.time>600000)throw Error('check first')
   return {...current,lock:id,until:now()+240000}
  })
  try{
   const check=await get(x.history.at(-1))
   if(check.state!=='missing'||check.ledger<=x.missing.ledger)throw Error('absence not confirmed')
   const record=await renew(candidate=>store.change(cur=>{
    if(cur.lock!==id||cur.pending||cur.until<=now())throw Error('expired lock')
    return {...cur,pending:candidate}
   }))
   return await finish(id,record)
  }finally{
   await store.change(cur=>cur.lock===id&&!cur.pending?{history:cur.history}:cur)
  }
 }
 return {inspect,replace}
}
export function storage(db){
 const doc=db.collection('testnet').doc('piloto-v1')
 return {
  read:async()=> (await doc.get()).data()||initial,
  change:fn=>db.runTransaction(async tx=>{
   const before=(await tx.get(doc)).data()||initial
   const result=fn(before)
   if(result!==before)tx.set(doc,result)
   return result
  })
 }
}
