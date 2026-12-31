const apps={trama:'Trama',micelio:'Micelio',legacy:'Alpha Legacy'}
const labels={ok:'En línea',slow:'Respuesta lenta',issue:'Revisar',limited:'Límite alcanzado'}
const reason={pressure:'80 % del cupo de tráfico',busy:'saturación',limited:'límite alcanzado',errors:'errores de servicio',oversize:'solicitud demasiado grande'}
const fmt=n=>Number(n).toLocaleString('es-CL',{maximumFractionDigits:2})
const date=t=>new Date(t).toLocaleString('es-CL',{timeZone:'America/Santiago',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
export function warnings(d,now=Date.now()){
 const list=d.checks.filter(c=>c.status!=='ok').map(c=>c.name+' · '+labels[c.status])
 for(const signal of d.signals||[])list.push(apps[signal.app]+' · '+reason[signal.reason]+' · '+date(signal.at))
 for(const u of d.usage?.usage||[])if(u.used>=.8*u.limit)list.push(u.name+' · '+fmt(100*u.used/u.limit)+' % del cupo')
 if(d.volume?.trama){
  const t=d.volume.trama
  if(Math.max(t.directory,t.book)>=t.max*.8)list.push('Trama · Espacio del directorio o de la libreta sobre el 80 %')
 }
 if(!d.signals)list.push('Señales de tráfico sin conexión')
 if(d.usage&&now-d.usage.at>86400000)list.push('El resumen de uso tiene más de un día')
 return list
}
export function mount(host,secret){
 host.innerHTML='<section class="watch"><div class="watchHead"><div><small>ALPHA DOCERE</small><h2>Salud del ecosistema</h2></div><button type="button">Comprobar</button></div><div class="watchTime" role="status">Revisando servicios…</div><div class="watchAlert" role="alert"></div><div class="watchGrid"></div><details><summary>Tráfico y consumo</summary><div class="watchUsage"></div></details></section>'
 const find=s=>host.querySelector(s),btn=find('button'),alerts=find('.watchAlert'),stamp=find('.watchTime')
 function item(parent,tag,value,cls){
  const child=document.createElement(tag)
  if(cls)child.className=cls
  if(value!==null)child.textContent=value
  parent.append(child);return child
 }
 function render(d){
  stamp.textContent='Última consulta · '+date(d.at)+' · Cada 2 min con el panel visible'
  const warns=warnings(d)
  alerts.replaceChildren()
  for(const message of warns)item(alerts,'div',message)
  const grid=find('.watchGrid')
  grid.replaceChildren()
  d.checks.forEach((c,i)=>{
   const tile=item(grid,'div',null,'watchTile '+c.status)
   item(tile,'strong',c.name)
   item(tile,'span','● '+labels[c.status])
   const detail=c.state?({active:'Huella activa',revoked:'Revocada',missing:'Ausente',pending:'Pendiente'}[c.state]||'Sin confirmar'):
    c.records!=null?fmt(c.records)+' '+(c.records===1?['registro público','hito en Firestore','evento público']:['registros públicos','hitos en Firestore','eventos públicos'])[i]:'Sin lectura'
   item(tile,'small',detail+' · '+fmt(c.ms)+' ms')
  })
  const body=find('.watchUsage');body.replaceChildren()
  item(body,'p','Señales recientes · '+(d.signals===null?'Sin lectura':d.signals.length?d.signals.length+' proyectos con avisos en la última hora':'Sin avisos recibidos durante la última hora'))
  if(d.usage){
   item(body,'h3','Actividad registrada · '+date(d.usage.at))
   item(body,'p','Muestra de hasta 100 registros por proyecto en la hora previa al corte. Los conteos son parciales.')
   for(const [k,name] of Object.entries(apps)){
    const t=d.usage.traffic[k]
    const row=item(body,'div',null,'watchRow')
    item(row,'b',name)
    item(row,'div',t?[t.accepted+' admitidas',t.limited+' limitadas',t.busy+' por saturación',t.errors+' errores',t.oversize+' por tamaño','Pico '+t.peak].join(' · '):'Sin muestra')
   }
   item(body,'h3','Vercel · Equipo completo · últimos 30 días al corte')
   for(const u of d.usage.usage){
    const row=item(body,'div',null,'watchRow')
    item(row,'b',u.name+' · '+fmt(u.used/u.limit*100)+' %')
    const bar=item(row,'progress',null)
    bar.max=u.limit;bar.value=u.used;bar.setAttribute('aria-label',u.name)
    item(row,'small',fmt(u.used)+' de '+fmt(u.limit)+' '+u.unit)
   }
  }else item(body,'p','Sin lectura de cupos. Ejecuta el recolector de uso del equipo.')
  item(body,'h3','Firebase · Uso de Firestore')
  const storage=d.volume?.trama,counts=d.volume?.micelio
  if(storage){
   for(const [label,n] of [['Directorio',storage.directory],['Libreta',storage.book]]){
    const row=item(body,'div',null,'watchRow')
    item(row,'b','Trama · '+label)
    item(row,'span',fmt(n/1000)+' de '+fmt(storage.max/1000)+' kB · '+fmt(n/storage.max*100)+' % del límite de la aplicación')
   }
  }else item(body,'p','Trama · Volumen sin lectura')
  if(counts)item(body,'p','Micelio y Legacy · Documentos de eventos, participaciones y folios · '+counts.map(fmt).join(' / '))
  else item(body,'p','Micelio y Legacy · Volumen sin lectura')
  item(body,'p','Las cifras facturables de lectura, escritura y almacenamiento se consultan en las consolas. Legacy usa la base de Micelio.')
  for(const [id,label] of [['trama','Trama'],['micelio','Micelio y Legacy']]){
   const a=item(body,'a',label+' ↗')
   a.href='https://console.firebase.google.com/project/'+id+'-alphadocere/firestore/usage'
   a.target='_blank';a.rel='noreferrer'
  }
 }
 async function update(){
  if(btn.disabled)return
  btn.disabled=true
  try{
   const res=await fetch('/api/panel',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+secret},body:JSON.stringify({action:'health'}),signal:AbortSignal.timeout(23000)})
   if(!res.ok)throw Error()
   render(await res.json())
  }catch{
   stamp.textContent='No se pudo actualizar · '+date(Date.now())
   alerts.textContent='Sin conexión con el monitor. Reintenta en unos minutos.'
   find('.watchGrid').replaceChildren();find('.watchUsage').replaceChildren()
  }finally{btn.disabled=false}
 }
 btn.onclick=update
 update()
 setInterval(()=>{if(!document.hidden&&host.isConnected)update()},120000)
}
