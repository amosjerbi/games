// The second set of tricks shares the existing mess ledger, route planner and cleanup.
function moreAntics(api){
 const {body,has,point,floorY,move,temp,mess,effect,copyProp,display,mesh,sphere,chip,V,ease,unit}=api
 const labels={
  smuggle:'Secret stash',frame:'Blame the plant',reverse:'Undo decorating',forbidden:'Claim a cleared spot',
  selfie:'Accidental selfie',meow:'Meow spam',remote:'TV addiction',hunt:'Hunt the mouse',block:'Block the screen',tangle:'Cable tangle',
  slip:'Miss the shelf',skate:'Slipper skating',spin:'Dizzy stool',blanket:'Blanket ghost',avalanche:'Pillow avalanche',
  boxWalk:'Walking box',wrap:'Curtain ghost',sneeze:'Sneezing fit',visitor:'Eyes outside',ritual:'3 AM ritual',
  gravity:'Gravity test',party:'Secret party',clock:'Spin the clock',designer:'Interior designer'
 }
 const actions=Object.keys(labels)
 const sideItems=['Mouse','Glass','Notebook','Keyboard','Desk plant']
 const trinkets=['Controller 1','Controller 2','Mouse','Notebook','Glass','Books','Slippers']
 const tosses=['frame','avalanche','gravity','ritual','designer','reverse','smuggle']
 const up=V(0,1,0),tau=Math.PI*2
 let lastMove=null,cleared=null,remote=false
 function moved(item,from){
  if(item!==items.Cat&&item.kind!=='fixed'&&from.distanceTo(item.group.position)>.15){
   lastMove={name:item.name,from:from.clone()}
  }
 }
 function emptied(n){
  if(!n)return
  const base=items[n].parent
  if(['Desk','Shelf','Bed','Cabinet','TV stand'].includes(base))cleared={base,n,p:items[n].group.position.clone()}
  else if(items[n].kind==='floor'&&n!=='Cat')cleared={base:'Floor',n,p:items[n].group.position.clone()}
 }
 function ready(n){return has(n)&&![...mess.values()].some(r=>r.taken?.includes(n)||r.name===n&&n!=='Floor')}
 function offers(nav,offer,on){
  function seat(a,n,b,x,z,w=2){
   if(!mess.has(a)&&ready(n)&&has(b))on(a,n,b,x,z,w,point(n))
  }
  function floor(a,n,w=2,limit=2.7,at=point(n)){
   if(!mess.has(a)&&ready(n))offer(a,n,w,at,null,limit,point(n))
  }
  if(has('Bed')&&trinkets.filter(ready).length>=2)floor('smuggle','Bed',3,3.6,point('Bed',0,0,3.48))
  if(trinkets.some(ready)){
   if(ready('Palm')&&nav.nearest(nav.queue,point('Palm'),null,1.85))floor('frame','Palm',3,1.85)
   else if(ready('Desk plant')){
    const p=items['Desk plant'].group.position
    seat('frame','Desk plant','Desk',p.x-.48,p.z+.54,3)
   }
  }
  if(lastMove&&ready(lastMove.name))floor('reverse',lastMove.name,4,4.1)
  if(cleared&&!has(cleared.n)&&has(cleared.base)){
   const {base,p}=cleared
   if(base==='Floor')floor('forbidden',base,9,1.6,p)
   else if(base==='TV stand')seat('forbidden','Television','Television',0,.22,10)
   else seat('forbidden',base,base,p.x,p.z,10)
  }
  if(ready('Monitor')&&!mess.has('unplug')&&!mess.has('type')&&!mess.has('selfie')&&!mess.has('meow')){
   seat('selfie','Monitor','Desk',0,.58)
   if(ready('Keyboard'))seat('meow','Keyboard','Keyboard',0,0)
   seat('block','Monitor','Desk',0,.35)
   if(ready('MacBook')&&!mess.has('lid'))seat('tangle','Monitor','Desk',0,.68)
  }
  if(!lighting.tv)floor('remote','Television',remote?16:3,3.5)
  if(ready('Mouse'))seat('hunt','Mouse','Desk',.25,.68)
  floor('slip','Shelf',2,3.5,point('Shelf',0,0,1))
  if(!mess.has('stash')&&!mess.has('bury'))floor('skate','Slippers',3)
  seat('spin','Stool','Stool',0,0,3)
  seat('blanket','Quilt','Bed',0,.78,4)
  if(ready('Left pillow')&&ready('Right pillow'))seat('avalanche','Bed','Bed',0,-.76)
  floor('boxWalk','Box',4)
  if(!mess.has('curtain'))seat('wrap','Curtains','Window',0,.29)
  if(ready('Desk plant')){
   const p=items['Desk plant'].group.position
   seat('sneeze','Desk plant','Desk',p.x-.34,p.z+.7)
  }
  else floor('sneeze','Palm',2,3.6)
  seat('visitor','Window','Window',0,.29)
  const center=nav.queue.filter(o=>nav.clear(o.p,.84)).at(-1)||nav.queue.at(-1)
  if(center){
   if(trinkets.filter(ready).length>=3)floor('ritual','Floor',new Date().getHours()===3?22:1,.3,center.p)
   if(has('Lamp')||has('Pendant'))floor('party','Floor',3,.3,center.p)
  }
  if(sideItems.filter(ready).length>=2&&!mess.has('sweep'))seat('gravity','Desk','Desk',0,.62)
  if(ready('Clock'))floor('clock','Clock',3,3.4,point('Clock',0,0,.72))
  if(['Stool','Chair','Rug','Palm','Box','Slippers'].filter(ready).length>=2)floor('designer','Floor',2,1,nav.queue.at(-1)?.p||V())
 }
 const screen=display(512,256),dark=new T.MeshBasicMaterial({color:0x181c29})
 function portrait(t,words){
  const c=screen.ctx
  c.fillStyle=words?'#2a2045':'#f4b592';c.fillRect(0,0,512,256)
  if(words){
   c.font='bold 28px monospace'
   for(let i=0;i<8;i++){
    c.fillStyle=['#ffe18d','#ebacd7','#79ecd6'][i%3]
    const text='meow '.repeat(7)
    c.fillText(text.slice(0,Math.max(0,Math.floor(t*32)-i*30)),6,27+i*32-(t>7?t*32%32:0))
   }
  }else{
   const oval=(x,y,w,h,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill()}
   c.save();c.translate(256+12*Math.sin(t),152);c.rotate(-.09)
   const coat=items.Cat.color?'#'+palette[items.Cat.color][1].toString(16).padStart(6,'0'):'#fff6e9'
   for(const s of [-1,1]){
    c.fillStyle=coat;c.beginPath();c.moveTo(210*s,-187);c.lineTo(225*s,-7);c.lineTo(76*s,-73);c.fill()
    oval(176*s,-88,26,54,'#e69787')
   }
   oval(0,29,245,182,coat);oval(-41,-123,53,75,'#e79f59');oval(24,-128,48,75,'#918886')
   for(const s of [-1,1]){
    const h=t%3<.16?3:54
    oval(100*s,7,55,h,'#253037');oval(100*s-13,-4,13,h*.24,'#fff')
    for(let i=-1;i<=1;i++){c.strokeStyle='#975449';c.lineWidth=4;c.beginPath();c.moveTo(s*155,53+i*14);c.lineTo(s*258,58+i*31);c.stroke()}
   }
   oval(0,48,18,10,'#c87974');oval(0,91,26,21,'#f38892')
   c.lineWidth=6;c.strokeStyle='#563f42';c.beginPath();c.moveTo(-54,65);c.quadraticCurveTo(-35,85,0,61);c.quadraticCurveTo(35,85,54,65);c.stroke()
   c.restore()
   c.fillStyle='#d5413f';c.fillRect(18,18,14,14);c.font='bold 16px monospace';c.fillText('REC',40,31)
  }
  screen.tex.needsUpdate=true
 }
 function displayJoke(a,n){
  const r=effect(a,n,['Monitor'])
  const panel=items.Monitor.pieces.find(o=>o.userData.screen)
  r.draw=t=>{
   if(a==='tangle'){
    temp(linkCable,'visible',false);temp(panel,'material',dark)
    if(!r.root.children.length){
     for(let i=0;i<3;i++){
      const g=new T.TorusGeometry(.45,.023,6,30)
      const loop=new T.Mesh(g,paint(0x2b2430))
      loop.rotation.set(1.35+i*.14,0,.24*i);loop.position.y=.23+i*.12
      r.root.add(loop)
     }
     mesh(r.root,cube,0x54495a,.44,.2,.13,.09,.12,.22)
     r.dispose=()=>r.root.children.slice(0,3).forEach(o=>o.geometry.dispose())
    }
    r.root.position.copy(point('Desk',0,1.38,.63))
    r.root.rotation.y=t*1.7
    r.root.scale.y=1-.82*ease((t-4)/.9)
   }else{
    const frame=Math.floor(t*10)
    if(r.frame!==frame){portrait(t,a==='meow');r.frame=frame}
    temp(panel,'material',screen.material)
   }
  }
 }
 function rearrange(a,n){
  let names=trinkets.filter(ready)
  if(a==='avalanche')names=['Left pillow','Right pillow']
  if(a==='gravity')names=sideItems.filter(ready)
  if(a==='frame')names=names.sort((x,y)=>point(x).distanceTo(point(n))-point(y).distanceTo(point(n))).slice(0,1)
  if(a==='reverse')names=[n]
  if(a==='designer')names=['Rug','Stool','Chair','Palm','Box','Slippers'].filter(ready)
  if(a==='smuggle')names=names.slice(0,4)
  if(!names.length||a==='reverse'&&lastMove?.name!==n)return
  const r=effect(a,n,[...names,...(a==='smuggle'?['Bed']:[])])
  r.taken=names.slice()
  const props=names.map((key,i)=>{
   const prop=copyProp(r,key,false,a==='reverse'),size=new T.Box3().setFromObject(prop.copy).getSize(V())
   const h=size.y*.5,from=prop.center
   let to
   if(a==='reverse'){
    const g=items[key].group
    to=from.clone().add(g.parent.localToWorld(lastMove.from.clone()).sub(point(key)))
   }else if(a==='avalanche')to=point('Bed',i?2.2:-2.2,0,-1.38)
   else if(a==='smuggle')to=point('Bed',-.88+.56*i,0,2.73-.21*(i%2))
   else if(a==='gravity')to=point('Desk',(i-2)*.59,0,1.89+(i%2)*.31)
   else if(a==='frame')to=n==='Palm'?point(n,-.7,0,.5):point('Desk',1.68,0,1.64)
   else if(a==='designer'){
    const spots={Chair:[-3.5,-1.9],Palm:[-1.96,-2.44],Rug:[.16,-.51],Stool:[.62,-.88],Box:[-.67,-.55],Slippers:[.22,.28]}
    const [x,z]=spots[key]
    to=V(x,0,z)
   }else{
    const angle=tau*i/names.length
    to=V(body.position.x+1.13*Math.sin(angle),0,body.position.z+1.13*Math.cos(angle))
   }
   if(a!=='reverse'){
    to.x=clamp(to.x,-5.1+inset+size.x/2,5.42-inset-size.x/2);to.z=clamp(to.z,-3.82+size.z/2,4.16-size.z/2)
    to.y=h+(key==='Rug'?0:floorY(to))
   }
   return {...prop,to}
  })
  r.draw=t=>{
   props.forEach(({copy,center,to,hide},i)=>{
    const u=t-i*(a==='gravity'?1.01:.39)
    copy.visible=u>=0
    if(u<0)return
    hide()
    const f=ease(u/(a==='designer'||a==='reverse'?2.4:1.15))
    copy.position.copy(center).lerp(to,f)
    if(a!=='designer'&&a!=='reverse'){
     copy.position.y+=Math.sin(f*Math.PI)*.75
     copy.rotation.x=a==='gravity'||a==='avalanche'?tau*f:0
     copy.rotation.y=f*.48*i
    }
   })
  }
 }
 function blanket(){
  const r=effect('blanket','Quilt')
  const cloth=items.Quilt.pieces[0],geometry=cloth.geometry.clone()
  const source=cloth.geometry.attributes.position,dest=geometry.attributes.position
  r.dispose=()=>geometry.dispose()
  r.draw=t=>{
   const height=ease(t/.56)*(1-ease((t-5.48)/.55))
   if(!height)return
   const cx=.69*Math.sin(t*1.7),cz=.78+.85*Math.cos(t*1.42)
   for(let i=0;i<dest.count;i++){
    const d=((source.getX(i)-cx)/.57)**2+((source.getZ(i)-cz)/.76)**2
    dest.setY(i,source.getY(i)+height*.74*Math.exp(-d))
   }
   dest.needsUpdate=true;geometry.computeVertexNormals();temp(cloth,'geometry',geometry)
  }
 }
 function outside(){
  const r=effect('visitor','Window',[],items.Window.group)
  for(const side of [-1,1]){
   const eye=mesh(r.root,sphere,0xffdc7a,.34+side*.122,.07,.196,.081,.106,.02)
   eye.material=warmLED
   mesh(r.root,sphere,0x161a30,.34+side*.122,.07,.22,.021,.089,.009)
  }
  r.draw=t=>{r.root.scale.y=(t%3.5<.21?.06:1);r.root.position.y=.07*Math.sin(t*1.56)}
 }
 function leaves(n){
  const r=effect('sneeze',n)
  for(let i=0;i<14;i++){
   const o=mesh(r.root,sphere,i%2?0x82a842:0x467357,0,0,0,.063,.023,.153)
   const from=point(n,0,n==='Palm'?1.8:.68,0),p=from.clone()
   p.x=clamp(p.x+Math.cos(i*2.4)*1.48,-5+inset,5.2-inset);p.z=clamp(p.z+.9+Math.sin(i*2.4)*1.06,-3.7,4)
   p.y=floorY(p)+.042
   if(n==='Desk plant'&&Math.abs(items.Desk.group.worldToLocal(p.clone()).z)<1.18)p.y=point('Desk',0,1.41,0).y
   o.userData={from,p}
  }
  r.draw=t=>r.root.children.forEach((o,i)=>{
   const f=unit((t-.52-i*.025)/(1.54+i*.046))
   o.visible=f>0
   o.position.copy(o.userData.from).lerp(o.userData.p,f)
   o.position.y+=Math.sin(f*Math.PI)*(.77+.17*Math.sin(i))
   o.rotation.set((1-f)*12,f*i,0)
  })
 }
 function start(a,n){
  if(tosses.includes(a))rearrange(a,n)
  if(['selfie','meow','tangle'].includes(a))displayJoke(a,n)
  if(a==='blanket')blanket()
  if(a==='visitor')outside()
  if(a==='sneeze')leaves(n)
  if(a==='wrap'){
   const r=effect(a,n)
   for(let i=0;i<18;i++){
    const u=tau*i/18
    mesh(r.root,sphere,i%2?0xfff6e7:0xd8c4c7,.36*Math.sin(u),.41,.36*Math.cos(u),.113,.59,.115)
   }
   r.draw=t=>{
    const f=ease(t/.72)*(1-ease((t-4.2)/.65))
    r.root.position.copy(body.position)
    r.root.scale.set(.93,.88*f,.93)
    r.root.rotation.y=t*2
    for(const o of items.Curtains.pieces.slice(0,6))move(o).scale.x*=1-.85*f
   }
  }
  if(a==='remote'&&!lighting.tv){
   remote=false
   const r=effect(a,n)
   r.dispose=()=>updateTV(lightUniforms)
   r.draw=()=>{
    if(lighting.tv)return
    temp(crtGlass,'material',liveScreen);temp(tvGlow,'visible',true)
    temp(lightUniforms.tvLight,'value',2.6)
    $('tvButton').setAttribute('aria-pressed','true')
    $('tvButton').title='Turn TV off'
   }
  }
  if(a==='party'){
   const r=effect(a,n,['Lamp','Pendant'])
   const tint=new T.Color(),wash=new T.Color()
   r.draw=t=>{
    const u=lightUniforms,hue=t*.16%1
    temp(u.roomTint,'value',wash.setHSL(hue,.51,.68))
    temp(u.lampTint,'value',tint.setHSL((hue+.28)%1,.85,.56))
    temp(u.strength,'value',1.8);temp(glow,'visible',true)
    temp(glow.material,'color',tint)
   }
  }
  if(a==='boxWalk'||a==='skate'){
   const r=effect(a,n)
   const {copy,center,hide}=copyProp(r,n)
   const rotation=items[n].group.rotation.y
   r.draw=t=>{
    const f=ease(t/.48)
    hide()
    const p=body.localToWorld(V(0,a==='boxWalk'?.97:.16,a==='boxWalk'?.32:.38))
    copy.position.copy(center).lerp(p,f)
    copy.rotation.set(a==='boxWalk'?Math.PI*f:.02,body.rotation.y-rotation,.065*Math.sin(t*7))
    copy.scale.setScalar(a==='skate'?.62:.67)
   }
  }
 }
 function end(a){
  if(['skate','boxWalk','wrap','blanket','party','tangle','designer','reverse'].includes(a))api.remove(a)
  if(a==='clock')updateClock()
 }
 function act(a,t,goal,parts){
  if(!actions.includes(a))return
  const spin=tau*3*ease(t/3.7)
  if(a==='spin')for(const o of items.Stool.pieces){
   move(o).position.applyAxisAngle(up,spin);o.rotateOnWorldAxis(up,spin)
  }
  if(a==='clock'){
   updateClock()
   for(const [i,hand] of [hourHand,minuteHand,secondHand].entries()){
    move(hand).rotation.z-=tau*(2+i*2)*ease((t-.72)/3.7)
   }
  }
  if(a==='blanket'&&mess.has(a)&&t>1&&t<6.4){
   for(const o of parts)o.visible=false
   temp(items.Cigarette.group,'visible',false)
  }
  if(a==='hunt'){
   for(const o of items.Mouse.pieces){
    move(o).position.z+=.27*Math.sin(t*4)
    o.position.x+=.23*Math.sin(t*3)
   }
  }
  const pounce=Math.max(0,Math.sin((t-1)*3.6))
  const offset=V()
  if(a==='slip'){
   const edge=point('Shelf',.05,-.72,.58)
   const climb=ease(t/.85)*(1-ease((t-2.4)/1.1))
   offset.copy(body.worldToLocal(edge)).multiplyScalar(climb)
   offset.y-=.16*Math.sin(clamp(t-.85,0,1.55))
  }
  if(a==='frame'&&t>1.4){
   const pot=point(goal.name)
   const hiding=pot.clone().sub(camera.position).setY(0).normalize().multiplyScalar(.58).add(pot)
   hiding.x=clamp(hiding.x,-4.85+inset,5.1-inset);hiding.z=clamp(hiding.z,-3.55,3.85)
   if(goal.name==='Desk plant'){
    const local=items.Desk.group.worldToLocal(hiding)
    local.z=clamp(local.z,-1,1);local.x=clamp(local.x,-deskHalf+.26,deskHalf-.26)
    items.Desk.group.localToWorld(local)
    hiding.y=body.position.y
   }else hiding.y=floorY(hiding)
   offset.copy(body.worldToLocal(hiding)).multiplyScalar(ease((t-1.4)/1.3))
  }
  const turn=a==='spin'?spin:a==='wrap'?tau*ease((t-.3)/1.65):a==='party'?.35*Math.sin(4*t):0
  const q=new T.Quaternion().setFromAxisAngle(up,turn)
  for(const o of parts){
   if(turn){o.position.applyQuaternion(q);o.quaternion.premultiply(q)}
   o.position.add(offset)
   if(a==='spin'&&t>3.65&&o.userData.head)o.position.x+=.11*Math.sin(t*7)
   if(a==='party'){
    o.position.y+=.22*Math.abs(Math.sin(t*4));o.position.x+=.1*Math.sin(t*4)
   }
   if(a==='sneeze'&&t<2.4)o.position.z+=.23*Math.exp(-((t-1.22)**2)/.018)*o.position.y
   if(a==='hunt'){
    o.position.z+=.39*pounce;o.position.y+=.21*Math.sin(pounce*Math.PI)
   }
   if(a==='skate')o.position.y+=.1
   if(a==='block')o.position.y+=.094*Math.sin(t*2.7)
   if(a==='slip'&&(o.userData.paw||o.userData.arm)){
    const side=o.userData.paw||o.userData.arm
    const axis=V(1,0,0),pivot=V(.197*side,.59,.18)
    const rot=new T.Quaternion().setFromAxisAngle(axis,-2.43*ease(t/.76)*(1-ease((t-2.58)/.35)))
    o.position.sub(offset).sub(pivot).applyQuaternion(rot).add(pivot).add(offset)
    o.quaternion.premultiply(rot)
   }
  }
 }
 return {labels,actions,offers,ready,moved,emptied,act,start,end,
  switched(){remote=!lighting.tv},
  takeResponse(n){
   if(n==='Television'&&remote){remote=false;return 'remote'}
   if(cleared?.n===n&&!has(n))return 'forbidden'
   if(lastMove?.name===n&&Math.random()<.29)return 'reverse'
  },
  forget(){lastMove=cleared=null;remote=false}}
}
