// Node 24. No lee padrones ni claves del equipo. No envía transacciones.
import {generateKeyPairSync} from 'node:crypto'
import assert from 'node:assert/strict'
import {registry} from '../src/core.js'
import {signer} from '../src/sign.js'
import {verify} from '../verificador/check.mjs'
import {sqlite} from '../src/store.js'
const pair=generateKeyPairSync('ed25519')
const pub=pair.publicKey.export({format:'jwk'})
const store=sqlite(':memory:')
const service=registry(store,signer(pair.privateKey),()=> '2026-05-20')
const e=service.create({title:'Taller ficticio de prototipos',date:'2026-05-18'})
const person=service.register(e.id,{name:'Participante de prueba',role:'Facilitación',work:'Guio la sesión de prototipos',group:'Grupo privado'})
assert.throws(()=>service.issue(e.id,person.id),/confirma/)
service.confirm(e.id,person.id)
const proof=service.issue(e.id,person.id)
assert.equal(service.issue(e.id,person.id),proof)
store.close()
console.log('OK 1. Sin confirmación no se emite. Repetir devuelve la misma constancia.')
const record=await verify(proof,pub)
assert.equal(record.work,person.work)
assert.equal(record.group,undefined)
console.log('OK 2. Con la clave pública previa se lee el aporte sin acceder al padrón.')
const [body,sig]=proof.split('.')
const changed=Buffer.from(JSON.stringify({...JSON.parse(Buffer.from(body,'base64url')),work:'Dirigió el proyecto completo'})).toString('base64url')
assert.equal(await verify(changed+'.'+sig,pub),null)
assert.equal(await verify(proof,generateKeyPairSync('ed25519').publicKey.export({format:'jwk'})),null)
console.log('OK 3. Aporte adulterado y clave ajena rechazados.')
if(process.argv.includes('--testnet')){
 const endpoint='https://soroban-testnet.stellar.org'
 async function rpc(method){
  const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params:{}}),signal:AbortSignal.timeout(15000)})
  assert.ok(r.ok,String(r.status))
  const msg=await r.json()
  assert.ok(msg.result,JSON.stringify(msg.error))
  return msg.result
 }
 const net=await rpc('getNetwork')
 assert.equal(net.passphrase,'Test SDF Network ; September 2015')
 const l=await rpc('getLatestLedger')
 assert.ok(l.sequence>0)
 console.log('OK 4. Testnet · solo lectura',JSON.stringify({utc:new Date().toISOString(),protocol:net.protocolVersion,ledger:l.sequence,hash:l.id}))
}
