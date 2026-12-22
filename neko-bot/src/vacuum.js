// One vacuum keeps moving even when the cat is watching a different room.
function createVacuum({rooms,damage,score,onClean}){
 const bot=new T.Group(),body=new T.Group()
 bot.name='Vacuum'
 scene.add(bot);bot.add(body);bot.visible=false
 const dark=0x191923,white=0xdcdbea,lime=0xd5eb24
 const light=new T.MeshBasicMaterial({color:0xeaffff})
 const led=new T.MeshBasicMaterial({color:lime})
 function part(parent,geo,color,x,y,z){
  const m=new T.Mesh(geo,color.isMaterial?color:paint(color))
  m.position.set(x,y,z);m.castShadow=true
  parent.add(m);return m
 }
 function box(parent,c,x,y,z,w,h,d){
  const m=part(parent,cube,c,x,y,z)
  m.scale.set(w,h,d);return m
 }
 function shell(c,w,d,y,h,r){
  const s=new T.Shape(),a=w/2,b=d/2
  s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r)
  s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b)
  s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r)
  s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b)
  const geo=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:4})
  part(body,geo,c,0,y,0).rotation.x=-Math.PI/2
 }
 shell(dark,.82,.78,.065,.09,.17)
 shell(white,.89,.87,.14,.13,.18)
 shell(0x8b889c,.78,.74,.27,.065,.14)
 shell(white,.75,.7,.33,.68,.13)
 shell(dark,.76,.71,1.01,.075,.14)
 part(body,new T.CylinderGeometry(.055,.055,.03,12),led,0,1.1,0)
 for(const side of [-1,1]){
  const panel=box(body,lime,side*.38,.67,0,.045,.61,.43)
  panel.rotation.x=-.11
  part(body,new T.CylinderGeometry(.125,.125,.075,12),dark,side*.39,.13,-.05).rotation.z=Math.PI/2
 }
 const face=new T.Group()
 face.position.set(0,.89,.369);face.rotation.x=-.35;body.add(face)
 box(face,dark,0,0,0,.57,.32,.074)
 const eyes=[-.119,.119].map(x=>part(face,new T.TorusGeometry(.062,.013,5,16),light,x,0,.042))
 box(body,dark,0,.53,.36,.073,.19,.02)
 box(body,led,0,.49,.375,.032,.045,.01)
 box(body,dark,0,.2,.438,.28,.055,.02)
 const brushes=[-.32,.32].map(x=>{
  const hub=new T.Group()
  hub.position.set(x,.055,.34);bot.add(hub)
  for(let i=0;i<4;i++)box(hub,dark,0,0,0,.042,.045,.36).rotation.y=i*Math.PI/4
  return hub
 })
 const ring=part(bot,new T.RingGeometry(.5,.56,36),led,0,.025,0)
 ring.rotation.x=-Math.PI/2;ring.castShadow=false
 const dust=Array.from({length:10},()=>box(bot,light,0,0,0,.045,.045,.045))
 const pos=bot.position
 const maps=new Map(),status=$('botStatus')
 const stayAt=500,penalty=80,reaction=2.5,wash=3.2
 const hops=(a,b)=>a===b?0:a==='Hallway'||b==='Hallway'?1:2
 let room,view,phase,target,destination,path,goal,clock,time,yaw
 function reset(){
  maps.clear()
  room='Hallway';view=null;phase='idle';target=destination=null
  path=[];goal=null;clock=time=0;yaw=-.55
  pos.set(2.4,0,1.4)
 }
 // Capture locations before the editor reuses its meshes for another room.
 function remember(){
  if(!view)return
  const map={layout:life.floorLayout(),points:{}}
  for(const key of ['Door',...damage[view]]){
   const g=items[key].group
   map.points[key]=(g.getObjectByName('Fallen window')||g).getWorldPosition(new T.Vector3())
  }
  maps.set(view,map)
 }
 function nav(){
  return life.navigation(pos,room===view?null:maps.get(room).layout)
 }
 function place(at){
  const grid=nav()
  pos.copy(grid.nearest(grid.queue,at)?.p||at).setY(0)
 }
 function enter(n){
  view=n
  if(!view){bot.visible=false;return}
  remember()
  if(view===room&&phase==='idle')place(pos)
  drawBot(0)
 }
 function point(key){
  if(view!==room)return maps.get(room).points[key]
  const g=items[key].group
  return (g.getObjectByName('Fallen window')||g).getWorldPosition(new T.Vector3())
 }
 function route(key){
  goal=point(key)
  const grid=nav()
  path=grid.path(grid.nearest(grid.queue,goal))
 }
 function choose(){
  // Decide only between jobs. Distance is a preference, never a score deduction.
  let best=room,weight=score(room)
  if(weight<stayAt){
   if(!weight)weight=-Infinity
   for(const n of rooms){
    if(n===room||!damage[n].size)continue
    const value=score(n)-penalty*hops(room,n)
    if(value>weight){best=n;weight=value}
   }
  }
  if(best!==room){
   destination=best;phase='signal';clock=reaction;goal=point('Door')
  }else if(damage[room].size)startJob()
 }
 function startJob(){
  target=damage[room].values().next().value
  phase='locate';clock=1.2;goal=point(target)
 }
 function advance(dt){
  clock-=dt
  if(phase==='idle'){choose();return}
  if(phase==='signal'&&clock<=0){phase='exit';route('Door')}
  if(phase==='locate'&&clock<=0){phase='approach';route(target)}
  if(phase==='exit'||phase==='approach'){
   if(path.length){
    const p=path[0],d=Math.hypot(p.x-pos.x,p.z-pos.z)
    const t=Math.min(1,dt*1.52/Math.max(.001,d))
    pos.x+=(p.x-pos.x)*t;pos.z+=(p.z-pos.z)*t
    if(t===1)path.shift()
    return
   }
   if(phase==='exit'){phase='travel';clock=1.3*hops(room,destination)}
   else{phase='clean';clock=wash}
  }
  if(phase==='travel'&&clock<=0){
   room=destination;destination=null
   pos.copy(point('Door')).setY(0)
   place(pos)
   startJob()
  }
  if(phase==='clean'&&clock<=0){
   onClean(room,target)
   target=goal=null;phase='idle'
   choose()
  }
 }
 function step(dt){
  time+=dt
  advance(dt)
  const aim=path[0]||goal
  if(aim){
   const dx=aim.x-pos.x,dz=aim.z-pos.z
   if(Math.hypot(dx,dz)>.025){
    const angle=Math.atan2(dx,dz)-yaw
    yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-9*dt))
   }
  }
  drawBot(dt)
 }
 function drawBot(dt){
  const cleaning=phase==='clean'
  const label=destination?'Vacuum → '+destination:(cleaning?'Cleaning':phase==='idle'?'Idle':'Tracking')+' · '+room
  if(status.textContent!==label){
   status.textContent=label
   status.dataset.action=destination?'travel':cleaning?'clean':'ready'
  }
  bot.visible=view===room&&phase!=='travel'
  if(!bot.visible)return
  if(cleaning&&target==='Rug')items.Rug.group.userData.flatten?.(1-clock/wash)
  pos.y=life.floorY(pos)
  bot.rotation.y=yaw+(cleaning?.24*Math.sin(time*8):0)
  body.position.y=.016*Math.sin(time*(cleaning?22:3))
  for(const eye of eyes)eye.scale.y=time%3.1<.14?.15:1.45
  for(const [i,b] of brushes.entries())b.rotation.y+=dt*(i?1:-1)*(cleaning?24:6)
  led.color.setHex(destination?0x61ddff:cleaning?0xffcc37:lime)
  ring.visible=!!cleaning
  ring.scale.setScalar(1+.13*Math.sin(time*9))
  dust.forEach((o,i)=>{
   o.visible=!!cleaning
   if(!cleaning)return
   const f=(time*1.7+i*.1)%1,a=i*2.4,r=1.1-.73*f
   o.position.set(r*Math.sin(a),.08+.18*Math.sin(f*Math.PI),r*Math.cos(a))
   o.scale.setScalar(.065*(1-f))
  })
 }
 return {enter,remember,step,position:pos,reset,get intent(){return destination||room},
  // On screen in this room (not passing through the door), and whether it is mid-clean.
  get visible(){return view===room&&phase!=='travel'},get cleaning(){return phase==='clean'},get working(){return ['approach','clean','signal','exit'].includes(phase)}}
}
