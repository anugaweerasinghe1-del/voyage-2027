// Paint the haze and northern lights once. Only their positions change between frames.
;(()=>{
 const $=s=>document.querySelector(s),reduced=matchMedia('(prefers-reduced-motion:reduce)')
 if(!window.IntersectionObserver)return
 const light=navigator.connection?.saveData||navigator.deviceMemory<=2||navigator.hardwareConcurrency<=2
 const film=$('.hero'),host=$('.air')||$('.panorama'),peak=$('.stars')
 if(!host)return
 function plane(parent,name,w,h){
  const layer=document.createElement('canvas')
  layer.className=name;layer.width=w;layer.height=h;layer.setAttribute('aria-hidden','true')
  parent.append(layer)
  return layer.getContext('2d')
 }
 function whenVisible(target,prepare){
  if(!target)return
  let built=false
  new IntersectionObserver(([entry])=>{
   target.classList.toggle('in-shot',entry.isIntersecting)
   if(entry.isIntersecting&&!built){built=true;prepare()}
  },{rootMargin:'60px'}).observe(target)
 }
 function clouds(){
  const w=light?320:640,h=light?64:112
  const c=plane(host,'drift',w,h)
  if(!c)return
  // Layered value noise with narrow broken ridges, soft at the edges.
  const field=c.createImageData(w,h),buf=field.data,values=new Float32Array(w*h)
  for(let octave=0;octave<6;octave++){
   const cells=6<<octave,rows=2<<octave
   const grid=Float32Array.from({length:(cells+1)*(rows+1)},Math.random)
   for(let y=0;y<h;y++){
    let v=y/h*rows,row=Math.floor(v)*(cells+1)
    v%=1;v=v*v*(3-2*v)
    for(let x=0;x<w;x++){
     let u=x/w*cells,a=row+Math.floor(u),b=a+cells+1
     u%=1;u=u*u*(3-2*u)
     values[y*w+x]+=((grid[a]*(1-u)+grid[a+1]*u)*(1-v)+(grid[b]*(1-u)+grid[b+1]*u)*v-.5)*(.62**octave)
    }
   }
  }
  for(let n=0;n<values.length;n++){
   const at=n*4,t=n/values.length,weight=Math.sin(Math.PI*t)**2
   buf[at]=240;buf[at+1]=247;buf[at+2]=255;buf[at+3]=Math.max(0,values[n]+.16)*weight*203
  }
  c.putImageData(field,0,0)
 }
 function curtains(){
  // Project a folded ribbon of individual shafts, with a warmer lower lip.
  for(let k=0;k<(light?1:2);k++){
   const w=light?600:1100,h=320,c=plane(peak,'boreal b'+k,w,h)
   if(!c)return
   for(let i=0;i<w;i++){
    const a=i/w,t=10*a+k*1.85,fold=Math.sin(t+.57*Math.sin(1.85*t))
    const y=199+fold*38+Math.sin(t*2.1)*21+Math.cos(t*3.3)*6
    const start=y-156-36*Math.sin(t*2)
    const tint=c.createLinearGradient(i,start,i,y+25)
    tint.addColorStop(0,'#7353fe00');tint.addColorStop(.39,'#586af733')
    tint.addColorStop(.71,k?'#7589ff77':'#1ecfb0aa');tint.addColorStop(.84,k?'#68d5ff99':'#72ffdaeb')
    tint.addColorStop(1,'#009dcc00')
    c.globalAlpha=(.58+.3*fold+.11*Math.sin(t*46))*(.81+.18*Math.random())*Math.sin(a*Math.PI)
    c.fillStyle=tint;c.fillRect(i,start,1,y+26-start)
   }
  }
  if(!light)for(let i=0;i<2;i++)peak.append(Object.assign(document.createElement('span'),{className:'meteor'}))
 }
 whenVisible(host,clouds)
 whenVisible(peak,curtains)
 if(!film)return
 // A single travelling exposure across the original type, behind the explorer.
 const h1=film.querySelector('h1'),letters=document.createElement('span')
 letters.textContent=h1.textContent;h1.replaceChildren(letters)
 if(!reduced.matches&&letters.animate){
  letters.animate([{backgroundPosition:'116% 0'},{backgroundPosition:'-20% 0'}],{delay:600,duration:2200,easing:'cubic-bezier(.16,.72,.4,1)'})
 }
 const release=$('#release')
 if(release){
  const contours=document.createElementNS('http://www.w3.org/2000/svg','svg')
  contours.classList.add('ridge-lines');contours.setAttribute('viewBox','0 0 460 128');contours.setAttribute('aria-hidden','true')
  for(let n=0;n<21;n++){
   let d='';const s=n/20
   for(let x=0;x<=460;x+=4){
    const y=77+32*s-58*Math.exp(-(((x-248+s*58)/81)**2))+Math.sin(.052*x+s*3)*(7+5*s)+Math.sin(.116*x+s*5)*3
    d+=(x?'L':'M')+x+' '+y.toFixed(1)
   }
   const path=document.createElementNS(contours.namespaceURI,'path')
   path.setAttribute('d',d);path.setAttribute('pathLength','1')
   path.style.animationDelay=(n*32)+'ms';contours.append(path)
  }
  release.append(contours)
  whenVisible(release,()=>{})
 }
 const deck=$('#deck')
 if(matchMedia('(pointer:fine)').matches&&!light){
  let frame=0,px=0,py=0
  deck.addEventListener('pointermove',e=>{
   if(reduced.matches||e.buttons)return
   const b=deck.querySelector('[tabindex="0"]')?.getBoundingClientRect()
   if(!b)return
   px=Math.max(-1,Math.min(1,(e.clientX-b.left)/b.width*2-1))
   py=Math.max(-1,Math.min(1,(e.clientY-b.top)/b.height*2-1))
   if(!frame)frame=requestAnimationFrame(()=>{
    frame=0;deck.style.setProperty('--coverTilt',(-py*4)+'deg');deck.style.setProperty('--coverTurn',(px*7)+'deg')
   })
  })
  deck.addEventListener('pointerleave',()=>{cancelAnimationFrame(frame);frame=0;deck.style.removeProperty('--coverTilt');deck.style.removeProperty('--coverTurn')})
 }
})()

