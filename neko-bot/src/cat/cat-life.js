// Classic script: shares the room's named items, editor pivots and perch coordinates.
// Half extents are in each item's local X/Z plane. Height is the jump clearance.
const catFixtures={
 Fridge:{tags:[],solid:[.94,1,3.65]},Stove:{tags:[],solid:[1.12,.96,2.3]},Table:{tags:[],solid:[1.57,.86,1.42]},Sofa:{tags:[],solid:[2.16,.96,1.95]},
 'Shoe bench':{tags:[],solid:[1.49,.56,1.1]},Bathtub:{tags:[],solid:[1.7,.84,1.24]},Sink:{tags:[],solid:[1.13,.76,1.6]},Washbasin:{tags:[],solid:[.6,.5,1.6]},'Coat rack':{tags:[],solid:[.6,.6,3.8]},
 Bed:{tags:['soft'],solid:[1.55,3.06,1.08]},Chair:{tags:['seat','soft'],solid:[.99,.91,1.45]},
 Desk:{tags:['high'],solid:[2.202,1.22,1.38]},Stool:{tags:['seat'],solid:[.51,.47,.74]},
 'TV stand':{tags:['media'],solid:[1.48,1.08,1.12]},Cabinet:{tags:['high'],solid:[.55,.61,1.55]},
 Palm:{tags:['leaves'],solid:[.53,.53,2.4]},Box:{tags:['hide'],solid:[.88,.83,.63]},
 Slippers:{tags:['toy'],solid:[.62,.57,.39]},Rug:{tags:['soft']},
 Window:{tags:['view']},Curtains:{tags:['flutter']},Shelf:{tags:['high']},
 Plant:{tags:['leaves']},'Desk plant':{tags:['leaves']},Books:{tags:['pages','loose']},Vase:{tags:['loose','ceramic']},
 Notebook:{tags:['pages']},Lamp:{tags:['heat']},Pendant:{tags:['heat']},Glass:{tags:['heat']},
 Television:{tags:['screen']},Monitor:{tags:['screen']},MacBook:{tags:['screen']},
 Console:{tags:['games']},'Controller 1':{tags:['games']},'Controller 2':{tags:['games']},
 Keyboard:{tags:['keys']},Mouse:{tags:['toy']},'Litter box':{tags:['litter'],solid:[.68,.53,.36]},Quilt:{tags:['bedding']},
 'Left pillow':{tags:['bedding']},'Right pillow':{tags:['bedding']},
 Print:{tags:['watch']},Clock:{tags:['watch']},Door:{tags:['watch']}
}

