// node lab/firestore-emulator.cjs · proceso nuevo, sin importar ni exportar datos.
const { spawn } = require('node:child_process')
const { accessSync } = require('node:fs')
const { createServer } = require('node:net')
const { resolve } = require('node:path')
const { once } = require('node:events')
const { setTimeout: wait } = require('node:timers/promises')

const root = resolve(__dirname,'..')
const host = '127.0.0.1'
const project = 'demo-micelio'
const java = process.env.TRAMA_FIRESTORE_JAVA || resolve(root,'../../work/jre25-firestore/jdk-25.0.5.1+2-jre/bin/java.exe')
const jar = process.env.TRAMA_FIRESTORE_JAR || resolve(root,'../../work/firebase-cache/cloud-firestore-emulator-v1.23.0.jar')

async function freePort(){
  const probe = createServer()
  probe.listen(0,host)
  await once(probe,'listening')
  const {port} = probe.address()
  await new Promise((ok,fail)=>probe.close(err=>err?fail(err):ok()))
  return port
}

async function main(){
  for(const file of [java,jar,resolve(root,'firestore.rules'),resolve(root,'src/firestore.js')])accessSync(file)
  const port = await freePort()
  const endpoint = host+':'+port
  const env = {FIRESTORE_EMULATOR_HOST:endpoint,TRAMA_FIREBASE_PROJECT_ID:project,
    GCLOUD_PROJECT:project,GOOGLE_CLOUD_PROJECT:project,GCE_METADATA_HOST:endpoint,VERCEL:'',
    TRAMA_FIRESTORE_TEST_ISOLATED:'1'}
  // El proceso de prueba no hereda variables de autenticación ni de producción.
  for(const k of ['PATH','SystemRoot','WINDIR','ComSpec','TEMP','TMP','TMPDIR','LANG','TZ']){
    if(process.env[k])env[k]=process.env[k]
  }
  const options = {cwd:root,env,windowsHide:true}
  const server = spawn(java,['-jar',jar,'--host',host,'--port',String(port),
    '--rules','firestore.rules','--project_id',project,'--single_project_mode','--single_project_mode_error'],
    {...options,stdio:['ignore','pipe','pipe']})
  let tests,log='',interrupted=false
  for(const stream of [server.stdout,server.stderr]){
    stream.on('data',chunk=>{log=(log+chunk).slice(-4000)})
  }
  const stopped = once(server,'close').then(([code,signal])=>signal||String(code),error=>error.message)
  const interrupt = () => {
    interrupted=true
    if(tests?.exitCode===null)tests.kill()
    if(server.exitCode===null&&!server.killed)server.kill()
  }
  process.once('SIGINT',interrupt)
  process.once('SIGTERM',interrupt)
  try {
    const timeout=Date.now()+45000
    while(true){
      if(interrupted||server.exitCode!==null||!server.pid)throw Error('El emulador no arrancó. '+await stopped)
      if(Date.now()>=timeout)throw Error('El emulador no respondió en 45 segundos.')
      try{
        const res=await fetch('http://'+endpoint+'/',{signal:AbortSignal.timeout(700),redirect:'error'})
        if(res.ok&&(await res.text()).trim().toLowerCase()==='ok')break
      }catch{}
      await wait(140)
    }
    tests=spawn(process.execPath,['--test',...(process.argv.includes('--legacy-pilot')?['lab/legacy-pilot.integration.js']:['lab/firestore.integration.js','lab/trama.integration.js'])],
      {...options,stdio:'inherit',timeout:120000})
    const result=await Promise.race([
      once(tests,'close').then(([code,signal])=>signal||code),
      stopped.then(code=>{throw Error('El emulador se detuvo antes de terminar. '+code)})
    ])
    if(result!==0||interrupted)throw Error('La prueba de integración falló. '+result)
  } catch(error) {
    if(log)console.error(log)
    throw error
  } finally {
    process.off('SIGINT',interrupt)
    process.off('SIGTERM',interrupt)
    interrupt()
    await stopped
  }
}

main().catch(error=>{console.error(error.message);process.exitCode=1})

