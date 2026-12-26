import {snapshot} from './snapshot'
import * as T from 'three'
import {catModel} from './cat'
import {girlModel} from './girl'
import {character} from './character'
import {config} from './config'
import {cueSound} from './audio'

const rules=config.family
// Draw the pickup and HUD icon from the same runner, including GLB replacements.
function portrait(renderer,runner,kind){
 const n=256,stage=new T.Scene(),camera=new T.OrthographicCamera(-.65,.65,.65,-.65,.1,8)
 // Only the face floats in the bubble: where each head sits and how far to frame
 // around it, as shares of the runner's height.
 const [middle,reach]={girl:[.725,.375],cat:[.69,.46],giant:[.75,.31]}[kind]
 const half=rules[kind].height*reach
 Object.assign(camera,{left:-half,right:half,top:half,bottom:-half});camera.updateProjectionMatrix()
 const sun=new T.DirectionalLight(0xfff6dd,1.95)
 sun.position.set(2,4,4)
 stage.add(runner.group,sun,new T.HemisphereLight(0xffffff,0xffdda6,2.05))
 if(runner.bat)runner.bat.visible=false
 camera.position.set(0,rules[kind].height*middle,3)
 const face=snapshot(renderer,stage,camera,n)
 if(runner.bat)runner.bat.visible=true
 const icon=document.createElement('canvas')
 icon.width=icon.height=384
 const g=icon.getContext('2d')
 // One blue bubble for every helper: only the runner inside it changes.
 const r=124
 const shade=g.createRadialGradient(192,192,0,192,192,r)
 shade.addColorStop(0,'#35b8ff14');shade.addColorStop(.62,'#35b8ff30');shade.addColorStop(1,'#1e9bffb0')
 g.fillStyle=shade;g.beginPath();g.arc(192,192,r,0,Math.PI*2);g.fill()
 g.save();g.beginPath();g.arc(192,192,r-8,0,Math.PI*2);g.clip()
 // Stop at the chin, so no shoulders or hands come along.
 const chin={girl:272,cat:263,giant:275}[kind]
 g.beginPath()
 for(const [x,y] of [[0,0],[384,0],[384,248],[268,248],[268,chin],[114,chin],[114,248],[0,248]])g.lineTo(x,y)
 g.clip()
 g.drawImage(face,82,82,220,220)
 g.restore()
 g.lineCap='round'
 const arc=(radius,from,to,width,color)=>{
  g.lineWidth=width;g.strokeStyle=color;g.beginPath();g.arc(192,192,radius,from*Math.PI,to*Math.PI);g.stroke()
 }
 arc(r-2,0,2,4,'#bfeaffcc')
 arc(r-12,.72,1.28,14,'#5fd0ffd0') // thick glassy sides
 arc(r-12,-.28,.28,14,'#5fd0ffd0')
 arc(r-18,1.17,1.4,9,'#ffffffd9') // shine
 return icon
}

