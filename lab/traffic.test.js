import {test} from 'node:test'
import assert from 'node:assert/strict'
import {budget,guard} from '../src/traffic.js'

// Solo reloj virtual y funciones de prueba. Sin HTTP ni servicios externos.
function fixture(){
 let time=1
 const logs=[]
 const check=budget('local',{perMinute:2,capacity:4,parallel:2,bytes:24},()=>time,x=>logs.push(x))
 const ask=(address='A',run=()=>200,body={})=>{
  const headers={}
  const res={setHeader(k,v){headers[k]=v},status(code){this.code=code;return this},json(){if(this.code!==413)assert.ok(+headers['Retry-After']>0);return this.code}}
  return check({headers:{'x-real-ip':'private-'+address,Authorization:'secret'},body},res,run)
 }
 return {ask,logs,next:()=>time+=60000}
}
test('El cupo se recupera y los registros se agrupan sin datos de visitantes',async()=>{
 const {ask,next,logs}=fixture()
 assert.equal(await ask(),200)
 assert.equal(await ask(),200)
 for(let i=0;i<20;i++)assert.equal(await ask(),429)
 assert.equal(await ask('B'),200)
 assert.ok(logs.length<=2)
 next()
 assert.equal(await ask(),200)
 const summary=logs.map(x=>JSON.parse(x)).find(x=>x.reason==='summary')
 assert.equal(summary.limited,20)
 assert.equal(summary.accepted,3)
 assert.doesNotMatch(logs.join(''),/private-|secret/)
})
test('Al alcanzar la capacidad, rechaza trabajo adicional y libera los cupos al terminar',async()=>{
 const {ask,next}=fixture()
 let release
 const wait=new Promise(done=>{release=done})
 const running=[ask('A',()=>wait),ask('B',()=>wait)]
 assert.equal(await ask('C',()=>assert.fail()),503)
 release(200);await Promise.all(running)
 await assert.rejects(ask('C',()=>{throw Error('ensayo')}))
 assert.equal(await ask('D'),200)
 assert.equal(await ask('E'),503)
 next()
 assert.equal(await ask('E'),200)
})
test('Un cuerpo demasiado grande no alcanza el servicio',async()=>{
 const {ask}=fixture()
 assert.equal(await ask('A',()=>assert.fail(),{x:'z'.repeat(30)}),413)
})
test('Ver información mantiene un presupuesto separado de las fotos',async()=>{
 const fn=guard('feria',()=>200)
 const res={setHeader(){},status(code){this.code=code;return this},json(){return this.code}}
 const req={method:'POST',headers:{},body:{action:'viewInfo'}}
 for(let i=0;i<15;i++)assert.equal(await fn(req,res),200)
 assert.equal(await fn(req,res),429)
 assert.equal(await fn({method:'GET',headers:{},query:{foto:'local'}},res),200)
})

