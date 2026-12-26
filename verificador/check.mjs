const bytes=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),ch=>ch.charCodeAt(0))
export async function verify(proof,publicKey){
 if(!/^[\w-]+\.[\w-]{86}$/.test(proof)||proof.length>6000)return null
 const [body,sig]=proof.split('.')
 const key=await crypto.subtle.importKey('jwk',publicKey,{name:'Ed25519'},false,['verify'])
 if(!await crypto.subtle.verify('Ed25519',key,bytes(sig),new TextEncoder().encode(body)))return null
 const r=JSON.parse(new TextDecoder().decode(bytes(body)))
 return r.version===1?r:null
}
