import {createVM} from '@ethereumjs/vm'
import {createCustomCommon,Mainnet,Hardfork} from '@ethereumjs/common'
import {createAddressFromString} from '@ethereumjs/util'
import {Interface,getBytes} from 'ethers'
import solc from 'solc'
import fs from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {receipt} from './receipt.js'
test('Avalanche · contrato Solidity en EVM local con chainId 43113',async()=>{
 const common=createCustomCommon({chainId:43113},Mainnet,{hardfork:Hardfork.Shanghai})
 const vm=await createVM({common})
 assert.equal(vm.common.chainId(),43113n)
 const content=fs.readFileSync(new URL('Micelio.sol',import.meta.url),'utf8')
 const out=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources:{'Micelio.sol':{content}},settings:{evmVersion:'shanghai',outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}})))
 const {abi,evm}=out.contracts['Micelio.sol'].Micelio,iface=new Interface(abi)
 const issuer=createAddressFromString('0x'+'11'.repeat(20)),other=createAddressFromString('0x'+'22'.repeat(20))
 const deployed=await vm.evm.runCall({caller:issuer,data:Buffer.from(evm.bytecode.object,'hex'),gasLimit:3000000n})
 assert(!deployed.execResult.exceptionError&&deployed.createdAddress)
 const id=receipt()
 const call=async(fn,caller=issuer)=> (await vm.evm.runCall({to:deployed.createdAddress,caller,data:getBytes(iface.encodeFunctionData(fn,[id])),gasLimit:200000n})).execResult
 const state=async()=>iface.decodeFunctionResult('state',(await call('state',other)).returnValue)[0]
 const denied=async(fn,who)=>assert.equal((await call(fn,who)).exceptionError?.error,'revert')
 assert.equal(await state(),0n)
 await denied('issue',other);await denied('revoke',issuer)
 assert(!(await call('issue')).exceptionError)
 await denied('issue',issuer);await denied('revoke',other)
 assert.equal(await state(),1n)
 assert(!(await call('revoke')).exceptionError)
 await denied('revoke',issuer);await denied('issue',issuer)
 assert.equal(await state(),2n)
})
