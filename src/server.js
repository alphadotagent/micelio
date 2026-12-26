import {createServer} from 'node:http'
import {readFileSync,mkdirSync} from 'node:fs'
import QR from 'qrcode'
import {registry} from './core.js'
import {sqlite} from './store.js'
import {localSigner} from './sign.js'
mkdirSync('private',{recursive:true})
const app=registry(sqlite('private/events.sqlite'),localSigner())
const origin='http://127.0.0.1:4187'
createServer(async(req,res)=>{
 const reply=(status,data,type='application/json')=>{
  res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'})
  res.end(typeof data==='string'?data:JSON.stringify(data))
 }
 try{
 if(req.headers.host!=='127.0.0.1:4187')return reply(403,{})
 if(req.method==='GET'&&req.url==='/')return reply(200,readFileSync('admin/index.html','utf8'),'text/html')
 if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json'||req.url!=='/api')return reply(403,{})
 let text='';req.setEncoding('utf8')
 for await(const part of req){text+=part;if(text.length>8192)throw Error('Solicitud demasiado grande')}
 const b=JSON.parse(text)
 if(b.action==='create')app.create(b)
 else if(b.action==='register')app.register(b.event,b)
 else if(b.action==='confirm')app.confirm(b.event,b.person)
 else if(['issue','activity'].includes(b.action)){
 const proof=b.action==="activity"?app.action(b.event,b.work):app.issue(b.event,b.person)
 const link='https://micelio-alpha-docere.vercel.app/#'+proof
 const qr=await QR.toDataURL(link,{width:720,errorCorrectionLevel:'M'})
 return reply(200,{record:JSON.parse(Buffer.from(proof.split('.')[0],'base64url')),link,qr})
 }else if(b.action!=='list')throw Error('Acción inválida')
 reply(200,app.list())
 }catch(e){reply(400,{error:e.message})}
}).listen(4187,'127.0.0.1',()=>console.log(origin))
