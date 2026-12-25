import batToBat from '../music/bat-to-bat.mp3?url'
import jammer from '../music/jammer.mp3?url'
import {config} from './config'

// One looping track per aisle. Plain audio elements also work when the game is
// opened straight from disk, where Web Audio may not read media files.
const tracks=[batToBat,jammer].map(url=>{
 const audio=new Audio()
 audio.preload='auto'
 audio.loop=true
 audio.volume=0
 audio.src=url
 return audio
})
let current=null,level=0,muted=false,paused=false,bag=[],timer
const silent=()=>muted||paused||document.hidden

function sync(){
 for(const audio of tracks){
  if(audio===current&&level>0&&!silent()){
   // Refused before the first key press or click; retried on that gesture.
   if(audio.paused)audio.play().catch(()=>{})
  }else if(silent())audio.pause()
 }
 timer??=setInterval(fade,40)
}
function fade(){
 let moving=false
 for(const audio of tracks){
  const target=audio===current?level*config.musicVolume:0,gap=target-audio.volume
  if(Math.abs(gap)>.004){
   audio.volume=Math.min(1,Math.max(0,audio.volume+gap*.12))
   moving=true
  }else{
   audio.volume=target
   if(!target)audio.pause()
  }
 }
 if(!moving){clearInterval(timer);timer=undefined}
}

// Draw from a shuffled bag: random order, yet every track gets its turn.
export function stageMusic(volume=1){
 if(!bag.length){
  bag=[...tracks]
  for(let i=bag.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [bag[i],bag[j]]=[bag[j],bag[i]]
  }
 }
 const next=bag.pop()
 if(next!==current)next.currentTime=0
 current=next
 level=volume
 sync()
}
export function swellMusic(value=1){level=value;sync()}
// Sit under the result screens.
export function duckMusic(){level=.4;sync()}
export function pauseMusic(value){paused=value;sync()}
export function muteMusic(value){muted=value;sync()}
document.addEventListener('visibilitychange',sync)
for(const name of ['keydown','pointerdown','click'])addEventListener(name,sync)
