'use strict'
const $=s=>document.querySelector(s)
const el=(tag,text,style)=>{const node=document.createElement(tag);if(text!=null)node.textContent=text;if(style)node.className=style;return node}
const labels=['New','In review','Shortlisted','Reviewed']
const sections=['Around the World','Creative Expressions','Artwork','Creative Pursuits','Beyond the Horizon']
const covers=['22','23','24','25','43']
const title=e=>e.answers[Object.keys(e.answers).find(k=>/^s[2-6]q2$/.test(k))]||e.name
const when=n=>new Date(n).toLocaleString('en-GB',{timeZone:'Asia/Colombo',dateStyle:'medium',timeStyle:'short'})
const bytes=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':Math.ceil(n/1024)+' KB'
let epoch=0,activity=Date.now()
let secondary=false
let items=[],filter='',owner=false,chosen=null,settings={},ready=false
const deskHost='https://voyage2027.messi-5170.chatgpt.site'
const remote=location.origin==='https://voyage2027.vercel.app'
let session='',timeout
function deskFetch(path,options={}){
 if(!remote)return fetch('/api/'+path,{cache:'no-store',...options})
 return fetch(deskHost+'/desk-api/'+path,{cache:'no-store',credentials:'omit',redirect:'error',...options,
  headers:{...options.headers,...(session?{'X-Desk-Session':session}:{})}})
}
function lock(message){
 if(session){
  deskFetch('logout',{method:'POST',headers:{'X-Voyage':'1'},keepalive:true}).catch(()=>{})
  session=''
 }
 clearTimeout(timeout)
 clearPrivate()
 if(remote){
  document.body.classList.add('locked')
  $('#loginState').textContent=message||'Sign in again to open the inbox.'
 }
}
async function connectDesk(){
 const primary=location.pathname.toLowerCase()==='/admin/chatgpt'
 $('#signin').hidden=$('#switch').hidden=!primary
 $('#editorLogin').hidden=primary
 const result=location.hash.slice(1)
 history.replaceState({},'',location.pathname)
 const verifier=sessionStorage.getItem('desk-start')
 sessionStorage.removeItem('desk-start')
 $('.exit').href=deskHost+'/signout-with-chatgpt?return_to=%2Fdesk-exit'
 $('.exit').onclick=()=>lock()
 $('#switch').href=$('.exit').href
 $('a[href="/admin.backup.txt"]').hidden=true
 $('#signin').onclick=async()=>{
  const nonce=(crypto.randomUUID()+crypto.randomUUID()).replaceAll('-','')
  sessionStorage.setItem('desk-start',nonce)
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(nonce))
  location.assign(deskHost+'/desk-connect/'+Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join(''))
 }
 $('#download').onclick=async e=>{
  e.preventDefault()
  const item=chosen
  try{
   const response=await deskFetch('files/'+item.id)
   if([401,403].includes(response.status))return lock()
   if(!response.ok)throw Error()
   const blob=await response.blob()
   if(!session||item!==chosen||blob.size!==item.size)throw Error()
   const a=el('a');a.href=URL.createObjectURL(blob);a.download=item.name;a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),15000)
  }catch{$('#review [role=status]').textContent='Download interrupted. Refresh and try again.'}
 }
 let activate=false
 $('#mode').onclick=()=>{
  activate=!activate
  $('#inviteLabel').hidden=$('#repeatLabel').hidden=!activate
  $('#editorCode').required=$('#repeat').required=activate
  $('#pass').autocomplete=activate?'new-password':'current-password'
  $('#pass').value=$('#repeat').value=$('#editorCode').value=''
  $('#passLabel').textContent=activate?'Choose a password · 15–128 characters':'Password'
  $('#editorLogin button').textContent=activate?'Activate and open inbox →':'Open editorial inbox →'
  $('#mode').textContent=activate?'Back to sign in':'Activate an invitation'
  $('#loginState').textContent=activate?'Enter the invitation within seven days.':'Sign in with your editor email and password.'
 }
 $('#editorLogin').onsubmit=async event=>{
  event.preventDefault()
  const button=$('#editorLogin button')
  button.disabled=true
  try{
   const body={email:$('#editorEmail').value.trim().toLowerCase(),password:$('#pass').value}
   if(activate){
    if(body.password!==$('#repeat').value||body.password.trim().length<15){$('#loginState').textContent='Use at least 15 characters and match both passwords.';return}
    body.key=$('#editorCode').value.trim()
   }
   $('#pass').value=$('#repeat').value=''
   $('#editorCode').value=''
   const grant=await api('editor',body)
   session=grant.token
   timeout=setTimeout(()=>lock('Your session ended. Sign in again.'),Math.min(900000,Math.max(0,grant.until-Date.now())))
   $('.exit').href='/admin'
   await load()
   if(!ready)throw Error()
   document.body.classList.remove('locked')
  }catch{lock(activate?'Check the invitation or sign in if already activated.':'Check your email and password. Ask the owner for a reset if needed.')}
  finally{button.disabled=false}
 }
 if(result==='denied')return lock('This account does not have editorial access.')
 if(!result)return
 if(!verifier||!/^grant=[a-f0-9]{64}$/.test(result))return lock()
 $('#loginState').textContent='Checking your editorial access…'
 $('#signin').disabled=true
 try{
  const grant=await api('exchange',{code:result.slice(6),verifier})
  session=grant.token
  timeout=setTimeout(()=>lock('Session expired. Sign in again.'),900000)
  await load()
  if(!ready)throw Error()
  document.body.classList.remove('locked')
 }catch{lock('Could not verify access. Please sign in again.')}
 finally{$('#signin').disabled=false}
}

