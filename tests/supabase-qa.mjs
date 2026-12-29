import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {webcrypto} from 'node:crypto'
const code=readFileSync(new URL('../supabase/functions/voyage/index.js',import.meta.url),'utf8')
const origin='https://voyage2027.vercel.app'
let handler
const state=new Map()
const owner='00000000-0000-4000-8000-000000000001'
const reviewer='00000000-0000-4000-8000-000000000002'
const ownerEmail='owner@example.invalid'
const reviewEmail='reviewer@example.invalid'
const digest=async s=>Buffer.from(await webcrypto.subtle.digest('SHA-256',new TextEncoder().encode(s))).toString('hex')
const reviewHash=await digest(reviewEmail)
let flags={intake_enabled:false,invitations_enabled:false}
let ownerActive=true
const response=(o,status=200)=>Response.json(o,{status})
let called=0
let reservation=null, uploaded=false, provisioned=false, qaAllowed=false
const fetch=async (input,init={})=>{
 called++
 const url=new URL(input),p=url.pathname,m=init.method||'GET'
 if(p==='/rest/v1/voyage_config')return response([flags])
 if(p==='/rest/v1/voyage_owner')return response([{user_id:owner}])
 if(p==='/rest/v1/voyage_state'){
  const key=url.searchParams.get('key')?.slice(3)
  if(m==='POST'){const row=JSON.parse(init.body);state.set(row.key,row);return response([row])}
  if(m==='DELETE'){state.delete(key);return new Response(null,{status:204})}
  if(m==='PATCH'){const row=state.get(key);if(!row||row.etag!==url.searchParams.get('etag')?.slice(3))return response([]);const next={...row,...JSON.parse(init.body)};state.set(key,next);return response([next])}
  return response(state.has(key)?[state.get(key)]:[])
 }
 if(p==='/auth/v1/token'){const b=JSON.parse(init.body);return b.password==='synthetic-password-only'?response({access_token:b.email}):response({},401)}
 if(p==='/auth/v1/user'){
  const email=init.headers.Authorization.slice(7)
  return response({id:email===ownerEmail?owner:reviewer,email,email_confirmed_at:'2026-01-01'})
 }
 if(p==='/auth/v1/admin/users'&&m==='POST'){provisioned=true;return response({id:reviewer,email:reviewEmail})}
 if(p.startsWith('/auth/v1/admin/users/')){
  const id=p.split('/').at(-1)
  return id===owner&&!ownerActive?response({},404):response({id,email:id===owner?ownerEmail:reviewEmail,email_confirmed_at:'2026-01-01'})
 }
 if(p==='/rest/v1/rpc/voyage_qa_allowed')return response(qaAllowed)
 if(p==='/rest/v1/rpc/voyage_reserve'){reservation=JSON.parse(init.body);return response(true)}
 if(p==='/rest/v1/rpc/voyage_finalize')return response(uploaded)
 if(p.startsWith('/storage/v1/object/upload/sign/'))return response({url:'/storage/v1/object/upload/sign/voyage-private/test?token=mock-token'})
 if(p==='/rest/v1/voyage_entries')return response([])
 throw Error('Unexpected mock request '+p)
}
const context={Deno:{env:{get:()=> 'https://synthetic.invalid'},serve:f=>handler=f},fetch,crypto:webcrypto,TextEncoder,TextDecoder,URL,Request,Response,Blob,Uint8Array,DataView,atob,btoa,console,Date}
vm.runInNewContext(code,context)
const req=(path,options={})=>handler(new Request('https://synthetic.invalid/functions/v1/voyage'+path,{...options,headers:{Origin:origin,...options.headers}}))
const post=(path,body,headers={})=>req(path,{method:'POST',headers:{'X-Voyage':'1','Content-Type':'application/json',...headers},body:JSON.stringify(body)})
assert.equal((await req('/desk-api/inbox')).status,401)
assert.equal((await req('/desk-api/inbox',{headers:{Origin:'https://untrusted.invalid'}})).status,403)
assert.equal((await post('/api/upload-ticket',{})).status,503)
assert.equal((await post('/desk-api/editor',{email:reviewEmail,password:'synthetic-password-only',key:'a'.repeat(64)})).status,401)
assert.equal((await post('/desk-api/editor',{email:reviewEmail,password:'synthetic-password-only'})).status,401)
const login=await post('/desk-api/editor',{email:ownerEmail,password:'synthetic-password-only'})
assert.equal(login.status,200)
const {token}=await login.json()
assert.equal((await req('/desk-api/inbox',{headers:{'X-Desk-Session':token}})).status,200)
assert.equal((await req('/desk-api/me',{headers:{'X-Desk-Session':token}})).status,200)
ownerActive=false
assert.equal((await req('/desk-api/inbox',{headers:{'X-Desk-Session':token}})).status,401)
ownerActive=true
state.set('settings/editors-v2',{key:'settings/editors-v2',value:{members:[reviewEmail],owners:[],codes:{[reviewHash]:{authId:reviewer,generation:'sample-generation'}}}})
const reviewLogin=await post('/desk-api/editor',{email:reviewEmail,password:'synthetic-password-only'})
assert.equal(reviewLogin.status,200)
const {token:rt}=await reviewLogin.json()
const hdr={'X-Desk-Session':rt}
assert.deepEqual(await (await req('/desk-api/me',{headers:hdr})).json(),{owner:false,reviewer:true})
assert.equal((await req('/desk-api/settings',{headers:hdr})).status,403)
assert.equal((await post('/desk-api/drive',{action:'enable'},hdr)).status,403)
state.delete('settings/editors-v2')
assert.equal((await req('/desk-api/inbox',{headers:hdr})).status,403)
assert.equal((await req('/api/glimpses')).status,200)
assert.equal((await req('/api/glimpses',{method:'OPTIONS'})).status,204)
console.log('PASS: synthetic security and routing assertions; no real accounts, data, or network.')

