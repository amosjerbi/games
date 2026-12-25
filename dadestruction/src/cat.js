import * as T from 'three'
import {config} from './config'

// The whole face is flat paint on a skin that hugs the head: almond eyes with
// tall pupils, a small nose, a curled mouth, whisker marks and
// three forehead stripes.
const WIDE=.96,TALL=.64,RISE=.11,EYES=.075
function paintedFace(){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d'),unit=1024/WIDE
 canvas.width=1024;canvas.height=Math.round(TALL*unit)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const skin=new T.PlaneGeometry(WIDE,TALL,32,28),p=skin.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i)+RISE
  p.setXYZ(i,x,y,.409*Math.sqrt(Math.max(.02,1-(x/.51)**2-(y/.44)**2)))
 }
 skin.computeVertexNormals()
 const mesh=new T.Mesh(skin,new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.9}))
 let drawn,shut=0
 // x and y run from -1 to 1, to the viewer's right and up.
 function look(x,y){
  const dx=Math.round(x*24)/24,dy=Math.round(y*24)/24,key=dx+','+dy+','+shut
  if(key===drawn)return
  drawn=key
  g.setTransform(1,0,0,1,0,0)
  g.clearRect(0,0,canvas.width,canvas.height)
  const middle=canvas.height/2-(EYES-RISE)*unit
  g.lineCap='round'
  for(const s of [-1,1]){
   // Local units: positive u towards the ear, positive v down.
   g.setTransform(s*unit,0,0,unit,canvas.width/2,middle)
   g.strokeStyle='#a8492b';g.lineWidth=.014;g.lineCap='butt'
   g.beginPath()
   for(const [a,b,c,d] of [[.362,-.082,.388,-.112],[.388,-.045,.425,-.063],[.4,-.005,.436,-.004],[.3,.128,.375,.15],[.292,.166,.352,.19]]){g.moveTo(a,b);g.lineTo(c,d)}
   g.stroke()
   // Half of the mouth, curling up from under the nose.
   g.strokeStyle='#2b2030';g.lineWidth=.017;g.lineCap='round'
   g.beginPath()
   g.moveTo(0,.122)
   g.bezierCurveTo(.018,.15,.062,.156,.094,.132)
   g.stroke()
   g.setTransform(s*unit,0,0,unit,canvas.width/2+s*.222*unit,middle)
   g.rotate(-.1)
   const lid=new Path2D()
   lid.moveTo(-.128,.03)
   lid.bezierCurveTo(-.085,-.075,-.035,-.112,.012,-.108)
   lid.bezierCurveTo(.07,-.1,.105,-.05,.14,.005)
   lid.bezierCurveTo(.09,.06,.045,.082,-.005,.08)
   lid.bezierCurveTo(-.06,.078,-.1,.055,-.128,.03)
   lid.closePath()
   if(shut===1){
    // Closed: just the lower lid.
    g.lineWidth=.022;g.strokeStyle='#2b2030'
    g.beginPath();g.moveTo(-.125,.02);g.quadraticCurveTo(.005,.105,.135,.005);g.stroke()
    continue
   }
   const eye=new Path2D()
   eye.addPath(lid,new DOMMatrix([1,0,0,1-shut,0,.045*shut]))
   g.fillStyle='#fffdf8';g.fill(eye)
   g.save();g.clip(eye)
   g.beginPath()
   g.ellipse(s*dx*.062,-.012-dy*.03,.05,.15,0,0,7)
   g.fillStyle='#2b2030';g.fill()
   g.restore()
   g.lineWidth=.019;g.lineJoin='round';g.strokeStyle='#2b2030';g.stroke(eye)
  }
  g.setTransform(unit,0,0,unit,canvas.width/2,middle)
  // Stripes start broad on the crown and taper to a point above the eyes.
  g.fillStyle='#c4511a'
  for(const s of [-1,0,1]){
   const top=s*.15,tip=s*.088,low=s?-.135:-.115
   g.beginPath()
   g.moveTo(top-.034,-.282)
   g.quadraticCurveTo(top,-.298,top+.034,-.282)
   g.quadraticCurveTo(top+.03-s*.012,-.2,tip,low)
   g.quadraticCurveTo(top-.03-s*.012,-.2,top-.034,-.282)
   g.fill()
  }
  g.beginPath()
  g.moveTo(-.027,.083);g.lineTo(.027,.083);g.lineTo(0,.113);g.closePath()
  g.fillStyle=g.strokeStyle='#8a5a6b';g.lineWidth=.008;g.lineJoin='round'
  g.fill();g.stroke()
  map.needsUpdate=true
 }
 look(0,0)
 // How far the lids are down, from 0 to 1. Shows at the next look().
 return {mesh,look,lids(value){shut=value}}
}

