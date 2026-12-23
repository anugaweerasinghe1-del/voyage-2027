const clamp=x=>Math.max(0,Math.min(1,x))
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s)),page=$('#page')
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const chapters=[
 ['School Events','Celebrate the moments, achievements and experiences that define life at Springfield College.','09','curtain'],
 ['Around the World','Explore global events, cultures, discoveries and perspectives beyond our immediate surroundings.','22','range'],
 ['Creative Expressions','Discover original poetry, short stories and imaginative writing.','23','ink'],
 ['Artwork','Celebrate visual creativity, artistic experimentation and original artwork.','24','art'],
 ['Creative Pursuits','Meet remarkable individuals through interviews, personal experiences and creative journeys.','25','tools'],
 ['Beyond the Horizon','Explore science, technology, innovation and ideas that could shape the future.','43','orbit']
].map(([name,text,cover,bg],i)=>({name,text,cover:cover+'.webp',image:bg+'.webp',no:'0'+(i+1)}))
// Justify both halves to the title edges without stretching the glyphs.
for(const line of document.querySelectorAll('.legend>span')){
 const letters=Array.from(line.textContent,ch=>{
  const letter=document.createElement('i')
  letter.textContent=ch===' '?'\u00a0':ch
  return letter
 })
 line.replaceChildren(...letters)
}
const stage=$('#stage'),hero=$('.hero'),gallery=$('#explore')
const simple=matchMedia('(max-width:920px),(orientation:portrait),(prefers-reduced-motion:reduce),(max-height:560px)')
chapters.forEach(({name,no,cover,text,image},i)=>{
 const link='<a href="#chapter-'+no+'" aria-label="'+name+'">'+no
 $('#rail').insertAdjacentHTML('beforeend',link+'</a>')
 $('#list').insertAdjacentHTML('beforeend','<a href="#chapter-'+no+'"><small>'+no+'</small><span>'+name+'</span><i>↗</i></a>')
})
const rail=all('#rail a')
// Transcribed from the six VOYAGE department covers.
const topics=[
 ['Literacy Day','Interspringfield Football & Netball Tournament','Interhouse Swimming Tournament','Annual Production','Interhouse Badminton Tournament','Christmas Carols'],
 ['World News','Global Issues','Science & Technology','Business & Entrepreneurship'],
 ['Poems','Short Stories','Essays','Creative Writing'],
 ['Pencil Sketches','Paintings & Drawings','Digital Artwork & Illustrations','Photography','Abstract & Creative Artwork'],
 ['Student-led Projects and Innovations','Entrepreneurship and Business Ideas','Personal Achievements','Hobbies, Talents and Creative Initiatives','Interviews'],
 ['Future and Technology','Innovation','Career and Aspirations','Environment & Sustainability']
]
stage.innerHTML='<div class="plates" aria-hidden="true"></div><div class="artwork" aria-hidden="true"><svg viewBox="-275 -275 550 550"></svg></div><div class="question"><div aria-live="polite"><small></small><h2></h2></div><button id="shuffle"><span>Next topic</span><small></small><svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div><nav class="dial" aria-label="Change chapter"><button aria-label="Previous chapter">←</button><span></span><button aria-label="Next chapter">→</button></nav>'
const phoneSize=matchMedia('(max-width:700px)')
const scenery=c=>phoneSize.matches&&c.image==='range.webp'?'range-small.webp':c.image
const plates=chapters.map(c=>{
 const img=document.createElement('img'); img.fetchPriority='low'; img.decoding='async'; img.alt='';$('.plates').append(img);return img
})
let selected=0,variant=0
const art=$('.artwork svg')
const archive=document.createElement('div')
archive.className='archive'
stage.append(archive)
function geometry(j,variant,samples,step=1){
 const paths=[]
 for(let k=0;k<66;k+=step){
  const u=k/65, a=u*Math.PI, v=variant*.32
  const path=new Float32Array((samples+1)*2)
  for(let m=0;m<=samples;m++){
   const t=m*2*Math.PI/samples,cos=Math.cos,sin=Math.sin
   const r=160+36*sin((3+variant)*t+2*a)+18*cos(5*t-a)
   let x,y
   switch(j){
    case 0:x=(60+160*u)*cos(t);y=(210-132*u)*sin(t);break
    case 1:x=205*cos(t)*cos(a);y=205*sin(t);break
    case 2:x=195*sin(t+a*.6);y=122*sin(2*t+v)+66*cos(t+a);break
    case 3:x=r*cos(t);y=r*sin(t);break
    case 4:x=(156+52*cos(3*t+a*2))*cos(2*t);y=(156+52*cos(3*t+a*2))*sin(2*t);break
    case 5:x=220*cos(t);y=(28+74*u)*sin(t)+65*cos(a);break
   }
   path[2*m]=x;path[2*m+1]=y
  }
  const angle=[u*148,-23,16,20*u,0,-28][j]+variant*24
  paths.push({path,angle,u})
 }
 return paths
}
function compose(j,scrub=false){
 const pages=[[10],[12,14],[16],[18],[],[20]][variant]
 const event=j===0&&pages?.length
 stage.classList.toggle('event',!!event)
 stage.dataset.chapter=chapters[j].no
 archive.replaceChildren()
 if(event)for(const page of pages){
  const card=document.createElement('button')
  const photo=new Image()
  photo.fetchPriority='low'
  photo.src=page+'.webp'
  photo.alt=page===12?'Interspringfield Football Tournament':page===14?'Interspringfield Netball Tournament':topics[0][variant]
  card.append(photo)
  card.onclick=()=>window.openMagazine(page,card)
  archive.append(card)
 }

 const c=chapters[j]
 selected=j
 window.renderExcerpt?.()
 if(!scrub&&window.sceneChange)window.sceneChange(j)
 if(!plates[j].hasAttribute('src'))plates[j].src=scenery(c)
 plates.forEach((plate,i)=>plate.classList.toggle('show',i===j))
 $('#shuffle small').textContent=(variant+1)+' / '+topics[j].length
 $('.question small').textContent=c.no+'　/　'+c.name
 $('.question h2').textContent=topics[j][variant]
 $('.dial span').textContent=c.no+' / 06'
 const ink=['#ff9472','#8fdcff','#dec2ff','#fb96bd','#f8ce80','#74efe1'][j]
 stage.style.setProperty('--ink',ink)
 if(event&&window.IntersectionObserver){art.replaceChildren();return}
 const lines=[], samples=innerWidth<800||navigator.hardwareConcurrency<=4?84:144
 for(const {path,angle,u} of geometry(j,variant,samples)){
  const points=[]
  for(let k=0;k<path.length;k+=2)points.push(path[k].toFixed(1)+','+path[k+1].toFixed(1))
  lines.push('<path transform="rotate('+angle+')" opacity="'+(.32+.52*u)+'" d="M'+points.join('L')+'Z"/>')
 }
 // The rings share a point count, so each can travel along a continuous path.
 const before=Array.from(art.children)
 const morph=!scrub&&before.length===lines.length&&art.dataset.samples===String(samples)
  &&!matchMedia('(prefers-reduced-motion:reduce)').matches&&!navigator.connection?.saveData
 art.innerHTML=lines.join('')
 art.dataset.samples=String(samples)
 if(morph)Array.from(art.children).forEach((node,i)=>{
  const prev=before[i]
  const spin=p=>p.getAttribute('transform').slice(7,-1)
  for(const key of ['d','transform']){
   const path=key==='d'
   const tween=document.createElementNS(art.namespaceURI,path?'animate':'animateTransform')
   if(typeof tween.beginElement!=='function')return
   if(!path)tween.setAttribute('type','rotate')
   tween.setAttribute('attributeName',key)
   tween.setAttribute('from',path?prev.getAttribute(key):spin(prev))
   tween.setAttribute('to',path?node.getAttribute(key):spin(node))
   tween.setAttribute('dur',(.68+i*.003)+'s')
   tween.setAttribute('calcMode','spline')
   tween.setAttribute('keySplines','0.22 0.76 0.23 1')
   tween.setAttribute('begin','indefinite')
   node.append(tween);tween.beginElement()
   tween.addEventListener('endEvent',()=>tween.remove(),{once:true})
  }
 })
 if(!scrub&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&art.animate){
  if(!morph)art.animate([{opacity:.15,transform:'scale(.78) rotate(-22deg)'},{opacity:1,transform:'none'}],{duration:950,easing:'cubic-bezier(.18,.78,.22,1)'})
  $('.question h2').animate([{clipPath:'inset(100% 0 0)',transform:'translateY(22px)'},{clipPath:'inset(0)',transform:'none'}],{duration:600,easing:'cubic-bezier(.2,.75,.25,1)'})
 }
}
compose(0)
$('#shuffle').onclick=()=>{window.settleClimb?.();variant=(variant+1)%topics[selected].length;compose(selected)}
function turn(delta){
 const j=(selected+delta+6)%6
 history.replaceState(null,'','#chapter-'+chapters[j].no)
 if(window.climbTo?.(j))return
 variant=0;compose(j);schedule()
}
$('.dial button:first-child').onclick=()=>turn(-1)
$('.dial button:last-child').onclick=()=>turn(1)
stage.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();turn(e.key==='ArrowRight'?1:-1)}}
// Contours are generated once. Only the stroke length and plane move during scroll.
const charts=all('.chart')
for(const [index,svg] of charts.entries()){
 for(let n=0;n<22;n++){
  const path=document.createElementNS('http://www.w3.org/2000/svg','path')
  const points=[]
  for(let k=0;k<=160;k++){
   const t=k*Math.PI/80
   const r=185+n*27+46*Math.cos(3*t+n*.031)+28*Math.sin(5*t+n*.08)+10*Math.cos(9*t)
   points.push([(index?720:1040)+1.32*r*Math.cos(t),460+.79*r*Math.sin(t)].map(Math.round).join(','))
  }
  path.setAttribute('d','M'+points.join('L')+'Z')
  path.setAttribute('pathLength','1')
  path.setAttribute('stroke-opacity',n%5===0?'.46':'.19')
  svg.append(path)
 }
}
const deck=$('#deck'),leaves=[],links=all('#list a')
const backgrounds=chapters.map(c=>{
 const layer=document.createElement('div')

 $('.screen').append(layer)
 return layer
})
let activeCover=0,swiped=false,visible=false
// Paint the current projection and warm the next. Leave future plates off the network.
function prepareBackdrop(index){
 const layer=backgrounds[index]
 if(!layer.style.backgroundImage)layer.style.backgroundImage='url("'+scenery(chapters[index])+'")'
}
function flip(to){
 activeCover=(to+6)%6
 
 prepareBackdrop(activeCover)
 if(visible)prepareBackdrop((activeCover+1)%6)
 backgrounds.forEach((el,i)=>el.classList.toggle('projected',i===activeCover))
 leaves.forEach((leaf,k)=>{
  const offset=(k-activeCover+9)%6-3
  const d=Math.abs(offset)
  leaf.style.setProperty('--distance',d)
  leaf.style.setProperty('--side',offset)
  leaf.style.zIndex=5-d
  leaf.style.opacity=[1,.68,.28,0][d]
  leaf.style.pointerEvents=d===3?'none':'auto'
  leaf.tabIndex=d===0?0:-1
  leaf.ariaLabel=(d?'Select ':'Enlarge ')+chapters[k].name+' cover'
  links[k].classList.toggle('chosen',!d);if(!d)links[k].setAttribute('aria-current','true');else links[k].removeAttribute('aria-current')
 })
 const c=chapters[activeCover]
 deck.style.setProperty('--light',['#de8670','#74baff','#bea7f0','#f198b0','#f7b85e','#72e8d3'][activeCover])
 deck.dataset.frame=c.no
 $('#about').dataset.chapter=c.no
 $('#editionName').textContent=c.name
 $('#editionInfo').textContent=c.text
 $('#openPrompt').href='#chapter-'+c.no
 $('#counter').textContent=c.no+' / 06'
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches&&deck.animate){
  const ease='cubic-bezier(.18,.8,.2,1)'
  for(const el of [$('#editionName'),$('#editionInfo')]){
   el.getAnimations().forEach(a=>a.cancel())
   el.animate([{clipPath:'inset(0 0 95% 0)',transform:'translateY(14px)'},{clipPath:'inset(0 0 -15% 0)',transform:'translateY(0)'}],{duration:430,easing:ease})
  }
 }
}
chapters.forEach((c,k)=>{
 const b=document.createElement('button')
 b.innerHTML='<img fetchpriority="low" decoding="async" width="376" height="532" draggable="false" src="'+c.cover+'" alt="'+c.name+'">'
 b.onclick=()=>{
  if(swiped)return
  if(activeCover!==k)return flip(k)
  window.openMagazine(parseInt(c.cover),b)
 }
 deck.append(b);leaves.push(b)
 links[k].onclick=e=>{e.preventDefault();e.stopPropagation();flip(k)}
 links[k].ariaLabel=c.name
 links[k].textContent=c.no
})
$('#prevCover').onclick=()=>flip(activeCover-1)
$('#nextCover').onclick=()=>flip(activeCover+1)
$('#about').onkeydown=e=>{
 if(!['ArrowRight','ArrowLeft'].includes(e.key))return
 e.preventDefault();flip(activeCover+(e.key==='ArrowRight'?1:-1));leaves[activeCover].focus({preventScroll:true})
}
// Keep native vertical panning. Claim only deliberate horizontal drags.
let from,dragFrame=0,dragX=0
function settle(){
 if(dragFrame)cancelAnimationFrame(dragFrame)
 dragFrame=0;from=null
 deck.classList.remove('dragging')
 deck.style.removeProperty('--pull')
}
deck.onpointerdown=e=>{
 if(e.isPrimary===false||e.button!==0)return
 from={x:e.clientX,y:e.clientY,id:e.pointerId}
 swiped=false
}
deck.onpointermove=e=>{
 if(!from||e.pointerId!==from.id)return
 const dx=e.clientX-from.x,dy=e.clientY-from.y
 if(!swiped){
  if(Math.abs(dy)>9&&Math.abs(dy)>Math.abs(dx))return settle()
  if(Math.abs(dx)<10||Math.abs(dx)<Math.abs(dy)*1.3)return
  swiped=true
  stopCycle()
  if(deck.hasPointerCapture?.(e.pointerId)===false)deck.setPointerCapture(e.pointerId)
  deck.classList.add('dragging')
 }
 dragX=54*Math.tanh(dx/90)
 if(!dragFrame)dragFrame=requestAnimationFrame(()=>{
  dragFrame=0;deck.style.setProperty('--pull',dragX.toFixed(2)+'px')
 })
}
deck.onpointercancel=settle
deck.onlostpointercapture=e=>{if(e.target===deck)settle()}
deck.onpointerup=e=>{
 if(!from||e.pointerId!==from.id)return
 const dx=e.clientX-from.x
 if(Math.abs(dx)>32&&Math.abs(dx)>Math.abs(e.clientY-from.y)*1.25){
  swiped=true;stopCycle();flip(activeCover+(dx<0?1:-1))
 }
 settle()
 if(swiped)setTimeout(()=>swiped=false,300)
}
flip(0)
const motionPref=matchMedia('(prefers-reduced-motion:reduce)')
const play=$('#playback')
let enabled=!motionPref.matches,loop=0
function cycleFrame(){
 if(!enabled||document.hidden||!visible||$('dialog').open)return
 flip(activeCover+1)
 loop=setTimeout(cycleFrame,2000)
}
function syncCycle(){
 if(loop)clearTimeout(loop)
 loop=0
 $('#about').classList.toggle('still',!enabled)
 play.textContent=enabled?'Ⅱ':'▷'
 play.setAttribute('aria-label',enabled?'Pause covers':'Play covers')
 $('#caption').setAttribute('aria-live',enabled?'off':'polite')
 if(enabled&&visible&&!document.hidden&&!$('dialog').open){
  loop=setTimeout(cycleFrame,2000)
 }
}
function stopCycle(){enabled=false;syncCycle()}
play.onclick=()=>{enabled=!enabled;syncCycle()}
document.getElementById("openPrompt").addEventListener('pointerdown',stopCycle)
$('#about').addEventListener('click',e=>{if(e.isTrusted&&!play.contains(e.target)&&e.target.closest('button,a'))stopCycle()},true)
$('#about').addEventListener('focusin',e=>{if(e.target!==play&&e.target.matches(':focus-visible'))stopCycle()})
$('#about').addEventListener('keydown',e=>{if(e.target!==play)stopCycle()})
motionPref.onchange=()=>{
 if(motionPref.matches){
  stopCycle()
  document.querySelectorAll('#deck button,#caption h3,#caption p,#stage .question,#stage .artwork svg,.portalShot,#about .screen').forEach(el=>el.getAnimations?.().forEach(a=>a.cancel()))
 }
}
document.addEventListener('visibilitychange',syncCycle)
$('dialog').addEventListener('close',syncCycle)
if(window.IntersectionObserver)new IntersectionObserver(([entry])=>{
 const inView=entry.intersectionRatio>=.25
 if(inView)prepareBackdrop((activeCover+1)%6)
 if(inView&&!visible&&!motionPref.matches&&deck.animate){
  for(const leaf of leaves){
   const n=Number(leaf.style.getPropertyValue('--side'))
   leaf.animate([{translate:'calc(-50% - '+(n*54)+'%) 6%',scale:'.87',clipPath:'inset(42% 0)'},{translate:'-50% 0',scale:'1',clipPath:'inset(0)'}],{duration:530+58*Math.abs(n),easing:'cubic-bezier(.18,.85,.22,1)'})
  }
 }
 visible=inView;syncCycle()
},{threshold:[0,.25]}).observe(deck)
syncCycle()
const smooth=t=>{t=clamp(t);return t*t*t*(10+t*(-15+6*t))}
// Retire animated sky layers when the opening has scrolled away.
if(window.IntersectionObserver)new IntersectionObserver(([v])=>{
 hero.classList.toggle('offscreen',!v.isIntersecting)
}).observe($('.mist'))
let x=0,y=0,tx=0,ty=0,pending=false,progress=0,lastTime=0
const metrics=()=>({about:$('#about').offsetTop,end:$('#home').offsetHeight-hero.offsetHeight,start:gallery.offsetTop,span:gallery.offsetHeight-stage.offsetHeight})
let bounds=metrics()
function draw(now=performance.now(),snap=false){
 pending=false
 const top=scrollY,h=innerHeight,{start:g,span,end}=bounds
 const target=simple.matches?0:clamp(top/Math.max(1,end))
 const mix=snap||simple.matches?1:1-Math.exp(-Math.min(60,Math.max(1,now-lastTime))/68)
 lastTime=now
 progress+=(target-progress)*mix;x+=(tx-x)*mix;y+=(ty-y)*mix
 if(Math.abs(target-progress)<.00015)progress=target
 if(progress!==target||Math.abs(x-tx)+Math.abs(y-ty)>.015)schedule()
 if(snap||(!simple.matches&&top<=end+h+10)||progress!==target||(!simple.matches&&!$('#weather').inert)){
 const p=progress,fade=smooth((p-.38)/.51),word=1-smooth((p-.04)/.34),shift=smooth((p-.03)/.89)
 hero.style.setProperty('--story-visible',p>.38?'visible':'hidden')
 const vars={dusk:smooth((p-.12)/.64),shadeDepth:shift,x:x+'px',y:y+'px',sky:-6*shift+'%',lift:19*shift+'vh',walk:'calc('+(-1.6*x)+'px + '+23*shift+'vw)',zoom:1+.075*shift,shade:-5*shift+'%',word,reveal:fade,rise:(1-fade)*10+'vh'}
 for(const k in vars)hero.style.setProperty('--'+k,vars[k])
 charts[0].style.strokeDashoffset=1-.97*smooth(p*1.18)
 charts[0].style.transform='translate3d('+(-shift*7)+'%,0,0)'
 charts[1].style.strokeDashoffset=1-smooth((top-g-span)/h)
 $('#intro').inert=!simple.matches&&p<.42
 $('.mouse').inert=!simple.matches&&p>.45
 $('#weather').inert=!simple.matches&&p>.45
 }
 const inSpread=top>=g-h*.65&&top<g+gallery.offsetHeight-h*.5
 if(window.paintClimb)window.paintClimb(top,g,span)
 if(inSpread||snap)stage.style.setProperty('--spin',simple.matches?'0deg':(top-g)/h*36+'deg')
 rail.forEach((link,j)=>{if(inSpread&&j===selected)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current')})
 const active=top+h*.45>=g?2:top+h*.45>=bounds.about?1:0
 all('#nav a').forEach((el,j)=>{if(active===j)el.setAttribute('aria-current','location');else el.removeAttribute('aria-current')})
}
function schedule(){if(!pending){pending=true;requestAnimationFrame(draw)}}
addEventListener('scroll',schedule,{passive:true});function resize(){bounds=metrics();draw(performance.now(),true)}
if(window.ResizeObserver){
 const ro=new ResizeObserver(resize)
 for(const el of [$('#home'),$('#about'),$('#release'),stage])ro.observe(el)
}
;addEventListener('resize',resize);simple.onchange=resize
addEventListener('pointermove',e=>{if(!simple.matches&&scrollY<$('#home').offsetHeight){tx=(e.clientX/innerWidth-.5)*10;ty=(e.clientY/innerHeight-.5)*11;schedule()}})
function jump(hash,instant=false){
 const j=chapters.findIndex(c=>'#chapter-'+c.no===hash)
 if(j>=0&&window.climbTo?.(j))return
 if(j>=0){variant=0;compose(j)}
 const dest=j>=0?gallery:document.getElementById(hash.slice(1))
 if(!dest)return
 if(hash==="#home"){scrollTo({top:0,behavior:instant||simple.matches?"instant":"smooth"});return}
 let top=dest.getBoundingClientRect().top+scrollY
 if(hash==='#intro')top=simple.matches?top:$('#home').offsetHeight-hero.offsetHeight
 if(j>=0){top=gallery.offsetTop;stage.tabIndex=-1;stage.focus({preventScroll:true})}
 if(hash==='#intro'&&simple.matches)top-=76
 scrollTo({top,behavior:instant||simple.matches?'instant':'smooth'})
}
const menu=$('#menu')
function toggle(open){menu.setAttribute('aria-expanded',open);menu.textContent=open?'Close':'Menu'}
menu.onclick=()=>toggle(menu.getAttribute('aria-expanded')!=='true')
document.addEventListener('click',e=>{
 const link=e.target.closest('a[href^="#"]')
 if(e.target!==menu)toggle(false)
 if(!link)return
 e.preventDefault();history.pushState(null,'',link.hash)
 if(link.id==='openPrompt'&&window.enterChapter){window.enterChapter(activeCover);return}
 if(link.hash==='#about'){
  // Navigate immediately. Animate only the projection, without capturing page snapshots.
  jump('#about',true)
  draw(performance.now(),true)
  const screen=$('#about .screen')
  if(!motionPref.matches&&screen?.animate){
   screen.animate([{clipPath:'inset(43% 0)',transform:'scale(1.04)'},{clipPath:'inset(0)',transform:'none'}],{duration:460,easing:'cubic-bezier(.2,.8,.17,1)'})
  }
 }else jump(link.hash)
})
addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)})
addEventListener('popstate',()=>jump(location.hash||'#home',true))
const dialog=$('dialog')
all('[data-cover]').forEach(b=>b.onclick=()=>window.openMagazine(2,b))
resize()
if(location.hash)jump(location.hash,true)
addEventListener('load',resize)
const weather=$('#weather')
weather.onclick=()=>{
 const paused=hero.classList.toggle('still')
 weather.setAttribute('aria-pressed',String(paused))
 weather.setAttribute('aria-label',paused?'Play landscape motion':'Pause landscape motion')
 weather.firstElementChild.textContent=paused?'▷':'Ⅱ'
}
