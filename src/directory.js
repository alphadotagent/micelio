import {randomUUID} from 'node:crypto'
const families={
 'Programa y formación':['Speaker','Tallerista','Panelista','Moderador/a','Presentador/a de pitch','Maestro/a de ceremonias','Curador/a de contenidos','Mentor/a','Jurado'],
 'Organización':['Organizador/a','Coordinación general','Producción ejecutiva','Coordinación de sala','Enlace con expositores','Gestión de alianzas','Dirección de escenario'],
 'Operación y comunidad':['Staff','Voluntariado','Acreditación','Logística','Montaje y desmontaje','Mediación comunitaria','Coordinación de acopio solidario','Apoyo de accesibilidad','Intérprete de lengua de señas'],
 'Técnica':['Técnica de sonido','Técnica de iluminación','Técnica de sonido y luces','Operación audiovisual','Transmisión en vivo','Soporte informático'],
 'Exposición':['Atención de stand','Expositor/a de stand','Demostración de robótica','Representante de delegación','Participante'],
 'Arte y cultura':['DJ','MC de hip-hop','Beatboxer','Artista escénico/a','Músico/a'],
 'Difusión':['Fotografía','Video','Prensa','Creación de contenido','Gestión de redes sociales']
}
const medals={
 'Robótica':'Demostró o acompañó el uso de un sistema robótico.',
 'Liderazgo':'Coordinó un equipo y respondió por un resultado.',
 'Innovación':'Presentó una solución o prototipo y explicó su aporte.',
 'Vinculación':'Conectó personas, organizaciones o proyectos.',
 'Mediación':'Facilitó la participación o el diálogo entre públicos.',
 'Comunicación':'Explicó un tema de forma comprensible para la audiencia.',
 'Apoyo técnico':'Preparó, operó o resolvió incidencias con equipos.',
 'Formación':'Guio una actividad práctica y acompañó el aprendizaje.',
 'Producción':'Organizó recursos y tiempos para ejecutar una actividad.',
 'Creación artística':'Presentó una obra o intervención ante la comunidad.',
 'Compromiso solidario':'Contribuyó a una campaña con una tarea comprobable.',
 'Accesibilidad':'Facilitó el acceso o la participación de personas con barreras.'
}
const id='alpha-directory-v1'
export const types=['Auspiciador','Partner solidario','Aliado de difusión','Coorganizador','Institución anfitriona','Expositor','Colaborador técnico']
export function directory(accounts){
 return accounts.get(id)||{id,version:0,companies:[],support:[],
 roles:Object.entries(families).flatMap(([group,names],i)=>names.map((name,j)=>({id:'r'+i+'-'+j,group,name}))),
 medals:Object.entries(medals).map(([name,group],i)=>({id:'m'+i,name,group}))}
}
const field=(s,n=80,required=false)=>{
 const v=typeof s==='string'?s.trim().replace(/\s+/g,' '):''
 if((required&&!v)||v.length>n)throw Error('Revisa los campos y su longitud.')
 return v
}
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
export function changeDirectory(accounts,d,events,b){
 if(d.version!==b.version)throw Error('El catálogo cambió. Actualiza antes de guardar.')
 if(!['roles','medals','companies','support'].includes(b.kind))throw Error('Sección inválida.')
 const items=d[b.kind],old=items.find(x=>x.id===b.id)
 if(b.id&&!old)throw Error('Elemento inexistente.')
 let data
 if(typeof b.archived==='boolean'){
  if(!old)throw Error('Registro inexistente.')
  data={archived:b.archived}
 }else if(b.kind==='support'){
  if(!d.companies.some(x=>x.id===b.company&&!x.archived)||!events.some(e=>e.id===b.event)||!types.includes(b.type))throw Error('Selecciona empresa, actividad y vínculo.')
  data={company:b.company,event:b.event,type:b.type,work:field(b.work,180,true)}
 }else{
  const name=field(b.name,b.kind==='companies'?80:42,true)
  if(items.some(x=>x!==old&&norm(x.name)===norm(name)))throw Error('Ya existe ese nombre. Revisa también los archivados.')
  data={name}
  if(b.kind==='companies'){
   const next=field(b.next,10)
   if(next&&(!/^\d{4}-\d\d-\d\d$/.test(next)||!Number.isFinite(Date.parse(next))||new Date(next).toISOString().slice(0,10)!==next))throw Error('Fecha inválida.')
   Object.assign(data,{contact:field(b.contact,120),next,notes:field(b.notes,180)})
  }else data.group=field(b.group,140,true)
 }
 if(old)Object.assign(old,data)
 else items.push({...data,id:randomUUID()})
 d.version++;accounts.save(d)
}
export function projectDirectory(d,admin){
 return {version:d.version,roles:admin?d.roles:d.roles.filter(x=>!x.archived),...(admin?{medals:d.medals,companies:d.companies,support:d.support,types}:{})}
}
