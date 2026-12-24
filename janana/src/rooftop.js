// Vector scenery for the rooftop picker.
function rooftop(){
 let seed=1943041237 // Start at the original cloud and skyline sequence.
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
 // Larger clouds drift faster. Both ends of the loop are outside the viewBox.
 function cloud(){
  const x=rand()*1540-190,y=205+rand()*220,scale=.42+rand()
  const seconds=2000/(4+scale*8)
  const delay=-seconds*(x+400)/2000
  return `<g transform="translate(${x} ${y})">
   <g class="cloud" style="--start:${-400-x}px;--duration:${seconds}s;--delay:${delay}s">
    <path transform="scale(${scale})" fill="#fbb7c8" opacity=".18" d="M-90 0Q-75 -7 -39 -7Q-15 -48 20 -31Q64 -95 110 -22Q149 -24 161 -8Q231 -6 257 0Z"/>
   </g>
  </g>`
 }
 function city(layer){
  return repeat(23,i=>{
   const x=i*69-30,y=410+layer*70+rand()*120-120*Math.abs(i-10)/10
   const c=['#816397','#514977','#302e59'][layer]
   return `<g transform="translate(${x} ${y})" fill="${c}"><path d="M0 350V0H17V-16H47V0H83V350Z"/>
   ${i%3?'':'<path d="M33 0V-61M15 -49H52M23 -57H45" stroke="currentColor" stroke-width="3"/>'}
   ${repeat(32,j=>`<rect x="${7+j%4*17}" y="${14+Math.floor(j/4)*24}" rx="1" width="10" height="14" fill="${rand()<.24?'#ffc484':'#171e48'}" opacity="${rand()*.7+.15}"/>`)}</g>`
  })
 }
 $('town').innerHTML=`<svg viewBox="0 0 1440 800" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
 <defs><linearGradient id="dusk" x2="0" y2="1"><stop stop-color="#191e49"/><stop offset=".39" stop-color="#585292"/><stop offset=".68" stop-color="#f39191"/><stop offset="1" stop-color="#ffbf80"/></linearGradient>
 <radialGradient id="mist"><stop stop-color="#fff3ac" stop-opacity=".33"/><stop offset="1" stop-color="#fff3ac" stop-opacity="0"/></radialGradient>
 </defs>
 <path fill="url(#dusk)" d="M0 0H1440V800H0Z"/>
 <circle cx="1152" cy="137" r="138" fill="url(#mist)"/><path fill="#ffecaa" d="M1177 81A61 61 0 1 0 1211 149A49 49 0 0 1 1177 81"/>
 ${repeat(14,cloud)}
 ${repeat(3,city)}
 <g fill="none" stroke="#232444" stroke-width="4"><path d="M-30 23Q170 188 429 -10M-30 44Q187 214 475 -20M1250 -10Q1360 112 1460 91M-60 278Q60 354 260 288M1225 315Q1350 363 1460 260"/>
 <path stroke-width="14" d="M69 610L95 185M1318 649L1343 232"/><path stroke-width="8" d="M36 216H151M1285 257H1392M54 238H133M1304 278H1388"/></g>
 </svg>
 <svg id="roof" width="100%" height="100%" aria-hidden="true"><defs><pattern id="roofTiles" width="96" height="67" y="22" patternUnits="userSpaceOnUse"><path fill="#292746" d="M0 0H96V67H0Z"/><path fill="#39355c" d="M2 0H94V53Q48 75 2 53"/><path fill="#514470" d="M2 0H13V56L2 53"/></pattern></defs>
 <rect width="100%" height="100%" fill="url(#roofTiles)"/><rect width="100%" height="22" fill="#201e40"/><rect width="100%" height="6" y="-3" fill="#b07b94"/></svg>`
}
// Build the showroom once from the room cat's resting meshes. Only the
// geometry is shared so rotating the preview leaves the game rig untouched.
function catPreview(){
 const host=$('catStage')
 const view=new T.WebGLRenderer({alpha:true,antialias:true})
 const surface=view.domElement
 host.append(surface)
 surface.setAttribute('aria-label','3D cat preview. Drag to rotate.')
 const stage=new T.Scene(),model=new T.Group()
 const camera=new T.OrthographicCamera(-1,1,1,-1,.1,20)
 camera.position.set(0,2.42,6)
 camera.lookAt(0,.69,0)
 const key=new T.DirectionalLight(0xffefda,1.85)
 key.position.set(-3,5,4)
 const rim=new T.DirectionalLight(0xffc897,2.7)
 rim.position.set(2,3,-4)
 stage.add(model,key,rim,new T.HemisphereLight(0xfff8ff,0xc4afe9,1.69))
 const coat=facePaint()
 const markings=new T.MeshLambertMaterial({map:coat.material.map})
 const face=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const pieces=[]
 for(const p of items.Cat.pieces){
  const d=p.userData
  if(d.pose!==0)continue
  const mat=d.expression?face:d.face?markings:new T.MeshLambertMaterial({color:d.base})
  const o=new T.Mesh(p.geometry,mat)
  o.position.copy(p.position);o.quaternion.copy(p.quaternion);o.scale.copy(p.scale)
  model.add(o)
  pieces.push({o,d,y:p.position.y,baseScale:p.scale.clone()})
 }
 // Grooming: the right paw comes up to the mouth, gets licked, then wipes
 // over the face. Arm and head pieces are re-posed from their rest pose.
 const V=(...a)=>new T.Vector3(...a),up=V(0,1,0)
 const arm=pieces.find(p=>p.d.arm===1),paw=pieces.find(p=>p.d.paw===1)
 const armLength=arm.o.geometry.parameters.height
 const shoulder=arm.o.position.clone().sub(up.clone().applyQuaternion(arm.o.quaternion).multiplyScalar(armLength/2))
 const rest=paw.o.position.clone(),pawQuat=paw.o.quaternion.clone()
 for(const p of pieces)if(p.d.head){p.pos=p.o.position.clone();p.quat=p.o.quaternion.clone()}
 const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b)
 const lick=V(.1,.8,.5),nod=new T.Quaternion(),turn=new T.Euler()
 // Flat white diamonds pop around the face while the cat grooms. They always face the viewer.
 const diamond=new T.Shape([V(0,1.9),V(.82,0),V(0,-1.9),V(-.82,0)].map(p=>new T.Vector2(p.x,p.y)))
 const flat=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide})
 const facing=new T.Quaternion()
 // Spot 0 sat right over the mouth, so the set starts at 1.
 const sparkles=Array.from({length:7},(_,j)=>{
  const i=j+1
  const o=new T.Mesh(new T.ShapeGeometry(diamond),flat)
  o.visible=false;model.add(o)
  return {o,a:i*2.4,r:.55+(i%3)*.12,h:.72+(i%4)*.13,off:i/8,size:.045+(i%3)*.012}
 })
 function sparkle(t,on,strength){
  facing.copy(model.quaternion).invert().multiply(camera.quaternion)
  for(const s of sparkles){
   // Each diamond stays put and twinkles: it pops up to full size and shrinks away.
   const f=(t*.9+s.off)%1
   s.o.visible=on&&strength>0
   if(!s.o.visible)continue
   s.o.position.set(Math.sin(s.a)*s.r,s.h+.2,.18+Math.cos(s.a)*s.r*.6)
   s.o.quaternion.copy(facing)
   s.o.scale.setScalar(s.size*strength*Math.sin(Math.PI*f)**2)
  }
 }
 function groom(t){
  const c=t%7
  const raise=smooth(2,2.5,c)*(1-smooth(5.8,6.3,c))
  const licking=c>2.4&&c<4.5,wiping=c>=4.5&&c<5.8
  const target=rest.clone().lerp(lick,raise)
  let down=.16*raise,side=0
  if(licking){
   target.y+=.03*Math.sin(c*15);target.z+=.015*Math.sin(c*15)
   down+=.05*Math.sin(c*15)
  }else if(wiping){
   const u=(c-4.5)/1.3*Math.PI*2
   target.add(V(.06*Math.sin(u)+.05*smooth(4.5,5,c),.15*(1-Math.cos(u))/2+.04,-.03*(1-Math.cos(u))/2))
   side=-.16*Math.sin(Math.PI*(c-4.5)/1.3);down-=.08*Math.sin(Math.PI*(c-4.5)/1.3)
  }
  const dir=target.clone().sub(shoulder),length=dir.length()
  arm.o.position.copy(shoulder).addScaledVector(dir,.5)
  arm.o.quaternion.setFromUnitVectors(up,dir.normalize())
  arm.o.scale.set(arm.baseScale.x,arm.baseScale.y*length/armLength,arm.baseScale.z)
  paw.o.position.copy(target)
  paw.o.quaternion.copy(pawQuat)
  nod.setFromEuler(turn.set(down,0,side))
  for(const p of pieces)if(p.d.head){
   const pivot=V(...p.d.head)
   p.o.position.copy(p.pos).sub(pivot).applyQuaternion(nod).add(pivot)
   p.o.quaternion.copy(nod).multiply(p.quat)
  }
  sparkle(t,licking||wiping,smooth(2.4,2.8,c)*(1-smooth(5.4,5.8,c)))
  return licking||wiping
 }
 let yaw=-.32,dragX=null,last=-Infinity
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const showing=()=>['start','result'].includes(document.body.dataset.mode)
 function draw(ms){
  if(!showing()||$('landing').inert||!surface.clientWidth)return
  const t=reduce.matches?0:ms*.001
  model.rotation.y=yaw
  const busy=groom(t)
  for(const {o,d} of pieces){
   if(!o.visible)continue
   if(d.head)o.position.y+=(breed===2?.055:0)+.012*Math.sin(t*2.4)
   if(d.expression)o.geometry=features[busy||t%4.2>4.05?4:3]
  }
  view.render(stage,camera)
 }
 // The roof edge follows the cat's back paws so it always sits on the roof.
 const seat=new T.Vector3()
 function placeRoof(){
  const box=host.getBoundingClientRect()
  if(!box.height)return
  seat.set(0,model.position.y,-.22).project(camera)
  $('roof').style.top=Math.round(box.top+(1-seat.y)/2*box.height)+'px'
 }
 addEventListener('resize',placeRoof)
 $('landing').addEventListener('scroll',placeRoof,{passive:true})
 function loop(ms){
  if(!showing())return
  if(ms-last>=32){draw(ms);last=ms}
  if(!reduce.matches)frame=requestAnimationFrame(loop)
 }
 let frame
 function activate(){
  cancelAnimationFrame(frame)
  if(showing()){
   draw(performance.now());placeRoof()
   if(!reduce.matches)frame=requestAnimationFrame(loop)
  }
 }
 new MutationObserver(activate).observe(document.body,{attributes:true,attributeFilter:['data-mode']})
 new ResizeObserver(()=>{
  const w=host.clientWidth,h=host.clientHeight
  if(!w||!h)return
  view.setPixelRatio(Math.min(devicePixelRatio,2))
  view.setSize(w,h,false)
  camera.right=w/h;camera.left=-w/h;camera.updateProjectionMatrix()
  draw(performance.now());placeRoof()
 }).observe(host)
 surface.onpointerdown=e=>{
  surface.setPointerCapture(e.pointerId)
  dragX=e.clientX
 }
 surface.onpointermove=e=>{
  if(dragX===null)return
  yaw+=(e.clientX-dragX)*5/host.clientWidth
  dragX=e.clientX;draw(performance.now())
 }
 surface.onlostpointercapture=()=>dragX=null
 // The preview canvas follows the leap so the paws can pass the roof edge.
 function leap(start){
  const landing=$('landing')
  if(landing.inert)return
  if(reduce.matches){start();return}
  landing.inert=true
  dragX=null
  cancelAnimationFrame(frame)
  const begin=performance.now(),startYaw=Math.atan2(Math.sin(yaw),Math.cos(yaw))
  const scale=model.scale.clone(),baseY=model.position.y
  const legs=[-1,1].map(side=>{
   const limb=pieces.find(p=>p.d.arm===side)
   const foot=pieces.find(p=>p.d.paw===side).o
   const joint=shoulder.clone();joint.x*=side
   const base=rest.clone();base.x*=side
   return {limb,foot,joint,base,side}
  })
  const drop=innerHeight-host.getBoundingClientRect().top+20
  const height=host.clientHeight,lift=height*.68
  const controls=landing.querySelectorAll('#corner,#wordmark,h1,#catCarousel button,#catName,.actions')
  const fades=Array.from(controls,o=>o.animate([{opacity:1},{opacity:0}],{duration:180,fill:'forwards'}))
  function jump(now){
   const t=Math.max(0,(now-begin)/1000)
   const crouch=smooth(0,.16,t)*(1-smooth(.16,.29,t))
   const flight=Math.max(0,(t-.21)/.57)
   const reach=smooth(.2,.5,t)
   const pitch=.12*crouch+.33*reach
   const dropY=(drop+lift)*flight*flight-lift*flight
   // Keep the extended paws inside the WebGL viewport as the cat pitches forward.
   const offset=.22*reach
   model.position.y=baseY+offset
   surface.style.transform='translateY('+(dropY+offset*height*.48)+'px)'
   model.rotation.set(pitch,startYaw*(1-smooth(0,.31,t)),0,'YXZ')
   model.scale.copy(scale).multiply(V(1+.07*crouch,1-.22*crouch,1+.07*crouch))
   groom(0)
   for(const {limb,foot,joint,base,side} of legs){
    foot.position.copy(base).addScaledVector(V(side*.083,.04,.24),reach)
    const dir=foot.position.clone().sub(joint)
    limb.o.position.copy(joint).addScaledVector(dir,.5)
    limb.o.scale.y=limb.baseScale.y*dir.length()/armLength
    limb.o.quaternion.setFromUnitVectors(up,dir.normalize())
   }
   for(const {o,d} of pieces)if(d.expression)o.geometry=features[crouch>.7?4:3]
   view.render(stage,camera)
   if(flight<1){frame=requestAnimationFrame(jump);return}
   model.position.y=baseY
   model.rotation.set(0,yaw,0,'XYZ')
   model.scale.copy(scale)
   for(const {limb,foot,joint,base} of legs){
    foot.position.copy(base)
    limb.o.position.copy(joint).lerp(base,.5)
    limb.o.scale.copy(limb.baseScale)
    limb.o.quaternion.setFromUnitVectors(up,base.clone().sub(joint).normalize())
   }
   surface.style.transform=''
   for(const fade of fades)fade.cancel()
   landing.inert=false
   start()
  }
  frame=requestAnimationFrame(jump)
 }
 activate()
 return {leap,choose(i){
  yaw=-.32
  const tint=new T.Color(coats[i])
  coat.drawFace(tint)
  model.scale.setScalar(i===2?.91:1)
  model.position.y=-.06
  placeRoof()
  for(const {o,d,baseScale} of pieces){
   if(d.head)o.scale.copy(baseScale).multiplyScalar(i===2?kittenHeadScale:1)
   if(!d.face&&(d.base===fur||d.base===gray))o.material.color.copy(tint).multiplyScalar(d.base===gray?.72:1)
   if(d.base===0xf0bd44)o.scale.setScalar(i===3?.15:.076)
   if(d.base===0x8e4536)o.material.color.set(i===3?0xfa3439:d.base)
  }
  draw(performance.now())
 }}
}
