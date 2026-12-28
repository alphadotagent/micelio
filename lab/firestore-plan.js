// Offline rehearsal only. No network, production credentials or filesystem access.
const children={
 events:['people','portfolios'],
 accounts:['roles','medals','companies','support']
}
function checkId(id){
 if(typeof id!=='string'||!/^[\w-]{1,128}$/.test(id))throw Error('Identificador inválido')
}
export function split(snapshot){
 const docs=new Map()
 function insert(path,doc){
  if(docs.has(path))throw Error('Identificador duplicado')
  docs.set(path,doc)
 }
 const counts={}
 for(const [group,fields] of Object.entries(children)){
  counts[group]=snapshot[group].length
  snapshot[group].forEach((record,order)=>{
   checkId(record.id)
   const base=group+'/'+record.id,data=structuredClone(record),sizes={}
   for(const field of fields){
    if(!(field in data))continue
    const list=data[field]
    if(!Array.isArray(list))throw Error('Colección inválida')
    delete data[field];sizes[field]=list.length
    list.forEach((value,index)=>{
     checkId(value.id)
     insert(base+'/'+field+'/'+value.id,{order:index,data:value})
    })
   }
   insert(base,{order,data,sizes})
  })
 }
 insert('migration/manifest',{counts})
 return docs
}
export function restore(docs){
 const counts=docs.get('migration/manifest')?.counts
 if(!counts)throw Error('Falta manifiesto')
 const buckets=new Map(),used=new Set()
 for(const [path,row] of docs){
  if(path==='migration/manifest')continue
  const index=path.lastIndexOf('/'),bucket=path.slice(0,index)
  if(path.slice(index+1)!==row.data.id)throw Error('Identificador inconsistente')
  if(!buckets.has(bucket))buckets.set(bucket,[])
  buckets.get(bucket).push(row)
 }
 function take(bucket,n){
  const list=buckets.get(bucket)||[]
  used.add(bucket)
  if(list.length!==n)throw Error('Cantidad inconsistente')
  return list.sort((a,b)=>a.order-b.order).map((r,i)=>{
   if(r.order!==i)throw Error('Orden inconsistente')
   const data=structuredClone(r.data)
   for(const [field,size] of Object.entries(r.sizes||{})){
    if(!children[bucket]?.includes(field))throw Error('Campo inesperado')
    data[field]=take(bucket+'/'+data.id+'/'+field,size)
   }
   return data
  })
 }
 const snapshot={events:take('events',counts.events),accounts:take('accounts',counts.accounts)}
 for(const name of buckets.keys())if(!used.has(name))throw Error('Colección sin referencia')
 return snapshot
}
