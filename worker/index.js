const ownerHash='7bf586d68219b7f67b8c67447e1d77231424d09a8b7d129e48f79b5465578227'
const departments=['Around the World','Creative Expressions','Artwork','Creative Pursuits','Beyond the Horizon']
const noCache={'Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
const reply=(data,status=200)=>Response.json(data,{headers:noCache,status})
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),n=>n.toString(16).padStart(2,'0')).join('')
const bad=()=>{throw new TypeError('Invalid entry')}
function validate(d){
 const b=departments.indexOf(d.department)+2
 if(b<2||!['Student','Teacher'].includes(d.role)||d.confirmEmail!=='Yes'||!/^\S+@\S+\.\S+$/.test(d.email))bad()
 if(d.guidelines!=='2027-v1')bad()
 const result={guidelines:d.guidelines}
 function field(key,required=true,options=[]){
  const v=d[key]??''
  if(typeof v!=='string'||v.length>20000||(required&&!v.trim())||(options.length&&!options.includes(v)))bad()
  result[key]=v.trim()
 }
 for(const k of ['fullName','email','role','department','confirmEmail'])field(k)
 if(d.role==='Student'){field('grade',true,[6,7,8,9,10,11].map(n=>'Grade '+n));field('className')}
 for(const section of [b,7])fields[section].forEach((q,i)=>{
  if(q.type==='file')return
  field('s'+section+'q'+(i+1),q.required,q.type==='checkbox'?['Yes']:q.options)
 })
 return result
}
const mime={html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',woff:'font/woff',ttf:'font/ttf',webp:'image/webp',png:'image/png',txt:'text/plain'}
function decodeAsset(base64){
 const binary=atob(base64),bytes=new Uint8Array(binary.length)
 for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i)
 return bytes
}
// A short-lived, write-only grant for one random entry ID. No contributor account.
const enc=new TextEncoder()
let signingKey
async function getKey(bucket){
 if(signingKey)return signingKey
 const path='settings/upload-key-v1'
 let obj=await bucket.get(path)
 if(!obj){
  await bucket.put(path,crypto.getRandomValues(new Uint8Array(32)),{onlyIf:{etagDoesNotMatch:'*'}})
  obj=await bucket.get(path)
 }
 signingKey=await crypto.subtle.importKey('raw',await obj.arrayBuffer(),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])
 return signingKey
}
// Best-effort burst protection per worker. No addresses written to storage.
const bursts=new Map()
function limited(req){
 const now=Date.now(),ip=req.headers.get('CF-Connecting-IP')||'shared'
 if(bursts.size>2048)bursts.clear()
 let slot=bursts.get(ip)
 if(!slot||now>=slot.until){slot={until:now+60000,hits:0};bursts.set(ip,slot)}
 return ++slot.hits>60
}
// Settings never travel in a public asset. Sites supplies the verified identity.
const getJSON=async(bucket,path)=>{const item=await bucket.get(path);return item?item.json():null}
const allowedStatus=['New','In review','Shortlisted','Reviewed']
const receiptRE=/^[a-f0-9]{64}$/
const teamPath='settings/editors-v2', backupPath='settings/drive-v2'
async function access(req,bucket){
 const uid=req.headers.get('oai-authenticated-user-id')
 const email=req.headers.get('oai-authenticated-user-email')?.trim().toLowerCase()
 if(!uid||!email)return {}
 const address=await hash(email),owner=address===ownerHash
 const roster=!owner&&bucket?await getJSON(bucket,teamPath):null
 if(!owner||!bucket)return {email,owner:false,reviewer:false}
 // An invitation is by email. Pin it to the first verified Sites identity, atomically.
 // Do not silently transfer a private inbox when a sign-in email is recycled.
 const binding='settings/identity-v2/'+address
 let account=await getJSON(bucket,binding)
 const identity=await hash(uid)
 if(!account){
  await bucket.put(binding,JSON.stringify({identity}),{onlyIf:{etagDoesNotMatch:'*'}})
  account=await getJSON(bucket,binding)
 }
 const reviewer=account?.identity===identity
 return {email,owner:reviewer&&owner,reviewer}
}
async function input(req){
 if(!/^application\/json\b/i.test(req.headers.get('Content-Type')||'')||Number(req.headers.get('Content-Length'))>2048)bad()
 const reader=req.body?.getReader()
 if(!reader)bad()
 let raw=new Uint8Array(2048),n=0
 for(;;){
  const {value,done}=await reader.read()
  if(done)break
  if(n+value.length>2048)bad()
  raw.set(value,n);n+=value.length
 }
 try{return JSON.parse(new TextDecoder().decode(raw.subarray(0,n)))}catch{bad()}
}
function decorate(data,id){
 const labels={guidelines:'Guidelines acknowledged',email:data.guest?'Email (self-reported)':'Email',confirmEmail:'Contributor confirmed email',role:'Contributor',department:'Section',grade:'Grade',className:'Class',fullName:'Full name'}
 for(const [s,qs] of Object.entries(fields))qs.forEach((q,i)=>labels['s'+s+'q'+(i+1)]=data.answers.role==='Teacher'?q.label.replace('my name and grade','my name'):q.label)
 return {...data,labels,id}
}
const getEntry=async(bucket,obj)=>decorate(await (await bucket.get(obj.key,{range:{offset:4,length:Number(obj.customMetadata.offset)-4}})).json(),obj.key.slice(8))
const changed=()=>reply({error:'Another editor just made a change. Refresh and try again.'},409)
function saveVersion(bucket,path,current,record){
 return bucket.put(path,JSON.stringify(record),{onlyIf:current?{etagMatches:current.etag}:{etagDoesNotMatch:'*'}})
}
async function desk(req,bucket,user,url,expectedOrigin=url.origin){
 const path=url.pathname,method=req.method
 if(!user.reviewer)return reply({error:'Editorial access required.'},403)
 if(method==='POST'&&(req.headers.get('Origin')!==expectedOrigin||req.headers.get('X-Voyage')!=='1'))return reply({},403)
 if(path==='/api/inbox'&&method==='GET'){
  const batch=await bucket.list({prefix:'entries/',limit:20,cursor:url.searchParams.get('cursor')||undefined,include:['customMetadata']})
  const trash=(await getJSON(bucket,highlightPath))?.trash||{}
  const entries=await Promise.all(batch.objects.filter(obj=>user.owner||!trash[obj.key.slice(8)]).map(async obj=>{
   const id=obj.key.slice(8)
   const [entry,state,copy]=await Promise.all([getEntry(bucket,obj),getJSON(bucket,'reviews/'+id),user.owner?getJSON(bucket,'archive-v2/'+id):null])
   if(!user.owner){delete entry.answers.email;delete entry.answers.confirmEmail}
   return {...entry,deleted:!!trash[id],internalTest:id.startsWith('95ac4c1ac33d5dc0'),checkFile:id.startsWith('1341528acbe91474'),state:state?.status||'New',version:state?.version||0,backup:copy?.folder}
  }))
  return reply({entries,cursor:batch.truncated?batch.cursor:null,owner:user.owner,secondary:!!user.secondary})
 }
 if(/^\/api\/files\/[a-f0-9]{64}$/.test(path)&&method==='GET'){
  if(!user.owner&&(await getJSON(bucket,highlightPath))?.trash?.[path.split('/').pop()])return reply({},403)
  const key='entries/'+path.split('/').pop(),info=await bucket.head(key)
  if(!info)return reply({},404)
  const data=await bucket.get(key,{range:{offset:Number(info.customMetadata.offset)}})
  return new Response(data.body,{headers:{...noCache,'Content-Type':'application/octet-stream','Content-Disposition':'attachment','Content-Security-Policy':"default-src 'none'; sandbox"}})
 }
 if(path==='/api/review'&&method==='POST'){
  const {id,status,version}=await input(req)
  if(typeof id!=='string'||!receiptRE.test(id)||!allowedStatus.includes(status)||!Number.isSafeInteger(version))bad()
  if(!await bucket.head('entries/'+id))return reply({},404)
  if((await getJSON(bucket,highlightPath))?.trash?.[id])return reply({},403)
  const key='reviews/'+id,current=await bucket.get(key)
  if((current?(await current.json()).version:0)!==version)return changed()
  const state={status,version:version+1}
  const ok=await saveVersion(bucket,key,current,{...state,updated:new Date().toISOString(),by:user.email})
  return ok?reply(state):changed()
 }
 if(!user.owner)return reply({},403)
 if(path==='/api/trash'&&method==='POST'){
  const {id,deleted}=await input(req)
  if(typeof id!=='string'||!receiptRE.test(id)||typeof deleted!=='boolean')bad()
  if(!await bucket.head('entries/'+id))return reply({},404)
  const current=await bucket.get(highlightPath)
  const record=current?await current.json():{version:0,chapters:{}}
  record.trash??={}
  if(deleted){
   record.trash[id]=true
   for(const [n,v] of Object.entries(record.chapters))if(v.id===id)delete record.chapters[n]
  }else delete record.trash[id]
  record.version++
  return await saveVersion(bucket,highlightPath,current,record)?reply({deleted}):changed()
 }
 if(path==='/api/featured'&&method==='GET')return reply(await getJSON(bucket,highlightPath)||{version:0,chapters:{}})
 if(path==='/api/featured'&&method==='POST')return feature(req,bucket)
 if(path==='/api/settings'&&method==='GET'){
  const [team,drive,heartbeat]=await Promise.all([getJSON(bucket,teamPath),getJSON(bucket,backupPath),getJSON(bucket,'settings/last-sync-v2')])
  const active=drive?.key&&heartbeat?.generation===drive.generation
  const roles={members:team?.members||[],owners:team?.owners||[],secondary:!!user.secondary}
  if(user.secondary)return reply(roles)
  return reply({...roles,folder:active?heartbeat.root:null,enabled:!!drive?.key,last:active?heartbeat.at:null})
 }
 if(path==='/api/team'&&method==='POST'){
  const {action,email}=await input(req)
  if(typeof email!=='string'||email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||/[\s<>,;"]/.test(email)||!['add','remove'].includes(action))bad()
  const address=email.toLowerCase()
  if(await hash(address)===ownerHash)bad()
  if(address.includes('@',address.indexOf('@')+1)||address===user.email)bad()
  const current=await bucket.get(teamPath)
  const roster=current?await current.json():{}
  if(user.secondary&&roster.owners?.includes(address))return reply({},403)
  const members=new Set(roster.members||[])
  const codes=roster.codes||{}
  if(action==='remove')delete codes[await hash(address)]
  if(action==='add')members.add(address);else members.delete(address)
  if(members.size>100)bad()
  const result={members:Array.from(members).sort(),owners:(roster.owners||[]).filter(e=>members.has(e))}
  return await saveVersion(bucket,teamPath,current,{...result,codes})?reply(result):changed()
 }
 if(path==='/api/editor-key'&&method==='POST'){
  const {email,coowner=false}=await input(req)
  const current=await bucket.get(teamPath)
  if(!current||typeof email!=='string')bad()
  const roster=await current.json(),address=await hash(email)
  if(!roster.members.includes(email)||address===ownerHash)bad()
  if(user.secondary&&(coowner||roster.owners?.includes(email)))return reply({},403)
  roster.owners=(roster.owners||[]).filter(e=>e!==email)
  if(coowner===true)roster.owners.push(email)
  const key=randomToken()
  roster.codes??={}
  roster.codes[address]={digest:await hash(key),until:Date.now()+7*86400000}
  return await saveVersion(bucket,teamPath,current,roster)?reply({key}):changed()
 }
 if(path==='/api/drive'&&method==='POST'){
  if(user.secondary)return reply({},403)
  const {action}=await input(req)
  if(!['enable','disconnect'].includes(action))bad()
  const current=await bucket.get(backupPath)
  const key=action==='enable'?crypto.randomUUID()+crypto.randomUUID():''
  const next={key:key?await hash(key):null,generation:crypto.randomUUID()}
  return await saveVersion(bucket,backupPath,current,next)?reply({key}):changed()
 }
 return reply({},404)
}
// Dedicated, revocable pull credential for the owner's private Apps Script.
// It can read unarchived records and acknowledge copies, never edit reviews or access settings.
async function driveSync(req,bucket,url){
 const token=req.headers.get('X-Voyage-Archive')
 if(!token||token.length!==72)return reply({},401)
 const config=await getJSON(bucket,backupPath)
 if(!config?.key||config.key!==await hash(token))return reply({},403)
 const path=url.pathname
 if(req.method==='GET'&&path==='/api/backup/queue'){
  const batch=await bucket.list({prefix:'entries/',limit:12,cursor:url.searchParams.get('cursor')||undefined,include:['customMetadata']})
  const pending=await Promise.all(batch.objects.map(async obj=>{
   if(await bucket.head('archive-v2/'+obj.key.slice(8)))return null
   return getEntry(bucket,obj)
  }))
  const root=req.headers.get('X-Voyage-Folder')
  if(!/^[a-zA-Z0-9_-]{10,160}$/.test(root||''))bad()
  await bucket.put('settings/last-sync-v2',JSON.stringify({root,generation:config.generation,at:new Date().toISOString()}))
  return reply({entries:pending.filter(Boolean),cursor:batch.truncated?batch.cursor:null})
 }
 const id=path.split('/').pop()
 if(!receiptRE.test(id))return reply({},404)
 const key='entries/'+id,head=await bucket.head(key)
 if(!head)return reply({},404)
 const offset=Number(head.customMetadata.offset),size=head.size-offset
 if(req.method==='GET'&&path==='/api/backup/file/'+id){
  if(await bucket.head('archive-v2/'+id))return reply({},409)
  const start=Number(url.searchParams.get('start')||0)
  if(!Number.isSafeInteger(start)||start<0||start>=size)bad()
  const chunk=await bucket.get(key,{range:{offset:offset+start,length:Math.min(size-start,4194304)}})
  return new Response(chunk.body,{headers:{...noCache,'Content-Type':'application/octet-stream'}})
 }
 if(req.method==='POST'&&path==='/api/backup/confirm/'+id){
  const {folder,bytes}=await input(req)
  if(typeof folder!=='string'||!/^[a-zA-Z0-9_-]{10,160}$/.test(folder)||size!==bytes)bad()
  const saved=await bucket.put('archive-v2/'+id,JSON.stringify({folder,bytes,at:new Date().toISOString()}),{onlyIf:{etagDoesNotMatch:'*'}})
  return saved?reply({ok:true}):changed()
 }
 return reply({},404)
}

const magazine='https://voyage2027.vercel.app'
const isGuestRoute=path=>path==='/api/upload-ticket'||path==='/api/entries'
// Only public, owner-approved text is projected into the magazine.
const highlightPath='settings/featured-v1'
async function feature(req,bucket){
 const {id,action,excerpt,approved,version}=await input(req)
 if(typeof id!=='string'||!receiptRE.test(id)||!['publish','withdraw'].includes(action))bad()
 const object=await bucket.head('entries/'+id)
 if(!object)return reply({},404)
 const {answers}=await getEntry(bucket,object)
 const n=departments.indexOf(answers.department)+2
 if(n<2)bad()
 const current=await bucket.get(highlightPath)
 const record=current?await current.json():{version:0,chapters:{}}
 if(record.trash?.[id]||version!==record.version)return changed()
 if(action==='publish'){
  const source=answers['s'+n+'q'+(n===4?4:3)]||''
  if(id.startsWith('95ac4c1ac33d5dc0')||approved!==true||answers.s7q3!=='Yes'||typeof excerpt!=='string'||excerpt.length>140||
    !excerpt.trim()||!source.includes(excerpt)||/[@<>]|https?:|www\.|\d{6}/i.test(excerpt)||
    /^TEST ONLY/i.test(answers['s'+n+'q2']))bad()
  record.chapters[n]={id,excerpt:excerpt.trim()}
 }else{
  if(record.chapters[n]?.id!==id)return changed()
  delete record.chapters[n]
 }
 record.version++
 return await saveVersion(bucket,highlightPath,current,record)?reply(record):changed()
}
// Keep the sign-in on Sites. Return a short-lived single-use code to a fixed
// destination. A different tab without the original verifier cannot redeem it.
const redirectTo=Location=>new Response(null,{status:302,headers:{...noCache,Location}})
const randomToken=()=>crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','')
async function connect(req,bucket,url){
 const challenge=url.pathname.slice('/desk-connect/'.length)
 if(req.method!=='GET'||!receiptRE.test(challenge))return reply({},400)
 const who=await access(req,bucket)
 if(!who.email)return redirectTo(url.origin+'/signin-with-chatgpt?return_to='+encodeURIComponent(url.pathname))
 if(!who.reviewer)return redirectTo(magazine+'/admin#denied')
 const code=randomToken()
 const identity=await hash(req.headers.get('oai-authenticated-user-id'))
 await bucket.put('desk/code/'+await hash(code),JSON.stringify({email:who.email,identity,challenge,until:Date.now()+90000}))
 return redirectTo(magazine+'/admin#grant='+code)
}
async function exchange(req,bucket){
 const {code,verifier}=await input(req)
 if(typeof code!=='string'||typeof verifier!=='string'||!receiptRE.test(code)||!receiptRE.test(verifier))bad()
 const path='desk/code/'+await hash(code),stored=await bucket.get(path)
 if(!stored)return reply({},401)
 const auth=await stored.json()
 if(!(auth.until>Date.now())||auth.challenge!==await hash(verifier))return reply({},401)
 if(!await saveVersion(bucket,path,stored,{used:true}))return reply({},401)
 const token=randomToken()
 const until=Date.now()+900000
 await bucket.put('desk/session/'+await hash(token),JSON.stringify({email:auth.email,identity:auth.identity,until}))
 await bucket.delete(path)
 return reply({token,until})
}
async function passwordHash(password,salt){
 const enc=new TextEncoder()
 const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits'])
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:100000,hash:'SHA-256'},key,256)
 return btoa(String.fromCharCode(...new Uint8Array(bits)))
}
async function remoteDesk(req,bucket,url){
 const method=req.method
 if(req.headers.get('Origin')!==magazine)return reply({},403)
 if(method==='OPTIONS')return new Response(null,{status:204})
 if(method==='POST'&&req.headers.get('X-Voyage')!=='1')return reply({},403)
 if(url.pathname==='/desk-api/exchange'&&method==='POST')return exchange(req,bucket)
 if(url.pathname==='/desk-api/editor'&&method==='POST'){
  if(limited(req))return reply({},429)
  const {email,key,password}=await input(req)
  if(typeof email!=='string'||typeof password!=='string'||password.trim().length<15||password.length>128)return reply({},401)
  const address=await hash(email),current=await bucket.get(teamPath)
  const roster=current&&await current.json()
  let pin=roster?.codes?.[address]
  if(!pin||address===ownerHash||!roster.members.includes(email))return reply({},401)
  if(key!==undefined){
   if(typeof key!=='string'||!receiptRE.test(key)||!(pin.until>Date.now())||pin.digest!==await hash(key))return reply({},401)
   const salt=randomToken()
   pin=roster.codes[address]={salt,verifier:await passwordHash(password,salt),generation:randomToken()}
   if(!await saveVersion(bucket,teamPath,current,roster))return changed()
  }else{
   if(!pin.generation||!pin.salt)return reply({},401)
   const check=await passwordHash(password,pin.salt)
   let mismatch=0
   for(let i=0;i<check.length;i++)mismatch|=check.charCodeAt(i)^pin.verifier.charCodeAt(i)
   if(mismatch)return reply({},401)
  }
  const token=randomToken(),until=Date.now()+900000
  await bucket.put('desk/session/'+await hash(token),JSON.stringify({email,editor:pin.generation,until}))
  return reply({token,until})
 }
 const token=req.headers.get('X-Desk-Session')
 if(!token||!receiptRE.test(token))return reply({},401)
 const path='desk/session/'+await hash(token)
 if(url.pathname==='/desk-api/logout'&&method==='POST'){await bucket.delete(path);return reply({ok:true})}
 const account=await getJSON(bucket,path)
 if(!account||account.until<=Date.now()){
  if(account)await bucket.delete(path)
  return reply({},401)
 }
 // Recheck both the pinned account and the current reviewer list on every request.
 const email=account.email,address=await hash(email),owner=address===ownerHash
 let secondary=false
 if(account.editor){
  const roster=await getJSON(bucket,teamPath),pin=roster?.codes?.[address]
  if(owner||!pin||!roster.members.includes(email)||pin.generation!==account.editor)return reply({},403)
  secondary=!!roster.owners?.includes(email)
 }else{
 const binding=await getJSON(bucket,'settings/identity-v2/'+address)
 const roster=owner?null:await getJSON(bucket,teamPath)
 if(!owner||!binding||binding.identity!==account.identity||(!owner&&(!roster?.members.includes(email)||roster.codes?.[address])))return reply({},403)
 }
 url.pathname=url.pathname.replace('/desk-api/','/api/')
 if(url.pathname==='/api/me')return reply({owner:owner||secondary,reviewer:true})
 if(url.pathname==='/api/script'&&method==='GET'&&owner)return new Response(decodeAsset(files['admin.backup.txt']),{headers:{...noCache,'Content-Type':'text/plain'}})
 return desk(req,bucket,{email,owner:owner||secondary,secondary,reviewer:true},url,magazine)
}

