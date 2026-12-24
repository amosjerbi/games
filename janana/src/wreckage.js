// Night-only visual copies. Source geometry and materials stay owned by the editor.
function createWreckage(){
 const root=new T.Group(),active=new Set()
 scene.add(root)
 const V=(...xyz)=>new T.Vector3(...xyz)
 const spark=new T.MeshBasicMaterial({color:0xfffac7})
 const cloud=new T.IcosahedronGeometry(1,0)
 const ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
 const rand=T.MathUtils.randFloat
 function breakApart(name,contact){
  const item=items[name],center=item.group.position
  const soft=['Sofa','Rug','Bed','Chair','Slippers'].includes(name)
  const glass=['Clock','Print','TV stand','Desk'].includes(name)
  const force=center.clone().sub(items.Cat.group.position).setY(0).normalize()
  if(!force.lengthSq())force.z=-1
  const rubble=new T.Group()
  rubble.name=name;root.add(rubble)
  // Deterministic final pieces also reconstruct a visited room.
  for(let i=0;i<15;i++){
   const src=item.pieces[i%item.pieces.length]
   const shard=new T.Mesh(soft||glass&&i%2?cloud:cube,paint(src.userData.base))
   const a=i*2.4,r=.19+i*.063
   shard.position.set(clamp(center.x+Math.sin(a)*r,-5+inset,5.1-inset),.12,clamp(center.z+Math.cos(a)*r,-3.69,4))
   shard.scale.set(.09+i%4*.06,.05+i%3*.034,.16+i%4*.045)
   shard.rotation.set(.15,i,.18)
   rubble.add(shard)
  }
  if(!contact)return
  rubble.visible=false
  const burst=new T.Group(),parts=[],particles=[]
  root.add(burst)
  item.group.updateWorldMatrix(true,true)
  item.group.traverseVisible(src=>{
   if(!src.isMesh||!src.geometry.attributes.position)return
   const geo=src.geometry
   if(!geo.boundingBox)geo.computeBoundingBox()
   if(geo.boundingBox.isEmpty())return
   const local=geo.boundingBox.getCenter(V())
   const start=local.clone().applyMatrix4(src.matrixWorld)
   const pivot=new T.Group(),piece=new T.Mesh(geo,src.material)
   src.matrixWorld.decompose(piece.position,piece.quaternion,piece.scale)
   piece.position.sub(start)
   pivot.position.copy(start);pivot.add(piece);burst.add(pivot)
   const end=start.clone().addScaledVector(force,rand(.1,.56))
   end.set(clamp(end.x+rand(-.83,.83),-5+inset,5.1-inset),.14,clamp(end.z+rand(-.68,.68),-3.7,4))
   const lag=.11+Math.min(.18,start.distanceTo(contact)*.045)
   const duration=.34+Math.sqrt(Math.max(0,start.y))*.17+rand(0,.13)
   parts.push({pivot,start,end,lag,duration,spin:V(rand(-3,3),rand(-4,4),rand(-3,3)),lift:rand(.22,.85)})
  })
  for(let i=0;i<23;i++){
   const streak=i<9,a=i*2.4
   const o=new T.Mesh(streak?cube:cloud,streak?spark:paint(soft?0xffecce:0xccb59d))
   const v=V(Math.cos(a),Math.sin(a),rand(-.55,.55)).normalize()
   if(!streak)v.y=Math.abs(v.y)+.3
   o.position.copy(contact)
   o.quaternion.setFromUnitVectors(V(0,1,0),v)
   o.scale.setScalar(.001)
   burst.add(o)
   particles.push({o,v,streak,r:rand(.6,1.17)})
  }
  active.add({burst,rubble,force,parts,particles,contact,t:0})
 }
 function step(dt){
  for(const fx of active){
   const t=fx.t+=Math.min(.05,dt)
   const {force,contact}=fx
   for(const {pivot,start,end,lag,duration,spin,lift} of fx.parts){
    const kick=ease(t,0,.105)*(1-ease(t,lag,lag+.32))
    const f=clamp((t-lag)/duration,0,1)
    const bounce=clamp((t-lag-duration)/.23,0,1)
    pivot.position.lerpVectors(start,end,f)
    pivot.position.y+=4*lift*f*(1-f)+.45*bounce*(1-bounce)
    pivot.position.addScaledVector(force,kick*(.09+.09*start.y))
    pivot.rotation.set(spin.x*f+force.z*kick*.16,spin.y*f,spin.z*f-force.x*kick*.16)
    pivot.scale.setScalar(1-.84*ease(f,.03,.92)-.16*bounce)
   }
   for(const {o,v,streak,r} of fx.particles){
    const u=clamp(t/(streak?.22:.61),0,1)
    o.visible=u<1
    o.position.copy(contact).addScaledVector(v,r*(.12+u*(2-u)))
    if(streak)o.scale.set(.036,.36,.036).multiplyScalar(1-u*u)
    else{
     o.position.y=Math.max(.12,o.position.y-1.1*u*u)
     o.scale.setScalar(.15*r*Math.sin(Math.PI*u))
    }
   }
   fx.rubble.visible=t>.38
   fx.rubble.scale.y=ease(t,.38,.82)
   if(t>1.5){root.remove(fx.burst);active.delete(fx)}
  }
 }
 function repair(name){
  for(const fx of active)if(fx.rubble.name===name){root.remove(fx.burst);active.delete(fx)}
  const pile=root.getObjectByName(name)
  if(pile)root.remove(pile)
 }
 return {breakApart,step,repair,clear(){root.clear();active.clear()}}
}
