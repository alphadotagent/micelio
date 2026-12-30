// Exclusive new project only. Do not reuse these rules on a shared Firebase project.
import {spawnSync} from 'node:child_process'
import {existsSync} from 'node:fs'
const id=process.argv[2]
if(!/^micelio-[a-z0-9-]{3,21}[a-z0-9]$/.test(id||'')||!existsSync('firestore.rules')||!existsSync('firebase.json'))throw Error('Ejecuta desde Micelio e indica un ID nuevo con prefijo micelio-')
function firebase(...args){
 const bin=process.env.FIREBASE_CLI_JS
 if(!bin&&process.platform==='win32')throw Error('Define FIREBASE_CLI_JS con la ruta al archivo firebase.js de la CLI oficial')
 const run=spawnSync(bin?process.execPath:'firebase',[...(bin?[bin]:[]),...args,'--non-interactive'],{stdio:'inherit',windowsHide:true})
 if(run.status!==0)throw Error('Proceso detenido en '+args[0]+'. Verifica la consola antes de reintentar.')
}
firebase('projects:create',id,'--display-name','Micelio Alpha Docere')
firebase('firestore:databases:create','(default)','--project',id,'--location','southamerica-west1','--edition','standard','--delete-protection','ENABLED')
firebase('deploy','--only','firestore:rules','--project',id)
console.log('Proyecto configurado. Aún no se han transferido datos.')
