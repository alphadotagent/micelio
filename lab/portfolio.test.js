import test from 'node:test'
import assert from 'node:assert/strict'
import {registry} from '../src/core.js'
import {workspace} from '../src/workspace.js'
import {visit} from '../src/portfolio.js'
import {sqlite} from '../src/store.js'
function setup(){
 const db=sqlite(':memory:'),accounts=sqlite(':memory:')
 const app=registry(db,{issue:r=>Buffer.from(JSON.stringify(r)).toString('base64url')+'.demo'})
 const run=(b,k='admin')=>workspace(app,db,accounts,k,b)
 const act=(ref,action,more={})=>{
  const p=run().people.find(x=>x.ref===ref)
  return run({ref,action,personKey:p.personKey,title:p.title,date:p.date,event:p.event,item:ref,version:p.internal.version,...more})
 }
 for(const ref of ['A','B','C']){
  run({action:'create',title:'Taller '+ref,ref,name:'Ada',work:'Facilitó',role:'Guía',email:'privado@example.org',date:'2026-01-01'})
  if(ref==='C')continue
  act(ref,'confirm',{reviewer:'Equipo',basis:'Registro'})
  act(ref,'issue',{approved:true})
 }
 const dest=run().people.find(p=>p.ref==='A').personKey
 act('B','relink',{target:dest});act('A','badge',{badge:'Robótica'})
 const owner=act('A','openProfile').profileToken
 const use=(action,token=owner,data={})=>visit(db,{action,token,...data})
 const ids=use('review').items.map(x=>x.id)
 const publish=()=>use('publish',owner,{consent:true,ids})
 return {act,run,use,ids,publish,owner}
}
test('publicación selectiva y retiro independiente',()=>{
 const {use,ids,publish,owner,act}=setup()
 assert.equal(ids.length,2)
 assert.throws(()=>use('view'))
 assert.throws(()=>use('publish',owner,{ids}))
 assert.throws(()=>use('publish',owner,{ids:['inventado'],consent:true}))
 const first=use('publish',owner,{ids:ids.slice(0,1),consent:true})
 assert.equal(use('view',first.publicId).items.length,1)
 const {publicId,cancel}=publish()
 assert.throws(()=>use('view',first.publicId))
 assert.throws(()=>use('review',publicId))
 const v=use('view',publicId)
 assert.equal(v.items.length,2);assert(v.items.some(i=>i.badge==='Robótica'))
 assert(!JSON.stringify(v).includes('privado'))
 act('A','openProfile')
 assert.throws(()=>use('review',owner))
 use('remove',cancel)
 assert.throws(()=>use('view',publicId));assert.throws(()=>use('remove',cancel))
})
for(const [action,body] of [['withdraw',{reason:'Corrección'}],['relink',{target:''}],['badge',{badge:'Innovación'}]]){
 test(action+' cierra publicación',()=>{
  const {act,use,publish}=setup()
  const {publicId}=publish();act('A',action,body)
  assert.throws(()=>use('view',publicId))
 })
}
test('cartelera sin datos privados y operación limitada',()=>{
 const {run,use,act}=setup()
 const {issuedKey}=run({action:'team',name:'Operador'})
 for(const action of ['badge','relink','openProfile','showEvent','closeProfile'])assert.throws(()=>run({action},issuedKey),/administración/)
 assert.equal(use('institution').events.length,0)
 act('A','showEvent',{visible:true})
 assert.deepEqual(Object.keys(use('institution').events[0]).sort(),['date','place','space','title'])
 act('A','showEvent',{visible:false});assert.equal(use('institution').events.length,0)
 assert.throws(()=>act('C','openProfile'));assert.throws(()=>act('C','badge',{badge:'Innovación'}))
})
