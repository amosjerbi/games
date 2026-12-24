;(()=>{
 const cats=[['黒猫','Kuro-neko','Black cat'],['白猫','Shiro-neko','White cat'],['招き猫','Maneki-neko','Lucky cat'],['赤猫','Aka-neko','Red cat']]
 const prices={'Girl bed':620,'Kid bed':620,'Play tent':240,'Toy chest':310,'Rocking horse':280,'Toy blocks':45,Bathtub:2200,Washer:900,Sink:950,Washbasin:680,'Shoe bench':320,'Coat rack':190,Fridge:1800,Stove:1300,Sofa:1600,Table:540,Bed:1400,Desk:2700,Chair:460,Stool:160,'TV stand':1550,Box:35,'Litter box':120,Cabinet:400,Palm:210,Slippers:60,Shelf:430,Print:390,Camera:520,Clock:270,Window:960,Rug:310,Pendant:440}
 const rooms=Object.keys(plans),states={},damage={}
 let generation=0,transition=null,edited=false
 let here='Hallway',elapsed=0,busy=false,previous=0,noticeTime=0
 const mode=()=>document.body.dataset.mode
 const setMode=m=>document.body.dataset.mode=m
 const cash=n=>'$'+n.toLocaleString('en-US')
 const wreckage=createWreckage(),spills=createSpills()
 function score(room){
  let sum=0
  for(const key of damage[room])sum+=prices[key]
  return sum
 }
 const houseScore=()=>rooms.reduce((sum,n)=>sum+score(n),0)
 let botSpeed=1
 // Night vision shows while this room's camera is broken, or in the dark while Dad sleeps here.
 let dark=0
 const syncCamera=()=>document.body.classList.toggle('greencam',mode()==='play'&&(damage[here].has('Camera')||dark>.8))
 // Once Dad is under his blanket the lights go out. A moment later the night camera takes over.
 function bedtime(dt){
  const chore=family.chore('dad'),asleep=!!chore?.slept&&chore.room===here,before=dark
  if(!asleep&&!dark)return
  dark=asleep?dark+dt:0
  if(before&&asleep&&(before>.8)===(dark>.8))return
  lighting.on=!asleep
  syncCamera()
  if(asleep&&!before)say('Lights out!')
  render()
 }
 function recordDamage(n){
  damage[here].add(n)
  drawTasks()
  syncCamera()
  if(n==='Camera')say('Camera down! Night vision on')
  if(botSpeed===1&&houseScore()>=1200){
   botSpeed=.5
   $('botStatus').classList.add('slowed')
   say('Power-up! Vacuum at half speed until the house is clean')
  }
 }
 const vacuum=createVacuum({rooms,damage,score,onClean:cleanUp})
 function cleanUp(room,n){
  if(!damage[room].delete(n))return
  if(botSpeed<1&&!houseScore()){botSpeed=1;$('botStatus').classList.remove('slowed')}
  drawTasks()
  syncCamera()
  if(room!==here){
   say(room+' · Vacuum cleaned '+n+'  −'+cash(prices[n]))
   return
  }
  if(spills.has(n))spills.repair(n)
  else{wreckage.repair(n);stored.delete(n)}
  showPayout(items[n],vacuum.position)
  say('Vacuum cleaned '+n+'  −'+cash(prices[n]))
  render()
 }
 function ruin(n,contact){
  if(spills.has(n))spills.play(n,!!contact)
  else{
   wreckage.breakApart(n,contact)
   stored.add(n)
  }
 }
 const payouts=new Set()
 function clearPayouts(){
  for(const {label} of payouts)label.remove()
  payouts.clear()
 }
 function showPayout(item,bot){
  const bounds=new T.Box3()
  item.group.updateWorldMatrix(true,true)
  item.group.traverseVisible(o=>{if(o.isMesh)bounds.expandByObject(o)})
  const anchor=bounds.getCenter(new T.Vector3())
  anchor.y=bounds.max.y
  const label=document.createElement('span')
  label.className='payout'
  if(bot){anchor.copy(bot);anchor.y+=1.45;label.style.color='#ffbc88'}
  label.textContent=(bot?'−':'+')+cash(prices[item.name])
  label.setAttribute('role','status')
  $('run').append(label)
  payouts.add({label,anchor,start:elapsed})
  drawPayouts()
 }
 function drawPayouts(){
  for(const entry of payouts){
   const {label,anchor,start}=entry
   const t=(elapsed-start)/1.55
   if(t>=1){label.remove();payouts.delete(entry);continue}
   const p=anchor.clone().project(camera)
   const x=clamp((1+p.x)*innerWidth/2,62,innerWidth-62)
   const y=clamp((1-p.y)*innerHeight/2-12,108,innerHeight-88)
   const size=.65+.35*T.MathUtils.smoothstep(t,0,.1)+.17*Math.sin(Math.PI*Math.min(1,t/.21))
   label.style.transform='translate('+x+'px,'+(y-46*t)+'px) translate(-50%,-100%) scale('+size+')'
   label.style.opacity=1-T.MathUtils.smoothstep(t,.64,1)
  }
 }
 rooftop()
 const preview=catPreview()
 const breedIds=[0,1,3,4]
 const cycle=step=>choose((breedIds.indexOf(breed)+step+cats.length)%cats.length)
 $('prevCat').onclick=()=>cycle(-1)
 $('nextCat').onclick=()=>cycle(1)
 addEventListener('keydown',e=>{
  if(mode()!=='start'||$('landing').inert||e.metaKey||e.altKey||e.ctrlKey)return
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault()
   cycle(e.key==='ArrowLeft'?-1:1)
  }
 })
 function choose(i){
  breed=breedIds[i]
  const [jp,name,en]=cats[i]
  $('english').textContent=en
  $('kanji').textContent=jp
  $('romaji').textContent=name
  preview.choose(breed)
  if(!edited)for(const room of rooms)states[room]=planRoom(room)
  for(const state of Object.values(states)){
   const cat=state[all.indexOf(items.Cat)]
   cat[4]=0;cat[5]=0
  }
 }
 choose(0)
 for(const n of rooms)$('spaces').add(new Option(n,n))
 function save(){
  if(mode()!=='edit')return
  edited=true
  life.clean(false)
  states[here]=snapshot()
 }
 function clearUI(){
  select(null);toggleInventory(false);showMenu(null)
  deskView=closeView=false
  camera.zoom=1
  historyStack.length=0
  life.mischief.forget()
  clearPayouts()
  spills.clear();wreckage.clear()
 }
 // The room the cat is in, and where it sat when we last left it.
 let catRoom=null,catSpot=null
 const roomOf=who=>who==='Cat'?catRoom:family.room(who)
 function load(n){
  if(mode()==='play'){
   vacuum.remember()
   if(catRoom===here)catSpot={at:items.Cat.group.position.clone(),turn:items.Cat.group.rotation.y}
  }
  releaseKeys()
  clearUI()
  here=n
  $('spaces').value=n
  setInset(roomInset(n))
  restore(states[n])
  if(mode()==='play'||mode()==='tour'){
   document.activeElement.blur();perch=null
   stored.delete('Door')
   // The cat only comes along when you play as the cat.
   const arrives=!catRoom||hero==='Cat'&&catRoom!==n
   if(arrives)catRoom=n
   if(catRoom===n)stored.delete('Cat')
   else stored.add('Cat')
   const cat=items.Cat
   cat.style=0
   cat.group.position.set(items.Door.group.position.x,0,-2.87)
   cat.group.rotation.y=0
   if(!arrives&&catRoom===n){cat.group.position.copy(catSpot.at);cat.group.rotation.y=catSpot.turn}
   look(cat)
   lighting.mood=0
   lighting.level=80
   lighting.on=mode()!=='tour'
   $('where').textContent=n
   for(const key of damage[n])ruin(key)
  }
  // Still asleep in here: go straight to the dark.
  dark=mode()==='play'&&family.chore('dad')?.slept&&family.chore('dad').room===n?1:0
  if(dark){lighting.on=false;render()}
  document.body.classList.toggle('greencam',mode()==='play'&&(dark>0||!!damage[n]?.has('Camera')))
  closeView=mode()==='play'
  if(closeView)camera.zoom=nightZoom()
  vacuum.enter(closeView?n:null)
  $('notice').textContent=''
  orbit(defaultYaw)
 }
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
 function nightZoom(){
  return tallView()?tallZoom(.9):1
 }
 // Keep the close-up steady in the center. Pan only near the controls and edges.
 const projected=new T.Vector3()
 function frameNight(dt){
  const w=innerWidth,h=innerHeight
  // At bedtime, pull back so both kids' beds are in the picture.
  if(round.bed){camera.zoom=nightZoom()*.55;camera.setViewOffset(w,h,0,0,w,h);return}
  const view=camera.view
  const x=view?.enabled?view.offsetX:0,y=view?.enabled?view.offsetY:0
  projected.copy(heroPosition()).project(camera)
  const px=(projected.x+1)*w/2+x,py=(1-projected.y)*h/2+y
  const margin=w*.17,tall=tallView(),open=!$('tasks').hidden
  // Keep Dad clear of his open task menu.
  const right=open&&w>700?Math.max(margin,430):margin,middle=open&&w<=700?.33:.52
  // On tall screens the room is cropped, so ease the view toward the cat in both directions.
  const dx=tall?(px-w/2)*.75:px-clamp(px,margin,Math.max(margin,w-right))
  const dy=tall?(py-h*middle)*(open?.9:.65):Math.max(0,py-h+Math.max(92,h*.17))
  const follow=reducedMotion.matches?1:1-Math.exp(-dt*14)
  camera.zoom=nightZoom()
  camera.setViewOffset(w,h,x+(dx-x)*follow,y+(dy-y)*follow,w,h)
 }
 function edit(){
  round.stop()
  if(mode()==='play'){
   transition=null;swing(0);busy=false
   life.reset();marker.visible=false;toggleTasks(false)
   family.quit('dad');family.control(null);hero='Cat'
  }
  setMode('edit')
  load(here)
  $('hint').textContent='Drag to decorate · Switch rooms above · Tap a piece to customize'
 }
 $('spaces').onchange=()=>{save();load($('spaces').value)}
 $('planAgain').onclick=()=>{
  remember()
  states[here]=planRoom(here)
  restore(states[here]);select(null);orbit(defaultYaw)
 }
 $('shuffle').hidden=true
 // Swap the coat without touching the rooms.
 function changeCat(){
  const kept=edited
  edited=true;cycle(1);edited=kept
  look(items.Cat);render()
  $('swapCat').textContent='Change cat · '+cats[breedIds.indexOf(breed)][2]
  if(hero==='Cat')$('hero').textContent='You are the '+heroName().toLowerCase()
 }
 $('toCats').onclick=$('swapCat').onclick=changeCat
 const showPixels=()=>{$('pixels').textContent='Pixelation · '+(pixelated?'On':'Off')}
 $('pixels').onclick=()=>{setPixelated(!pixelated);showPixels()}
 showPixels()
 $('toDeco').onclick=()=>{$('paused').close();edit()}
 $('toFamily').onclick=()=>{$('paused').close();edit();family.toggle(true)}
 $('decorate').onclick=edit
 function start(){
  save()
  setMode('play')
  elapsed=noticeTime=0;asking=true;busy=false
  for(const n of rooms)damage[n]=new Set()
  botSpeed=1
  $('botStatus').classList.remove('slowed')
  vacuum.reset();annoy.reset()
  catRoom=null;family.gather()
  load('Hallway')
  $('notice').textContent=''
  hero='Cat'
  $('hero').textContent='You are the '+heroName().toLowerCase()
  $('notice').textContent='Click anyone to control them'
  noticeTime=6
  previous=performance.now()
  generation++
  tick(previous,generation)
 }
 $('startRun').onclick=()=>preview.leap(start)
 $('fromEdit').onclick=start
 function say(message){
  $('notice').textContent=message
  noticeTime=elapsed+1.6
 }
 globalThis.applyDamage=()=>{
  if(mode()!=='play')return
  // Lights out is almost black until the night camera brightens the picture.
  lightUniforms.roomTint.value.set(dark?dark>.8?0xb4a8cc:0x35304f:0xcebee2)
  if(dark)lightUniforms.deskPresent.value=0
 }
 // The player controls one character at a time: the cat or someone from the family.
 let hero='Cat'
 const heroName=()=>hero==='Cat'?cats[breedIds.indexOf(breed)][2]:family.labels[hero]
 const heroPosition=()=>hero==='Cat'?items.Cat.group.position:family.position(hero)
 function control(who){
  if(transition||round.bed)return
  if(round.playing&&who==='dad'){say('Dad is on patrol this round');return}
  asking=false
  releaseKeys()
  life.reset();busy=false
  hero=who
  // Someone in another room: look in there.
  if(roomOf(who)&&roomOf(who)!==here)load(roomOf(who))
  if(who!=='dad')toggleTasks(false)
  family.control(who==='Cat'?null:who)
  $('hero').textContent='You are '+(who==='Cat'?'the '+heroName().toLowerCase():heroName())
 }
 // Dad's task menu. He walks to the right room and keeps at it until something stops him.
 let asking=false
 const toggleTasks=open=>{
  if(open&&$('ask').hidden)voice.say($('ask'),'What should I be doing?','ask')
  if(!open)voice.stop($('ask'))
  $('tasks').hidden=$('ask').hidden=!open;drawTasks()
  if(open)family.greet('dad')
 }
 // The game opens with Dad asking what he should be doing.
 function askPlayer(){
  if(!asking||round.on||transition||busy||!family.has('dad'))return
  asking=false
  control('dad');toggleTasks(true)
 }
 // Girl and Kid can annoy Dad until he drops his task.
 const annoy=createAnnoyance({player:()=>hero,room:()=>here,say,patrol:()=>round.playing,poked:full=>round.pestered(full?14:8)})
 const round=createRound({rooms,say,score:houseScore,here:()=>here,catRoom:()=>catRoom,pause:releaseKeys,
  usable:(item,room)=>!states[room][all.length+4].includes(item)&&!damage[room].has(item),
  restart(){
   $('chooseRoom').close();toggleTasks(false)
   transition=null;swing(0);busy=false
   life.reset();family.control(null);family.restart()
   start();asking=false
  },
  bedroom(room){
   releaseKeys();$('chooseRoom').close();toggleTasks(false)
   transition=null;swing(0);life.reset();busy=false
   family.control(null);hero='Cat';$('hero').textContent=''
   if(here!==room)load(room)
  }})
 function pester(){
  if(busy||transition||!annoy.job())return
  document.activeElement.blur()
  if(annoy.near())annoy.poke()
  else go(family.beside(hero,'dad'),false,()=>annoy.poke())
 }
 $('annoy').onclick=pester
 function drawAsk(){
  if(annoy.talking&&family.has('dad'))drawExcuse()
  if($('ask').hidden)return
  projected.copy(family.position('dad'));projected.y+=family.height('dad')+.55;projected.project(camera)
  $('ask').style.left=clamp((1+projected.x)*innerWidth/2,112,innerWidth-112)+'px'
  $('ask').style.top=clamp((1-projected.y)*innerHeight/2,128,innerHeight-90)+'px'
 }
 function drawExcuse(){
  const el=$('excuse'),side=el.offsetWidth/2+10
  projected.copy(family.position('dad'));projected.y+=family.height('dad')*(family.chore('dad')?.def.asleep?.8:1)+.45;projected.project(camera)
  el.style.left=clamp((1+projected.x)*innerWidth/2,side,innerWidth-side)+'px'
  el.style.top=clamp((1-projected.y)*innerHeight/2,130+el.offsetHeight,innerHeight-170)+'px'
 }
 function taskRoom({room,item}){
  return [room,...rooms].find(r=>!item||!states[r][all.length+4].includes(item))
 }
 function drawTasks(){
  if($('tasks').hidden)return
  const now=family.chore('dad')
  $('stopTask').disabled=!now
  $('taskList').replaceChildren(...family.chores.map(task=>{
   const b=document.createElement('button'),small=document.createElement('small'),room=taskRoom(task)
   const broken=room&&damage[room].has(task.item)
   b.textContent=task.label
   small.textContent=!room?'Not in the apartment':broken?task.item+' is broken':room
   b.append(small)
   b.disabled=!room||broken
   b.setAttribute('aria-pressed',now?.def===task)
   b.onclick=()=>giveTask(task,room)
   return b
  }))
 }
 function giveTask(task,room){
  if(transition)return
  if(hero!=='dad')control('dad')
  busy=false
  toggleTasks(false)
  document.activeElement.blur()
  say(task.label+(room===here?'':' · '+room))
  const serve=task.key==='cook'
  if(room===here){family.assign('dad',task.key,room,serve);return}
  go(items.Door.group.position.clone(),false,()=>{
   family.assign('dad',task.key,room,serve)
   busy=true;transition={n:room,t:0}
  })
 }
 $('closeTasks').onclick=()=>toggleTasks(false)
 $('stopTask').onclick=()=>{family.quit('dad');toggleTasks(false);document.activeElement.blur()}
 // A bouncing arrow and a ring on the floor mark who you are.
 const marker=new T.Group(),markerInk=new T.MeshBasicMaterial({color:0xffd36b})
 const pointer=new T.Mesh(new T.ConeGeometry(.17,.3,4),markerInk),halo=new T.Mesh(new T.RingGeometry(.52,.62,8),markerInk)
 pointer.rotation.x=Math.PI;halo.rotation.x=-Math.PI/2
 marker.add(pointer,halo);marker.visible=false;scene.add(marker)
 function mark(now){
  marker.visible=mode()==='play'&&!round.bed
  marker.position.copy(heroPosition())
  halo.position.y=.04
  halo.visible=hero==='Cat'||!family.chore(hero)?.on
  pointer.position.y=(hero==='Cat'?1.5:family.height(hero)+.3)+(reducedMotion.matches?0:.08*Math.sin(now*.006))
  pointer.rotation.y=now*.002
 }
 const canBreak=n=>inRoom(items[n])&&prices[n]&&!damage[here].has(n)
 function go(point,strike,done){
  if(busy||mode()!=='play'||round.bed)return
  releaseKeys()
  const finished=()=>{busy=false;done()}
  busy=hero==='Cat'?life.direct(point,strike,finished):family.go(point,finished)
  if(!busy)say('No clear path')
 }
 // In a round, a watching Dad stops the cat.
 function caughtLooking(){
  if(!round.watched())return false
  family.act('dad','Waving',items.Cat.group.position,1.2)
  say('Dad: “Hey! Get off that!” Distract him first')
  return true
 }
 // Only the cat ruins things. The robot cleans and repairs them.
 function attack(n){
  if(hero!=='Cat'||!canBreak(n))return
  if(caughtLooking())return
  const item=items[n],target=item.group.position.clone()
  const height=Math.max(.21,Math.min(3.7,target.y||({Bed:1,Desk:1.4,Fridge:1.7,Table:1,Stove:1.3,Sofa:1,'TV stand':1.22,Rug:.21,Slippers:.21,'Toy blocks':.21,Sink:1.4,Washbasin:1.3,Washer:1.2,Bathtub:1.1}[n]||.76)))
  const solid=catFixtures[n]?.solid
  const front={Fridge:.94,Cabinet:.61,Stove:.89}[n]
  if(front)target.copy(item.group.localToWorld(new T.Vector3(n==='Fridge'?(target.x<0?.52:-.52):0,0,front)))
  const depth=solid&&!front?Math.min(solid[0],solid[1]):0
  go(target,{height,depth,hit(contact){
   if(!canBreak(n)||caughtLooking())return
   showPayout(item)
   family.broke(n)
   ruin(n,contact)
   recordDamage(n)
   family.react(target)
   round.smashed()
   render()
  }},()=>{
   const cleared=rooms.every(r=>Object.keys(prices).every(k=>
    states[r][all.length+4].includes(k)||damage[r].has(k)))
   if(cleared)say('Everything is broken!')
  })
 }
 function doors(){
  if(busy||round.bed)return
  $('routes').replaceChildren()
  for(const n of rooms)if(n!==here){
   const b=document.createElement('button')
   const inside=['Cat','dad','girl','kid'].filter(who=>who!==hero&&roomOf(who)===n).map(who=>family.labels[who]||who)
   if(vacuum.intent===n)inside.push('Vacuum')
   b.textContent=n+(inside.length?' · '+inside.join(', '):'')
   b.onclick=()=>{
    $('chooseRoom').close()
    const door=items.Door.group
    go(door.position.clone(),false,()=>{
     busy=true
     transition={n,t:0}
    })
   }
   $('routes').append(b)
  }
  releaseKeys()
  $('chooseRoom').showModal()
 }
 $('exitRun').onclick=()=>{releaseKeys();$('paused').showModal()}
 const arrows=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'])
 const held=new Set()
 function releaseKeys(){held.clear();life.stopSteering();family.steer(0,0)}
 function steer(running){
  const driver=hero==='Cat'?life:family
  driver.steer(held.has('ArrowRight')-held.has('ArrowLeft'),held.has('ArrowDown')-held.has('ArrowUp'),running)
 }
 addEventListener('blur',releaseKeys)
 document.addEventListener('visibilitychange',releaseKeys)
 addEventListener('keyup',e=>{if(held.delete(e.key)||e.key==='Shift'&&held.size)steer(e.shiftKey)})
 addEventListener('keydown',e=>{
  if(mode()!=='play'||e.altKey||e.ctrlKey||e.metaKey)return
  const dialog=document.querySelector('dialog[open]')
  if(dialog){
   if(arrows.has(e.key)){
    e.preventDefault()
    const options=[...dialog.querySelectorAll('button:not(:disabled)')]
    const step=e.key==='ArrowUp'||e.key==='ArrowLeft'?-1:1
    options[(options.indexOf(document.activeElement)+step+options.length)%options.length].focus()
   }
   return
  }
  if(e.key==='Shift'&&held.size&&!busy&&!e.repeat)steer(true)
  if(arrows.has(e.key)){
   e.preventDefault()
   if(!busy&&!e.repeat){
    if(round.bed)return
    document.activeElement.blur();toggleTasks(false)
    held.add(e.key);steer(e.shiftKey)
   }
  }else if('1234'.includes(e.key)&&!e.repeat){
   const who=['Cat','dad','girl','kid'][e.key-1]
   if(who==='dad'&&hero==='dad'){
    toggleTasks($('tasks').hidden)
    if(!$('tasks').hidden)$('taskList').querySelector('button:not(:disabled)')?.focus()
   }else if(who==='Cat'||family.room(who))control(who)
  }else if(e.key==='Escape'&&!$('tasks').hidden){
   e.preventDefault();toggleTasks(false);document.activeElement.blur()
  }else if(e.key==='Enter'&&document.activeElement===document.body){
   e.preventDefault()
   if(!e.repeat)doors()
  }else if(e.code==='Space'&&document.activeElement===document.body){
   e.preventDefault()
   if(busy||e.repeat)return
   if((hero==='girl'||hero==='kid')&&(annoy.job()||annoy.done)){pester();return}
   if(hero!=='Cat'){say('Only the cat can ruin things');return}
   const p=heroPosition()
   const distance=n=>Math.hypot(items[n].group.position.x-p.x,items[n].group.position.z-p.z)
   const nearest=Object.keys(prices).filter(canBreak).sort((a,b)=>distance(a)-distance(b))[0]
   if(nearest)attack(nearest)
  }
 })
 for(const b of document.querySelectorAll('.back'))b.onclick=()=>b.closest('dialog').close()
 canvas.addEventListener('pointerdown',e=>{
  if(mode()!=='play')return
  e.stopImmediatePropagation()
  aim(e)
  // Clicking another character takes control of them. Your own character never blocks a click.
  const hits=ray.intersectObjects(objects,false).filter(hit=>visible(hit.object))
  const person=family.pick(e,hero==='dad'?null:hero)
  if(person==='dad'&&round.on){
   if(hero==='girl'||hero==='kid')pester()
   else say('Dad is on patrol this round')
   return
  }
  if(person==='dad'){
   const open=hero==='dad'&&!$('tasks').hidden
   if(hero!=='dad')control('dad')
   if(hero==='dad')toggleTasks(!open)
   return
  }
  toggleTasks(false)
  if(person){control(person);return}
  if(hero!=='Cat'&&hits[0]?.object.userData.item==='Cat'){control('Cat');return}
  if(busy)return
  const h=hits.find(hit=>hit.object.userData.item!=='Cat')
  if(!h)return
  const item=items[h.object.userData.item],n=item.parent||item.name
  if(n==='Door')doors()
  else if(n==='Floor')go(h.point,false,()=>{})
  else if(hero==='Cat')attack(n)
  // Anyone else just walks over to it.
  else if(n!=='Walls')go(item.group.position.clone().setY(0),false,()=>{})
 },true)
 // Swing the door leaf around its left hinge, then restore its editor transform.
 const leaf=items.Door.pieces.slice(1).map(o=>({o,origin:o.position.clone()}))
 // An unlit opening stays dark even under the night camera and nearby lamps.
 const doorway=new T.Mesh(new T.PlaneGeometry(1.85,3.56),new T.MeshBasicMaterial({color:0x050609}))
 doorway.position.set(0,1.78,.105)
 doorway.visible=false
 items.Door.group.add(doorway)
 function swing(angle){
  doorway.visible=angle>0
  for(const {o,origin} of leaf){
   o.position.copy(origin);o.position.x+=.93
   o.position.applyAxisAngle(new T.Vector3(0,1,0),-angle)
   o.position.x-=.93;o.rotation.y=-angle
  }
 }
 function tick(now,id){
  if(id!==generation||mode()!=='play')return
  const dt=(now-previous)/1000
  previous=now
  if(!document.hidden&&!document.querySelector('dialog[open]')){
   if(transition){
    transition.t+=dt
    swing(1.48*Math.min(1,transition.t/.36))
    if(transition.t>.48){
     swing(0);busy=false;load(transition.n);transition=null
    }
   }
   elapsed+=dt
   if(elapsed>noticeTime)$('notice').textContent=''
   vacuum.step(dt*botSpeed)
   bedtime(dt)
   round.step(dt)
   askPlayer()
   annoy.step(dt)
   mark(now)
   frameNight(dt)
   drawAsk()
   drawPayouts()
   spills.step(dt);wreckage.step(dt)
  }
  requestAnimationFrame(time=>tick(time,id))
 }
 document.addEventListener('visibilitychange',()=>previous=performance.now())
 addEventListener('DOMContentLoaded',()=>{family.damaged=n=>damage[here].has(n);family.announce=say})
 // No title screen: the game starts in the hallway once every script is ready.
 addEventListener('DOMContentLoaded',start)
})()
