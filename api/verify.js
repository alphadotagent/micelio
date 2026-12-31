import {guard} from '../src/traffic.js'
import {route} from '../src/cloud.js'
import {practice} from '../src/practice.js'
const official=route('verify')
export default guard('verify',(req,res)=>req.method==='POST'&&req.body?.action==='practice'
 ? practice(req,res) : official(req,res))
