// Diagnóstico manual con datos locales. No emite documentos válidos.
import {registry} from '../src/core.js'
import {sqlite} from '../src/store.js'
import {workspace,guest} from '../src/workspace.js'
import {visit} from '../src/portfolio.js'
const db=sqlite(':memory:'),accounts=sqlite(':memory:')
const app=registry(db,{issue:r=>Buffer.from(JSON.stringify(r)).toString('base64url')+'.local'})
const run=b=>workspace(app,db,accounts,'admin',b)
for(const title of ['SIMULACIÓN · Taller','Encuentro']){
 const p={title,date:'2025-01-01',name:'Test Local',role:'Panelista',work:'Ejercicio',ref:'a'}
 const row=()=>run().people.find(x=>x.title===title)
 const act=(action,data={})=>run({...p,action,personKey:row().personKey,version:row().internal.version,...data})
 run({...p,action:'create'})
 act('confirm',{reviewer:'Prueba',basis:'Ejercicio'})
 try{act('issue',{approved:true})}catch(e){console.log(title,e.message);continue}
 if(!row().eligible){console.log('Simulación · excluida del perfil, constancia individual generada:',Boolean(row().link));continue}
 const token=act('openProfile').profileToken
 const ids=visit(db,{action:'review',token}).items.map(i=>i.id)
 const {publicId}=visit(db,{action:'publish',token,ids,consent:true})
 const {invitation}=act('invite',{institution:'Entidad ficticia'})
 guest(db,invitation,{decision:'Solicito corrección',by:'Test',position:'Revisor'})
 let visible=false
 try{visible=visit(db,{action:'view',token:publicId}).items.length>0}catch{}
 console.log('Corrección solicitada · estado:',row().status,'visible:',visible)
}
