import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {pileSound,dropSound,cueSound} from './audio'

const SIZE={food:.66,bakery:.7,games:.8,toys:.7,tech:.76,tv:1.12,coffee:.74,sugar:.72}
const TONE={food:['#1973c8','#69edff'],bakery:['#b8521f','#ffc56b'],games:['#4527b8','#c6ff5a'],toys:['#c91d68','#ff89cc'],tech:['#008475','#64ffca'],tv:['#7136ca','#d9a0ff'],coffee:['#7a4020','#ffd9a0'],sugar:['#2f6fd6','#ffffff']}
const DEPTH=2.4,SUMMIT=6
// The family is drawn larger on the summit so the dancing reads on a phone.
const STAR=1.6,TOP=3.75
const RAIN=[50,38,32,28,22,18,16,16]
const EVERY=1.15,FALL=.34,POUR=.9

// Keep one model of each broken product. Textures live in canvases, so they
// upload again for the finale even after the aisle has been disposed.
export function recordAisle(shop,level,broken,damage,collected){
 const stock=new Map(),order=[]
 for(const column of shop.columns)for(const item of column){
  if(!item.broken)continue
  if(!stock.has(item.p))stock.set(item.p,item)
  order.push(item.p)
 }
 const kinds=[...stock.keys()]
 const models=[]
 for(const item of stock.values()){
  const turn=new T.Matrix4().makeRotationY(Math.sign(item.x)*Math.PI/2)
   .multiply(new T.Matrix4().makeTranslation(-item.x,-item.y,-item.z))
  const box=new T.Box3(),bounds=new T.Box3()
  const parts=(item.parts||[item]).map(({list,id})=>{
   const {geometry,material}=list.mesh,matrix=turn.clone().multiply(list[id])
   geometry.computeBoundingBox()
   box.union(bounds.copy(geometry.boundingBox).applyMatrix4(matrix))
   return {geometry,material,matrix}
  })
  const size=box.getSize(new T.Vector3()),scale=SIZE[level.type]/Math.max(size.x,size.y,size.z)
  const centre=box.getCenter(new T.Vector3())
  const fit=new T.Matrix4().makeScale(scale,scale,scale)
   .multiply(new T.Matrix4().makeTranslation(-centre.x,-centre.y,-centre.z))
  for(const part of parts)part.matrix.premultiply(fit)
  models.push({parts,half:size.multiplyScalar(scale/2)})
 }
 return {level,broken,damage,...collected,models,order:order.map(p=>kinds.indexOf(p))}
}

function makeSlab(result,w,h,stats){
 const [tone,rim]=TONE[result.level.type]
 const face=document.createElement('canvas')
 face.width=Math.round(w*200);face.height=Math.round(h*200)
 const g=face.getContext('2d'),mid=face.width/2
 const wash=g.createLinearGradient(0,0,face.width,0)
 wash.addColorStop(0,tone);wash.addColorStop(.3,'#101f3c');wash.addColorStop(.7,'#101f3c');wash.addColorStop(1,tone)
 g.fillStyle=wash;g.fillRect(0,0,face.width,face.height)
 g.fillStyle=rim;g.fillRect(0,0,face.width,13)
 g.textAlign='center';g.textBaseline='middle'
 const write=(text,y,size,color)=>{
  g.font='900 '+size+'px Rubik, Arial, sans-serif'
  g.fillStyle='#081126';g.fillText(text,mid,y+size*.09,face.width*.92)
  g.fillStyle=color;g.fillText(text,mid,y,face.width*.92)
 }
 // Tall tiers on narrow screens get larger lettering, centred on the face.
 const grow=Math.min(1.5,h),top0=face.height/2-100*grow
 write(result.level.name.toUpperCase(),top0+76*grow,80*grow,rim)
 write(stats.toUpperCase(),top0+150*grow,50*grow,'#fff')
 const map=new T.CanvasTexture(face)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const side=new T.MeshStandardMaterial({color:tone}),top=new T.MeshStandardMaterial({color:rim})
 const mesh=new T.Mesh(new T.BoxGeometry(w,h,DEPTH),[side,side,top,side,new T.MeshBasicMaterial({map}),side])
 mesh.castShadow=mesh.receiveShadow=true
 mesh.visible=false
 return mesh
}

