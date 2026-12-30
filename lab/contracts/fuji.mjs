import {Wallet,JsonRpcProvider,ContractFactory,Contract,formatEther,parseEther,keccak256,getCreateAddress} from 'ethers'
import solc from 'solc'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {receipt} from './receipt.js'
const url='https://api.avax-test.network/ext/bc/C/rpc'
const provider=new JsonRpcProvider(url,43113,{batchMaxCount:1})
const file=new URL('../../docs/fuji.json',import.meta.url)
const address='0xeD7203C07bE9034eD86F6C6E23894B2Dd93B2265'
const source=fs.readFileSync(new URL('Micelio.sol',import.meta.url),'utf8')
const tests=`
contract CheckFuji {
 constructor(bytes32 id) {
   Micelio m=new Micelio();
   require(uint(m.state(id))==0);
   m.issue(id);
   require(uint(m.state(id))==1);
   (bool dup,)=address(m).call(abi.encodeCall(m.issue,(id)));
   require(!dup);
   m.revoke(id);
   require(uint(m.state(id))==2);
   (bool replay,)=address(m).call(abi.encodeCall(m.issue,(id)));
   require(!replay);
   assembly {mstore(0,43113) return(0,32)}
 }
}`
function compile(content,name){
 const output=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources:{'Micelio.sol':{content}},settings:{evmVersion:'shanghai',outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}})))
 const {abi,evm}=output.contracts['Micelio.sol'][name]
 return new ContractFactory(abi,'0x'+evm.bytecode.object)
}
async function run(){
 assert.equal(BigInt(await provider.send('eth_chainId',[])),43113n)
 const data=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{address,chainId:43113,digest:'0x'+receipt().toString('hex'),synthetic:true}
 assert.equal(data.address,address);assert.equal(data.chainId,43113)
 const factory=compile(source,'Micelio')
 const harness=compile(source+tests,'CheckFuji')
 const block=await provider.getBlockNumber()
 const balance=await provider.getBalance(address)
 console.log('Fuji C-Chain',block,'saldo de prueba',formatEther(balance))
 const request=await harness.getDeployTransaction(data.digest)
 const result=await provider.send('eth_call',[{data:request.data,from:address,gas:'0x4c4b40'},'0x'+block.toString(16)])
 assert.equal(BigInt(result),43113n)
 data.simulation={block,rpc:url,method:'eth_call',bytecodeHash:keccak256(factory.bytecode),result,states:[0,1,2]}
 const save=()=>fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n')
 save()
 console.log('Simulación remota aprobada sin persistir datos')
 if(process.argv[2]!=='--deploy-fuji-only')return
 const wallet=new Wallet(fs.readFileSync(new URL('../../private/fuji-only.key',import.meta.url),'utf8').trim(),provider)
 assert.equal(wallet.address,address)
 async function submit(name,request){
  if(!data[name]){
   const nonce=await provider.getTransactionCount(address,'pending')
   assert.equal(nonce,name==='creation'?0:1)
   const tx=await wallet.populateTransaction({...request,nonce})
   assert.equal(tx.chainId,43113n)
   const cost=tx.gasLimit*(tx.maxFeePerGas??tx.gasPrice)
   assert(cost<=parseEther('0.05')&&cost<=await provider.getBalance(address),'Saldo de Fuji insuficiente o tarifa excesiva')
   const raw=await wallet.signTransaction(tx)
   data[name]=keccak256(raw);save()
   await provider.broadcastTransaction(raw)
  }
  const r=await provider.waitForTransaction(data[name],1,45000)
  assert.equal(r?.status,1);return r
 }
 const deployed=await submit('creation',await factory.getDeployTransaction())
 assert.equal(deployed.contractAddress,getCreateAddress({from:address,nonce:0}))
 data.contract=deployed.contractAddress;save()
 const c=new Contract(data.contract,factory.interface,provider)
 assert.equal(await c.issuer(),address)
 await submit('issue',await c.issue.populateTransaction(data.digest))
 assert.equal(await c.state(data.digest),1n)
 data.active=true;save();console.log('Contrato y emisión confirmados',data.contract,data.issue)
}
run().catch(e=>{console.error(String(e.shortMessage||e.message).slice(0,240));process.exitCode=1}).finally(()=>provider.destroy())
