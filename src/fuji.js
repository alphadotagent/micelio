// Contrato de ensayo independiente. Este módulo solo lee datos públicos.
export const fuji={contract:'0x566666FA8278a2cbd49D151D2EbE9f39038db57c',tx:'0xfd84595adcd7222ad0b0429e8496eb81e5354dfd89fc378c694b7449ad7a2faf',digest:'0x7b6e0451db00ecea4535ae4a4b50ffd3ff4a8ce281fffa4a220d15c5a80458f4'}
async function read(method,params=[]){
 const r=await fetch('https://api.avax-test.network/ext/bc/C/rpc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(9000)})
 const d=await r.json()
 if(!r.ok||!d.result)throw Error('Fuji unavailable')
 return d.result
}
export async function checkFuji(){
 const [chain,r,v]=await Promise.all([read('eth_chainId'),read('eth_getTransactionReceipt',[fuji.tx]),read('eth_call',[{to:fuji.contract,data:'0x61d585da'+fuji.digest.slice(2)},'latest'])])
 if(BigInt(chain)!==43113n||r.status!=='0x1'||r.to.toLowerCase()!==fuji.contract.toLowerCase()||r.transactionHash!==fuji.tx)throw Error('Fuji mismatch')
 return {...fuji,state:['unknown','active','revoked'][Number(BigInt(v))]||'unknown',block:Number(BigInt(r.blockNumber))}
}
