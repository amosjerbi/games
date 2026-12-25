import * as T from 'three'
import {outward} from './outward'

// One cereal box beside DAD in the title, pointing away from its middle with cereal
// spilling out.
const DEPTH=-1,IN=.6
// Rings: across and up from the middle of the box in box heights, then their size.
const RINGS=[[.58,.52,1],[.92,.42,.85],[.82,.08,.75],[1.2,.12,1],[1.02,-.26,.8],[1.38,-.22,.7]]

export function snack(stage,pack){
 const box=pack.clone(),spill=new T.Group(),size=new T.Vector3(),home=new T.Vector3()
 box.geometry.computeBoundingBox()
 box.geometry.boundingBox.getSize(size)
 const unit=size.y*box.scale.y,scale=box.scale.clone()
 const shape=new T.TorusGeometry(.105,.048,8,14),grain=new T.MeshStandardMaterial({color:'#f2a53a',roughness:.8})
 const rings=RINGS.map(()=>new T.Mesh(shape,grain))
 spill.add(box,...rings)
 spill.visible=false
 stage.add(spill)
 // t is the time since it appears. logo and heading are the title's elements.
 function update(t,camera,place,logo,heading,still){
  spill.visible=t>0&&heading.offsetHeight>0
  if(!spill.visible)return
  const {left,top,width,height}=logo.getBoundingClientRect(),wide=heading.offsetWidth,high=heading.offsetHeight
  const time=still?0:t,come=still?1:1-(1-Math.min(1,t/IN))**3
  place(spill.position,(left+wide*.71)/innerWidth,(top+high*.23)/innerHeight,DEPTH)
  place(home,(left+width*.5)/innerWidth,(top+height*.5)/innerHeight,DEPTH)
  const angle=Math.atan2(spill.position.y-home.y,spill.position.x-home.x)
  // A quick rattle every couple of seconds.
  const beat=time%1.9,rattle=still||time<IN?0:Math.sin(Math.PI*Math.min(1,beat/.6))*Math.sin(time*38)
  // As tall as this share of the title on screen.
  const view=2*Math.tan(T.MathUtils.degToRad(camera.fov/2))*(camera.position.z-DEPTH)
  spill.scale.setScalar(Math.max(.001,high*.36/innerHeight*view*come))
  spill.position.y+=.015*Math.sin(time*1.1)
  spill.position.x+=.012*rattle
  box.scale.copy(scale).multiplyScalar(1/unit)
  const sway=angle+.04*Math.sin(time*.9)+.1*rattle
  outward(box.quaternion,Math.cos(sway),Math.sin(sway),-.42+.06*Math.sin(time*.7),.3)
  rings.forEach((ring,i)=>{
   const [x,y,big]=RINGS[i]
   // They slide out of the box as it arrives.
   ring.position.set(x*come,y*come+.03*Math.sin(time*1.3+i*2)+.035*rattle*(i%2?1:-1),.2)
   ring.rotation.set(i*1.3+.35*Math.sin(time*.8+i),i*.9+.35*Math.sin(time*.6+i*2),i)
   ring.scale.setScalar(big)
  })
 }
 function dispose(){shape.dispose();grain.dispose()}
 return {update,dispose}
}