// Low-poly ginger cat with a swinging tail and bell collar.
export async function catModel(){
 const {model,height}=config.family.cat
 const group=new T.Group()
 if(model){
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
  const {scene,animations}=await new GLTFLoader().loadAsync(model)
  const box=new T.Box3().setFromObject(scene,true)
  const scale=height/(box.max.y-box.min.y)
  scene.scale.multiplyScalar(scale);scene.position.y-=box.min.y*scale
  group.add(scene)
  const mixer=new T.AnimationMixer(scene)
  const actions=new Map(animations.map(c=>[c.name.toLowerCase(),mixer.clipAction(c)]))
  let previous
  return {group,update(dt,time,jump,swipe){
   const action=actions.get(swipe?'swipe':jump?'leap':'run')||actions.get('run')
   if(action&&action!==previous){
    previous?.fadeOut(.06);action.reset().fadeIn(.06).play();previous=action
   }
   mixer.update(dt)
  }}
 }
 const fur=0xff9e36,ginger=0xc85418,cream=0xfff3da,SKIN=0xffd8c5 // The girl's skin.
 const mats=new Map(),sphere=new T.SphereGeometry(1,10,7)
 function part(parent,geo,color,x,y,z){
  if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,flatShading:true}))
  const m=new T.Mesh(geo,mats.get(color))
  m.position.set(x,y,z);parent.add(m);return m
 }
 function oval(parent,c,x,y,z,w,h=w,d=w){
  const m=part(parent,sphere,c,x,y,z)
  m.scale.set(w,h,d);return m
 }
 const body=new T.Group(),head=new T.Group(),legs=[]
 group.add(body);body.add(head)
 group.scale.setScalar(height/1.48)
 oval(body,fur,0,.56,0,.34,.34,.63)
 oval(body,cream,0,.48,.28,.28,.29,.35)
 head.position.set(0,.89,.435)
 oval(head,fur,0,0,0,.5,.43,.4)
 // A flat triangle on that side: down from the tip, and across, as shares of it.
 const inner=new T.BufferGeometry().setFromPoints([[.24,0],[.8,-.62],[.8,.62]].map(([down,across])=>
  new T.Vector3(.21*Math.sin(Math.PI/5)*down*across,.215-.43*down,.21*Math.cos(Math.PI/5)*down)))
 inner.computeVertexNormals()
 for(const s of [-1,1]){
  for(const end of [-1,1]){
   const leg=new T.Group()
   leg.position.set(s*.18,.56,end*.355)
   body.add(leg);legs.push({leg,s,end})
   oval(leg,fur,0,-.21,0,.112,.27,.108)
   oval(leg,cream,0,-.451,.025,.126,.09,.15)
  }
  // One flat side of the ear faces forward and carries the inner ear.
  const ear=part(head,new T.ConeGeometry(.21,.43,5).rotateY(Math.PI/5),fur,s*.31,.39,0)
  ear.rotation.z=-s*.28
  part(ear,inner,SKIN,0,0,.004)
 }
 const face=paintedFace()
 head.add(face.mesh)
 part(body,new T.CylinderGeometry(.338,.318,.09,12),0xe5324c,0,.58,.397)
 oval(body,0xffcf18,0,.51,.727,.083)
 const path=new T.CatmullRomCurve3([[0,0,0],[.04,.2,-.21],[.11,.56,-.31],[.21,.72,-.27],[.32,.75,-.15]].map(v=>new T.Vector3(...v)))
 const tail=part(body,new T.TubeGeometry(path,10,.094,7),ginger,0,.56,-.48)
 oval(tail,cream,.32,.75,-.15,.107)
 // Two round cheeks that only show while the cat twerks.
 const cheeks=[-1,1].map(s=>oval(body,fur,s*.16,.6,-.47,.24,.25,.23))
 for(const cheek of cheeks)cheek.visible=false
 function update(dt,time,jump,swipe){
  tail.rotation.z=.46*Math.sin(time*13)
  body.rotation.x=jump?-.12:.07*Math.sin(time*23)
  head.rotation.z=.12*Math.sin(time*11)
  for(const {leg,s,end} of legs){
   leg.rotation.x=swipe&&end===1?-1.5+s*.87*Math.sin(time*42):jump?-end*1.13:s*end*.72*Math.sin(time*26)
  }
 }
 // The head turns a little with the eyes.
 const gaze={x:0,y:0}
 function look(x,y){
  gaze.x=x;gaze.y=y
  face.look(x,y)
 }
 // Blinks now and then: seconds since the last one began, negative while waiting.
 let wait=-3
 function blink(dt){
  wait+=dt
  if(wait>.2)wait=-(2+Math.random()*3.5)
  face.lids(wait<0?0:wait<.04||wait>.16?.5:1)
 }
 // Title pose, from the values in title-poses.js: a loaf with its legs folded away.
 const deg=T.MathUtils.degToRad
 function loaf(time,{head:face,paws:{tuck,spread},tail:{side,wag},breathing}){
  const breath=.02*breathing*Math.sin(time*2.1)
  body.scale.set(1-breath*.4,1+breath,1)
  head.position.set(0,face.height,.47)
  head.rotation.set(deg(face.nod)-breath-.16*gaze.y,deg(face.turn)+.3*gaze.x,deg(face.tilt)+.05*Math.sin(time*1.3))
  tail.rotation.z=deg(side)+deg(wag)*Math.sin(time*2.4)
  for(const {leg,s,end} of legs){
   leg.position.set(s*.16,end>0?.35:.42,end>0?.42:.02)
   leg.rotation.set(deg(tuck),0,s*deg(spread))
  }
 }
 // The end-of-run dance: front paws planted, rear up and shaking, tail wagging,
 // and the head looking back over a shoulder.
 function twerk(time){
  const beat=Math.sin(time*19),lift=.27+.17*beat,paw=.355
  body.rotation.set(lift,.13*Math.sin(time*9.5),0)
  // Rock around the front paws so they stay on the ground.
  body.position.set(0,paw*Math.sin(lift),paw*(1-Math.cos(lift)))
  cheeks.forEach((cheek,i)=>{
   const bounce=Math.max(0,Math.sin(time*19+i*Math.PI))
   cheek.visible=true
   cheek.position.y=.6+.11*bounce
   cheek.scale.set(.24,.25+.04*bounce,.23)
  })
  tail.rotation.set(-.3,0,.75*Math.sin(time*9.5))
  tail.position.y=.64+.06*beat
  head.rotation.set(-lift*.8,-1.9,.1*Math.sin(time*4.75))
  for(const {leg,end} of legs)leg.rotation.x=end===1?-lift:-lift*.55
 }
 function rest(){
  face.lids(0)
  body.position.set(0,0,0)
  body.rotation.set(0,0,0)
  tail.position.y=.56
  tail.rotation.set(0,0,0)
  for(const cheek of cheeks)cheek.visible=false
  look(0,0)
  body.scale.setScalar(1)
  head.position.set(0,.89,.435)
  head.rotation.set(0,0,0)
  for(const {leg,s,end} of legs){
   leg.position.set(s*.18,.56,end*.355)
   leg.rotation.set(0,0,0)
  }
 }
 return {group,update,loaf,look,blink,rest,twerk}
}
