// One registered camera from the inversion layer in the hero to the last light at the summit.
;(()=>{
 const horizon=$('#horizon'), text=$('.question>div'), box=$('.artwork')
 const quote=document.createElement('blockquote')
 quote.hidden=true;text.append(quote)
 let excerpts={}
 window.renderExcerpt=()=>{
  const v=excerpts[selected+1]
  quote.hidden=typeof v!=='string'||!v
  quote.textContent=quote.hidden?'':'“'+v+'”'
  stage.classList.toggle('quoted',!quote.hidden)
 }
 const origin=location.origin==='https://voyage2027.vercel.app'?'https://voyage2027.messi-5170.chatgpt.site':''
 async function refresh(){
  try{
   const response=await fetch(origin+'/api/glimpses',{credentials:'omit',cache:'no-store'})
   excerpts=response.ok?await response.json():{}
  }catch{excerpts={}}
  renderExcerpt()
 }
 refresh()
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})

 const light=navigator.connection?.saveData||navigator.hardwareConcurrency<=2||navigator.deviceMemory<=2
 const run=matchMedia('(prefers-reduced-motion:no-preference) and (min-height:640px) and (min-width:320px)')
 const ink=['#ff9472','#8fdcff','#dec2ff','#fb96bd','#f8ce80','#74efe1']
 const variants=[0,0,0,0,0,0]
 const frames=new Map()
 function shape(j,v=0){
  const key=j+'/'+v
  if(!frames.has(key)){
   if(frames.size>10)frames.delete(frames.keys().next().value)
   const paths=geometry(j,v,light?52:88,light?3:1)
   frames.set(key,paths)
  }
  return frames.get(key)
 }
 function layer(parent){
  const canvas=document.createElement('canvas')
  canvas.setAttribute('aria-hidden','true')
  parent.append(canvas)
  return canvas
 }
 const outline=layer(box)

 function render(canvas,a,b,t,pigment,step){
  const c=canvas.getContext('2d'),s=canvas.width/590
  c.setTransform(s,0,0,s,canvas.width/2,canvas.width/2)
  c.clearRect(-276,-276,552,552)
  c.lineWidth=light?1.2:.82;c.strokeStyle=pigment
  for(let i=0;i<a.length;i+=step){
   const p=a[i].path,q=b[i].path
   c.save()
   c.rotate((a[i].angle+(b[i].angle-a[i].angle)*t)*Math.PI/180)
   c.globalAlpha=.32+.52*a[i].u
   c.beginPath()
   for(let k=0;k<p.length;k+=2)c.lineTo(p[k]+(q[k]-p[k])*t,p[k+1]+(q[k+1]-p[k+1])*t)
   c.closePath();c.stroke();c.restore()
  }
 }
 // Monotone Hermite interpolation through the sampled slit heights.
 const heights=[0,.008,.05,.13,.25,.42,.59,.76,.918,1]
 const slopes=heights.map((v,i)=>{
  if(!i||i===heights.length-1)return 0
  const a=v-heights[i-1],b=heights[i+1]-v
  return 2*a*b/(a+b)
 })
 function band(u){
  const x=clamp((u-.105)/.79)*9,i=Math.min(Math.floor(x),8),t=x-i
  return heights[i]+(heights[i+1]-heights[i])*t*t*(3-2*t)+t*(1-t)*((1-t)*slopes[i]-t*slopes[i+1])
 }
 const colors=ink.map(x=>x.slice(1).match(/../g).map(k=>parseInt(k,16)))
 let last=-1,base=-1,mixing=false
 function paint(y,start,span){
  if(!run.matches||span<=0)return
  const pos=clamp((y-start)/span)*5
  if(pos===last)return
  last=pos
  const j=Math.min(4,Math.floor(pos)),p=band(pos-j)
  const next=p<.44?j:j+1
  if(next!==selected){
   variants[selected]=variant;variant=variants[next]
   compose(next,true)
  }
  if(j!==base){
   base=j
   plates.forEach((img,k)=>{
    img.classList.toggle('below',k===j)
    img.classList.toggle('above',k===j+1)
    if(k>=j-1&&k<=j+1&&!img.hasAttribute('src'))img.src=scenery(chapters[k])
   })
  }
  plates[j+1].style.clipPath='inset('+((1-p)*50)+'% 0)'
  plates[j].style.clipPath='none'
  const m=smooth((p-.06)/.85)
  const tone='rgb('+colors[j].map((v,i)=>Math.round(v+(colors[j+1][i]-v)*m)).join(',')+')'
  stage.style.setProperty('--ink',tone)
  horizon.style.setProperty('--twilight',smooth(pos/5))
  const opening=p<.44,s=opening?smooth((p-.12)/.32):1-smooth((p-.44)/.32)
  text.style.opacity=1-s
  text.style.clipPath=s?'inset('+(opening?'0 0 '+100*s+'%':100*s+'% 0 0')+')':'none'
  text.style.transform=s?'translateY('+(opening?-1:1)*s*32+'px)':'none'
  const active=m>0&&m<1
  if(active!==mixing){mixing=active;stage.classList.toggle('mixing',active)}
  if(active){
   const v=selected===j?variant:variants[j],w=selected===j+1?variant:variants[j+1]
   render(outline,shape(j,v),shape(j+1,w),m,tone,1)
  }
  const handoff=j===0&&vIsPage()
  outline.style.opacity=handoff?smooth((m-.05)/.52):1
  archive.style.opacity=handoff?1-smooth(m/.48):1
 }
 function vIsPage(){return (selected===0?variant:variants[0])!==4}
 window.paintClimb=paint
 window.climbTo=j=>{
  if(!run.matches)return false
  const {start,span}=metrics()
  const y=start+span*j/5
  scrollTo({top:y,behavior:'instant'})
  paint(y,start,span)
  stage.tabIndex=-1;stage.focus({preventScroll:true})
  schedule()
  return true
 }
 window.settleClimb=()=>{if(mixing)window.climbTo(selected)}
 function setup(){
  const on=run.matches
  document.body.classList.toggle('climbing',on)
  last=-1;base=-1
  if(!on){
   plates.forEach(p=>{p.classList.remove('above','below');p.style.clipPath=''})
   stage.classList.remove('mixing');mixing=false
   text.style.opacity=text.style.transform=text.style.clipPath=archive.style.opacity=''
  }
  const ratio=Math.min(light?1.4:2.5,devicePixelRatio||1)
  outline.width=outline.height=Math.min(1500,Math.round((box.clientWidth||Math.min(innerWidth*.85,innerHeight*.47))*ratio))
  resize()
 }
 setup()
 run.addEventListener('change',setup)
 motionPref.addEventListener('change',setup)
 let width=innerWidth
 addEventListener('resize',()=>{if(width!==innerWidth){width=innerWidth;setup()}})
 if(/^#chapter-0[1-6]$/.test(location.hash))jump(location.hash,true)
})()