async function excerptPanel(e){
 const box=$('#excerpt')
 box.hidden=true;box.open=false;box.replaceChildren()
 const n=sections.indexOf(e.answers.department)+2
 const source=e.answers['s'+n+'q'+(n===4?4:3)]
 if(e.deleted||!owner||!source||e.answers.s7q3!=='Yes'||/^TEST ONLY/i.test(title(e))||e.internalTest)return
 try{
  const {version,chapters}=await api('featured')
  if(chosen!==e||!chapters)return
  const current=chapters[n],live=current?.id===e.id
  const action=live?'withdraw':'publish'
  const field=el('input'),consent=el('input'),label=el('label'),submit=el('button',live?'Withdraw excerpt':'Publish excerpt'),status=el('p')
  box.append(el('summary',live?'On the homepage · Manage excerpt':'Feature an excerpt'))
  if(current)box.append(el('p','Currently featured in this chapter · “'+current.excerpt+'”'))
  if(!live){
   field.maxLength=140;field.placeholder='Paste up to 140 characters from the description'
   field.setAttribute('aria-label','Exact excerpt from the description')
   consent.type='checkbox';label.append(consent,' I have permission to publish this exact excerpt on the public site. It contains no personal details.')
   box.append(el('p',source),field,label)
  }
  status.setAttribute('role','status')
  box.append(submit,status);box.hidden=false
  submit.onclick=async()=>{
   const excerpt=field.value.trim()
   if(!live&&(!consent.checked||!excerpt||!source.includes(excerpt))){
    status.textContent='Select an exact passage and confirm permission.';return
   }
   if(!confirm(live?'Withdraw this public excerpt?':(current?'Replace this chapter’s public excerpt':'Publish this passage on the public magazine')+'?\n\n'+excerpt))return
   submit.disabled=true
   try{
    await api('featured',{version,id:e.id,action,excerpt,approved:consent.checked})
    if(chosen===e){await excerptPanel(e);box.open=true;$('#review [role=status]').textContent=live?'Excerpt withdrawn.':'Excerpt published.'}
   }catch(err){status.textContent=err.message;submit.disabled=false}
  }
 }catch(err){if(chosen===e)$('#review [role=status]').textContent=err.message}
}

