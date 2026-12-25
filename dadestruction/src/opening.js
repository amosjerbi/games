import * as T from 'three'
import {outward} from './outward'
import {cueSound,explosionSound,landSound} from './audio'

// The opening, in seconds before the first letter of the title: products explode from
// the middle of the screen and the family glides out of the burst, frozen at
// the end of a swing. At the front they move into their title poses.
export const OPENING=2.15
const BLAST=-2.1,EMERGE=-2.05,ARRIVED=-.6,POSE=-.65,POSED=.1
const BOXES=21,GONE=1.4,CRUMBS=60,PUFFS=70,LINES=22
// Changes to the title poses of Dad and the girl: bats swung out to either side.
const SWUNG=[{
 head:{nod:8,turn:-14,tilt:-4},chest:{nod:10,turn:-34,tilt:8},
 batArm:{upperLift:4,upperForward:30,lowerLift:4,lowerForward:22},
 freeArm:{upperLift:-12,upperForward:30,lowerLift:8,lowerForward:55},
 bat:{rise:166,direction:-24},legs:{spread:22},breathing:0
},{
 head:{nod:6,turn:6,tilt:4},chest:{nod:8,turn:34,tilt:-6},
 batArm:{upperLift:-2,upperForward:88,lowerLift:4,lowerForward:112},
 freeArm:{upperLift:-14,upperForward:-20,lowerLift:-6,lowerForward:-20},
 bat:{rise:16,direction:14},legs:{spread:16},breathing:0
}]
const TURNS=[-14,-30]
const blend=(from,to,t)=>Object.fromEntries(Object.entries(to).map(([k,v])=>[k,typeof v==='object'?blend(from[k]??{},v,t):(from[k]??v)+(v-(from[k]??v))*t]))
const {clamp,lerp,smoothstep,degToRad}=T.MathUtils

