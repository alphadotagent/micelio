import archive from './legacy-samples.json' with {type:'json'}
import QR from 'qrcode'
import {verify} from '../verificador/check.mjs'

// Registro cerrado del laboratorio, sin acceso a la clave ni a las colecciones oficiales.
export async function practice(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const {ref,proof}=req.body
 const example=archive.demos.find(d=>d.ref===ref)
 if(!req.headers['content-type']?.startsWith('application/json')||!example)return res.status(400).json({error:'Caso de práctica desconocido'})
 if(proof!==undefined&&proof!==example.proof)return res.status(422).json({error:'El diploma no coincide con el registro de práctica.'})
 const record=await verify(example.proof,archive.key)
 if(!record?.name.endsWith('Persona ficticia')||!record.work.startsWith('Práctica · '))return res.status(409).json({error:'Firma o registro de práctica incorrectos.'})
 const link='https://micelio-alpha-docere.vercel.app/ensayo#'+ref
 return res.json({scope:'practice',status:'simulacion',valid:false,signatureValid:true,record,place:example.place,link,proof:example.proof,key:archive.key,qr:await QR.toDataURL(link,{width:460,margin:4})})
}
