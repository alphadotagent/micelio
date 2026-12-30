// Explicit administrative operations only. No automatic cloud migration.
import {connect,namespace,initialize,checkSnapshot} from '../src/firestore.js'
const cmd=process.argv[2]
const project=process.env.MICELIO_FIREBASE_PROJECT
const dataset=process.env.MICELIO_DATASET
if(!['empty','demo'].includes(cmd)||!project||!dataset)throw Error('Indica operación, MICELIO_FIREBASE_PROJECT y MICELIO_DATASET')
const local=!!process.env.FIRESTORE_EMULATOR_HOST
if(!local&&process.argv[3]!==project+'/'+dataset)throw Error('El destino explícito no coincide con la configuración.')
if(cmd==='demo'&&!local)throw Error('Datos ficticios disponibles solo en emulador')
const db=connect()
try{
 const root=namespace(db,dataset),snapshot={events:[],accounts:[]}
 if(cmd==='demo'){
  snapshot.events.push({id:'encuentro-local',title:'Escuela de robótica · Simulación',date:'2026-01-01',integration:'legacy',origin:'legacy',simulation:true,space:'Colegio',place:'Sala de prueba',people:[{id:'p1',ref:'local-1',name:'Ana Demo',role:'Tallerista',attended:false,work:'Ejercicio de prueba',internal:{version:1,personKey:'p1'}}]})
 }
 await initialize(root,snapshot)
 const totals=await checkSnapshot(root,snapshot)
 console.log('Copia verificada',project,dataset,totals)
}finally{await db.terminate()}