// packs are one of each kind of box.
export function opening({stage,camera,packs}){
 const random=(a,b)=>a+Math.random()*(b-a),center=new T.Vector3()
 // Every box leaves the screen, so the title stays clear.
 const boxes=(packs.length?Array.from({length:BOXES},(_,i)=>packs[i%packs.length].clone()):[]).map((mesh,i)=>{
  // Every fourth box comes almost straight at the camera and flies past it.
  const angle=(i+random(.2,.8))/BOXES*Math.PI*2,near=i%4===1,speed=near?random(.5,.65):random(.8,1.45)
  mesh.visible=false
  stage.add(mesh)
  return {mesh,scale:mesh.scale.clone(),velocity:new T.Vector3(Math.cos(angle)*2.7*speed,Math.sin(angle)*2.1*speed+.4,near?random(3.8,4.6):random(.4,2)),turn:random(-.6,.6),spin:random(-1.2,1.2)}
 })
 const ring=new T.TorusGeometry(.03,.014,6,10),grain=new T.MeshStandardMaterial({color:'#f2a53a',roughness:.8})
 const crumbs=new T.InstancedMesh(ring,grain,CRUMBS),dummy=new T.Object3D()
 crumbs.frustumCulled=false
 crumbs.visible=false
 stage.add(crumbs)
 const bits=Array.from({length:CRUMBS},()=>{
  const angle=random(0,Math.PI*2),speed=random(.8,3.8)
  return {velocity:new T.Vector3(Math.cos(angle)*speed,Math.sin(angle)*speed*.8+1.4,random(.2,2.6)),spin:random(-10,10)}
 })
 // Fireball: chunky puffs that roll outwards, cool from white to orange to smoke
 // and shrink away, uncovering the family.
 const lump=new T.DodecahedronGeometry(1,0),cloud=new T.MeshLambertMaterial({flatShading:true})
 const puffs=new T.InstancedMesh(lump,cloud,PUFFS),tint=new T.Color()
 const heat=['#ffffff','#fff0a0','#ffc02e','#ff7a22','#e8502c','#f6dfc6','#fff6e6'].map(c=>new T.Color(c).multiplyScalar(1.25))
 puffs.frustumCulled=false
 puffs.visible=false
 stage.add(puffs)
 const rolls=Array.from({length:PUFFS},(_,i)=>{
  const angle=i*2.39996,far=Math.sqrt((i+.5)/PUFFS)
  return {x:Math.cos(angle)*far*1.75,y:Math.sin(angle)*far*1.15,z:random(-.6,.35)*(1.2-far),size:random(.24,.42)*(1.1-.4*far),late:far*.07+random(0,.05),life:random(.7,1.1),spin:random(-3,3)}
 })
 // Flat shapes facing the camera: a comic burst, a shockwave and streaks.
 const flat=(geometry,color,order)=>{
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({color,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide}))
  mesh.renderOrder=order
  mesh.visible=false
  stage.add(mesh)
  return mesh
 }
 const spiky=new T.Shape()
 for(let i=0;i<32;i++){
  const a=i/32*Math.PI*2,far=i%2?.56:.86+.24*Math.abs(Math.sin(i*2.3))
  spiky[i?'lineTo':'moveTo'](Math.cos(a)*far,Math.sin(a)*far)
 }
 const star=new T.ShapeGeometry(spiky)
 const bursts=[['#ff7a1f',1.28,-3],['#ffd23a',1,-2],['#fffbe2',.62,-1]].map(([color,size,order])=>({mesh:flat(star,color,order),size}))
 const wave=flat(new T.RingGeometry(.9,1,72),'#ffffff',6)
 const needle=new T.BufferGeometry().setFromPoints([new T.Vector3(0,-.5,0),new T.Vector3(.5,.5,0),new T.Vector3(-.5,.5,0)])
 const lines=Array.from({length:LINES},(_,i)=>({mesh:flat(needle,i%3?'#ffffff':'#ffe27a',4),angle:(i+random(-.3,.3))/LINES*Math.PI*2,far:random(2.4,3.6),size:random(.03,.06),late:random(0,.05)}))
 let blasted=false,arrived=false,posed=false,settled=false
 function reset(){blasted=arrived=posed=settled=false}
 // What Dad (0) or the girl (1) holds at this moment.
 function pose(age,i,final){
  if(age>=POSED)return final
  const swung=SWUNG[i]
  // Narrow screens have no room for Dad's bat beside him, so it points up more.
  const from=i||camera.aspect>1.15?swung:{...swung,bat:{...swung.bat,rise:118}}
  return blend(from,final,smoothstep(age,POSE,POSED))
 }
 // Brings the family out of the burst. stand(i) puts one on their title mark.
 // Returns how far they have come, from 0 to 1.
 function enter(age,cast,stand){
  const t=clamp((age-EMERGE)/(ARRIVED-EMERGE),0,1),come=T.MathUtils.smootherstep(t,0,1)
  if(settled)return 1
  cast.forEach(({group},i)=>{
   stand(i)
   group.visible=t>0
   group.position.x=lerp(camera.position.x,group.position.x,come)
   group.position.y=lerp(.95,group.position.y,come)
   group.scale.multiplyScalar(Math.max(.01,come))
   if(TURNS[i])group.rotation.y+=degToRad(TURNS[i])*(1-smoothstep(age,POSE,POSED))
  })
  if(!arrived&&age>=ARRIVED-.45){
   arrived=true
   if(age<0)landSound(2)
  }
  if(!posed&&age>=POSE){
   posed=true
   if(age<0)cueSound('whoosh')
  }
  settled=age>=POSED
  return come
 }
 // Runs the explosion. Returns the shake to add.
 function update(age){
  const t=age-BLAST
  let shake=0
  center.set(camera.position.x,1.05,-.6)
  if(!blasted&&t>=0){
   blasted=true
   if(age<0){
    shake=2.8
    explosionSound()
   }
  }
  // The shockwave shows once it is clear of the burst.
  wave.visible=t>=.04&&t<.6
  if(wave.visible){
   wave.position.copy(center)
   wave.scale.setScalar(.3+4.6*(1-(1-t/.6)**2.4))
   wave.material.opacity=.85*smoothstep(t,.05,.12)*(1-smoothstep(t,.12,.6))
  }
  bursts.forEach(({mesh,size},i)=>{
   mesh.visible=t>=0&&t<.36
   if(!mesh.visible)return
   mesh.position.copy(center)
   mesh.rotation.z=.25+t*(.5-i*.35)
   mesh.scale.setScalar(size*(.5+1.5*(1-(1-Math.min(1,t/.16))**3)+.5*t))
   mesh.material.opacity=1-smoothstep(t,.13+.04*i,.36)
  })
  for(const {mesh,angle,far,size,late} of lines){
   const go=clamp((t-late)/.5,0,1),lead=1-(1-go)**3
   mesh.visible=go>0&&go<1
   if(!mesh.visible)continue
   mesh.position.set(center.x+Math.cos(angle)*far*lead,center.y+Math.sin(angle)*far*lead*.8,center.z)
   mesh.rotation.z=Math.atan2(Math.sin(angle)*.8,Math.cos(angle))-Math.PI/2
   mesh.scale.set(size*(1-go),Math.max(.01,1.5*(1-go)*Math.min(1,go*8)),1)
  }
  puffs.visible=t>=0&&t<1.35
  if(puffs.visible){
   rolls.forEach(({x,y,z,size,late,life,spin},n)=>{
    const p=clamp((t-late)/life,0,1),go=1-(1-p)**4
    dummy.position.set(center.x+x*go,center.y+y*go+.3*p*p,center.z+.35+z*go)
    dummy.rotation.set(spin*go+n,spin*go*.7,n)
    // Swell fast, hold, then melt away.
    dummy.scale.setScalar(Math.max(.001,size*Math.min(1,p*7)*(1+.35*go)*(1-smoothstep(p,.3,.95))))
    dummy.updateMatrix()
    puffs.setMatrixAt(n,dummy.matrix)
    const step=Math.min(heat.length-1.001,p*1.5*(heat.length-1)),k=Math.floor(step)
    puffs.setColorAt(n,tint.lerpColors(heat[k],heat[k+1],step-k))
   })
   puffs.instanceMatrix.needsUpdate=true
   puffs.instanceColor.needsUpdate=true
  }
  for(const {mesh,scale,velocity,turn,spin} of boxes){
   mesh.visible=t>0&&t<GONE
   if(!mesh.visible)continue
   // Fast at first, then a glide; any box still in view shrinks away at the end.
   const go=t+.13*(1-Math.exp(-t*8))
   mesh.position.copy(center).addScaledVector(velocity,go)
   mesh.position.y-=.8*t*t
   // Each one points the way it flies, turning a little around that line.
   outward(mesh.quaternion,velocity.x,velocity.y,turn+spin*go,.6)
   mesh.scale.copy(scale).multiplyScalar(Math.min(1,.35+t*3)*(1-smoothstep(t,GONE-.4,GONE)))
  }
  crumbs.visible=t>=0&&t<GONE
  if(crumbs.visible){
   bits.forEach(({velocity,spin},n)=>{
    dummy.position.copy(center).addScaledVector(velocity,t)
    dummy.position.y-=2.2*t*t
    dummy.rotation.set(spin*t,spin*t*.7,n)
    dummy.scale.setScalar(1.5*(1-smoothstep(t,.8,GONE)))
    dummy.updateMatrix()
    crumbs.setMatrixAt(n,dummy.matrix)
   })
   crumbs.instanceMatrix.needsUpdate=true
  }
  return shake
 }
 function dispose(){
  for(const mesh of [...bursts,...lines].map(item=>item.mesh).concat(wave)){mesh.geometry.dispose();mesh.material.dispose()}
  lump.dispose();cloud.dispose();puffs.dispose()
  ring.dispose();grain.dispose();crumbs.dispose()}
 return {enter,pose,update,reset,dispose}
}
