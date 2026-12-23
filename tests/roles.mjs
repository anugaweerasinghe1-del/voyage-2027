import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const code=fs.readFileSync('dist/server/index.js','utf8')
const fake=code.replace(/const ownerHash='.*'/,"const ownerHash='"+createHash('sha256').update('owner@example.org').digest('hex')+"'")
const app=(await import('data:text/javascript;base64,'+Buffer.from(fake).toString('base64'))).default
globalThis.FixedLengthStream=class extends TransformStream {constructor(){super()}}
const db=new Map()
const BUCKET={delete:k=>db.delete(k),head:k=>db.get(k),async put(key,b,opts={}){
 const prev=db.get(key)
 if((prev&&opts.onlyIf?.etagDoesNotMatch==='*')||(opts.onlyIf?.etagMatches&&opts.onlyIf.etagMatches!==prev?.etag))return null
 const data=new Uint8Array(await new Response(b).arrayBuffer())
 db.set(key,{key,customMetadata:opts.customMetadata,b:data,size:data.byteLength,etag:crypto.randomUUID()});return true
},list:()=>({objects:[...db.values()].filter(x=>x.key.startsWith("entries/"))}),get(k,opt){if(!opt)return db.has(k)?Object.assign(new Response(db.get(k).b),{etag:db.get(k).etag}):null;const {offset,length}=opt.range;return new Response(db.get(k).b.slice(offset,length?offset+length:undefined))}}
const fields=JSON.parse(code.split('const fields=')[1].split(';')[0])
async function call(path,user='owner',body,id=crypto.randomUUID()){
 const headers={Origin:'https://site.invalid','X-Voyage':'1','X-Entry':id}
 if(!body&&user){headers['oai-authenticated-user-email']=user+'@example.org';headers['oai-authenticated-user-id']=user}
 const send=(path,method,body)=>app.fetch(new Request('https://site.invalid/api/'+path,{headers,method,body}),{BUCKET})
 if(body){
  headers['Content-Length']=body.length
  assert.equal((await send(path,'POST',body)).status,403)
  const t=await send('upload-ticket','POST')
  headers['X-Upload-Ticket']=(await t.json()).ticket
 }
 return send(path,body?'POST':'GET',body)
}
assert.equal((await call('inbox','')).status,401)
assert.equal((await call('me','')).status,200)
assert.equal((await call('inbox','visitor')).status,403)
const bytes=Buffer.from([0,255,43,15])
for(const [i,department] of ['Around the World','Creative Expressions','Artwork','Creative Pursuits','Beyond the Horizon'].entries()){
 let answers={guidelines:'2027-v1',fullName:'Test',role:i%2?'Teacher':'Student',grade:'Grade 6',className:'A',email:'visitor@example.org',confirmEmail:'Yes',department}
 for(let j of [i+2,7])fields[j].forEach((q,k)=>answers['s'+j+'q'+(k+1)]=q.type==='checkbox'?'Yes':q.options[0]||'Test')
 function body(name='file.png'){let json=Buffer.from(JSON.stringify({name,answers})),size=Buffer.alloc(4);size.writeUInt32BE(json.length);return Buffer.concat([size,json,bytes])}
 for(const name of ['draft.exe.png','a:b.png','bad\u202e.png'])assert.equal((await call('entries','visitor',body(name))).status,400)
 delete answers.guidelines
 assert.equal((await call('entries','visitor',body())).status,400)
 answers.guidelines='2027-v1'
 let id=crypto.randomUUID()
 let r=await call('entries','visitor',body(),id);assert.equal(r.status,201,department)
 let {receipt}=await r.json()
 assert.equal((await call('entries','visitor',body(),id)).status,200)
 assert.equal((await call('files/'+receipt,'visitor')).status,403);assert.equal((await call('files/'+receipt,'')).status,401)
 assert.deepEqual(Buffer.from(await (await call('files/'+receipt)).arrayBuffer()),bytes)
 answers.fullName=''
 assert.equal((await call('entries','visitor',body())).status,400)
}
assert.equal((await (await call('inbox')).json()).entries.length,5)
const differentAccount=await app.fetch(new Request('https://site.invalid/api/inbox',{headers:{'oai-authenticated-user-email':'owner@example.org','oai-authenticated-user-id':'new-id'}}),{BUCKET})
assert.equal(differentAccount.status,403)
console.log('All 5 branches, invalid input, retries, admin access and byte checks passed')
function send(path,role='',body=null,key='',origin='https://site.invalid'){
 const headers={'Content-Type':'application/json',Origin:origin,'X-Voyage':'1'}
 if(role){headers['oai-authenticated-user-email']=role+'@example.org';headers['oai-authenticated-user-id']=role}
 if(key){headers['X-Voyage-Archive']=key;headers['X-Voyage-Folder']='folder012345'}
 const data=body?JSON.stringify(body):undefined
 if(data)headers['Content-Length']=String(Buffer.byteLength(data))
 return app.fetch(new Request('https://site.invalid/'+path,{method:data?'POST':'GET',headers,body:data}),{BUCKET})
}
const check=async(code,...args)=>{const result=await send(...args);assert.equal(result.status,code,args[0]);return result}
const change={action:'add',email:'reviewer@example.org'}
const legacy='x'.repeat(72)
await BUCKET.put('settings/editors-v1',JSON.stringify({members:['reviewer@example.org']}))
await BUCKET.put('settings/drive-v1',JSON.stringify({key:createHash('sha256').update(legacy).digest('hex')}))
await check(403,'api/backup/queue','',null,legacy)
await check(403,'api/inbox','reviewer')
await check(403,'api/inbox','former')
await check(403,'admin.backup.txt','reviewer')
const settings=await (await check(200,'api/settings','owner')).json()
assert.deepEqual(settings,{members:[],owners:[],secondary:false,folder:null,enabled:false,last:null})
await check(302,'admin.html')
await check(403,'admin.html','reviewer')
await check(401,'api/team','',change)
await check(403,'api/team','user',change)
await check(403,'api/team','owner',change,'','https://elsewhere.invalid')
await check(200,'api/team','owner',change)
for(const page of ['admin.html','admin.js','admin.css']){
 const res=await check(200,page,'owner')
 assert.equal(res.headers.get('cache-control'),'private, no-store')
}
await check(403,'api/inbox','reviewer')
const id=(await (await check(200,'api/inbox','owner')).json()).entries[0].id
const update={id,status:'Shortlisted',version:0}
await check(200,'api/review','owner',update)
await check(409,'api/review','owner',update)
assert.equal((await (await check(200,'api/inbox','owner')).json()).entries[0].state,'Shortlisted')
await check(200,'api/team','owner',{...change,action:'remove'})
await check(403,'api/files/'+id,'reviewer')
await check(403,'api/inbox','reviewer')
await check(401,'api/backup/queue')
const key=(await (await check(200,'api/drive','owner',{action:'enable'})).json()).key
const sync=(path,body=null,code=200)=>check(code,'api/backup/'+path,'',body,key)
assert.equal((await (await sync('queue')).json()).entries.length,5)
assert.deepEqual(Buffer.from(await (await sync('file/'+id)).arrayBuffer()),bytes)
await sync('confirm/'+id,{folder:'folder012345',bytes:666},400)
await sync('confirm/'+id,{folder:'folder012345',bytes:bytes.length})
await sync('file/'+id,null,409)
assert.equal((await (await sync('queue')).json()).entries.length,4)
await check(401,'api/inbox','',null,key)
await check(401,'api/team','',change,key)
await check(200,'api/drive','owner',{action:'disconnect'})
await sync('queue',null,403)
console.log('Role boundaries, same-origin checks, shared status, conflicts, backup bytes, receipts, duplicate prevention and revocation passed')