function createCatLife(){
 const cat=items.Cat,body=cat.group,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
 const mishap=shelfMishap()
 const has=n=>!!items[n]&&inRoom(items[n])&&mishap.name!==n
 const point=(n,x=0,y=0,z=0)=>items[n].group.localToWorld(V(x,y,z))
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
 const turn=a=>Math.atan2(Math.sin(a),Math.cos(a))
 const tagged=tag=>Object.keys(catFixtures).filter(n=>has(n)&&catFixtures[n].tags.includes(tag))
 const random=(a,b)=>a+Math.random()*(b-a)
 const floorY=p=>{
  const rug=items.Rug.group
  if(!has('Rug')||rug.worldToLocal(p.clone()).setY(0).length()>=2.06)return 0
  return .068+(rug.userData.lift?.(p)||0)
 }
 const effects=catEffects(body)
 const rig=catRig(cat,effects)
 const mischief=createMischief({body,has,point,distance,floorY,mishap})
 const litter=createLitter({body,has,point,mischief})
 let guilty=null,requestedTrick=null
 function lookAway(){
  if(guilty)guilty.away=true
 }
 function release(){
  guilty=null
  $('caught').hidden=true
 }
 function catchCat(){
  if(guilty||!auto||jump||!goal||!mischief.tricks.includes(goal.action)||!['WALKING','INTERACTING'].includes(state))return
  guilty={age:0,away:false,yaw,deskView,closeView}
  $('caught').hidden=false
 }
 function clean(reward=true){
  release()
  mischief.tidy(reward)
  if(goal){goal.triggered=true;goal.swatted=true;goal.delivered=true}
 }
 $('tidy').onclick=()=>{clean();render()}
 let state='IDLE',age=0,wait=6,goal=null,route=[],jump=null,focus=null,changed=null
 let called=false,auto=true,elapsed=0,phase=0,previous=[],delay=0
 function enter(next,duration=0){
  if(state==='INTERACTING'&&next!=='INTERACTING'&&goal&&!goal.traveling)mischief.antics.end(goal.action)
  state=next;age=0;wait=duration
  document.body.classList.toggle('swatting',next==='INTERACTING'&&goal?.seat?.name==='Shelf'&&closeView)
 }
 function pose(index){
  if(cat.style===index)return
  cat.style=index
  for(const o of cat.pieces)o.visible=o.userData.pose===index
  $('pose').value=index
 }
 function rest(){mischief.clearFrame();mischief.clearAct();rig.rest();effects.clear()}
 function reset(){
  command=arrival=null
  release();requestedTrick=null
  if(goal)mischief.antics.end(goal.action)
  if(goal?.carrying)mischief.deliver(goal.action)
  mischief.requested=false;rest();route=[];jump=goal=focus=changed=null;delay=0;previous=[]
  setCalling(false);enter('IDLE',6)
 }
 function setCalling(value){
  called=value
 }
 // Flood once from the cat: every candidate can reuse the same shortest-path tree.
 // This same curve is sampled for clearance and played for the jump.
 function arc(a,b,t,out=V()){
  out.copy(a).lerp(b,t*t*(3-2*t))
  out.y=a.y+(b.y-a.y)*t+4*t*(1-t)*(.44+Math.abs(a.y-b.y)*.44)
  return out
 }
 function obstacles(){
  const solids=[]
  for(const [name,f] of Object.entries(catFixtures)){
   if(!has(name)||!f.solid)continue
   const g=items[name].group,[w,d,h]=f.solid
   const c=Math.cos(g.rotation.y),s=Math.sin(g.rotation.y)
   const {x:cx,z:cz}=g.position,halfW=w*g.scale.x,halfD=d*g.scale.z
   solids.push({name,h:h*g.scale.y+g.position.y,inside(p,r){
    const x=p.x-cx,z=p.z-cz
    return Math.abs(c*x-s*z)<halfW+r&&Math.abs(s*x+c*z)<halfD+r
   }})
  }
  const door=items.Fridge.group.userData.openDoor
  if(door&&has('Fridge')){
   door.updateWorldMatrix(true,false)
   const inverse=door.matrixWorld.clone().invert()
   const side=items.Fridge.group.position.x<0?-1:1
   const local=V()
   solids.push({name:'Fridge door',h:2.43,inside(p,r){
    local.copy(p).applyMatrix4(inverse)
    return Math.abs(local.x+.9*side)<.91+r&&Math.abs(local.z)<.12+r
   }})
  }
  return solids
 }
 const floorLayout=()=>({solids:obstacles(),inset})
 function navigation(origin=body.position,layout=null){
  const solids=layout?layout.solids:obstacles()
  const clear=(p,r=.43)=>!solids.some(o=>o.inside(p,r))
  const step=.16,cols=63,rows=46,grid=[],open=[]
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const p=V(-4.8+i*step,0,-3.44+j*step)
   if(Math.abs(p.x-.16)>4.96-(layout?.inset??inset)||!clear(p))continue
   const id=i+j*cols
   grid[id]={id,p,parent:null,seen:false}
   open.push(grid[id])
  }
  function safeJump(a,b,base){
   for(let i=1;i<=15;i++){
    const p=arc(a,b,i/16)
    if(solids.some(o=>o.name!==base&&p.y<o.h-.03&&o.inside(p,.26)))return false
   }
   return true
  }
  function nearest(nodes,at,base,limit=Infinity){
   let best=null,min=limit
   for(const n of nodes){
    const d=distance(n.p,at)
    if(d>=min)continue
    if(base&&!safeJump(n.p,at,base))continue
    best=n;min=d
   }
   return best
  }
  const root=origin===body.position&&perch&&(items[perch.name].parent||perch.name)
  const start=nearest(open,origin,root,root?3.8:Infinity)
  const queue=start?[start]:[]
  if(start)start.seen=true
  for(let i=0;i<queue.length;i++){
   const n=queue[i]
   for(const offset of [-cols,cols,-1,1]){
    const other=grid[n.id+offset]
    if(!other||other.seen||distance(n.p,other.p)>.2)continue
    other.seen=true;other.parent=n;queue.push(other)
   }
  }
  function line(a,b){
   const steps=Math.ceil(distance(a,b)/.072)
   for(let i=1;i<steps;i++)if(!clear(a.clone().lerp(b,i/steps)))return false
   return true
  }
  function path(node){
   const chain=[]
   for(let n=node;n;n=n.parent)chain.push(n.p)
   chain.reverse()
   const result=[]
   if(chain.length&&(root||distance(origin,chain[0])>.12))result.push(chain[0])
   for(let i=0;i<chain.length-1;){
    let k=chain.length-1
    while(k>i+1&&!line(chain[i],chain[k]))k--
    result.push(chain[k]);i=k
   }
   return result.map(p=>p.clone().setY(layout?0:floorY(p)))
  }
  return {queue,nearest,path,clear}
 }

 // Interaction registry: each offer specifies a target, optional local perch, and preference.
 function zones(nav){
  const options=[]
  function offer(action,name,score,at,seat=null,limit=1.25,lookAt=null){
   const base=seat&&(items[seat.name].parent||seat.name)
   const node=nav.nearest(nav.queue,at,base,limit)
   if(!node)return
   const dest=seat?at:node.p
   if(!seat&&['purr','rest'].includes(action)&&!nav.clear(dest,.56))return
   const recent=previous.indexOf(action)
   if(recent>=0)score*=recent===0 ? 0.045:.38
   if(changed&&(name===changed||base===changed||items[name]?.parent===changed))score*=3
   options.push({action,name,seat,at:dest,node,lookAt,score})
  }
  function on(action,name,base,x,z,score,lookAt=null){
   if(!has(base)||!has(name))return
   const surface=supports[base],at=point(base,x,surface.y,z)
   if(base==='Window'&&catFixturesOverlap(at))return
   offer(action,name,score,at,{name:base,x,z},base==='Shelf'?3.68:3.05,lookAt)
  }
  function catFixturesOverlap(at){
   return ['Palm','Chair','Cabinet'].some(n=>has(n)&&distance(point(n),at)<.86&&point(n).y+catFixtures[n].solid[2]>at.y)
  }
  const heat=tagged('heat').filter(n=>n!=='Lamp'||lighting.on&&lighting.level>0&&lighting.mood!==2)
  const warm=p=>heat.some(n=>distance(p,point(n))<2.8)
  for(const n of tagged('hide'))on('box',n,n,0,0,19)
  for(const n of tagged('soft')){
   const cozy=warm(point(n))
   if(n==='Rug'){
    for(const [x,z] of [[0,0],[-.6,-.5],[.52,-.48],[.12,.84]]){
     const p=point(n,x,0,z),hot=warm(p)
     offer(hot?'purr':'rest',n,hot?6:1.1,p,null,.62)
    }
   }else if(n==='Bed'){
    const bedding=tagged('bedding')
    on(cozy?'purr':'sleep',n,n,0,.82,3+bedding.length)
   }else on(cozy?'purr':'sit',n,n,0,.22,cozy?14:5)
  }
  for(const seat of tagged('seat')){
   if(!catFixtures[seat].tags.includes('soft'))on('sit',seat,seat,0,0,3)
  }
  for(const windowName of tagged('view')){
   const clear=!has('Curtains')||items.Curtains.style!==1
   if(clear)on('watch',windowName,windowName,0,.29,8,point(windowName,0,.1,0))
  }
  if(has('Shelf')){
   const props=[...new Set([...tagged('pages'),...tagged('leaves'),...tagged('loose')])].filter(n=>items[n].parent==='Shelf')
   for(const n of props){
    const x=items[n].group.position.x
    const spot=[x+.58,x-.58,x+.46,x-.46].find(v=>Math.abs(v)<1.43&&props.every(other=>n===other||Math.abs(v-items[other].group.position.x)>(other==='Books' ? .52:.403)))
    if(spot===undefined)continue
    const pages=catFixtures[n].tags.includes('pages')
    const reading=pages&&tagged('view').some(w=>distance(point(n),point(w))<3.45)
    const loose=catFixtures[n].tags.includes('loose')
    if(loose&&!mishap.name)on('knock',n,'Shelf',spot,0,pages?2.5:8,point(n))
    if(pages||!loose)on(!pages?'bat':reading?'read':'sniff',n,'Shelf',spot,0,reading?28:7,point(n))
   }
  }
  if(has('Desk')){
   const props=['toy','keys','pages','leaves','screen'].flatMap(tagged).filter(n=>items[n].parent==='Desk')
   for(const target of props){
    if(mischief.dirty.includes('sweep')&&['Mouse','Keyboard','Desk plant','Notebook'].includes(target))continue
    if(catFixtures[target].tags.includes('keys')){
     on('keyboard',target,target,0,0,13)
     continue
    }
    const x=clamp(items[target].group.position.x,-.28,.28)
    const action=catFixtures[target].tags.includes('pages')?'read':'desk'
    on(action,target,'Desk',x,.62,6/props.length,point(target))
   }
  }
  for(const n of [...tagged('toy'),...tagged('leaves'),...tagged('watch'),...tagged('flutter'),...tagged('games')]){
   if(items[n].parent==='Desk'||items[n].parent==='Shelf')continue
   const p=point(n)
   offer(n==='Slippers'?'play':'sniff',n,n==='Slippers'?6:1.45,p,null,1.85,p)
  }
  mischief.offers(nav,offer,on)
  litter.offers(nav,offer,on)
  if(changed&&has(changed)&&changed!=='Cat'){
   const p=point(changed)
   offer('sniff',changed,8,p,null,2.55,p)
  }
  if(called){
   // Prefer a visible patch of floor. The closest cell to the camera may be behind the bed.
   const test=new T.Raycaster(),up=V(0,1,0)
   const choices=nav.queue.filter(n=>nav.clear(n.p,.58)).map(({p})=>{
    const head=p.clone().addScaledVector(up,.44),screen=head.clone().project(camera)
    return {p,head,score:screen.x**2+(screen.y+.36)**2}
   }).sort((a,b)=>a.score-b.score)
   const blockers=objects.filter(o=>visible(o)&&o.userData.item!=='Cat')
   const best=choices.slice(0,200).find(({head})=>{
    const delta=head.clone().sub(camera.position)
    test.set(camera.position,delta.clone().normalize());test.far=delta.length()
    return !test.intersectObjects(blockers,false).length
   })
   offer('greet','Cat',100,best?.p||point('Rug'),null,Infinity,camera.position.clone())
  }
  const mood=mischief.traits()
  for(const o of options)o.score=mischief.weight(o,mood)
  return options
 }
 function choose(){
  const nav=navigation(),options=zones(nav)
  const depart=goal?.action==='ignore'&&!called&&!changed&&!mischief.requested
  let picked=called?options.find(o=>o.action==='greet'):changed==='Box'?options.find(o=>o.action==='box'):null
  if(!picked&&!called&&litter.urgent)picked=litter.pick(options)
  if(depart&&nav.queue.length)picked={action:'wander',node:nav.queue.at(-1),at:nav.queue.at(-1).p}
  if(mischief.requested){
   picked=options.find(o=>o.action===requestedTrick)||mischief.pick(options)
   requestedTrick=null
   mischief.requested=false
  }
  if(!picked&&changed){
   const related=options.filter(o=>o.name===changed||o.seat?.name===changed||items[o.name]?.parent===changed)
   const combo=options.find(o=>o.action==='purr'&&changed===o.name)
    ||options.find(o=>o.action==='read'&&['Books','Window','Shelf'].includes(changed)&&o.name==='Books'
    ||o.action==='purr'&&['Lamp','Pendant','Cabinet'].includes(changed)&&distance(point(changed),o.at)<2.8)
   const response=mischief.antics.takeResponse(changed)
   const tempting=options.find(o=>o.action===response)||related.find(o=>['knock','keyboard'].includes(o.action)&&o.name===changed)
   if(tempting)picked=tempting
   else if(combo)picked=combo
   else if(related.length&&Math.random()<.78)picked=related[0]
  }
  if(!picked){
   let ticket=Math.random()*options.reduce((s,o)=>s+o.score,0)
   picked=options.find(o=>(ticket-=o.score)<=0)
  }
  if(!picked&&nav.queue.length){
   const node=nav.queue[Math.floor(Math.random()*nav.queue.length)]
   picked={action:'wander',node,at:node.p}
  }
  changed=null;focus=null
  if(!picked){setCalling(false);enter('IDLE',5);return}
  goal=picked
  route=nav.path(goal.node)
  if(goal.action==='zoom'&&route.length){
   const lap=route.slice()
   if(!perch)lap.unshift(body.position.clone())
   route.push(...lap.slice(0,-1).reverse(),...lap.slice(1))
  }
  if(perch&&goal.seat?.name===perch.name&&distance(goal.at,body.position)<.45){arrive();return}
  enter('WALKING')
  body.scale.setScalar(.73)
  if(perch||(!nav.clear(body.position)&&route.length)){
   const end=route.shift()
   if(end)hop(end,null)
  }
 }
 function hop(end,seat){
  const start=body.position.clone()
  jump={start,end,seat,t:0,duration:.42+.09*distance(start,end)+Math.abs(start.y-end.y)*.09}
  perch=null
  render()
  body.position.copy(start)
 }
 function arrive(){
  perch=goal.seat||null
  const a=goal.action
  mischief.record(a)
  if(goal.traveling){
   goal.traveling=false;goal.finishedRide=true
   mischief.antics.end(a)
  }
  if(goal.carrying){
   goal.carrying=false;goal.delivered=true
   mischief.deliver(a)
  }
  previous=[a,...previous].slice(0,2)
  pose(a==='sleep'||a==='purr'?2:['box','rest','peek','rugHide','lid'].includes(a)?1:a==='curtain'?4:0)
  body.rotation.y=goal.lookAt?angle(body.position,goal.lookAt):a==='sit'&&perch?items[perch.name].group.rotation.y:random(-.42,.42)
  if(a==='keyboard')land(goal.name)
  if(['block','selfie','meow','visitor','party','spin','wrap','blanket','tangle'].includes(a))body.rotation.y=0
  if(a==='hunt')body.rotation.y=items.Desk.group.rotation.y+1.36
  if(a==='party'||a==='clock')pose(4)
  if(a==='blanket'||a==='avalanche')pose(1)
  if(a==='peek'||a==='shred'||a==='rugHide'||a==='ambush')body.rotation.y=0
  if(a==='lid')body.rotation.y=.5
  if(a==='scratch')body.rotation.y=items.Chair.group.rotation.y+.95
  if(a==='curtain')body.rotation.y=-1.23
  if(a==='type')body.rotation.y=items.Desk.group.rotation.y+items.Keyboard.group.rotation.y+1.14
  if(a==='dig'&&perch?.name==='Shelf')body.rotation.y=clamp(turn(body.rotation.y),-1.13,1.13)
  if(a==='watch')body.rotation.y=-1.36
  if(a==='read'||a==='bat'||a==='knock')body.rotation.y=clamp(turn(body.rotation.y),-1.18,1.18)
  if(a==='greet')body.rotation.y=angle(body.position,camera.position)
  if(a==='greet')setCalling(false)
  enter('INTERACTING',['sleep','purr','box','keyboard'].includes(a)?random(16,28):['read','watch'].includes(a)?random(10,17):random(5,9))
  if(['gravity','blanket','ritual','party'].includes(a))wait=7.7
  if(goal.finishedRide)wait=1
  if(goal.delivered)wait=3.2
  if(a==='sweep')wait=8
  if(a==='rugHide')wait=6.4
  if(a==='litter'||a==='accident')wait=4.4
  render()
 }
 // After picking up a toy, reuse the room navigator for a second trip.
 function carry(){
  const nav=navigation(),bury=goal.action==='bury'
  const target=point('Bed',0,bury?1.05:0,bury?-.86:3.4)
  const node=nav.nearest(nav.queue,target,bury?'Bed':null,bury?3.5:2.5)
  if(!node){mischief.deliver(goal.action);goal.delivered=true;return}
  route=nav.path(node)
  goal.carrying=true;goal.at=target
  goal.seat=bury?{name:'Bed',x:0,z:-.86}:null
  goal.lookAt=point('Bed')
  enter('WALKING');body.scale.setScalar(.73)
 }
 function ride(){
  const nav=navigation()
  const end=nav.queue.slice().reverse().find(node=>nav.clear(node.p,.58))
  route=end?nav.path(end):[]
  goal.traveling=true;goal.seat=null;goal.lookAt=null
  enter('WALKING')
  body.scale.setScalar(.76)
 }
 function walk(dt){
  const p=body.position
  if(jump){
   const j=jump
   j.t=Math.min(1,j.t+dt/j.duration)
   arc(j.start,j.end,j.t,p)
   body.rotation.y+=turn(angle(j.start,j.end)-body.rotation.y)*Math.min(1,dt*9)
   if(j.t===1){
    jump=null
    if(j.seat&&has(j.seat.name))arrive()
    else if(delay>0)enter('IDLE',delay)
   }
   return
  }
  if(!route.length){
   if(goal.seat)hop(goal.at,goal.seat)
   else arrive()
   return
  }
  const next=route[0],d=distance(p,next)
  const diff=turn(angle(p,next)-body.rotation.y)
  body.rotation.y+=diff*Math.min(1,dt*10)
  const step=Math.min(d,dt*(goal.action==='zoom'?4.85:goal.action==='skate'?2.97:goal.action==='boxWalk'?.92:called?2.6:1.54)*(Math.abs(diff)>1.2 ? 0.23:1))
  p.lerp(next,step/Math.max(.0001,d));p.y=floorY(p)
  phase+=step*6.9
  if(d<=step+.001)route.shift()
 }
 function edit(name){
  release()
  if(goal?.traveling)mischief.antics.end(goal.action)
  if(goal?.carrying)mischief.deliver(goal.action)
  if(name)mischief.edited(name)
  if(goal&&name!==null){goal.triggered=true;goal.swatted=true}
  if(mishap.name&&[mishap.name,'Shelf',mishap.support].includes(name))mishap.tidy()
  if(!has('Cat')){clean(false);reset();return}
  if(name==='Cat'){
   reset();enter('IDLE',24);render();return
  }
  if(!auto)return
  if(perch?.name==='Keyboard'&&(name==='Keyboard'||name==='Desk'))return
  if(jump?.seat&&(!has(jump.seat.name)||jump.seat.name===name)){
   jump=null;goal=null;route=[];enter('IDLE',1);render()
  }
  if(name==='Box'&&has('Box'))setCalling(false)
  changed=name
  delay=called ? 0.1:name==='Box' ? 0.25:random(.55,1.05)
 }
 function inspect(){
  if(goal?.traveling)mischief.antics.end(goal.action)
  delay=0
  focus=called?camera.position.clone():changed&&has(changed)?point(changed):null
  if(cat.style===2)pose(1)
  if(!perch)pose(0)
  enter('INSPECTING_CHANGE',called||mischief.requested ? 0.42:changed==='Box' ? 0.48:1.35)
  render()
 }
 function roaming(value){
  auto=value
  $('autoCat').setAttribute('aria-pressed',auto)
  $('autoCat').textContent=auto?'Roaming':'Stay'
  if(!auto){
   if(jump){body.position.copy(jump.end);perch=jump.seat;if(perch?.name==='Keyboard')land('Keyboard')}
   reset();render()
  }else enter('IDLE',1.2)
 }
 $('autoCat').onclick=()=>roaming(!auto)
 const prankNames={scratch:'Scratch chair',rugHide:'Rug hideout',shred:'Shred box',dig:'Dig up soil',curtain:'Pull curtains',type:'Keyboard nonsense',lid:'Close laptop',unplug:'Unplug monitor',channel:'Fish channel',switch:'Flick lamp',steal:'Steal controller',stash:'Steal slipper',bury:'Bury slipper',sweep:'Clear desk',scoot:'Move small item',ambush:'Door ambush',peek:'Box eyes',zoom:'Zoomies',corner:'Stare at corner',tail:'Chase tail',hairball:'Hairball',knock:'Shelf mischief',...mischief.antics.labels}
 const picker=$('trickList')
 for(const [key,label] of Object.entries(prankNames).sort((a,b)=>a[1].localeCompare(b[1])))picker.add(new Option(label,key))
 function refreshTricks(){
  const available=new Set(zones(navigation()).map(o=>o.action))
  for(const option of picker.options)if(option.value)option.disabled=!available.has(option.value)
 }
 picker.onpointerdown=picker.onfocus=refreshTricks
 picker.onchange=()=>{if(picker.value)promptPrank(picker.value);picker.value=''}
 $('prank').onclick=()=>promptPrank(null)
 function promptPrank(id){
  release()
  requestedTrick=id
  if(!auto)roaming(true)
  if(goal?.carrying)mischief.deliver(goal.action)
  setCalling(false);mischief.requested=true;changed=null;delay=.12
 }
 $('autoCat').textContent='Roaming'
 for(const id of ['rotate','style','lightButton','tvButton','mood','brightness','pattern','pose','perch','expression']){
  $(id).addEventListener(['rotate','style','lightButton','tvButton'].includes(id)?'click':'change',()=>edit(selected?.name))
 }
 $('colors').addEventListener('click',()=>edit(selected?.name))
 // A night command uses the same navigation grid and animated rig as roaming.
 let command=null,arrival=null
 function arriveFromRoof(done){
  arrival={time:0,done}
  rest()
  rig.touchdown(0)
  renderer.render(scene,camera)
 }
 function direct(target,strike,done){
  const nav=navigation(),node=nav.nearest(nav.queue,target)
  if(!node)return false
  reset()
  command={target,strike,done}
  if(strike){
   const delta=target.clone().sub(node.p).setY(0)
   const dist=delta.length()
   const reach=Math.min(dist,strike.depth+.08)
   command.reach=clamp(dist-reach-.43,0,1.16)
   command.lift=clamp(strike.height-.48,.1,3.2)
   command.contact=node.p.clone().addScaledVector(delta.normalize(),command.reach+.51)
   command.contact.y=strike.height
  }
  goal={action:'direct',node,at:node.p,lookAt:target}
  route=nav.path(node)
  enter('WALKING')
  return true
 }
 // Night: walk to the litter box, hop in, squat with the tail up, then hop back out.
 // onBusiness fires mid-squat, when the job is done.
 function useLitter(onBusiness,done){
  if(!has('Litter box'))return false
  const nav=navigation(),seat=point('Litter box',0,supports['Litter box'].y,0)
  const node=nav.nearest(nav.queue,seat,'Litter box',3.05)
  if(!node)return false
  reset()
  command={target:seat,done,litter:{stage:'walk',seat,out:node.p.clone(),onBusiness}}
  goal={action:'direct',node,at:node.p,lookAt:seat}
  route=nav.path(node)
  enter('WALKING')
  return true
 }
 function litterStep(dt){
  const L=command.litter,p=body.position
  if(L.stage==='walk'){
   if(route.length){walk(dt*2.55);rig.animate(elapsed,age,phase,true,null,null,0,goal);return}
   L.stage='in';L.hop={start:p.clone(),end:L.seat.clone(),t:0}
  }
  if(L.stage==='in'||L.stage==='out'){
   const h=L.hop
   h.t=Math.min(1,h.t+dt/.42)
   arc(h.start,h.end,h.t,p)
   body.rotation.y+=turn(angle(h.start,h.end)-body.rotation.y)*Math.min(1,dt*9)
   rig.animate(elapsed,age,phase,false,h,null,0,goal)
   if(h.t<1)return
   if(L.stage==='out'){const finish=command.done;command=null;reset();finish();return}
   L.stage='squat'
   goal={action:'litter',name:'Litter box'}
   enter('INTERACTING')
   body.rotation.y=angle(p,camera.position)
  }
  if(L.stage==='squat'){
   rig.animate(elapsed,age,phase,false,null,'litter',0,goal)
   const squat=clamp((age-.3)/.5,0,1)*(1-clamp((age-2.9)/.5,0,1))
   const e=squat*squat*(3-2*squat)
   for(const o of items.Cat.pieces){
    if(!o.visible)continue
    o.position.y-=.07*e
    if(o.userData.tail)o.position.y+=.12*e
   }
   if(!L.paid&&age>=1.7){L.paid=true;L.onBusiness()}
   if(age>=3.5){L.stage='out';L.hop={start:p.clone(),end:L.out.clone(),t:0}}
  }
 }
 // Use the same clearance as the route grid. Resolve each axis separately
 // so a diagonal step can slide along a wall or a piece of furniture.
 const direction=V(),tap=V()
 let running=false
 function steer(x,z,sprint=false){
  running=sprint&&!!(x||z)
  direction.set(x,0,z).normalize()
  if(x||z)tap.copy(direction)
 }
 function stopSteering(){running=false;direction.setScalar(0);tap.setScalar(0)}
 function manualStep(dt){
  const move=direction.lengthSq()?direction:tap
  if(!move.lengthSq())return false
  const p=body.position,from=p.clone(),walls=obstacles()
  const travel=dt*(running?6.5:3.8)
  const steps=Math.ceil(travel/.09)
  for(let i=0;i<steps;i++){
   for(const axis of ['x','z']){
    const last=p[axis]
    p[axis]=clamp(last+move[axis]*travel/steps,axis==='x'?-4.8+inset:-3.44,axis==='x'?5.12-inset:3.76)
    if(walls.some(o=>o.inside(p,.43)))p[axis]=last
   }
  }
  body.rotation.y+=turn(Math.atan2(move.x,move.z)-body.rotation.y)*Math.min(1,dt*17)
  tap.setScalar(0)
  p.y=floorY(p)
  const stride=distance(p,from)
  phase+=stride*(running?5.4:6.9)
  return stride>0
 }
 function puppet(dt){
  rest();elapsed+=dt;age+=dt
  if(arrival){
   arrival.time+=Math.min(dt,.05)
   rig.touchdown(arrival.time)
   if(arrival.time>=.83){
    const done=arrival.done
    arrival=null
    done()
   }
   return
  }
  if(command?.litter)return litterStep(dt)
  if(command&&state==='WALKING'){
   if(route.length)walk(dt*2.55)
   else{
    enter('INTERACTING')
    body.rotation.y=angle(body.position,command.target)
    pose(0)
   }
  }
  const walking=state==='WALKING'||(!command&&manualStep(dt))
  const attack=!walking&&command?.strike
  if(attack&&!command.hit&&age>=.41){
   command.hit=true
   attack.hit(command.contact)
  }
  rig.animate(elapsed,age,phase,walking,null,walking&&running?'run':null,0,goal)
  if(attack)rig.pounce(age,command)
  if(command&&!walking&&age>(attack ? .81 : .09)){
   const finish=command.done;command=null;reset();finish()
  }
 }
 function step(dt){
  if(document.body.dataset.mode==='play')return puppet(dt)
  if(document.body.dataset.mode!=='edit')return
  if(!has('Cat')||drag||carrying)return
  rest()
  elapsed+=dt
  if(guilty){
   const g=guilty
   g.age+=dt
   if(Math.abs(yaw-g.yaw)>12||deskView!==g.deskView||closeView!==g.closeView)g.away=true
   if(g.away&&g.age>2.65)release()
   else{
    rig.animate(elapsed,g.age,0,false,null,'guilty',0,goal)
    mischief.draw(true)
    return
   }
  }
  mischief.advance(dt)
  age+=dt
  if(auto){
   litter.tick(dt)
   // A full bladder cuts naps and idle time short.
   if(litter.urgent&&!jump&&delay<=0){
    if(state==='IDLE'&&age>.8)enter('CHOOSING_SPOT')
    else if(state==='INTERACTING'&&age>2&&['sleep','purr','rest','sit','box','watch','read','sniff','play','wander','desk','bat'].includes(goal?.action)){enter('CHOOSING_SPOT');goal=null}
   }
  }
  if(auto){
   if(delay>0&&!jump){
    delay-=dt
    if(delay<=0)inspect()
   }else if(state==='WALKING')walk(dt)
   else if(state==='CHOOSING_SPOT')choose()
   else if(state==='INTERACTING'&&['skate','boxWalk'].includes(goal.action)&&!goal.finishedRide&&age>1.38)ride()
   else if(state==='INTERACTING'&&age>1.45&&['stash','steal','bury'].includes(goal.action)&&!goal.delivered&&has('Bed'))carry()
   else if(state==='INTERACTING'&&goal.action==='curtain'&&age>1.5&&has('Bed')&&distance(point('Bed',0,1.06,-.89),body.position)<3.15){
    const dest=point('Bed',0,1.06,-.89)
    goal={action:'sleep',name:'Bed',at:dest,seat:{name:'Bed',x:0,z:-.89}}
    enter('WALKING');hop(dest,goal.seat)
   }
   else if(age>=wait){
    if(state==='INTERACTING'&&goal.action==='ignore')enter('CHOOSING_SPOT')
    else if(state==='INTERACTING'){
     if(['party','clock'].includes(goal.action))pose(0)
     enter('IDLE',random(2.5,5));goal=null
    }
    else enter('CHOOSING_SPOT')
   }
  }
  const action=state==='INTERACTING'?goal?.action:null
  if(action==='knock'&&age>3.6)document.body.classList.remove('swatting')
  if(action==='knock'&&age>=2.9&&!goal.swatted){
   goal.swatted=true
   if(!delay&&has(goal.name))mishap.push(goal.name,body.position)
  }
  if(action==='knock'&&goal.swatted&&age>4.35&&cat.style!==2){pose(2);render()}
  mishap.step(dt)
  if(action&&!delay)mischief.trigger(action,age,goal)
  const looking=state==='INSPECTING_CHANGE'?focus:null
  const target=looking?clamp(turn(angle(body.position,looking)-body.rotation.y),-.91,.91):0
  rig.animate(elapsed,age,action==='tail'?age*12:phase,state==='WALKING'||action==='tail',jump,action,target,goal)
  mischief.act(action,age,goal,state==='INSPECTING_CHANGE'&&!!changed&&!called)
  litter.act(action,age,goal)
  mischief.draw()
 }
 let last=0
 function frame(now){
  requestAnimationFrame(frame)
  if(document.body.dataset.mode==='start'||document.querySelector('dialog[open]')||document.hidden||drag||carrying||!has('Cat')){last=now;return}
  if(now-last<(arrival||command?.strike||direction.lengthSq()?15:state==='WALKING'?30:49))return
  const dt=Math.min(.1,(now-last)*.001)
  last=now
  step(dt)
  renderer.render(scene,camera)
 }
 requestAnimationFrame(frame)
 return {useLitter,arriveFromRoof,get arrivalTime(){return arrival?.time},navigation,floorLayout,floorY,steer,stopSteering,direct,litter,catchCat,lookAway,get guilty(){return !!guilty},edit,rest,reset,step,clean,mischief,drawMess:mischief.draw,clearFrame:mischief.clearFrame,get fallen(){return mishap.name},floorScale:()=>state==='WALKING' ? 0.73:.83,
  get deskTarget(){return state==='INTERACTING'&&goal?.action==='desk'?goal.name:null},
  get airborne(){return !!jump},get state(){return state},get activity(){return goal?.action},spots:()=>zones(navigation())}
}

