// Till bedtime: from 6 PM to 9 PM, when the kids go to bed. Dad won't let the cat smash
// anything while he is looking, so Girl or Kid has to pester him first.
function createRound(api){
 // One game minute passes every real second.
 const START=18*60,END=21*60,TUCK=4.5
 // Dad starts cooking at 6:50, the family eats from 7:00 to 7:30.
 const COOK=18*60+50,DINNER=19*60,CLEAR=19*60+30
 const KITCHEN='Kitchen & living'
 let phase='off',meal=0,clock=START,distracted=0,next=0,tuck=0,smashes=0,drawn=''
 const cash=n=>'$'+n.toLocaleString('en-US')
 const dadRoom=()=>family.room('dad')
 // Is Dad in this room and paying attention?
 const watched=()=>phase==='play'&&!distracted&&dadRoom()===api.here()
 const hud=document.createElement('div')
 hud.id='roundHud'
 hud.innerHTML='<button id="roundStart" type="button">▶ Play till bedtime</button><div id="roundBar" role="status" hidden><b id="roundClock"></b><span id="roundCash"></span><em id="roundDad"></em></div>'
 $('run').append(hud)
 const result=document.createElement('dialog')
 result.id='roundResult'
 result.innerHTML='<h2>9 PM · Bedtime!</h2><p></p><button class="gold" data-go="again">Play again</button><button data-go="free">Free play</button>'
 document.body.append(result)

 // Dad patrols the apartment, often drifting toward wherever the cat is.
 function patrol(){
  const near=api.catRoom(),rooms=api.rooms.filter(r=>r!==dadRoom())
  family.enter('dad',near!==dadRoom()&&Math.random()<.5?near:rooms[Math.floor(Math.random()*rooms.length)])
  next=14+Math.random()*8
 }
 function start(){
  phase='play';clock=START;meal=0;distracted=smashes=next=0;drawn=''
  api.restart()
  $('roundStart').hidden=true;$('roundBar').hidden=false
  document.body.classList.add('round')
  api.say('Pester Dad as Girl or Kid, then switch to the cat')
  draw()
 }
 function stop(){
  if(phase==='off')return
  phase='off';distracted=0
  if(result.open)result.close()
  $('roundStart').hidden=false;$('roundBar').hidden=true
  document.body.classList.remove('round')
 }
 // 9 PM: look in on the kids as they get into bed, then add up the night.
 function bedtime(){
  phase='bed';tuck=TUCK;distracted=0
  api.bedroom('Kids room')
  family.enter('dad','Kids room')
  for(const who of ['girl','kid']){
   family.enter(who,'Kids room')
   if(api.usable(who==='girl'?'Girl bed':'Kid bed','Kids room'))family.assign(who,'sleep-'+who,'Kids room')
  }
  api.say('9 PM! Time for bed, kids')
 }
 function finish(){
  result.querySelector('p').textContent=smashes?'The cat wrecked '+smashes+(smashes===1?' thing':' things')+' behind Dad’s back. Still broken: '+cash(api.score()):'Not a scratch. Dad never looked away.'
  phase='done'
  api.pause()
  result.showModal()
 }
 function supper(){
  if(meal===0&&clock>=COOK){
   meal=1
   if(api.usable('Stove',KITCHEN)){family.enter('dad',KITCHEN);family.assign('dad','cook',KITCHEN);api.say('Dad is cooking dinner')}
  }
  if(meal===1&&clock>=DINNER){
   meal=2
   if(api.usable('Table',KITCHEN)){family.dinner(CLEAR-DINNER);api.say('7 PM · Dinner time!')}
   else{meal=3;next=0;api.say('No table, no dinner!')}
  }
  if(meal===2&&clock>=CLEAR){meal=3;next=0}
 }
 function smashed(){if(phase==='play')smashes++}
 // Girl or Kid poked him.
 function pestered(seconds){if(phase==='play')distracted=Math.max(distracted,seconds)}
 function step(dt){
  if(phase==='bed'&&(tuck-=dt)<=0)finish()
  if(phase!=='play'&&phase!=='bed')return
  if(phase==='play'){
   clock=Math.min(END,clock+dt)
   distracted=Math.max(0,distracted-dt)
   // A distracted Dad stays put.
   if(family.ready)supper()
   // Dad stays in the kitchen from cooking until dinner is over.
   if(family.ready&&!distracted&&meal!==1&&meal!==2&&(next-=dt)<=0)patrol()
   if(clock>=END)bedtime()
  }
  draw()
 }
 function draw(){
  const minutes=Math.floor(clock),total=api.score(),room=dadRoom()
  const dad=phase==='bed'?'Kids to bed':distracted?'Dad is distracted · '+Math.ceil(distracted)+'s':meal===2?'Dinner time · '+(room===api.here()?'Dad is watching!':'in the kitchen'):room===api.here()?'Dad is watching!':'Dad is in '+(room||'another room')
  const mood=watched()?'danger':distracted?'safe':'calm'
  const key=[minutes,total,dad,mood].join('|')
  if(key===drawn)return
  drawn=key
  $('roundClock').textContent=(Math.floor(minutes/60)-12)+':'+String(minutes%60).padStart(2,'0')+' PM'
  $('roundCash').textContent=cash(total)+' wrecked'
  $('roundDad').textContent=dad
  $('roundDad').dataset.mood=mood
 }
 $('roundStart').onclick=()=>{$('roundStart').blur();start()}
 result.onclick=e=>{
  const go=e.target.dataset.go
  if(!go)return
  stop()
  if(go==='again')start()
  else api.restart()
 }
 result.oncancel=()=>{stop();api.restart()}
 return {step,start,stop,smashed,pestered,watched,
  get on(){return phase!=='off'},get bed(){return phase==='bed'},get playing(){return phase==='play'},get distracted(){return distracted}}
}