const publicSite='https://voyage2027.vercel.app'
for(const route of ['upload-ticket','entries','inbox','settings','backup/queue','team','files/'+id]){
 const res=await app.fetch(new Request('https://site.invalid/api/'+route,{method:'OPTIONS',headers:{Origin:publicSite}}),{BUCKET})
 const publicRoute=['entries','upload-ticket'].includes(route)
 assert.equal(res.headers.get('Access-Control-Allow-Origin'),publicRoute?publicSite:null)
 if(publicRoute)assert.equal(res.status,204)
}
console.log('Only guest writes allow Vercel, missing guidelines rejected')
const nonce='a'.repeat(64)
const handshake='desk-connect/'+createHash('sha256').update(nonce).digest('hex')
assert.match((await check(302,handshake)).headers.get('location'),/signin-with-chatgpt/)
assert.match((await check(302,handshake,'visitor')).headers.get('location'),/#denied$/)
const remote=(path,token='',body,origin=publicSite)=>app.fetch(new Request('https://site.invalid/desk-api/'+path,{method:body?'POST':'GET',headers:{Origin:origin,'X-Desk-Session':token,'Content-Type':'application/json','X-Voyage':'1'},body:JSON.stringify(body)}),{BUCKET})
async function login(role){
 const code=(await check(302,handshake,role)).headers.get('location').split('#grant=')[1]
 const exchange=verifier=>remote('exchange','',{code,verifier})
 assert.equal((await exchange('b'.repeat(64))).status,401)
 const {token}=await (await exchange(nonce)).json()
 assert.ok(token)
 assert.equal((await exchange(nonce)).status,401)
 return token
}
const editor=await login('owner')
assert.equal((await remote('inbox')).status,401)
assert.equal((await remote('inbox',editor,undefined,'https://other.invalid')).status,403)
assert.equal((await remote('inbox',editor)).status,200)
assert.equal((await remote('script',editor)).status,200)
assert.deepEqual(Buffer.from(await (await remote('files/'+id,editor)).arrayBuffer()),bytes)
await check(200,'api/team','owner',change)
await check(200,'api/team','owner',{...change,action:'remove'})
const publish={version:0,id,action:'publish',excerpt:'Test',approved:true}
const project=async()=>await (await check(200,'api/glimpses')).json()
assert.deepEqual(await project(),{})
for(const data of [{approved:false},{excerpt:'unrelated'}])assert.equal((await remote('featured',editor,{...publish,...data})).status,400)
assert.equal((await remote('featured',editor,publish)).status,200)
assert.deepEqual(await project(),{2:'Test'})
assert.equal((await remote('featured',editor,{version:1,id,action:'withdraw'})).status,200)
assert.deepEqual(await project(),{})
await remote('logout',editor,{})
assert.equal((await remote('inbox',editor)).status,401)
console.log('PASS Vercel sessions, code binding and replay, protected file, revocation, owner-only approval and withdrawal')
await check(200,'api/team','owner',change)
const issue=async()=> (await (await check(200,'api/editor-key','owner',{email:change.email})).json()).key
const loginEditor=(key,password='Test only phrase 1234')=>remote('editor','',{email:change.email,key,password})
const secret=await issue()
await check(403,"api/inbox","reviewer")
assert.equal((await loginEditor('1'.repeat(64))).status,401)
const now=Date.now
Date.now=()=>now()+8*86400000
assert.equal((await loginEditor(secret)).status,401)
Date.now=now
assert.equal((await loginEditor(secret,'short')).status,401)
const accessCode=(await (await loginEditor(secret)).json()).token
assert.equal((await remote('inbox',accessCode)).status,200)
assert.equal((await remote('settings',accessCode)).status,403)
assert.equal((await remote('featured',accessCode)).status,403)
assert.equal((await remote('files/'+id,accessCode)).status,200)
assert.equal((await loginEditor(secret)).status,401)
assert.equal((await loginEditor(undefined,'incorrect phrase 123')).status,401)
Date.now=()=>now()+365*86400000
const later=(await (await loginEditor()).json()).token
assert.equal((await remote('inbox',later)).status,200)
assert.equal((await remote('inbox',accessCode)).status,401)
Date.now=now
const replacement=await issue()
assert.equal((await loginEditor()).status,401)
const renewed=(await (await loginEditor(replacement)).json()).token
assert.ok(renewed)
assert.equal((await remote('inbox',later)).status,403)
assert.equal((await loginEditor(secret)).status,401)
await check(200,'api/team','owner',{...change,action:'remove'})
assert.equal((await loginEditor()).status,401)
assert.equal((await remote('files/'+id,renewed)).status,403)
console.log('Editor codes, permissions, revocation passed')
await check(200,'api/team','owner',change)
const first=await issue()
const reviewer=(await (await loginEditor(first)).json()).token
const removeEntry={id,deleted:true}
assert.equal((await remote('trash',reviewer,removeEntry)).status,403)
await check(200,'api/trash','owner',removeEntry)
assert.equal((await remote('files/'+id,reviewer)).status,403)
assert.equal((await (await remote('inbox',reviewer)).json()).entries.length,4)
const invite=await (await check(200,'api/editor-key','owner',{email:change.email,coowner:true})).json()
const co=(await (await loginEditor(invite.key)).json()).token
assert.equal((await remote('inbox',reviewer)).status,403)
assert.equal((await (await remote('inbox',co)).json()).secondary,true)
assert.equal((await remote('trash',co,{id,deleted:false})).status,200)
assert.equal((await remote('drive',co,{action:'enable'})).status,403)
assert.equal((await remote('team',co,{action:'add',email:'owner@example.org'})).status,400)
assert.equal((await remote('editor-key',co,{email:change.email,coowner:true})).status,403)
await check(200,'api/team','owner',{...change,action:'remove'})
assert.equal((await remote('trash',co,removeEntry)).status,403)
console.log('Trash, restore, co-owner restrictions and revocation passed')
