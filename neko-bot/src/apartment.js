;(()=>{
 const cats=[['黒猫','Kuro-neko','Black cat'],['白猫','Shiro-neko','White cat'],['招き猫','Maneki-neko','Lucky cat'],['赤猫','Aka-neko','Red cat']]
 const prices={Bathtub:2200,Sink:950,Washbasin:680,'Shoe bench':320,'Coat rack':190,Fridge:1800,Stove:1300,Sofa:1600,Table:540,Bed:1400,Desk:2700,Chair:460,Stool:160,'TV stand':1550,Box:35,'Litter box':100,Cabinet:400,Palm:210,Slippers:60,Shelf:430,Print:390,Clock:270,Window:960,Rug:310,Pendant:440}
 const rooms=Object.keys(plans),states={},damage={},duration=90
 let generation=0,transition=null,edited=false
 let here='Hallway',remaining=duration,busy=false,previous=0,noticeTime=0
 const mode=()=>document.body.dataset.mode
 const setMode=m=>document.body.dataset.mode=m
 const cash=n=>'$'+n.toLocaleString('en-US')
 const wreckage=createWreckage(),spills=createSpills()
 // The couch takes three strikes, each worth more; everything else breaks once.
 // A completed cleanup removes the whole value and resets the strikes.
 const strikes={},sofaTotals=[0,1600,2300,3200],maxStrikes={Sofa:3}
 const hits=(room,n)=>strikes[room]?.[n]||0
 const worth=(room,n)=>n==='Sofa'?sofaTotals[Math.min(3,hits(room,n))]:prices[n]
 function score(room){
  let sum=0
  for(const key of damage[room])sum+=worth(room,key)
  return sum
 }
 const houseScore=()=>rooms.reduce((sum,n)=>sum+score(n),0)
 let botSpeed=1
 // Penalties for sloppy play. They stack with the half-speed power-up instead of cancelling it.
 // Getting caught next to the vacuum while it works sends it into turbo (x1.5) for 5 seconds. Re-breaking
 // something within 10 seconds of its repair annoys it: +10% speed for the night, up to +30%.
 let turbo=0,annoyed=0,spotArmed=true,touching=false
 const repairedAt={}
 const boost=()=>(turbo>0?1.5:1)*(1+annoyed)
 function badge(){
  const s=$('botStatus'),parts=[]
  if(botSpeed<1)parts.push('½ speed')
  if(annoyed)parts.push('+'+Math.round(annoyed*100)+'% annoyed')
  if(turbo>0)parts.push('Turbo ×1.5')
  const text=parts.join(' · ')
  if(s.dataset.badge!==text){
   if(text)s.dataset.badge=text;else delete s.dataset.badge
  }
  s.dataset.tone=turbo>0?'turbo':annoyed&&botSpeed===1?'annoyed':'slowed'
 }
 function watchForCat(dt){
  turbo=Math.max(0,turbo-dt)
  const cat=items.Cat.group.position,bot=vacuum.position
  const gapNow=vacuum.visible?Math.hypot(cat.x-bot.x,cat.z-bot.z):Infinity
  const gap=vacuum.working?gapNow:Infinity
  if(spotArmed&&gap<1.15){
   spotArmed=false;turbo=5
   sfx.spotted()
   say('Spotted! The vacuum goes turbo')
  }else if(!spotArmed&&turbo<=0&&gap>2.2)spotArmed=true
  // Bumping into the bot. It has to move clear before it can bonk again.
  if(gapNow<.8&&!touching){touching=true;sfx.bonk()}
  else if(gapNow>1.1)touching=false
  if(vacuum.visible&&(vacuum.cleaning||turbo>0&&vacuum.working))sfx.motor(vacuum.cleaning?.2:.12,botSpeed*boost())
  badge()
 }
 function recordDamage(n){
  const fixed=repairedAt[here]?.[n]
  if(fixed!==undefined&&fixed-remaining<10&&annoyed<.3){
   annoyed=Math.min(.3,Math.round((annoyed+.1)*10)/10)
   sfx.annoyed()
   say('Fresh repair broken! Vacuum annoyed: +'+Math.round(annoyed*100)+'% speed')
  }
  if(repairedAt[here])delete repairedAt[here][n]
  strikes[here]??={}
  strikes[here][n]=hits(here,n)+1
  damage[here].add(n)
  if(botSpeed===1&&houseScore()>=1200){
   botSpeed=.5
   sfx.slowed()
   badge()
   say('Power-up! Vacuum at half speed until morning')
  }
 }
 const vacuum=createVacuum({rooms,damage,score,onClean:cleanUp})
 function cleanUp(room,n){
  const value=worth(room,n)
  if(!damage[room].delete(n))return
  if(strikes[room])delete strikes[room][n]
  sfx.fixed(room===here)
  ;(repairedAt[room]??={})[n]=remaining
  if(room!==here){
   say(room+' · Vacuum cleaned '+n+'  −'+cash(value))
   return
  }
  if(spills.has(n))spills.repair(n)
  else{wreckage.repair(n);stored.delete(n)}
  showPayout(items[n],vacuum.position,value)
  say('Vacuum cleaned '+n+'  −'+cash(value))
  render()
 }
 // Smashing the cabinet blows the lamp on it: a flicker, then darkness for the rest of the night.
 // The vacuum can repair the cabinet, but not the bulb, so the room stays on the night camera.
 const blown=new Set()
 let flicker=[]
 function blowLamp(){
  if(blown.has(here)||!inRoom(items.Lamp))return
  blown.add(here)
  sfx.lamp()
  globalThis.lampBlown=true
  flicker.forEach(clearTimeout)
  const room=here
  flicker=[[0,false],[70,true],[140,false],[230,true],[300,false],[470,true],[520,false]].map(([ms,on])=>setTimeout(()=>{
   if(here!==room||mode()!=='play')return
   lighting.on=on
   render()
  },ms))
 }
 function ruin(n,contact){
  // Rebuilding a room's old damage on entry is silent; only a fresh strike makes noise.
  if(contact)sfx.smash(n,Math.max(1,hits(here,n)))
  if(n==='Cabinet'&&contact&&mode()==='play')blowLamp()
  if(spills.has(n)){
   // Each couch strike rebuilds the earlier ones already landed and animates only the newest.
   if(maxStrikes[n]){spills.repair(n);spills.play(n,!!contact,Math.max(1,hits(here,n)))}
   else spills.play(n,!!contact)
  }else{
   wreckage.breakApart(n,contact)
   stored.add(n)
  }
 }
 const payouts=new Set()
 function clearPayouts(){
  for(const {label} of payouts)label.remove()
  payouts.clear()
 }
 function showPayout(item,bot,amount=prices[item.name]){
  const bounds=new T.Box3()
  item.group.updateWorldMatrix(true,true)
  item.group.traverseVisible(o=>{if(o.isMesh)bounds.expandByObject(o)})
  const anchor=bounds.getCenter(new T.Vector3())
  anchor.y=bounds.max.y
  const label=document.createElement('span')
  label.className='payout'
  if(bot){anchor.copy(bot);anchor.y+=1.45;label.style.color='#ffbc88'}
  label.textContent=(bot?'−':'+')+cash(amount)
  label.setAttribute('role','status')
  $('run').append(label)
  payouts.add({label,anchor,start:remaining})
  drawPayouts()
 }
 function drawPayouts(){
  for(const entry of payouts){
   const {label,anchor,start}=entry
   const t=(start-remaining)/1.55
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
 const cycle=step=>{sfx.pick();choose((breedIds.indexOf(breed)+step+cats.length)%cats.length)}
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
 function load(n){
  if(mode()==='play')vacuum.remember()
  releaseKeys()
  clearUI()
  here=n
  $('spaces').value=n
  setInset(roomInset(n))
  restore(states[n])
  if(mode()==='play'||mode()==='tour'){
   document.activeElement.blur();perch=null
   for(const key of ['Door','Cat'])stored.delete(key)
   const cat=items.Cat
   cat.style=0
   cat.group.position.set(items.Door.group.position.x,0,-2.87)
   cat.group.rotation.y=0
   look(cat)
   lighting.mood=0
   lighting.level=80
   lighting.on=mode()!=='tour'&&!blown.has(n)
   $('where').textContent=n
   for(const key of damage[n])ruin(key)
  }
  globalThis.lampBlown=mode()==='play'&&blown.has(n)
  closeView=mode()==='play'
  if(closeView)camera.zoom=nightZoom()
  vacuum.enter(closeView?n:null)
  $('notice').textContent=''
  orbit(defaultYaw)
 }
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
 let zoomTime=0
 function nightZoom(){
  return (reducedMotion.matches?1:.73+.27*T.MathUtils.smoothstep(zoomTime,0,.82))*(tallView()?tallZoom(.9):1)
 }
 // Keep the close-up steady in the center. Pan only near the controls and edges.
 const projected=new T.Vector3()
 function frameNight(dt){
  const w=innerWidth,h=innerHeight
  const view=camera.view
  const x=view?.enabled?view.offsetX:0,y=view?.enabled?view.offsetY:0
  projected.copy(items.Cat.group.position).project(camera)
  const px=(projected.x+1)*w/2+x,py=(1-projected.y)*h/2+y
  const margin=w*.17,tall=tallView()
  // On tall screens the room is cropped, so ease the view toward the cat in both directions.
  const dx=tall?(px-w/2)*.75:px-clamp(px,margin,w-margin)
  const dy=tall?(py-h*.52)*.65:Math.max(0,py-h+Math.max(92,h*.17))
  const follow=reducedMotion.matches?1:1-Math.exp(-dt*14)
  camera.zoom=nightZoom()
  camera.setViewOffset(w,h,x+(dx-x)*follow,y+(dy-y)*follow,w,h)
 }
 function edit(){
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
 $('toCats').onclick=()=>{save();clearUI();setMode('start')}
 $('decorate').onclick=edit
 function start(){
  const fromRoof=mode()==='start'&&!reducedMotion.matches
  save()
  $('receipt').close()
  setMode('play')
  remaining=duration;busy=false;zoomTime=0
  for(const n of rooms){damage[n]=new Set();strikes[n]={}}
  blown.clear()
  flicker.forEach(clearTimeout)
  globalThis.lampBlown=false
  botSpeed=1;turbo=0;annoyed=0;spotArmed=true;touching=false
  for(const r of rooms)repairedAt[r]={}
  badge()
  vacuum.reset()
  load('Hallway')
  if(fromRoof){
   busy=true
   life.arriveFromRoof(()=>{busy=false;sfx.land()})
  }
  $('notice').textContent=''
  previous=performance.now()
  generation++
  tick(previous,generation)
 }
 $('startRun').onclick=()=>preview.leap(start)
 $('fromEdit').onclick=$('replay').onclick=start
 function say(message){
  $('notice').textContent=message
  noticeTime=remaining-1.6
 }
 globalThis.applyDamage=()=>{
  if(mode()!=='play')return
  lightUniforms.roomTint.value.set(0xcebee2)
 }
 const canBreak=n=>inRoom(items[n])&&prices[n]&&(maxStrikes[n]?hits(here,n)<maxStrikes[n]:!damage[here].has(n))
 function go(point,strike,done){
  if(busy||mode()!=='play')return
  releaseKeys()
  busy=life.direct(point,strike,()=>{busy=false;done()})
  if(!busy)say('No clear path')
 }
 const checkCleared=()=>{
  const cleared=rooms.every(r=>Object.keys(prices).every(k=>
   states[r][all.length+4].includes(k)||damage[r].has(k)))
  if(cleared)finish()
 }
 // The litter box isn't smashed: the cat hops in and does its business for $100.
 function business(){
  const n='Litter box'
  if(busy||mode()!=='play'||!canBreak(n))return
  releaseKeys()
  busy=life.useLitter(()=>{
   if(!canBreak(n))return
   recordDamage(n)
   showPayout(items[n],false,prices[n])
   ruin(n,true)
   render()
  },()=>{busy=false;checkCleared()})
  if(!busy)say('No clear path')
 }
 function attack(n){
  if(n==='Litter box')return business()
  if(!canBreak(n))return
  const item=items[n],target=item.group.position.clone()
  const height=Math.max(.21,Math.min(3.7,target.y||({Bed:1,Desk:1.4,Fridge:1.7,Table:1,Stove:1.3,Sofa:1,'TV stand':1.22,Rug:.21,Slippers:.21,Sink:1.4,Washbasin:1.3,Bathtub:1.1}[n]||.76)))
  const solid=catFixtures[n]?.solid
  const front={Fridge:.94,Cabinet:.61,Stove:.89}[n]
  if(front)target.copy(item.group.localToWorld(new T.Vector3(n==='Fridge'?(target.x<0?.52:-.52):0,0,front)))
  const depth=solid&&!front?Math.min(solid[0],solid[1]):0
  go(target,{height,depth,hit(contact){
   if(!canBreak(n))return
   const before=damage[here].has(n)?worth(here,n):0
   recordDamage(n)
   showPayout(item,false,worth(here,n)-before)
   ruin(n,contact)
   render()
  }},checkCleared)
 }
 function doors(){
  if(busy)return
  $('routes').replaceChildren()
  for(const n of rooms)if(n!==here){
   const b=document.createElement('button')
   b.textContent=n+' · '+cash(score(n))+(vacuum.intent===n?' · Vacuum':'')
   b.onclick=()=>{
    $('chooseRoom').close()
    const door=items.Door.group
    go(door.position.clone(),false,()=>{
     busy=true
     transition={n,t:0}
     sfx.door()
    })
   }
   $('routes').append(b)
  }
  releaseKeys()
  $('chooseRoom').showModal()
 }
 // Pause: a snapshot of the night so far, then Resume or skip to the morning.
 $('exitRun').onclick=()=>{
  releaseKeys()
  const left=Math.round(360*remaining/duration)
  $('pauseWhere').textContent=here+' · '+$('hours').textContent
  $('pauseBill').textContent=$('bill').textContent
  $('pauseCount').textContent=rooms.reduce((n,r)=>n+Object.values(strikes[r]||{}).reduce((a,b)=>a+b,0),0)
  $('pauseLeft').textContent=left>=60?Math.floor(left/60)+'h '+String(left%60).padStart(2,'0')+'m':left+'m'
  $('paused').showModal()
  $('resume').focus()
 }
 // Tapping the top bar (or the room name in it) also opens the room list, not only the door.
 $('meter').addEventListener('click',e=>{
  if(mode()!=='play'||e.composedPath().some(el=>el.matches?.('button:not(#where)')))return
  doors()
 })
 const arrows=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'])
 const held=new Set()
 function releaseKeys(){held.clear();life.stopSteering()}
 function steer(running){
  life.steer(held.has('ArrowRight')-held.has('ArrowLeft'),held.has('ArrowDown')-held.has('ArrowUp'),running)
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
    document.activeElement.blur()
    held.add(e.key);steer(e.shiftKey)
   }
  }else if(e.key==='Enter'&&document.activeElement===document.body){
   e.preventDefault()
   if(!e.repeat)doors()
  }else if(e.code==='Space'&&document.activeElement===document.body){
   e.preventDefault()
   if(busy||e.repeat)return
   const p=items.Cat.group.position
   const distance=n=>Math.hypot(items[n].group.position.x-p.x,items[n].group.position.z-p.z)
   const nearest=Object.keys(prices).filter(canBreak).sort((a,b)=>distance(a)-distance(b))[0]
   if(nearest)attack(nearest)
  }
 })
 for(const b of document.querySelectorAll('.back'))b.onclick=()=>b.closest('dialog').close()
 $('quit').onclick=()=>{$('paused').close();finish()}
 canvas.addEventListener('pointerdown',e=>{
  if(mode()!=='play')return
  e.stopImmediatePropagation()
  if(busy)return
  aim(e)
  const h=ray.intersectObjects(objects,false).find(hit=>visible(hit.object)&&hit.object.userData.item!=='Cat')
  if(!h)return
  const item=items[h.object.userData.item],n=item.parent||item.name
  if(n==='Door')doors()
  else if(canBreak(n))attack(n)
  else if(n==='Floor')go(h.point,false,()=>{})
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
 const recap=createRecap({rooms,damage,prices,worth,cash,load,setMode})
 function finish(){
  clearPayouts()
  releaseKeys()
  transition=null;swing(0)
  life.reset()
  recap.begin()
 }
 $('receipt').oncancel=e=>e.preventDefault()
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
   const playTime=life.arrivalTime===undefined?dt:0
   zoomTime=life.arrivalTime??(zoomTime+dt)
   remaining=Math.max(0,remaining-playTime)
   const tape=Math.floor(duration-remaining)
   const timecode='00:'+String(Math.floor(tape/60)).padStart(2,'0')+':'+String(tape%60).padStart(2,'0')
   if($('camTime').textContent!==timecode)$('camTime').textContent=timecode
   if(remaining<noticeTime)$('notice').textContent=''
   watchForCat(playTime)
   vacuum.step(playTime*botSpeed*boost())
   $('bill').textContent=cash(houseScore())
   const minutes=Math.floor(360*(1-remaining/duration))
   $('hours').textContent=(Math.floor(minutes/60)||12)+':'+String(minutes%60).padStart(2,'0')+' AM'
   $('ticker').style.width=100*remaining/duration+'%'
   frameNight(dt)
   drawPayouts()
   spills.step(dt);wreckage.step(dt)
   if(!remaining){finish();return}
  }
  requestAnimationFrame(time=>tick(time,id))
 }
 document.addEventListener('visibilitychange',()=>previous=performance.now())
})()
