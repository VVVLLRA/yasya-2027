const $=s=>document.querySelector(s)
const main=$('main'),scene=$('#scene'),lid=$('#lid'),seal=$('#seal'),card=$('article'),canvas=$('canvas'),ctx=canvas.getContext('2d')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const photo=new Image()
photo.src='coin.png'
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
let frame
// Orthographic projection of a turned, milled cylinder.
function draw(angle,tilt){
 const c=Math.cos(angle),s=Math.sin(angle),w=Math.abs(c)*330,d=Math.abs(s)*26
 ctx.setTransform(1,0,0,1,380,380)
 ctx.clearRect(-380,-380,760,760)
 ctx.rotate(tilt)
 const face=Math.sign(s*c)||1
 ctx.scale(face,1)
 const edge=ctx.createLinearGradient(0,-330,0,330)
 for(const [at,color] of [[0,'#846038'],[.2,'#c7a576'],[.48,'#957044'],[.68,'#71502f'],[.87,'#a78150'],[1,'#694829']])edge.addColorStop(at,color)
 ctx.fillStyle=edge
 ctx.beginPath()
 ctx.ellipse(-d,0,w,330,0,Math.PI/2,1.5*Math.PI)
 ctx.ellipse(d,0,w,330,0,-Math.PI/2,Math.PI/2)
 ctx.fill()
 for(let n=0;n<100;n++){
  const a=Math.PI*n/100
  ctx.fillStyle='rgba(50,32,14,.22)'
  ctx.fillRect(-d-w*Math.sin(a),330*Math.cos(a),2*d,1.6)
 }
 if(w<1)return
 ctx.translate(d,0)
 ctx.scale(face*w/330,1)
 ctx.beginPath();ctx.arc(0,0,330,0,Math.PI*2);ctx.clip()
 // Front and reverse are the straight-on views in the first column.
 ctx.drawImage(photo,45,c>=0?20:533,452,c>=0?464:468,-330,-330,660,660)
 // Broad diffuse light preserves the grain and relief of the photographed gold.
 const facing=Math.abs(c)
 const light=facing*.9-s*Math.sign(c)*.32
 ctx.fillStyle='rgba(48,33,16,'+(.34*(1-clamp(light)))+')'
 ctx.fillRect(-330,-330,660,660)
 const x=-130+s*Math.sign(c)*170
 const diffuse=ctx.createLinearGradient(x-440,-300,x+440,300)
 diffuse.addColorStop(0,'#ffefd200')
 diffuse.addColorStop(.45,'#ffefd21c')
 diffuse.addColorStop(1,'#ffefd200')
 ctx.fillStyle=diffuse
 ctx.fillRect(-330,-330,660,660)
}
function render(a,t){ctx.save();draw(a,t);ctx.restore()}
function flap(deg){
 lid.style.transform='rotateX('+deg+'deg)'
 // Blend into the photographed contact shadow before the flap settles.
 const lift=ease(deg/65)
 lid.style.filter=`drop-shadow(0 ${5*lift}px ${1+6*lift}px rgb(var(--flap-rgb) / ${.22*lift}))`
 seal.style.opacity=1-ease(deg/14)
 lid.classList.toggle('inside',deg>90)
 lid.style.zIndex=deg>90?0:4
}
function animate(ms,update,done){
 cancelAnimationFrame(frame)
 const start=performance.now()
 function tick(now){
  const u=reduced.matches?1:clamp((now-start)/ms)
  update(u)
  if(u<1)frame=requestAnimationFrame(tick)
  else done()
 }
 tick(start)
}
function sealed(){
 main.dataset.state='sealed';document.documentElement.classList.add('ready');scene.style.transform='';scene.style.transition=''
 card.hidden=true;seal.disabled=false;flap(0)
}
const intro=$('h1')
for(const line of intro.children){
 const text=line.textContent
 line.setAttribute('aria-label',text)
 line.replaceChildren(...Array.from(text,char=>{
  const glyph=document.createElement('i')
  glyph.textContent=char
  glyph.setAttribute('aria-hidden','true')
  return glyph
 }))
}
function play(){
 cancelAnimationFrame(frame)
 if(reduced.matches||!photo.naturalWidth)return sealed()
 card.hidden=true;seal.disabled=true;main.dataset.state='playing'
 scene.style.transition='none';flap(180)
 const H=main.clientHeight,B=scene.offsetHeight,D=canvas.offsetWidth
 const height=intro.offsetHeight,center=intro.offsetWidth/2
 // Measure once, before animating. Transforms leave these layout coordinates unchanged.
 const letters=Array.from(intro.querySelectorAll('i'),el=>({
  el,x:el.offsetLeft+el.offsetWidth/2-center,y:el.offsetTop+el.offsetHeight/2-height/2
 }))
 const line=height/intro.children.length
 animate(6150,u=>{
  const elapsed=u*6.15,t=elapsed-.35,enter=ease((t-2.15)/1.62),fall=clamp((t-3.68)/1.13),close=ease((t-4.81)/.94)
  const y=(1-enter)*(H*.52+B*.7)+enter*(1-close)*B*.29
  scene.style.transform='translateY('+y+'px) rotate('+(-3*close)+'deg)'
  const scroll=height/2+H*.26-(height+H*.8)*clamp(elapsed/3)
  intro.style.transform='translateY('+scroll+'px)'
  const world=H*.07*(1-ease(t/3))-B*.21*enter+(B*.97-D*.31)*fall*fall
  const scale=(.45+.55*ease(elapsed/.68))*(1-.38*enter)
  const angle=-.4+elapsed*2.15+.38*Math.sin(elapsed*3)
  const radius=D*.44*scale
  const clearance=radius*(.68+.32*Math.abs(Math.cos(angle)))+line*.33
  for(const {el,x,y:base} of letters){
   const dy=base+scroll-world
   // Leave a longer wake above the coin than the bow wave below it.
   const reach=radius+line*(dy<0?2.1:1.15)
   const wave=ease(1-Math.max(0,Math.abs(dy)-radius*.55)/reach)
   const push=wave*clearance*Math.exp(-Math.abs(x)/(clearance*2.6))
   if(push<.05){if(el.style.transform)el.style.transform='';continue}
   const ripple=-push*.13*Math.tanh(dy/radius)
   el.style.transform='translate('+(x<0?-push:push)+'px,'+ripple+'px)'
  }
  canvas.style.transform='translate(-50%, -50%) translateY('+(world+B/2-y)+'px) scale('+scale+')'
  canvas.style.opacity=1-ease((fall-.82)/.18)
  if(fall<1)render(angle,-.16+.22*Math.sin(elapsed*1.6))
  flap(180*(1-close))
 },sealed)
}
function measureSheet(){
 if(!card.hidden)main.style.setProperty('--sheet',card.offsetHeight+'px')
}
new ResizeObserver(measureSheet).observe(card)
function moveLetter(closing){
 // Preserve the visible envelope position when leaving the long, scrolled page.
 const scroll=closing?window.scrollY:0
 main.dataset.state=closing?'closing':'opening'
 if(closing)window.scrollTo(0,0)
 seal.disabled=true;scene.style.transition='none'
 card.hidden=false
 measureSheet()
 const travel=card.offsetHeight+(scene.offsetHeight-main.clientHeight)/2
 animate(closing?1750:2100,progress=>{
  const u=closing?1-progress:progress
  const open=ease(u/.34),out=ease((u-.29)/.71)
  flap(180*open)
  // The bottom of the sheet clears the envelope by 5svh.
  scene.style.transform=`translateY(calc(${(travel-scroll)*out}px + ${11*out}svh)) rotate(${-3+3*open}deg)`
  card.style.transform=`translate(-50%,calc(${-100*out}% - ${5*out}svh + ${(1-out)*10}px)) rotate(${-1.1*out}deg)`
 },()=>{
  if(closing){
   sealed()
   seal.focus({preventScroll:true})
   return
  }
  main.dataset.state='reading'
  scene.style.transform='';card.style.transform=''
  canvas.style.opacity=1;canvas.style.transform=''
  if(photo.naturalWidth)render(-.35,-.18)
  card.focus({preventScroll:true})
 })
}
seal.onclick=()=>moveLetter(false)
$('#back').onclick=()=>moveLetter(true)
photo.decode().then(()=>play(),()=>{sealed();document.documentElement.classList.add('ready')})
