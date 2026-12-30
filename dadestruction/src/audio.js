// Live game feedback. The first user gesture unlocks browser audio.
import {muteMusic,pauseMusic} from './music'

let ctx,master,noise,musicOff=false,paused=false
const button=document.querySelector('#sound')
function unlock(){
 if(!window.AudioContext||paused)return
 if(!ctx){
  ctx=new AudioContext()
  master=ctx.createGain()
  master.gain.value=.45
  const compressor=ctx.createDynamicsCompressor()
  compressor.threshold.value=-14
  compressor.ratio.value=5
  master.connect(compressor).connect(ctx.destination)
  noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
  const samples=noise.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 }
 if(ctx.state==='suspended')ctx.resume().catch(()=>{})
}
for(const name of ['keydown','pointerdown'])window.addEventListener(name,unlock,{capture:true})
// The speaker button silences the background music only; effects keep playing.
button.onclick=()=>{
 musicOff=!musicOff
 button.setAttribute('aria-pressed',String(!musicOff))
 muteMusic(musicOff)
 button.blur()
}
// Browsers keep audio locked until the first click or key press.
export async function audioReady(){
 unlock()
 if(!ctx)return true
 if(ctx.state!=='running')await new Promise(done=>{
  ctx.addEventListener('statechange',done,{once:true})
  setTimeout(done,200)
 })
 return ctx.state==='running'
}
export function pauseAudio(value){
 paused=value
 pauseMusic(value)
 if(value)ctx?.suspend().catch(()=>{})
 else unlock()
}
// Sounds made while audio is locked are dropped; queued, they would all play at once.
const audible=()=>ctx?.state==='running'&&!paused
function voice(kind,freq,end,seconds,gain,pan=0,delay=0){
 if(!audible())return
 const start=ctx.currentTime+delay,stop=start+seconds
 const envelope=ctx.createGain(),stereo=ctx.createStereoPanner()
 stereo.pan.value=pan
 envelope.gain.setValueAtTime(.0001,start)
 envelope.gain.exponentialRampToValueAtTime(gain,start+.004)
 envelope.gain.exponentialRampToValueAtTime(.0001,stop)
 envelope.connect(stereo).connect(master)
 const burst=kind==='noise'
 const source=burst?ctx.createBufferSource():ctx.createOscillator()
 let filter=source
 if(burst){
  source.buffer=noise
  filter=ctx.createBiquadFilter()
  filter.type='bandpass'
  filter.Q.value=.74
  source.connect(filter)
 }else source.type=kind
 filter.frequency.setValueAtTime(freq,start)
 filter.frequency.exponentialRampToValueAtTime(end,stop)
 filter.connect(envelope)
 source.start(start,burst?Math.random()*.28:0)
 source.stop(stop)
}
export function impact(type,side,row,streak){
 if(!audible())return
 const pan=side*.52,pitch=(.92+Math.random()*.14)*(1+row*.06)
 const scale=Math.min(1.32,1+streak*.004)
 voice('triangle',190*pitch,54,.098,.49,pan)
 voice('noise',1500*pitch,430,.097,.48,pan)
 if(type==='food'){
  voice('noise',4200*pitch,690,.115,.22,pan,.019)
 }else if(type==='toys'){
  voice('sine',710*pitch,285,.14,.24,pan,.009)
  voice('triangle',935*pitch,610,.068,.14,pan,.061)
 }else if(type==='bakery'){
  voice('noise',900*pitch,240,.17,.3,pan,.012)
  voice('noise',3100*pitch,1300,.07,.16,pan,.035)
 }else if(type==='games'){
  // Chiptune arpeggio over the crunch.
  ;[523,784,1047].forEach((f,i)=>voice('square',f*pitch,f*pitch,.055,.07,pan,.01+i*.042))
 }else if(type==='coffee'){
  // Ceramic clink, then beans scattering.
  voice('sine',2100*pitch,1900,.09,.14,pan,.006)
  voice('sine',3150*pitch,2900,.06,.08,pan,.03)
  voice('noise',2400*pitch,800,.13,.24,pan,.028)
 }else if(type==='sugar'){
  // A soft poof and a fine hiss of grains.
  voice('noise',1100*pitch,300,.14,.27,pan,.008)
  voice('noise',6200*pitch,3400,.2,.15,pan,.03)
 }else if(type==='tech'){
  voice('square',890*pitch,83,.16,.078,pan)
  voice('noise',5600,1100,.2,.39,pan,.04)
 }else{
  voice('noise',6800,1500,.44,.55,pan)
  for(let i=0;i<7;i++){
   const f=1300+Math.random()*3600
   voice('sine',f,f*.86,.21,.067,pan*(1-i*.19),i*.029)
  }
 }
 if(streak%10===0)voice('sine',1320*scale,1760*scale,.22,.105)
}
// A display pane bursts: sharp crack, bright spray, then shards on the floor.
export function swooshSound(side){
 voice('noise',500,4200,.14,1.5,side*.25)
 voice('noise',3800,700,.22,1.15,side*.6,.07)
 // A low rush under the air, so small phone speakers carry the weight.
 voice('noise',900,1800,.18,1,side*.3,.02)
 voice('triangle',520,150,.16,.4,side*.35)
}
// A bright chime as each star lands, one step higher every time. The fifth adds a sparkle.
export function starSound(i,delay){
 const note=[784,988,1175,1319,1568][i]
 voice('triangle',note,note,.28,.26,0,delay)
 voice('sine',note*2,note*2,.4,.12,0,delay)
 voice('noise',7000,5200,.07,.1,0,delay)
 if(i===4)[2093,2637,3136].forEach((f,k)=>voice('sine',f,f,.3,.09,0,delay+.09+k*.07))
}
// Each unlocked bat has its own voice on top of the crash.
export function batSound(id,side,streak){
 const pan=side*.4
 if(id==='pan'){
  voice('triangle',890,860,.22,.22,pan)
  voice('sine',1340,1300,.3,.12,pan)
 }else if(id==='spoon'){
  voice('sine',1650,1500,.09,.1,pan)
  voice('noise',5200,2600,.12,.13,pan,.012)
 }else if(id==='chopsticks'){
  // Two quick wooden clicks, one for each stick.
  voice('triangle',2100,1700,.04,.16,pan)
  voice('triangle',2500,2000,.04,.14,pan,.045)
 }else if(id==='baguette'){
  voice('noise',2600,900,.07,.3,pan)
 }else if(id==='chicken'&&streak%4===1){
  voice('sawtooth',700,1500,.09,.12,pan)
  voice('sawtooth',1500,620,.16,.11,pan,.08)
 }
}
export function flingSound(){
 voice('sine',190,55,.2,.6)
 voice('triangle',300,1100,.3,.2,0,.05)
}
export function glassSound(side){
 const pan=side*.5
 voice('noise',3600,2100,.045,.6,pan)
 voice('noise',7600,4200,.3,.42,pan,.012)
 for(let i=0;i<6;i++){
  const f=2300+Math.random()*3900
  voice('sine',f,f*.97,.12+Math.random()*.16,.075,pan*(1-i*.15),.03+i*.034+Math.random()*.02)
 }
 for(let i=0;i<4;i++){
  const f=3800+Math.random()*2600
  voice('triangle',f,f*.9,.07,.05,pan*(.6-i*.3),.3+i*.07+Math.random()*.04)
 }
}
// Every title letter lands with a thud and its own bell note. DAD really is
// D, A, D; the rest climbs a D major pentatonic scale.
const SPELL=[146.8,220,293.7,293.7,329.6,370,440,493.9,587.3,659.3,740,880,1174.7]
export function letterSound(i,count){
 const heavy=i<3,last=i===count-1,pan=-.6+.8*i/count,note=SPELL[i%SPELL.length]
 voice('sine',heavy?180:230,heavy?36:60,heavy?.26:.14,heavy?.8:.5,pan)
 voice('noise',heavy?900:1700+i*90,170,heavy?.16:.08,heavy?.6:.36,pan)
 voice('triangle',note,note,heavy||last?.6:.3,heavy?.42:.34,pan)
 voice('sine',note*2,note*2,heavy||last?.45:.22,.16,pan)
 voice('sine',note*4,note*4,.09,.07,pan)
 if(last)voice('triangle',587.3,587.3,.6,.22,pan)
}
// The subtitle: a rubber stamp, then loose shards.
export function stampSound(){
 voice('noise',2600,190,.2,.85,-.3)
 voice('sine',135,30,.42,.95,-.3)
 voice('triangle',420,95,.12,.4,-.3)
 for(let i=0;i<5;i++)voice('sine',2100+i*520,1900+i*500,.16,.05,-.5+i*.2,.12+i*.045)
}
// The opening blast: a sharp crack, a deep boom, a long rumble and falling debris.
let grit
export function explosionSound(){
 if(!audible())return
 const start=ctx.currentTime,stop=start+2.4
 // Rumble: noise driven into distortion while the filter closes.
 const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),drive=ctx.createWaveShaper(),level=ctx.createGain()
 source.buffer=noise
 source.loop=true
 filter.type='lowpass'
 filter.Q.value=.9
 filter.frequency.setValueAtTime(6500,start)
 filter.frequency.exponentialRampToValueAtTime(700,start+.22)
 filter.frequency.exponentialRampToValueAtTime(240,start+1.1)
 filter.frequency.exponentialRampToValueAtTime(75,stop)
 grit??=Float32Array.from({length:513},(_,i)=>Math.tanh((i/256-1)*4))
 drive.curve=grit
 level.gain.setValueAtTime(.0001,start)
 level.gain.exponentialRampToValueAtTime(.62,start+.012)
 level.gain.exponentialRampToValueAtTime(.6,start+.35)
 level.gain.exponentialRampToValueAtTime(.3,start+1.2)
 level.gain.exponentialRampToValueAtTime(.0001,stop)
 source.connect(filter).connect(drive).connect(level).connect(master)
 source.start(start)
 source.stop(stop)
 voice('noise',5200,900,.13,.5)
 voice('sine',125,30,1.5,.75)
 // A second, deeper thump rolls in just behind the first.
 voice('sine',82,24,2.1,.7,0,.09)
 voice('noise',420,60,.9,.7,0,.07)
 // A higher layer, so small speakers carry the boom too.
 voice('triangle',240,48,.6,.4)
 for(let i=0;i<12;i++){
  const pan=Math.random()*1.6-.8,late=.35+i*.1+Math.random()*.08,soft=1-i/14
  voice('noise',900+Math.random()*2200,300,.07,.22*soft,pan,late)
  voice('triangle',220+Math.random()*260,110,.06,.12*soft,pan,late)
 }
}
// Dad thuds, the girl bounces, the cat meows.
export function landSound(i){
 const pan=[.25,.6,.6][i]
 if(i===2){
  voice('triangle',260,620,.12,.28,pan)
  voice('sawtooth',620,980,.13,.07,pan,.09)
  voice('sawtooth',980,430,.26,.08,pan,.21)
  return
 }
 voice('sine',i?210:120,i?70:28,i?.2:.45,i?.55:.95,pan)
 voice('noise',i?1300:760,i?260:90,i?.13:.3,i?.4:.8,pan)
 if(i)voice('triangle',330,760,.13,.2,pan,.05)
}
export function cueSound(event){
 switch(event){
  case 'collect':
   voice('sine',630,1450,.23,.26)
   voice('sine',1400,1950,.23,.135,0,.095)
   break
  case 'whoosh':
   voice('noise',5200,500,.36,.5,.3)
   break
  case 'shine':
   ;[1319,1760,2217,2637].forEach((f,i)=>voice('sine',f,f,.3,.11,-.4+i*.1,i*.06))
   break
  case 'gold':
   ;[784,988,1175,1568].forEach((f,i)=>voice('square',f,f,.13,.1,0,i*.07))
   voice('sine',3136,3136,.5,.12,0,.28)
   break
  case 'cat':
   voice('triangle',480,1450,.18,.34)
   voice('sawtooth',870,240,.36,.065,0,.115)
   break
  case 'giant':
   // A rising swell that lands on a heavy stomp.
   voice('sawtooth',55,220,.45,.16)
   voice('triangle',110,520,.45,.3)
   voice('sine',150,30,.5,.8,0,.42)
   voice('noise',1400,90,.35,.6,0,.42)
   break
  case 'double':
   voice('noise',490,3800,.36,.65)
   voice('triangle',150,880,.32,.44,-.55)
   voice('triangle',165,990,.32,.44,.55,.065)
   break
  case 'start':
   voice('noise',420,5500,.47,.64)
   voice('triangle',230,1300,.33,.35)
   break
  case 'boost':
   voice('noise',900,6400,.65,.71)
   voice('sawtooth',80,450,.48,.087)
   break
  case 'penalty':
   voice('square',255,93,.36,.145)
   voice('triangle',175,72,.32,.4,0,.095)
   break
  case 'finish':
   voice('noise',2150,620,.12,.65)
   for(const f of [1170,1784,2710])voice('sine',f,f,.85,.14,0,.09)
   break
 }
}

export function pileSound(layer,delay){
 const f=[390,470,550,655,755,880,990,1175][layer]
 voice('noise',680,95,.18,.51,0,delay)
 voice('sine',160,48,.21,.45,0,delay)
 voice('triangle',f*.8,f,.13,.23,0,delay+.04)
 voice('sine',f*2,f*2,.39,.16,0,delay+.085)
}

// Light clatter for a product tumbling onto the final heap.
export function dropSound(pan,delay){
 const pitch=.75+Math.random()*.6
 voice('noise',1700*pitch,420,.06,.13,pan,delay)
 voice('triangle',300*pitch,120,.07,.12,pan,delay)
}
