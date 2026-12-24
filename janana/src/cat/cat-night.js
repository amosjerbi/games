// Bedtime bets: guess three things the cat will ruin, sleep through a fast night,
// then read the gauge. Pranks stay overlays, so the saved layout is never touched.
function createNight(){
 const NIGHT=200,SPEED=6,FAST=40,PICKS=3
 const candidates=['Chair','Box','Plant','Palm','Desk plant','Curtains','Vase','Books','Glass','Notebook','Mouse','Keyboard','Monitor','Controller 1','Controller 2','Slippers','Left pillow','Right pillow','Rug','Bed']
 // Only these pranks count as ruining something. The rest are harmless antics.
 const verbs={scratch:'scratched',shred:'shredded',dig:'dug up',curtain:'pulled down',knock:'knocked off the shelf',sweep:'swept off the desk',
  gravity:'pushed off the desk',scoot:'pushed around',steal:'stolen',stash:'stolen',bury:'buried',unplug:'unplugged',tangle:'tangled',
  frame:'knocked over',avalanche:'knocked off the bed',smuggle:'smuggled away',sneeze:'shredded',accident:'peed on',hairball:'hairballed'}
 const ratings=[[100,'Purr-fect prediction','You know this cat better than it knows itself.'],[66,'Cat whisperer','Close. The cat kept one secret.'],[33,'Lucky guess','The cat had other plans.'],[0,'The cat outsmarted you','Not one. It’s almost like it knew.']]
 let phase='day',bets=[],ruined=new Map(),clock=0,speed=SPEED,last=0,raf=0
 const pins=new Map()
 const box=new T.Box3(),p=new T.Vector3()
 const label=n=>n
 const available=()=>candidates.filter(n=>items[n]&&inRoom(items[n]))
 globalThis.catRuin=(action,names)=>{
  if(phase!=='night'||!verbs[action])return
  for(const n of names){
   if(!candidates.includes(n)||ruined.has(n))continue
   ruined.set(n,verbs[action])
   const pin=pins.get(n)
   if(pin){pin.classList.add('hit');pin.lastChild.textContent='Ruined!'}
  }
 }
 // Pins float over bet items, anchored to the top of each item's bounds.
 function pin(n,i){
  const el=document.createElement('div')
  el.className='pin'
  el.innerHTML='<b>'+(i+1)+'</b><span>'+label(n)+'</span>'
  $('pins').append(el);pins.set(n,el)
 }
 function placePins(){
  for(const [n,el] of pins){
   box.setFromObject(items[n].group)
   box.getCenter(p);p.y=box.max.y
   p.project(camera)
   el.style.transform='translate('+((p.x+1)/2*innerWidth)+'px,'+((1-p.y)/2*innerHeight)+'px) translate(-50%,-100%)'
   el.hidden=p.z>1
  }
 }
 function refreshPins(){
  $('pins').replaceChildren();pins.clear()
  bets.forEach(pin)
  placePins()
 }
 const groups={'Soft stuff':['Bed','Rug','Curtains','Chair','Left pillow','Right pillow','Box'],Plants:['Plant','Palm','Desk plant'],
  Shelf:['Vase','Books'],Desk:['Monitor','Keyboard','Mouse','Glass','Notebook'],'Play things':['Controller 1','Controller 2','Slippers']}
 const thumb=n=>'<img alt="" draggable="false" src="'+(previews.get(n)||'')+'">'
 function drawChips(){
  const have=available(),slots=$('slots'),list=$('betList'),scroll=list.scrollTop
  slots.replaceChildren()
  for(let i=0;i<PICKS;i++){
   const n=bets[i],el=document.createElement(n?'button':'div')
   el.className='slot'+(n?' filled':'')
   el.innerHTML='<b>'+(i+1)+'</b>'+(n?thumb(n)+'<span>'+label(n)+'</span><i aria-hidden="true">×</i>':'<span>Bet '+(i+1)+'</span>')
   if(n){el.title=el.ariaLabel='Remove '+n;el.onclick=()=>toggle(n)}
   slots.append(el)
  }
  list.replaceChildren()
  for(const [title,names] of Object.entries(groups)){
   const shown=names.filter(n=>have.includes(n))
   if(!shown.length)continue
   const h=document.createElement('h3'),grid=document.createElement('div')
   h.textContent=title;grid.className='grid'
   for(const n of shown){
    const i=bets.indexOf(n),b=document.createElement('button')
    b.className='tile'+(i>=0?' on':i<0&&bets.length>=PICKS?' full':'')
    b.setAttribute('aria-pressed',i>=0)
    b.innerHTML=(i>=0?'<b>'+(i+1)+'</b>':'')+thumb(n)+'<span>'+label(n)+'</span>'
    b.onclick=()=>toggle(n)
    grid.append(b)
   }
   list.append(h,grid)
  }
  list.scrollTop=scroll
  const left=PICKS-bets.length
  $('sleep').disabled=left>0
  $('sleepLabel').textContent=left===PICKS?'Pick 3 things':left?'Pick '+left+' more':'Go to bed'
  $('betCount').textContent=left?'Tap items in the room, or pick from below.':'All set. Lights out?'
 }
 function toggle(n){
  if(bets.includes(n))bets=bets.filter(b=>b!==n)
  else if(bets.length<PICKS)bets.push(n)
  else{
   $('betCount').textContent='Three bets max. Tap a bet above to swap it out.'
   $('slots').classList.remove('shake');void $('slots').offsetWidth;$('slots').classList.add('shake')
   return
  }
  drawChips();refreshPins()
 }
 function openBets(){
  if(!inRoom(items.Cat))return
  phase='bet'
  select(null);toggleInventory(false);showMenu(null)
  if(!previews.size)makePreviews()
  bets=bets.filter(n=>available().includes(n))
  $('bets').hidden=false;$('report').hidden=true
  document.body.classList.add('betting')
  drawChips();refreshPins();loop()
 }
 function closeBets(){
  phase='day';bets=[]
  $('bets').hidden=true
  document.body.classList.remove('betting')
  refreshPins()
 }
 // Tap an item in the room to bet on it. Pieces resolve to the nearest bettable parent.
 addEventListener('pointerdown',e=>{
  if(phase!=='bet'||e.target!==canvas)return
  e.stopPropagation()
  aim(e)
  const hit=ray.intersectObjects(objects,false).find(h=>visible(h.object))
  let item=hit&&items[hit.object.userData.item]
  while(item&&!candidates.includes(item.name))item=item.parent&&items[item.parent]
  if(item)toggle(item.name)
 },true)
 addEventListener('keydown',e=>{
  if(phase==='night'){e.stopPropagation();e.preventDefault()}
  else if(phase==='bet'&&e.key==='Escape'){e.stopPropagation();closeBets()}
 },true)
 function sleep(){
  phase='night';ruined=new Map();clock=0;speed=SPEED
  $('bets').hidden=true
  document.body.classList.remove('betting')
  life.clean(false)
  globalThis.nightHold=true
  if($('autoCat').getAttribute('aria-pressed')!=='true')$('autoCat').click()
  document.body.classList.add('night')
  $('nightHud').hidden=false
  $('fast').disabled=false
  refreshPins()
  last=performance.now()
 }
 function time(){
  const minutes=(23*60+clock/NIGHT*8*60)%(24*60)
  const h=Math.floor(minutes/60),m=Math.floor(minutes%60)
  return ((h+11)%12+1)+':'+String(m).padStart(2,'0')+(h<12?' AM':' PM')
 }
 function night(now){
  const dt=Math.min(.1,(now-last)/1000)
  last=now
  let budget=dt*speed
  while(budget>0&&clock<NIGHT){
   const step=Math.min(.05,budget)
   // Most decisions at night are mischief, unless nature calls.
   if(life.state==='CHOOSING_SPOT'&&!life.litter.urgent&&Math.random()<.85)life.mischief.requested=true
   life.step(step)
   clock+=step;budget-=step
  }
  renderer.render(scene,camera)
  $('time').textContent=time()
  const tape=Math.floor(clock/NIGHT*8*3600)
  $('camTime').textContent=[tape/3600,tape/60%60,tape%60].map(v=>String(Math.floor(v)).padStart(2,'0')).join(':')
  $('progress').style.width=(100*clock/NIGHT)+'%'
  if(clock>=NIGHT)morning()
 }
 function morning(){
  phase='morning'
  document.body.classList.remove('night')
  document.body.classList.add('morning')
  $('nightHud').hidden=true
  if(life.state==='INTERACTING'||life.state==='WALKING')life.step(.01)
  render()
  const hits=bets.filter(n=>ruined.has(n))
  const score=Math.round(100*hits.length/PICKS)
  const [,title,line]=ratings.find(([min])=>score>=min)
  $('report').hidden=false
  $('rating').textContent='';$('verdict').textContent=''
  $('needle').style.transform='rotate(-90deg)'
  $('fill').style.strokeDashoffset=283
  $('scoreNum').textContent='0'
  const list=$('results');list.replaceChildren()
  bets.forEach((n,i)=>{
   const li=document.createElement('li')
   li.className='pending'
   li.innerHTML='<b>'+(i+1)+'</b>'+thumb(n)+'<div><strong>'+label(n)+'</strong><small>Checking…</small></div><em>…</em>'
   list.append(li)
   setTimeout(()=>{
    const hit=ruined.has(n)
    li.className=hit?'won':'lost'
    li.querySelector('small').textContent=hit?'Got '+ruined.get(n):'Made it through the night'
    li.lastChild.textContent=hit?'✓ Called it':'✗ Survived'
    const shown=Math.round(100*bets.slice(0,i+1).filter(b=>ruined.has(b)).length/PICKS)
    gauge(shown)
   },700+i*900)
  })
  const extra=[...ruined.keys()].filter(n=>!bets.includes(n))
  const more=extra.length-6
  $('extra').innerHTML=extra.slice(0,6).map(n=>'<span title="'+ruined.get(n)+'">'+thumb(n)+label(n)+'</span>').join('')+(more>0?'<span>+'+more+' more</span>':'')
  $('extraBox').hidden=true
  if(!ruined.size){$('extraBox').firstChild.textContent='Spotless';$('extra').innerHTML='<span>Nothing was ruined tonight. Suspicious.</span>'}
  else $('extraBox').firstChild.textContent='Also ruined'
  setTimeout(()=>{
   $('rating').textContent=title;$('verdict').textContent=line
   $('extraBox').hidden=!(extra.length||!ruined.size)
   const stamp=$('stamp')
   stamp.innerHTML='<small>'+hits.length+' of '+PICKS+' called</small>'+title
   stamp.classList.remove('show');void stamp.offsetWidth;stamp.classList.add('show')
  },700+PICKS*900)
 }
 function gauge(score){
  $('fill').style.strokeDashoffset=283*(1-score/100)
  $('needle').style.transform='rotate('+(-90+180*score/100)+'deg)'
  $('scoreNum').textContent=score
 }
 function finish(again){
  life.clean()
  globalThis.nightHold=false
  $('report').hidden=true
  document.body.classList.remove('morning')
  const keep=bets
  phase='day';bets=[];refreshPins()
  render()
  if(again){openBets();bets=keep.filter(n=>available().includes(n));drawChips();refreshPins()}
 }
 function loop(){
  cancelAnimationFrame(raf)
  raf=requestAnimationFrame(function tick(now){
   if(phase==='night')night(now)
   if(phase!=='day'){placePins();raf=requestAnimationFrame(tick)}
  })
 }
 $('bedtime').onclick=openBets
 $('cancelBets').onclick=closeBets
 $('sleep').onclick=()=>{sleep();loop()}
 $('fast').onclick=()=>{speed=FAST;$('fast').disabled=true}
 $('again').onclick=()=>finish(true)
 $('wake').onclick=()=>finish(false)
 return {get phase(){return phase},get ruined(){return Object.fromEntries(ruined)},get bets(){return bets.slice()}}
}