export function finale(renderer,results,dad,family,shekels,reduced){
 const panel=document.querySelector('#finale'),pile=document.querySelector('#pile')
 const tally=document.querySelector('#tally'),replay=document.querySelector('#replay')
 const {girl,cat,ring}=family
 const cast=[dad,girl,cat],parent=dad.group.parent
 const count=results.length
 // The heap takes the screen's shape: wide in landscape, narrow and tall on a phone.
 const aspect=innerWidth/innerHeight
 const wide=T.MathUtils.clamp((aspect-.5)/.7,0,1),blend=(tall,flat)=>T.MathUtils.lerp(tall,flat,wide)
 const STEP=blend(.9,1.75),margin=blend(.9,2.25),air=blend(.8,1.6),band=blend(.65,.69)
 const base=blend(SUMMIT+.9*(count-1),Math.max(11.5,SUMMIT+1.75*(count-1))),edge=base/2+margin
 const H=T.MathUtils.clamp((band*(edge*2+air)/aspect-TOP)/count,1,2.2),summit=count*H
 const width=i=>base-STEP*i
 const stage=new T.Scene(),camera=new T.PerspectiveCamera(26,1,1,120)
 const sun=new T.DirectionalLight(0xfff4d3,2.3)
 sun.position.set(-5,9,12);sun.target.position.set(0,2,0)
 sun.castShadow=true
 sun.shadow.mapSize.set(2048,2048)
 sun.shadow.normalBias=.03
 Object.assign(sun.shadow.camera,{left:-12,right:12,top:19,bottom:-10,near:1,far:40})
 stage.add(sun,sun.target,new T.HemisphereLight(0xffffff,0xffdcc4,2.1))
 const floor=new T.Mesh(new T.BoxGeometry(edge*2+.6,.5,DEPTH+.9),new T.MeshStandardMaterial({color:'#24457f'}))
 floor.position.y=-.25;floor.receiveShadow=true
 stage.add(floor)

 const world=new R.World({x:0,y:-18,z:0})
 const wall=(x,y,z,w,h,d)=>world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z).setFriction(.8))
 wall(0,-.5,0,40,1,20)
 // Unseen glass keeps the heap on the steps and off the labels.
 for(const s of [-1,1]){
  wall(0,20,s*(DEPTH/2+.5),40,40,1).setFriction(0)
  wall(s*(edge+.5),20,0,1,40,20)
 }

 const describe=({broken,damage,girl,cat,giant=0})=>broken+' smashed · '+(girl+cat+giant)+' collected · '+shekels(damage)
 const tiers=results.map((result,i)=>{
  const slab=makeSlab(result,width(i),H,result.broken+' smashed · '+shekels(result.damage))
  stage.add(slab)
  // Sample the whole aisle evenly so the heap keeps its real mix.
  const {order}=result,total=Math.min(order.length,RAIN[i])
  const picks=Array.from({length:total},(_,n)=>order[Math.floor(n*order.length/total)])
  const batches=result.models.map((model,m)=>{
   const capacity=Math.max(1,picks.filter(k=>k===m).length)
   const meshes=model.parts.map(part=>{
    const mesh=new T.InstancedMesh(part.geometry,part.material,capacity)
    mesh.count=0
    mesh.frustumCulled=false
    mesh.castShadow=mesh.receiveShadow=true
    stage.add(mesh)
    return mesh
   })
   return {model,meshes,bodies:[]}
  })
  return {slab,batches,picks,total,dropped:0,landed:false,cleared:false,start:.2+EVERY*i}
 })

 // Text copy of the slabs for screen readers.
 for(const result of results){
  const line=document.createElement('p')
  line.textContent=result.level.name+': '+describe(result)
  pile.append(line)
 }
 const total=key=>results.reduce((sum,r)=>sum+r[key],0)
 tally.textContent=total('broken')+'\u00a0SMASHED   /   '+total('girl')+'\u00a0DOUBLE\u00a0BAT   /   '+total('cat')+'\u00a0CAT\u00a0BERSERK   /   '+results.reduce((sum,r)=>sum+(r.giant||0),0)+'\u00a0GIANT\u00a0DAD'

 const original=cast.map(({group})=>[group.position.clone(),group.rotation.clone(),group.scale.clone()])
 cast.forEach(({group},i)=>{
  stage.add(group)
  group.visible=false
  group.position.set([0,-1.45,1.31][i]*STAR,summit,.25)
  group.scale.multiplyScalar(STAR)
  group.rotation.set(0,[0,.08,-.39][i],0)
  group.traverse(part=>{if(part.isMesh)part.castShadow=true})
 })
 ring.visible=dad.bat.visible=girl.bat.visible=false

 const color=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
 const shadows=renderer.shadowMap.enabled
 renderer.setClearColor(0,0)
 renderer.shadowMap.enabled=true
 document.body.classList.add('victory')
 panel.hidden=false
 replay.onclick=()=>document.querySelector('#advance').click()

 let viewHeight=1
 function resize(){
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
  renderer.setSize(innerWidth,innerHeight,false)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  // The heap fills the band between the title and the tally.
  viewHeight=Math.max((summit+TOP)/band,(edge*2+air)/camera.aspect)
 }
 resize();addEventListener('resize',resize)

 // Upright phones move in on the family once the pyramid is built, and a swipe
 // travels down it to read each aisle. scroll runs from 0 (summit) to 1 (floor).
 const upright=matchMedia('(pointer: coarse) and (orientation: portrait)')
 let scroll=0,glide=0,near=0,grip=null,travel=1
 const press=e=>{
  if(!upright.matches||!party||e.target===replay)return
  grip={id:e.pointerId,y:e.clientY,time:performance.now()}
  glide=0
  panel.setPointerCapture(e.pointerId)
 }
 const drag=e=>{
  if(grip?.id!==e.pointerId)return
  const now=performance.now(),step=(grip.y-e.clientY)/travel
  glide=step/Math.max(.016,(now-grip.time)/1000)
  scroll=T.MathUtils.clamp(scroll+step,0,1)
  grip.y=e.clientY;grip.time=now
  if(scroll>.04)panel.classList.add('scrolled')
 }
 const release=e=>{
  if(grip?.id!==e.pointerId)return
  if(performance.now()-grip.time>90)glide=0
  grip=null
 }
 panel.addEventListener('pointerdown',press)
 panel.addEventListener('pointermove',drag)
 panel.addEventListener('pointerup',release)
 panel.addEventListener('pointercancel',release)

 const random=(a,b)=>a+Math.random()*(b-a)
 const bodies=()=>tiers.flatMap(t=>t.batches.flatMap(b=>b.bodies))
 let shake=0,clack=0
 function drop(tier,i,height){
  const n=tier.dropped++,s=n%2?1:-1
  const batch=tier.batches[tier.picks[n]],{half}=batch.model
  const ledge=i?STEP/2:edge-base/2
  // Tumble mostly in the picture plane so the printed fronts face the camera.
  const spin=new T.Quaternion().setFromEuler(new T.Euler(random(-.35,.35),random(-.55,.55),random(-3.1,3.1)))
  const body=world.createRigidBody(R.RigidBodyDesc.dynamic()
   .setTranslation(s*(width(i)/2+ledge*random(.25,.75)),height,random(-.6,.6))
   .setRotation(spin)
   .setLinvel(random(-.5,.5),-6,0)
   .setAngvel({x:random(-1,1),y:random(-1,1),z:random(-8,8)})
   .setCcdEnabled(true))
  world.createCollider(R.ColliderDesc.cuboid(half.x,half.y,half.z).setRestitution(.22).setFriction(.8),body)
  batch.bodies.push(body)
  return s
 }
 // Sweep strays off a step before the next slab comes down on it.
 function clear(i,hard){
  const rim=width(i)/2
  for(const body of bodies()){
   const p=body.translation()
   if(Math.abs(p.x)>rim+.3||p.y<i*H-.15)continue
   const s=Math.sign(p.x)||1
   if(hard)body.setTranslation({x:s*(rim+.5),y:Math.max(p.y,i*H+.5),z:p.z},true)
   body.setLinvel({x:s*(hard?1:7),y:hard?1:4,z:0},true)
  }
 }
 // Nothing may come to rest on the summit, where it would stand in front of the
 // family: whatever bounces up there is flicked off to the nearer side.
 function sweepSummit(hard){
  const rim=width(count-1)/2
  for(const body of bodies()){
   const p=body.translation()
   if(p.y<summit-.15||p.y>summit+2.5||Math.abs(p.x)>rim+.3)continue
   const s=Math.sign(p.x)||1
   if(hard)body.setTranslation({x:s*(rim+.6),y:p.y+.3,z:p.z},true)
   body.setLinvel({x:s*(hard?1:7),y:hard?1:3,z:0},true)
  }
 }
 function land(tier,i){
  tier.landed=true
  tier.slab.visible=true
  tier.slab.position.y=(i+.5)*H
  tier.slab.scale.set(1,1,1)
  clear(i,true)
  wall(0,(i+.5)*H,0,width(i),H,DEPTH)
 }
 const matrix=new T.Matrix4(),place=new T.Vector3(),turn=new T.Quaternion(),one=new T.Vector3(1,1,1)
 const local=new T.Matrix4()
 function sync(){
  for(const {batches} of tiers)for(const {model,meshes,bodies} of batches){
   bodies.forEach((body,n)=>{
    matrix.compose(place.copy(body.translation()),turn.copy(body.rotation()),one)
    meshes.forEach((mesh,k)=>mesh.setMatrixAt(n,local.multiplyMatrices(matrix,model.parts[k].matrix)))
   })
   for(const mesh of meshes){mesh.count=bodies.length;mesh.instanceMatrix.needsUpdate=true}
  }
 }
 function build(){
  tiers.forEach((tier,i)=>{
   const t=age-tier.start
   if(t<0)return
   if(!tier.cleared){tier.cleared=true;clear(i,false)}
   if(t<FALL){
    tier.slab.visible=true
    tier.slab.position.y=(i+.5)*H+viewHeight*(1-(t/FALL)**2)
    return
   }
   if(!tier.landed){
    land(tier,i)
    pileSound(i,0)
    shake=1
    // The thud makes everything already on the heap hop.
    for(const body of bodies()){
     const v=body.linvel()
     if(Math.abs(v.y)<1)body.setLinvel({x:v.x,y:random(.8,2.1),z:v.z},true)
    }
   }
   const squash=.16*Math.exp(-(t-FALL)*11)*Math.cos((t-FALL)*24)
   tier.slab.scale.set(1+squash*.25,1-squash,1)
   tier.slab.position.y=(i+(1-squash)/2)*H
   const due=Math.min(tier.total,Math.ceil(tier.total*(t-FALL)/POUR))
   while(tier.dropped<due){
    const s=drop(tier,i,Math.max(viewHeight*.86,i*H+4)+random(0,1.2))
    if(age-clack>.065){clack=age;dropSound(s*.5,.55)}
   }
  })
 }
 const finished=.2+EVERY*(count-1)+FALL+.75
 let zoom=.74
 function shoot(dt){
  const done=T.MathUtils.smoothstep(age,finished-1.3,finished+.4)
  const still=reduced.matches
  const target=still?1:T.MathUtils.lerp(.78,1,Math.max(done,Math.min(1,age/(finished+.01))*.7))
  zoom=still?1:T.MathUtils.damp(zoom,target,5,dt)
  shake=still?0:shake*Math.exp(-dt*9)
  const close=upright.matches&&party
  near=!close?0:still?1:T.MathUtils.damp(near,1,3.2,dt)
  if(!grip&&glide){
   scroll=T.MathUtils.clamp(scroll+glide*dt,0,1)
   glide=Math.abs(glide)<.02?0:glide*Math.exp(-dt*5)
  }
  const lerp=T.MathUtils.lerp
  // Close up, the screen is only as wide as the trio; a little wider further down.
  const tight=(6.3+1.5*scroll)/camera.aspect
  const view=lerp(viewHeight*zoom,tight,near)
  // The family's feet start mid screen, and the floor ends just above the stats.
  const summitY=summit+.02*tight,floorY=Math.min(summitY,.31*tight)
  travel=Math.max(1,(summitY-floorY)/tight*innerHeight)
  const x=-.35*(1-scroll)*near
  const distance=view/2/Math.tan(T.MathUtils.degToRad(camera.fov/2))+DEPTH/2
  const orbit=still?0:.075*Math.sin(age*.6)
  const y=lerp(.31*view,lerp(summitY,floorY,scroll),near)+shake*.13*Math.sin(age*75)
  camera.position.set(x+Math.sin(orbit)*distance*(1-.6*near),y+distance*.09,Math.cos(orbit)*distance)
  camera.lookAt(x,y,0)
 }

 let frame,age=0,last=performance.now(),acc=0,party=false
 // Phones still watch the pyramid go up with Reduce Motion on; desktops get it built.
 const built=reduced.matches&&!matchMedia('(pointer: coarse)').matches
 if(built){
  // Settle the whole heap up front and show it at rest.
  tiers.forEach(land)
  tiers.forEach((tier,i)=>{while(tier.dropped<tier.total)drop(tier,i,(i+1)*H+.2+Math.floor(tier.dropped/2)*.45)})
  for(let i=0;i<300;i++){if(i===120||i===200)sweepSummit(true);world.step()}
  age=finished
 }
 function render(now){
  const dt=Math.min(.1,(now-last)/1000)
  last=now
  age+=dt
  if(!built){
   build()
   // Only once the top slab is down, so falling stock is not flung in mid-air.
   if(tiers[count-1].landed)sweepSummit(false)
   acc+=dt
   while(acc>=1/60){world.step();acc-=1/60}
  }
  sync()
  const time=age-finished
  if(time>=0){
   if(!party){
    party=true
    cueSound('finish')
    panel.classList.add('party')
    replay.focus({preventScroll:true})
    for(const {group} of cast)group.visible=true
   }
   // The family keeps dancing with Reduce Motion on; only the fly-in and camera moves stop.
   const t=time
   const enter=(delay)=>reduced.matches?0:viewHeight*.6*(1-Math.min(1,Math.max(0,t-delay)/.4)**2)
   dad.cheer(t)
   girl.floss?.(t+.24)
   // Beside Dad, facing us.
   if(cat.dance){
    cat.group.rotation.y=-.3
    cat.group.position.x=.86*STAR
    cat.group.position.z=.35
    cat.dance(t)
    cat.blink(dt)
   }else cat.update(dt,t,false,false)
   dad.group.position.y=summit+enter(0)
   girl.group.position.y=summit+enter(.14)
   cat.group.position.y=summit+enter(.26)
  }
  shoot(dt)
  renderer.clear()
  renderer.render(stage,camera)
  frame=requestAnimationFrame(render)
 }
 frame=requestAnimationFrame(render)
 return {stop(){
  cancelAnimationFrame(frame)
  removeEventListener('resize',resize)
  panel.removeEventListener('pointerdown',press)
  panel.removeEventListener('pointermove',drag)
  panel.removeEventListener('pointerup',release)
  panel.removeEventListener('pointercancel',release)
  panel.hidden=true
  panel.classList.remove('party','scrolled')
  document.body.classList.remove('victory')
  pile.replaceChildren()
  renderer.setClearColor(color,alpha)
  renderer.shadowMap.enabled=shadows
  ring.visible=dad.bat.visible=girl.bat.visible=true
  cat.rest?.()
  cast.forEach(({group},i)=>{
   parent.add(group)
   group.position.copy(original[i][0])
   group.rotation.copy(original[i][1])
   group.scale.copy(original[i][2])
  })
  dad.group.visible=true
  world.free()
  sun.shadow.dispose()
  floor.geometry.dispose();floor.material.dispose()
  for(const {slab,batches} of tiers){
   slab.geometry.dispose()
   for(const material of slab.material){material.map?.dispose();material.dispose()}
   for(const {meshes} of batches)for(const mesh of meshes){
    mesh.dispose()
    for(const material of [mesh.material].flat()){material.map?.dispose();material.dispose()}
   }
  }
 }}
}