// Reuse the editor's pose meshes. Animation is local to each piece so it cannot
// accumulate in drag deltas, saved positions, furniture rotations or undo states.
function catRig(cat,fx){
 const cigarette=catCigarette(cat)
 const V=(...a)=>new THREE.Vector3(...a)
 const parts=cat.pieces.map(o=>({
  o,d:o.userData,p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone(),
  head:o.userData.head&&V(...o.userData.head),tail:o.userData.tail&&V(...o.userData.tail)
 }))
 // A second joint bends the distal rings of the tube, with the tip following.
 const tails=parts.filter(r=>r.tail&&r.o.geometry.type==='TubeGeometry').map(r=>{
  const a=r.o.geometry.attributes.position
  const tip=parts.find(other=>other!==r&&other.tail&&other.d.pose===r.d.pose)
  return {r,tip,a,base:a.clone(),joint:r.o.geometry.parameters.path.getPointAt(.53)}
 })
 function bendTail(style,t){
  const tail=tails.find(v=>v.r.d.pose===style)
  if(!tail)return
  const {a,base,joint,tip}=tail
  const bend=(style===2 ? 0.085:style===5 ? 0.54:.32)*Math.sin(t*2.74+.6)
  const v=V(),up=V(0,1,0)
  for(let i=Math.floor(a.count/2);i<a.count;i++){
   const f=Math.max(0,i/a.count-.5)*2
   v.fromBufferAttribute(base,i).sub(joint).applyAxisAngle(up,bend*f).add(joint)
   a.setXYZ(i,v.x,v.y,v.z)
  }
  a.needsUpdate=true
  tip.o.position.sub(joint).applyAxisAngle(up,bend).add(joint)
 }
 const pivot=V(),q=new THREE.Quaternion(),axis=V(1,0,0)
 const swing=(o,p,a)=>{o.position.sub(p).applyQuaternion(a).add(p);o.quaternion.premultiply(a)}
 function rest(){
  for(const {o,p,q,s,d} of parts){
   o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s)
   if(d.head&&breed===2){
    o.scale.multiplyScalar(kittenHeadScale)
    o.position.y+=.055
   }
   o.visible=d.pose===cat.style
   if(d.expression)o.geometry=features[expression||d.expression]
  }
  cigarette(cat.style)
 }
 function animate(t,age,phase,walk,jump,action,gaze,goal){
  const style=action==='guilty'?0:walk?5:cat.style,sleep=style===2
  bendTail(style,t)
  const {sin,cos,max}=Math
  const wave=sin(t*2.1),breath=(sleep ? 0.022:.012)*wave
  const bob=walk&&!jump ? 0.036*(1-cos(phase*2)):0
  const investigate=['meow','selfie','gravity','avalanche','hunt','smuggle','remote','reverse','tangle','designer','scratch','shred','dig','type','switch','sweep','scoot','unplug','lid','sniff','bat','desk','play','read','knock'].includes(action)
  const swipe=action==='knock'?(age>3.6?0:max(0,sin(age*2.5))**5):max(0,sin(age*(investigate?5.7:2.5)))**5
  const roll=.024*sin(t*1.61)
  const pitch=investigate ? 0.42+.17*sin(age*3.2):action==='watch'?-.12:0
  const look=action==='guilty'?0:perch?.name==='Keyboard'&&!walk&&!gaze ? -.56+.08*sin(t*1.3):action==='knock'&&age>1.02&&age<2.62?-cat.group.rotation.y*.92:action==='bat'&&age%5>3?-cat.group.rotation.y*.8:gaze+.12*sin(t*1.38)
  const headTurn=new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch+.036*wave+(action==='knock'&&age>3&&age<4.4?.43:0),look,roll,'YXZ'))
  const flick=max(0,sin(t*1.45))**26
  for(const {o,d,head,tail,p} of parts){
   o.visible=d.pose===style
   if(!o.visible)continue
   if(head){
    if(d.ear)o.rotateZ(d.ear*flick*.23)
    swing(o,head,headTurn)
    o.position.y+=breath
    if(d.expression&&!expression){
     const blink=t%4.91<.145
     o.geometry=features[blink?4:action==='greet'?1:d.expression]
    }
   }else if(tail){
    q.setFromAxisAngle(pivot.set(0,1,0),sin(t*(walk?3.5:1.62))*(walk ? 0.46:sleep ? 0.038:.14))
    swing(o,tail,q)
    if(style===0||style===2)swing(o,tail,q.setFromAxisAngle(axis,-(.04+.035*wave)))
   }else if(d.stride){
    const [side,end]=d.stride
    const a=jump?end*.64:sin(phase)*side*end*(action==='run'?.68:.53)
    swing(o,pivot.set(side*.18,.57,end*.385),q.setFromAxisAngle(axis,a))
    o.position.y+=jump ? 0.06:.052*max(0,cos(phase)*side*end)-bob*.8
   }else if(style===0&&(d.arm||d.paw)){
    const side=d.arm||d.paw
    const reach=action==='greet'&&side===1?1.95+.36*sin(age*6):
      (investigate&&side===(action==='knock'&&cat.group.rotation.y>0?-1:1))?swipe*1.24:0
    swing(o,pivot.set(.197*side,.59,.18),q.setFromAxisAngle(axis,-reach))
   }else if(p.y>.2){
    o.scale.y*=1+breath*1.65
    o.position.y+=breath*.55
   }
   o.position.y+=bob
   if(investigate&&o.position.y>.17)o.position.z+=(.042+.061*swipe)*o.position.y
   if(walk)o.position.x+=.03*sin(phase)
  }
  if(action==='guilty'){
   // Turn toward the camera, blink twice, then raise one paw to wash the muzzle.
   const face=cat.group.worldToLocal(camera.position.clone())
   const q=new T.Quaternion().setFromAxisAngle(pivot.set(0,1,0),Math.atan2(face.x,face.z)*Math.min(1,age/.69))
   const wash=clamp((age-1.38)*3,0,1)
   for(const {o,d} of parts){
    if(!o.visible)continue
    if(d.expression)o.geometry=features[(age>.72&&age<.91)||(age>1.1&&age<1.29)?4:3]
    if((d.arm||d.paw)===1)swing(o,pivot.set(.197,.59,.18),new T.Quaternion().setFromAxisAngle(axis,-wash*(1.74+.27*sin(age*10))))
    if(d.head)o.position.y-=wash*(.067+.031*sin(age*10))
    o.position.applyQuaternion(q);o.quaternion.premultiply(q)
   }
  }
  cigarette(style,t)
  fx.show(action,goal,age,swipe,sleep)
 }
 // Gather low, lash one forepaw across the target, then absorb the landing.
 function pounce(t,{reach,lift}){
  const up=V(0,1,0)
  const ease=(a,b)=>T.MathUtils.smoothstep(t,a,b)
  const crouch=ease(0,.15)-ease(.15,.29)
  const launch=ease(.15,.41),recover=ease(.42,.74)
  const extension=launch-recover
  const landing=ease(.64,.72)-ease(.72,.81)
  const air=1-Math.pow(1-clamp((t-.15)/.26,0,1),2)-Math.pow(clamp((t-.41)/.29,0,1),2)
  const twist=ease(.05,.27)-1.7*ease(.27,.44)+.7*ease(.44,.69)
  const side=Math.cos(cat.group.rotation.y)>0?1:-1
  const raise=ease(.07,.27)-ease(.32,.58)
  const swingPower=ease(.28,.41)-ease(.41,.65)
  const stretch=1-.25*crouch+.07*extension-.14*landing
  const scale=cat.group.scale.x
  for(const {o,d} of parts){
   if(!o.visible)continue
   const paw=d.arm||d.paw
   if(paw){
    const angle=paw===side?2.15*raise+.5*swingPower:.95*extension
    swing(o,pivot.set(.197*paw,.59,.18),q.setFromAxisAngle(axis,-angle))
    if(paw===side)swing(o,pivot,q.setFromAxisAngle(up,side*twist*.66))
   }
   if(d.tail)swing(o,pivot.set(...d.tail),q.setFromAxisAngle(up,-side*twist*.85))
   if(d.expression&&t>.36&&t<.53)o.geometry=features[4]
   if(!d.head)o.scale.y*=stretch
   o.position.y*=stretch
   swing(o,pivot.set(0,.32,0),q.setFromAxisAngle(axis,.21*crouch+.24*extension+.12*landing))
   o.position.z+=(reach*extension-.13*crouch)/scale
   o.position.y+=lift*air/scale
  }
 }
 // Keep the navigation point fixed on the floor while the cat drops into frame.
 function touchdown(t){
  const smooth=(a,b)=>T.MathUtils.smoothstep(t,a,b)
  const fall=Math.min(1,t/.49)
  const height=5.7*(1-fall)*(.45+ .55*(1+fall))
  // Reach down through the fall, then fold over planted paws on impact.
  const reach=smooth(.08,.33,t)*(1-smooth(.455,.575,t))
  const bend=smooth(.49,.575,t)-smooth(.575,.75,t)
  const rebound=smooth(.64,.74,t)-smooth(.74,.83,t)
  const compress=1-.26*bend+.045*rebound
  const up=V(0,1,0)
  for(const {o,d,head,tail} of parts){
   if(!o.visible)continue
   const side=d.arm||d.paw
   if(side){
    const shoulder=V(.197*side,.59*compress+.43*reach,.18)
    const paw=V(side*(.159+.083*reach),.1,.363+.14*reach+.14*bend)
    if(d.arm){
     o.position.lerpVectors(shoulder,paw,.5)
     const dir=paw.sub(shoulder)
     o.scale.y*=dir.length()/o.geometry.parameters.height
     o.quaternion.setFromUnitVectors(up,dir.normalize())
    }else o.position.copy(paw)
   }else if(head){
    swing(o,head,q.setFromAxisAngle(axis,.19*reach+.19*bend))
    o.position.y=o.position.y*compress+.52*reach
    if(d.expression)o.geometry=features[t>.46&&t<.64?4:3]
   }else if(tail){
    swing(o,tail,q.setFromAxisAngle(axis,-.78*reach-.18*bend))
    o.position.y+=.32*reach
   }else{
    const haunch=o.position.y<.3
    o.position.y=o.position.y*compress+(haunch?.22:.37)*reach
    o.scale.y*=compress+(haunch?.1:.28)*reach
    o.scale.x*=1-.12*reach
    o.scale.z*=1-.1*reach
   }
   o.position.y+=height/cat.group.scale.y
  }
 }
 return {rest,animate,pounce,touchdown}
}

