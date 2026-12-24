// A babbling voice for speech bubbles: one tiny sung blip per letter, made on the spot, while the
// text types itself out. Follows the sound button in the bar.
const voice=(()=>{
 // pitch in Hz, seconds per letter, loudness, and a low-pass for a mouth full of foam or pillow.
 const moods={
  calm:{pitch:235,step:.055,gain:1},
  ask:{pitch:250,step:.058,gain:1},
  cross:{pitch:300,step:.045,gain:1.2},
  happy:{pitch:330,step:.05,gain:1.1},
  sleepy:{pitch:165,step:.085,gain:.75,muffle:1100},
  foamy:{pitch:225,step:.06,gain:1.15,muffle:1300}
 }
 // The two tones that make a vowel sound like itself. Other letters borrow one.
 const vowels={a:[950,1500],e:[600,2300],i:[380,2800],o:[560,1050],u:[400,950]},order='aeiou'
 const hiss=new Set('sztkcfhxpq')
 const LOUD=1.9
 let context=null,noise=null,current=null,waiting=null
 const muted=()=>$('mute').getAttribute('aria-pressed')==='true'
 const still=matchMedia('(prefers-reduced-motion: reduce)')
 const letters=text=>[...text.normalize('NFD').toLowerCase()]

 function blip(ctx,out,c,t,pitch,length,gain){
  const [low,high]=vowels[c]||vowels[order[c.charCodeAt(0)*7%5]]
  const osc=ctx.createOscillator(),env=ctx.createGain()
  osc.type='sawtooth'
  osc.frequency.setValueAtTime(pitch*1.06,t);osc.frequency.exponentialRampToValueAtTime(pitch*.94,t+length)
  // Start silent: a source can begin a sample before its first volume step.
  env.gain.value=0;env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(gain,t+.007)
  env.gain.setValueAtTime(gain,t+length*.45);env.gain.linearRampToValueAtTime(0,t+length)
  for(const [f,q,g] of [[low,5,.6],[high,7,.35]]){
   const band=ctx.createBiquadFilter(),level=ctx.createGain()
   band.type='bandpass';band.frequency.value=f;band.Q.value=q;level.gain.value=g
   osc.connect(band).connect(level).connect(env)
  }
  // A soft hum underneath keeps it round and friendly.
  const hum=ctx.createOscillator(),soft=ctx.createGain()
  hum.type='triangle';hum.frequency.value=pitch;soft.gain.value=.16
  hum.connect(soft).connect(env);env.connect(out)
  for(const o of [osc,hum]){o.start(t);o.stop(t+length+.01)}
  if(hiss.has(c)){
   const puff=ctx.createBufferSource(),high=ctx.createBiquadFilter(),level=ctx.createGain()
   puff.buffer=noise?.sampleRate===ctx.sampleRate?noise:noise=grain(ctx);high.type='highpass';high.frequency.value=3200
   level.gain.value=0;level.gain.setValueAtTime(0,t);level.gain.linearRampToValueAtTime(.07*gain,t+.002);level.gain.linearRampToValueAtTime(0,t+.028)
   puff.connect(high).connect(level).connect(out);puff.start(t);puff.stop(t+.03)
  }
 }
 function grain(ctx){
  const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.05),ctx.sampleRate),d=b.getChannelData(0)
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
  return b
 }
 // Puts the whole line on the clock and returns when each letter starts.
 function line(ctx,out,text,mood,start){
  const m=moods[mood]||moods.calm,all=letters(text),times=[],question=/\?\s*$/.test(text)
  let t=0
  if(m.muffle&&out){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=m.muffle;f.connect(out);out=f}
  all.forEach((c,i)=>{
   times.push(t)
   if(/[a-z0-9]/.test(c)){
    // Bouncy pitch: a different note per letter, rising at the end of a question.
    const u=i/all.length,bounce=[0,2,-1,3,1,-2][(c.charCodeAt(0)+i)%6]
    const semis=bounce+(question?7*Math.max(0,(u-.65)/.35):-2*u)
    if(out)blip(ctx,out,c,start+t,m.pitch*2**(semis/12),Math.max(.06,m.step*1.25),.5*m.gain)
    t+=m.step
   }else t+=c===' '?m.step*.5:/[.,!?…]/.test(c)?m.step*2.2:0
  })
  return {times,length:t}
 }
 function hush(){
  if(!current)return
  cancelAnimationFrame(current.raf)
  if(current.out){
   const g=current.out.gain,out=current.out
   g.cancelScheduledValues(context.currentTime);g.setTargetAtTime(0,context.currentTime,.012)
   setTimeout(()=>out.disconnect(),120)
  }
  current=null
 }
 function sound(text,mood){
  if(!context||context.state!=='running'||muted()||document.hidden)return null
  const out=context.createGain();out.gain.value=LOUD;out.connect(context.destination)
  line(context,out,text,mood,context.currentTime+.02)
  return out
 }
 // Show the text in a bubble, letter by letter, and babble along.
 function say(el,text,mood='calm'){
  // Some browsers allow sound right away, for example on a site you play often.
  hush();waiting=null;open()
  const shown=document.createElement('span'),rest=document.createElement('span')
  rest.className='unsaid'
  el.replaceChildren(shown,rest);el.hidden=false
  const all=[...text],{times,length}=line(null,null,text,mood,0),begun=performance.now()
  const talk=current={el,out:null,raf:0}
  talk.out=sound(text,mood)
  // Browsers block sound until the first click or key press, so keep the line for then.
  if(!talk.out&&context?.state!=='running')waiting={el,text,mood}
  const type=now=>{
   const t=still.matches?Infinity:(now-begun)/1000
   let n=0
   while(n<all.length&&(times[n]??0)<=t)n++
   shown.textContent=all.slice(0,n).join('');rest.textContent=all.slice(n).join('')
   if(t<length&&current===talk)talk.raf=requestAnimationFrame(type)
  }
  type(begun)
 }
 function stop(el){
  if(waiting?.el===el)waiting=null
  if(current?.el===el)hush()
 }
 function open(){
  const Context=window.AudioContext||window.webkitAudioContext
  if(!context&&Context)context=new Context()
  return context
 }
 function wake(){
  if(!open()||context.state==='running')return
  context.resume().then(()=>{
   if(!waiting||waiting.el.hidden)return
   const {text,mood}=waiting;waiting=null
   const out=sound(text,mood)
   if(current)current.out=out
   else if(out)current={el:$('ask'),out,raf:0}
  }).catch(()=>{})
 }
 addEventListener('pointerdown',wake,true)
 addEventListener('keydown',wake,true)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()})
 $('mute').addEventListener('click',()=>{if(muted())silence()})
 // Cut the sound but let the text finish.
 function silence(){if(current?.out){current.out.disconnect();current.out=null}}
 return {say,stop,line,LOUD,get context(){return context},get talking(){return !!current?.out}}
})()
