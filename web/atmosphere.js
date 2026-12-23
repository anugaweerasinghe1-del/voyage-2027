// Local weather for each scene. The form, out-of-view scenes and idle tabs do no canvas work.
;(()=>{
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const light=navigator.connection?.saveData||navigator.deviceMemory<=2||navigator.hardwareConcurrency<=2
 const ambience=document.querySelector('#ambience')
 if(ambience)ambience.onclick=()=>{
  const paused=document.body.classList.toggle('still')
  ambience.setAttribute('aria-pressed',String(paused))
  ambience.setAttribute('aria-label',paused?'Play landscape motion':'Pause landscape motion')
 }
 if(!window.IntersectionObserver||!window.ResizeObserver)return
 for(const canvas of document.querySelectorAll('canvas.rain')){
  const host=canvas.closest('.hero,#about,body.submit')
  const ctx=canvas.getContext('2d')
  if(!ctx)continue
  let visible=false,frame=0,last=0,drops=[],elapsed=0,w=0,h=0
  function size(){
   const width=canvas.clientWidth,height=canvas.clientHeight
   if(!width||!height||w===width&&h===height)return
   w=width;h=height
   const ratio=Math.min(light?1:1.5,devicePixelRatio,Math.sqrt(1550000/(width*height)))
   canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio)
   ctx.setTransform(ratio,0,0,ratio,0,0)
   drops=Array.from({length:Math.min(light?80:220,Math.ceil(width*height/(light?7200:4400)))},()=>{
    const depth=Math.random()
    return {x:Math.random()*width,y:Math.random()*height,speed:height*(.44+.7*depth),length:5+depth*16,alpha:.08+depth*depth*.26}
   })
  }
  function paint(now){
   frame=requestAnimationFrame(paint)
   if(now-last<(light?48:30))return
   const dt=Math.min(.06,(now-last)/1000)
   last=now;elapsed+=dt
   const wind=.18+.066*Math.sin(elapsed*.74)
   ctx.clearRect(0,0,w,h)
   ctx.strokeStyle='#d4edff'
   for(const d of drops){
    d.y+=dt*d.speed;d.x-=dt*d.speed*wind
    if(d.y>h+22){d.y=-20;d.x=Math.random()*w}
    if(d.x<0)d.x+=w
    ctx.globalAlpha=d.alpha
    ctx.beginPath();ctx.moveTo(d.x,d.y);ctx.lineTo(d.x+wind*d.length,d.y-d.length);ctx.stroke()
   }
  }
  function sync(){
   const run=visible&&!document.hidden&&!reduce.matches&&!host.classList.contains('still')&&(!ambience||host.dataset.step==='0')
   if(run&&!frame){last=performance.now();frame=requestAnimationFrame(paint)}
   if(!run&&frame){cancelAnimationFrame(frame);frame=0}
  }
  new ResizeObserver(size).observe(canvas)
  new IntersectionObserver(([v])=>{visible=v.isIntersecting;sync()}).observe(canvas)
  new MutationObserver(sync).observe(host,{attributes:true,attributeFilter:['class','data-step']})
  document.addEventListener('visibilitychange',sync)
  reduce.addEventListener('change',sync)
 }
})()
