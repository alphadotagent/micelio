import {guard} from '../src/traffic.js'
import {controller,storage} from '../src/pilot.js'
import {connect} from '../src/firestore.js'
import {probe,renew} from '../src/stellar.js'
let api
export default guard('testnet',handler)
async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 if(!['POST','GET'].includes(req.method))return res.status(405).end()
 const post=req.method==='POST'
 const secret=process.env.MICELIO_ADMIN?.trim()
 if(post&&(!secret||req.headers.authorization!=='Bearer '+secret))return res.status(401).json({error:'Acceso de administración requerido.'})
 if(post&&(!req.headers['content-type']?.startsWith('application/json')||!['check','renew'].includes(req.body?.action)))return res.status(400).json({error:'Solicitud inválida.'})
 if(post&&process.env.MICELIO_WRITES_PAUSED==='1')return res.status(503).json({error:'Mantenimiento en curso.'})
 const write=post&&req.body.action==='renew'
 if(write&&req.body.confirm!==true)return res.status(400).json({error:'Falta confirmar el reinicio de la red.'})
 try{
  api??=controller({store:storage(connect()),probe,renew})
  return res.json(write?await api.replace(req.body.contract):await api.inspect(post))
 }catch{
  return res.status(write?409:503).json({error:write?'Registro sin confirmar. Espera unos segundos y vuelve a comprobar el estado antes de reintentar.':'No se pudo consultar el piloto.'})
 }
}
