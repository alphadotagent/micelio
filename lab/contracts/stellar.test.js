import {LocalNetwork} from '@soroscope/dev'
import {Address,xdr} from '@stellar/stellar-sdk'
import wabt from 'wabt'
import fs from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import cfg from './testnet.json' with {type:'json'}
import {receipt} from './receipt.js'
test('Stellar Soroban · emisión y revocación en soroban-env-host',async()=>{
 const network=LocalNetwork.create(cfg)
 const mod=(await wabt()).parseWat('Micelio.wat',fs.readFileSync(new URL('Micelio.wat',import.meta.url),'utf8'))
 mod.validate()
 const tag=Buffer.from('contractenvmetav0'),abi=Buffer.alloc(12)
 abi.writeUInt32BE(cfg.protocolVersion,4)
 const wasm=Buffer.concat([mod.toBinary({}).buffer,Buffer.from([0,tag.length+13,tag.length]),tag,abi])
 const issuer=new Address(network.sourceAccount).toScVal().toXDR('base64')
 const {contractId}=network.deploy(wasm,[issuer])
 const hash=receipt()
 const call=(fn,b=hash)=>network.invoke(contractId,fn,[xdr.ScVal.scvBytes(b).toXDR('base64')])
 const query=()=>call('active').report
 const active=()=>{const q=query();assert(q.ok);return q.returnValue.value}
 assert.equal(active(),false)
 assert(!call('revoke').committed)
 const issue=call('issue')
 assert(issue.committed)
 assert.equal(issue.report.auth[0].credentials.type,'sourceAccount')
 assert.equal(active(),true)
 assert(!call('issue').committed)
 assert(!call('issue',Buffer.alloc(31)).committed)
 assert.equal(active(),true)
 const revoke=call('revoke')
 assert(revoke.committed)
 assert.equal(revoke.report.auth[0].credentials.type,'sourceAccount')
 assert.equal(active(),false)
 assert(!call('revoke').committed)
 assert(!call('issue').committed)
 assert.equal(active(),false)
})
