export function pilotPanel(host,secret=''){
 if(!host||host.childElementCount)return
 const admin=!!secret
 host.innerHTML=`<style>
 .testnet{color:#123930;background:#e8efdf;padding:clamp(16px,3vw,30px);border:1px solid #cbd8bf;border-radius:22px;margin:20px 0;overflow-wrap:anywhere;font:15px/1.5 system-ui}
 .testnet .tnRow{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
 .testnet .tnLogo{display:inline-flex;align-items:center;gap:9px;font-weight:700;color:white;background:#163b33;border-radius:26px;padding:7px 14px}
 .testnet .tnStatus{font-weight:650}.testnet p{margin:12px 0}.testnet a{color:#165c42;text-decoration:underline;font-weight:600}
 .testnet button{border:1px solid #166348;border-radius:28px;font:600 14px system-ui;width:auto;margin:0;padding:11px 16px;color:white;background:#155f4a;cursor:pointer}
 .testnet [hidden]{display:none!important}.testnet button:disabled{opacity:.6}.testnet summary{cursor:pointer;font-weight:650}
 .testnet details{padding:10px 0 0;margin-top:12px;border:0;border-top:1px solid #c0d1be}.testnet code{white-space:normal;font-size:13px}.testnet ol{padding-left:20px}.testnet li{margin:10px 0}
 @media print{.testnet{display:none}}
 </style><div class="tnRow"><span class="tnLogo"><svg width="23" height="23" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="9" stroke="#d3f99d" stroke-width="2" fill="none"/><path stroke="#d3f99d" stroke-width="2" d="M1 18 26 6M2 22 27 10"/></svg>Stellar Testnet</span><span class="tnStatus" role="status">Piloto de Alpha Docere</span></div>
 <p>Prueba técnica con una huella ficticia. Este registro es independiente de los diplomas y de los negocios de Trama.</p>
 <div class="tnRow"><button type="button" class="check">Comprobar huella</button><a class="explorer" hidden target="_blank" rel="noopener noreferrer">Ver transacción ↗</a>
 <button type="button" class="restore" hidden>Volver a registrar en Testnet</button></div>
 <p class="tnInfo" hidden></p><details hidden><summary>Huella e historial de registros</summary><code></code><ol></ol></details>`
 const el=s=>host.querySelector(s),check=el('.check'),restore=el('.restore'),info=el('.tnInfo'),status=el('.tnStatus'),explorer=el('.explorer')
 let contract
 function link(a,item){
  const hash=item.transactions.find(t=>t.name==='issue')?.hash
  if(!/^[a-f0-9]{64}$/.test(hash))return
  a.href='https://stellar.expert/explorer/testnet/tx/'+hash
  a.hidden=false
 }
 async function load(write=false){
  check.disabled=true;restore.hidden=true;info.hidden=true
  status.textContent=write?'Registrando en la red de prueba…':'Consultando Stellar…'
  try{
   const r=await fetch('/api/testnet',admin?{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+secret},body:JSON.stringify(write?{action:'renew',confirm:true,contract}:{action:'check'})}:{cache:'no-store'})
   const data=await r.json()
   if(!r.ok)throw Error(data.error)
   const item=data.history.at(-1)
   contract=item.contract
   const labels={active:'Huella activa',revoked:'Huella revocada',missing:'Registro anterior ausente',partial:'Revisión necesaria',offline:'Sin conexión con Stellar',pending:'Registro en revisión'}
   status.textContent=labels[data.state]||'Sin comprobar'
   const tips={active:'Comprobada en el bloque '+data.ledger+'.',revoked:'La revocación impide volver a registrar esta huella.',missing:admin?'La cuenta, el contrato y la huella están ausentes. Verifica que Testnet se haya reiniciado. Espera al menos un bloque antes de confirmar.':'No encontramos el registro en la red de prueba. El historial se conserva en Micelio.',partial:'La red conserva parte del registro. Hay que revisar su vigencia o archivo antes de actuar.',offline:'Reintenta más tarde. Una caída temporal no permite registrar otra huella.',pending:'Hay una operación en curso o sin confirmar. Consulta nuevamente antes de intervenir.'}
   info.textContent=tips[data.state]||'';info.hidden=false
   restore.hidden=!(admin&&data.state==='missing')
   link(explorer,item)
   el('code').textContent=data.digest
   el('ol').replaceChildren()
   for(const entry of data.history.slice().reverse()){
    const li=document.createElement('li'),a=document.createElement('a')
    a.target='_blank';a.rel='noopener noreferrer';a.textContent='Ver emisión ↗'
    link(a,entry)
    li.append(entry.contract+' · ',a)
    el('ol').append(li)
   }
   el('details').hidden=false
  }catch(e){status.textContent='Sin comprobar';info.hidden=false;info.textContent=e.message||'Vuelve a consultar.'}
  finally{check.disabled=false}
 }
 check.onclick=()=>load()
 restore.onclick=()=>{if(confirm('¿Confirmas que Stellar Testnet se reinició? Se volverá a registrar la misma huella ficticia en un contrato nuevo. El historial anterior se conservará.'))load(true)}
 if(admin)load()
}
