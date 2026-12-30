import test from 'node:test'
import assert from 'node:assert/strict'
import {controller} from '../src/pilot.js'
import {pilot} from '../src/pilot-data.js'
import handler from '../api/testnet.js'
function fixture(states,crash=false){
 let data={history:[pilot]},calls=0,n=0
 const store={read:async()=>data,change:async f=>(data=f(data))}
 const probe=async()=>{const state=states.shift();if(!state)throw Error();return {state,ledger:++n}}
 const renew=async cb=>{
  calls++
  const next={account:'qa',contract:'segunda',transactions:[]}
  await cb(next)
  if(crash)throw Error('response lost')
  return next
 }
 return {...controller({store,probe,renew}),calls:()=>calls}
}
for(const status of ['active','revoked','partial','offline']){
 test('Bloquea reemisión · '+status,async()=>{
  const f=fixture(status==='offline'?[]:[status])
  assert.equal((await f.inspect(true)).state,status)
  await assert.rejects(()=>f.replace(pilot.contract))
  assert.equal(f.calls(),0)
 })
}
test('Solo una renovación tras dos comprobaciones. Conserva el historial y la huella.',async()=>{
 const f=fixture(['missing','missing','active','active'])
 await f.inspect(true)
 const res=await Promise.allSettled([f.replace(pilot.contract),f.replace(pilot.contract)])
 assert.equal(res.filter(r=>r.status==='fulfilled').length,1)
 const view=await f.inspect()
 assert.equal(view.digest,pilot.digest)
 assert.deepEqual(view.history.map(t=>t.contract),[pilot.contract,'segunda'])
 assert.equal(f.calls(),1)
})
test('No reemite si vuelve el registro ni si la consulta previa era pública',async()=>{
 const f=fixture(['missing','missing','active'])
 await f.inspect()
 await assert.rejects(()=>f.replace(pilot.contract))
 await f.inspect(true)
 await assert.rejects(()=>f.replace(pilot.contract))
 assert.equal(f.calls(),0)
})
test('Reconcilia una emisión de respuesta perdida sin repetirla',async()=>{
 const f=fixture(['missing','missing','active'],true)
 await f.inspect(true)
 await assert.rejects(()=>f.replace(pilot.contract))
 assert.equal((await f.inspect()).state,'pending')
 assert.equal((await f.inspect(true)).history.length,2)
 assert.equal(f.calls(),1)
})
test('Ruta sin clave rechazada antes de usar una red',async()=>{
 const res={setHeader(){},status(n){this.code=n;return this},json(){}}
 await handler({method:'POST',headers:{},body:{action:'renew',confirm:true}},res)
 assert.equal(res.code,401)
})
