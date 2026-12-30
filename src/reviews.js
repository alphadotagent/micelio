import {randomBytes,createHash} from 'node:crypto'
import {evidence} from './hitos.js'
export const sha=x=>createHash('sha256').update(x).digest('hex')
export const decode=proof=>JSON.parse(Buffer.from(proof.split('.')[0],'base64url'))
export function reviewState(x,now=Date.now()){
 const v=x.review
 return v?.digest===sha(x.proof)?v.state==='waiting'&&now>=v.until?'expired':v.state:'none'
}
const fail=()=>{throw Object.assign(new Error('Este enlace ya no está disponible. Solicita uno nuevo.'),{review:true})}
export function sourceOf(x){
 const {source}=decode(x.proof)
 const reel=new URL(source.url).pathname.split('/')[2]
 return {source,reel,ref:source.ref}
}
export function matches(x,rows){
 try{
 const {source,reel,ref}=sourceOf(x)
 return JSON.stringify(source)===JSON.stringify(evidence(rows,ref,reel))
 }catch{return false}
}
export function transition(x,{action,token,decision,note,version},now=Date.now()){
 if(!x?.proof||!x.history?.length)fail()
 const digest=sha(x.proof),current=reviewState(x,now)
 if(['invite','cancel'].includes(action)){
  if((x.review?.version||0)!==version||current==='declined'||current==='confirmed'||current==='correction')fail()
  if(action==='invite'){
   const raw=randomBytes(32).toString('base64url')
   return {review:{version:version+1,state:'waiting',digest,hash:sha(raw),until:now+48*3600000,at:now},output:{raw,until:now+48*3600000}}
  }
  if(current!=='waiting')fail()
  return {review:{version:version+1,state:'canceled',digest,at:now},output:{ok:true}}
 }
 if(current!=='waiting'||typeof token!=='string'||token.length!==43||sha(token)!==x.review.hash)fail()
 if(action==='open')return {output:{...sourceOf(x),until:x.review.until}}
 if(action!=='reply'||!['confirmed','correction','declined'].includes(decision))fail()
 const comment=decision==='correction'?String(note||'').trim().slice(0,450):''
 if(decision==='correction'&&!comment)fail()
 return {review:{version:x.review.version+1,state:decision,digest,at:now,note:comment},output:{ok:true}}
}
export async function respond(db,body,rows){
 const id=body.id
 if(!/^[a-f0-9]{64}$/.test(id)||typeof id!=='string')fail()
 const doc=db.collection('hitos').doc(id)
 return db.runTransaction(async tx=>{
  const x=(await tx.get(doc)).data()
  const {review,output}=transition(x,body)
  if(body.action!=='cancel'&&!matches(x,rows))fail()
  if(review){
   tx.update(doc,{review})
   const {hash,...entry}=review
   tx.create(doc.collection('decisions').doc(String(review.version)),entry)
  }
  return output
 })
}
