// Sound effects, synthesized with Web Audio so there are no files to load.
// createSfx(context) is the instrument: it also renders offline for testing.
// globalThis.sfx is the game's copy. It wakes on the first tap or key press and
// follows the mute button in music.js.
function createSfx(ctx){
 const limiter=ctx.createDynamicsCompressor()
 limiter.threshold.value=-10;limiter.ratio.value=10;limiter.attack.value=.002;limiter.release.value=.16
 const out=ctx.createGain()
 out.gain.value=1.7
 // Round off whatever slips past the limiter, so big smashes never crackle.
 const soften=ctx.createWaveShaper()
 soften.curve=Float32Array.from({length:1025},(_,i)=>{const x=i/512-1,a=Math.abs(x);return a<.5?x:Math.sign(x)*(.5+.4*Math.tanh((a-.5)/.4))})
 out.connect(limiter);limiter.connect(soften);soften.connect(ctx.destination)
 const R=(a,b)=>a+(b-a)*Math.random()
 const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=2*Math.random()-1

 // Building blocks. Every time is in seconds from now.
 function envelope(at,length,gain,attack=.002){
  const g=ctx.createGain(),t=ctx.currentTime+at
  g.gain.setValueAtTime(.0001,t)
  g.gain.exponentialRampToValueAtTime(gain,t+attack)
  g.gain.exponentialRampToValueAtTime(.0001,t+attack+length)
  g.connect(out)
  return g
 }
 function tone(at,type,from,to,length,gain,attack){
  const o=ctx.createOscillator(),t=ctx.currentTime+at
  o.type=type
  o.frequency.setValueAtTime(from,t)
  if(to!==from)o.frequency.exponentialRampToValueAtTime(to,t+length)
  o.connect(envelope(at,length,gain,attack))
  o.start(t);o.stop(t+length+.05)
  return o
 }
 function hiss(at,filter,from,to,q,length,gain,attack){
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),t=ctx.currentTime+at
  s.buffer=noise;s.loop=true
  f.type=filter;f.Q.value=q
  f.frequency.setValueAtTime(from,t)
  if(to!==from)f.frequency.exponentialRampToValueAtTime(to,t+length)
  s.connect(f);f.connect(envelope(at,length,gain,attack))
  s.start(t,R(0,1.5));s.stop(t+length+.05)
 }
 const thud=(at,f=110,gain=.7)=>{tone(at,'sine',f*1.6,f*.55,.17,gain);hiss(at,'lowpass',700,180,.6,.09,gain*.6)}
 const knock=(at,gain=.4)=>{tone(at,'triangle',R(240,420),R(120,170),.06,gain);hiss(at,'bandpass',R(900,1700),700,2.5,.05,gain)}
 const shard=(at,gain=.1)=>tone(at,'sine',R(2300,6200),R(2200,6000),R(.08,.32),gain,.001)
 const pop=(at,f=700,gain=.2)=>tone(at,'sine',f,f*1.7,.06,gain)

 // Materials.
 const wood=(at=0,n=4)=>{thud(at,120,.6);hiss(at,'bandpass',1500,600,1.4,.11,.6);for(let i=0;i<n;i++)knock(at+.06+i*R(.05,.085),.42-.06*i)}
 const crack=(at=0)=>{for(let i=0;i<4;i++)hiss(at+i*R(.012,.024),'bandpass',R(1800,3400),900,2.5,.035,.4);thud(at+.05,95,.55)}
 const glass=(at=0,n=11)=>{hiss(at,'highpass',3200,5200,.7,.13,.38);for(let i=0;i<n;i++)shard(at+R(0,.4),R(.05,.13))}
 const metal=(at=0,f=310,gain=.22)=>{hiss(at,'bandpass',2600,1500,1,.05,.4);for(const [m,g] of [[1,1],[1.51,.7],[2.32,.55],[3.17,.4],[4.43,.25]])tone(at,'triangle',f*m,f*m*.995,.55/Math.sqrt(m),gain*g,.001)}
 const cloth=(at=0,gain=.6)=>{hiss(at,'lowpass',900,220,.5,.2,gain,.012);tone(at,'sine',130,62,.14,gain*.6)}
 const spring=(at=0,f=190)=>{
  const o=tone(at,'triangle',f,f*1.9,.5,.24),l=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+at
  l.frequency.setValueAtTime(26,t);l.frequency.linearRampToValueAtTime(11,t+.5);g.gain.value=f*.32
  l.connect(g);g.connect(o.frequency);l.start(t);l.stop(t+.6)
 }
 const splash=(at=0)=>{hiss(at,'bandpass',500,2100,.7,.5,.7,.03);hiss(at+.12,'lowpass',1500,320,.6,.85,.4,.05);for(let i=0;i<8;i++)pop(at+.15+R(0,.7),R(320,900),R(.05,.14))}
 const ceramic=(at=0)=>{thud(at,170,.4);for(let i=0;i<7;i++)tone(at+R(0,.16),'triangle',R(900,2300),R(850,2200),R(.05,.13),R(.09,.2),.001)}
 const rip=(at=0)=>{for(let i=0;i<9;i++)hiss(at+i*.028,'bandpass',R(1300,2300)+i*190,2400+i*160,1.1,.05,.75)}
 const rustle=(at=0)=>{for(let i=0;i<6;i++)hiss(at+i*R(.04,.07),'highpass',R(2400,4200),3600,.6,.06,.2,.01)}
 const plastic=(at=0)=>{for(let i=0;i<5;i++){const t=at+i*R(.05,.09);tone(t,'square',R(420,900),R(300,500),.035,.1);hiss(t,'bandpass',R(2000,3000),1800,3,.03,.3)}}
 const zap=(at=0,length=.3)=>{tone(at,'sawtooth',118,64,length,.24);hiss(at,'bandpass',4200,1300,1,length,.38)}
 const coin=(at,gain=.12)=>{tone(at,'square',988,988,.055,gain*.6,.001);tone(at+.055,'square',1319,1319,.2,gain*.6,.001);tone(at+.055,'sine',2637,2637,.24,gain,.001)}

 const objects={
  Fridge(){thud(0,85,.9);metal(.02,210,.24);glass(.16,8);for(let i=0;i<5;i++)thud(.24+i*.09,R(130,210),.3)},
  Stove(){metal(0,270,.28);thud(0,100,.7);metal(.17,560,.2);metal(.36,690,.12)},
  Table(){wood();for(let i=0;i<4;i++)thud(.2+i*.1,R(170,250),.25)},
  Cabinet(){crack();wood(.05);glass(.1,13)},
  'Shoe bench'(){wood();thud(.24,200,.3);thud(.33,230,.25)},
  'Coat rack'(){wood(0,2);cloth(.16,.45);knock(.3)},
  'Litter box'(){pop(0,240,.3);tone(.06,'sine',420,130,.12,.4);hiss(.1,'lowpass',2600,900,.6,.13,.2)},
  Sofa(level){
   cloth(0,1.1);rustle(.05)
   if(level>1){spring(.06,170);spring(.15,215);spring(.25,255);cloth(.2,.5)}
   if(level>2){crack(.02);wood(.12);thud(.36,75,.8)}
  },
  Chair(){wood();cloth(.05,.4)},
  Bed(){cloth(0,.8);spring(.05,150);spring(.17,185);cloth(.24,.5)},
  Desk(){wood(0,3);plastic(.1);zap(.2,.22)},
  'TV stand'(){plastic();thud(0,110,.7);zap(.12,.34)},
  Shelf(){wood(0,3);ceramic(.14);plastic(.24)},
  Box(){rip();cloth(.06,.4)},
  Slippers(){cloth(0,.4);cloth(.13,.35)},
  Window(){thud(0,140,.4);glass(0,20)},
  Print(){knock(0,.5);glass(.05,10)},
  Rug(){rip();cloth(.12,.4)},
  Palm(){ceramic();rustle(.04);cloth(.12,.4)},
  Bathtub(){thud(0,90,.5);splash(.04)},
  Sink(){ceramic();splash(.08)},
  Washbasin(){ceramic();splash(.08)},
  Stool(){wood(0,3)},
  Clock(){glass(0,7);spring(.05,320);metal(.12,900,.1)},
  Pendant(){metal(0,380,.2);glass(.04,14)}
 }

 // The vacuum's motor runs on. Each call keeps it alive for a moment, so it fades by
 // itself when the night is paused, the tab is hidden or the bot leaves the room.
 let engine=null
 function motor(level,speed=1){
  if(!engine){
   if(!level)return
   const g=ctx.createGain(),f=ctx.createBiquadFilter(),s=ctx.createBufferSource(),o=ctx.createOscillator(),og=ctx.createGain()
   g.gain.value=0;f.type='bandpass';f.Q.value=.8;s.buffer=noise;s.loop=true;o.type='sawtooth';og.gain.value=.16
   s.connect(f);f.connect(g);o.connect(og);og.connect(g);g.connect(out)
   s.start();o.start()
   engine={g,f,o}
  }
  const t=ctx.currentTime,{g,f,o}=engine
  g.gain.cancelScheduledValues(t)
  g.gain.setTargetAtTime(level,t,.08)
  g.gain.setTargetAtTime(0,t+.3,.06)
  f.frequency.setTargetAtTime(620+520*speed,t,.1)
  o.frequency.setTargetAtTime(58+62*speed,t,.1)
 }

 return {
  motor,
  smash(name,level=1){(objects[name]||wood)(level);coin(.3)},
  // The dying lamp buzzes along with its flicker.
  lamp(){for(const at of [.02,.15,.31,.5])zap(at,.07);tone(.53,'sine',1400,190,.4,.16)},
  // Body contact with the vacuum: a hollow plastic bonk.
  bonk(){thud(0,150,1);metal(0,430,.22);tone(.02,'square',210,120,.09,.14);plastic(.06)},
  spotted(){for(const at of [0,.13,.26])tone(at,'square',at===.13?1175:1568,at===.13?1175:1568,.09,.24);tone(.38,'sawtooth',150,620,.5,.2,.05)},
  annoyed(){for(let i=0;i<3;i++)tone(.45+i*.12,'sawtooth',230-i*38,190-i*38,.1,.24)},
  slowed(){tone(.5,'triangle',720,150,.6,.24);tone(.55,'square',360,75,.55,.05)},
  fixed(near=true){const g=near?.3:.1;[523,659,784].forEach((f,i)=>tone(i*.075,'triangle',f,f,.14,g))},
  door(){hiss(0,'bandpass',420,900,4,.26,.45,.05);tone(0,'sawtooth',95,170,.22,.09,.04);thud(.36,120,.4)},
  land(){thud(0,120,.4);cloth(.01,.35)},
  pick(){pop(0,560,.45);pop(.05,840,.3)},
  // Receipt: a tick for each step of the count, rising as it goes, then a till for each room.
  tick(progress){tone(0,'square',900+900*progress,900+900*progress,.045,.5,.001);hiss(0,'bandpass',3400,2600,1.2,.025,.7,.001)},
  row(){knock(0,.3);coin(.02,.16)},
  total(){knock(0,.5);[1047,1319,1568,2093].forEach((f,i)=>{tone(.05+i*.06,'triangle',f,f,.7,.26,.001);tone(.05+i*.06,'sine',f*2.01,f*2.01,.4,.05,.001)});for(let i=0;i<6;i++)shard(.3+i*.05,.05)},
  shutter(){hiss(0,'bandpass',3000,1900,1.4,.04,1);hiss(.075,'bandpass',2200,1300,1.4,.06,.9)}
 }
}

globalThis.sfx=(()=>{
 let ctx=null,kit=null,muted=false
 function wake(){
  if(muted)return
  try{
   if(!ctx){
    // Play alongside the music even when an iPhone's silent switch is on.
    if(navigator.audioSession)navigator.audioSession.type='playback'
    ctx=new (window.AudioContext||window.webkitAudioContext)()
    kit=createSfx(ctx)
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
  }catch{ctx=kit=null}
 }
 addEventListener('pointerdown',wake,true)
 addEventListener('pointerup',wake,true)
 addEventListener('keydown',wake,true)
 document.addEventListener('visibilitychange',()=>{
  if(!ctx)return
  if(document.hidden)ctx.suspend().catch(()=>{})
  else if(!muted)ctx.resume().catch(()=>{})
 })
 const silent=()=>muted||!kit||ctx.state!=='running'||document.hidden
 return new Proxy({},{get(_,name){
  if(name==='setMuted')return value=>{
   const before=muted
   muted=value
   if(muted)ctx?.suspend().catch(()=>{})
   else if(before)wake()
  }
  // A sound must never be able to break the game.
  return (...args)=>{if(!silent())try{kit[name](...args)}catch(error){console.warn('sfx',name,error)}}
 }})
})()
