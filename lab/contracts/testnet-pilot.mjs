import {Address,Keypair,Networks,Operation,TransactionBuilder,rpc,xdr,scValToNative,Contract} from '@stellar/stellar-sdk'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import wabt from 'wabt'
import {receipt} from './receipt.js'
import assert from 'node:assert/strict'
const dest=new URL('../../docs/testnet-pilot.json',import.meta.url)
const server=new rpc.Server('https://soroban-testnet.stellar.org')
const pause=()=>new Promise(r=>setTimeout(r,1500))
async function main(){
 if(process.argv[2]!=='--testnet-only')throw Error('Ejecución explícita única')
 const prior=fs.existsSync(dest)?JSON.parse(fs.readFileSync(dest)):null
 if(prior?.activeAtCheck)throw Error('Prueba ya completada')
 const net=await server.getNetwork()
 assert.equal(net.passphrase,Networks.TESTNET)
 const mod=(await wabt()).parseWat('Micelio.wat',fs.readFileSync(new URL('Micelio.wat',import.meta.url),'utf8'))
 mod.validate()
 const tag=Buffer.from('contractenvmetav0'),abi=Buffer.alloc(12)
 abi.writeUInt32BE(23,4)
 const wasm=Buffer.concat([mod.toBinary({}).buffer,Buffer.from([0,tag.length+13,tag.length]),tag,abi])
 const cache=new URL('../../private/testnet-only.key',import.meta.url)
 const resume=fs.existsSync(cache)
 const account=resume?Keypair.fromSecret(fs.readFileSync(cache,'utf8')):Keypair.random(),publicKey=account.publicKey(),addr=new Address(publicKey)
 const record={network:'Stellar Testnet',account:publicKey,transactions:[],wasmHash:createHash('sha256').update(wasm).digest('hex'),synthetic:true}
 const save=()=>fs.writeFileSync(dest,JSON.stringify(record,null,2)+'\n')
 if(prior){
  assert.equal(prior.wasmHash,record.wasmHash)
  Object.assign(record,prior,{uploadAccount:prior.uploadAccount||prior.account,account:publicKey})
  if(prior.transactions.length>1)assert.equal(prior.account,publicKey)
 }
 if(!resume){
 const friend=await fetch('https://friendbot.stellar.org/?addr='+publicKey,{redirect:'error',signal:AbortSignal.timeout(45000)})
 assert(friend.ok,'Friendbot HTTP '+friend.status)
 fs.writeFileSync(cache,account.secret(),{flag:'wx',mode:0o600})
 }
 await pause()
 async function build(operation){
  return new TransactionBuilder(await server.getAccount(publicKey),{fee:'10000',networkPassphrase:Networks.TESTNET}).addOperation(operation).setTimeout(90).build()
 }
 async function send(name,op){
  const tx=await server.prepareTransaction(await build(op))
  assert(Number(tx.fee)<10000000)
  tx.sign(account)
  const r=await server.sendTransaction(tx)
  assert.equal(r.status,'PENDING')
  for(let i=0;i<40;i++){
   await pause()
   const res=await server.getTransaction(r.hash)
   if(res.status==='NOT_FOUND')continue
   assert.equal(res.status,'SUCCESS')
   record.transactions.push({name,hash:r.hash,ledger:res.ledger});save()
   console.log(name,r.hash)
   return res.returnValue
  }
  throw Error('Confirmación pendiente '+r.hash)
 }
 if(!record.transactions.length)await send('upload',Operation.uploadContractWasm({wasm}))
 if(!record.contract){
 const created=record.transactions.find(t=>t.name==='create')
 const deployed=created?(await server.getTransaction(created.hash)).returnValue:await send('create',Operation.createCustomContract({address:addr,wasmHash:Buffer.from(record.wasmHash,'hex'),constructorArgs:[addr.toScVal()]}))
 record.contract=Address.fromScVal(deployed).toString()
 }
 const c=new Contract(record.contract),id=record.digest?Buffer.from(record.digest,'hex'):receipt()
 record.digest=id.toString('hex');save()
 const val=xdr.ScVal.scvBytes(id)
 if(!record.transactions.some(t=>t.name==='issue'))await send('issue',c.call('issue',val))
 const result=await server.simulateTransaction(await build(c.call('active',val)))
 assert.equal(scValToNative(result.result.retval),true)
 record.activeAtCheck=true;record.checkedAtLedger=result.latestLedger;save()
 console.log(record.contract,'verificado')
}
main().catch(e=>{console.error(String(e.message||e).replace(/S[A-Z2-7]{55}/g,'[privado]').slice(0,320));process.exitCode=1})
