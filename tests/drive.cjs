const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs')
const hash=email=>require('node:crypto').createHash('sha256').update(email).digest()
const input=fs.readFileSync('web/admin.backup.txt','utf8').replace(/const OWNER_HASH='.*'/,"const OWNER_HASH='"+hash('owner@example.org').toString('hex')+"'")
let account='owner@example.org'
const Session={getEffectiveUser:()=>({getEmail:()=>account})}
const Utilities={DigestAlgorithm:{},Charset:{},computeDigest:(_,email)=>Array.from(hash(email))}
let ack=0,uploaded=0,held=false,shared=false
const properties=new Map([['VOYAGE_KEY','a'.repeat(72)]])
const settings={getProperty:k=>properties.get(k),setProperty:(k,v)=>properties.set(k,v),deleteProperty:k=>properties.delete(k)}
const root={getOwner:()=>({getEmail:()=>"owner@example.org"}),isTrashed:()=>false,getSharingAccess:()=>shared?'public':'private',getViewers:()=>[],getEditors:()=>[],getId:()=>'folder012345',getFoldersByName:()=>({hasNext:()=>false}),createFolder:()=>root,getFilesByName:key=>({hasNext:()=>fileNames.has(key)}),createFile:name=>fileNames.add(name)}
const fileNames=new Set(),entry={id:'1'.repeat(64),size:4194304+1,answers:{department:'Artwork'},name:'photo.png',labels:{},submitted:'2027-01-01'}
const tools={Session,Utilities,PropertiesService:{getScriptProperties:()=>settings},DriveApp:{createFolder:()=>root,Access:{PRIVATE:'private'},getFolderById:()=>root,getFileById:()=>({getSize:()=>uploaded})},MimeType:{PLAIN_TEXT:'text/plain'},ScriptApp:{getOAuthToken:()=>'test'},LockService:{getScriptLock:()=>({tryLock:()=>held=true,releaseLock:()=>held=false})},console,UrlFetchApp:{fetch:(url,args)=>{
 assert.equal(args.followRedirects,false)
 if(url.startsWith('https://www.googleapis.com/')){
  assert.equal(args.headers.Authorization,'Bearer test')
  if(args.method==='post')return {getResponseCode:()=>200,getHeaders:()=>({Location:'https://www.googleapis.com/upload/drive/v3/files?session=test'})}
  uploaded+=args.payload.length
  return {getResponseCode:()=>uploaded<entry.size?308:200,getHeaders:()=>({Range:'bytes=0-'+(uploaded-1)}),getContentText:()=>'{"id":"file"}'}
 }
 assert.equal(args.headers['X-Voyage-Folder'],'folder012345')
 assert.equal(args.headers['X-Voyage-Archive'],'a'.repeat(72))
 if(url.includes('/confirm/')){assert.equal(JSON.parse(args.payload).bytes,entry.size);ack++}
 return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({entries:ack?[]:[entry]}),getBlob:()=>({getBytes:()=>Buffer.alloc(uploaded?1:4194304)})}
}}}
vm.runInNewContext(input,tools)
assert.throws(()=>tools.voyage_(),/install/)
assert.throws(()=>tools.voyage_('queue'),/install/)
account='former@example.org'
assert.throws(()=>tools.archiveRoot(true),/inbox owner/)
account='owner@example.org'
tools.archiveRoot(true)
properties.set('VOYAGE_KEY','invalid')
assert.throws(()=>tools.voyage_('queue'),/Invalid VOYAGE_KEY/)
properties.set('VOYAGE_KEY','a'.repeat(72))
tools.archiveVoyage();tools.archiveVoyage()
assert.equal(ack,1);assert.equal(uploaded,entry.size);assert(!held)
shared=true;assert.throws(()=>tools.archiveVoyage(),/private/)
console.log('Drive script simulation passed, including resumable chunks, private folder and acknowledgement')
