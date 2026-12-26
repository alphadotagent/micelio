import test from 'node:test'
import assert from 'node:assert/strict'
import {generateKeyPairSync} from 'node:crypto'
import {sqlite} from '../src/store.js'
import {registry} from '../src/core.js'
import {signer} from '../src/sign.js'
import {verify} from '../verificador/check.mjs'
import {corroborate} from '../src/corroboration.js'
const key=generateKeyPairSync('ed25519'),pub=key.publicKey.export({format:'jwk'})
const app=registry(sqlite(':memory:'),signer(key.privateKey),()=> '2026-05-01')
const {id}=app.create({title:'Prueba',date:'2026-04-01',space:'Colegio'})
const input={name:'Ejemplo',role:'Docente',organization:'Interna',group:'Privado'}
const p=app.register(id,input)
test('no duplica registro',()=>assert.throws(()=>app.register(id,input)))
test('invitación no equivale a participación',()=>assert.throws(()=>app.issue(id,p.id)))
test('no confirma en el futuro',()=>{
 const e=app.create({title:'Pendiente',date:'2027-01-01'})
 assert.throws(()=>app.confirm(e.id,app.register(e.id,input).id))
})
test('emisión estable y datos mínimos',async()=>{
 app.confirm(id,p.id)
 const token=app.issue(id,p.id)
 assert.equal(token,app.issue(id,p.id))
 const record=await verify(token,pub)
 assert.equal(record.name,input.name)
 assert.equal(record.organization,undefined)
 assert.equal(record.group,undefined)
 assert.equal(await verify('A'+token.slice(1),pub),null)
 assert.equal(await verify(token,generateKeyPairSync('ed25519').publicKey.export({format:'jwk'})),null)
})
test('acción sin padrón de personas',async()=>{
 const token=app.action(id,'Taller de arte')
 const r=await verify(token,pub)
 assert.equal(r.kind,'activity');assert.equal(r.space,'Colegio')
 assert.equal(r.name,undefined);assert.equal(r.work,'Taller de arte')
 assert.throws(()=>app.action(id,'Otra acción'))
})
const ctx={actor:{id:'test'},request:{id:'1',forUser:'test',claim:'a',version:1,kind:'activity',expires:12,organization:'o'},claim:{id:'a',version:1,kind:'activity'},mandate:{approved:true,user:'test',organization:'o',scopes:['activity'],from:1,until:15},now:10,decision:'confirm'}
test('un mandato vigente permite respaldar la acción',()=>assert.equal(corroborate(ctx).organization,'o'))
test('sin mandato solo puede responder en nombre propio',()=>{
 assert.throws(()=>corroborate({...ctx,mandate:null}))
 assert.equal(corroborate({...ctx,mandate:null,request:{...ctx.request,organization:null}}).organization,null)
})
for(const [name,data] of Object.entries({vencida:{now:12},revocado:{mandate:{...ctx.mandate,revoked:true}},ajena:{actor:{id:'otro'}},usada:{request:{...ctx.request,used:true}},distinta:{claim:{...ctx.claim,version:2}},exceso:{mandate:{...ctx.mandate,scopes:['attendance']}}}))test('rechaza solicitud '+name,()=>assert.throws(()=>corroborate({...ctx,...data})))