function catEffects(body){
 const group=new T.Group()
 body.add(group)
 const color=c=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide})
 function block(parent,x,y,z,w,h,d,c){
  const o=new T.Mesh(cube,color(c))
  o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o
 }
 const book=new T.Group(),page=new T.Group()
 group.add(book);book.add(page)
 book.position.set(0,.06,.63)
 block(book,0,0,0,.92,.04,.55,0x924835)
 for(const side of [-1,1]){
  block(book,.216*side,.042,0,.419,.05,.51,0xffe8b9)
  for(let i=0;i<4;i++)block(book,.215*side,.072,-.17+i*.092,.31,.008,.016,0xaa7557)
 }
 block(page,.211,0,0,.42,.012,.5,0xfff5d7)
 page.position.y=.079
 const sparks=[]
 for(let i=0;i<3;i++){
  const mat=color(0xffce79);mat.transparent=true;mat.depthWrite=false
  const star=new T.Mesh(new T.OctahedronGeometry(.05),mat)
  group.add(star);sparks.push(star)
 }
 let nudged=null,original=0
 function clear(){
  group.visible=false
  if(nudged){nudged.rotation.z=original;nudged=null}
 }
 function show(action,goal,age,swipe,sleep){
  group.visible=true
  book.visible=action==='read'
  page.rotation.z=-Math.PI*clamp(((age%2.513)-.32)/.82,0,1)
  if(action==='bat'||action==='desk'&&['Desk plant','Mouse'].includes(goal.name)&&body.position.distanceTo(items[goal.name].group.getWorldPosition(new T.Vector3()))<1.26){
   nudged=items[goal.name].group
   original=nudged.rotation.z
   nudged.rotation.z=swipe*.16
  }
  sparks.forEach((star,i)=>{
   star.visible=sleep||action==='box'
   const f=(age*.33+i/3)%1
   star.position.set(-.62+.14*Math.sin(f*5+i),.78+.89*f,.19)
   star.material.opacity=.81*Math.sin(Math.PI*f)
   star.scale.set(.72,1.7,.72).multiplyScalar(.45+Math.sin(Math.PI*f))
  })
 }
 return {show,clear}
}

