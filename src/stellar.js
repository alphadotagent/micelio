import {Address,Keypair,Networks,Operation,TransactionBuilder,rpc,xdr,scValToNative,Contract} from '@stellar/stellar-sdk'
import {createHash} from 'node:crypto'
import {pilot,code} from './pilot-data.js'
const server=new rpc.Server('https://soroban-testnet.stellar.org',{timeout:12000})
const sleep=ms=>new Promise(done=>setTimeout(done,ms))
const digest=(hash=pilot.digest)=>xdr.ScVal.scvBytes(Buffer.from(hash,'hex'))
async function network(){
 if((await server.getNetwork()).passphrase!==Networks.TESTNET)throw Error('wrong network')
}
export async function probe(record,hash=pilot.digest){
 await network()
 const contract=new Address(record.contract).toScAddress()
 const data=key=>xdr.LedgerKey.contractData(new xdr.LedgerKeyContractData({contract,key,durability:xdr.ContractDataDurability.persistent}))
 const keys=[data(digest(hash)),data(xdr.ScVal.scvLedgerKeyContractInstance()),xdr.LedgerKey.account(new xdr.LedgerKeyAccount({accountId:Keypair.fromPublicKey(record.account).xdrPublicKey()}))]
 const {entries,latestLedger:ledger}=await server.getLedgerEntries(...keys)
 if(!Number.isSafeInteger(ledger)||ledger<1||!Array.isArray(entries))throw Error('bad response')
 const entry=entries.find(r=>r.key.toXDR('base64')===keys[0].toXDR('base64'))
 if(!entry)return {state:entries.length?'partial':'missing',ledger}
 const active=scValToNative(entry.val.value.val)
 if(typeof active!=='boolean')throw Error('bad value')
 return {state:active?'active':'revoked',ledger}
}
// Solo se ejecuta tras dos lecturas, confirmación y reserva exclusiva en Firestore.
export async function renew(beforeIssue,hash=pilot.digest,existing=null){
 await network()
 const wasm=Buffer.from(code,'base64')
 if(createHash('sha256').update(wasm).digest('hex')!==pilot.wasmHash)throw Error('wrong code')
 const signer=existing?Keypair.fromSecret(process.env.MICELIO_TESTNET_ISSUER.trim()):Keypair.random(),account=signer.publicKey(),address=new Address(account)
 if(existing){
  if(account!==pilot.account||existing!==pilot.contract)throw Error('unknown issuer')
 }else{
  const fund=await fetch('https://friendbot.stellar.org/?addr='+account,{signal:AbortSignal.timeout(18000),redirect:'error'})
  if(!fund.ok)throw Error('funding')
 }
 const transactions=[]
 async function send(name,op,contract){
  await sleep(1100)
  const tx=await server.prepareTransaction(new TransactionBuilder(await server.getAccount(account),{fee:'10000',networkPassphrase:Networks.TESTNET}).addOperation(op).setTimeout(75).build())
  if(!(Number(tx.fee)<10000000))throw Error('fee')
  tx.sign(signer)
  const hash=Buffer.from(tx.hash()).toString('hex')
  if(name==='issue')await beforeIssue({account,contract,transactions:[...transactions,{name,hash}]})
  const res=await server.sendTransaction(tx)
  if(res.hash!==hash||res.status!=='PENDING')throw Error('submission')
  for(let n=0;n<15;n++){
   await sleep(1200)
   const status=await server.getTransaction(hash)
   if(status.status==='NOT_FOUND')continue
   if(status.status!=='SUCCESS')throw Error('transaction failed')
   transactions.push({name,hash,ledger:status.ledger})
   return status.returnValue
  }
  throw Error('pending')
 }
 let contract=existing
 if(!contract){
  await send('upload',Operation.uploadContractWasm({wasm}))
  const id=await send('create',Operation.createCustomContract({address,wasmHash:Buffer.from(pilot.wasmHash,'hex'),constructorArgs:[address.toScVal()]}))
  contract=Address.fromScVal(id).toString()
 }
 await send('issue',new Contract(contract).call('issue',digest(hash)),contract)
 return {account,contract,transactions}
}
