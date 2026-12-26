import test from 'node:test'
import assert from 'node:assert/strict'
import {registry} from '../src/core.js'
import {workspace} from '../src/workspace.js'
import {sqlite} from '../src/store.js'
function setup(){
 const db=sqlite(':memory:'),accounts=sqlite(':memory:')
 const app=registry(db,{issue:()=>''})
 const run=(b,k='admin')=>workspace(app,db,accounts,k,b)
 const save=(kind,data)=>run({action:'directory',kind,version:run().directory.version,...data})
 return {run,save}
}
test('catálogo editable, duplicados, versión y medalla histórica',()=>{
 const {run,save}=setup()
 assert.equal(run().directory.roles.length,46)
 assert.throws(()=>save('roles',{name:'TECNICA de sonido',group:'Arte'}))
 const medal=save('medals',{name:'Escucha',group:'Guio la conversación'}).directory.medals.at(-1)
 const p={name:'Ana',role:'Panelista',work:'Ejemplo',date:'2026-01-01',title:'Conversatorio',ref:'a'}
 run({...p,action:'create'})
 const row=run({...p,action:'confirm',version:1,basis:'Ejemplo',reviewer:'Equipo'}).people[0]
 run({action:'badge',personKey:row.personKey,item:'a',event:row.event,version:2,badge:medal.name})
 assert.throws(()=>run({action:'directory',kind:'medals',version:0,...medal}))
 const s=save('medals',{id:medal.id,archived:true})
 assert(!s.badges.includes(medal.name));assert.equal(s.people[0].badge,medal.name)
 assert(save('medals',{id:medal.id,archived:false}).badges.includes(medal.name))
})
test('organización con dos eventos y contacto privado',()=>{
 const {run,save}=setup()
 const {issuedKey}=run({action:'team',name:'Operador'})
 const company=save('companies',{name:'Empresa Demo',contact:'Privado'}).directory.companies[0].id
 for(const title of ['Expo','Feria']){
  const event=run({action:'event',title,date:'2026-01-02'}).events.find(x=>x.title===title).id
  save('support',{company,event,type:'Auspiciador',work:'Equipos'})
 }
 assert.equal(save('companies',{id:company,archived:true}).directory.support.length,2)
 assert.equal(run().staff.length,1)
 assert.throws(()=>run({action:'directory'},issuedKey))
 assert(!JSON.stringify(run(null,issuedKey)).includes('Privado'))
 assert.throws(()=>save('support',{company,event:'desconocido',type:'Auspiciador',work:'Equipos'}))
})
