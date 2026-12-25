import * as T from 'three'
import {rig,motions,loading,emptyPose,sample,pose,blink} from './family-runtime.js'

const cube=new T.BoxGeometry(),round=new T.DodecahedronGeometry(.55)
const materials=new Map()
function part(parent,color,x,y,z,w,h,d,geometry=cube){
 if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,flatShading:true}))
 const mesh=new T.Mesh(geometry,materials.get(color))
 mesh.position.set(x,y,z)
 mesh.scale.set(w,h,d)
 parent.add(mesh)
 return mesh
}

const styles=[
 {shirt:'#009b97',shorts:'#163557',hair:0x522d24,scale:1.78,blush:true},
 {shirt:'#ff8020',shorts:'#244173',hair:0x2c1924,scale:1.86,cap:true},
 {shirt:'#9d43c5',shorts:'#272843',hair:0xd9d4c7,scale:1.72,glasses:true}
]

function haircut(head,style,color){
 // Match the bevels of the sheet's oversized head with faceted locks.
 if(style===1)return
 const crown=new T.CylinderGeometry(.81,1.18,.65,8,1,false,Math.PI/8)
 part(head,color,0,.71,-.05,1,1,1,crown)
 part(head,color,0,.2,-.73,2.2,1.95,1.14,round)
 for(const sign of [-1,1]){
  part(head,color,sign*.94,.24,.04,.47,1.24,1.68,round)
  part(head,color,sign*.8,.54,.64,.66,.81,.91,round)
 }
 if(style===0){
  part(head,color,0,1.18,-.28,1.07,.95,1,round)
  part(head,color,-.22,.72,.8,1.45,.68,.84,round).rotation.z=.23
 }else{
  for(let i=-2;i<=2;i++)part(head,color,i*.32,.83,.57,.8,.67,.82,round)
 }
}

function shopper(style,walk){
 const root=new T.Group(),body=new T.Group(),basket=new T.Group()
 root.add(body)
 const dark=0x212239
 const look=styles[style]
 const actor=rig('dad',{
  outfit:{shirt:look.shirt,shorts:look.shorts,cap:!!look.cap,crown:'#2359bc',brim:'#ffb72c'},
  face:{glasses:!!look.glasses,lensOpacity:.1,lensColor:'#9de1e8'},
  eyes:{blush:!!look.blush,size:[1.08,.94,1][style]},
  beard:{visible:style===1,moustache:false,color:'#754335'},
  brows:{color:'#'+look.hair.toString(16),arch:style===1?.04:.09},
  mouth:{smile:[.14,.05,.1][style],open:style===0?.045:0}
 })
 const frame=emptyPose(),bones=actor.bones
 actor.blink=-1-style
 pose(actor,sample(walk,0,frame))
 const height=new T.Box3().setFromObject(actor.root,true).max.y
 actor.root.scale.setScalar(look.scale/height)
 haircut(actor.root.getObjectByName('Head'),style,look.hair)
 body.add(actor.root,basket)
 part(basket,0xef3727,0,-.13,0,.58,.24,.35)
 part(basket,0xffbd1b,0,0,0,.62,.055,.39)
 for(let i=-3;i<=3;i++)part(basket,0x99262c,i*.075,-.135,.176,.038,.13,.012)
 part(basket,0x6cb62b,-.105,.035,0,.2,.2,.21,round)
 part(basket,0x41b9fc,.08,.048,0,.12,.21,.12).rotation.z=-.19
 const palm=new T.Vector3()
 function walkCycle(time,dt){
  sample(walk,(time*.76+style*.29)%walk.duration,frame)
  pose(actor,frame)
  blink(actor,dt)
  actor.root.position.y*=actor.root.scale.x
  // Bend both arms towards the basket, then anchor its rim between the palms.
  basket.position.set(0,0,0)
  for(const [s,k] of [[1,'l'],[-1,'r']]){
   const arm=bones['upperarm.'+k]
   arm.rotation.set(0,-s*.44,-s*.87,'ZYX')
   bones['lowerarm.'+k].rotation.set(0,-s*.94,s*.28,'ZYX')
   const hand=bones['hand.'+k]
   hand.quaternion.identity()
   palm.set(s*actor.handOffset,0,0)
   body.worldToLocal(hand.localToWorld(palm))
   basket.position.addScaledVector(palm,.5)
  }
  basket.position.z+=.14
  basket.rotation.y=bones.hips.rotation.y*.6
 }
 const shadow=new T.Mesh(new T.CircleGeometry(.41,16),new T.MeshBasicMaterial({color:dark,transparent:true,opacity:.22}))
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.008
 root.add(shadow)
 const marker=new T.Group()
 root.add(marker)
 part(marker,dark,0,0,0,.36,.36,.035).rotation.z=Math.PI/4
 part(marker,0xffb600,0,0,.025,.305,.305,.025).rotation.z=Math.PI/4
 part(marker,dark,0,.04,.05,.055,.15,.02)
 part(marker,dark,0,-.087,.05,.055,.055,.02)
 return {root,body,walkCycle,marker}
}

export async function shoppers(scene,onContact,onFling){
 const walk=(await motions).find(c=>c.name==='Walking_A')
 const people=styles.map((_,i)=>shopper(i,walk))
 await Promise.all(loading)
 let time=0
 for(const p of people)scene.add(p.root)
 function reset(){
  people.forEach((p,i)=>{
   p.distance=9+i*11
   p.lane=i%2===0?1:-1
   p.passed=false
   p.flung=0
   p.root.visible=false
   p.root.rotation.set(0,0,0)
   p.body.position.x=0
  })
 }
 reset()
 function update(dt,pos,travel,side,aimY,left,giant){
  time+=dt
  for(const p of people){
   p.distance-=travel+dt*.62
   if(p.distance< -3){
    p.distance+=33
    p.lane=Math.random()<.5?-1:1
    p.passed=false
    p.flung=0
    p.root.rotation.set(0,0,0)
    p.body.position.x=0
   }
   const {distance,lane,body,root,walkCycle,marker}=p
   root.visible=distance<left
   if(!root.visible)continue
   root.position.set(lane*.96,0,pos.z-distance)
   const step=Math.sin(time*6+lane)
   walkCycle(time,dt)
   marker.position.y=2.32+.045*step
   marker.visible=!p.passed
   // Giant Dad sends everyone near him flying, and it costs nothing.
   if(giant&&!p.flung&&distance<3.2&&distance>-.5){
    p.flung=.001
    p.passed=true
    onFling()
   }
   if(p.flung){
    p.flung+=dt
    const t=p.flung
    root.position.x+=lane*t*3.2
    root.position.y=Math.max(0,6.5*t-7*t*t)
    root.position.z-=t*7
    root.rotation.set(-t*9,0,-lane*t*7)
    marker.visible=false
    root.visible=t<.85
    continue
   }
   if(!p.passed&&distance<.67){
    const gap=root.position.x-pos.x
    const bump=Math.abs(gap)<.62
    const bat=gap*side>0&&Math.abs(gap)<1.81&&aimY<1.9
    if(bump||bat)onContact()
    p.passed=true
   }
   if(p.passed){
    body.position.x=T.MathUtils.damp(body.position.x,lane*.64,19,dt)
    body.rotation.y=T.MathUtils.damp(body.rotation.y,lane*.8,16,dt)
   }else body.rotation.y=0
  }
 }
 return {reset,update,visible:value=>people.forEach(p=>{p.root.visible=value})}
}
