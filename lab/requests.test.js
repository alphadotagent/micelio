import test from 'node:test'
import assert from 'node:assert/strict'
import {sqlite} from '../src/store.js'
import {registry} from '../src/core.js'
import {submissions} from '../src/requests.js'
test('aislar consumidores, evitar duplicados y solicitar sin emitir',()=>{
 const store=sqlite(':memory:'),app=registry(store,{issue:()=> 'prueba'})
 const send=(origin,b)=>submissions(app,store,origin,b)
 const data={ref:'uno',name:'Demo',title:'Encuentro',date:'2025-01-01',role:'Artista',wa:'privado'}
 assert.equal(send('trama',data)[0].status,'Pendiente')
 assert.equal(send('trama',data).length,1)
 assert.equal(send('legacy').length,0)
 assert.equal(send('legacy',data)[0].role,'Artista')
 const e=app.list().find(e=>e.integration==='trama')
 app.confirm(e.id,e.people[0].id);app.issue(e.id,e.people[0].id)
 assert.equal(send('trama')[0].status,'Emitida')
 assert.equal(send('legacy')[0].link,null)
 assert.ok(!JSON.stringify(send('trama')).includes('privado'))
})
