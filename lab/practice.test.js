import test from 'node:test'
import assert from 'node:assert/strict'
import verify from '../api/verify.js'
import {verify as check} from '../verificador/check.mjs'
import key from '../verificador/cloud.json' with {type:'json'}
async function call(ref,proof){
 const res={setHeader(){},status(code){this.code=code;return this},json(data){this.output=data}}
 await verify({method:'POST',headers:{'content-type':'application/json'},body:{action:'practice',ref,proof}},res)
 return res
}
for(const ref of ['yungay','bulnes','jaibot'])test('Registro aislado de '+ref,async()=>{
 const {output}=await call(ref)
 assert.equal(output.valid,false)
 assert.equal(output.status,'simulacion')
 assert.equal(output.signatureValid,true)
 assert.equal((await check(output.proof,output.key)).folio,output.record.folio)
 assert.equal(await check(output.proof,key),null)
 assert.equal((await call(ref,output.proof+'x')).code,422)
 assert.equal((await call('otro',output.proof)).code,400)
})
