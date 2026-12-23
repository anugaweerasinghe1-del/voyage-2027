// The print folios here are the selected public archive, in publication order.
;(()=>{
 const numbers=[2,...Array.from({length:17},(_,i)=>9+i),43]
 const reader=$('#reader'),paper=$('#paper'),book=$('#book')
 const wide=matchMedia('(min-width:800px) and (orientation:landscape)')
 let page=0,down,job=0
 const department=n=>n===2?-1:n<22?0:n===43?5:n-21
 const source=n=>n===2?'cover.webp':String(n).padStart(2,'0')+'.webp'
 const title=n=>n===2?'Springfield College campus cover':n>9&&n<22?
  topics[0][Math.floor((n-10)/2)+Number(n>=20)]+(n%2?' · article':' · opener'):chapters[department(n)].name
 const pair=i=>wide.matches&&i>=2&&i<=13
 const start=i=>pair(i)?i-i%2:i
 const count=i=>pair(i)?2:1
 const section=()=>Math.max(0,department(numbers[page]))
 function sheet(i){
  const el=document.createElement('div'),image=new Image()
  el.className='sheet';image.alt=title(numbers[i]);image.src=source(numbers[i]);image.draggable=false
  el.append(image);return el
 }
 function zoom(on){
  paper.classList.toggle('zoomed',on)
  $('#zoom').setAttribute('aria-pressed',on)
  $('#zoom').textContent=on?'Fit':'Zoom'
  paper.scrollTop=paper.scrollLeft=0
 }
 function show(i,direction=0){
  const pos=start(i),n=count(pos),seq=++job
  const incoming=Array.from({length:n},(_,k)=>sheet(pos+k))
  const outgoing=Array.from(book.querySelectorAll(':scope > .sheet:not(.oldPage)'))
  const double=outgoing.length===2&&n===2
  page=pos
  const env=page===0?'inversion.webp':scenery(chapters[section()])
  if(reader.dataset.backdrop!==env){
   reader.dataset.backdrop=env
   reader.style.setProperty('--environment','url("'+env+'")')
  }
  zoom(false)
  book.classList.toggle('spread',n===2)
  book.replaceChildren(...incoming)
  $('#before').disabled=page===0
  $('#after').disabled=page+n>=numbers.length
  $('#position').textContent=(page+1)+(n===2?'–'+(page+2):'')+' / '+numbers.length
  $('#visit').textContent='Explore '+chapters[section()].name
  if(direction&&!motionPref.matches&&book.animate&&outgoing.length){
   const leaf=document.createElement('div')
   leaf.className='turn '+(direction>0?'forward':'backward')
   leaf.ariaHidden='true'
   leaf.append(outgoing[direction>0?outgoing.length-1:0],incoming[direction>0?0:n-1].cloneNode(true))
   if(double){
    const previous=outgoing[direction>0?0:1]
    previous.classList.add('oldPage')
    previous.style.cssText='position:absolute;top:0;'+(direction>0?'left':'right')+':0'
    previous.ariaHidden='true';book.append(previous)
   }
   book.append(leaf)
   const anim=leaf.animate([{transform:'rotateY(0deg)'},{transform:'rotateY('+(-direction*178)+'deg)'}],{duration:520,easing:'cubic-bezier(.32,.1,.09,1)',fill:'forwards'})
   anim.onfinish=()=>{if(job===seq){leaf.remove();book.querySelector('.oldPage')?.remove()}}
  }
  for(const k of [pos-1,pos+n,pos+n+1])if(numbers[k]){const img=new Image();img.decoding='async';img.src=source(numbers[k])}
 }
 function turnBy(d){
  const target=page+(d===1?count(page):-1)
  if(target>=0&&target<numbers.length)show(target,d)
 }
 window.openMagazine=(n,trigger)=>{
  const i=numbers.indexOf(n)
  if(i<0)return
  const r=trigger.getBoundingClientRect()
  reader.style.setProperty('--origin',(r.left+r.width/2)+'px '+(r.top+r.height/2)+'px')
  show(i)
  reader.showModal()
  document.documentElement.classList.add('inReader')
  $('#closeBook').focus({preventScroll:true})
 }
 $('#before').onclick=()=>turnBy(-1)
 $('#after').onclick=()=>turnBy(1)
 $('#zoom').onclick=()=>zoom(!paper.classList.contains('zoomed'))
 $('#closeBook').onclick=()=>reader.close()
 reader.addEventListener('close',()=>{
  document.documentElement.classList.remove('inReader')
  zoom(false);down=null;job++;book.replaceChildren()
 })
 reader.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&paper.classList.contains('zoomed')){e.preventDefault();zoom(false);return}
  if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key)||paper.classList.contains('zoomed'))return
  e.preventDefault()
  if(e.key==='Home'||e.key==='End')show(e.key==='Home'?0:numbers.length-1)
  else turnBy(e.key==='ArrowRight'?1:-1)
 })
 paper.onpointerdown=e=>{
  if(e.isPrimary===false||paper.classList.contains('zoomed'))return
  down=[e.clientX,e.clientY]
  paper.setPointerCapture?.(e.pointerId)
 }
 paper.onpointercancel=()=>down=null
 paper.onpointerup=e=>{
  if(!down)return
  const x=e.clientX-down[0],y=e.clientY-down[1]
  down=null
  if(Math.abs(x)>32&&Math.abs(x)>Math.abs(y)*1.2)turnBy(x<0?1:-1)
 }
 wide.addEventListener?.('change',()=>{if(reader.open)show(page)})
 $('#visit').onclick=()=>{
  const i=section()
  reader.close()
  history.pushState(null,'','#chapter-'+chapters[i].no)
  flip(i)
  window.enterChapter(i)
 }
})()
