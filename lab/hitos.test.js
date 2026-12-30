import assert from 'node:assert/strict'
import test from 'node:test'
import {generateKeyPairSync,createHash} from 'node:crypto'
import {runHit,normalizeTx} from '../src/hitos.js'
test('Recupera la referencia hexadecimal de bytes sin cambiar la transacción',()=>{
 const bytes=Uint8Array.from({length:32},(_,i)=>255-i)
 const converted=normalizeTx({hash:bytes.toString()})
 assert.equal(converted.hash,Buffer.from(bytes).toString('hex'))
 assert.equal(normalizeTx(converted),converted)
 assert.throws(()=>normalizeTx({hash:'0,1,2'}))
})
import {verify} from '../verificador/check.mjs'
const {privateKey,publicKey}=generateKeyPairSync('ed25519')
const key=privateKey.export({format:'der',type:'pkcs8'}).toString('base64')
function fixture(){
 const docs=new Map()
 const db={collection:name=>({doc:id=>({id:name+id,get:async()=>({data:()=>docs.get(name+id)})})}),runTransaction:cb=>cb({get:d=>d.get(),set:(d,x)=>docs.set(d.id,x)})}
 const entry={url:'https://www.instagram.com/p/fakeQA01/?utm=a',date:'2026-12-29',title:'Hito 01',kind:'Difusión',summary:'Prueba',note:'PRIVADO'}
 const rows=[{id:'dicreme',name:'Taller QA',timeline:[entry],wa:'PRIVADO'}]
 let n=0
 const network={probe:async()=>({ledger:123,state:'active'}),renew:async(cb,digest,contract)=>{
  const result={contract,transactions:[{hash:'1'.repeat(64)}]}
  await cb(result);n++;return result
 }}
 const run=(action='read',reel='fakeQA01')=>runHit({ref:'dicreme',reel,action,db,network,rows,key})
 return {run,entry,rows,count:()=>n}
}
test('Hito · firma pública, sin notas, reintento y retiro',async()=>{
 const f=fixture()
 await assert.rejects(()=>f.run(),/Todavía/)
 const receipt=await f.run('issue')
 assert.equal(receipt.state,'active')
 assert.equal(receipt.digest,createHash('sha256').update(receipt.proof).digest('hex'))
 const doc=await verify(receipt.proof,publicKey.export({format:'jwk'}))
 assert(!JSON.stringify(doc).includes('PRIVADO'))
 assert.equal(doc.source.url,'https://www.instagram.com/p/fakeQA01/')
 assert.equal((await f.run('issue')).digest,receipt.digest)
 assert.equal(f.count(),1)
 f.entry.title='Cambio';await assert.rejects(()=>f.run(),/cambió/)
 f.rows[0].timeline=[];await assert.rejects(()=>f.run(),/publicado/)
})
test('Hito 02 · conserva el primero y rechaza duplicados',async()=>{
 const f=fixture()
 const first=await f.run('issue')
 f.rows[0].timeline.push({...f.entry,url:'https://instagram.com/reel/fakeQA02/',title:'Hito 02'})
 assert.notEqual((await f.run('issue','fakeQA02')).digest,first.digest)
 assert.equal((await f.run()).digest,first.digest)
 f.rows[0].timeline.push(f.entry)
 await assert.rejects(()=>f.run('issue'),/duplicadas/)
 assert.equal(f.count(),2)
})