// A continuous colour curve, sampled in Colombo regardless of the reader's location.
;(()=>{
 const hero=document.querySelector('.hero')
 const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Colombo',hourCycle:'h23',hour:'2-digit',minute:'2-digit'})
 const stops=[
  [0, [4,16,51,.63],[21,53,91,.39],[4,16,38,.52]],
  [5, [15,30,64,.53],[61,59,107,.3],[6,26,45,.38]],
  [6.5,[73,54,92,.18],[255,160,72,.18],[31,51,69,.06]],
  [10,[34,86,140,.13],[255,241,208,.04],[0,58,91,.05]],
  [15,[24,77,135,.15],[255,245,211,.06],[17,56,79,.10]],
  [17.7,[41,31,65,.27],[249,118,41,.24],[49,24,44,.19]],
  [19,[14,21,55,.53],[70,58,107,.33],[12,24,48,.4]],
  [24,[4,16,51,.63],[21,53,91,.39],[4,16,38,.52]]
 ]
 function light(){
  const parts=clock.formatToParts(new Date())
  const get=k=>Number(parts.find(p=>p.type===k).value)
  const hour=get('hour')+get('minute')/60
  const root=document.documentElement
  root.dataset.light=hour<5||hour>=19?'night':hour<8?'dawn':hour<16?'day':'dusk'
  root.style.setProperty('--starlight',String(Math.max(0,Math.min(1,(Math.abs(hour-12)-5)/2))*.56))
  const i=stops.findIndex(s=>s[0]>hour)
  const a=stops[i-1],b=stops[i],p=(hour-a[0])/(b[0]-a[0]),mix=p*p*(3-2*p)
  for(const [j,key] of ['zenith','horizon','valley'].entries()){
   const rgba=a[j+1].map((v,k)=>Number((v+(b[j+1][k]-v)*mix).toFixed(3)))
   document.documentElement.style.setProperty('--'+key,'rgba('+rgba.join(',')+')')
  }
 }
 light()
 requestAnimationFrame(()=>requestAnimationFrame(()=>document.documentElement.classList.add("lit")))
 setInterval(()=>{if(!document.hidden)light()},60000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)light()})
 if(!hero)return
 const legend=hero.querySelector('.legend'),motion=matchMedia('(prefers-reduced-motion:reduce)')
 const glyphs=[...legend.querySelectorAll('i')]
 if(!glyphs.length||motion.matches||!legend.animate)return
 legend.classList.add('soaring')
 // The silhouette and the text share the same coordinate system, behind the explorer.
 legend.insertAdjacentHTML('beforeend',`<svg class="kite" aria-hidden="true" viewBox="0 0 120 100">
  <path class="wing" fill="#324253" d="M44 49 Q47 30 61 19 L74 13 96 2 89 10 103 6 92 15 105 12 91 21 99 20 80 30 Q69 37 65 51Z"/>
  <path fill="#111c26" d="M7 44L38 47 Q54 41 73 46 L82 44 Q93 39 98 45 Q106 45 106 51 L101 49 Q93 50 86 54 Q70 61 49 56 L37 53 12 62 14 58 7 59 10 55 4 56Z"/>
  <path fill="#cdb99e" d="M83 44Q94 39 98 45L94 45 92 47 88 46 81 49Z"/>
  <path class="wing" fill="#121e2b" d="M46 52 Q34 39 29 26 L25 20 8 3 22 10 15 1 32 11 27 2 43 14 40 6 Q63 20 67 33 L72 47 66 54Z"/>
 </svg>`)
 const bird=legend.querySelector('.kite'),wings=bird.querySelectorAll('path.wing')
 const duration=3650,delay=1750,runs=[]
 let done=false
 function finish(){
  if(done)return
  done=true
  runs.forEach(a=>a.cancel());bird.remove()
  motion.removeEventListener?.('change',finish)
  window.removeEventListener('resize',resize)
  document.querySelector('#weather').removeEventListener('click',finish)
 }
 const width=legend.offsetWidth
 let initialWidth=innerWidth
 function resize(){if(Math.abs(initialWidth-innerWidth)>35)finish()}
 if(!width){finish();return}
 const x0=-.15,travel=1.30
 // Keyframes use a linear horizontal velocity. A pair of banking turns frames the portrait.
 const path=Array.from({length:101},(_,i)=>{
  const t=i/100,x=x0+travel*t
  const y=.28*Math.sin(t*4*Math.PI)-.18-14*Math.max(0,t-.79)**1.55+9*Math.max(0,.19-t)**1.4
  const bank=6*Math.cos(t*4*Math.PI)-Math.max(0,t-.8)*90
  return {transform:'translate3d('+x*width+'px,'+y+'em,0) translate(-50%,-50%) rotate('+bank+'deg) scale('+(1-.24*Math.sin(t*Math.PI))+')',opacity:Math.max(0,Math.min(1,t*13,(1-t)*12))}
 })
 const rect=legend.getBoundingClientRect()
 const positions=glyphs.map(g=>{const r=g.getBoundingClientRect();return ((r.left+r.width/2-rect.left)/rect.width-x0)/travel})
 const flight=bird.animate(path,{delay,duration,fill:'both'})
 runs.push(flight)
 for(const [j,wing] of [...wings].entries()){
  const poses=[1,.96,-.54,.08,.86,1,1,1,.78,-.68,.15,1,1,1,1,1]
  runs.push(wing.animate(poses.map(p=>({transform:'scaleY('+(j?p:1.13-p*.82)+') skewX('+((1-p)*-10)+'deg)'})),{duration:duration/2,iterations:2,delay,fill:'both',easing:'linear'}))
 }
 glyphs.forEach((g,i)=>{
  runs.push(g.animate([{opacity:0,transform:'perspective(140px) translateY(.38em) rotateX(-76deg)'},{opacity:1,transform:'perspective(140px) translateY(0) rotateX(0)'}],
   {duration:530,delay:delay+positions[i]*duration+38,fill:'backwards',easing:'cubic-bezier(.17,.72,.22,1)'}))
 })
 runs.at(-1).onfinish=finish
 motion.addEventListener?.('change',finish)
 window.addEventListener('resize',resize)
 document.querySelector('#weather').addEventListener('click',finish)
})()
