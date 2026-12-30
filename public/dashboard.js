const escapeText=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const labels={confirmed:'Confirmado por enlace',none:'Sin respuesta',waiting:'Esperando respuesta',expired:'Enlace vencido',correction:'Corrección solicitada',declined:'Rechazada',canceled:'Enlace cancelado',offline:'Sin conexión',active:'Activa',partial:'Revisar archivo',revoked:'Revocada',pending:'Pendiente',unissued:'Sin emisión',missing:'Ausente',unchecked:'Consultando…'}
const link=(url,t)=>'<a target="_blank" rel="noreferrer" href="'+escapeText(url)+'">'+escapeText(t)+' ↗</a>'
export async function dashboard(host,secret,events,reload){
 const req=async body=>{
  const res=await fetch('/api/panel',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+secret},body:JSON.stringify(body)})
  const data=await res.json()
  if(!res.ok)throw Error(data.error)
  return data
 }
 const esc=escapeText
 const data=await req({action:'list'})
 let items=[]
 for(const h of data.hits){
  const s=h.source,url='/hito?'+new URLSearchParams({ref:h.ref,reel:h.reel})
  const state=h.published===false?'Hito modificado u oculto':h.published===null?'Trama sin conexión':labels[h.review]
  items.push({origin:'Trama',title:s.name,detail:s.title,date:s.date,state,url,h,issued:h.count>0})
 }
 for(const e of events){
  const origin=e.integration==='legacy'?'Alpha Legacy':e.integration==='trama'?'Trama':'Micelio'
  const add=(p,kind)=>{
   const base={origin,title:p.name||e.title,detail:kind+' · '+e.title,date:e.date}
   const review=p.invite?.decision==='Solicito corrección'
   items.push({...base,state:e.simulation?'Simulación':review?'En revisión':p.proof?'Emitida':p.attended?'Confirmada':'Pendiente',issued:!!p.proof,url:p.proof&&!review&&!e.simulation?'/#'+p.proof:null})
   for(const w of p.withdrawn||[])items.push({...base,detail:'Folio '+w.folio,state:'Revocada',issued:true})
  }
  if(e.action?.proof)add(e.action,'Actividad')
  for(const p of e.people||[])add(p,p.role||'Participación')
 }
 items.sort((a,b)=>b.date.localeCompare(a.date))
 const n=items.filter(i=>i.issued).length
 host.innerHTML=`<div class="metrics">${[['Emisiones',n],['Eventos',events.length],['Hitos de Trama',data.hits.length],['Por revisar',items.filter(i=>['Pendiente','En revisión','Corrección solicitada','Esperando respuesta'].includes(i.state)).length]].map(([k,v])=>'<div><b>'+v+'</b>'+k+'</div>').join('')}</div>
 <div class="pipes"><span>Firebase · Conectado</span><span>Trama · ${data.trama?'Directorio disponible':'Sin respuesta'}</span><span>API Trama · ${data.bridge?'Configurada':'Sin configurar'}</span><span>Legacy · ${data.legacy?'Clave configurada':'Sin configurar'}</span></div>
 <h2>Emisiones y solicitudes</h2>
 <div class="filters"><input type="search" aria-label="Buscar emisiones" placeholder="Nombre, actividad o fecha"><select aria-label="Origen"><option value="">Todos los orígenes</option><option>Trama</option><option>Micelio</option><option>Alpha Legacy</option></select><select aria-label="Estado"><option value="">Todos los estados</option>${[...new Set(items.map(i=>i.state))].map(s=>'<option>'+esc(s)+'</option>').join('')}</select><button type="button" id="reloadPanel">Actualizar</button></div>
 <div id="deskRows"></div><p class="hint">Los estados de la red y las respuestas de los negocios se consultan por separado. Los enlaces de revisión duran 48 horas. Compártelos solo por el canal oficial del negocio.</p>
 <h2>Laboratorio de redes</h2><div id="fujiCheck">Consultando Avalanche Fuji…</div>`
 const list=host.querySelector('#deskRows'),search=host.querySelector('input'),[origin,state]=host.querySelectorAll('select')
 let revision=0
 function render(){
  const cycle=++revision
  const found=items.filter(i=>(!origin.value||origin.value===i.origin)&&(!state.value||state.value===i.state)&&[i.title,i.detail,i.date].join(' ').toLowerCase().includes(search.value.toLowerCase().trim()))
  list.innerHTML=found.length?'':'<p>No hay registros con estos filtros.</p>'
  let queue=[]
  for(const i of found){
   const h=i.h,box=document.createElement('div');box.className='issued'
   const actions=h&&h.published&&i.issued&&!['confirmed','declined','correction'].includes(h.review)
   box.innerHTML=`<div><div class="over">${esc(i.origin)}　·　${esc(i.date)}</div><b>${esc(i.title)}</b><div>${esc(i.detail)}</div>
   ${h?.note?'<p>Corrección privada · '+esc(h.note)+'</p>':''}${h?.review==='waiting'?'<div>Hasta '+new Date(h.until).toLocaleString('es-CL')+'</div>':''}</div>
   <div><span class="state">${esc(i.state)}</span>${h?'<div class="chain">Stellar · '+esc(labels[h.network])+'</div>':''}</div>
   <div class="tools">${i.url&&(!h||h.published&&i.issued&&!['correction','declined'].includes(h.review))?link(i.url,h?'Ver y compartir':'Abrir constancia'):''}
   ${actions?'<button data-op="invite">'+(h.review==='waiting'?'Reemplazar enlace':'Crear enlace privado')+'</button>':''}
   ${h?.review==='waiting'?'<button data-op="cancel">Cancelar enlace</button>':''}</div><div class="response" role="status"></div>`
   list.append(box)
   if(!h)continue
   if(h.network==='unchecked')queue.push(async()=>{
    try{h.network=(await req({action:'network',id:h.id})).state}catch{h.network='offline'}
    box.querySelector('.chain').textContent='Stellar · '+(labels[h.network]||'Sin comprobar')
   })
   const output=box.querySelector('.response')
   box.querySelectorAll('[data-op]').forEach(btn=>btn.onclick=async()=>{
    if(h.review==='waiting'&&!confirm('El enlace anterior dejará de funcionar. ¿Continuar?'))return
    for(const b of box.querySelectorAll('button'))b.disabled=true
    try{
     const result=await req({action:btn.dataset.op,id:h.id,version:h.version})
     if(result.url){
      output.innerHTML='<b>Enlace privado de un solo uso</b><input readonly aria-label="Enlace privado"><button>Copiar enlace</button><div>Guárdalo antes de salir. Para obtener otro debes reemplazarlo.</div>'
      const input=output.querySelector('input');input.value=result.url
      output.querySelector('button').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(input.value);b.textContent='Copiado'}catch{input.select()}}
      box.querySelector('.state').textContent='Esperando respuesta'
      box.querySelector('.tools').replaceChildren()
     }else reload()
    }catch(e){output.textContent=e.message+' Actualiza el panel.'}
   })
  }
  const worker=async()=>{while(queue.length&&revision===cycle)await queue.shift()()}
  worker();worker()
 }
 render()
 search.oninput=render;origin.onchange=state.onchange=render
 host.querySelector('#reloadPanel').onclick=()=>reload()
 const fuji=host.querySelector('#fujiCheck')
 try{
  const v=await req({action:'fuji'})
  fuji.innerHTML='<b>Avalanche Fuji　·　'+esc(labels[v.state]||'Sin comprobar')+'</b><p>Una credencial ficticia independiente · Bloque '+v.block+'</p>'+link('https://testnet.snowtrace.io/tx/'+v.tx,'Ver emisión')+'　'+link('https://testnet.snowtrace.io/address/'+v.contract,'Contrato')
 }catch{fuji.textContent='Avalanche Fuji · Sin respuesta. Actualiza para comprobar.'}
}
