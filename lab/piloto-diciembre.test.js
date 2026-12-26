import test from 'node:test'
import assert from 'node:assert/strict'
import {registry} from '../src/core.js'
import {workspace,guest} from '../src/workspace.js'
import {sqlite} from '../src/store.js'
const cases=[
['bulnes','Registro en Trama · Feria Paseo Bulnes','2026-12-22','Feria','Paseo Bulnes, Santiago',[
['Emilia','Vinculación','Presentó la guía gratuita a los puestos.'],['Tomás','Fotografía','Preparó una foto de portada del puesto.'],['Isidora','Registro','Ingresó una descripción del emprendimiento.'],['Julián','Revisión','Revisó los enlaces de Instagram.'],['Sol','Difusión','Preparó un guion colectivo para la feria.'],['Vicente','Seguimiento','Organizó las consultas posteriores a la feria.']]],
['jaibot','Recreo con Jaibot · Colegio Cervantes','2026-12-23','Colegio','Colegio Cervantes',[
['Amalia','Coordinación','Coordinó la llegada de la delegación.'],['Lucas','Robótica','Preparó a Jaibot para la demostración.'],['Antonia','Mediación','Guio el baile junto a Jaibot durante el recreo.'],['Gaspar','Apoyo técnico','Revisó el equipo al cierre del recreo.']]]
].map(([slug,t,date,space,place,list])=>({slug,title:'SIMULACIÓN · '+t,date,space,place,rows:list.map(([n,role,w],i)=>({ref:'sim-'+slug+'-2026-'+(i+1),name:n+' Demo '+(i+1),role,work:'Simulación · '+w,group:'Delegación ficticia · Diciembre 2026',institution:'Equipo de prueba '+(i%2?'Sur':'Norte')+' (ficticio)'}))}))

test('Delegación ficticia en dos actividades · revisión sin publicar',()=>{
 const store=sqlite(':memory:'),accounts=sqlite(':memory:')
 const app=registry(store,{issue:r=>Buffer.from(JSON.stringify(r)).toString('base64url')+'.demo'})
 const run=(b,k='admin')=>workspace(app,store,accounts,k,b)
 const {issuedKey}=run({action:'team',name:'Operador de prueba'})
 for(const {title,date,space,place,rows} of cases){
   const event=run({action:'event',title,date,space,place},issuedKey).events.find(e=>e.title===title).id
   run({action:'import',event,rows},issuedKey)
 }
 const list=run().people
 assert.equal(list.length,10)
 const {ref,title,date}=list.find(p=>p.name==='Antonia Demo 3')
 const act=(action,data={},k)=>run({action,ref,title,date,version:run().people.find(p=>p.ref===ref).internal.version,...data},k)
 const review={reviewer:'Simulación',basis:'Prueba local'}
 assert.throws(()=>act('confirm',review,issuedKey),/administración/)
 act('confirm',review)
 act('issue',{approved:true})
 const {invitation}=act('invite',{institution:'Receptor ficticio'})
 assert.deepEqual(Object.keys(guest(store,invitation)).sort(),['date','institution','name','role','title','work'])
 guest(store,invitation,{decision:'Solicito corrección',by:'Testigo Demo',position:'Simulación'})
 assert.throws(()=>guest(store,invitation))
 assert.equal(run().people.find(p=>p.ref===ref).response.decision,'Solicito corrección')
 assert.equal(run().people.filter(p=>p.status==='Pendiente').length,9)
})
