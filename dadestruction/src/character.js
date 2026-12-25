import * as T from 'three'
import {rig,motions,emptyPose,sample,pose,blink,loading} from './family-runtime.js'

export async function character(name="dad",size=1.85,face){
 const actor=rig(name,{...(face||(name==='girl'?{}:{brows:{tilt:.17,arch:.02,height:-.045},mouth:{smile:-.045,open:0}})),...(name==='dad'&&{outfit:{long:true}})}), group=new T.Group(), frame=emptyPose()
 const clips=await motions
 await Promise.all(loading)
 const clip=name=>clips.find(c=>c.name===name)
 const run=clip('Running_A')
 actor.blink=-2-Math.random()*1.5
 group.add(actor.root)
 pose(actor,sample(run,0,frame))
 const height=new T.Box3().setFromObject(actor.root,true).max.y
 const scale=size/height
 actor.root.scale.setScalar(scale)
 const bat=makeBat(), hand=actor.bones['hand.r']
 hand.add(bat)
 bat.position.x=-actor.handOffset
 bat.scale.setScalar(height/size)
 const up=new T.Vector3(0,1,0), direction=new T.Vector3(), rot=new T.Quaternion()
 const idle=clip('Idle_A')
 const bones=Object.keys(actor.bones)
 // Point the open eyes: x to the viewer's right, y up, each from -1 to 1.
 let gaze=''
 function look(x,y){
  // Repaint in small steps, only when the pupils really move.
  const step=v=>Math.round(v*24)/24,next=step(x)+','+step(y)
  if(next===gaze)return
  gaze=next
  actor.eyes.look(step(x)*.42,step(y)*.34)
 }
 // The sheet stores bone rotations in model space. Pose the gesture before
 // the rig resolves the elbows, hands and oversized head.
 function ready(t){
  actor.root.scale.setScalar(scale)
  if(bat.parent!==hand)hand.add(bat)
  bat.position.x=-actor.handOffset
  bat.scale.setScalar(height/size)
  const ease=(a,b)=>T.MathUtils.smoothstep(t,a,b)
  const brace=ease(.04,.32),lift=ease(.29,.54),nod=ease(.56,.68)-ease(.69,.81)
  const pump=ease(.48,.61)-ease(.74,.9)
  sample(idle,t*idle.duration*.75,frame)
  const q=name=>frame.q[bones.indexOf(name)]
  const point=(name,s,x,y,z)=>q(name).setFromUnitVectors(new T.Vector3(s,0,0),new T.Vector3(x,y,z).normalize())
  frame.hips.y-=.045*(brace+nod)
  q('head').setFromEuler(new T.Euler(.04+.27*brace-.26*lift+.21*nod,-.13+.13*lift,0))
  q('chest').setFromEuler(new T.Euler(.1*brace,-.22*brace+.33*lift,0))
  point('upperarm.r',-1,-.48,-.84,.18+.41*lift)
  point('lowerarm.r',-1,-.35,-.72+1.44*lift,.68)
  q('hand.r').copy(q('lowerarm.r'))
  point('upperarm.l',1,.48,-.89,.12)
  point('lowerarm.l',1,.08-.62*pump,-.72+1.28*pump,.69)
  q('hand.l').copy(q('lowerarm.l'))
  pose(actor,frame)
  actor.root.position.y*=actor.root.scale.x
  actor.eyes.face.map=actor.eyes.frames[t>.25&&t<.39?2:t<.72?1:0]
  // Cock the bat beside his right shoulder and let it settle after the lift.
  direction.set(-.9+.63*lift,.12+.9*lift,.48-.62*lift+.16*nod).normalize()
  hand.getWorldQuaternion(rot).invert().multiply(group.quaternion)
  bat.quaternion.setFromUnitVectors(up,direction).premultiply(rot)
 }
 // Title pose, from the values in title-poses.js. breath runs from -1 to 1.
 const deg=T.MathUtils.degToRad,side=new T.Vector3(),aim=new T.Vector3(),sway=new T.Quaternion()
 function toward(out,s,lift,forward){
  const a=deg(lift),b=deg(forward)
  return out.set(s*Math.cos(a)*Math.cos(b),Math.sin(a),Math.cos(a)*Math.sin(b))
 }
 function lounge({head,chest,batArm,freeArm,bat:club,legs,breathing},breath){
  breath*=breathing
  actor.root.scale.setScalar(scale)
  if(bat.parent!==hand)hand.add(bat)
  bat.scale.setScalar(height/size*club.length)
  sample(idle,0,frame)
  const bend=(name,{nod,turn,tilt},air)=>turnTo(name).setFromEuler(new T.Euler(deg(nod+air*breath),deg(turn),deg(tilt)))
  const turnTo=name=>frame.q[bones.indexOf(name)]
  const point=(name,s,lift,forward)=>turnTo(name).setFromUnitVectors(side.set(s,0,0),toward(aim,s,lift,forward))
  bend('head',head,.7)
  bend('chest',chest,-.7)
  for(const [k,s,arm] of [['r',-1,batArm],['l',1,freeArm]]){
   point('upperarm.'+k,s,arm.upperLift+(s<0?1.7*breath:0),arm.upperForward)
   point('lowerarm.'+k,s,arm.lowerLift+(s<0?1.7*breath:0),arm.lowerForward)
   turnTo('hand.'+k).copy(turnTo('lowerarm.'+k))
   sway.setFromAxisAngle(aim.set(0,0,1),s*deg(legs.spread))
   for(const joint of ['upperleg.','lowerleg.'])turnTo(joint+k).premultiply(sway)
  }
  pose(actor,frame)
  actor.root.position.y*=actor.root.scale.x
  actor.eyes.face.map=actor.eyes.frames[0]
  toward(direction,1,club.rise,club.direction)
  hand.getWorldQuaternion(rot).invert().multiply(group.getWorldQuaternion(sway))
  bat.quaternion.setFromUnitVectors(up,direction).premultiply(rot)
  bat.position.set(-actor.handOffset,0,0).addScaledVector(aim.copy(up).applyQuaternion(bat.quaternion),club.grip*bat.scale.y)
 }
 let time=0,rush=0
 const sole=actor.at['foot.l'][1]*scale
 const rest=new T.Quaternion(),twist=new T.Quaternion(),axis=new T.Vector3(),leg=new T.Vector3()
 const turn=name=>frame.q[bones.indexOf(name)]
 // Forward reach of a leg, from -1 behind the body to 1 in front.
 const reach=k=>leg.set(0,-1,0).applyQuaternion(turn('upperleg.'+k)).z
 function foot(out){
  const [l,r]=['l','r'].map(k=>actor.bones['foot.'+k].getWorldPosition(new T.Vector3()))
  return out.copy(l.y<r.y?l:r)
 }
 function update(dt,side,targetY=1.45,boosting=false,phase=time+dt*1.14,sweep=0){
  time=phase
  sample(run,time%run.duration,frame)
  rush=T.MathUtils.damp(rush,boosting?1:0,11,dt)
  let hop=0,stretch=0
  if(rush>.01){
   // Cartoon sprint: huge strides, swinging shoulders and a bound per step.
   const amount=1+.62*rush
   for(const joint of ['upperleg.','lowerleg.'])for(const k of ['l','r'])turn(joint+k).slerpQuaternions(rest,turn(joint+k).clone(),amount)
   const split=T.MathUtils.clamp(reach('l'),-1,1)
   twist.setFromAxisAngle(axis.set(0,1,0),.5*rush*split)
   turn('chest').premultiply(twist)
   twist.setFromAxisAngle(axis.set(0,0,1),.13*rush*split)
   turn('head').premultiply(twist)
   hop=.2*rush*Math.max(0,split*split-.18)
   stretch=rush*(.16*split*split-.07)
  }
  if(boosting){
   const lean=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),.52)
   frame.q[bones.indexOf('chest')].premultiply(lean)
   frame.q[bones.indexOf('head')].slerp(lean,.38)
   const free=side>0?'l':'r'
   // Pump the free arm hard against the leg on the same side.
   const pump=-1.5*T.MathUtils.clamp(reach(free),-1,1)
   const point=(joint,x,y,z)=>turn(joint+free).setFromUnitVectors(new T.Vector3(side,0,0),new T.Vector3(side*x,y,z).normalize())
   point('upperarm.',.45,-.5,pump)
   point('lowerarm.',.12,.15+pump*.6,.3+pump*.9)
   turn('hand.'+free).copy(turn('lowerarm.'+free))
  }
  pose(actor,frame)
  actor.root.scale.set(scale*(1-stretch*.55),scale*(1+stretch),scale*(1-stretch*.55))
  actor.root.position.y*=actor.root.scale.y
  // Wide strides lift both feet, so plant the lower one before adding the bound.
  if(rush>.01)actor.root.position.y+=hop-rush*(foot(leg).y-group.position.y-sole)
  blink(actor,dt)
  // Keep the carrying arm extended in the model's rest direction as the legs run.
  const suffix=side>0?'r':'l'
  const arm=actor.bones['upperarm.'+suffix],palm=actor.bones['hand.'+suffix]
  arm.quaternion.copy(actor.bones.chest.quaternion).invert().multiply(actor.bones.hips.quaternion.clone().invert())
  arm.rotateZ(-side*Math.atan2(targetY-1,1.35)*.78)
  actor.bones['lowerarm.'+suffix].quaternion.identity()
  palm.quaternion.identity()
  if(bat.parent!==palm)palm.add(bat)
  bat.position.x=-side*actor.handOffset
  // Aim the barrel at the selected shelf, compensating for the running bounce.
  bat.getWorldPosition(direction)
  direction.sub(group.position).negate()
  direction.x+=side*1.55
  direction.y+=targetY
  direction.z+=sweep-.2+(boosting?.22:0)
  bat.scale.y=height/size*direction.length()/1.045
  direction.normalize()
  palm.getWorldQuaternion(rot).invert().normalize()
  bat.quaternion.setFromUnitVectors(up,direction).premultiply(rot)
 }
 update(0,1)
 bat.scale.setScalar(height/size)
 const victory=clip('Cheering')
 function cheer(time){
  actor.root.scale.setScalar(scale)
  pose(actor,sample(victory,time%victory.duration,frame))
  actor.root.position.y*=actor.root.scale.x
  actor.eyes.face.map=actor.eyes.frames[0]
 }
 // The floss: straight arms swing from side to side past the body, twice in front and
 // twice behind, while the hips go the other way over planted feet.
 function floss(time){
  const beat=time/.31,wave=Math.cos(Math.PI*beat),swing=wave*(1.5-.5*wave*wave)
  actor.root.scale.setScalar(scale)
  frame.hips.set(-.17*swing,0,0)
  for(const q of frame.q)q.identity()
  const roll=(name,angle)=>turn(name).setFromAxisAngle(axis.set(0,0,1),angle)
  roll('hips',-.24*swing)
  roll('chest',.2*swing)
  roll('head',-.1*swing)
  for(const [k,s] of [['l',1],['r',-1]]){
   // out is 1 with the arm at its own side and 0 with it across the body. It moves
   // between front and back only while it is out, so it never cuts through her.
   const out=(1+s*swing)/2,depth=s>0?Math.sin(Math.PI*beat/2):Math.cos(Math.PI*beat/2)
   direction.set(s*T.MathUtils.lerp(-1.05,1.15,out),-.62,.8*depth*(1-.6*out)).normalize()
   for(const joint of ['upperarm.','lowerarm.','hand.'])turn(joint+k).setFromUnitVectors(leg.set(s,0,0),direction)
   for(const joint of ['upperleg.','lowerleg.'])roll(joint+k,.42*swing+s*.14)
  }
  pose(actor,frame)
  actor.root.position.y*=actor.root.scale.x
  actor.eyes.face.map=actor.eyes.frames[0]
 }
 // Where something sitting on the head goes, in world space.
 function crown(position,rotation){
  const head=actor.bones.head
  group.updateWorldMatrix(true,true)
  head.localToWorld(position.set(0,2*actor.headBox.y,0))
  head.getWorldQuaternion(rotation)
 }
 return {look,blink:dt=>blink(actor,dt),lounge,crown,group,update,ready,bat,cheer,floss,foot}
}

export function makeBat(){
 const bat=new T.Group()
 function segment(y,length,top,bottom,color){
  const part=new T.Mesh(new T.CylinderGeometry(top,bottom,length,10),new T.MeshStandardMaterial({color,flatShading:true}))
  part.position.y=y
  bat.add(part)
 }
 segment(-.16,.06,.06,.056,0xbb5922)
 segment(.035,.34,.036,.036,0x38233b)
 segment(.38,.35,.078,.036,0xe69742)
 segment(.81,.52,.087,.078,0xffbe63)
 segment(1.09,.05,.067,.087,0xffcf78)
 segment(.94,.07,.089,.088,0xdf2820)
 segment(.87,.025,.088,.088,0xdf2820)
 return bat
}
