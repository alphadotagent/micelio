// Consulta de solo lectura. No crea cuentas, no firma ni transmite transacciones.
import {Contract,Networks,TransactionBuilder,rpc,scValToNative,xdr} from '@stellar/stellar-sdk'
import assert from 'node:assert/strict'
import info from '../../docs/testnet-pilot.json' with {type:'json'}
const server=new rpc.Server('https://soroban-testnet.stellar.org')
assert.equal((await server.getNetwork()).passphrase,Networks.TESTNET)
const contract=new Contract(info.contract)
const call=contract.call('active',xdr.ScVal.scvBytes(Buffer.from(info.digest,'hex')))
const tx=new TransactionBuilder(await server.getAccount(info.account),{fee:'10000',networkPassphrase:Networks.TESTNET}).addOperation(call).setTimeout(60).build()
const r=await server.simulateTransaction(tx)
assert(r.result?.retval,'Sin respuesta. Revisa el RPC o si Testnet se reinició.')
const active=scValToNative(r.result.retval)
console.log({contract:info.contract,ledger:r.latestLedger,active})
assert.equal(active,true)
