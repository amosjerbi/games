// Walk the settled, full-color rooms, then add each subtotal to the receipt.
// Only one animation loop owns the tour and tally, including on repeat viewings.
function createRecap({rooms,damage,prices,cash,load,setMode}){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const panel=$('recap'),receipt=$('receipt')
 let records=[],tour=[],index=0,elapsed=0,previous=0,frame=0,phase='',shown=-1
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
  if(phase==='tour'){
   updateRoom()
   if(elapsed>=tour[index].duration){phase='wait';$('tourNextArrow').disabled=false;return}
  }else if(phase==='total'){
   if(!receipt.open)return stop()
   updateTotal()
  }
  if(phase)frame=requestAnimationFrame(tick)
 }
 function show(i){
  if(i>=tour.length)return tally()
  index=Math.max(0,i)
  const entry=tour[index]
  phase='tour';elapsed=0
  setMode('tour')
  $('tourNextArrow').disabled=true
  panel.hidden=false
  $('repairLabels').replaceChildren()
  load(entry.room)
  $('tourRoom').textContent=entry.room
  const broken=entry.lines.length
  $('tourStep').textContent='Room '+(index+1)+' of '+tour.length+' · '+broken+' broken'
  shown=-1
  const last=index===tour.length-1
  $('tourNextArrow').setAttribute('aria-label',last?'See total':'Next room')
  $('tourPrev').disabled=index===0
  for(const line of entry.lines){
   const tag=document.createElement('span')
   tag.className='repairAmount'
   tag.textContent='+'+cash(line.value)
   tag.title=line.key
   tag.setAttribute('aria-label',line.key+' '+cash(line.value))
   $('repairLabels').append(tag)
   line.tag=tag
  }
  layoutLabels()
  if(!reduced.matches)canvas.animate([{opacity:.2,transform:'translateX(15px)'},{opacity:1,transform:'none'}],{duration:360,easing:'ease-out'})
  updateRoom()
  schedule()
 }
 // Project the damage locations once per view. Stack neighboring prices
 // away from each other and keep them clear of the room subtotal.
 function layoutLabels(){
  const header=$('tourTop').getBoundingClientRect()
  const placed=[]
  for(const line of tour[index].lines){
   const root=items[line.key].group
   const group=root.getObjectByName('Fallen window')||root
   const point=group.getWorldPosition(new T.Vector3())
   if(group.visible){
    const box=new T.Box3().setFromObject(group)
    if(!box.isEmpty())point.y=Math.min(box.max.y,point.y+3.6)
   }else point.y=.28
   point.project(camera)
   const w=line.tag.offsetWidth,h=line.tag.offsetHeight
   const x=clamp((point.x+1)*innerWidth/2,w/2+6,innerWidth-w/2-6)
   const y=(1-point.y)*innerHeight/2-h/2-8
   let best=Infinity
   for(let row=0;row<tour[index].lines.length+1;row++){
    for(const sign of [-1,1]){
     const cy=clamp(y+sign*row*(h+5),header.bottom+h/2+6,innerHeight-h/2-6)
     for(const dx of [0,-w-6,w+6,-2*w-12,2*w+12]){
      const cx=clamp(x+dx,w/2+6,innerWidth-w/2-6)
      const score=Math.abs(cx-x)+Math.abs(cy-y)*(cy>y?1.6:1)
      if(score>=best||placed.some(p=>Math.abs(cx-p.x)<(p.w+w)/2+4&&Math.abs(cy-p.y)<h+4))continue
      best=score;line.x=cx;line.y=cy
     }
    }
   }
   if(!Number.isFinite(best)){line.x=x;line.y=y}
   placed.push({x:line.x,y:line.y,w})
   line.tag.style.left=line.x+'px'
   line.tag.style.top=line.y+'px'
  }
 }
 function updateRoom(){
  const entry=tour[index]
  const collect=elapsed-entry.collect
  let sum=0
  const dest=$('tourCost').getBoundingClientRect()
  for(const [i,line] of entry.lines.entries()){
   const appear=reduced.matches?1:clamp01((elapsed-140-i*entry.beat)/260)
   const fly=clamp01((collect-i*135)/460)
   const progress=reduced.matches?0:fly*fly
   const dx=(dest.left+dest.width/2-line.x)*progress
   const dy=(dest.top+dest.height/2-line.y)*progress
   const size=(.7+.3*ease(appear)+.16*Math.sin(appear*Math.PI))*(1-.46*progress)
   const tag=line.tag
   tag.style.visibility=appear>0&&fly<1?'visible':'hidden'
   tag.style.opacity=Math.min(1,appear*3,4*(1-fly))
   tag.style.transform='translate(-50%,-50%) translate('+dx+'px,'+(dy+(1-appear)*16)+'px) scale('+size+')'
   sum+=Math.round(line.value*ease((fly-.64)/.36))
  }
  if(sum===shown)return
  // Pop the tag once the last price lands.
  if(sum===entry.cost&&shown>=0&&!reduced.matches)$('tourCost').animate([{transform:'scale(1)'},{transform:'scale(1.18)'},{transform:'scale(1)'}],{duration:320,easing:'ease-out'})
  shown=sum
  $('tourCost').textContent=cash(sum)
 }
 // Phone portrait only: no room tour. The results are a swipeable gallery of selfies, the cat
 // pulling faces in front of each wrecked room, with the total and Play again over every photo.
 const phonePortrait=()=>innerWidth/innerHeight<.8
 const faces=['Silly','Winking','Grinning','Curious']
 function buildGallery(){
  const hit=records.filter(r=>r.cost).sort((a,b)=>b.cost-a.cost)
  const photos=[]
  if(phonePortrait()&&hit.length&&globalThis.takeSelfies){
   // At least four photos, one or more per wrecked room, at most eight.
   const per=Math.max(1,Math.ceil(4/hit.length))
   const width=Math.round(Math.min(720,innerWidth*Math.min(2,devicePixelRatio||1)))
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
  receipt.classList.toggle('gallery',on)
  document.body.classList.toggle('selfieResult',on)
  $('selfies').hidden=!on
  $('totalLabel').textContent=on?'Total wreckage':'Total'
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
  })
  $('selfieTrack').scrollLeft=0
  markDot()
  if(!reduced.matches)$('selfieFlash').animate([{opacity:.95},{opacity:0}],{duration:520,easing:'ease-out'})
 }
 function markDot(){
  const track=$('selfieTrack')
  const at=Math.round(track.scrollLeft/Math.max(1,track.clientWidth))
  ;[...$('selfieDots').children].forEach((dot,i)=>dot.classList.toggle('on',i===at))
 }
 $('selfieTrack').addEventListener('scroll',markDot,{passive:true})
 receipt.addEventListener('close',()=>{
  receipt.classList.remove('gallery')
  document.body.classList.remove('selfieResult')
  $('selfieTrack').replaceChildren()
 })
 function tally(){
  phase='total';elapsed=0
  buildGallery()
  panel.hidden=true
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
   const beat=lines.length>6?165:250
   const collect=1550+lines.length*beat
   const lastArrival=collect+(lines.length-1)*135+460
   return {room,lines,cost,beat,collect,duration:lastArrival+350}
  })
  // Only outstanding damage gets a tour stop. Keep all rooms on the receipt.
  records.sort((a,b)=>!a.lines.length-!b.lines.length)
  tour=records.filter(record=>record.lines.length)
  // Phones in portrait go straight to the selfie gallery.
  if(phonePortrait())tally()
  else show(0)
 }
 $('tourNextArrow').onclick=()=>{if(phase==='wait')show(index+1)}
 $('tourPrev').onclick=()=>{if(index>0)show(index-1)}
 addEventListener('resize',()=>{if(phase==='tour'||phase==='wait'){layoutLabels();updateRoom()}})
 return {begin}
}