flags.invitations_enabled=true
const invite='b'.repeat(64)
state.set('settings/editors-v2',{key:'settings/editors-v2',etag:'roster-tag',value:{members:[reviewEmail],owners:[],codes:{[reviewHash]:{digest:await digest(invite),until:Date.now()+100000}}}})
const activate=await post('/desk-api/editor',{email:reviewEmail,password:'synthetic-password-only',key:invite})
assert.equal(activate.status,200);assert.equal(provisioned,true)
assert.equal((await post('/desk-api/editor',{email:reviewEmail,password:'synthetic-password-only',key:invite})).status,401)
flags.intake_enabled=true
const answers={guidelines:'2027-v1',email:'synthetic@example.invalid',confirmEmail:'Yes',role:'Student',department:'Around the World',fullName:'SYNTHETIC TEST',grade:'Grade 10',className:'TEST',s2q1:'World News',s2q2:'Test title',s2q3:'Synthetic file only',s2q5:'No',s2q6:'',s2q7:'Yes',s7q1:'Yes',s7q2:'Yes',s7q3:'Yes',s7q4:'Yes',s7q5:''}
const info={entryId:'12345678-1234-4234-8234-123456789abc',secret:'c'.repeat(64),name:'synthetic.txt',size:20,answers}
assert.equal((await post('/api/upload-ticket',{...info,size:50000001})).status,400)
assert.equal((await post('/api/upload-ticket',{...info,name:'synthetic.exe'})).status,400)
assert.equal((await post('/api/upload-ticket',{...info,answers:{...answers,confirmEmail:'No'}})).status,400)
const ticket=await post('/api/upload-ticket',info)
assert.equal(ticket.status,200);assert.match((await ticket.json()).uploadUrl,/mock-token/)
assert.ok(reservation.p_digest)
assert.equal((await post('/api/entries',{entryId:info.entryId,secret:info.secret})).status,409)
uploaded=true
assert.equal((await post('/api/entries',{entryId:info.entryId,secret:info.secret})).status,201)
console.log('PASS: synthetic invitation activation and one-time reuse, upload validation, ticket, missing file rejection, completion (mocked storage).')

flags.intake_enabled=false
uploaded=false
const qaHeaders={'X-Voyage-QA':'1'}
const qaInfo={...info,name:'VOYAGE-SYNTHETIC-QA-TEST.txt',answers:{...answers,fullName:'SYNTHETIC QA TEST — NOT A STUDENT',email:'voyage-synthetic@example.com'}}
assert.equal((await post('/api/upload-ticket',qaInfo)).status,503)
assert.equal((await post('/api/upload-ticket',qaInfo,qaHeaders)).status,503)
qaAllowed=true
assert.equal((await post('/api/upload-ticket',{...qaInfo,name:'not-test.txt'},qaHeaders)).status,400)
assert.equal((await post('/api/upload-ticket',{...qaInfo,size:1025},qaHeaders)).status,400)
assert.equal((await post('/api/upload-ticket',qaInfo,qaHeaders)).status,200)
assert.equal((await post('/api/entries',{entryId:info.entryId,secret:info.secret},qaHeaders)).status,409)
uploaded=true
assert.equal((await post('/api/entries',{entryId:info.entryId,secret:info.secret},qaHeaders)).status,201)
qaAllowed=false
assert.equal((await post('/api/entries',{entryId:info.entryId,secret:info.secret},qaHeaders)).status,503)
console.log('PASS: closed intake denies ordinary requests and invalid QA receipts; scoped synthetic receipt passes the mock upload path.')