// Temporary world-space copies fall independently of the editor's shelf pivot.
// Keeping the original pieces intact preserves custom colors, styles and undo.
function shelfMishap(){
 const V=(...args)=>new T.Vector3(...args)
 const down=V(0,-1,0),probe=new T.Raycaster()
 const debris=new T.Group()
 scene.add(debris)
 let name=null,support=null,age=0,parts=[],surfaces=[]
 const shards=[]
 for(let i=0;i<12;i++){
  const shape=new T.Shape()
  shape.moveTo(-.104,-.063)
  shape.lineTo(.06,-.084)
  shape.lineTo(.074,.026)
  shape.lineTo(-.045,.08+i%3*.027)
  shape.closePath()
  const geo=new T.ExtrudeGeometry(shape,{depth:.024,bevelEnabled:false})
  geo.rotateX(-Math.PI/2);geo.center()
  shards.push(geo)
 }
 function tidy(){
  if(!name)return
  const item=items[name]
  debris.clear()
  item.group.visible=inRoom(item)&&!item.cutaway
  parts=[];surfaces=[];name=support=null

 }

 function push(target,catPosition){
  if(name)return
  const item=items[target],ceramic=catFixtures[target].tags.includes('ceramic')
  name=target;age=0
  globalThis.catRuin?.('knock',[target])
  item.group.updateWorldMatrix(true,true)
  const dir=Math.sign(item.group.getWorldPosition(V()).x-catPosition.x)||1
  surfaces=objects.filter(o=>visible(o)&&!['Cat','Shelf','Books','Vase','Plant','Walls','Window','Curtains','Clock','Print','Door','Pendant'].includes(o.userData.item))
  const batches=ceramic?[item.pieces]:[0,1,2].map(i=>item.pieces.filter(o=>o.userData.book===i))
  batches.forEach((pieces,i)=>{
   const center=new T.Box3()
   for(const o of pieces)center.expandByObject(o)
   const pivot=new T.Group()
   center.getCenter(pivot.position)
   for(const o of pieces){
    const copy=new T.Mesh(o.geometry,o.material)
    o.matrixWorld.decompose(copy.position,copy.quaternion,copy.scale)
    copy.position.sub(pivot.position)
    copy.castShadow=copy.receiveShadow=true
    pivot.add(copy)
   }
   debris.add(pivot)
   const size=center.getSize(V())
   parts.push({pivot,ceramic,half:size.y/2,depth:size.z/2,delay:i*.06,
    velocity:V(dir*(.24+i*.39),.56+i*.47,2.45+i*.64),
    spin:V(ceramic?4.6:3.6+i*2,dir*(i+1)*1.56,dir*(i+1)*.53),bounce:0})
  })
  item.group.visible=false
 }
 function smash(p,ground){
  const origin=p.pivot.position
  debris.remove(p.pivot)
  const pieces=items[name].pieces
  shards.forEach((geometry,i)=>{
   const pivot=new T.Mesh(geometry,pieces[i%4===0?1:0].material)
   const angle=i*2.4,dx=Math.sin(angle),dz=Math.cos(angle)
   pivot.position.set(origin.x+dx*.088,ground+.08,origin.z+dz*.088)
   pivot.scale.setScalar(.56+(i%5)*.16)
   pivot.castShadow=true
   debris.add(pivot)
   parts.push({pivot,half:.016,depth:.08,delay:0,bounce:0,shard:true,
    velocity:V(dx*(.89+i%4*.37),.81+i%5*.42,dz*1.37+.31),
    spin:V(5+dx*8,dz*7,dx*10)})
  })
 }
 function advance(p,dt){
  if(p.done||age<p.delay)return
  const {pivot,velocity:v,spin}=p,pos=pivot.position,r=pivot.rotation
  const oldY=pos.y
  v.y-=13.6*dt
  pos.addScaledVector(v,dt)
  r.x+=spin.x*dt;r.y+=spin.y*dt;r.z+=spin.z*dt
  if(pos.x>5.24-inset||pos.x< -5.12+inset){pos.x=clamp(pos.x,-5.12+inset,5.24-inset);v.x*=-.43}
  if(pos.z< -3.76||pos.z>4.02){pos.z=clamp(pos.z,-3.76,4.02);v.z*=-.43}
  if(v.y>=0)return
  const extent=p.shard?p.half:p.half*Math.abs(Math.cos(r.x))+p.depth*Math.abs(Math.sin(r.x))
  probe.set(V(pos.x,oldY+.1,pos.z),down)
  probe.far=extent+.1+oldY-pos.y+.01
  const hit=probe.intersectObjects(surfaces,false)[0]
  const ground=hit?.point.y??0
  if(pos.y>ground+extent)return
  const landed=items[hit?.object.userData.item]
  if(!support&&landed)support=landed.parent||landed.name

  if(p.ceramic){
   p.done=true;smash(p,ground);return
  }
  pos.y=ground+p.half
  r.x=r.z=0
  if(p.bounce++>=1||Math.abs(v.y)<.65){p.done=true;return}
  v.y*=-.23;v.x*=.5;v.z*=.46
  spin.multiplyScalar(.19)
 }
 function step(dt){
  if(!name)return
  if(age>72&&!globalThis.nightHold||!inRoom(items[name])){tidy();return}
  const steps=Math.ceil(dt*90)
  for(let i=0;i<steps;i++){
   age+=dt/steps
   parts.forEach(p=>advance(p,dt/steps))
  }
 }
 return {step,tidy,push,get name(){return name},get support(){return support}}
}

