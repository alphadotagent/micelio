import {sign,generateKeyPairSync,createPublicKey} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
export function signer(key){
 return {issue:record=>{
  const body=Buffer.from(JSON.stringify({...record,issuer:'Alpha Docere · Piloto Micelio'})).toString('base64url')
  return body+'.'+sign(null,Buffer.from(body),key).toString('base64url')
 }}
}
export function localSigner(){
 const file='private/pilot.pem',pub='verificador/key.json'
 if(!existsSync(file)&&!existsSync(pub)){
  const {privateKey}=generateKeyPairSync('ed25519')
  writeFileSync(file,privateKey.export({type:'pkcs8',format:'pem'}),{flag:'wx',mode:0o600})
  writeFileSync(pub,JSON.stringify(createPublicKey(privateKey).export({format:'jwk'})),{flag:'wx'})
 }
 if(!existsSync(file))throw Error('Falta la clave local del piloto. No se permite suplantar al emisor.')
 const pem=readFileSync(file)
 if(createPublicKey(pem).export({format:'jwk'}).x!==JSON.parse(readFileSync(pub)).x)throw Error('Clave incorrecta')
 return signer(pem)
}
