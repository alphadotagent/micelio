import test from 'node:test'
import assert from 'node:assert/strict'
import {split,restore} from './firestore-plan.js'
import {directory} from '../src/directory.js'
const fixture=()=>{
 const catalog=directory({get:()=>null})
 catalog.companies.push({id:'org',name:'Empresa ficticia',contact:'test@example.org'})
 catalog.support.push({id:'s',company:'org',event:'e0',work:'Equipos'})
 const events=Array.from({length:10},(_,n)=>({
  id:'e'+n,integration:'legacy',title:'Jornada '+n,
  people:Array.from({length:100},(_,i)=>({
   id:'p'+n+'-'+i,name:'Demo '+i,internal:{personKey:'k'+i,version:3,email:'demo@example.org'},
   proof:'ejemplo-'+n+'-'+i,badge:'Robótica',withdrawn:[{folio:'prueba-'+n+'-'+i}]
  }))
 }))
 events[0].portfolios=[{id:'k0',history:[{action:'consent-v1',ids:['ejemplo']}],selected:['ejemplo'],until:1}]
 return {events,accounts:[{id:'operador',disabled:true},catalog]}
}
test('plan Firestore local · 1000 aportes, consentimientos y catálogo en orden de lectura inverso',()=>{
 const data=fixture(),docs=split(data)
 assert(!('people' in docs.get('events/e0').data))
 assert(!('companies' in docs.get('accounts/alpha-directory-v1').data))
 assert.deepEqual(restore(new Map([...docs].reverse())),data)
})
test('plan Firestore local · la pérdida de un aporte detiene la reconstrucción',()=>{
 const docs=split(fixture())
 docs.delete('events/e0/people/p0-0')
 assert.throws(()=>restore(docs),/Cantidad/)
})
test('plan Firestore local · una referencia duplicada no sobrescribe otra',()=>{
 const data=fixture()
 data.events[0].people[1].id=data.events[0].people[0].id
 assert.throws(()=>split(data),/duplicado/)
})
