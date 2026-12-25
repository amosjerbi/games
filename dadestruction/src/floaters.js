import * as T from 'three'
import {outward} from './outward'

// Boxes knocked out from behind the title when the subtitle is stamped. They come to
// rest around it, each pointing straight away from its middle and trailing streaks of light.
const DEPTH=-1.1,IN=.75
// Which pack, its size, how far it is turned to show a side, then the screen
// position in wide and in tall windows, from 0 to 1.
const BOXES=[
 [0,1.05,.55,.238,.062,.31,.012],
 [1,1,-.5,.118,.082,.03,.165],
 [2,.88,.45,.425,.058,.955,.19],
 [4,.95,.6,-.012,.35,.985,.335],
 [5,.9,.5,.078,.755,.05,.385],
 [1,1,-.55,.002,.86,.225,.4],
 [6,.95,-.45,.262,.8,.8,.402],
 [5,.92,.5,.335,.745,.955,.455],
 [6,.8,.55,.432,.745,.02,.51]
]
// Streaks behind each box: across and length in box heights, then strength.
const TRAILS=[[-.3,1.25,.4],[.02,1.7,.6],[.31,1.1,.35]]

export function floaters(stage,packs){
 const root=new T.Group(),size=new T.Vector3()
 root.visible=false
 stage.add(root)
 // A long triangle that fades out towards its tip.
 const streak=new T.BufferGeometry()
 streak.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,0,1,0],3))
 streak.setAttribute('color',new T.Float32BufferAttribute([1,1,1,1,1,1,1,1,1,1,1,0],4))
 const glows=TRAILS.map(([,,opacity])=>new T.MeshBasicMaterial({color:'#c8ecff',vertexColors:true,transparent:true,opacity,depthWrite:false,side:T.DoubleSide}))
 const items=BOXES.map(([pack,big,turn,...spots])=>{
  const mesh=packs[pack].clone(),holder=new T.Group(),tail=new T.Group()
  mesh.visible=true
  mesh.geometry.computeBoundingBox()
  mesh.geometry.boundingBox.getSize(size)
  mesh.scale.multiplyScalar(1/(size.y*mesh.scale.y))
  TRAILS.forEach(([across,long],i)=>{
   const line=new T.Mesh(streak,glows[i])
   line.position.x=across
   line.scale.set(.1,long,1)
   tail.add(line)
  })
  tail.position.z=-.6
  holder.add(mesh,tail)
  root.add(holder)
  return {mesh,holder,tail,big,turn,spots}
 })
 const home=new T.Vector3()
 // t is the time since the stamp. logo is the title's element.
 function update(t,camera,place,logo,still){
  root.visible=t>0
  if(!root.visible)return
  const time=still?0:t,{left,top,width,height}=logo.getBoundingClientRect(),wide=camera.aspect>1.15
  const view=2*Math.tan(T.MathUtils.degToRad(camera.fov/2))*(camera.position.z-DEPTH)
  place(home,(left+width*.5)/innerWidth,(top+height*.5)/innerHeight,DEPTH)
  items.forEach(({mesh,holder,tail,big,turn,spots},i)=>{
   const [x,y]=spots.slice(wide?0:2),come=still?1:1-(1-Math.min(1,Math.max(0,t-i*.02)/IN))**3
   place(holder.position,x,y,DEPTH)
   // Away from the title, drifting a little further and back.
   const angle=Math.atan2(holder.position.y-home.y,holder.position.x-home.x),drift=.03*Math.sin(time*.9+i*1.7)
   holder.position.lerpVectors(home,holder.position,come)
   holder.position.x+=Math.cos(angle)*drift
   holder.position.y+=Math.sin(angle)*drift
   holder.scale.setScalar(Math.max(.001,view*(wide?.128:.078)*big*(.3+.7*come)))
   const sway=angle+.04*Math.sin(time*.8+i)
   outward(mesh.quaternion,Math.cos(sway),Math.sin(sway),turn+.1*Math.sin(time*.6+i*3))
   tail.rotation.z=angle+Math.PI/2
   // Long while flying, shorter at rest.
   tail.scale.y=1+1.3*(1-come)
  })
 }
 function dispose(){streak.dispose();for(const glow of glows)glow.dispose()}
 return {update,dispose}
}
