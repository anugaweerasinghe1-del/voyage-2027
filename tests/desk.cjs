// Run locally with jsdom available. No visitor data or network requests.
const {JSDOM}=require('jsdom'),fs=require('node:fs'),assert=require('node:assert/strict')
const tick=()=>new Promise(r=>setImmediate(r))
async function test(owner){
 const dom=new JSDOM(fs.readFileSync('web/admin.html','utf8'),{runScripts:'outside-only',url:'https://example.invalid/admin.html'})
 const w=dom.window,d=w.document,q=s=>d.querySelector(s)
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
 w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))}
 w.confirm=()=>true
 const errors=[]
 w.addEventListener('error',e=>errors.push(e.message))
 const members=[]
 const entries=['Artwork','Creative Pursuits'].map((department,i)=>({id:String(i).repeat(64),answers:{department,role:'Teacher',s4q2:'Study '+i,fullName:'<b>Test</b>'},labels:{},size:148,name:'study.png',state:'New',version:0,submitted:'2027-01-02T08:45:00Z'}))
 w.fetch=async(path,opt)=>{
  const payload=opt.body&&JSON.parse(opt.body)
  const r=path.startsWith('/api/inbox')?{entries,owner}:path==='/api/review'?{status:payload.status,version:1}:path==='/api/team'?{members:payload.action==='add'?[payload.email]:[]}:path==='/api/settings'?{folder:'123456',enabled:false,members}:{key:'test-key'}
  return {ok:true,json:async()=>r}
 }
 w.eval(fs.readFileSync('web/admin.js','utf8'))
 await tick()
 assert.equal(d.querySelectorAll('.entry').length,2)
 assert.equal(q('[data-modal=team]').hidden,!owner)
 assert(!q('.story b'))
 const input=q('.search input')
 input.value='Study 1';input.oninput()
 assert.equal(d.querySelectorAll('.entry').length,1)
 q('.entry').click();assert(q('#review').open);assert.equal(q('#title').textContent,'Study 1')
 assert.equal(q('#download').download,'study.png')
 q('#status').value='Reviewed';q('#save').click();await tick()
 assert.equal(q('.state').textContent,'Reviewed')
 q('#review [data-close]').click();assert(!q('#review').open)
 q('#tabs button:nth-child(2)').click();assert(q('.empty'))
 if(owner){
  q('[data-modal=team]').click();await tick()
  q('#email').value='review@example.org';q('#add').click();await tick();assert(q('#members button'))
  q('#members button:last-child').click();await tick();assert(!q('#members button'))
  q('#team [data-close]').click();q('[data-modal=drive]').click();await tick()
  q('#enable').click();await tick();assert.equal(q('#secret').value,'test-key')
  q('#drive [data-close]').click();assert.equal(q('#secret').value,'')
 }
 assert.deepEqual(errors,[])
 w.close()
}
test(true).then(()=>test(false)).then(()=>console.log('Owner and reviewer UI tests passed'))
