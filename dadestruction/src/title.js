import * as T from 'three'
import {character} from './character'
import {config} from './config'
import {twinkle} from './stars'
import {opening,OPENING} from './opening'
import {snack} from './snack'
import {floaters} from './floaters'
import {DAD_POSE,GIRL_POSE,CAT_POSE,poseValues} from './title-poses'
import {posePanel} from './pose-panel'
import {stageMusic,swellMusic} from './music'
import {audioReady,soundOn,letterSound,cueSound,stampSound} from './audio'

const NAME='DADESTRUCTION'
// Seconds: the letters slam, then the subtitle is stamped.
// The explosion and the family's entrance come before zero, in opening.js.
const LETTER=.11,STAMP=1.95,SNACK=2.25,READY=3
// Pack colors thrown out by the explosion.
const PACKS=['#1482e9','#ffb421','#13ae79','#6532ad','#ee3434','#05acb8','#ed4172']

// Opening sequence. Resolves once the player clicks to start.
export async function titleScreen(renderer,shop,family,reduced){
 const panel=document.querySelector('#title'),heading=panel.querySelector('h1')
 heading.setAttribute('aria-label',NAME)
 const glyphs=[...NAME].map((letter,i)=>{
  const span=document.createElement('span')
  span.textContent=span.dataset.letter=letter
  span.ariaHidden='true'
  if(i<3)span.className='dad'
  span.style.setProperty('--delay',.15+i*LETTER+'s')
  span.style.setProperty('--tilt',[-7,5,-3,6,-5,3,-6,4,-3,6,-4,5,-6][i]+'deg')
  span.style.setProperty('--drop',[0,.05,-.04,.03,-.05,.04,0,-.05,.05,-.03,.04,-.04,.03][i]+'em')
  return span
 })
 // DAD sits on its own line above the rest of the word.
 const lines=[glyphs.slice(0,3),glyphs.slice(3)].map(group=>{
  const line=document.createElement('div')
  line.append(...group)
  return line
 })

 // Cheerful doubles of the runners, so their in-game faces stay as they are.
 const [dad,girl]=await Promise.all([
  character('dad',1.85,{brows:{tilt:.2,arch:.02,height:-.05},mouth:{width:1.25,smile:.07,open:0,thickness:.02}}),
  character('girl',config.family.girl.height,{mouth:{width:1.25,smile:.11,open:.12}})
 ])
 const {cat}=family,cast=[dad,girl,cat],home=cat.group.parent
 const saved={position:cat.group.position.clone(),rotation:cat.group.rotation.clone(),visible:cat.group.visible,scale:cat.group.scale.clone()}
 const stage=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.1,60)
 camera.position.z=5
 const key=new T.DirectionalLight(0xfff6e6,2.3)
 key.position.set(-2.5,5,6);key.castShadow=true
 key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.03
 Object.assign(key.shadow.camera,{left:-4,right:4,top:4,bottom:-3,near:1,far:16})
 stage.add(key,new T.HemisphereLight(0xfff8f2,0xb58f86,1.75))
 for(const s of [-1,1]){
  const rim=new T.DirectionalLight(0x8fd8ff,2.4)
  rim.position.set(s*4,3,-5)
  stage.add(rim)
 }
 // No visible ground, only a soft spot under each pair of feet, so no edge crosses the backdrop.
 const spot=document.createElement('canvas'),ink=spot.getContext('2d')
 spot.width=spot.height=64
 const fade=ink.createRadialGradient(32,32,0,32,32,32)
 fade.addColorStop(0,'#04113fb0');fade.addColorStop(.5,'#04113f70');fade.addColorStop(1,'#04113f00')
 ink.fillStyle=fade;ink.fillRect(0,0,64,64)
 const shade=new T.MeshBasicMaterial({map:new T.CanvasTexture(spot),transparent:true,depthWrite:false})
 const floor=new T.PlaneGeometry(1,1),spots=[1.5,1.1].map(size=>{
  const mesh=new T.Mesh(floor,shade)
  mesh.rotation.x=-Math.PI/2
  mesh.scale.setScalar(size)
  mesh.visible=false
  stage.add(mesh)
  return mesh
 })

 cast.forEach(({group},i)=>{
  stage.add(group)
  group.visible=false
  group.position.set(0,0,0)
  group.traverse(part=>{if(part.isMesh)part.castShadow=true})
 })

 // Real stock from the first aisle, for the explosion.
 const kinds=new Map()
 for(const column of shop.columns.slice(0,60))for(const item of column)if(!kinds.has(item.p))kinds.set(item.p,item)
 const stock=[...kinds.values()].filter(item=>item.list)
 const packs=stock.length?PACKS.map(color=>{
  const {list,id}=stock.find(item=>item.p.color===color)||stock[0]
  const mesh=new T.Mesh(list.mesh.geometry,list.mesh.material)
  list[id].decompose(new T.Vector3(),new T.Quaternion(),mesh.scale)
  mesh.scale.multiplyScalar(.84)
  return mesh
 }):[]
 const stars=twinkle(stage)
 // Put a point at a screen position (0 to 1 from the top left) and depth.
 const toward=new T.Vector3()
 function place(target,x,y,z){
  toward.set(x*2-1,1-y*2,.5).unproject(camera).sub(camera.position)
  target.copy(camera.position).addScaledVector(toward,(z-camera.position.z)/toward.z)
 }
 const around=packs.length?floaters(stage,packs):null
 const treat=packs.length?snack(stage,packs[1]):null
 const burst=opening({stage,camera,packs})
 const stances=[DAD_POSE,GIRL_POSE,CAT_POSE].map(poseValues),sizes=cast.map(({group})=>group.scale.x)
 function stand(i){
  const {leftRight,nearFar,size,turn,lean}=stances[i].body,{group}=cast[i]
  group.position.x=leftRight
  group.position.z=nearFar
  group.scale.setScalar(sizes[i]*size)
  group.rotation.set(0,T.MathUtils.degToRad(turn),T.MathUtils.degToRad(lean))
  spots[i]?.position.set(leftRight,.005,nearFar)
 }
 cast.forEach((_,i)=>stand(i))

 // Seat the cat on the girl's head, wherever her pose puts it.
 const seat=new T.Vector3(),tip=new T.Quaternion(),offset=new T.Vector3()
 function perch(come){
  const {leftRight,upDown,nearFar,turn,lean}=stances[2].body
  girl.crown(seat,tip)
  cat.group.rotation.set(0,T.MathUtils.degToRad(turn),T.MathUtils.degToRad(lean))
  cat.group.quaternion.premultiply(tip)
  cat.group.position.copy(offset.set(leftRight,upDown,nearFar).multiplyScalar(come).applyQuaternion(tip)).add(seat)
 }

 // Everyone watches the pointer, and looks ahead when there is none.
 const pointer={x:0,y:0,active:false},gazes=cast.map(()=>({x:0,y:0})),eyeLine=new T.Vector3()
 function follow(e){pointer.x=e.clientX;pointer.y=e.clientY;pointer.active=true}
 function forget(){pointer.active=false}
 addEventListener('pointermove',follow)
 addEventListener('pointerdown',follow)
 document.documentElement.addEventListener('pointerleave',forget)
 let turn=0
 function watch(dt){
  turn++
  cast.forEach((actor,i)=>{
   const gaze=gazes[i]
   let x=0,y=0
   if(pointer.active){
    eyeLine.copy(actor.group.position)
    eyeLine.y+=[1.33,1.05,.6][i]
    eyeLine.project(camera)
    x=pointer.x-(eyeLine.x+1)/2*innerWidth
    y=(1-eyeLine.y)/2*innerHeight-pointer.y
    const far=Math.hypot(x,y)||1,pull=Math.min(1,far/(innerHeight*.3))/far
    x*=pull;y*=pull
   }
   gaze.x=T.MathUtils.damp(gaze.x,x,14,dt)
   gaze.y=T.MathUtils.damp(gaze.y,y,14,dt)
   // Painted faces take turns, one repaint per frame.
   if(i===2||turn%2===i)actor.look?.(gaze.x,gaze.y)
  })
 }

 const color=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha(),shadows=renderer.shadowMap.enabled
 renderer.setClearColor(0,0)
 renderer.shadowMap.enabled=true
 document.body.classList.add('opening')
 panel.hidden=false

 // Enter and Space stand in for a click; other keys do nothing here.
 const usable=e=>(e.key==='Enter'||e.key===' ')&&!(e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.target.id==='sound')
 // Start the sound now where the browser allows it before a press.
 let unheard=!await audioReady()&&!reduced.matches
 // Quiet under the letters, then up to full for the family shot.
 stageMusic(.45)
 heading.replaceChildren()

 let finish,frame,age=-OPENING,last=performance.now(),shake=0,letters=0,spelling=false,stamped=false,stampHeard=false,ready=false
 function skip(){
  age=Math.max(age,READY)
  panel.classList.add('skip')
 }
 // Run the sequence again from the explosion.
 function replay(){
  age=-OPENING;letters=0
  burst.reset()
  spelling=stamped=stampHeard=ready=false
  panel.classList.remove('stamped','ready','skip')
  heading.replaceChildren()
  for(const {group} of cast)group.visible=false
  for(const mesh of spots)mesh.visible=false
  swellMusic(.45)
 }
 if(reduced.matches)skip()
 function render(now){
  const dt=Math.min(.05,(now-last)/1000)
  last=now
  if(!document.hidden)age+=dt
  // The letters start their own animations as they are added.
  if(!spelling&&age>=0){
   spelling=true
   heading.replaceChildren(...lines)
  }
  while(letters<NAME.length&&age>.35+letters*LETTER){
   if(age<READY)letterSound(letters,NAME.length)
   letters++
  }
  if(!stamped&&age>=STAMP-.2){
   stamped=true
   panel.classList.add('stamped')
  }
  if(!stampHeard&&age>=STAMP){
   stampHeard=true
   if(age<READY)stampSound()
  }
  if(!ready&&age>=READY){
   ready=true
   panel.classList.add('ready')
   swellMusic()
   cueSound('shine')
  }
  // Hold the poses with a slow breath.
  dad.lounge(burst.pose(age,0,stances[0]),Math.sin(age*1.7))
  girl.lounge?.(burst.pose(age,1,stances[1]),Math.sin(age*1.7+1))
  const come=burst.enter(age,cast,i=>{
   stand(i)
   cast[i].group.position.y=stances[i].body.upDown
  })
  ;[dad,girl].forEach(({group},i)=>{
   spots[i].visible=come>.9
   spots[i].position.set(group.position.x,.005,group.position.z)
  })
  cat.loaf?.(age,stances[2])
  // Eyes stay open until everyone is in their pose.
  if(age>.1)for(const actor of cast)actor.blink?.(dt)
  perch(come)
  shake=reduced.matches?0:shake*Math.exp(-dt*8)
  camera.aspect=innerWidth/innerHeight
  const half=Math.tan(T.MathUtils.degToRad(15))
  // Wide screens crop in beside the logo; tall ones show everyone below it.
  const wide=camera.aspect>1.15
  const distance=wide?Math.max(4.1,1.86/camera.aspect/half):1.5/camera.aspect/half
  const view=distance*half*2,middle=wide?1.85-.26*view:.3*view,focus=wide?0:.86
  const orbit=reduced.matches?0:.05*Math.sin(age*.45)
  camera.position.set(focus+Math.sin(orbit)*distance,.95,Math.cos(orbit)*distance)
  camera.lookAt(focus+shake*.035*Math.sin(age*63),middle+shake*.05*Math.sin(age*80),0)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  shake=Math.max(shake,burst.update(age))
  const logo=panel.querySelector('#logo'),words=logo.getBoundingClientRect()
  around?.update(age-STAMP,camera,place,logo,reduced.matches)
  treat?.update(age-SNACK,camera,place,logo,heading,reduced.matches)
  // 0 on the title, 1 at a comfortable distance from it.
  const clear=(x,y)=>{
   const h=innerHeight,dx=Math.max(words.left-x*innerWidth,x*innerWidth-words.right,0),dy=Math.max(words.top-y*h,y*h-words.bottom,0)
   return T.MathUtils.smoothstep(Math.hypot(dx,dy)/h,.012,.055)
  }
  stars.update(age-READY,camera,clear,reduced.matches)
  watch(dt)
  renderer.clear()
  renderer.render(stage,camera)
  frame=requestAnimationFrame(render)
 }
 frame=requestAnimationFrame(render)

 // ?dev in the address opens sliders for everyone's pose. The title then stays put
 // until its Start button is pressed, so stray clicks do no harm.
 const tuning=new URLSearchParams(location.search).has('dev')
 let closePanel
 if(tuning){
  skip()
  closePanel=posePanel({
   change(i,values){stances[i]=values;stand(i);cast[i].group.position.y=values.body.upDown},
   replay(){unheard=false;replay()},
   start:()=>finish()
  })
 }

 return new Promise(resolve=>{
  // Once the prompt shows, a press starts the game. Before that it finishes the
  // sequence, or plays it again with sound if the browser kept it silent.
  let replayed=false
  function press(e){
   if(tuning)return
   if(e.type==='keydown'){
    if(!usable(e))return
    e.preventDefault()
   }
   if(ready||replayed)finish()
   else if(unheard&&soundOn()){
    unheard=false
    replayed=true
    replay()
   }else skip()
  }
  finish=()=>{
   cancelAnimationFrame(frame)
   closePanel?.()
   removeEventListener('keydown',press)
   removeEventListener('pointermove',follow)
   removeEventListener('pointerdown',follow)
   document.documentElement.removeEventListener('pointerleave',forget)
   panel.removeEventListener('click',press)
   cueSound('finish')
   panel.hidden=true
   panel.classList.remove('stamped','ready','skip')
   document.body.classList.remove('opening')
   renderer.setClearColor(color,alpha)
   renderer.shadowMap.enabled=shadows
   cat.rest?.()
   home.add(cat.group)
   cat.group.position.copy(saved.position)
   cat.group.rotation.copy(saved.rotation)
   cat.group.visible=saved.visible
   cat.group.scale.copy(saved.scale)
   stars.dispose()
   burst.dispose()
   treat?.dispose()
   around?.dispose()
   key.shadow.dispose()
   floor.dispose();shade.map.dispose();shade.dispose()
   resolve()
  }
  addEventListener('keydown',press)
  panel.addEventListener('click',press)
 })
}
