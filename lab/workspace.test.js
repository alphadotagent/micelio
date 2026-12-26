import test from 'node:test'
import assert from 'node:assert/strict'
import {registry} from '../src/core.js'
import {workspace,status,guest} from '../src/workspace.js'
import {sqlite} from '../src/store.js'
const store=sqlite(':memory:'),accounts=sqlite(':memory:')
const app=registry(store,{issue:r=>Buffer.from(JSON.stringify(r)).toString('base64url')+'.demo'})
const run=(b,k='admin')=>workspace(app,store,accounts,k,b)
const e={title:'Jornada',date:'2026-01-02'}
const p={...e,name:'Muestra',role:'Guía',work:'Apoyo',ref:'demo'}
test('equipo y nómina',()=>{
 const {issuedKey,staff}=run({action:'team',name:'Operador'})
 const {events}=run({...e,action:'event'},issuedKey)
 const input={action:'import',event:events[0].id,rows:[p]}
 assert.equal(run(input,issuedKey).people.length,1)
 assert.equal(run(input,issuedKey).people.length,1)
 assert.throws(()=>run({...p,action:'confirm'},issuedKey))
 run({action:'disable',id:staff[0].id})
 assert.throws(()=>run(null,issuedKey))
})
test('invitación acotada, retiro, corrección y nueva emisión',()=>{
 const act=(action,b={})=>run({...p,action,version:run().people[0].internal.version,...b})
 const issue=()=>{act('confirm',{reviewer:'A',basis:'Registro'});act('issue',{approved:true});return JSON.parse(Buffer.from(store.list()[0].people[0].proof.split('.')[0],'base64url')).folio}
 const old=issue()
 assert.equal(status(store,old),'vigente')
 const {invitation}=act('invite',{institution:'Ejemplo'})
 assert.throws(()=>guest(store,'otro'))
 assert.equal(guest(store,invitation).name,p.name)
 guest(store,invitation,{decision:'Confirmo',by:'Test',position:'Invitado'})
 assert.throws(()=>guest(store,invitation))
 act('withdraw',{reason:'Corregir aporte'})
 assert.equal(status(store,old),'revocada')
 act('edit',{work:'Otro aporte'})
 const next=issue()
 assert.notEqual(old,next)
 assert.equal(status(store,next),'vigente')
 const t=act('invite',{institution:'Centro'}).invitation
 act('cancelInvite')
 assert.throws(()=>guest(store,t))
})
