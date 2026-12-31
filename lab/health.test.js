import {test} from 'node:test'
import assert from 'node:assert/strict'
import {snapshot,check} from '../src/health.js'
import {warnings} from '../public/health.js'
import panel from '../api/panel.js'
test('Salud requiere administración y el colector exige su canal',async()=>{
 for(const action of ['usage','health','signal']){
  const res={setHeader(){},status(n){this.statusCode=n;return this},json(){}}
  await panel({headers:{'content-type':'application/json'},body:{action},method:'POST'},res)
  assert.equal(res.statusCode,401)
 }
})
test('Uso agregado excluye detalles privados y rechaza cupos inválidos',()=>{
 const u={name:'CDN Requests',unit:'requests',limit:100,used:84,raw:'privado'}
 const usage=snapshot({usage:[u],traffic:{irrelevant:{raw:'privado'}}})
 assert.ok(!JSON.stringify(usage).includes('privado'))
 assert.throws(()=>snapshot({usage:[{...u,limit:0}]}))
 const d={checks:[],usage,signals:[{app:'trama',at:Date.now(),reason:'busy'}]}
 assert.equal(warnings(d).length,2)
 assert.equal(warnings(d,Date.now()+87000000).length,3)
 assert.equal(warnings({...d,volume:{trama:{directory:85,book:0,max:100}}}).length,3)
})
test('Aísla fallos, demoras y límites de un servicio',async()=>{
 const results=await Promise.all([check('ok',async()=>({state:'active'})),check('fail',async()=>{throw Error()}),check('slow',()=>new Promise(()=>{}),15),check('limited',async()=>{throw {status:429}})])
 assert.deepEqual(results.map(x=>x.status),['ok','issue','issue','limited'])
})
