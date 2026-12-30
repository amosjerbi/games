import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {impact,glassSound,swooshSound,flingSound,batSound,starSound,cueSound,pauseAudio} from './audio'
import {familyPowers} from './family'
import {finale,recordAisle} from './finale'
import {character} from './character'
import {shoppers} from './shoppers'
import {speedPass} from './speed'
import {store as shelves} from './store'
import {stageMusic,duckMusic} from './music'
import {puffs} from './puffs'
import {bats,unlocked,dressBat} from './bats'
import {multiplier,starsFor,starRanges,MAX_STARS,load,store as keep} from './progress'
import {dustTrail} from './dust'
import {titleScreen} from './title'
import {config as cfg,levels} from './config'
import {frost,frosted} from './frost'

const canvas=document.querySelector('#game')
let opening=true,paused=false,finished=false,celebration=null
const results=[]
const save=load(levels.length)
// Links to a specific aisle are for testing: they leave the saved progress alone.
const practice=new URLSearchParams(location.search).has('level')
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
const draw=speedPass(renderer),foreground=new T.Scene()
const scene=new T.Scene(), camera=new T.PerspectiveCamera(60,1,.035,55)
scene.background=new T.Color('#ffecd2')
scene.fog=new T.FogExp2('#fff4df',.076)
const sky=new T.HemisphereLight(0xfffaff,0xffe2ce,2.15)
scene.add(sky)
const sun=new T.DirectionalLight(0xfff7e3,1.72)
sun.position.set(-3,7,4);scene.add(sun)
function resize(){
 if(celebration)return
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
 renderer.setSize(innerWidth,innerHeight,false)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 if(paused||finished)draw(scene,foreground,camera,0)
}
resize();addEventListener('resize',resize)
const [dad]=await Promise.all([character(),R.init(),document.fonts.load('900 40px Rubik','חלב CEREAL 123').catch(()=>{})])
const world=new R.World({x:0,y:-13,z:0})
let levelIndex=Number(new URLSearchParams(location.search).get('level'))-1
if(!levels[levelIndex])levelIndex=0
let level=levels[levelIndex],shop=shelves(scene,level)
let covered=0,column=0,levelStart=0,boostStart=0,broken=0,introSeconds=cfg.introSeconds
const player=dad.group,pos=player.position
// Best stars across the aisles decide which bats are open.
const totalStars=()=>save.stars.reduce((sum,n)=>sum+(n||0),0)
const isOpen=b=>unlocked(b,totalStars(),save.coated,save.kept)
const choice=bats.find(b=>b.id===save.bat&&isOpen(b))||bats[0]
let weapon=choice.id
function batPicker(box,fresh=[]){
 box.replaceChildren(...bats.map(b=>{
  const open=isOpen(b),need=b.coat?'ALL WHITE':'★ '+b.stars,button=document.createElement('button')
  button.type='button'
  button.disabled=!open
  button.setAttribute('aria-pressed',String(b.id===weapon))
  button.setAttribute('aria-label',open?b.name:b.name+(b.coat?', turn all white in Sugar Rush':', needs '+b.stars+' stars'))
  button.innerHTML='<b>'+b.icon+'</b><small>'+(open?(fresh.includes(b.id)?'NEW!':b.name):need)+'</small>'
  button.onclick=()=>{
   weapon=save.bat=b.id
   dressTeam()
   if(!practice)keep(save)
   batPicker(box,fresh)
  }
  return button
 }))
}
foreground.add(player,sun.clone(),sky.clone())
const W=cfg.aisleHalfWidth,L=Math.max(...levels.map(l=>l.length))/2+6,clamp=T.MathUtils.clamp
world.createCollider(R.ColliderDesc.cuboid(6,.1,L).setTranslation(0,-.1,0))
for(const side of [-1,1])world.createCollider(R.ColliderDesc.cuboid(.3,1.5,L).setTranslation(side*(W+.55),1.5,0))
const shadow=new T.Mesh(new T.CircleGeometry(.52,24),new T.MeshBasicMaterial({color:0x482846,transparent:true,opacity:.24}))
shadow.rotation.x=-Math.PI/2;shadow.position.y=.009;player.add(shadow)
const sum=document.querySelector('#sum'),sumLabel=sum.previousElementSibling,screen=new T.Vector3()
const streak=document.querySelector('#streak'),hits=document.querySelector('#hits'),bar=document.querySelector('#bar')
const money=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
const shekels=value=>'₪'+money.format(value/100)
let agorot=0,sequence=0,chain=0,remaining=0
const boostHUD=document.querySelector('#boost'),charge=document.querySelector('#charge'),percent=document.querySelector('#percent'),notice=document.querySelector('#notice')
let boost=0,cooldown=0,boosting=false
const crowd=await shoppers(scene,()=>{
 // Sugar Rush is a free ride: a bump costs nothing and keeps the streak.
 if(level.freeBoost)return
 cueSound("penalty")
 const lost=Math.min(boost,cfg.shopperPenalty)
 boost-=lost
 cooldown=.85
 // A bump ends the streak, and the multiplier with it.
 chain=remaining=0
 streak.classList.remove('active')
 boosting=false
 notice.textContent=lost>0?'BOOST −'+Number(lost.toFixed(1))+'%':'WATCH OUT!'
 boostHUD.classList.add('penalty')
},flingSound)
// Giant Dad breaks a whole column at once, so only some of it makes a show,
// and a column counts as one hit on the streak.
function pricePopup({x,y,z,p},quiet=false,counts=true){
 const times=multiplier(chain+(counts?1:0))
 const value=Math.round(p.price*100)*times
 if(!cooldown&&!boosting)boost=Math.min(100,boost+Math.min(p.price*cfg.boostFillPerShekel,level.type==="tv"?14:7))
 agorot+=value
 broken++
 if(counts)chain++
 remaining=cfg.streakSeconds
 sum.textContent=shekels(agorot-levelStart)
 hits.textContent=times>1?chain+' · ×'+times:chain
 streak.classList.add('active')
 if(quiet)return
 const tag=document.createElement('div')
 tag.className='price'
 tag.dir='ltr'
 const paid=value/100
 tag.textContent='₪'+(Number.isInteger(paid)?paid.toLocaleString('en-US'):paid.toFixed(2))
 screen.set(x*.93,y,z).project(camera)
 const size=clamp(innerHeight*.032,18,32)*(matchMedia('(pointer: coarse)').matches?.66:1)*(.8+Math.min(.45,p.price/46))
 const sign=Math.sign(x)
 // Stagger consecutive prices so a continuous streak stays readable.
 const lane=sequence++%3
 const px=clamp((screen.x+1)*innerWidth/2,size*2.3,innerWidth-size*2.3)
 tag.style.left=px+'px'
 const py=(1-screen.y)*innerHeight/2
 tag.style.top=py+'px'
 // Shorten the flight near the ceiling so prices fade inside the viewport.
 const rise=Math.min(size*8.6,py-size*.85)
 tag.style.setProperty('--rise',rise+'px')
 tag.style.animationDuration=clamp(rise/(size*13.5),.35,.64)+'s'
 tag.style.fontSize=size+'px'
 tag.style.setProperty('--dx',sign*(lane-1)*Math.min(4.2*size,innerWidth*.13)+'px')
 document.body.append(tag)
 tag.onanimationend=()=>tag.remove()
}
const flour=puffs(scene),powder=puffs(scene,70),dust=dustTrail(foreground),heel=new T.Vector3()
let rush=0,rushClock=0,dustIn=0
// Upright phones see only a narrow slice, so the running camera widens its lens
// and steps back to fit the bat and both shelves. 0 in landscape, 1 on a tall phone.
const tallness=()=>clamp((.75-camera.aspect)/.29,0,1)
const runLens=()=>60+16*tallness()
function chase(x,y,z,lookX,lookZ){
 const k=1+.4*tallness()
 camera.position.set(lookX+(x-lookX)*k,1.04+(y-1.04)*k,lookZ+(z-lookZ)*k)
 camera.lookAt(lookX,1.04,lookZ)
}
function setLens(fov){
 if(Math.abs(camera.fov-fov)<.01)return
 camera.fov=fov
 camera.updateProjectionMatrix()
}
// The aisle as it was played, frame by frame, for watching again.
let tape=[],broke=[]
const bits=[],geo=new T.BoxGeometry(),materials=new Map()
function removeBit(){
 const bit=bits.shift()
 world.removeRigidBody(bit.body);scene.remove(bit.mesh)
}
function breakBox(item,quiet=false,counts=true){
 shop.show(item,false)
 broke.push({item,quiet,chain})
 if(level.type==='sugar'&&counts)sugared=Math.min(1,sugared+1/50)
 pricePopup(item,quiet,counts)
 if(quiet){
  if(item.p.kind==='gold'&&!boosting)boost=Math.min(100,boost+cfg.goldBoost)
  return
 }
 crash(item,chain)
 if(item.p.kind==='gold'){
  cueSound('gold')
  if(!boosting)boost=Math.min(100,boost+cfg.goldBoost)
 }
}
// What a hit looks and sounds like, in the run and again in its replay.
function crash(item,streakLength){
 impact(level.type,Math.sign(item.x),item.row,streakLength)
 batSound(weapon,Math.sign(item.x),streakLength)
 fragments(item,item.p.kind==='gold'?16:{food:2,bakery:3,toys:4,games:6,tech:6,tv:10,coffee:5,sugar:5}[level.type])
 if(item.glass){
  glassSound(Math.sign(item.x))
  fragments({...item,p:{color:'#d9f8ff',accent:'#92dfff'}},6)
 }
 if(item.p.kind==='flour')flour.burst(item)
 // Every sugar hit puffs at the shelf and leaves fog behind whoever swung.
 if(level.type==='sugar'){
  powder.burst(item)
  for(let i=0;i<2;i++)powder.trail(Math.sign(item.x)*.86,pos.z,level.speed)
 }
}
function fragments(item,count){
 const {x,y,z,p}=item
 for(let i=0;i<count;i++){
  const color=i%3===1?p.accent:level.type==='tv'&&i%3===2?'#bdf6ff':p.color
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color}))
  const mesh=new T.Mesh(geo,materials.get(color))
  mesh.scale.set(.06+Math.random()*.09,.06+Math.random()*.09,.045)
  scene.add(mesh)
  const body=world.createRigidBody(R.RigidBodyDesc.dynamic()
   .setTranslation(x*.89,y+i*.045,z+(Math.random()-.5)*.26)
   .setLinvel(-Math.sign(x)*(1+Math.random()*4),1+Math.random()*4,Math.random()*6-3)
   .setAngvel({x:Math.random()*14,y:9,z:5}))
  world.createCollider(R.ColliderDesc.cuboid(mesh.scale.x/2,mesh.scale.y/2,.023).setRestitution(.36),body)
  bits.push({body,mesh,age:0})
  if(bits.length>cfg.debrisLimit)removeBit()
 }
}
const family=await familyPowers(renderer,scene,foreground)
// The girl always carries the same bat as Dad.
function dressTeam(){for(const bat of [dad.bat,family.girl.bat])dressBat(bat,weapon)}
dressTeam()
for(const runner of [dad,family.girl])frosted(runner.group,runner.bat)
// How much sugar has landed on them: white all over after 50 packs.
let sugared=0
let runPhase=0,duoView=0,bulk=0
const keys=new Set()
let side=1,steer=0,row=2,repeatIn=0
let dash=0,touchBoost=false,swipes=new Map()
let lean=0,leanSide=0
// Touch swipes across the aisle whoosh and tip Dad into the move.
// from is where Dad stood when the finger landed: a press may move him before the swipe registers.
function swoosh(dir,from){
 if(Math.abs(dir*(cfg.aisleHalfWidth-1.22)-from)<.3)return
 swooshSound(dir)
 if(!reducedMotion.matches){
  lean=1
  leanSide=dir
 }
}
const tip=new T.Quaternion(),flat=new T.Quaternion(),Z=new T.Vector3(0,0,1)
function tilt(dt){
 lean=Math.max(0,lean-dt/.28)
 const angle=.24*lean*leanSide
 player.rotation.z=angle
 // The shadow stays flat on the floor while he leans.
 flat.setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2)
 shadow.quaternion.copy(tip.setFromAxisAngle(Z,-angle)).multiply(flat)
}
const boostButton=document.querySelector('#boostButton')
function releaseInput(){
 keys.clear()
 swipes.clear()
 steer=dash=repeatIn=lean=0
 tilt(0)
 touchBoost=false
 boostButton.classList.remove('held')
}
const aimKeys={ArrowUp:1,KeyW:1,ArrowDown:-1,KeyS:-1}
function aim(step){
 row=clamp(row+step,0,shop.heights.length-1)
}
pos.set(0,0,level.length/2)
player.rotation.y=Math.PI
const pauseScreen=document.querySelector('#pause')
const resume=document.querySelector('#resume')
function setPaused(next){
 if(next===paused)return
 paused=next
 pauseAudio(paused)
 releaseInput()
 pauseScreen.hidden=!paused
 document.body.classList.toggle('paused',paused)
 if(paused){
  cancelAnimationFrame(frameId)
  resume.focus({preventScroll:true})
 }else{
  last=performance.now()
  frameId=requestAnimationFrame(animate)
 }
}
resume.onclick=()=>setPaused(false)
function activateHelper(){
 if(paused||finished||introTime<introSeconds)return
 family.activate()
}
family.slot.onclick=activateHelper
addEventListener('keydown',e=>{
 if(finished||opening)return
 if(e.key==='Escape'){
  e.preventDefault()
  if(!e.repeat)setPaused(!paused)
  return
 }
 if(paused||e.repeat)return
 if(e.code==='Space'){
  e.preventDefault()
  activateHelper()
  return
 }
 if(e.code in aimKeys||['ShiftLeft','ShiftRight','ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code)){
  e.preventDefault()
  if(e.code in aimKeys&&!keys.has(e.code)){
   aim(aimKeys[e.code])
   repeatIn=.26
  }
  keys.add(e.code)
 }
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',releaseInput)
canvas.style.touchAction='none'
function pointer(e){
 if(paused||finished)return
 steer=e.clientX<innerWidth/2?-1:1
 row=clamp(Math.floor((1-e.clientY/innerHeight)*shop.heights.length),0,shop.heights.length-1)
}
canvas.onpointerdown=e=>{
 if(paused||finished)return
 canvas.setPointerCapture(e.pointerId)
 swipes.set(e.pointerId,{x:e.clientX,y:e.clientY,swiped:false,from:pos.x})
 dash=0
 pointer(e)
}
canvas.onpointermove=e=>{
 const swipe=swipes.get(e.pointerId)
 if(!swipe||paused||finished)return
 const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y
 // A sideways flick dashes Dad across. Restarting from here lets one finger swipe back and forth.
 if(Math.abs(dx)>cfg.swipeDistance&&Math.abs(dx)>Math.abs(dy)*1.3){
  dash=side=Math.sign(dx)
  if(e.pointerType!=='mouse')swoosh(dash,swipe.from)
  swipe.from=dash*(cfg.aisleHalfWidth-1.22)
  swipe.x=e.clientX
  swipe.y=e.clientY
  swipe.swiped=true
  steer=0
 }else if(!swipe.swiped)pointer(e)
}
canvas.onlostpointercapture=e=>{swipes.delete(e.pointerId);steer=0}
boostButton.onpointerdown=e=>{
 e.preventDefault()
 if(paused||finished)return
 boostButton.setPointerCapture(e.pointerId)
 touchBoost=true
 boostButton.classList.add('held')
}
boostButton.onlostpointercapture=()=>{touchBoost=false;boostButton.classList.remove('held')}
boostButton.oncontextmenu=e=>e.preventDefault()

const levelName=document.querySelector('#levelName'),objective=document.querySelector('#objective')
const distance=document.querySelector('#distance'),finish=document.querySelector('#finish')
const advance=document.querySelector('#advance')
function progress(){
 const metres=Math.ceil(level.length-covered)
 const earned=starsFor(broken,level.stars),next=level.stars[earned-1]
 distance.style.transform='scaleX('+covered/level.length+')'
 const text=next?'★'.repeat(earned+1)+' AT '+next:'★★★★★'
 const detail=metres+' M LEFT  •  '+broken+' SMASHED  •  '+text
 if(objective.textContent!==detail)objective.textContent=detail
 objective.classList.toggle('met',!next)
}
// Wifey texts before the first aisle only; Dad gets ready once it has shrunk away.
const wifey=document.querySelector('#wifey')
function message(time,hold){
 const show=time>.2&&time<hold
 if(show&&wifey.hidden)cueSound('collect')
 wifey.hidden=!show
 if(!show)return
 const enter=reducedMotion.matches?1:T.MathUtils.smoothstep(time,.2,.45)
 const leave=T.MathUtils.smoothstep(time,hold-.4,hold)
 if(reducedMotion.matches){
  wifey.style.opacity=1-leave
  wifey.style.transform=''
  return
 }
 // It leaves by shrinking into Dad's chest, wherever he stands on this screen.
 screen.set(pos.x,.6,pos.z).project(camera)
 const dx=(screen.x+1)*innerWidth/2-wifey.offsetLeft-wifey.offsetWidth/2
 const dy=(1-screen.y)*innerHeight/2-wifey.offsetTop-wifey.offsetHeight/2
 wifey.style.opacity=1-T.MathUtils.smoothstep(leave,.8,1)
 wifey.style.transform=`translate(${dx*leave}px,${dy*leave-30*(1-enter)}px) scale(${1-.95*leave})`
}
// Once the text has sunk in, Dad answers it from above his head.
const say=document.querySelector('#say')
function reply(show){
 say.hidden=!show
 if(!show)return
 screen.set(pos.x,1.8,pos.z).project(camera)
 say.style.left=(screen.x+1)*innerWidth/2+'px'
 say.style.top=(1-screen.y)*innerHeight/2+'px'
}
function startAisle(){
 wifey.hidden=true
 reply(false)
 tape=[];broke=[]
 // Only the first aisle gets the full wind-up.
 introSeconds=levelIndex?cfg.chargeSeconds:cfg.messageSeconds+cfg.introSeconds
 levelName.textContent=(levelIndex+1)+' / '+levels.length+'  '+level.name
 levelStart=agorot
 boostStart=boost
 // The counter starts over on every aisle; only the ending shows the whole run.
 sumLabel.textContent='AISLE DAMAGE'
 sum.textContent=shekels(0)
 covered=column=broken=0
 pos.set(0,0,level.length/2)
 row=Math.floor(shop.heights.length/2)
 side=1
 family.start(level,levelIndex===0)
 duoView=bulk=0
 sugared=frost.value=0
 player.scale.setScalar(1)
 crowd.reset()
 if(level.freeBoost)boost=100
 progress()
}
// Saved after each aisle, so closing the page only loses the aisle in progress.
function record(earned,next){
 save.stars[levelIndex]=Math.max(earned,save.stars[levelIndex]||0)
 if(next){
  save.run={total:agorot,boost,aisles:results.map(({broken,damage,girl,cat,giant})=>({broken,damage,girl,cat,giant}))}
 }else{
  save.run=null
  save.best=Math.max(save.best,agorot)
 }
 keep(save)
}
// Five-point star on a 24 by 24 grid.
const STAR='M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2l-6.1 3.4 1.4-6.8L2.2 9.1l6.9-.8z'
// Shared by every filled star: light at the top, orange at the bottom.
const GOLD='<defs><linearGradient id="starGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6a8"/><stop offset=".45" stop-color="#ffd21f"/><stop offset="1" stop-color="#ff8a00"/></linearGradient></defs>'
function complete(){
 finished=true
 duckMusic()
 // The finale and the next aisle start from Dad's usual size.
 bulk=0
 player.scale.setScalar(1)
 const coated=sugared>=1
 sugared=frost.value=0
 // The full meter belongs to Sugar Rush and does not carry into the next aisle.
 if(level.freeBoost)boost=0
 results.push(recordAisle(shop,level,broken,agorot-levelStart,family.collected))
 releaseInput()
 const next=levels[levelIndex+1]
 const earned=starsFor(broken,level.stars)
 const had=bats.filter(isOpen).map(b=>b.id)
 if(coated)save.coated=true
 if(!practice)record(earned,next)
 const fresh=bats.filter(b=>isOpen(b)&&!had.includes(b.id)).map(b=>b.id)
 document.body.classList.add('finished')
 cueSound('finish')
 document.querySelector('#resultTitle').textContent='CLEAR!'
 const rating=document.querySelector('#resultStars')
 // All five white outlines are there from the start. The earned ones then pop in yellow on top, one by one.
 // Under each star, the number of demolished products that earns it.
 const ranges=starRanges(level.stars)
 rating.innerHTML=Array.from({length:MAX_STARS},(_,i)=>'<span'+(i===earned-1?' class="yours"':'')+'><svg viewBox="0 0 24 24" aria-hidden="true" style="--i:'+i+'">'+
  (i?'':GOLD)+'<path class="line" d="'+STAR+'"/>'+
  (i<earned?'<path class="fill" d="'+STAR+'"/>':'')+'</svg><small>'+ranges[i]+'</small></span>').join('')
 // Timed to the fill delays in style.css.
 for(let i=0;i<earned;i++)starSound(i,1.3+i*.28)
 rating.setAttribute('aria-label',earned+' of '+MAX_STARS+' stars. Items for each star: '+ranges.join(', '))
 advance.textContent=(next?next.name.toUpperCase():'SCOREBOARD')+'  ›'
 batPicker(document.querySelector('#bats'),fresh)
 finish.hidden=false
 advance.focus({preventScroll:true})
}
// The run's ending: every aisle's damage, and the family on the pyramid.
function scoreboard(){
 finish.hidden=true
 sumLabel.textContent='TOTAL DAMAGE'
 sum.textContent=shekels(agorot)
 celebration=finale(renderer,results,dad,family,shekels,reducedMotion)
}
advance.onclick=()=>{
 if(!finished)return
 // After the last aisle its card leads to the scoreboard, whose button starts over.
 if(!levels[levelIndex+1]&&!celebration)return scoreboard()
 leave((levelIndex+1)%levels.length)
}
// Play the aisle just cleared again. Its damage comes off the run, and so does
// its place in the saved progress; stars and unlocks already earned stay.
document.querySelector('#retry').onclick=()=>{
 if(!finished||celebration)return
 results.pop()
 agorot=levelStart
 boost=boostStart
 if(!practice){
  save.run=levelIndex?{total:agorot,boost,aisles:results.map(({broken,damage,girl,cat,giant})=>({broken,damage,girl,cat,giant}))}:null
  keep(save)
 }
 leave(levelIndex)
}
function leave(target){
 if(celebration){celebration.stop();celebration=null;results.length=0;resize()}
 finished=false
 finish.hidden=true
 document.body.classList.remove('finished')
 document.body.classList.add('intro')
 const again=target===levelIndex
 levelIndex=target
 if(levelIndex===0&&!again){
  agorot=boost=0
  sum.textContent=shekels(0)
 }
 level=levels[levelIndex]
 shop.dispose()
 shop=shelves(scene,level)
 while(bits.length)removeBit()
 flour.clear()
 powder.clear()
 dust.clear()
 rush=dustIn=0
 setLens(60)
 document.querySelectorAll('.price').forEach(tag=>tag.remove())
 streak.classList.remove('active')
 boostHUD.classList.remove('penalty','using')
 cooldown=remaining=chain=acc=repeatIn=introTime=0
 boosting=false
 startAisle()
 stageMusic()
 last=performance.now()
 frameId=requestAnimationFrame(animate)
}
startAisle()
const cue=document.querySelector('#go')
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let introTime=0
// Later aisles: Dad crouches and leans back for a beat, then springs into the run.
function chargeUp(t){
 const k=T.MathUtils.smoothstep(t,0,.55)
 dad.update(0,side,shop.heights[row],true,.2,0)
 player.scale.set(1+.14*k,1-.2*k,1+.14*k)
 player.position.z=level.length/2+.22*k
 setLens(runLens())
 chase(0,2.44,level.length/2+3.8,0,level.length/2-1.05)
 draw(scene,foreground,camera,0)
}
function intro(dt){
 if(document.hidden)return
 introTime+=dt
 const hold=levelIndex?0:cfg.messageSeconds
 message(introTime,hold)
 const t=clamp((introTime-hold)/(introSeconds-hold),0,1)
 if(t<1&&levelIndex){
  chargeUp(t)
 }else if(t<1){
  dad.ready(t)
  setLens(60)
  const push=reducedMotion.matches?.55:T.MathUtils.smoothstep(t,0,.79)
  const clearance=reducedMotion.matches?3.1:3.1-1.4*T.MathUtils.smoothstep(t,.31,.56)
  const distance=Math.max(2.84-1.08*push,clearance/camera.aspect)
  camera.position.set(-.36+.4*push,.95+.19*push,pos.z-distance)
  camera.lookAt(pos.x,1.02+.19*push,pos.z)
  draw(scene,foreground,camera,0)
  // After the draw, so the bubble follows where the camera is now.
  reply(!levelIndex&&introTime>=hold)
 }else{
  reply(false)
  if(levelIndex){
   player.scale.set(1,1,1)
   pos.z=level.length/2
   dust.kick(dad.foot(heel))
  }
  document.body.classList.remove('intro')
  cueSound('start')
  cue.classList.add('play')
  cue.onanimationend=()=>cue.classList.remove('play')
 }
}
let last=performance.now(),acc=0,frameId
function animate(now){
 if(paused||finished)return
 const dt=clamp((now-last)*.001,0,.05)
 last=now
 if(introTime<introSeconds){
  intro(dt)
  if(introTime<introSeconds){frameId=requestAnimationFrame(animate);return}
 }
 const input=steer||Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))
 if(input){side=Math.sign(input);dash=0}
 const duo=family.active==='girl',giant=family.active==='giant'
 const edge=W-1.22
 if(duo)pos.x=side*.86
 else if(giant){
  dash=0
  pos.x=T.MathUtils.damp(pos.x,0,12,dt)
 }else if(dash){
  const step=dt*cfg.dashSpeed
  pos.x+=clamp(dash*edge-pos.x,-step,step)
  if(pos.x===dash*edge)dash=0
 }else pos.x=clamp(pos.x+input*dt*cfg.lateralSpeed,-edge,edge)
 cooldown=Math.max(0,cooldown-dt)
 if(!cooldown)boostHUD.classList.remove('penalty')
 const held=keys.has('ShiftLeft')||keys.has('ShiftRight')||touchBoost
 const wasBoosting=boosting
 if(level.freeBoost)boost=100
 boosting=held&&!cooldown&&boost>=(boosting?.01:5)
 if(boosting&&!wasBoosting)cueSound('boost')
 if(boosting&&!level.freeBoost)boost=Math.max(0,boost-dt*cfg.boostDrain)
 const travel=Math.min(level.length-covered,dt*(boosting?cfg.boostSpeed:level.speed))
 covered+=travel
 pos.z=level.length/2-covered
 family.collect(dt,covered,pos.x)
 const vertical=Number(keys.has('ArrowUp')||keys.has('KeyW'))-Number(keys.has('ArrowDown')||keys.has('KeyS'))
 if(vertical&&(repeatIn-=dt)<=0){aim(vertical);repeatIn=.14}
 crowd.update(dt,pos,travel,side,shop.heights[row],level.length-covered,giant)
 bulk=T.MathUtils.damp(bulk,giant?1:0,9,dt)
 player.scale.setScalar(1+(cfg.family.giant.size-1)*bulk)
 const stride=travel/cfg.speed
 runPhase+=stride*1.14
 const sweep=Math.sin(covered*Math.PI*2)*.18
 dad.update(stride,side,shop.heights[row],boosting,runPhase,sweep)
 tilt(dt)
 duoView=T.MathUtils.damp(duoView,duo?1:0,10,dt)
 const focusX=pos.x*(1-duoView)
 chase(focusX*.46,2.44+.33*duoView+1.1*bulk,pos.z+3.8+.66*duoView+1.35*bulk,focusX*.62,pos.z-1.05)
 camera.updateMatrixWorld()
 family.run(dt,pos,side,shop.heights[row],boosting,runPhase,sweep,stride,shop,breakBox)
 effects(dt,duo)
 // Process each column once, even if boost crosses multiple products per frame.
 while(column<shop.columns.length&&(column+.5)/3<=covered+.2){
  let felled=0
  for(const item of shop.columns[column]){
   if(item.broken)continue
   if(giant){
    breakBox(item,felled%5!==0,felled===0)
    felled++
    continue
   }
   if(item.row!==row)continue
   const dadHit=side*item.x>0&&Math.abs(item.x-pos.x)<cfg.reach
   const girlHit=duo&&side*item.x<0&&Math.abs(item.x+pos.x)<cfg.reach
   if(dadHit||girlHit)breakBox(item)
  }
  column++
 }
 family.tick(dt)
 frost.value=T.MathUtils.damp(frost.value,sugared,5,dt)
 // The streak can't run out while he is giant.
 if(giant)remaining=cfg.streakSeconds
 progress()
 updateBits(dt)
 flour.update(dt)
 powder.update(dt)
 if(remaining>0){
  remaining=Math.max(0,remaining-dt)
  bar.style.transform='scaleX('+remaining/cfg.streakSeconds+')'
  if(!remaining){chain=0;streak.classList.remove('active')}
 }
 updateBoost()
 film(dt,boosting,sweep,stride)
 draw(scene,foreground,camera,cfg.speedBlur*(1+(boosting?.55:0)+.38*remaining/cfg.streakSeconds),rush,rushClock)
 if(covered>=level.length){complete();return}
 frameId=requestAnimationFrame(animate)
}
function film(dt,boosting,sweep,stride){
 const {girl,cat}=family
 tape.push({dt,boosting,sweep,stride,side,aim:shop.heights[row],phase:runPhase,
  x:pos.x,z:pos.z,lean:player.rotation.z,scale:player.scale.x,frost:frost.value,broke,
  girl:girl.group.visible&&girl.group.position.clone(),
  cat:cat.group.visible&&[cat.group.position.clone(),cat.group.rotation.clone()]})
 broke=[]
}
// Watch the aisle again from in front of Dad. Nothing is scored: the shelves are
// filled back up, and the same products break at the same moments.
const card=document.querySelector('#finish'),skip=document.querySelector('#skip')
let rerun=null
function watch(){
 if(!finished||celebration||rerun||!tape.length)return
 const {girl,cat}=family
 const actors=[player,girl.group,cat.group].map(g=>({g,position:g.position.clone(),rotation:g.rotation.clone(),scale:g.scale.clone(),visible:g.visible}))
 for(const frame of tape)for(const {item} of frame.broke)shop.show(item,true)
 function clear(){
  while(bits.length)removeBit()
  flour.clear();powder.clear();dust.clear()
  document.querySelectorAll('.price').forEach(tag=>tag.remove())
 }
 clear()
 card.hidden=true
 skip.hidden=false
 skip.focus({preventScroll:true})
 let index=0,clock=0,due=0,hold=.9,then=performance.now(),id
 function step(frame){
  pos.x=frame.x;pos.z=frame.z
  player.rotation.z=frame.lean
  player.scale.setScalar(frame.scale)
  dad.update(frame.stride,frame.side,frame.aim,frame.boosting,frame.phase,frame.sweep)
  girl.group.visible=!!frame.girl
  if(frame.girl){
   girl.group.position.copy(frame.girl)
   girl.update(frame.stride,-frame.side,frame.aim,frame.boosting,frame.phase,frame.sweep)
  }
  cat.group.visible=!!frame.cat
  if(frame.cat){
   cat.group.position.copy(frame.cat[0])
   cat.group.rotation.copy(frame.cat[1])
   cat.update(frame.dt,clock,false,false)
  }
  frost.value=frame.frost
  for(const {item,quiet,chain} of frame.broke){
   shop.show(item,false)
   if(!quiet)crash(item,chain)
  }
  if(frame.boosting){
   dust.kick(dad.foot(heel),1)
  }
 }
 // The camera runs backwards ahead of him, down the aisle.
 function shoot(){
  const k=1+.35*tallness()
  setLens(runLens())
  camera.position.set(pos.x*.3,1.04+.95*k,pos.z-3.9*k)
  camera.lookAt(pos.x*.5,1.04,pos.z+.4)
 }
 function frame(now){
  const dt=clamp((now-then)*.001,0,.05)
  then=now
  clock+=dt
  while(index<tape.length&&due<=clock){step(tape[index]);due+=tape[index].dt;index++}
  shoot()
  updateBits(dt);flour.update(dt);powder.update(dt);dust.update(dt)
  draw(scene,foreground,camera,0)
  // A beat on the last shot, so the final hits can land.
  if(index>=tape.length&&(hold-=dt)<=0)return rerun()
  id=requestAnimationFrame(frame)
 }
 rerun=()=>{
  cancelAnimationFrame(id)
  rerun=null
  // Skipping still leaves the shelves as the run left them.
  for(const frame of tape)for(const {item} of frame.broke)shop.show(item,false)
  clear()
  frost.value=0
  for(const {g,position,rotation,scale,visible} of actors){
   g.position.copy(position);g.rotation.copy(rotation);g.scale.copy(scale);g.visible=visible
  }
  skip.hidden=true
  card.hidden=false
  setLens(runLens())
  chase(pos.x*.46,2.44,pos.z+3.8,pos.x*.62,pos.z-1.05)
  draw(scene,foreground,camera,0)
  document.querySelector('#watch').focus({preventScroll:true})
 }
 id=requestAnimationFrame(frame)
}
document.querySelector('#watch').onclick=watch
skip.onclick=()=>rerun?.()
addEventListener('keydown',e=>{if(e.key==='Escape'&&rerun){e.preventDefault();rerun()}})
function effects(dt,duo){
 rush=T.MathUtils.damp(rush,boosting?1:0,boosting?12:6,dt)
 rushClock+=dt
 setLens(runLens()+(reducedMotion.matches?0:11*rush*(1-.5*tallness())))
 dustIn-=dt
 if(boosting&&dustIn<=0){
  dustIn=.028
  dust.kick(dad.foot(heel))
  if(duo&&family.girl.foot)dust.kick(family.girl.foot(heel))
 }
 dust.update(dt)
}
function updateBits(dt){
 if(bits.length){
  acc+=dt
  while(acc>=1/60){world.step();acc-=1/60}
  for(const b of bits){
   b.age+=dt;b.mesh.position.copy(b.body.translation());b.mesh.quaternion.copy(b.body.rotation())
   if(b.age>1.25)b.mesh.scale.multiplyScalar(Math.exp(-dt*8))
  }
  while(bits[0]?.age>1.65)removeBit()
 }
 }
function updateBoost(){
 charge.style.transform='scaleX('+boost/100+')'
 const display=Math.floor(boost)+'%'
 if(percent.textContent!==display)percent.textContent=display
 boostHUD.classList.toggle('using',boosting)
 boostButton.classList.toggle('empty',!boosting&&boost<5)
 boostButton.style.setProperty('--fill',boost.toFixed(1)+'%')
 }
function askContinue(run){
 const panel=document.querySelector('#saved'),yes=document.querySelector('#continue'),no=document.querySelector('#restart')
 const next=run.aisles.length
 document.querySelector('#savedStats').textContent='Aisle '+(next+1)+' / '+levels.length+'  •  '+levels[next].name+'  •  '+shekels(run.total)
 batPicker(document.querySelector('#savedBats'))
 panel.hidden=false
 return new Promise(done=>{
  const pick=value=>{panel.hidden=true;done(value)}
  // A short pause, so the tap that left the title screen cannot also choose.
  setTimeout(()=>{
   yes.onclick=()=>pick(true)
   no.onclick=()=>pick(false)
   yes.focus({preventScroll:true})
  },400)
 })
}
// A save holds only each aisle's numbers. Stock its shelves again and take that
// many products at random, so its pyramid tier still has things to pile up.
function rebuild(level,{broken,damage,...collected}){
 const stocked=shelves(scene,level),items=stocked.columns.flat()
 for(let i=0;i<Math.min(broken,items.length);i++){
  const j=i+Math.floor(Math.random()*(items.length-i));
  [items[i],items[j]]=[items[j],items[i]]
  items[i].broken=true
 }
 const result=recordAisle(stocked,level,broken,damage,collected)
 stocked.dispose()
 return result
}
function restore(run){
 results.push(...run.aisles.map((aisle,i)=>rebuild(levels[i],aisle)))
 agorot=run.total
 boost=Math.min(100,run.boost)
 sum.textContent=shekels(agorot)
 levelIndex=run.aisles.length
 level=levels[levelIndex]
 shop.dispose()
 shop=shelves(scene,level)
 document.body.classList.add('intro')
 introTime=0
 startAisle()
}
document.querySelector('#loading').remove()
// Links to a specific aisle skip straight to the action.
if(!practice){
 // The title keeps its cereal boxes, whichever aisle the run opens on.
 shop.dispose()
 shop=shelves(scene,levels.find(l=>l.type==='food'),{full:true})
 await titleScreen(renderer,shop,family,reducedMotion)
 shop.dispose()
 shop=shelves(scene,level)
 if(save.run&&await askContinue(save.run))restore(save.run)
 else if(save.run){save.run=null;keep(save)}
}
opening=false
stageMusic()
resize()
last=performance.now()
frameId=requestAnimationFrame(animate)