const names={girl:'Double Bat',cat:'Cat Berserk',giant:'Giant Dad'}
const kinds=['girl','cat','giant']
export async function familyPowers(renderer,scene,foreground){
 // The giant is Dad himself; this second copy only poses for the icon.
 const [girl,cat,giant]=await Promise.all([girlModel(),catModel(),character()])
 const models={girl,cat,giant}
 const icons={},maps={}
 const slot=document.querySelector('#power')
 const meter=slot.parentElement,dial=document.querySelector('#powerTime')
 for(const kind of kinds){
  const model=models[kind]
  icons[kind]=portrait(renderer,model,kind)
  maps[kind]=new T.CanvasTexture(icons[kind])
  maps[kind].colorSpace=T.SRGBColorSpace
  slot.prepend(icons[kind])
  model.group.visible=false
  if(kind!=='giant')foreground.add(model.group)
 }
 const pickup=new T.Sprite(new T.SpriteMaterial({map:maps.girl,transparent:true,depthWrite:false,fog:false}))
 pickup.visible=false
 scene.add(pickup)
 const runner=girl.group
 runner.rotation.y=Math.PI
 const ring=new T.Mesh(new T.RingGeometry(.38,.425,32),new T.MeshBasicMaterial({color:0xff4bad,side:T.DoubleSide}))
 ring.rotation.x=-Math.PI/2;ring.position.y=.016
 runner.add(ring)
 let forever=false,stored=null,active=null,left=0,next=0,at=0,elapsed=0,clock=0,limit=0
 let index=0
 const collected={girl:0,cat:0,giant:0}
 function display(){
  const kind=active||stored
  const state=active?'active':kind?'ready':'empty'
  // A girl who stays the whole aisle needs no button or countdown.
  slot.hidden=!kind||forever
  meter.classList.toggle('powered',!!kind&&!forever)
  slot.dataset.state=state
  if(!kind)return
  slot.dataset.kind=kind
  slot.disabled=state!=='ready'
  slot.setAttribute('aria-label',state==='ready'?'Activate '+names[kind]:names[kind])
  for(const key of kinds)icons[key].hidden=key!==kind
  dial.style.setProperty('--left',active?left/rules[active].seconds:1)
 }
 function start(level,replay){
  if(replay){stored=active=null;left=elapsed=clock=0;index=0}
  collected.girl=collected.cat=collected.giant=0
  runner.visible=cat.group.visible=pickup.visible=false
  limit=level.length
  next=0;at=rules.firstPickup
  const stayed=forever
  forever=!!level.duo
  stored=forever?null:stored
  active=forever?'girl':stayed?null:active
  if(forever){elapsed=0;left=rules.girl.seconds}
  display()
 }
 function activate(){
  if(active||!stored)return
  active=stored
  stored=null
  left=rules[active].seconds
  elapsed=0
  cueSound(active==='girl'?'double':active)
  pickup.visible=false
  display()
  return active
 }
 function collect(dt,covered,x){
  clock+=dt
  if(forever){pickup.visible=false;return}
  if(stored||active){pickup.visible=false;at=Math.max(at,covered+rules.firstPickup);return}
  const kind=kinds[index%kinds.length]
  if(at-covered<-.6)at=covered+rules.firstPickup
  const gap=at-covered
  const lane=rules.lanes[next%rules.lanes.length]
  pickup.visible=at<limit-1&&gap<16
  if(!pickup.visible)return
  pickup.material.map=maps[kind]
  pickup.position.set(lane,1.75+.12*Math.sin(clock*4),limit/2-at)
  pickup.scale.setScalar(1.65+.11*Math.sin(clock*6))
  if(Math.abs(gap)<.55&&Math.abs(x-lane)<=rules.collectRadius){
   pickup.visible=false
   stored=kind;collected[kind]++;index++
   next++;at+=rules.spacing
   cueSound('collect')
   display()
  }else if(gap<=-.5){
   at+=rules.spacing*.5;next++
  }
 }
 function tick(dt){
  if(!active)return
  elapsed+=dt
  if(forever)return
  left=Math.max(0,rules[active].seconds-elapsed)
  if(left<1e-7){
   active=null;left=0
   runner.visible=cat.group.visible=false
   display()
  }else{
   dial.style.setProperty('--left',left/rules[active].seconds)
  }
 }
 function run(dt,pos,side,aim,boost,phase,sweep,stride,shop,hit){
  runner.visible=active==='girl'
  cat.group.visible=active==='cat'
  if(!active)return
  const time=elapsed+dt
  if(runner.visible){
   const approach=1-T.MathUtils.smoothstep(time,0,rules.girl.entrance)
   runner.position.set(-side*.86,0,pos.z+approach*1.75)
   girl.update(stride,-side,aim,boost,phase,sweep)
  }
  if(!cat.group.visible)return
  const cycle=time/rules[active].seconds*rules.cat.leaps
  const step=Math.floor(cycle),u=cycle-step,s=step%2?-1:1
  const fly=T.MathUtils.smoothstep(u,.43,1)
  const lift=T.MathUtils.smoothstep(u,0,.43)
  const arc=4*fly*(1-fly)
  const x=1.59*s*(1-2*fly)
  const low=shop.heights[0],high=shop.heights.at(-1)
  const y=T.MathUtils.lerp(low,high,lift*(1-fly))+.85*arc
  const z=Math.max(-limit/2+.15,pos.z-1.45)
  cat.group.position.set(x,y-.42,z)
  cat.group.rotation.y=s*(Math.PI/2+Math.PI*fly)
  cat.group.rotation.z=-s*.12*arc
  cat.update(dt,time,fly>0,fly===0)
  if(fly>.08)return
  // Only inspect columns within paw reach, skipping anything already scored.
  const mid=(limit/2-z)*3,r=rules.cat.reach*3
  for(let i=Math.max(0,Math.floor(mid-r));i<=Math.min(shop.columns.length-1,Math.ceil(mid+r));i++){
   for(const item of shop.columns[i]){
    if(!item.broken&&item.x*s>0&&Math.abs(item.y-y)<.42&&Math.abs(item.z-z)<rules.cat.reach)hit(item)
   }
  }
 }
 return {start,activate,collect,run,tick,slot,collected,girl,cat,ring,get active(){return active}}
}
