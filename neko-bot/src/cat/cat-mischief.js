// Pranks are overlays. Never change the transforms, stored set or lighting in an editor snapshot.
function createMischief({body,has,point,distance,floorY,mishap}){
 const V=(...args)=>new T.Vector3(...args)
 const unit=v=>clamp(v,0,1),ease=v=>{v=unit(v);return v*v*(3-2*v)}
 const mess=new Map(),memory=new Map(),revert=[],recent=[],shelved=new Set()
 const calm=['sleep','purr','rest','sit','box','keyboard','idle']
 const tricks=['scratch','rugHide','shred','dig','curtain','type','lid','unplug','channel','switch','steal','stash','bury','sweep','scoot','ambush','peek','zoom','corner','tail','hairball','knock']
 const swipes=['scratch','shred','dig','type','switch','sweep','scoot','unplug','lid','curtain']
 let clock=0,lastIgnore=-100,requested=false
 const sphere=new T.SphereGeometry(1,9,6),chip=new T.OctahedronGeometry(1)
 const antics=moreAntics({body,has,point,floorY,move,temp,mess,effect,copyProp,display,mesh,sphere,chip,V,ease,unit,remove})
 tricks.push(...antics.actions)
 function mesh(parent,geo,c,x,y,z,w,h,d){
  const o=new T.Mesh(geo,paint(c))
  o.position.set(x,y,z);o.scale.set(w,h,d)
  parent.add(o);return o
 }
 function temp(o,key,value){
  const old=o[key];revert.push(()=>o[key]=old);o[key]=value
 }
 function move(o){
  const p=o.position.clone(),q=o.quaternion.clone(),s=o.scale.clone()
  revert.push(()=>{o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s)})
  return o
 }
 function clearFrame(){while(revert.length)revert.pop()()}
 function updateButton(){$('tidy').hidden=!mess.size&&!mishap.name}
 function interest(name){
  if(name)memory.set(name,Math.min(6,(memory.get(name)||0)+1))
 }
 function returned(name){
  if(shelved.delete(name))interest(name)
 }
 function remove(id,reward=false){
  const r=mess.get(id)
  if(!r)return
  if(reward)interest(r.name)
  r.root.removeFromParent()
  r.dispose?.()
  mess.delete(id)
 }
 function tidy(reward=true){
  clearFrame()
  if(reward&&mishap.name)interest(mishap.name)
  mishap.tidy()
  for(const id of mess.keys())remove(id,reward)
  updateButton()
 }
 function edited(n){
  clearFrame()
  for(const [id,r] of mess)if(!n||r.depends.includes(n))remove(id,true)
  if(mishap.name&&[mishap.name,'Shelf',mishap.support].includes(n))interest(mishap.name)
  updateButton()
 }
 function effect(id,name,dependencies=[],parent=scene){
  const root=new T.Group()
  parent.add(root)
  const depends=[name,...dependencies]
  for(const n of [...depends])if(items[n]?.parent)depends.push(items[n].parent)
  const r={root,name,depends,start:clock}
  mess.set(id,r)
  updateButton()
  return r
 }
 // Local time sets a broad rhythm. Shorter shifts keep even a brief visit varied.
 function traits(){
  const d=new Date(),h=d.getHours()+d.getMinutes()/60
  const peak=(at,width)=>Math.exp(-Math.pow(Math.min(Math.abs(h-at),24-Math.abs(h-at))/width,2))
  return {lazy:.65+1.65*peak(14,4)+.45*Math.cos(clock/72),
   curious:1+.65*peak(8,3)+.38*Math.sin(clock/57),
   chaotic:.78+1.35*peak(0,3)+.75*peak(19,2)+.42*Math.sin(clock/49)}
 }
 function weight(o,mood){
  const mischief=tricks.includes(o.action)
  const desire=memory.get(o.name)||0
  const balance=antics.actions.includes(o.action) ? .83:1
  return balance*o.score*(mischief?mood.chaotic:calm.includes(o.action)?mood.lazy:mood.curious)
    *(mischief?1+desire*desire*.53:1)*(o.action==='zoom'&&new Date().getHours()<3?3:1)
 }
 function offers(nav,offer,on){
  antics.offers(nav,offer,on)
  const add=(a,n,k=4,range=1.9,at=null)=>{
   if(antics.ready(n)&&!mess.has(a))offer(a,n,k,at||point(n),null,range,point(n))
  }
  const sit=(a,n,base,x,z,k=4)=>{
   if(antics.ready(n)&&has(base)&&!mess.has(a))on(a,n,base,x,z,k,point(n))
  }
  sit('scratch','Chair','Chair',0,.18)
  sit('peek','Box','Box',0,0,6)
  sit('shred','Box','Box',0,0)
  if(has('Plant')){
   const x=items.Plant.group.position.x
   const free=[x-.58,x+.58].find(v=>Math.abs(v)<1.4&&['Vase','Books'].every(n=>!has(n)||Math.abs(v-items[n].group.position.x)>.48))
   if(free!==undefined)sit('dig','Plant','Shelf',free,0)
  }
  add('dig','Palm',5,2.35)
  sit('curtain','Curtains','Window',0,.29)
  sit('switch','Lamp','Cabinet',0,.16)
  if(has('Monitor')&&!mess.has('selfie')&&!mess.has('meow')&&!mess.has('unplug')&&!mess.has('sweep'))sit('type','Keyboard','Keyboard',0,0,6)
  if(!mess.has('type')&&!mess.has('meow'))sit('unplug','Monitor','Desk',0,.6)
  if(!mess.has('lid')&&!mess.has('sweep'))sit('lid','MacBook','Desk',0,.6)
  if(!mess.has('gravity')&&!mess.has('smuggle')&&!mess.has('scoot')&&!mess.has('type')&&(has('Mouse')||has('Glass')||has('Notebook')))sit('sweep','Desk','Desk',0,.62,5)
  if(!mess.has('sweep'))for(const small of ['Mouse','Glass','Notebook']){
   if(!has(small))continue
   const view=point(small).project(camera)
   const distracted=Math.abs(view.x)>.8||Math.abs(view.y)>.8||Math.abs(yaw)>40
   sit('scoot',small,'Desk',0,.62,distracted?5:1)
  }
  if(lighting.tv)add('channel','Television',5,2.65)
  if(has('Bed')){
   for(const n of ['Controller 1','Controller 2'])add('steal',n,2.8,2.4)
   if(!mess.has('bury'))add('stash','Slippers',5)
   if(!mess.has('stash')&&(has('Left pillow')||has('Right pillow')))add('bury','Slippers',4)
  }
  if(has('Door'))add('ambush','Door',4,1.45,point('Door',-.35,0,.66))
  if(has('Rug')){
   // Pick a reachable arc instead of assuming a free cardinal edge.
   const patch=nav.queue.map(n=>({p:n.p,d:distance(n.p,point('Rug'))/items.Rug.group.scale.x}))
    .filter(v=>v.d>.86&&v.d<1.82&&nav.clear(v.p,.45)).sort((a,b)=>Math.abs(a.d-1.45)-Math.abs(b.d-1.45))[0]
   if(patch)add('rugHide','Rug',5,.28,patch.p)
  }
  const clear=nav.queue.filter(n=>nav.clear(n.p,.79))
  const at=clear[Math.floor(Math.random()*clear.length)]?.p
  if(at){
   offer('tail','Floor',4,at)
   if(!mess.has('hairball'))offer('hairball','Floor',2,at)
  }
  for(const x of [-4.65,4.65]){
   const corner=V(x,0,-3.54)
   offer('corner','Walls',1.5,corner,null,3,corner)
  }
  if(nav.queue.length>8){
   const far=nav.queue.at(-1)
   offer('zoom','Floor',5,far.p)
  }
 }
 function pick(options){
  const pool=options.filter(o=>tricks.includes(o.action))
  const fresh=pool.filter(o=>!recent.includes(o.action))
  const list=fresh.length?fresh:pool
  let k=Math.random()*list.reduce((s,o)=>s+o.score,0)
  return list.find(o=>(k-=o.score)<=0)
 }
 function ignore(){
  if(clock-lastIgnore<55||Math.random()>.12*traits().chaotic)return false
  lastIgnore=clock
  return true
 }
 function record(a){
  if(tricks.includes(a)){recent.unshift(a);recent.length=Math.min(12,recent.length)}
 }
 // Laptop and television effects use tiny, local canvas textures.
 function display(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
  return {ctx:c.getContext('2d'),material:new T.MeshBasicMaterial({map:tex}),tex}
 }
 const typing=display(512,256),fish=display(320,240),black=new T.MeshBasicMaterial({color:0x14151a})
 function textScreen(t){
  const c=typing.ctx
  c.fillStyle='#183538';c.fillRect(0,0,512,256)
  c.fillStyle='#90cbbb';c.fillRect(0,0,512,28)
  for(let i=0;i<3;i++){c.fillStyle=['#ee997c','#ffe19c','#b0de97'][i];c.beginPath();c.arc(18+18*i,14,5,0,7);c.fill()}
  c.fillStyle='#fff4d9';c.font='bold 29px monospace'
  const lines=['jjjjjjjjjjj  ;;;;', 'mrrrrp?  8888888', '   /\\_/\\', '  ( o.o )', '   > ^ <']
  let left=Math.floor(t*13)
  lines.forEach((line,i)=>{c.fillText(line.slice(0,Math.max(0,left)),25,70+i*40);left-=line.length})
  typing.tex.needsUpdate=true
 }
 function aquarium(t){
  const c=fish.ctx
  c.fillStyle='#125087';c.fillRect(0,0,320,240)
  for(let i=0;i<13;i++){
   c.strokeStyle='#7cdbe7';c.lineWidth=3;c.beginPath();c.arc(20+i*23,245-((t*36+i*133)%260),3+i%7,0,7);c.stroke()
  }
  for(let i=0;i<3;i++){
   c.save();c.translate(((t*55+145*i)%470)-70,55+65*i+11*Math.sin(i+t*3))
   c.fillStyle=['#ff9e42','#ffd165','#fc7684'][i]
   c.beginPath();c.ellipse(0,0,41,22,0,0,7);c.fill()
   c.beginPath();c.moveTo(-29,0);c.lineTo(-61,-19);c.lineTo(-61,19);c.fill()
   c.fillStyle='#142636';c.beginPath();c.arc(22,-4,5,0,7);c.fill();c.restore()
  }
  fish.tex.needsUpdate=true
 }
 function electronics(a,n){
  const r=effect(a,n,a==='type'?['Monitor']:[])
  const monitor=items.Monitor.pieces.find(o=>o.userData.screen)
  if(a==='type')r.draw=t=>{
   if(t<7||!r.typed){textScreen(Math.min(t,7));r.typed=true}
   temp(monitor,'material',typing.material)
   for(const [i,o] of items.Keyboard.pieces.entries())if(t<4&&i%13===Math.floor(t*12)%13)move(o).position.y-=.012
  }
  if(a==='channel')r.draw=t=>{
   if(!lighting.tv)return
   aquarium(t);temp(crtGlass,'material',fish.material)
  }
  if(a==='unplug')r.draw=t=>{
   temp(monitor,'material',black);temp(linkCable,'visible',false)
   const p=point('Desk',-.61,1.43,.23)
   r.root.position.copy(p);r.root.rotation.y=items.Desk.group.rotation.y
   if(!r.root.children.length){
    mesh(r.root,cube,0x27212c,0,0,0,.14,.075,.16)
    mesh(r.root,cube,0xb5b2ac,0,0,.11,.082,.044,.083)
    mesh(r.root,cube,0x27212c,-.18,0,-.12,.38,.032,.042).rotation.y=-.52
   }
  }
  if(a==='switch')r.draw=t=>{
   if(globalThis.lampBlown)return
   if(t>3.3||![0,2,4].includes(Math.floor(t/.53)))return
   const u=lightUniforms
   temp(u.strength,'value',lighting.on?0:1.15)
   temp(glow,'visible',!lighting.on)
   temp(u.roomTint,'value',new T.Color(lighting.on?0x64607e:0xe2bb9b))
  }
  if(a==='lid'){
   const lid=items.MacBook.pieces.slice(-4),hinge=V(0,.10,-.404)
   r.draw=t=>{
    const angle=1.72*ease(t/.95)
    for(const o of lid){
     move(o).position.sub(hinge).applyAxisAngle(V(1,0,0),angle).add(hinge)
     o.rotation.x+=angle
    }
   }
  }
 }
 function litter(a,n,pos){
  const r=effect(a,n)
  r.root.position.copy(pos)
  if(a==='scratch'){
   items.Chair.group.add(r.root);r.root.position.set(0,0,0)
   for(let i=0;i<3;i++){
    const mark=mesh(r.root,cube,0x864b36,.73+.079*i,.96,.773,.023,.38,.013)
    mark.rotation.z=-.24
   }
   return
  }
  if(a==='hairball'){
   for(let i=0;i<17;i++)mesh(r.root,sphere,i%2?0x95786e:0xb69c89,.115*Math.sin(i*2.4),.054,.067*Math.cos(i*2.4),.072,.043,.05)
   return
  }
  const dirt=a==='dig',bits=[]
  // Confetti can land on the neighboring quilt or desk as well as the floor.
  const probe=new T.Raycaster(),down=V(0,-1,0)
  const surfaces=objects.filter(o=>['Floor','Rug','Bed','Quilt','Desk','TV stand','Stool'].includes(o.userData.item)&&visible(o))
  const landOn=(x,z)=>{
   probe.set(V(x,pos.y+.83,z),down)
   return probe.intersectObjects(surfaces,false)[0]?.point.y??0
  }
  for(let i=0;i<32;i++){
   const theta=i*2.4,dist=(dirt ? 0.4:1.06)+Math.random()*(dirt ? 0.98:.72)
   const x=clamp(pos.x+dist*Math.sin(theta),-5.1+inset,5.25-inset),z=clamp(pos.z+dist*Math.cos(theta),-3.78,4.03)
   const o=mesh(r.root,dirt?chip:cube,dirt?(i%2?0x593533:0x8f5841):(i%2?0xffd590:0xb77b51),0,0,0,.04+Math.random()*.1,.024,.068)
   o.rotation.y=theta
   bits.push({o,end:V(x,landOn(x,z)+.027,z).sub(pos)})
  }
  if(dirt)for(let i=0;i<6;i++){
   const x=pos.x*.91**(i+1)+.083*(i%2?1:-1),z=pos.z*.89**(i+1)
   const p=V(x,landOn(x,z)+.013,z).sub(pos)
   mesh(r.root,sphere,0x774937,p.x,p.y,p.z,.075,.008,.055)
   for(let j=-1;j<=1;j++)mesh(r.root,sphere,0x774937,p.x+j*.058,p.y,p.z-.075+.02*Math.abs(j),.024,.009,.032)
  }
  r.draw=t=>{
   bits.forEach(({o,end},i)=>{
    const f=unit((t-i*.042)/.85)
    o.visible=f>0;o.position.copy(end).multiplyScalar(f);o.position.y+=1.64*f*(1-f);o.rotation.z=(1-f)*7
   })
   if(!dirt)for(const i of [3,4,7,8]){const o=move(items.Box.pieces[i]);o.rotation.z+=Math.sign(o.position.x)*.32;o.rotation.x+=Math.sign(o.position.z)*.35}
  }
 }
 // Ghost copies carry an item away without changing its parent or origin.
 function copyProp(r,n,one=false,includeChildren=false){
  const pieces=items[n].pieces.filter(o=>!one||o.position.x>0)
  if(includeChildren){
   for(const child of all)if(child.parent===n&&has(child.name)){
    pieces.push(...child.pieces)
    r.depends.push(child.name)
    r.taken.push(child.name)
   }
  }
  const copy=new T.Group(),bounds=new T.Box3()
  items[n].group.updateWorldMatrix(true,true)
  for(const o of pieces)bounds.expandByObject(o)
  const center=bounds.getCenter(V())
  for(const o of pieces){
   const m=new T.Mesh(o.geometry,o.material)
   o.matrixWorld.decompose(m.position,m.quaternion,m.scale)
   m.position.sub(center);m.castShadow=true;copy.add(m)
  }
  r.root.add(copy)
  return {copy,center,hide(){for(const o of pieces)temp(o,'visible',false)}}
 }
 function sweep(a,n){
  const names=(a==='scoot'?[n]:['Glass','Notebook','Mouse','Desk plant','Keyboard']).filter(has)
  const r=effect(a,n,['Desk',...names])
  r.taken=names
  const props=names.map(key=>{
   const prop=copyProp(r,key)
   const height=new T.Box3().setFromObject(prop.copy).getSize(V()).y/2
   const local=items.Desk.group.worldToLocal(prop.center.clone())
   const edge=point('Desk',local.x,local.y,1.42)
   const end=point('Desk',local.x,0,1.86)
   end.x=clamp(end.x,-5,5);end.z=clamp(end.z,-3.6,4)
   end.y=floorY(end)+height
   if(has('TV stand')){
    const local=items['TV stand'].group.worldToLocal(end.clone())
    if(Math.abs(local.x)<1.48&&Math.abs(local.z)<1.08)end.y=point('TV stand',0,.925,0).y+height
   }
   if(a==='scoot'){
    const direction=local.x>0?-1:1
    end.copy(point('Desk',local.x+.52*direction,local.y,clamp(local.z+.27,-.7,.82)))
   }
   return {...prop,height,edge,end}
  })
  r.draw=t=>{
   props.forEach(({copy,hide,edge,center,end},i)=>{
    const u=t-i*.96
    copy.visible=u>=0
    if(u<0)return
    hide()
    if(a==='scoot'){
     copy.position.copy(center).lerp(end,ease(u/2));copy.rotation.y=ease(u/2)*1.3
     return
    }
    const f=unit((u-.57)/.58)
    copy.position.copy(center).lerp(edge,ease(u/.57)).lerp(end,f)
    copy.position.y+=f*(1-f)*(edge.y-end.y+.34)
    copy.rotation.set(f*2*Math.PI,f*2.8,0)
   })
  }
 }
 function steal(a,n){
  const pillow=has('Left pillow')?'Left pillow':'Right pillow'
  const r=effect(a,n,['Bed',...(a==='bury'?[pillow]:[])])
  r.taken=[n]
  const {copy,center,hide}=copyProp(r,n,n==='Slippers')
  const end=a==='bury'?point(pillow,0,-.16,.26):point('Bed',a==='stash' ? 0.75:-.75,.14,2.51)
  const entry=a==='bury'?end.clone().add(V(.58,.34,0)):point('Bed',a==='stash' ? 0.75:-.75,.17,3.3)
  r.draw=t=>{
   hide()
   const mouth=body.localToWorld(V(0,.61,.87))
   const f=r.delivered===undefined?0:ease((clock-r.delivered)/1.1)
   copy.position.copy(center).lerp(mouth,ease(t/.36)).lerp(entry,unit(f*2)).lerp(end,unit(f*2-1))
   copy.rotation.z=(1-f)*Math.sin(t*6)*.24
   copy.scale.setScalar(1-.38*Math.sin(ease(t/.35)*Math.PI/2)*(1-f))
   if(a==='bury')for(const o of items[pillow].pieces)move(o).position.y+=.15*f+.36*Math.sin(f*Math.PI)
  }
 }
 function rugHide(n){
  const r=effect('rugHide',n)
  r.root.position.set(body.position.x,.076,body.position.z)
  r.root.rotation.y=body.rotation.y
  // Bent fabric and narrow woven bands, open at the front so the nose peeks out.
  const panels=[]
  for(const [back,front,index] of [[-.96,.015,4],[.015,.068,1],[.068,.15,2],[.15,.192,1]]){
   const geo=new T.PlaneGeometry(1.42,1,20,10)
   const pos=geo.attributes.position
   for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=back+(front-back)*(.5-pos.getY(i))
    const arch=Math.sqrt(Math.max(0,1-(x/.71)**2))
    pos.setXYZ(i,x,1.07*arch*ease((z+.96)/.68),z-.15*x*x)
   }
   geo.computeVertexNormals()
   const o=new T.Mesh(geo,items.Rug.pieces[index].material)
   o.castShadow=true;r.root.add(o);panels.push(geo)
  }
  r.draw=t=>{r.root.scale.y=.04+.96*ease(t/.62)*(1-.82*ease((t-5)/.9))}
  r.dispose=()=>panels.forEach(g=>g.dispose())
 }
 function pullCurtains(){
  const r=effect('curtain','Curtains',['Bed'])
  const anchor=point('Window',0,-1,.75)
  const local=items.Bed.group.worldToLocal(anchor.clone())
  const overBed=has('Bed')&&Math.abs(local.x)<1.7&&Math.abs(local.z)<3.4
  const bottom=overBed?point('Bed',0,1.12,0).y:0
  r.draw=t=>{
   const f=ease((t-.62)/.85)
   for(const o of items.Curtains.pieces.slice(0,6)){
    move(o)
    const world=o.getWorldPosition(V())
    o.position.y-=f*(world.y-bottom-.18)
    o.position.z+=f*.69
    o.rotation.x+=f*1.54;o.rotation.z+=.12*Math.sin(t*11)*(1-f)
   }
  }
 }
 function start(a,n){
  if(mess.has(a))return
  if(antics.actions.includes(a))antics.start(a,n)
  if(['lid','channel','type','unplug','switch'].includes(a))electronics(a,n)
  if(a==='scoot'||a==='sweep')sweep(a,n)
  if(['bury','steal','stash'].includes(a))steal(a,n)
  if(a==='curtain')pullCurtains()
  if(a==='rugHide')rugHide(n)
  if(a==='scratch')litter(a,n,point(n))
  if(a==='shred')litter(a,n,point(n,0,.56,0))
  if(a==='dig')litter(a,n,point(n,0,n==='Palm' ? 0.87:.25,0))
  if(a==='hairball'){
   const p=body.localToWorld(V(.2,0,.61));p.y=floorY(p)
   litter(a,n,p)
  }
  const r=mess.get(a)
  if(r)globalThis.catRuin?.(a,r.taken?.length?r.taken:[r.name])
 }
 function draw(caught=false){
  for(const [id,r] of mess){
   if(caught&&['wrap','blanket','boxWalk','rugHide'].includes(id))temp(r.root,'visible',false)
   else r.draw?.(clock-r.start)
  }
  updateButton()
 }
 function advance(dt){
  clock+=dt
  for(const [id,r] of mess)if(!r.keep&&!globalThis.nightHold&&clock-r.start>(r.life??(id==='switch'?3.4:72))||!has(r.name))remove(id)
 }
 function deliver(a){
  const r=mess.get(a)
  if(r&&r.delivered===undefined)r.delivered=clock
 }
 function trigger(a,age,goal){
  if(!goal||goal.triggered||!tricks.includes(a)||age<.68)return
  goal.triggered=true
  if(has(goal.name))start(a,goal.name)
 }
 // Character-only acting uses piece transforms that catRig.rest restores.
 const hood=new T.Group()
 body.add(hood)
 mesh(hood,sphere,0x211a2b,0,.63,.09,.49,.28,.38)
 const eyes=[]
 for(const side of [-1,1]){
  eyes.push(mesh(hood,sphere,0xffe599,side*.19,.71,.423,.081,.098,.044))
  mesh(hood,sphere,0x221b33,side*.19,.711,.464,.022,.07,.014)
 }
 hood.visible=false
 function act(a,t,goal,judge){
  const pieces=items.Cat.pieces.filter(o=>o.visible)
  antics.act(a,t,goal,pieces)
  const peek=a==='peek'&&t<4.8
  hood.visible=peek
  if(peek){
   hood.position.y=-.044+.06*Math.sin(t*2.7)
   for(const o of pieces)o.visible=false
   temp(items.Cigarette.group,'visible',false)
  }
  if(a==='ambush'){
   const hinge=V(1.02,0,0),turn=.73*ease(t/.5)*(1-ease((t-2.2)/.54))
   for(const o of items.Door.pieces.slice(1)){
    move(o).position.sub(hinge).applyAxisAngle(V(0,1,0),turn).add(hinge)
    o.rotation.y+=turn
   }
  }
  if(a==='knock'&&!goal.swatted&&has(goal.name)){
   for(const o of items[goal.name].pieces)move(o).position.z+=ease(t/.8)*.17
  }
  const rotation=a==='tail'?t*4.1:a==='ignore'?Math.PI*ease((t-.36)/.65):0
  const q=new T.Quaternion().setFromAxisAngle(V(0,1,0),rotation)
  const leap=a==='ambush'?Math.max(0,Math.sin(clamp((t-1.85)*4,0,Math.PI))):0
  for(const o of pieces){
   if(rotation){o.position.applyQuaternion(q);o.quaternion.premultiply(q)}
   if(judge&&o.userData.expression&&!expression)o.geometry=features[4]
   if(a==='tail'){o.position.x+=.14*Math.cos(rotation);o.position.z-=.14*Math.sin(rotation)}
   if(a==='ambush'){o.position.y+=leap*.74;o.position.z+=ease((t-1.9)/.5)*.48}
   if(a==='curtain'){
    o.position.y+=Math.min(1,t*2)*.31-.3*ease((t-1.03)/.66)
    o.position.x-=.38*ease(t/.72)
   }
   if(a==='hairball'&&t<1.4)o.position.z+=Math.sin(t*17)*.077
   if(a==='rugHide')o.position.z+=.36*ease((t-4.4)/.64)
   if(a==='lid'&&mess.has('lid')&&t>1.52){
    const g=items.MacBook.group
    const p=body.worldToLocal(g.localToWorld(V(0,.166,0)))
    o.position.addScaledVector(p,ease((t-1.52)/.72))
   }
   if(swipes.includes(a)&&o.userData.paw)o.position.y+=Math.max(0,Math.sin(t*11+o.userData.paw))*.08
  }
 }
 return {effect,mesh,remove,cover:id=>mess.get(id)?.root,antics,tricks,shelved,returned,offers,weight,pick,traits,ignore,record,advance,draw,clearFrame,tidy,edited,trigger,deliver,act,
  get requested(){return requested},set requested(value){requested=value},
  get dirty(){return [...mess.keys()]},get memory(){return Object.fromEntries(memory)},
  forget(){antics.forget();shelved.clear();memory.clear();recent.length=0;lastIgnore=-100;requested=false},
  clearAct(){hood.visible=false}}
}
