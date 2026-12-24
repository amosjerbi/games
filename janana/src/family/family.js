// Dad, Girl and Kid live in the apartment. They roam, react to the cat, and perform any of
// their moves from the Family panel. family-kit.js brings their models, rig and motion data.
const family=(()=>{
 const {unpack,emptyPose,sample,loading}=FamilyKit
 // Everyone has two bodies with the same bones: low-poly for the pixel look, smooth without it.
 const kits={blocky:FamilyKit,smooth:FamilyKitSmooth},bodyNow=()=>pixelated?'blocky':'smooth'
 // World size of one model unit. Dad comes up to about two thirds of the door.
 const size=.57,sizes={dad:1,girl:.82,kid:.74},labels={dad:'Dad',girl:'Girl',kid:'Kid'}
 const random=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)]
 const turn=a=>Math.atan2(Math.sin(a),Math.cos(a)),flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 const once=clip=>({clip}),hold=(clip,a,b)=>({clip,time:random(a,b)})
 // Things they do on their own. Moves in `open` need clear floor around them.
 const habits={
  dad:{near:[()=>[once('Waving')],()=>[hold('Interact',2.6,3.9)],()=>[hold('Skeletons_Idle',4,8)],()=>[once('Work_A')],()=>[once('Use_Item')]],
   open:[()=>[hold('Push_Ups',4,7)],()=>[hold('Sit_Ups',5,8)],()=>sit(),()=>lie()],gaits:['Walking_A','Walking_A','Walking_C']},
  girl:{near:[()=>[once('Waving')],()=>[once('Cheering')],()=>[once('Ranged_Magic_Spellcasting_Long')],()=>[once('PickUp')],()=>[once('Ranged_Magic_Raise')]],
   open:[()=>sit(),()=>sit(),()=>lie(),()=>[once('Jump_Full_Short')]],gaits:['Walking_A','Walking_B','Running_A']},
  kid:{near:[()=>[hold('Cheering',1.7,3.4)],()=>[hold('Jump_Full_Short',2.3,3.5)],()=>[once('Skeletons_Taunt')],()=>[once('Waving')],()=>[once('Throw')]],
   open:[()=>[once('Melee_2H_Attack_Spin')],()=>sit(),()=>[once('Melee_Unarmed_Attack_Kick')],()=>[once('Jump_Full_Long')]],gaits:['Running_A','Running_B','Walking_A','Sneaking','Crawling']}
 }
 const shocks={dad:['Skeletons_Taunt_Longer','Hit_B','Throw'],girl:['Hit_A','Hit_B','Cheering'],kid:['Cheering','Jump_Full_Short','Hit_A']}
 function sit(){return [once('Sit_Floor_Down'),hold('Sit_Floor_Idle',5,12),once('Sit_Floor_StandUp')]}
 function lie(){return [once('Lie_Down'),hold('Lie_Idle',5,9),once('Lie_StandUp')]}
 // How each of them breaks things. High targets get something thrown at them.
 const mode=()=>document.body.dataset.mode,asleep=()=>document.body.classList.contains('night')

 const people=[],clips=new Map(),strides={}
 let ready=false,shown=true,place='',lastMode='',wasAsleep=false

 // ---- Look: the room's own paint, so lamps, night vision and shadows treat them like furniture. ----
 function dress(actor,flat){
  const swaps=new Map()
  actor.root.traverse(o=>{
   if(!o.isMesh)return
   const old=o.material
   if(!swaps.has(old)){
    const m=paint(0xffffff).clone()
    m.onBeforeCompile=paint(0xffffff).onBeforeCompile
    m.flatShading=flat
    m.color.copy(old.color)
    for(const key of ['map','transparent','opacity','alphaTest','side','depthWrite','vertexColors','polygonOffset','polygonOffsetFactor','polygonOffsetUnits'])m[key]=old[key]
    swaps.set(old,m)
   }
   o.material=swaps.get(old)
   // Big heads would leave the bodies in the dark, so they only cast shadows.
   o.castShadow=!o.material.transparent;o.receiveShadow=false
  })
  // Faces are small on screen here: smaller pictures with mipmaps keep them from sparkling.
  const face=swaps.get(actor.eyes.face)
  const frames=actor.eyes.frames.map(map=>{
   const c=document.createElement('canvas')
   c.width=map.image.width/2;c.height=map.image.height/2
   c.getContext('2d').drawImage(map.image,0,0,c.width,c.height)
   const copy=new T.CanvasTexture(c)
   copy.flipY=map.flipY;copy.colorSpace=map.colorSpace;copy.anisotropy=4
   return copy
  })
  face.map=frames[0]
  actor.eyes={face,frames}
 }
 // Make a body the first time it is needed, and show the one for the current look.
 function body(p){
  const kind=bodyNow(),old=p.actor
  if(!p.bodies[kind]){
   const actor=kits[kind].rig(p.name)
   dress(actor,kind==='blocky')
   actor.blink=-1-Math.random()*2
   p.bodies[kind]=actor;p.group.add(actor.root)
  }
  p.actor=p.bodies[kind];p.kit=kits[kind]
  for(const [k,actor] of Object.entries(p.bodies))actor.root.visible=k===kind
  if(old&&old!==p.actor){
   const bare=p.chore?.on&&p.chore.def.bare
   chores.relax(old)
   if(bare){chores.undress(old,false);chores.undress(p.actor,true)}
  }
 }
 function dressUp(){
  for(const p of people){
   body(p);show(p)
   if(p.chore?.on)work(p,0)
  }
 }
 // Match walking speed to the feet: a planted foot travels back as far as the body moves on.
 function measure(name,actor){
  const clip=clips.get(name),now=emptyPose(),foot=new T.Vector3()
  let low=Infinity,high=-Infinity
  for(let i=0;i<24;i++){
   kits[bodyNow()].pose(actor,sample(clip,clip.duration*i/24,now),false)
   actor.root.updateMatrixWorld(true)
   actor.root.worldToLocal(actor.bones['foot.l'].getWorldPosition(foot))
   low=Math.min(low,foot.z);high=Math.max(high,foot.z)
  }
  return clamp(2*(high-low)/clip.duration,.8,7)
 }

 // ---- Floor: the cat's own route finder, with more elbow room. ----
 const wide=(more=.24)=>{
  const {solids,inset}=life.floorLayout()
  return {inset,solids:solids.map(o=>({name:o.name,h:o.h,inside:(p,r)=>o.inside(p,r+more)}))}
 }
 function room(p,solids,limit=1.5){
  let r=Math.min(limit,p.x+5.1-inset,5.4-inset-p.x,p.z+3.9,4.1-p.z)
  while(r>.1&&solids.some(o=>o.inside(p,r)))r-=.15
  return r
 }
 const bot=()=>{const o=scene.getObjectByName('Vacuum');return o?.visible?o.position:null}
 // Free spots away from each other, the cat and its place in the picture.
 function spot(p,nodes,{open=false,from=null}={}){
  const cat=inRoom(items.Cat)?items.Cat.group.position:null,vacuum=bot(),{solids}=wide(0)
  let best=null,top=-Infinity
  for(let i=0;i<36;i++){
   const at=pick(nodes)?.p
   if(!at)return null
   let score=Math.random()*1.5
   if(open)score+=3*room(at,solids)
   for(const o of people)if(o!==p&&o.group.visible){
    const other=o.goal||o.group.position,side=Math.abs(other.x-at.x)
    score-=4*Math.max(0,1.9-flat(other,at))
    // Side by side in the picture, not one behind another.
    if(Math.abs(other.z-at.z)<3.2)score-=2.2*Math.max(0,1.35-side)
   }
   if(cat){score-=3*Math.max(0,1.7-flat(cat,at));if(hides(at,cat))score-=2.5}
   if(vacuum)score-=2*Math.max(0,1.5-flat(vacuum,at))
   if(from)score-=Math.max(0,1.3-flat(from,at))
   // Stay clear of the doorway and toward the back, where they cover less of the room.
   if(at.z<-1.6&&Math.abs(at.x-items.Door.group.position.x)<1.3)score-=2
   score-=.3*Math.max(0,at.z-1)
   // At night the middle belongs to the cat.
   if(mode()==='play')score-=.8*Math.max(0,2.4-Math.hypot(at.x,at.z-.6))
   if(score>top){top=score;best=at}
  }
  return best
 }
 const hides=(p,cat)=>p.z>cat.z&&p.z-cat.z<2.6&&Math.abs(p.x-cat.x)<.85

 // ---- Acting ----
 function play(p,name,rate=1){
  const clip=clips.get(name)
  if(p.clip===clip&&clip.loop){p.rate=rate;return}
  p.from.hips.copy(p.shown.hips);p.from.q.forEach((q,i)=>q.copy(p.shown.q[i]))
  Object.assign(p,{clip,rate,time:0,fade:p.clip?0:1,still:0})
 }
 function perform(p,steps){
  p.path=[];p.goal=null;p.steps=steps;next(p)
 }
 function next(p){
  const step=p.steps[0]
  if(!step){rest(p);return}
  play(p,step.clip);p.left=step.time??clips.get(step.clip).duration
 }
 function rest(p,time=random(1.2,4)){
  p.steps=[];p.wait=time;play(p,pick(['Idle_A','Idle_B']))
 }
 function walk(p,at,gait,then){
  const layout=wide(),nav=life.navigation(p.group.position,layout),node=at&&nav.nearest(nav.queue,at)
  if(!node)return false
  p.path=nav.path(node)
  // Already there: a last step on the spot still finishes the walk.
  if(!p.path.length)p.path=[node.p.clone()]
  p.goal=node.p.clone();p.then=then
  p.steps=[];p.gait=gait;play(p,gait);return true
 }
 function stroll(p,options={}){
  const layout=wide(),nav=life.navigation(p.group.position,layout)
  const at=spot(p,nav.queue,{from:p.group.position,...options})
  return !!at&&walk(p,at,options.gait||pick(habits[p.name].gaits),options.then)
 }
 const facing=p=>Math.atan2(camera.position.x-p.group.position.x,camera.position.z-p.group.position.z)
 function think(p){
  if(Math.random()<.75&&game(p))return
  const roll=Math.random()
  if(roll<.5)return stroll(p)||rest(p)
  p.aim=facing(p)+random(-.7,.7)
  if(roll<.78)return perform(p,pick(habits[p.name].near)())
  const act=()=>perform(p,pick(habits[p.name].open)())
  if(room(p.group.position,wide(0).solids)>1.3)act()
  else if(!stroll(p,{open:true,then:()=>room(p.group.position,wide(0).solids)>1.1?act():rest(p)}))rest(p)
 }
 // Chosen in the panel: find clear floor if this spot is tight, then repeat the move.
 function command(p,name){
  p.order=name
  const go=()=>{p.aim=facing(p);p.steps=[];play(p,name)}
  if(room(p.group.position,wide(0).solids)>.95||!stroll(p,{open:true,gait:'Running_A',then:go})){p.path=[];p.goal=null;p.then=null;go()}
 }
 function release(p){p.order=null;p.then=null;p.path=[];p.goal=null;rest(p,random(.2,1.5))}

 // ---- Tasks: Dad keeps doing one until he is stopped, even while you play as someone else. ----
 const chores=createChores()
 // Tasks belong to one room. He stays there when the view moves on.
 function assign(p,key,roomName){
  quit(p)
  p.order=null;p.steps=[]
  p.glance=null;p.look=0
  p.chore={def:chores.find(key),room:roomName,on:false}
  if(roomName===$('spaces').value)approach(p)
 }
 // Dinner: everyone leaves what they are doing and comes to the table for a while.
 let supper=0
 function dinner(seconds=28){
  const room='Kitchen & living'
  for(const p of people){enter(p,room);p.order=null;assign(p,'eat-'+p.name,room)}
  supper=seconds
 }
 function clearTable(){supper=0;for(const p of people)if(p.chore?.def.key.startsWith('eat-'))quit(p)}
 // In the kids room Girl and Kid pick a free game for a while.
 function game(p,here=false){
  if(p.name==='dad'||mode()!=='play'||$('spaces').value!=='Kids room')return false
  const taken=new Set(people.map(o=>o.chore?.def.item))
  const free=chores.games.filter(g=>(!g.who||g.who===p.name)&&!taken.has(g.item)&&inRoom(items[g.item])&&!damaged(g.item)&&g.key!==p.lastGame)
  // Sleeping is for now and then.
  const choice=pick(free.filter(g=>!g.asleep||Math.random()<.3))
  if(!choice)return false
  p.lastGame=choice.key
  p.order=null;p.steps=[]
  p.chore={def:choice,room:'Kids room',on:false,auto:random(11,20)}
  if(!here)approach(p)
  return true
 }
 let damaged=()=>false,say=()=>{}
 function approach(p,here=false){
  const {def}=p.chore,place=chores.place(def)
  p.path=[];p.then=null;sprint=false
  if(here||!place||!walk(p,place.at,'Walking_A',()=>begin(p)))begin(p)
 }
 function begin(p){
  const c=p.chore,k=chores.kit(),place=chores.place(c.def),{act,end,hat}=c.def.build(k,place?.near)
  // Back in the room, he is still asleep where we left him.
  Object.assign(c,{on:true,t:c.slept?9:0,kit:k,act,end,hat,place,exit:p.group.position.clone()})
  if(c.def.bare)chores.undress(p.actor,true)
  p.path=[];p.goal=null;p.steps=[];play(p,c.def.clip)
  // Mopping starts in the open, not where he happens to stand.
  c.patch=0
  k.group.visible=false;scene.add(k.group,k.fixed)
  if(place?.base){k.fixed.position.copy(place.base);k.fixed.rotation.y=place.yaw}
 }
 // Put the props away. `back` returns him to the floor where he stepped up.
 function pause(p,back=true){
  const c=p.chore
  if(!c?.on)return
  c.on=false;c.end?.();p.group.rotation.x=0;c.kit.group.removeFromParent();c.kit.fixed.removeFromParent();chores.relax(p.actor)
  if(c.def.bare)chores.undress(p.actor,false)
  if(c.stool){items.Stool.group.visible=inRoom(items.Stool);c.stool=false}
  if(back&&c.place)p.group.position.copy(c.exit)
 }
 function quit(p){
  if(!p?.chore)return
  pause(p);p.chore=null;p.path=[];p.goal=p.then=null;rest(p)
 }
 const smooth=T.MathUtils.smoothstep
 function work(p,dt){
  const c=p.chore,{def,place}=c,g=p.group
  c.t+=dt
  if(c.auto&&c.t>c.auto){quit(p);return}
  if(def.key==='nap'&&c.t>3)c.slept=true
  // Dinner he was asked to cook is served once it is done.
  if(c.serve&&c.t>10&&inRoom(items.Table)&&!damaged('Table')){say('Dinner time!');dinner();return}
  const u=smooth(c.t,0,.5)
  if(place){
   g.position.lerpVectors(c.exit,place.at,u);g.position.y+=.35*Math.sin(Math.PI*u);p.aim=place.aim
   const {Stool}=items
   if(def.item!=='Stool'&&inRoom(Stool)&&flat(Stool.group.position,place.at)<1.25){c.stool=true;Stool.group.visible=false}
  }else{
   // Mopping: a few strokes here, then on to another patch.
   if(!p.path.length&&(c.patch-=dt)<0){c.patch=random(4,6);stroll(p,{open:true,gait:'Walking_A',then:()=>{p.aim=facing(p)+random(-1,1);play(p,def.clip)}})}
   if(p.path.length)stride(p,dt)
   g.position.y=life.floorY(g.position)
  }
  g.rotation.y+=turn(p.aim-g.rotation.y)*(1-Math.exp(-dt*9))
  animate(p,dt)
  const k=c.kit.group
  k.visible=shown
  k.position.set(g.position.x,0,g.position.z);k.rotation.y=g.rotation.y
  if(place){k.position.set(place.at.x,0,place.at.z);k.rotation.y=place.aim}
  k.updateMatrixWorld(true)
  for(const move of c.kit.movers)move(c.t)
  const now=c.act(c.t)
  g.rotation.x=(now?.tilt||0)*u
  const look=p.glance?clamp(turn(Math.atan2(p.glance.x-g.position.x,p.glance.z-g.position.z)-g.rotation.y),-1.1,1.1)+.22*p.cross*Math.sin(c.t*13):0
  p.look=(p.look||0)+(look-(p.look||0))*(1-Math.exp(-dt*8))
  if(Math.abs(p.look)>.01)p.actor.bones.head.rotateY(p.look)
  if(now?.nod)p.actor.bones.head.rotateX(now.nod*u)
  if(now?.lift)g.position.y+=now.lift*u
  chores.reach(p.actor,now,k,smooth(c.t,.25,.7))
  if(c.hat){
   p.group.updateMatrixWorld(true)
   c.hat.position.copy(k.worldToLocal(p.actor.bones.head.localToWorld(new T.Vector3(0,2*p.actor.headCentre.y+.02,0))))
  }
 }
 // Look at someone while working. The crosser he is, the more he shakes his head.
 function glance(name,at,cross=0){const p=find(name);if(p){p.glance=at;p.cross=cross}}
 // The closest free spot next to someone, without standing in his place.
 function beside(who,name){
  const p=find(who),o=find(name),exit=o.chore?.exit||o.group.position,nav=life.navigation(p.group.position,wide())
  let best=null,top=Infinity
  for(const {p:at} of nav.queue){
   const d=flat(at,o.group.position)
   if(d<1.15||flat(at,exit)<1)continue
   // Rather at his side than in front of him or behind.
   const score=d+.12*flat(at,p.group.position)+.5*Math.max(0,.8-Math.abs(at.x-o.group.position.x))
   if(score<top){top=score;best=at}
  }
  return (best||o.group.position).clone().setY(0)
 }
 // Move someone to a room on their own, coming in through the door if it is in view.
 function enter(p,roomName){
  if(!p)return
  const here=roomName===$('spaces').value,stayed=p.room===roomName
  quit(p);p.path=[];p.goal=p.then=null;p.steps=[];p.room=roomName
  p.group.visible=here
  if(!here||stayed)return
  const door=items.Door.group.position,nav=life.navigation(new T.Vector3(0,0,1),wide())
  const at=nav.nearest(nav.queue,new T.Vector3(door.x+.9,0,-2.3))?.p
  if(at)p.group.position.copy(at)
  rest(p,.6)
 }
 // A fresh start: everyone is placed again from scratch.
 function restart(){supper=0;for(const p of people){quit(p);p.room=null;p.path=[];p.goal=p.then=null}place=''}

 // Play one move, facing a point.
 function act(name,clip,at,time){
  const p=find(name)
  if(!p)return
  p.path=[];p.goal=p.then=null;p.order=null
  if(at)p.aim=Math.atan2(at.x-p.group.position.x,at.z-p.group.position.z)
  perform(p,[{clip,time:Math.min(time??Infinity,clips.get(clip).duration)}])
 }
 // Turn to the player and wave.
 function greet(name){const p=find(name);if(p&&!p.chore&&!p.path.length){p.aim=facing(p);perform(p,[once('Waving')])}}
 // The furniture he was using just broke.
 function broke(name){
  for(const p of people)if(p.chore?.def.item===name&&p.chore.room===$('spaces').value){quit(p);perform(p,[once('Skeletons_Taunt_Longer')])}
 }

 // ---- Player: one person can be driven like the cat. ----
 let player=null
 const drive=new T.Vector3()
 let sprint=false
 const find=name=>people.find(p=>p.name===name)
 function control(name){
  const old=player
  player=name?find(name):null
  drive.setScalar(0)
  if(player?.chore?.auto)quit(player)
  if(old){if(!old.chore)release(old)}
  if(player&&!player.chore){Object.assign(player,{order:null,then:null,path:[],goal:null});rest(player)}
  sync()
 }
 function steer(x,z,run=false){if(x||z)quit(player);drive.set(x,0,z).normalize();sprint=run}
 const pace=()=>sprint?4.6:3
 const run=p=>play(p,'Running_A',pace()/(strides.Running_A*p.scale))
 function go(point,done){
  const p=player
  if(!p)return false
  quit(p);sprint=true
  return walk(p,point,'Running_A',()=>{rest(p);done()})
 }
 // Slide along walls and furniture, one axis at a time.
 function manual(p,dt){
  const at=p.group.position,{solids}=life.floorLayout(),far=pace()*dt
  const blocked=()=>solids.some(o=>o.inside(at,.45))
  const stuck=blocked()
  for(const axis of ['x','z']){
   const last=at[axis]
   at[axis]=clamp(last+drive[axis]*far,axis==='x'?-4.8+inset:-3.44,axis==='x'?5.12-inset:3.76)
   if(!stuck&&blocked())at[axis]=last
  }
  p.aim=Math.atan2(drive.x,drive.z);p.steps=[];p.driving=true;run(p)
 }

 // Follow the route found by walk().
 function stride(p,dt){
  const at=p.group.position
  const to=p.path[0],d=flat(to,at),go=(p===player?pace():strides[p.gait]*p.scale)*dt
  if(p===player)run(p)
  if(d>.01)p.aim=Math.atan2(to.x-at.x,to.z-at.z)
  if(d<=go){at.x=to.x;at.z=to.z;p.path.shift()}
  else{at.x+=(to.x-at.x)*go/d;at.z+=(to.z-at.z)*go/d}
  if(!p.path.length){const then=p.then;p.goal=p.then=null;if(then)then();else rest(p)}
 }
 function step(p,dt){
  if(p.chore?.on){work(p,dt);return}
  const g=p.group,at=g.position
  if(p===player&&!p.path.length&&drive.lengthSq())manual(p,dt)
  else if(p.driving){p.driving=false;rest(p)}
  if(p.path.length)stride(p,dt)
  else if(!p.order&&!p.driving&&!p.chore){
   if(p.steps.length){
    if((p.left-=dt)<=0){
     p.steps.shift();next(p)
    }
   }else if(p!==player&&(p.wait-=dt)<=0)think(p)
  }
  g.rotation.y+=turn(p.aim-g.rotation.y)*(1-Math.exp(-dt*9))
  at.y=life.floorY(at)
  animate(p,dt)
 }
 function animate(p,dt){
  p.time+=dt*p.rate;p.fade=Math.min(1,p.fade+dt/.22)
  if(p.time>=p.clip.duration){
   if(p.clip.loop)p.time=p.clip.duration?p.time%p.clip.duration:0
   else{
    p.time=p.clip.duration
    // Moves that end in a pose hold it for a moment before they repeat.
    if(p.order&&!p.path.length&&(p.still+=dt)>.8){const clip=p.clip;p.clip=null;play(p,clip.name);p.fade=0}
   }
  }
  p.kit.blink(p.actor,dt,p.chore?.on&&p.chore.def.asleep||asleep()&&p.clip.name==='Lie_Idle'||/^Death/.test(p.clip.name)&&p.time>=p.clip.duration*.7)
  show(p)
 }
 function show(p){
  sample(p.clip,p.time,p.now)
  const u=p.fade*p.fade*(3-2*p.fade)
  p.shown.hips.lerpVectors(p.from.hips,p.now.hips,u)
  p.shown.q.forEach((q,i)=>q.slerpQuaternions(p.from.q[i],p.now.q[i],u))
  p.kit.pose(p.actor,p.shown,p.clip.name==='Spawn_Ground')
 }
 // Let the cat, the vacuum and moved furniture through.
 function makeWay(){
  const {solids}=life.floorLayout(),cat=inRoom(items.Cat)&&!life.airborne?items.Cat.group.position:null,vacuum=bot()
  for(const p of people){
   if(p===player||p.chore||p.path.length||!p.group.visible)continue
   const at=p.group.position,stuck=solids.some(o=>o.inside(at,.4))||at.x<-4.85+inset||at.x>5.17-inset
   const crowded=mode()==='play'&&(cat&&(flat(cat,at)<.95||hides(at,cat))||vacuum&&flat(vacuum,at)<.95)
   if(stuck&&p.order){const name=p.order;stroll(p,{open:true,gait:'Running_A',then:()=>command(p,name)})}
   else if(stuck||crowded&&!p.order)stroll(p,{gait:pick(['Walking_A','Running_A'])})
  }
 }
 // Everyone stays in the room and place where they were left. Only the one you control moves on.
 // `room` is empty before a new game and in Deco Home, where everyone shows up in every room.
 function gather(){for(const p of people)p.room=null}
 function settle(){
  const here=$('spaces').value,night=mode()==='play',layout=wide(),nav=life.navigation(new T.Vector3(0,0,1),layout)
  for(const p of people)p.group.visible=false
  for(const p of people){
   pause(p)
   if(!night)p.chore=p.room=null
   p.path=[];p.goal=p.then=null;p.steps=[]
   const stayed=night&&p.room===here
   if(p.room&&!stayed&&p!==player)continue
   if(!stayed){
    // The one you control comes in through the door.
    const door=items.Door.group.position
    const at=p===player?nav.nearest(nav.queue,new T.Vector3(door.x+.9,0,-2.3))?.p:spot(p,nav.queue,{open:true})
    if(!at)continue
    p.group.position.copy(at)
    p.aim=p.group.rotation.y=facing(p)+random(-.4,.4)
    if(night)p.room=here
   }
   p.group.visible=true
   if(p!==player&&!p.chore&&!stayed)game(p,true)
   if(p.chore&&p.chore.room===here){play(p,'Idle_A');approach(p,stayed||p!==player)}
   else if(p.order)command(p,p.order)
   else rest(p,random(.4,3.5))
  }
 }
 // The cat broke something here.
 function react(at){
  for(const p of people){
   if(!p.group.visible||p.order||p.chore||p===player)continue
   setTimeout(()=>{
    if(!p.group.visible||p.order||p.chore||p===player||p.path.length&&Math.random()<.5)return
    p.aim=Math.atan2(at.x-p.group.position.x,at.z-p.group.position.z);p.then=null
    perform(p,[once(pick(shocks[p.name]))])
   },random(60,420))
  }
 }

 // ---- Loop: the cat already redraws the room. Only draw when it skipped a frame. ----
 let last=0,drawn=-1,check=0
 function frame(now){
  requestAnimationFrame(frame)
  const active=mode()!=='start'&&mode()!=='result'
  if(!ready||!active||document.hidden||document.querySelector('dialog[open]')){last=now;if(!active)lastMode=mode();return}
  if(now-last<30)return
  const dt=Math.min(.1,(now-last)/1000);last=now
  const key=$('spaces').value+(mode()==='edit'?'edit':'night')
  if(key!==place||lastMode==='start'||lastMode==='result'){place=key;settle()}
  lastMode=mode()
  if(asleep()!==wasAsleep){
   wasAsleep=asleep()
   for(const p of people)wasAsleep?(p.order=null,stroll(p,{open:true,gait:'Walking_A',then:()=>perform(p,[once('Lie_Down'),{clip:'Lie_Idle',time:1e6}])})):release(p)
   if(wasAsleep)toggle(false)
   sync()
  }
  if(supper&&(supper-=dt)<=0)clearTable()
  if((check-=dt)<0){check=.4;if(!wasAsleep)makeWay()}
  for(const p of people){if(p.group.visible)step(p,dt);p.group.scale.setScalar(shown?p.scale:0)}
  if(renderer.info.render.frame===drawn)renderer.render(scene,camera)
  drawn=renderer.info.render.frame
 }

 // ---- Panel ----
 const groups={Simulation:'Everyday',MovementBasic:'Move',MovementAdvanced:'Dodge & sneak',General:'General',Tools:'Tools',CombatMelee:'Melee',CombatRanged:'Ranged',Special:'Special'}
 const panel=$('familyPanel')
 let who='all',group='All'
 const chosen=()=>people.filter(p=>who==='all'||p.name===who)
 function sync(){
  const names=new Set(chosen().map(p=>p.order))
  for(const b of $('moves').querySelectorAll('button'))b.setAttribute('aria-pressed',names.has(b.dataset.move))
  for(const b of $('familyWho').children)b.setAttribute('aria-pressed',b.dataset.who===who)
  for(const b of $('moveGroups').children)b.setAttribute('aria-pressed',b.dataset.group===group)
  $('roam').disabled=!chosen().some(p=>p.order)
  $('hideFamily').textContent=shown?'Hide family':'Show family'
 }
 function list(){
  const text=$('findMove').value.trim().toLowerCase()
  const found=[...clips.values()].filter(c=>(group==='All'||c.pack===group)&&c.label.toLowerCase().includes(text))
  $('moves').replaceChildren(...found.map(c=>{
   const b=document.createElement('button')
   b.dataset.move=c.name;b.textContent=c.label
   b.onclick=()=>{if(!shown)reveal(true);for(const p of chosen())command(p,c.name);sync()}
   return b
  }))
  if(!found.length)$('moves').textContent=ready?'No moves match. Try another word or group.':'The family is getting ready…'
  sync()
 }
 function reveal(on){shown=on;sync()}
 function toggle(open){
  panel.hidden=!open
  document.body.classList.toggle('familyOpen',open)
  $('familyButton').setAttribute('aria-expanded',open)
  if(open){toggleInventory(false);select(null);list()}
  if(mode()==='edit')orbit(yaw)
 }
 // On phones the list covers the lower part of the screen: slide the room up above it.
 const turnRoom=orbit
 orbit=degrees=>{
  turnRoom(degrees)
  if(panel.hidden||innerWidth>700||innerHeight<=500||mode()!=='edit')return
  const view=camera.view?.enabled?camera.view:{offsetX:0,offsetY:0}
  camera.setViewOffset(innerWidth,innerHeight,view.offsetX,view.offsetY+innerHeight*.19,innerWidth,innerHeight)
  renderer.render(scene,camera)
 }
 for(const [value,name] of [['all','Everyone'],...Object.entries(labels)]){
  const b=document.createElement('button');b.textContent=name;b.dataset.who=value
  b.onclick=()=>{who=value;sync()};$('familyWho').append(b)
 }
 for(const [value,name] of [['All','All'],...Object.entries(groups)]){
  const b=document.createElement('button');b.textContent=name;b.dataset.group=value
  b.onclick=()=>{group=value;list();$('moves').scrollTop=0};$('moveGroups').append(b)
 }
 $('findMove').oninput=list
 $('familyButton').onclick=()=>toggle(panel.hidden)
 $('closeFamily').onclick=()=>{toggle(false);$('familyButton').focus()}
 $('roam').onclick=()=>{for(const p of chosen())release(p);sync()}
 $('hideFamily').onclick=()=>reveal(!shown)
 for(const id of ['inventory','bedtime','fromEdit'])$(id).addEventListener('click',()=>toggle(false),true)
 addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.stopImmediatePropagation();toggle(false);$('familyButton').focus()}},true)

 // Tap someone in the editor to choose their moves, or drag them to another spot.
 const box=new T.Box3(),hitAt=new T.Vector3(),floorPlane=new T.Plane(new T.Vector3(0,1,0),0)
 let held=null
 function under(e,skip){
  aim(e)
  let best=null,near=Infinity
  if(shown)for(const p of people){
   if(!p.group.visible||p.name===skip)continue
   const c=p.actor.centre.clone().multiplyScalar(p.scale).applyAxisAngle(floorPlane.normal,p.group.rotation.y).add(p.group.position)
   const upright=p.actor.centre.y>.9*p.actor.b
   const busy=p.chore?.on&&p.chore.def.item
   if(busy){
    // Sitting, lying or up on a step: go by where his head and chest are.
    p.group.updateMatrixWorld(true)
    const head=p.actor.bones.head.localToWorld(p.actor.headCentre.clone()),chest=p.actor.bones.chest.getWorldPosition(new T.Vector3())
    box.setFromPoints([head,chest]).expandByVector(new T.Vector3(.5,.45,.5))
   }else box.min.set(c.x-.5,p.group.position.y,c.z-.45),box.max.set(c.x+.5,p.group.position.y+(upright?p.height:1),c.z+.45)
   const d=ray.ray.intersectBox(box,hitAt)?hitAt.distanceTo(ray.ray.origin):Infinity
   if(d<near){near=d;best=p}
  }
  if(!best)return null
  // The furniture he is using never hides him from a click.
  const using=best.chore?.on&&best.chore.def.item
  const other=ray.intersectObjects(objects,false).find(h=>{
   const item=items[h.object.userData.item]
   return visible(h.object)&&!(using&&(item?.name===using||item?.parent===using))
  })
  return other&&other.distance<near?null:best
 }
 canvas.addEventListener('pointerdown',e=>{
  if(mode()!=='edit'||e.button||e.shiftKey||held||drag||document.body.matches('.night,.betting,.morning'))return
  const p=under(e)
  if(!p)return
  e.stopImmediatePropagation();showMenu(null)
  held={p,id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
  canvas.setPointerCapture(e.pointerId)
 },true)
 canvas.addEventListener('pointermove',e=>{
  if(!held||held.id!==e.pointerId)return
  if(!held.moved&&Math.hypot(e.clientX-held.x,e.clientY-held.y)<5)return
  const {p}=held;aim(e)
  if(!held.moved){held.moved=true;p.path=[];p.goal=p.then=null;p.steps=[];p.wait=1e6;play(p,'Jump_Idle')}
  const at=ray.ray.intersectPlane(floorPlane,hitAt)
  if(!at)return
  const nav=life.navigation(at,wide()),node=nav.nearest(nav.queue,at)
  if(node)p.group.position.set(node.p.x,0,node.p.z)
  p.aim=facing(p)
 },true)
 for(const type of ['pointerup','pointercancel'])canvas.addEventListener(type,e=>{
  if(!held||held.id!==e.pointerId)return
  const {p,moved}=held;held=null
  if(moved){if(p.order)command(p,p.order);else rest(p,3)}
  else if(type==='pointerup'){
   who=p.name;toggle(true)
   if(!p.order)p.aim=facing(p),perform(p,[once('Waving')])
  }
 },true)

 async function arrive(){
  for(const clip of await unpack())clips.set(clip.name,clip)
  const order=Object.keys(groups),sorted=[...clips.values()].sort((a,b)=>order.indexOf(a.pack)-order.indexOf(b.pack))
  clips.clear();for(const c of sorted)clips.set(c.name,c)
  for(const name of Object.keys(sizes)){
   // One at a time, so the title screen stays smooth.
   await new Promise(done=>setTimeout(done,30))
   const group=new T.Group(),scale=size*sizes[name]
   group.rotation.order='YXZ'
   group.name=labels[name];group.scale.setScalar(scale);group.visible=false
   const p={name,bodies:{},group,scale,path:[],steps:[],goal:null,then:null,order:null,wait:1,left:0,aim:0,clip:null,time:0,rate:1,fade:1,still:0,now:emptyPose(),from:emptyPose(),shown:emptyPose()}
   body(p)
   const {actor}=p
   people.push(p)
   if(name==='dad')for(const gait of ['Walking_A','Walking_B','Walking_C','Running_A','Running_B','Sneaking','Crawling'])strides[gait]=measure(gait,actor)
   play(p,'Idle_A');show(p)
   group.updateMatrixWorld(true)
   p.height=new T.Box3().setFromObject(actor.bones.head).max.y
  }
  await Promise.all([...loading,...FamilyKitSmooth.loading])
  for(const p of people)scene.add(p.group)
  ready=true
  list()
 }
 list()
 arrive().catch(error=>{
  console.error(error)
  $('moves').textContent='The family could not load. Reload the page to try again.'
 })
 requestAnimationFrame(frame)
 const pickPerson=(e,skip)=>ready?under(e,skip)?.name:null
 return {people,labels,clips,react,broke,greet,dressUp,chores:chores.list,
  chore:name=>find(name)?.chore,assign:(name,key,roomName,serve)=>{const p=find(name);assign(p,key,roomName);p.chore.serve=serve},dinner,set announce(tell){say=tell},quit:name=>quit(find(name)),
  control,steer,go,act,glance,beside,gather,restart,enter:(name,roomName)=>enter(find(name),roomName),room:name=>find(name)?.room,pick:pickPerson,toggle,
  has:name=>ready&&shown&&!!find(name)?.group.visible,position:name=>find(name).group.position,height:name=>find(name).height,
  set damaged(test){damaged=test},
  command,release,strides,get ready(){return ready}}
})()
