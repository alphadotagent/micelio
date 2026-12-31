import {mkdirSync,copyFileSync,readFileSync,writeFileSync} from 'node:fs'
mkdirSync('public',{recursive:true})
for(const f of ['check.mjs','cloud.json','key.json','index.html'])copyFileSync('verificador/'+f,'public/'+f)
for(const f of ['swagger-ui.css','swagger-ui-bundle.js','LICENSE'])copyFileSync('node_modules/swagger-ui-dist/'+f,'public/'+f)
const ui=readFileSync('admin/index.html','utf8')
 .replace('PILOTO LOCAL','PILOTO')
 .replace('Memoria de actividades</h1>','Panel de Micelio</h1><link rel="stylesheet" href="/dashboard.css"><link rel="stylesheet" href="/health.css"><div id="monitor"></div><div id="dashboard">Cargando panel…</div><div class="testnet" id="pilot"></div><h2 id="eventsHeading">Actividades y participantes</h2>')
 .replace('<div id=paper>', '<div id="sharing"></div><div id=paper>')
 .replace("await $('paper').querySelector('img').decode()",`await $('paper').querySelector('img').decode()
 $('sharing').replaceChildren()
 import('/sharing.js').then(m=>m.shareCard($('sharing'),{name:r.name||'Alpha Docere',title:r.event,date:r.date,qr,url:link,type:'Piloto · '+(r.kind==='activity'?'Actividad':'Participación')})).catch(()=>{$('sharing').textContent='No se pudo generar la tarjeta.'})`)
writeFileSync('public/admin.html',ui.replace('<main>',`<div id=login style="margin:12vh auto;max-width:440px;padding:24px"><small>ALPHA DOCERE / MICELIO</small><h2>Acceso del equipo</h2><p>Piloto con datos ficticios.</p><form id=auth><label>Clave de administración<input type=password required autocomplete=current-password></label><button>Entrar</button></form><p id=err role=alert></p><a href="/">Consulta pública</a></div><main hidden><div class=bar><button onclick="location.reload()">Cerrar sesión</button><button onclick="location.href='/swagger'">API · Swagger</button></div>`)
.replace("const r=await fetch('/api',",`const resource={list:'events',create:'events',register:'participants',confirm:'confirm',issue:'diplomas',activity:'activities'}[data.action]
 const r=await fetch('/api/'+resource,data.action==='list'?{headers:{Authorization:'Bearer '+secret}}:`)
.replace("headers:{'Content-Type':'application/json'}","headers:{'Content-Type':'application/json',Authorization:'Bearer '+secret}")
.replace('all=await api(data);show(data.action===\'create\'?null:current?.id)',`const saved=await api(data);all=data.action==='list'?saved:await api({action:'list'});show(data.action==='create'?saved.id:current?.id)`)
.replace("refresh({action:'list'}).catch(e=>$('warning').textContent=e.message)",`let secret=''
$('auth').onsubmit=async e=>{
 e.preventDefault();secret=$('auth').querySelector('input').value.trim()
 try{await refresh({action:'list'});$('login').hidden=true;document.querySelector('main').hidden=false;$('auth').reset()
 import('/health.js').then(m=>m.mount($('monitor'),secret)).catch(()=>{$('monitor').textContent='Monitor no disponible.'})
 import('/dashboard.js').then(m=>{const reload=async()=>{try{await refresh({action:'list'});await m.dashboard($('dashboard'),secret,all,reload)}catch{alert('No se pudo actualizar el panel.')}};return m.dashboard($('dashboard'),secret,all,reload)}).catch(()=>{$('dashboard').textContent='No pudimos actualizar las emisiones. Recarga para reintentar.'})
 import('/pilot.js').then(m=>m.pilotPanel($('pilot'),secret)).catch(()=>{$('pilot').textContent='Panel de Testnet no disponible.'})}
 catch(err){$('err').textContent=err.message;secret=''}
}`))
