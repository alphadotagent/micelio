import test from 'node:test'
import assert from 'node:assert/strict'
import {legacy} from '../src/legacy.js'
import {registry} from '../src/core.js'
import {sqlite} from '../src/store.js'
import {submissions} from '../src/requests.js'
test('Legacy revisa, emite y registra envío sin publicar contactos',()=>{
 const store=sqlite(':memory:')
 let proof
 const app=registry(store,{issue:d=>{proof=d;return 'demo'}})
 const b={ref:'a',title:'Taller',date:'2025-01-01',name:'Ejemplo',role:'Guía',work:'Facilitación',email:'demo@example.org'}
 const call=(action,version,data={})=>legacy(app,store,{...b,action,version,...data})[0]
 assert.equal(call('create').status,'Pendiente')
 assert.equal(call('create').internal.version,1)
 assert.throws(()=>call('issue',1,{approved:true}))
 assert.throws(()=>call('sent',1,{channel:'Otro'}))
 assert.equal(call('edit',1,{work:'Trabajo'}).work,'Trabajo')
 assert.throws(()=>call('confirm',1))
 assert.throws(()=>call('confirm',2))
 assert.equal(call('confirm',2,{reviewer:'Equipo',basis:'Lista interna'}).status,'Confirmada')
 assert.throws(()=>call('issue',3))
 assert.equal(call('issue',3,{approved:true}).status,'Emitida')
 assert.equal(call('edit',4,{name:'Otro'}).name,b.name)
 assert.equal(call('sent',5,{channel:'Correo'}).internal.channel,'Correo')
 assert.equal(proof.work,'Trabajo')
 assert.ok(!JSON.stringify(proof).includes(b.email))
 assert.ok(!JSON.stringify(submissions(app,store,'legacy')).includes(b.email))
 assert.equal(submissions(app,store,'trama').length,0)
})
test('no admite un registro de Trama para revisión',()=>{
 const store=sqlite(':memory:'),app=registry(store,{})
 const data={title:'Encuentro',date:'2025-01-01',name:'Demo',ref:'a'}
 submissions(app,store,'trama',data)
 assert.throws(()=>legacy(app,store,{...data,action:'confirm',version:0,reviewer:'A',basis:'B'}))
})
