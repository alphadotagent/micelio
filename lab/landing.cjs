const {chromium}=require(require.resolve('playwright',{paths:[__dirname,require('path').dirname(process.execPath)]}))
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
const {generateKeyPairSync}=require('node:crypto')
test('Portada · móvil, escritorio, firma, folio y guía',async t=>{
 const {signer}=await import('../src/sign.js')
 const {publicKey,privateKey}=generateKeyPairSync('ed25519')
 const example=signer(privateKey).issue({version:1,folio:'folio-qa',name:'Persona ficticia',event:'Taller QA'})
 const b=await chromium.launch({channel:'chrome',headless:true})
 t.after(()=>b.close())
 for(const width of [360,1366]){
  const page=await b.newPage({viewport:{width,height:850}})
  const errors=[],requests=[]
  page.setDefaultTimeout(5000)
  let status='vigente'
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',r=>{
   const url=new URL(r.request().url())
   if(url.origin!=='https://micelio.test')return r.abort()
   if(url.pathname==='/api/verify'){
    requests.push(r.request().postDataJSON());return r.fulfill({json:{status}})
   }
   if(url.pathname==='/cloud.json')return r.fulfill({json:publicKey.export({format:'jwk'})})
   const file={'/':'index.html','/key.json':'key.json','/check.mjs':'check.mjs'}[url.pathname]
   return file?r.fulfill({path:path.join(__dirname,'../verificador',file)}):r.abort()
  })
  await page.goto('https://micelio.test/')
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  if(process.env.QA_SCREEN)await page.screenshot({path:path.join(process.env.QA_SCREEN,'landing-'+width+'.jpg'),quality:80})
  await page.fill('#proof','codigo-incompleto');await page.click('form button')
  await page.waitForSelector('#result:text("No verificado")')
  assert.equal(requests.length,0)
  await page.goto('https://micelio.test/#'+example)
  await page.waitForSelector('#result:text("Constancia vigente")')
  assert.equal(page.url(),'https://micelio.test/')
  assert.deepEqual(requests,[{folio:'folio-qa'}])
  for(const [s,text] of [['revocada','revocada'],['en_revision','en revisión'],['desconocida','sin comprobar'],['simulacion','simulación']]){
   status=s
   await page.fill('#proof',example);await page.click('form button')
   await page.waitForSelector('#result:text("'+text+'")')
  }
  await page.goto('https://micelio.test/?guia&prueba')
  await page.waitForSelector('#practice[open]')
  assert.deepEqual(errors,[])
  await page.close()
 }
})
