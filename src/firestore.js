import {GoogleAuth,ExternalAccountClient} from 'google-auth-library'
import {getVercelOidcToken} from '@vercel/oidc'
import {Firestore} from '@google-cloud/firestore'
import {isDeepStrictEqual} from 'node:util'
import {createHash} from 'node:crypto'
import {split,restore} from './snapshot.js'
import {status} from './workspace.js'

const digest=s=>createHash('sha256').update(s).digest('hex')
const groups=['events','people','portfolios','accounts','roles','medals','companies','support']
const paths=['events','accounts']
const clean=value=>JSON.parse(JSON.stringify(value))
const folio=proof=>JSON.parse(Buffer.from(proof.split('.')[0],'base64url')).folio
let client
export function connect(env=process.env){
 const projectId=env.MICELIO_FIREBASE_PROJECT?.trim()||'micelio-alphadocere'
 const local=process.env.FIRESTORE_EMULATOR_HOST
 if(!projectId||!/^[-a-z0-9]{6,30}$/.test(projectId))throw Error('Especifica MICELIO_FIREBASE_PROJECT')
 if(local&&(!/^127\.0\.0\.1:\d+$/.test(local)||!projectId.startsWith('demo-')||env.VERCEL))throw Error('Emulador solo en pruebas locales')
 if(!local&&projectId.startsWith('demo-'))throw Error('Falta el emulador local')
 if(local)return new Firestore({projectId})
 if(projectId!=='micelio-alphadocere')throw Error('Proyecto inesperado')
 const options={projectId,preferRest:true}
 if(process.env.VERCEL){
  if(process.env.VERCEL_ENV!=='production'||(process.env.MICELIO_DATASET||'piloto-v1')!=='piloto-v1')throw Error('Identidad de producción requerida')
  const pool='projects/117252595244/locations/global/workloadIdentityPools/micelio-vercel/providers/production'
  const authClient=ExternalAccountClient.fromJSON({
   type:'external_account',audience:'//iam.googleapis.com/'+pool,
   subject_token_type:'urn:ietf:params:oauth:token-type:jwt',
   token_url:'https://sts.googleapis.com/v1/token',
   service_account_impersonation_url:'https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/micelio-server@'+projectId+'.iam.gserviceaccount.com:generateAccessToken',
   subject_token_supplier:{getSubjectToken:()=>getVercelOidcToken()}
  })
  if(!authClient)throw Error('Identity unavailable')
  options.auth=new GoogleAuth({projectId,authClient})
 }else if(env.MICELIO_FIREBASE_PROJECT!==projectId)throw Error('Especifica el proyecto para administración local')
 return new Firestore(options)
}
export function namespace(db,id){
 if(!/^[a-z][a-z0-9_-]{2,49}$/.test(id||''))throw Error('Especifica MICELIO_DATASET')
 return db.collection('micelio').doc(id)
}
function memory(rows){
 return {list:()=>rows,get:id=>rows.find(r=>r.id===id),save:r=>{
  const index=rows.findIndex(x=>x.id===r.id)
  if(index<0)rows.unshift(r)
  else rows[index]=r
 }}
}
// Keep the domain's arrays private to the transaction. Only changed documents are written.
function documents(snapshot){
 const docs=new Map()
 for(const [path,value] of split(snapshot)){
  if(path==='migration/manifest')continue
  const [root,id,field,child]=path.split('/')
  const key=field?field+'/'+id+'~'+child:root+'/'+id
  // Parent rows are newest first in both providers. Persist insertion order to avoid renumbering.
  const row=field?{...value,parent:id}:{...value,order:snapshot[root].length-1-value.order}
  if(field==='people')row.identity=row.data.internal?.personKey||row.data.id
  docs.set(key,row)
 }
 for(const e of snapshot.events){
  function index(f,p){
   const small={...e,people:p?[p]:[]}
   const path='folios/'+digest(f)
   if(docs.has(path))throw Error('Folio repetido')
   docs.set(path,{state:status({list:()=>[small]},f)})
  }
  if(e.action?.proof)index(folio(e.action.proof))
  for(const p of e.people){
   if(p.proof)index(folio(p.proof),p)
   for(const w of p.withdrawn||[])index(w.folio,p)
  }
 }
 return docs
}
function counts(s){return {events:s.events.length,accounts:s.accounts.length}}
async function readData(root,reader,manifest,accounts=true){
 const map=new Map([['migration/manifest',{counts:{...manifest.counts,accounts:accounts?manifest.counts.accounts:0}}]])
 for(const kind of accounts?groups:groups.slice(0,3)){
  const batch=await reader.get(root.collection(kind))
  for(const doc of batch.docs){
   const {data,order,sizes,parent}=doc.data()
   const path=paths.includes(kind)?kind+'/'+doc.id:(kind==='people'||kind==='portfolios'?'events/':'accounts/')+parent+'/'+kind+'/'+data.id
   if(map.has(path)||parent&&doc.id!==parent+'~'+data.id)throw Error('Documento inconsistente')
   map.set(path,sizes?{data,order:manifest.counts[kind]-1-order,sizes}:{data,order})
  }
 }
 return restore(map)
}
export async function checkSnapshot(root,expected,phase='ready'){
 const marker=(await root.get()).data()
 if(marker?.phase!==phase||marker.schema!==1)throw Error('Dataset no disponible')
 const actual=await readData(root,{get:q=>q.get()},marker)
 if(!isDeepStrictEqual(actual,clean(expected)))throw Error('La copia no coincide')
 const index=await root.collection('folios').get()
 const target=new Map([...documents(actual)].filter(([k])=>k.startsWith('folios/')))
 if(index.size!==target.size||index.docs.some(d=>target.get('folios/'+d.id)?.state!==d.data().state))throw Error('Verificación de folios fallida')
 return counts(actual)
}
export async function initialize(root,snapshot){
 const data=clean(snapshot),docs=documents(data)
 const marker={schema:1,phase:'loading',counts:counts(data)}
 // create() prevents a second import from overwriting an existing namespace.
 await root.create(marker)
 for(const k of [...groups,'folios']){
  if(!(await root.collection(k).limit(1).get()).empty)throw Error('Ya hay registros en el destino')
 }
 let batch=root.firestore.batch(),n=0,bytes=0
 for(const [path,value] of docs){
  const size=Buffer.byteLength(JSON.stringify(value))
  if(size>900000)throw Error('Separar el historial antes de importar')
  if(n>=350||bytes+size>6000000){
   await batch.commit();batch=root.firestore.batch();n=0;bytes=0
  }
  batch.create(root.collection(path.split('/')[0]).doc(path.split('/')[1]),value)
  n++;bytes+=size
 }
 if(n)await batch.commit()
 await checkSnapshot(root,data,'loading')
 await root.update({phase:'ready'})
 return {...marker.counts,documents:docs.size}
}
async function publicRows(root,tx,opts){
 if(opts.institution){
  const events=await tx.get(root.collection('events').where('data.listed','==',true))
  return events.docs.map(s=>({...s.data().data,people:[]}))
 }
 if(!/^[-_a-zA-Z0-9]{43}$/.test(opts.view||''))return []
 const match=await tx.get(root.collection('portfolios').where('data.publicId','==',opts.view).limit(1))
 if(match.empty)return []
 const profile=match.docs[0].data()
 const rows=await tx.get(root.collection('people').where('identity','==',profile.data.id))
 const ids=new Set([profile.parent,...rows.docs.map(p=>p.data().parent)])
 const events=await tx.getAll(...Array.from(ids,id=>root.collection('events').doc(id)))
 return events.map(e=>({...e.data().data,people:rows.docs.filter(r=>r.data().parent===e.id).map(r=>r.data().data),
  portfolios:e.id===profile.parent?[profile.data]:[]}))
}
export async function transact(root,opts,operation){
 return root.firestore.runTransaction(async tx=>{
  const manifest=(await tx.get(root)).data()
  if(manifest?.schema!==1||manifest.phase!=='ready')throw Error('Dataset no disponible')
  if(opts.folio!==undefined){
   const item=await tx.get(root.collection('folios').doc(digest(opts.folio)))
   return item.data()?.state||'desconocida'
  }
  if(opts.institution||opts.view!==undefined){
   return operation(memory(await publicRows(root,tx,opts)))
  }
  // Avoid loading the pilot for missing or expired invitation links.
  const matches=async(kind,field,value)=>(await tx.get(root.collection(kind).where('data.'+field,'==',value).limit(1))).docs[0]?.data().data
  const tokenHash=v=>typeof v==='string'&&/^[-_a-zA-Z0-9]{43}$/.test(v)?digest(v):null
  if(opts.owner){
   const hash=tokenHash(opts.owner.token)
   const profile=hash&&await matches('portfolios','owner',hash)
   if(!(profile&&profile.until>Date.now())&&!(hash&&opts.owner.action==='remove'&&await matches('portfolios','revoke',hash)))return operation(memory([]))
  }
  if(opts.guestToken){
   const hash=tokenHash(opts.guestToken)
   const p=hash&&await matches('people','invite.hash',hash)
   if(!p||!(p.invite.until>Date.now()))return operation(memory([]))
  }
  const data=await readData(root,tx,manifest,!!opts.accounts)
  const before=opts.readOnly?null:documents(clean(data))
  const result=await operation(memory(data.events),memory(data.accounts))
  if(!before)return result
  const after=documents(clean(data))
  for(const [k,row] of after){
   if(!isDeepStrictEqual(before.get(k),row))tx.set(root.collection(k.split('/')[0]).doc(k.split('/')[1]),row)
  }
  for(const k of before.keys())if(!after.has(k))tx.delete(root.collection(k.split('/')[0]).doc(k.split('/')[1]))
  const next=counts(data)
  if(!opts.accounts)next.accounts=manifest.counts.accounts
  if(!isDeepStrictEqual(manifest.counts,next))tx.update(root,{counts:next})
  return result
 },opts.readOnly?{readOnly:true}:{maxAttempts:4})
}
export function runFirestore(opts,operation){
 client??=connect()
 return transact(namespace(client,process.env.MICELIO_DATASET||'piloto-v1'),opts,operation)
}