// Anchor to the animated face, leaving the editor's saved pivot untouched.
function catCigarette(cat){
 const item=items.Cigarette,model=new T.Group()
 item.group.add(model)
 for(const piece of item.pieces)model.add(piece)
 const faces=cat.pieces.filter(o=>o.userData.expression)
 const mouth=new T.Vector3(.044,-.201,.349)
 const direction=new T.Vector3(.83,-.26,.52).normalize()
 const axis=new T.Vector3(1,0,0),tip=new T.Vector3(),up=new T.Vector3()
 const wisps=Array.from({length:10},()=>{
  const mat=new T.SpriteMaterial({map:glow.material.map,color:0xfff5ed,transparent:true,depthWrite:false})
  const sprite=new T.Sprite(mat)
  item.group.add(sprite)
  return sprite
 })
 let time=0
 return (pose,t=time)=>{
  if(!inRoom(item))return
  time=t
  const face=faces.find(o=>o.userData.pose===pose)
  model.position.copy(mouth).applyQuaternion(face.quaternion).add(face.position)
  model.quaternion.setFromUnitVectors(axis,direction).premultiply(face.quaternion)
  model.scale.setScalar([1,.75,1.18][item.style])
  const pulse=Math.pow(Math.max(0,Math.sin(t*1.7)),4)
  ember.color.setRGB(1,.105+.46*pulse,.024)
  model.updateMatrix()
  tip.set(.52,0,0).applyMatrix4(model.matrix)
  up.set(0,1,0).applyQuaternion(cat.group.quaternion.clone().invert())
  wisps.forEach((sprite,i)=>{
   const f=(t*.48+i/wisps.length)%1
   sprite.position.copy(tip).addScaledVector(up,.78*f)
   sprite.position.x+=f*(.14*Math.sin(t*2.1-f*6)+.32)
   sprite.position.z+=.06*f*Math.cos(t-f*4)
   sprite.material.opacity=(.66+.14*pulse)*(1-f)*Math.min(1,f*14)
   sprite.scale.setScalar(.115+.34*f)
  })
 }
}
