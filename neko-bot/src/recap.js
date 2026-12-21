// End of the night: the receipt, with snapshots of the cat's selfies in front of each wrecked room.
// Tap a snapshot for a full-screen, swipeable gallery; close it to return to the receipt.
// One animation loop owns the total.
function createRecap({rooms,damage,prices,cash,load,setMode}){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const receipt=$('receipt')
 let records=[],elapsed=0,previous=0,frame=0,phase=''
 const clamp01=n=>Math.min(1,Math.max(0,n))
 const ease=n=>1-(1-clamp01(n))**3
 function stop(){
  cancelAnimationFrame(frame)
  phase=''
 }
 function schedule(){
  cancelAnimationFrame(frame)
  previous=performance.now()
  frame=requestAnimationFrame(tick)
 }
 function tick(now){
  const delta=Math.min(100,now-previous)
  previous=now
  if(!document.hidden)elapsed+=delta
  if(phase==='total'){
   if(!receipt.open)return stop()
   updateTotal()
  }
  if(phase)frame=requestAnimationFrame(tick)
 }
 const faces=['Silly','Winking','Grinning','Curious']
 function buildGallery(){
  const hit=records.filter(r=>r.cost).sort((a,b)=>b.cost-a.cost)
  const photos=[]
  if(hit.length&&globalThis.takeSelfies){
   // At least four photos, one or more per wrecked room, at most eight.
   const per=Math.max(1,Math.ceil(4/hit.length))
   const width=Math.round(Math.min(innerWidth<700?720:1600,innerWidth*Math.min(2,devicePixelRatio||1)))
   const height=Math.round(width*innerHeight/innerWidth)
   setMode('tour')
   let face=0
   try{
    for(const record of hit){
     if(photos.length>=8)break
     load(record.room)
     const pick=Array.from({length:Math.min(per,8-photos.length)},()=>faces[face++%faces.length])
     for(const photo of takeSelfies(record.lines.map(line=>line.key),{faces:pick,width,height}))photos.push({...photo,record})
    }
   }catch(error){console.error(error)}
  }
  const on=photos.length>0
  receipt.classList.remove('gallery')
  document.body.classList.toggle('hasSnaps',on)
  $('snaps').hidden=!on
  $('totalLabel').textContent=on?'Total wreckage':'Total'
  $('snaps').replaceChildren()
  $('selfieTrack').replaceChildren()
  $('selfieDots').replaceChildren()
  if(!on)return
  photos.forEach((photo,i)=>{
   const room=photo.record.room.toLowerCase()
   const slide=document.createElement('figure')
   slide.className='shot'
   slide.setAttribute('aria-label','Selfie '+(i+1)+' of '+photos.length)
   const img=new Image()
   img.src=photo.url
   img.alt='The cat pulls a '+photo.face.toLowerCase()+' face in front of the wrecked '+room
   const tag=document.createElement('figcaption')
   tag.innerHTML='<b></b><span></span>'
   tag.firstChild.textContent='Me vs the '+room
   tag.lastChild.textContent=photo.record.lines.length+' broken · '+cash(photo.record.cost)
   slide.append(img,tag)
   $('selfieTrack').append(slide)
   const dot=document.createElement('i')
   $('selfieDots').append(dot)
   // Up to four snapshots on the receipt; the last one counts any photos left over.
   if(i<4){
    const snap=document.createElement('button')
    snap.className='snap'
    snap.style.setProperty('--tilt',[-5,3,-2,5][i]+'deg')
    const thumb=new Image()
    thumb.src=photo.url
    thumb.alt=''
    snap.append(thumb)
    const more=photos.length-4
    if(i===3&&more>0){
     const badge=document.createElement('span')
     badge.textContent='+'+more
     snap.append(badge)
    }
    snap.setAttribute('aria-label','Open selfie '+(i+1)+' of '+photos.length+': me vs the '+room)
    snap.onclick=()=>openGallery(i)
    if(!reduced.matches)snap.animate([{opacity:0,transform:'translateY(14px) rotate(var(--tilt)) scale(.85)'},{opacity:1,transform:'rotate(var(--tilt))'}],{duration:420,delay:300+i*110,easing:'cubic-bezier(.3,1.4,.5,1)',fill:'backwards'})
    $('snaps').append(snap)
   }
  })
 }
 function openGallery(i){
  receipt.classList.add('gallery')
  $('selfies').hidden=false
  const track=$('selfieTrack')
  track.scrollLeft=i*track.clientWidth
  markDot()
  if(!reduced.matches)$('selfieFlash').animate([{opacity:.95},{opacity:0}],{duration:520,easing:'ease-out'})
  $('selfieClose').focus()
 }
 function closeGallery(){
  if(!receipt.classList.contains('gallery'))return
  const at=Math.round($('selfieTrack').scrollLeft/Math.max(1,$('selfieTrack').clientWidth))
  receipt.classList.remove('gallery')
  $('selfies').hidden=true
  ;($('snaps').children[Math.min(at,3)]||$('replay')).focus()
 }
 $('selfieClose').onclick=closeGallery
 function markDot(){
  const track=$('selfieTrack')
  const at=Math.round(track.scrollLeft/Math.max(1,track.clientWidth))
  const dots=[...$('selfieDots').children]
  dots.forEach((dot,i)=>dot.classList.toggle('on',i===at))
  $('selfiePrev').disabled=at<=0
  $('selfieNext').disabled=at>=dots.length-1
 }
 // Desktop: arrow buttons and the arrow keys page through the photos.
 function turn(step){
  const track=$('selfieTrack')
  const at=Math.round(track.scrollLeft/Math.max(1,track.clientWidth))
  track.scrollTo({left:(at+step)*track.clientWidth,behavior:reduced.matches?'auto':'smooth'})
 }
 $('selfiePrev').onclick=()=>turn(-1)
 $('selfieNext').onclick=()=>turn(1)
 receipt.addEventListener('keydown',e=>{
  if(!receipt.classList.contains('gallery'))return
  if(e.key==='Escape'){e.preventDefault();closeGallery()}
  else if(e.key==='ArrowLeft'){e.preventDefault();turn(-1)}
  else if(e.key==='ArrowRight'){e.preventDefault();turn(1)}
 })
 $('selfieTrack').addEventListener('scroll',markDot,{passive:true})
 receipt.addEventListener('close',()=>{
  receipt.classList.remove('gallery')
  document.body.classList.remove('hasSnaps')
  $('selfies').hidden=true
  $('snaps').replaceChildren()
  $('selfieTrack').replaceChildren()
 })
 function tally(){
  phase='total';elapsed=0
  buildGallery()
  setMode('result')
  $('breakdown').replaceChildren()
  for(const record of records){
   const row=document.createElement('tr')
   const count=record.lines.length
   row.classList.toggle('intact',!count)
   row.innerHTML='<th scope="row">'+record.room+'</th><td>'+count+'</td><td>'+cash(record.cost)+'</td>'
   $('breakdown').append(row)
  }
  receipt.showModal()
  if(reduced.matches)elapsed=3000
  updateTotal()
  if(phase)schedule()
 }
 function updateTotal(){
  const position=elapsed/560
  const focus=Math.floor(position)
  let amount=0
  records.forEach((r,i)=>{
   amount+=Math.round(r.cost*ease((position-i)*1.15))
   const row=$('breakdown').children[i]
   row.classList.toggle('pending',i>focus)
   row.classList.toggle('adding',i===focus)
  })
  $('totalAmount').textContent=cash(amount)
  if(focus>=records.length){
   if(!reduced.matches)$('totalAmount').animate([{transform:'scale(1)'},{transform:'scale(1.1)'},{transform:'scale(1)'}],{duration:380})
   stop()
  }
 }
 function begin(){
  records=rooms.map(room=>{
   let cost=0
   const lines=[...damage[room]].map(key=>{
    const value=prices[key]
    cost+=value
    return {key,value}
   })
   return {room,lines,cost}
  })
  // Wrecked rooms first; every room stays on the receipt shown when nothing broke.
  records.sort((a,b)=>!a.lines.length-!b.lines.length)
  tally()
 }
 return {begin}
}
