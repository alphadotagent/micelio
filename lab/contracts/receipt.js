import {createHash,generateKeyPairSync} from 'node:crypto'
import {signer} from '../../src/sign.js'
import {registry} from '../../src/core.js'
export function receipt(){
 const rows=new Map(),store={save:r=>rows.set(r.id,r),get:id=>rows.get(id),list:()=>[...rows.values()]}
 const app=registry(store,signer(generateKeyPairSync('ed25519').privateKey))
 const event=app.create({date:'2025-01-01',title:'Encuentro QA local'})
 const p=app.register(event.id,{name:'Entidad ficticia QA',role:'Tallerista'})
 app.confirm(event.id,p.id)
 return createHash('sha256').update(app.issue(event.id,p.id)).digest()
}
