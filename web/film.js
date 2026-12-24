;(()=>{
 const m=motionPref,still=()=>m.matches||hero.classList.contains('still')
 const low=navigator.connection?.saveData||navigator.deviceMemory<=2||navigator.hardwareConcurrency<=2

 // Expand the selected cover into its own scene without a page snapshot.
 let portal
 window.enterChapter=i=>{
  portal?.remove()
  const card=leaves[i],box=card.getBoundingClientRect()
  const hash='#chapter-'+chapters[i].no
  if(!m.matches&&document.body.animate){
   const shot=document.createElement('div'),img=new Image()
   shot.className='portalShot';shot.ariaHidden='true'
   shot.style.backgroundImage='linear-gradient(#04091329,#040913af),url("'+scenery(chapters[i])+'")'
   img.src=chapters[i].cover;img.alt='';shot.append(img)
   const margin=box.bottom>0&&box.top<innerHeight?[Math.max(0,box.top),Math.max(0,innerWidth-box.right),Math.max(0,innerHeight-box.bottom),Math.max(0,box.left)]:[innerHeight*.18,innerWidth*.31,innerHeight*.18,innerWidth*.31]
   const inset='inset('+margin.join('px ')+'px)'
   img.style.inset=margin[0]+'px auto auto '+margin[3]+'px'
   img.style.width=(innerWidth-margin[1]-margin[3])+'px'
   img.style.height=(innerHeight-margin[0]-margin[2])+'px'
   img.style.objectFit='contain'
   document.body.append(shot);portal=shot
   const opt={duration:low?420:790,easing:'cubic-bezier(.24,.74,.19,1)',fill:'both'}
   img.animate([{transform:'scale(1)'},{opacity:0,transform:'scale(1.15)',offset:.62},{opacity:0}],opt)
   const transition=shot.animate([{clipPath:inset},{clipPath:'inset(0px)',opacity:1,offset:.58},{clipPath:'inset(0px)',opacity:0}],opt)
   transition.onfinish=transition.oncancel=()=>shot.remove()
  }
  jump(hash,true);draw(performance.now(),true)
 }
 window.sceneChange=i=>{
  if(m.matches||!stage.animate)return
  const el=stage.querySelector('.question')
  el.getAnimations().forEach(a=>a.cancel())
  el.animate([{clipPath:'inset(48% -12px)',opacity:.3},{clipPath:'inset(-12px)',opacity:1}],{duration:470,easing:'cubic-bezier(.21,.73,.2,1)'})
 }

 // Two overlapping exposure planes, then a moving ridge in the foreground.
 const ending=$('#closing'),pan=$('.summit'),night=$('.night'),sun=$('.lastLight'),stars=$('.stars'),invite=$('.invitation')
 const starfield=document.createDocumentFragment()
 for(let i=0;i<(low?12:40);i++){
  const star=document.createElement('i')
  star.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*53+'%;opacity:'+(Math.random()*.75+.2)
  starfield.append(star)
 }
 stars.append(starfield)
 function loadNight(){night.style.backgroundImage='var(--summit-photo)'}
 if('IntersectionObserver' in window){
  const warm=new IntersectionObserver(([e])=>{if(e.isIntersecting){loadNight();warm.disconnect()}},{rootMargin:'160% 0px'})
  warm.observe(ending)
 }else loadNight()
 // Statically bake a seeded, fractured ridge. Both the shadow and the boot
 // samples use the same height equation, including on reverse traversal.
 function landscape(host){
  const ridge=host.querySelector('.trail'),person=host.querySelector('.traveller')
  const rock=ridge.getContext('2d'),pen=person.getContext('2d')
  // Keep canvas coordinates independent of picture source density and viewport changes.
  const portrait=new Image()
  portrait.decoding='async'
  portrait.fetchPriority='low'
  let w,h,size,dpr,prev=-1,topY,slope,finish,hill
  portrait.addEventListener('load',()=>{prev=-1;last=-1;request()})
  portrait.src='explorer.webp'
  function resize(){
   if(!rock||!pen)return
   if(w===host.clientWidth&&h===host.clientHeight)return
   w=host.clientWidth;h=host.clientHeight
   if(!w||!h)return
   prev=-1
   dpr=Math.min(low?1:2.5,devicePixelRatio,Math.sqrt(2100000/(w*h)))
   size=Math.min(136,Math.max(45,Math.min(w*.164,h*.178)))
   finish=w*(w<h?.685:.748)
   topY=h*(w<h?.715:.604)
   slope=Math.min(.41,(h*.345)/(finish-w*.08))
   hill=x=>topY+Math.max(0,finish-x)*slope+Math.max(0,x-finish-size*.28)*1.14+size*(.024*Math.sin(x*9/size)+.041*Math.sin(x*3/size))
   ridge.width=Math.round(w*dpr);ridge.height=Math.round(h*dpr);rock.setTransform(dpr,0,0,dpr,0,0)
   const px=Math.ceil(size*1.6)
   person.style.width=person.style.height=px+'px'
   person.width=person.height=Math.ceil(px*dpr)
   let seed=2813
   function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
   rock.beginPath();rock.moveTo(0,h)
   for(let x=0;x<w+2;x+=1.7)rock.lineTo(x,hill(x)+(rnd()-.5)*size*.046)
   rock.lineTo(w,h);rock.closePath()
   const shade=rock.createLinearGradient(0,topY,0,h)
   shade.addColorStop(0,'#1d2c42');shade.addColorStop(.38,'#0a111e');shade.addColorStop(1,'#040911')
   rock.fillStyle=shade;rock.fill();rock.save();rock.clip()
   for(let k=0;k<w*2;k++){
    const x=rnd()*w,y=hill(x)+rnd()**2*size*1.2,l=(.035+rnd()**2*.51)*size
    rock.beginPath();rock.moveTo(x,y);rock.lineTo(x+l*.77,y-l*.37);rock.lineTo(x+l*.27,y+l*.27);rock.lineTo(x-l*.56,y+l);rock.closePath()
    rock.fillStyle=rnd()<.74?'rgba(1,6,15,.5)':'rgba(108,140,172,.11)';rock.fill()
   }
   for(let x=0;x<w;x+=1+rnd()*3){
    const y=hill(x)
    rock.fillStyle='rgba(183,205,224,'+rnd()*.52+')';rock.beginPath();rock.moveTo(x,y);rock.lineTo(x+6,y-1);rock.lineTo(x-7,y+rnd()*4);rock.fill()
   }
   const fade=rock.createLinearGradient(0,h*.72,0,h)
   fade.addColorStop(0,'#04091100');fade.addColorStop(1,'#040911')
   rock.fillStyle=fade;rock.fillRect(0,0,w,h);rock.restore()
  }
  function walk(t){
   if(!w||!pen||prev===t)return
   prev=t
   const travel=finish-w*.09,stepCount=Math.max(2,Math.round(travel/(size*.69))),stride=travel/stepCount
   const x=finish-travel*(1-t),y=hill(x)
   const rest=smooth((t-.916)/.084),phase=t*stepCount
   const phaseR=phase*Math.PI*2
   const hipY=-.446+.014*Math.cos(phaseR*2)*(1-rest)
   const c=pen
   c.resetTransform();c.clearRect(0,0,person.width,person.height)
   c.setTransform(dpr*size,0,0,dpr*size,dpr*size*.8,dpr*size*1.29)
   person.style.transform='translate3d('+(x-size*.8)+'px,'+(y-size*1.29)+'px,0)'
   c.lineJoin=c.lineCap='round'
   function stroke(points,width,color){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...points[0])
    for(let j=1;j<points.length;j++)c.lineTo(...points[j])
    c.stroke()
   }
   function leg(back){
    const q=((phase+(back?.5:0))%1),swing=clamp((q-.53)/.47)
    const fx=(stride/size*(.265-q+swing*swing*(3-2*swing)))*(1-rest)+(back?-.098:.106)*rest
    const fy=(hill(x+fx*size)-y)/size-.035-.106*Math.sin(Math.PI*swing)*(1-rest)
    const dx=fx,dy=fy-hipY,d=Math.hypot(dx,dy),bend=Math.sqrt(Math.max(.0001,.243**2-d*d/4))
    const knee=[dx/2+bend*dy/d,hipY+dy/2-bend*dx/d],boot=[fx,fy]
    stroke([[0,hipY],knee,boot],.088,back?'#080e1a':'#141d29')
    stroke([[.024,hipY],knee],.049,back?'#080d16':'#192638')
    stroke([boot,[fx+.065,fy+.012]],.056,'#080a0f')
    stroke([[fx-.024,fy+.027],[fx+.086,fy+.032]],.018,'#03060c')
   }
   const swing=Math.sin(phaseR)*(1-rest)
   // The same expedition jacket, pack and camera as the opening. The
   // moving upper body rides the hip joint, with separate planted legs.
   const photographed=portrait.complete&&portrait.naturalWidth>0
   const settle=photographed?smooth((t-.955)/.045):0
   c.globalAlpha=1-settle
   leg(true);leg(false)
   if(photographed){
    // Clip in figure coordinates. A 2x srcset reports half the bitmap width.
    function drawPose(top,width,height,rows){
     c.save()
     c.beginPath();c.rect(-.55,top,width,height);c.clip()
     c.drawImage(portrait,-.55,top,width,height*1536/rows)
     c.restore()
    }
    if(settle<1){
     c.save();c.translate(0,hipY);c.rotate(.095+.026*Math.cos(phaseR))
     drawPose(-.581,1.086,.588,546)
     c.restore()
    }
    if(settle>0){
     c.globalAlpha=settle
     drawPose(-1.003,1.092,1.006,943)
    }
    c.globalAlpha=1;c.globalCompositeOperation='source-atop'
    const rim=c.createLinearGradient(-.16,0,.24,0)
    rim.addColorStop(0,'rgba(4,11,27,.5)');rim.addColorStop(.85,'rgba(12,23,41,.12)');rim.addColorStop(1,'rgba(205,223,247,.22)')
    c.fillStyle=rim;c.fillRect(-.75,-1.25,1.5,1.55);c.globalCompositeOperation='source-over'
    return
   }
   c.save();c.translate(0,hipY);c.rotate(.22-.16*rest)
   stroke([[.015,-.29],[.13,-.16],[.168+swing*.09,-.185]],.062,'#6b291a')
   stroke([[-.006,-.055],[.004,-.308]],.197,'#832c19')
   stroke([[.018,-.08],[.017,-.31]],.166,'#df511c')
   stroke([[.043,-.31],[.047,-.123]],.028,'#ff9335')
   stroke([[.018,-.345],[.055,-.408]],.098,'#201a18')
   c.fillStyle='#161417';c.beginPath();c.ellipse(.064,-.449,.073,.09,0,0,Math.PI*2);c.fill()
   stroke([[.107,-.467],[.139,-.428],[.116,-.426]],.02,'#39231c')
   stroke([[-.065,-.353],[.06,-.368]],.077,'#f06822')
   stroke([[-.103,-.128],[-.13,-.309]],.16,'#35251b')
   stroke([[-.134,-.13],[-.155,-.29]],.116,'#583a22')
   stroke([[-.197,-.28],[-.116,-.29]],.024,'#ae7343')
   stroke([[-.19,-.342],[-.084,-.359]],.069,'#815032')
   stroke([[-.059,-.337],[.038,-.272],[.021,-.145],[-.078,-.125]],.032,'#201b19')
   stroke([[.031,-.293],[.045-swing*.108,-.147],[.161-swing*.145,-.146]],.076,'#ae3616')
   stroke([[.037,-.308],[.06-swing*.108,-.17],[.153-swing*.145,-.162]],.039,'#ff6926')
   stroke([[.156-swing*.145,-.148],[.19-swing*.145,-.154]],.046,'#11131a')
   c.restore()
  }
  return {resize,walk}
 }
 const summit=landscape(pan)
 const release=$('#release')
 const masthead=$('header')
 let marks,raf=0,last=-1
 function measure(){
  summit.resize()
  marks={ridge:release.offsetTop,end:ending.offsetTop,duration:ending.offsetHeight-pan.offsetHeight}
  last=-1;request()
 }
 function request(){if(!raf)raf=requestAnimationFrame(update)}
 function update(){
  raf=0
  if(!marks)return
  const y=scrollY,h=innerHeight,{ridge,end,duration}=marks
  if(y===last)return
  last=y
  masthead.classList.toggle('raised',y>h*.48)
  const lock=still()
  const t=lock||duration<1?1:smooth((y-end+h*.24)/(duration+h*.14))
  const precipitation=lock?0:smooth((y/h-.04)*2.3)*(1-smooth((y-ridge+h*.75)/h))
  hero.style.setProperty('--downpour',String(.78*precipitation))
  if(y+h>=end-120){
   if(!night.style.backgroundImage)loadNight()
   const s=smooth(t/.76)
   night.style.transform='scale('+(1.13-.13*t)+')'
   sun.style.opacity=(1-s)*.88
   stars.style.opacity=s
   stars.style.transform='translateY('+(-3+3*t)+'%)'
   summit.walk(smooth(t/.89))
   const out=smooth((t-.49)/.44)
   invite.style.opacity=out
   invite.style.transform='translate3d(0,'+(1-out)*35+'px,0)'
   invite.style.pointerEvents=out<.08?'none':''
  }
 }
 invite.addEventListener('focusin',()=>{
  if(!still()&&marks.duration>0&&Number(invite.style.opacity)<.8)scrollTo({top:marks.end+marks.duration,behavior:'instant'})
  invite.style.opacity=1
 })
 const activate=()=>{last=-1;request()}
 addEventListener('resize',measure)
 addEventListener('scroll',request,{passive:true})
 addEventListener('load',measure)
 m.addEventListener?.('change',measure)
 $('#weather').addEventListener('click',activate)
 if(window.ResizeObserver){
  const ro=new ResizeObserver(measure)
  for(const el of [gallery,release,pan,$('#about'),stage,$('#home')])ro.observe(el)
 }
 measure()
})()

