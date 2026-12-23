const {JSDOM}=require('jsdom'),fs=require('fs'),assert=require('assert')
async function run(date=null,compact=false){
 const dom=new JSDOM(fs.readFileSync('web/submissions.html','utf8'),{runScripts:'outside-only',url:'https://test.invalid'})
 const w=dom.window,d=w.document,q=s=>d.querySelector(s),qa=s=>[...d.querySelectorAll(s)]
 w.matchMedia=()=>({matches:compact});w.scrollTo=opts=>w.scrollY=opts.top||0;w.HTMLElement.prototype.scrollIntoView=()=>{};w.requestAnimationFrame=f=>f()
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
 w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))}
 w.TextEncoder=TextEncoder
 w.fetch=async url=>({ok:true,json:async()=>url==='/api/me'?{owner:false}:url==='/api/upload-ticket'?{ticket:'sample'}:{receipt:'ok'}})
 w.eval(fs.readFileSync('web/submissions.js','utf8').replace('const deadline=null','const deadline='+JSON.stringify(date)))
 if(date){console.log(q('#clock').textContent);assert(date.startsWith('2020')?q('#clock').textContent==='Submissions closed':q('#clock').textContent.includes('d '));dom.window.close();return}
 await new Promise(r=>setImmediate(r))
 function step(){q('#advance').click();assert(!q('#error')?.textContent,q('#error')?.textContent)}
 for(let i=0;i<5;i++){
 q('#guideLink').click();assert(q('#guideFoot').hidden);q('#dismiss').click()
 q('#demoLink').click();assert(q('#guide').open);assert.equal(qa('#guideBody section').length,9)
 assert(q('#begin').disabled);q('#begin').click();assert(!q('#entry'));q('#dismiss').click();assert(!q('#entry'))
 q('#demoLink').click();q('#ack').click();q('#begin').click();assert(!q('#guide').open)
 q('#rules').click();assert(q('#guideFoot').hidden);q('#dismiss').click()
 q('[name=email]').value='test@example.org';q('[name=fullName]').value='Sample';q('[name=confirmEmail]').click()
 const student=i%2===0
 qa('[name=role]')[student?0:1].click()
 assert.equal(q('#student').disabled,!student)
 if(student){q('[name=grade]').value=5;assert(!q('[name=grade]').checkValidity());q('[name=grade]').value='Grade 6';q('[name=className]').value='A'}
 step();q('[name=department]').selectedIndex=i+1;q('[name=department]').dispatchEvent(new w.Event('change',{bubbles:true}));step()
 for(let n=0;n<2;n++){
 const panel=q('.steps section:not([hidden])')
 if(n===1)assert(q('#entry h1').textContent==='Final Confirmation')
 for(let f of panel.querySelectorAll('input,textarea,select')){
 if(f.tagName==='SELECT')f.selectedIndex=1;else if(f.type==='radio'){if(!q('[name='+f.name+']:checked'))f.click()}
 else if(f.type==='checkbox')f.click()
 else if(f.type==='file'){const file=new w.File(['sample'],'sample.png',{type:'image/png'});const impl=require('jsdom/lib/jsdom/living/generated/utils.js').implForWrapper;impl(f.files).push(impl(file));f.dispatchEvent(new w.Event('change',{bubbles:true}));assert(f.checkValidity())}
 else f.value='Sample'
 }
 step()
 }
 q('#advance').click();await new Promise(r=>setImmediate(r))
 assert.equal(q('#entry code')?.textContent,'ok',q('#error')?.textContent);q('#entry button').click(); console.log('OK',i,compact)
 }
 dom.window.close()
}
run();run(null,true)
