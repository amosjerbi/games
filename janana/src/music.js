// Background music. The button also mutes the bubble voices in voice.js. Browsers block sound until the player interacts, so the loop
// starts on the first click or key press. The mute choice is remembered.
;(()=>{
 const track=new Audio('music/sweet-surprise-v2.mp3')
 track.loop=true
 track.volume=.45
 const key='neko-bot-muted'
 let started=false
 const button=$('mute')
 const icons={
  on:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/></svg>',
  off:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/></svg>'
 }
 function show(){
  const muted=track.muted
  button.innerHTML=muted?icons.off:icons.on
  button.setAttribute('aria-pressed',muted)
  button.setAttribute('aria-label',muted?'Unmute sound':'Mute sound')
  button.title=muted?'Unmute sound':'Mute sound'
 }
 function play(){
  if(document.hidden||track.muted)return
  track.play().catch(()=>{})
 }
 function start(){
  if(started)return
  started=true
  play()
  removeEventListener('pointerdown',start,true)
  removeEventListener('keydown',start,true)
 }
 // Storage can be blocked, for example in an embedded page.
 try{track.muted=localStorage.getItem(key)==='1'}catch{}
 show()
 addEventListener('pointerdown',start,true)
 addEventListener('keydown',start,true)
 button.onclick=()=>{
  track.muted=!track.muted
  try{localStorage.setItem(key,track.muted?'1':'0')}catch{}
  show()
  if(track.muted)track.pause()
  else{started=true;play()}
  // Keep Space and Enter for the game, not for this button.
  button.blur()
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)track.pause()
  else if(started)play()
 })
})()