async function api(path,body){
 const started=epoch
 const res=await deskFetch(path,{...(body?{method:'POST',headers:{'Content-Type':'application/json','X-Voyage':'1'},body:JSON.stringify(body)}:{})})
 if(res.status===401||res.status===403){
  lock()
  throw Error('Sign in with an approved editorial account to continue.')
 }
 if(!res.ok)throw Error(res.status===409?'This changed in another session. Refresh before editing.':res.status===400?'Check the information and try again.':'Could not confirm this request. Refresh before retrying.')
 const data=await res.json()
 if(started!==epoch)throw Error('Refresh the inbox to continue.')
 return data
}
function clearPrivate(){
 epoch++
 $('#excerpt').replaceChildren()
 $('#folder').removeAttribute('href');$('#folder').hidden=true
 $('input[type=search]').value=''
 $('#section').textContent=''
 $('#message').textContent='Refresh to check your access.'
 items=[];chosen=null;ready=false;settings={};owner=false
 for(const node of document.querySelectorAll('dialog[open]'))node.close()
 for(const name of ['#entries','#members','#tabs','#review dl','#title','#credit','#size','#driveState','#pending','#identity'])$(name).replaceChildren()
 $('#secret').value='';$('#email').value='';$('#download').removeAttribute('href');$('#download').removeAttribute('download')
 document.querySelectorAll('[data-modal]').forEach(b=>b.hidden=true)
}
// Check the session again after switching accounts or returning to the desk.
for(const event of ['pointerdown','keydown','wheel','touchstart'])window.addEventListener(event,()=>{activity=Date.now()},{passive:true})
async function verifySession(){
 if(!ready)return
 const id=epoch
 try{
  if(Date.now()-activity>900000)throw Error()
  const who=await api('me')
  if(!who.reviewer||owner!==who.owner)throw Error()
 }catch{if(id===epoch)lock()}
}
setInterval(verifySession,30000)
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden)verifySession()
})
window.addEventListener('pagehide',()=>lock())
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
for(const name of sections)$('#department').append(new Option(name,name))
for(const name of labels)$('#status').append(new Option(name,name))
function showTabs(){
 const tabs=$('#tabs')
 tabs.replaceChildren()
 for(const name of ['',...labels,...(owner?['Trash']:[])]){
  const btn=el('button',name||'All')
  btn.setAttribute('aria-pressed',String(name===filter))
  btn.append(el('span',items.filter(x=>name==='Trash'?x.deleted:!x.deleted&&(!name||x.state===name)).length))
  btn.onclick=()=>{filter=name;for(const b of tabs.children)b.setAttribute('aria-pressed',String(btn===b));show()}
  tabs.append(btn)
 }
}
function show(){
 if(!ready)return
 const term=$('input[type=search]').value.trim().toLowerCase(),section=$('#department').value,order=$('#order').selectedIndex
 const matches=items.filter(e=>(filter==='Trash'?e.deleted:!e.deleted&&(!filter||filter===e.state))&&(!section||section===e.answers.department)&&[title(e),e.answers.fullName,e.answers.department,e.id].join(' ').toLowerCase().includes(term))
 matches.sort((a,b)=>order===2?title(a).localeCompare(title(b)):order===1?a.submitted.localeCompare(b.submitted):b.submitted.localeCompare(a.submitted))
 const area=$('#entries')
 area.replaceChildren()
 $('#message').textContent=matches.length+' of '+items.length+' submissions · Sri Lanka time'
 if(!matches.length)area.append(el('p',items.length?'No entries match these filters.':'New submissions will appear here.','empty'))
 for(const e of matches){
  const a=e.answers,row=el('button',null,'entry'),thumb=el('img'),name=el('span',null,'story')
  thumb.alt='';thumb.src=covers[sections.indexOf(a.department)]+'.webp';thumb.loading='lazy'
  name.append(el('small',a.department),el('strong',title(e)),el('span',a.fullName+' · '+(a.grade||a.role)))
  if(e.internalTest||title(e).startsWith('TEST ONLY'))name.prepend(el('small','System test · Exclude from publication','test'))
  const mark=el('span',e.state,'state state'+labels.indexOf(e.state))
  row.append(thumb,name,el('time',when(e.submitted)),mark)
  row.onclick=()=>inspect(e)
  area.append(row)
 }
}
function inspect(e){
 chosen=e
 $('#trash').hidden=!owner
 $('#save').hidden=$('#status').disabled=!!e.deleted
 $('#trash').textContent=e.deleted?'Restore':'Delete'
 $('#trash').onclick=async()=>{
  if(!confirm(e.deleted?'Restore this submission?':'Move this entry to owner-only Trash and withdraw its public excerpt? Drive copies remain intact.'))return
  try{await api('trash',{id:e.id,deleted:!e.deleted});await load()}catch(err){$('#review [role=status]').textContent=err.message}
 }
 $('#section').textContent=e.answers.department
 $('#title').textContent=title(e)
 $('#credit').textContent=e.answers.fullName+' · '+when(e.submitted)
 $('#download').href=remote?'#download':'/api/files/'+e.id;$('#download').download=e.name
 $('#size').textContent=e.name+' · '+bytes(e.size)
 $('#status').value=e.state;$('#review [role=status]').textContent=''
 excerptPanel(e)
 const dl=$('#review dl');dl.replaceChildren()
 if(owner){
  const archive=el('dd')
  if(e.backup){
   const link=el('a','Open archived copy')
   link.href='https://drive.google.com/drive/folders/'+encodeURIComponent(e.backup);link.target='_blank';link.rel='noopener noreferrer';archive.append(link)
  }else archive.textContent='No confirmed copy'
  dl.append(el('dt','Google Drive'),archive)
  if(e.checkFile){
   const check=el('dd','Checking the stored test attachment…')
   dl.append(el('dt','Storage check'),check)
   deskFetch('files/'+e.id,{cache:'no-store'}).then(async r=>{
    if(!r.ok||await r.text()!=='VOYAGE storage check. Do not publish.')throw Error()
    check.textContent='Verified. The downloaded test file matches the original.'
   }).catch(()=>{check.textContent='Attachment could not be verified. Refresh and retry.'})
  }
 }
 for(const [k,v] of Object.entries({...e.answers,Receipt:e.id})){
  if(/^s[2-6]q2$/.test(k))continue
  dl.append(el('dt',e.labels[k]||k),el('dd',v||'—'))
 }
 $('#review').showModal();$('.reviewBody').scrollTop=0
}
$('#save').onclick=async()=>{
 const e=chosen,btn=$('#save'),msg=$('#review [role=status]')
 btn.disabled=true;msg.textContent='Saving…'
 try{
  const v=await api('review',{id:e.id,status:$('#status').value,version:e.version})
  e.state=v.status;e.version=v.version;showTabs();show()
  if(e===chosen)msg.textContent='Saved for the review team.'
 }catch(error){msg.textContent=error.message;$('#message').textContent=error.message}finally{btn.disabled=false}
}
async function load(){
 clearPrivate()
 $('#refresh').disabled=true;$('#message').textContent='Loading submissions…'
 try{
  let cursor='',next=[]
  do{
   const batch=await api('inbox?cursor='+encodeURIComponent(cursor))
   next.push(...batch.entries);cursor=batch.cursor;owner=batch.owner;secondary=batch.secondary
  }while(cursor)
  items=next;ready=true
  $('#identity').textContent=secondary?'Co-owner · Private inbox':owner?'Owner · Private inbox':'Reviewer · Private inbox'
  document.querySelectorAll('[data-modal]').forEach(b=>b.hidden=!owner||(secondary&&b.dataset.modal==="drive"))
  showTabs();show()
 }catch(e){clearPrivate();$('#message').textContent=e.message}finally{$('#refresh').disabled=false}
}
async function team(action,email){
 if(!confirm(action==='add'?'Give '+email+' access to all submissions and attachments, including existing entries?':'Remove access for '+email+'?'))return
 const msg=$('#team [role=status]')
 try{
  const result=await api('team',{action,email})
  settings.members=result.members;settings.owners=result.owners
  $('#email').value=''
  members()
  msg.textContent=action==='add'?'Access granted. Share the inbox link privately.':'Access removed.'
 }catch(e){msg.textContent=e.message;$('#message').textContent=e.message}
}
function clearCode(){$('#issued').value='';$('#issue').hidden=true}
$('#team').onclose=clearCode
function members(){
 clearCode()
 const wrap=$('#members');wrap.replaceChildren()
 if(!settings.members.length)wrap.append(el('p','Only you have access.'))
 for(const address of settings.members){
  const line=el('div',null,'line'),remove=el('button','Remove')
  remove.onclick=()=>team('remove',address)
  const issue=el('button','Issue / reset invitation')
  const elevated=settings.owners?.includes(address)
  if(elevated&&settings.secondary){wrap.append(el('p',address+' · Co-owner'));continue}
  const role=el('select')
  role.setAttribute('aria-label','Invitation role for '+address)
  role.add(new Option('Reviewer','reviewer'))
  if(!settings.secondary)role.add(new Option('Co-owner','owner'))
  role.value=elevated?'owner':'reviewer'
  issue.onclick=async()=>{
   const coowner=role.value==='owner'
   if(!confirm('Issue a seven-day '+role.value+' activation code for '+address+'? This immediately revokes any existing password, code and sessions.'))return
   clearCode()
   try{
    const data=await api('editor-key',{email:address,coowner})
    if(!$('#team').open)return
    $('#issued').value=data.key;$('#issue').hidden=false;$('#issued').select()
   }catch(err){$('#team [role=status]').textContent=err.message}
  }
  line.append(el('span',address+(elevated?' · Co-owner':'')),role,issue,remove);wrap.append(line)
 }
}
$('#team form').onsubmit=e=>{e.preventDefault();team('add',$('#email').value.trim())}
function updateDrive(){
 const count=items.filter(e=>e.backup).length
 $('#folder').hidden=!settings.folder
 if(!settings.folder)$('#folder').removeAttribute('href')
 else $('#folder').href='https://drive.google.com/drive/folders/'+settings.folder
 $('#driveState').textContent=!settings.enabled?'Automatic backup is off.':settings.last?'Last check · '+when(settings.last)+' Sri Lanka time':'Waiting for the first Google check.'
 $('#pending').textContent=count+' of '+items.length+' copies confirmed as of the last inbox refresh.'
 $('#enable').textContent=settings.enabled?'Replace private key':'Generate private key'
 $('#disconnect').hidden=!settings.enabled
}
async function control(action){
 const msg=$('#drive [role=status]')
 if(!confirm(action==='enable'?'Create a new private key with access to all pending submissions and future uploads? Any previous key will stop working.':'Stop future backups? Existing copies will remain in Drive.'))return
 try{
  const {key}=await api('drive',{action})
  settings.enabled=!!key;settings.last=null;settings.folder=null
  $('#secret').value=key;$('#secretBox').hidden=!key
  updateDrive()
  msg.textContent=key?'Copy your key before closing this panel.':'Key revoked. Run uninstall in Apps Script to remove its timer.'
 }catch(e){msg.textContent=e.message;$('#message').textContent=e.message}
}
$('#disconnect').onclick=()=>control('disconnect')
$('#enable').onclick=()=>control('enable')
$('#drive').onclose=()=>{$('#secret').value='';$('#secretBox').hidden=true}
async function copy(where,value){
 const msg=$(where+' [role=status]')
 try{await navigator.clipboard.writeText(value);msg.textContent='Copied.'}catch{msg.textContent='Clipboard unavailable. Select and copy manually.'}
}
$('#share').onclick=()=>copy('#team','https://voyage2027.vercel.app/admin')
$('#copyKey').onclick=()=>copy('#drive',$('#secret').value)
$('#script').onclick=async()=>{
 try{
  const r=remote?await deskFetch('script'):await fetch('/admin.backup.txt',{cache:'no-store'})
  if(!r.ok||!r.headers.get('content-type').startsWith('text/plain'))throw Error()
  await copy('#drive',await r.text())
 }catch{$('#drive [role=status]').textContent='Cannot load the script. Refresh and retry.'}
}
document.querySelectorAll('[data-modal]').forEach(b=>b.onclick=async()=>{
 const dialog=$('#'+b.dataset.modal)
 b.disabled=true
 try{
  settings=await api('settings')
  members();updateDrive();dialog.querySelector('[role=status]').textContent=''
  if(!document.querySelector('dialog[open]'))dialog.showModal()
 }catch(e){$('#message').textContent=e.message}finally{b.disabled=false}
})
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close())
$('input[type=search]').oninput=show
$('#department').onchange=$('#order').onchange=show
$('#refresh').onclick=load
if(remote)connectDesk();else load()
