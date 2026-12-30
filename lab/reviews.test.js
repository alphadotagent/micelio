import test from 'node:test'
import assert from 'node:assert/strict'
import {transition,reviewState,matches} from '../src/reviews.js'
const source={origin:'Trama',ref:'dicreme',name:'Taller QA',date:'2026-12-29',title:'Taller',summary:'Contenido autorizado',url:'https://instagram.com/p/qa0000/'}
const rows=[{id:'dicreme',name:source.name,timeline:[{...source,kind:'Difusión'}]}]
function fixture(){
 const x={proof:Buffer.from(JSON.stringify({source})).toString('base64url')+'.prueba',history:[{}]}
 const apply=(b,now=1000)=>{
  const {review,output}=transition(x,b,now)
  if(review)x.review=review
  return output
 }
 return {x,apply}
}
for(const decision of ['confirmed','declined','correction'])test('Enlace de respuesta única · '+decision,()=>{
 const {x,apply}=fixture()
 const {raw:token}=apply({action:'invite',version:0})
 assert(!JSON.stringify(x).includes(token));assert.equal(reviewState(x,2000),'waiting')
 assert.equal(apply({action:'open',token}).source.name,source.name)
 assert.equal(apply({action:'open',token}).source.name,source.name)
 assert.throws(()=>apply({action:'reply',token,decision:'correction',note:' '}))
 apply({action:'reply',token,decision,note:'Cambiar texto'})
 assert.equal(reviewState(x),decision)
 assert.throws(()=>apply({action:'reply',token,decision}))
 assert.throws(()=>apply({action:'open',token}))
})
test('Expiración, sustitución, retiro, concurrencia y cambio de versión',()=>{
 const {x,apply}=fixture()
 const first=apply({action:'invite',version:0})
 assert.throws(()=>apply({action:'open',token:first.raw},first.until))
 assert.throws(()=>apply({action:'invite',version:0}))
 const next=apply({action:'invite',version:1})
 assert.throws(()=>apply({action:'open',token:first.raw}))
 apply({action:'cancel',version:2})
 assert.throws(()=>apply({action:'open',token:next.raw}))
 const last=apply({action:'invite',version:3})
 assert(matches(x,rows));assert(!matches(x,[]))
 x.proof+='x';assert.throws(()=>apply({action:'reply',token:last.raw,decision:'confirmed'}))
})