async function serve(req,env){
 const url=new URL(req.url),path=url.pathname
 const uid=req.headers.get('oai-authenticated-user-id'),email=req.headers.get('oai-authenticated-user-email')
 if(path.startsWith('/desk-connect/'))return connect(req,env.BUCKET,url)
 if(path.startsWith('/desk-api/'))return remoteDesk(req,env.BUCKET,url)
 if(path==='/desk-exit')return redirectTo(magazine+'/admin')
 if(path==='/api/glimpses'&&req.method==='GET'){
  const items=(await getJSON(env.BUCKET,highlightPath))?.chapters||{}
  const projection={}
  for(let n=2;n<=6;n++)if(items[n])projection[n]=items[n].excerpt
  return reply(projection)
 }
 if(!path.startsWith('/api/')){
  let key=path.slice(1)||'index.html'
  if(!key.includes('.'))key+='.html'
  if(key.startsWith('admin.')){
   const who=await access(req,env.BUCKET)
   if(!who.email)return key==='admin.html'?new Response(null,{status:302,headers:{...noCache,Location:url.origin+'/signin-with-chatgpt?return_to=%2Fadmin.html'}}):reply({},401)
   if(!who.reviewer||(!who.owner&&key==='admin.backup.txt'))return new Response('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Private inbox</title><main><h1>Private inbox</h1><p>This account does not have access.</p><a href="/signout-with-chatgpt?return_to=%2Fadmin.html">Switch account</a> · <a href="/">Magazine</a></main>',{status:403,headers:{...noCache,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"}})
  }
  if(!Object.hasOwn(files,key))return new Response('Not found',{status:404})
  const data=decodeAsset(files[key])
  return new Response(req.method==='HEAD'?null:data,{headers:{'Content-Type':mime[key.split('.').pop()]||'application/octet-stream','Cache-Control':key.startsWith('admin.')?'private, no-store':/\.(webp|woff)$/.test(key)?'private, max-age=86400':'private, max-age=0, must-revalidate','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',...(key.startsWith('admin.')?{'Content-Security-Policy':"frame-ancestors 'none'; base-uri 'none'; default-src 'self'; object-src 'none'; form-action 'none'",'Cross-Origin-Resource-Policy':'same-origin','X-Frame-Options':'DENY' }:{})}})
 }
 const upload=req.method==='POST'&&(path==='/api/upload-ticket'||path==='/api/entries')
 if(path.startsWith('/api/backup/'))return driveSync(req,env.BUCKET,url)
 if(path==='/api/me'){const who=await access(req,env.BUCKET);return reply({owner:!!who.owner,reviewer:!!who.reviewer})}
 if(!upload&&(!uid||!email))return reply({error:'Sign-in required.'},401)
 const bucket=env.BUCKET
 if(!bucket)return reply({error:'Storage unavailable.'},503)
 if(upload){
  if(![url.origin,magazine].includes(req.headers.get('Origin'))||req.headers.get('X-Voyage')!=='1')return reply({},403)
  const id=req.headers.get('X-Entry')
  if(!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id||''))bad()
  const payload=expires=>enc.encode(req.headers.get('Origin')+'|'+id+'|'+expires)
  if(path==='/api/upload-ticket'){
   if(limited(req))return reply({error:'Please wait one minute before retrying.'},429)
   const expires=Date.now()+600000
   const sig=await crypto.subtle.sign('HMAC',await getKey(bucket),payload(expires))
   return reply({ticket:expires+'.'+btoa(String.fromCharCode(...new Uint8Array(sig)))})
  }
  const ticket=req.headers.get('X-Upload-Ticket')||''
  const [expires,sig]=ticket.split('.')
  if(!/^\d{13}\.[a-zA-Z0-9+/]{43}=$/.test(ticket)||Number(expires)<Date.now()||
     !await crypto.subtle.verify('HMAC',await getKey(bucket),Uint8Array.from(atob(sig),c=>c.charCodeAt(0)),payload(expires)))
   return reply({error:'Start the upload again.'},403)
  const total=Number(req.headers.get('Content-Length'))
  if(!Number.isInteger(total)||total<6||total>100160004||!req.body)bad()
  const key='entries/'+await hash('guest:'+id)
  if(await bucket.head(key))return reply({receipt:key.slice(8)})
  const reader=req.body.getReader()
  let rest=new Uint8Array()
  async function take(n){
   const block=new Uint8Array(n)
   let pos=0
   while(pos<n){
    if(!rest.length){const chunk=await reader.read();if(chunk.done)bad();rest=chunk.value}
    const count=Math.min(rest.length,n-pos)
    block.set(rest.subarray(0,count),pos);pos+=count;rest=rest.subarray(count)
   }
   return block
  }
  const count=new DataView((await take(4)).buffer).getUint32(0)
  if(count>160000)bad()
  let form
  try{form=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await take(count)))}catch{bad()}
  if(!form?.answers||typeof form.answers!=='object')bad()
  const {answers,name}=form
  const length=total-count-4
  if(length<1||length>100000000||typeof name!=='string'||!name||name.length>255||/[\x00-\x1f/\\]/.test(name))bad()
  // Reject deceptive file names and active executable formats before storage.
  if(name!==name.trim()||name.endsWith('.')||/[:\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/u.test(name)||
     /\.(exe|com|cmd|bat|dll|msi|lnk|scr|ps1|vbs|js|mjs|jar|hta|html?|svgz?|sh|reg|url|docm|xlsm|pptm)(?:\.|$)/i.test(name))bad()
  const clean=validate(answers)
  if(clean.department==='Artwork'&&!/\.(png|jpg|jpeg)$/i.test(name))bad()
  if(clean.department==='Around the World'&&!/\.(docx?|odt|pdf|rtf|txt|png|jpe?g|webp|gif|heic|bmp|tiff?)$/i.test(name))bad()
  const metadata={guest:true,answers:clean,name,size:length,submitted:new Date().toISOString()}
  // A single atomic R2 object contains the length-prefixed answers and original bytes.
  const json=new TextEncoder().encode(JSON.stringify(metadata))
  const prefix=new Uint8Array(4+json.length)
  new DataView(prefix.buffer).setUint32(0,json.length);prefix.set(json,4)
  const stream=new FixedLengthStream(prefix.length+length)
  const writing=bucket.put(key,stream.readable,{customMetadata:{offset:String(prefix.length)},onlyIf:{etagDoesNotMatch:'*'}})
  const pump=async()=>{const writer=stream.writable.getWriter();await writer.write(prefix);if(rest.length)await writer.write(rest);writer.releaseLock();reader.releaseLock();await req.body.pipeTo(stream.writable)}
  const [saved]=await Promise.all([writing,pump()])
  if(!saved)return reply({error:'Check the inbox before retrying.'},409)

  return reply({receipt:key.slice(8)},201)
 }
 return desk(req,bucket,await access(req,bucket),url)
}
async function guarded(req,env){try{return await serve(req,env)}catch(e){return e.message==='Invalid entry'?reply({error:'Check all required answers and file format.'},400):reply({error:'Storage could not confirm this entry. Retry with the same file.'},503)}}
export default {async fetch(req,env){
 const path=new URL(req.url).pathname
 if(req.headers.get('Origin')!==magazine)return guarded(req,env)
 if(path.startsWith('/desk-api/')||path==='/api/glimpses'){
  const response=await guarded(req,env)
  response.headers.set('Access-Control-Allow-Origin',magazine)
  response.headers.set('Access-Control-Allow-Methods','GET, POST')
  response.headers.set('Access-Control-Allow-Headers','Content-Type, X-Voyage, X-Desk-Session')
  response.headers.set('Vary','Origin')
  return response
 }
 if(!isGuestRoute(path))return guarded(req,env)
 if(!['POST','OPTIONS'].includes(req.method))return reply({},405)
 const headers={'Access-Control-Allow-Origin':magazine,'Vary':'Origin','Access-Control-Allow-Methods':'POST',
  'Access-Control-Allow-Headers':'Content-Type, X-Voyage, X-Entry, X-Upload-Ticket','Access-Control-Max-Age':'600'}
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers})
 const response=await guarded(req,env)
 for(const [name,value] of Object.entries(headers))response.headers.set(name,value)
 return response
}}
