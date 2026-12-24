// Girl and Kid can pester Dad while he works. He answers with excuses, and the clock at the bottom
// fills with red. Once it is full he gives up on the task.
function createAnnoyance({player,room,say,patrol=()=>false,poked=()=>{}}){
 const NEAR=.05,POKE=.13,CALM=.035
 const kids=['girl','kid']
 const excuses={
  watch:['Not now, kiddo.','Where did that cat go?','Hey! That tickles!','Go play, I’m on cat watch.'],
  work:['I have to finish this work!','Not now, I’m in a meeting.','This is due today!'],
  laundry:['I must finish the laundry.','No clean socks if I stop now!','Wait, these need folding.'],
  nap:['Zzz… five more minutes…','Dad needs his sleep…','Is it morning? No? Goodnight.'],
  dishes:['I have to wash these dishes!','My hands are all soapy!','These plates won’t wash themselves.'],
  cook:['I have to cook dinner!','Careful, the pan is hot!','If I stop now, it burns.'],
  mop:['I have to mop this floor!','Don’t step there, it’s wet!','Let me finish this spot.'],
  bath:['I’m in the bath! Privacy!','I have to wash first.','Can a man take a bath?'],
  teeth:['Mmf! Bruffing my teef!','I haff to finiff thif!','Two full minutef!'],
  tv:['Shh, this is the best part!','I have to see how it ends.','After this episode!'],
  water:['The palm needs its water!','I have to do this now.','Plants can’t wait!']
 }
 const cross=['I said not now!','You’re really pushing it…','Please! I must finish this!','Stop. Poking. Me.','I’m losing my patience!']
 const pick=(list,not)=>{const free=list.filter(x=>x!==not);return free[Math.floor(Math.random()*free.length)]}
 let level=0,won=0,wait=0,talk=0,line='',next=0,was=false,told=false,drawn=''
 const others=new Map()
 const bounds=new T.Box3(),spot=new T.Vector3()
 // During a round he is pestered while on patrol instead of during a task.
 const job=()=>{
  if(!family.has('dad'))return null
  if(patrol())return family.room('dad')===room()?{def:{key:'watch'}}:null
  const c=family.chore('dad')
  return c?.on&&c.room===room()?c:null
 }
 // Close to him, or right beside the furniture he is in.
 function near(who,c){
  if(!family.has(who))return false
  const at=family.position(who),d=Math.hypot(at.x-family.position('dad').x,at.z-family.position('dad').z)
  if(d<2)return true
  if(d>3.6||!c.def.item||!c.place)return false
  bounds.setFromObject(items[c.def.item].group)
  return bounds.distanceToPoint(spot.copy(at).setY(clamp(at.y,bounds.min.y,bounds.max.y)))<.9
 }
 function speak(text,mood,time=3.2){line=text;talk=time;voice.say($('excuse'),text,mood)}
 const hide=()=>{$('excuse').hidden=true;voice.stop($('excuse'))}
 // How he sounds: half asleep, foam in his mouth, or fed up.
 const mood=c=>c.def.asleep?'sleepy':c.def.key==='teeth'?'foamy':level>.5?'cross':'calm'
 function excuse(c){speak(pick(level>.5?cross:excuses[c.def.key]||cross,line),mood(c));next=4.6}

 // ---- The clock, drawn pixel by pixel ----
 const W=47,H=38,CX=23,CY=16,ink=$('annoyClock').getContext('2d')
 const font={A:['.##.','#..#','####','#..#','#..#'],n:['....','###.','#..#','#..#','#..#'],o:['....','.##.','#..#','#..#','.##.'],
  y:['....','#..#','#..#','.###','...#','.##.'],e:['....','.##.','#.##','##..','.###'],d:['...#','.###','#..#','#..#','.###']}
 // A small alarm clock with two red bells, standing behind a cream name plate.
 function paintClock(){
  const steps=Math.round(level*60),key=steps+(won?'w':'')
  if(key===drawn)return
  drawn=key
  const grid=Array.from({length:H},()=>Array(W).fill(null))
  const dot=(x,y,c)=>{if(grid[y]&&x>=0&&x<W)grid[y][x]=c}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   for(const s of [-1,1]){
    // Each bell is a dome tilted outward.
    const u=(x-CX-9*s),v=y-6.5,along=u*s*.6-v*.8,across=u*s*.8+v*.6
    if(along>-1.2&&Math.hypot(along*.95,across)<5.2)dot(x,y,along<.1?'#a62f35':across*s<-1.5&&along>1.4?'#ff9a80':'#d14740')
   }
   if(Math.abs(x-CX)<1.5&&y>1&&y<6)dot(x,y,'#b98236')
   if(Math.abs(x-CX)<3&&y>0&&y<3)dot(x,y,y<2?'#ffe28a':'#e0a640')
   const rim=Math.hypot(x-CX,y-CY)
   if(rim<11.6){
    // Gold rim, lit from the top left.
    const lit=(CX-x+CY-y)/rim
    dot(x,y,rim>10.4?lit>.5?'#f7c95c':'#b98236':lit>.9?'#fff3c0':lit>-.4?'#f7c95c':'#e0a640')
   }
   if(rim<9.2){
    const turn=(Math.atan2(x-CX,CY-y)/(2*Math.PI)+1)%1*60,red=steps>=60||turn<steps&&(x>=CX||steps>30)
    dot(x,y,red?steps<60&&turn>steps-2.2&&rim>2?'#f0785c':'#d14740':'#fbf2ab')
   }
  }
  for(let i=0;i<12;i++)dot(CX+Math.round(7.4*Math.sin(i*Math.PI/6)),CY-Math.round(7.4*Math.cos(i*Math.PI/6)),'#342949')
  dot(CX,CY,'#342949')
  for(let y=27;y<37;y++)for(let x=1;x<W-1;x++){
   if((y===27||y===36)&&(x<3||x>W-4)||(y===28||y===35)&&(x<2||x>W-3))continue
   dot(x,y,y===36?'#e6c48f':'#fffae9')
  }
  let x=6
  for(const letter of 'Annoyed'){font[letter].forEach((row,j)=>[...row].forEach((c,i)=>{if(c==='#')dot(x+i,29+j,'#342949')}));x+=5}
  // A dark line around everything, so it stands out on any floor.
  ink.clearRect(0,0,W,H)
  const paint=(x,y,c)=>{ink.fillStyle=c;ink.fillRect(x,y,1,1)}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   // The row above the plate separates it from the clock.
   if(grid[y][x])paint(x,y,y===26?'#342949':grid[y][x])
   else if([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>grid[y+b]?.[x+a]))paint(x,y,'#342949')
  }
  $('annoy').setAttribute('aria-label','Annoy Dad. '+Math.round(level*100)+'% annoyed')
 }

 function giveUp(){
  level=1;won=3
  if(patrol()){
   poked(true)
   family.act(player(),'Cheering')
   speak('All right, all right! You have my attention!','happy',3.4)
   return
  }
  const task=family.chore('dad').def.label
  family.quit('dad')
  family.act('dad','Skeletons_Taunt_Longer')
  family.act(player(),'Cheering')
  speak('Fine, you win! I’m stopping!','happy',3.4)
  say('Dad gave up · '+task)
 }
 function step(dt){
  const who=player(),c=job(),mine=kids.includes(who)
  wait-=dt;next-=dt
  if(won){won=Math.max(0,won-dt);if(!won)level=0}
  else if(!c)level=0
  else{
   const close=mine&&near(who,c)
   if(close){
    if(!was||next<=0)excuse(c)
    level+=NEAR*dt
   }else level=Math.max(0,level-CALM*dt)
   was=close
   // The other children only get told off when they wander over.
   let beside=close?who:null
   for(const k of kids)if(k!==who){
    const by=near(k,c),last=others.get(k)||{by:false,t:0}
    last.t-=dt
    if(by&&!last.by&&last.t<=0&&talk<=0){excuse(c);last.t=15}
    last.by=by;others.set(k,last)
    if(by&&talk>0)beside??=k
   }
   family.glance('dad',beside&&!c.def.asleep?family.position(beside):null,level)
   if(level>=1)giveUp()
  }
  if(!c)was=false
  const show=mine&&(!!c||won>0)
  if($('annoy').hidden===show){
   $('annoy').hidden=!show
   document.body.classList.toggle('annoying',show)
   if(show&&!told){told=true;say(patrol()?'Poke Dad so the cat can work! Space or tap the clock':'Annoy Dad until he stops! Press Space or tap the clock')}
  }
  if(show){paintClock();$('annoy').classList.toggle('full',won>0)}
  if(talk>0&&(talk-=dt)<=0||talk>0&&!family.has('dad')){talk=0;hide()}
 }
 // One poke: a silly move in his face.
 function poke(){
  const c=job()
  if(!c||won||wait>0||!near(player(),c))return
  wait=.95
  family.act(player(),pick(['Waving','Cheering','Jump_Full_Short','Melee_Unarmed_Attack_Kick','Skeletons_Taunt']),family.position('dad'),1.1)
  level=Math.min(1,level+POKE);excuse(c);poked(false)
 }
 function reset(){level=won=talk=wait=next=0;was=told=false;others.clear();hide();$('annoy').hidden=true;document.body.classList.remove('annoying')}
 return {step,poke,reset,job,near:()=>{const c=job();return !!c&&near(player(),c)},get done(){return won>0},get level(){return level},get talking(){return talk>0}}
}
