const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const media=matchMedia('(prefers-reduced-motion: reduce)')
let still=media.matches
function motion(){
  still=media.matches
  document.documentElement.classList.toggle('still',still)
}
motion()
media.addEventListener('change',motion)
const home=$('#home'), about=$('#about'), nav=$$('nav a')
// Measure the section boundary only when the layout changes.
let boundary=about.offsetTop, height=innerHeight, width=innerWidth
let current=-1,compact=false
function syncHeader(y){
 const next=y+height*.44>=boundary?1:0
 const stuck=y>50&&(y<boundary-32||y>boundary+50)
 if(stuck!==compact){
   compact=stuck
   document.body.classList.toggle('stuck',compact)
 }
 if(next!==current){
   current=next
   nav.forEach((a,i)=>{
     if(i===current)a.setAttribute('aria-current','location')
     else a.removeAttribute('aria-current')
   })
 }
}
syncHeader(scrollY)
const appear=new IntersectionObserver(entries=>entries.forEach(e=>{
 if(e.isIntersecting){e.target.classList.add('visible');appear.unobserve(e.target)}
}),{threshold:.12})
appear.observe(about)
// The bio can still be below the fold when the stack of photos enters view.
appear.observe($('.bio'))

// The photo fan, portrait and sky all follow one selected scene.
const portrait=$('.portrait'),face=$('.portrait img'),fan=$$('.fan button')
const descriptions=['Raynor taking a sip at a café','Raynor holding a sword at the museum','Raynor in a white T-shirt']
const letters=$$('h1 path')
let scene=0,drag=null
let waves=[]
letters.forEach((l,i)=>l.style.setProperty('--delay',i))
const spring='cubic-bezier(.18,.85,.22,1.09)'
function changePhoto(next,direction=1){
 scene=(next+fan.length)%fan.length
 home.dataset.scene=scene
 fan.forEach((el,i)=>el.setAttribute('aria-pressed',i===scene))
 const chosen=fan[scene].querySelector('img')
 if(face.src!==chosen.src)face.src=chosen.src
 face.alt=descriptions[scene]
 face.style.transform=''
 face.getAnimations().forEach(anim=>anim.cancel())
 for(const wave of waves)wave.cancel()
 waves=[]
 if(still)return
 face.animate([{translate:direction*15+'% 22%',rotate:direction*9+'deg',opacity:.25},{translate:'0 0',rotate:'0deg',opacity:1}],{duration:690,easing:spring})
 waves=letters.map((l,i)=>l.animate([{translate:'0 0'},{translate:'0 -5%',offset:.34},{translate:'0 0'}],{duration:590,delay:(direction===1?i:5-i)*44,easing:'ease-out'}))
}
fan.forEach((el,i)=>el.onclick=()=>changePhoto(i,i<scene?-1:1))
portrait.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 portrait.setPointerCapture(e.pointerId)
 drag={x:e.clientX,id:e.pointerId}
}
portrait.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId||still)return
 drag.offset=clamp(e.clientX-drag.x,-220,220)
 queue()
}
portrait.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const dir=e.clientX-drag.x< -14?-1:1
 drag=null;changePhoto(scene+dir,dir)
}
portrait.onlostpointercapture=()=>{if(drag){drag=null;face.style.transform=''}}
portrait.onclick=e=>{if(e.detail===0)changePhoto(scene+1)}
portrait.onkeydown=e=>{
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault()
  const dir=e.key==='ArrowLeft'?-1:1
  changePhoto(scene+dir,dir)
 }
}
const layers=[[$('.title-wrap'),-9,-.06],[$('.hero-faces'),13,.1],[$('.doodle'),10,-.06]]
let mx=0,my=0,px=0,py=0,shift=0,frame=0,previousTime=0
let tilt=null,heroVisible=true
function measure(){
 boundary=about.offsetTop
 height=innerHeight
 width=innerWidth
 queue()
}
function queue(){
 if(!frame&&!document.hidden)frame=requestAnimationFrame(render)
}
function render(time){
 frame=0
 const y=scrollY
 const dt=previousTime?clamp(time-previousTime,1,64):1000/60
 previousTime=time
 // Read geometry before changing any style. The album itself doesn't tilt.
 const bounds=tilt&&!hold&&!still?album.getBoundingClientRect():null
 syncHeader(y)
 if(bounds){
   const x=clamp((tilt.x-bounds.left)/bounds.width-.5,-.5,.5)
   const y=clamp((tilt.y-bounds.top)/bounds.height-.5,-.5,.5)
   deck.style.transform='rotateX('+(-y*12)+'deg) rotateY('+(x*12)+'deg)'
 }
 tilt=null
 if(hold?.offset!=null&&!still){
   const item=photos[active],x=hold.offset
   item.style.transition='none'
   item.style.transform='translate(calc(-4% + '+x+'px),1%) rotate('+(-7+x*.065)+'deg)'
   hold.offset=null
 }
 if(!heroVisible&&!still)return
 if(drag?.offset!=null&&!still){
   const d=drag.offset
   face.style.transform='translateX('+d*.58+'px) rotate('+(d*.03)+'deg)'
   drag.offset=null
 }
 const target=still?0:clamp(y,0,boundary)
 const x=still?0:mx, v=still?0:my
 if(px===x&&py===v&&target===shift)return
 // Match the original easing at 60 Hz, with the same duration at 120 Hz.
 const follow=1-Math.pow(.89,dt*.06)
 px=still||Math.abs(px-x)<.003?x:px+(x-px)*follow
 py=still||Math.abs(py-v)<.003?v:py+(v-py)*follow
 shift=still||Math.abs(shift-target)<.35?target:shift+(target-shift)*(1-Math.pow(.8,dt*.06))
 for(const [el,depth,speed] of layers){
   el.style.transform=still?'':'translate3d('+(px*depth).toFixed(2)+'px,'+(py*depth*.62+shift*speed).toFixed(2)+'px,0)'
 }
 if(px!==x||py!==v||shift!==target)queue()
}
home.onpointermove=e=>{
 if(e.pointerType!=='mouse'||still||drag)return
 mx=2*e.clientX/width-1;my=2*e.clientY/boundary-1
 queue()
}
home.onpointerleave=()=>{mx=my=0;queue()}
const sky=$('.sky')
function syncMotion(){
 if(still)clearTilt()
 const visible=heroVisible&&!document.hidden
 sky.style.animationPlayState=visible&&!still?'running':'paused'
 if(!visible){
   previousTime=0
   mx=my=0
   for(const wave of waves)wave.cancel()
 }
 if(document.hidden){cancelAnimationFrame(frame);frame=0}
 else queue()
}
new IntersectionObserver(([entry])=>{
 heroVisible=entry.isIntersecting&&entry.intersectionRatio>=.001
 syncMotion()
},{threshold:.001}).observe(home)
new ResizeObserver(measure).observe(home)
addEventListener('resize',measure)
addEventListener('pageshow',measure)
addEventListener('scroll',queue,{passive:true})
document.addEventListener('visibilitychange',syncMotion)
media.addEventListener('change',syncMotion)
queue()