// The magazine launch is independent of the submission deadline.
;(()=>{
 const release=document.getElementById('release')
 const iso=release.dataset.releaseAt
 if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+05:30$/.test(iso))return
 const target=Date.parse(iso)
 // Reject impossible dates that Date.parse would roll over into a new month.
 if(!Number.isFinite(target)||new Date(target+19800000).toISOString().slice(0,19)!==iso.slice(0,19))return
 const status=document.getElementById('release-status')
 const clock=document.getElementById('release-clock')
 const digits=clock.querySelectorAll('b')
 const date=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Colombo',dateStyle:'long',timeStyle:'short'})
 status.textContent=date.format(target)+' · Sri Lanka time'
 let tick
 function render(){
  clearTimeout(tick)
  const left=target-Date.now()
  if(left<=0){
   clock.hidden=true
   status.textContent='Release date reached'
   document.removeEventListener('visibilitychange',render)
   window.removeEventListener('pageshow',render)
   return
  }
  const seconds=Math.ceil(left/1000)
  const values=[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60]
  digits.forEach((el,i)=>{
   const value=String(values[i]).padStart(2,'0')
   if(el.textContent!==value)el.textContent=value
  })
  clock.hidden=false
  if(!document.hidden)tick=setTimeout(render,(left-1)%1000+1)
 }
 window.addEventListener('pageshow',render)
 document.addEventListener('visibilitychange',render)
 render()
})()
