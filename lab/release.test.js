import test from 'node:test'
import assert from 'node:assert/strict'
import {registry} from '../src/core.js'
import {sqlite} from '../src/store.js'
import {workspace,guest} from '../src/workspace.js'
import {visit} from '../src/portfolio.js'

function fixture(){
 const db=sqlite(':memory:'),accounts=sqlite(':memory:')
 const app=registry(db,{issue:r=>Buffer.from(JSON.stringify(r)).toString('base64url')+'.local'})
 const run=(b,k='admin')=>workspace(app,db,accounts,k,b)
 const row=()=>run().people.find(p=>p.ref==='a')
 const act=(action,extra={})=>{
  const p=row()
  return run({action,ref:p.ref,item:p.ref,event:p.event,personKey:p.personKey,version:p.internal.version,title:p.title,date:p.date,...extra})
 }
 const use=(action,token,more={})=>visit(db,{action,token,...more})
 const draft={action:'create',title:'Encuentro',ref:'a',date:'2025-01-01',name:'Ficticia',role:'Panelista',work:'Presentó',phone:'56911111111',email:'registro@example.org',group:'GRUPO-INTERNO',institution:'INTERNA'}
 run(draft)
 act('confirm',{reviewer:'REVISOR-PRIVADO',basis:'ANTECEDENTE-INTERNO'})
 act('issue',{approved:true})
 const owner=act('openProfile').profileToken
 const ids=use('review',owner).items.map(i=>i.id)
 const publish=()=>use('publish',owner,{ids,consent:true})
 return {run,act,use,owner,publish,db,row,draft}
}
test('48 horas exactas de edición, retiro independiente y consulta vigente',t=>{
 const now=Date.now()
 t.mock.method(Date,'now',()=>now)
 const {owner,publish,use}=fixture()
 const {publicId,cancel}=publish()
 assert.equal(use('review',owner).until,now+48*3600000)
 Date.now.mock.mockImplementation(()=>now+48*3600000)
 assert.throws(()=>use('review',owner),/vencido/)
 assert.throws(publish,/vencido/)
 assert.equal(use('view',publicId).items.length,1)
 use('remove',cancel)
 assert.throws(()=>use('view',publicId))
})
test('rotación, cancelación y expiración de invitaciones externas',t=>{
 const {db,act}=fixture()
 const invite=()=>act('invite',{institution:'Entidad de prueba'}).invitation
 const first=invite(),second=invite()
 assert.throws(()=>guest(db,first))
 assert.equal(guest(db,second).name,'Ficticia')
 act('cancelInvite')
 assert.throws(()=>guest(db,second))
 const third=invite(),later=Date.now()+49*3600000
 t.mock.method(Date,'now',()=>later)
 assert.throws(()=>guest(db,third),/vencido/)
})
test('la ficha pública, la constancia y la consulta de un invitado excluyen campos privados',()=>{
 const {act,publish,use,db}=fixture()
 const {publicId}=publish()
 const view=use('view',publicId)
 const record=JSON.parse(Buffer.from(view.items[0].link.split('#')[1].split('.')[0],'base64url'))
 const external=guest(db,act('invite',{institution:'Contraparte'}).invitation)
 assert.doesNotMatch(JSON.stringify([view,record,external]),/56911111111|registro@example|GRUPO-INTERNO|INTERNA|REVISOR-PRIVADO|ANTECEDENTE-INTERNO/)
 assert.deepEqual(Object.keys(view.items[0]).sort(),['badge','date','id','link','name','role','title','work'])
})
test('nuevas emisiones quedan fuera del permiso concedido y de la invitación anterior',()=>{
 const {publish,use,owner,run,row,draft,act}=fixture()
 const {publicId}=publish()
 const data={...draft,title:'Segunda jornada',ref:'b',personKey:row().personKey}
 run(data)
 run({...data,action:'confirm',version:1,reviewer:'Equipo',basis:'Revisión'})
 run({...data,action:'issue',version:2,approved:true})
 assert.equal(use('view',publicId).items.length,1)
 assert.equal(use('review',owner).items.length,1)
 const renewed=act('openProfile').profileToken
 assert.equal(use('review',renewed).items.length,2)
 assert.equal(use('view',publicId).items.length,1)
})
test('el cierre administrativo anula los tres enlaces',()=>{
 const {publish,use,owner,act}=fixture()
 const {publicId,cancel}=publish()
 act('closeProfile')
 for(const [action,token] of [['review',owner],['view',publicId],['remove',cancel]])assert.throws(()=>use(action,token))
})
test('edición desactualizada conserva la versión más reciente',()=>{
 const {act,row}=fixture()
 const version=row().internal.version
 act('edit',{email:'actual@example.org'})
 assert.throws(()=>act('edit',{version,email:'anterior@example.org'}),/cambió/)
 assert.equal(row().internal.email,'actual@example.org')
})
test('operador sin acceso a emisión, validación, retiro o administración',()=>{
 const {run}=fixture()
 const {issuedKey,staff}=run({action:'team',name:'Equipo de prueba'})
 for(const action of ['team','disable','confirm','issue','withdraw','invite','cancelInvite','directory','badge','showEvent','openProfile','closeProfile','relink']){
  assert.throws(()=>run({action},issuedKey),/administración/)
 }
 assert.equal(run(null,issuedKey).staff.length,0)
 run({action:'disable',id:staff[0].id})
 assert.throws(()=>run(null,issuedKey),/desactivado/)
})
