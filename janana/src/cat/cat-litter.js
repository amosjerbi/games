// Bathroom needs. A reachable litter box gets used; without one the cat picks
// the worst spot in the room. Messes go through the mischief ledger, so Tidy up clears them.
function createLitter({body,has,point,mischief}){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
 const ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v)}
 const random=(a,b)=>a+Math.random()*(b-a)
 let need=0,threshold=40,hadBox=has('Litter box'),puddles=0,kicks=0
 const damage={Rug:['Rug ruined',300],Bed:['Bed soiled',450],Floor:['Floor stained',80]}
 const sphere=new T.SphereGeometry(1,12,6),chip=new T.OctahedronGeometry(1)
 function tick(dt){
  const box=has('Litter box')
  // Taking the box away makes the next trip urgent.
  if(hadBox&&!box)need=Math.max(need,threshold-14)
  hadBox=box
  need+=dt
 }
 function offers(nav,offer,on){
  if(need<threshold)return
  if(has('Litter box'))on('litter','Litter box','Litter box',0,0,1)
  if(has('Rug'))for(const [x,z] of [[0,0],[.75,.35],[-.6,.55],[.35,-.75]])offer('accident','Rug',4,point('Rug',x,0,z),null,.7)
  if(has('Bed'))on('accident','Bed','Bed',0,.6,2.5)
  const open=nav.queue.filter(n=>nav.clear(n.p,.6))
  const spot=open[Math.floor(Math.random()*open.length)]
  if(spot)offer('accident','Floor',1,spot.p,null,.3)
 }
 function pick(options){
  if(need<threshold)return null
  const box=options.find(o=>o.action==='litter')
  if(box)return box
  const pool=options.filter(o=>o.action==='accident')
  let k=Math.random()*pool.reduce((s,o)=>s+o.score,0)
  return pool.find(o=>(k-=o.score)<=0)||null
 }
 function stamp(title,price,reason){
  const el=$('stamp')
  el.innerHTML='<small>'+reason+'</small>'+title+' – $'+price
  el.classList.remove('show');void el.offsetWidth;el.classList.add('show')
 }
 // Cartoon puddle with rising stink lines and two flies, parented to what it landed on.
 function puddle(){
  const probe=new T.Raycaster(V(),V(0,-1,0))
  const at=body.localToWorld(V(0,.4,-.3))
  probe.set(at,V(0,-1,0))
  const surfaces=objects.filter(o=>['Floor','Rug','Bed','Quilt'].includes(o.userData.item)&&visible(o))
  const hit=probe.intersectObjects(surfaces,false)[0]
  const item=hit?.object.userData.item
  const where=item==='Quilt'||item==='Bed'?'Bed':item==='Rug'?'Rug':'Floor'
  const host=where==='Floor'?scene:items[where].group
  const r=mischief.effect('accident'+(puddles++%3),'Floor',[],host)
  r.keep=true
  const p=hit?hit.point.clone():at.setY(0)
  host.worldToLocal(p.add(V(0,.008,0)))
  r.root.position.copy(p)
  const s=host.getWorldScale(V())
  r.root.scale.set(1.5/s.x,1.5/s.y,1.5/s.z)
  r.root.rotation.y=Math.random()*6
  for(const [x,z,w,d,c] of [[0,0,.34,.27,0xf2d35e],[.25,.12,.18,.15,0xf2d35e],[-.22,.16,.16,.13,0xf2d35e],[.06,-.24,.17,.12,0xf2d35e],[-.07,.03,.12,.08,0xfff1a6]])
   mischief.mesh(r.root,sphere,c,x,.004+(c===0xfff1a6?.006:0),z,w,.008,d).receiveShadow=true
  const stink=new T.MeshBasicMaterial({color:0x9cc35a,transparent:true,depthWrite:false})
  const lines=[]
  for(let i=0;i<3;i++){
   const curve=new T.CatmullRomCurve3(Array.from({length:7},(_,k)=>V(.07*Math.sin(k*1.7+i),k*.09,0)))
   const line=new T.Mesh(new T.TubeGeometry(curve,24,.018,5,false),stink)
   line.position.x=(i-1)*.17
   r.root.add(line);lines.push(line)
  }
  const flies=[0,1].map(i=>{
   const fly=new T.Group()
   mischief.mesh(fly,sphere,0x231d26,0,0,0,.035,.028,.045)
   const wings=[-1,1].map(side=>{
    const wing=new T.Mesh(sphere,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.75}))
    wing.position.set(side*.035,.025,0);wing.scale.set(.04,.006,.022);fly.add(wing);return wing
   })
   r.root.add(fly);return {fly,wings,i}
  })
  r.draw=t=>{
   const grow=ease(t/.8)
   r.root.children.slice(0,5).forEach(o=>o.scale.y=.008*grow+.0001)
   lines.forEach((line,i)=>{
    const f=(t*.45+i/3)%1
    line.position.y=.12+.35*f
    line.visible=t>1
    line.scale.setScalar(.7+.5*f)
   })
   stink.opacity=.75*Math.min(1,Math.max(0,t-1))
   for(const {fly,wings,i} of flies){
    const a=t*(2.3+i*.8)+i*3
    fly.visible=t>1.6
    fly.position.set(.36*Math.cos(a),.38+.12*Math.sin(a*2.7)+i*.1,.3*Math.sin(a))
    fly.rotation.y=-a
    for(const w of wings)w.scale.y=.006+.012*Math.abs(Math.sin(t*60))
   }
  }
  r.dispose=()=>{lines.forEach(l=>l.geometry.dispose());stink.dispose()}
  const [title,price]=damage[where]
  if(where!=='Floor')globalThis.catRuin?.('accident',[where])
  stamp(title,price,has('Litter box')?'Can’t reach the litter box!':'No litter box!')
 }
 // Sand flicked over the side after a proper visit.
 function kick(){
  const r=mischief.effect('sand'+(kicks++%2),'Litter box')
  r.life=2.6
  const from=body.localToWorld(V(0,.15,-.35))
  const bits=Array.from({length:14},(_,i)=>{
   const o=mischief.mesh(r.root,chip,i%2?0xe9d8b4:0xcdb88f,0,0,0,.025,.02,.025)
   const dir=body.localToWorld(V(.9*Math.sin(i*2.4),0,-.6-.5*Math.random())).sub(body.position)
   return {o,dir}
  })
  r.draw=t=>bits.forEach(({o,dir},i)=>{
   const f=clamp((t-i*.05)/.8,0,1)
   o.visible=f>0&&f<1
   o.position.copy(from).addScaledVector(dir,f)
   o.position.y+=1.1*f*(1-f)-.15*f
   o.rotation.set(f*9,f*5,0)
  })
 }
 function act(action,age,goal){
  if(action!=='litter'&&action!=='accident')return
  const squat=ease((age-.3)/.5)*(1-ease((age-3.3)/.5))
  for(const o of items.Cat.pieces){
   if(!o.visible)continue
   o.position.y-=.07*squat
   if(o.userData.tail)o.position.y+=.12*squat
  }
  if(goal.done||age<2)return
  goal.done=true
  need=0
  if(action==='litter'){threshold=random(90,130);kick()}
  else{threshold=has('Litter box')?random(90,130):random(55,80);puddle()}
 }
 return {tick,offers,pick,act,get urgent(){return need>=threshold},
  get need(){return Math.round(need)+' / '+Math.round(threshold)+'s'},
  force(){need=threshold}}
}