// The words are native disclosure controls, in reading order.
const words=$$('.word')
let reading=null
function keepPassageVisible(){
  if(!reading)return
  const passage=document.getElementById(reading.getAttribute('aria-controls'))
  const top=reading.closest('.sentence').getBoundingClientRect().top
  const bottom=passage.getBoundingClientRect().bottom
  const room=top-$('header').offsetHeight-12
  const extra=bottom-innerHeight+20
  if(room<0||extra>0){
    window.scrollBy({top:room<0?room:Math.min(room,extra),behavior:still?'instant':'smooth'})
  }
}
function readTopic(word){
  reading=word===reading?null:word
  for(const trigger of words){
    const expanded=trigger===reading
    const detail=document.getElementById(trigger.getAttribute('aria-controls'))
    trigger.setAttribute('aria-expanded',expanded)
    detail.setAttribute('aria-hidden',!expanded)
    detail.inert=!expanded
  }
  if(reading){
    about.dataset.topic=reading.getAttribute('aria-controls')
    if(still)keepPassageVisible()
  }else delete about.dataset.topic
}
$('.bio').addEventListener('transitionend',event=>{
  if(event.propertyName==='grid-template-rows'&&event.target.id===about.dataset.topic)keepPassageVisible()
})
words.forEach(word=>word.onclick=()=>readTopic(word))
$('.bio').addEventListener('keydown',e=>{
  if(e.key==='Escape'&&reading){
    reading.focus({preventScroll:true})
    readTopic(null)
  }
})

const album=$('.album'),deck=$('.prints'),photos=$$('.print'),dots=$$('.photo-dots button')
let active=0,hold=null,lastFlip=null
function flip(to,dir=1){
 const next=(to+photos.length)%photos.length
 if(next===active)return
 const front=photos[active],from=getComputedStyle(front).transform
 lastFlip?.cancel()
 active=next
 photos.forEach((el,i)=>{
   el.style.transform=''
   el.style.transition=''
   el.dataset.depth=(i-active+photos.length)%photos.length
   el.setAttribute('aria-hidden',i!==active)
   dots[i].setAttribute('aria-pressed',i===active)
 })
 if(still)return
 // Move the front print out far enough to slide behind the other two.
 const destination=front.dataset.depth==='2'?'translate(14%,1%) rotate(13deg)':'translate(8%,-1%) rotate(6deg)'
 const swing='translate('+(-dir*75)+'%,-9%) rotate('+(-dir*24)+'deg) scale(.94)'
 lastFlip=front.animate([
   {transform:from,zIndex:4},
   {transform:swing,zIndex:4,offset:.38},
   {transform:swing,zIndex:+(3-front.dataset.depth),offset:.39},
   {transform:destination,zIndex:+(3-front.dataset.depth)}
 ],{duration:700,easing:'cubic-bezier(.43,.08,.17,1)'})
}
dots.forEach((b,i)=>b.onclick=()=>flip(i,i<active?-1:1))
function clearTilt(){
 tilt=null
 deck.style.transform=''
}
deck.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 deck.setPointerCapture(e.pointerId)
 hold={x:e.clientX,id:e.pointerId,limit:deck.offsetWidth*.65}
 clearTilt()
}
deck.onpointermove=e=>{
 if(still)return
 if(hold&&hold.id===e.pointerId){
   hold.offset=clamp(e.clientX-hold.x,-hold.limit,hold.limit)
 }else if(e.pointerType==='mouse'){
   tilt={x:e.clientX,y:e.clientY}
 }else return
 queue()
}
deck.onpointerleave=clearTilt
deck.onpointerup=e=>{
 if(!hold||e.pointerId!==hold.id)return
 const dir=e.clientX>hold.x+18?-1:1
 hold=null
 flip(active+dir,dir)
}
deck.onlostpointercapture=()=>{
 if(!hold)return
 photos[active].style.transform=photos[active].style.transition=''
 hold=null
}
deck.onclick=e=>{if(e.detail===0)flip(active+1)}
deck.onkeydown=e=>{
 if(!['ArrowRight','ArrowLeft'].includes(e.key))return
 e.preventDefault()
 const dir=e.key==='ArrowRight'?1:-1
 flip(active+dir,dir)
}
