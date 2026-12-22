// Per-item night reactions. Each track samples absolute time so a revisit can
// reconstruct the final pose without replaying the strike or changing the editor.
function createSpills(){
 const sphere=new T.SphereGeometry(1,12,8),cylinder=new T.CylinderGeometry(1,1,1,14)
 const liner=new T.MeshBasicMaterial({color:0x83aaa8})
 const cold=new T.MeshBasicMaterial({color:0xcafaf5})
 const V=(...a)=>new T.Vector3(...a)
 const live=new Map(),repairs=new Map(),undo=[]
 const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
 const tau=Math.PI*2
 const ivory=0xfff5da,red=0xe34636,green=0x85b952,gold=0xffae39,blue=0x419dba
 const reactions={
  Fridge(f){
   const {p,group,block,oval,tin,hinge,drop,pool,track,save}=f
   // The closed model is a solid shell. Replace its lower section with
   // insulated walls, three shelves and a lit liner behind the moving door.
   save(p[0]);p[0].visible=false
   const casing=p[0].material
   block(0,3.04,0,1.83,1.24,1.58,casing)
   block(0,1.21,-.71,1.83,2.42,.16,casing)
   block(0,1.22,-.615,1.63,2.33,.04,liner)
   for(const side of [-1,1])block(.865*side,1.21,0,.1,2.42,1.58,casing)
   block(0,.095,0,1.8,.19,1.58,casing)
   block(0,2.36,.08,1.5,.06,1.18,cold)
   for(const y of [.27,.97,1.67])block(0,y,0,1.64,.06,1.48,cold)
   const side=f.base.position.x<0?-1:1
   const door=hinge([p[1],p[2],...p.slice(5)],V(.9*side,0,.86))
   const skin=block(0,1.24,-.105,1.66,2.22,.05,0xe1f1df,door)
   skin.position.x=-.9*side
   for(const y of [.36,1.3]){
    block(-.9*side,y,-.21,1.49,.08,.26,ivory,door)
    block(-.9*side,y+.12,-.33,1.49,.22,.046,0x93c6be,door)
   }
   // The handle belongs on the free edge even when the hinge is mirrored.
   p[2].position.x=-1.59*side
   door.name='Fridge door'
   f.base.userData.openDoor=door
   undo.push(()=>delete f.base.userData.openDoor)
   track(t=>{
    const a=smooth(t,0,.58)
    door.rotation.y=side*(1.72*a+.13*Math.sin(15*(t-.58))*Math.exp(-6*(t-.58))*Number(t>.58))
   })
   for(let i=0;i<4;i++){
    const x=-.61+i*.4
    tin(x,1.92,-.25,.145,.41,[red,gold,green,blue][i])
    tin(x,2.14,-.25,.15,.04,ivory)
    oval(x,.49,-.19,.158,.18,.15,i%2?green:gold)
   }
   for(let i=0;i<3;i++){
    const x=-.53+i*.49
    oval(x,1.16,-.24,.2,.15,.19,green)
   }
   const milk=group(-.4*side,1.995,.45)
   milk.name='Milk carton'
   block(0,0,0,.34,.55,.32,ivory,milk)
   block(0,-.03,0,.345,.22,.324,blue,milk)
   block(0,.28,0,.34,.19,.19,ivory,milk).rotation.x=Math.PI/4
   block(0,.42,0,.33,.06,.04,blue,milk)
   const landing=drop(milk,-.73*side,2.28,.46,Math.PI/2,.21)
   pool(-.83*side,2.79,cold,1.2,.6,landing)
   for(let i=0;i<6;i++){
    const x=(i%3-1)*.47
    const fruit=oval(x,i<3?1.18:.48,.46,.16,.17,.16,[red,gold,green][i%3])
    drop(fruit,side*[-1.21,.26,-.82,.53,-.91,.08][i],[2.41,1.5,1.29,2.61,1.83,2.94][i],.43+i*.077,tau,.16)
   }
   const jar=group(.34*side,1.93,.37)
   tin(0,0,0,.14,.4,red,jar);tin(0,.21,0,.15,.05,ivory,jar)
   drop(jar,.38*side,1.98,.63,Math.PI*2.5,.14)
  },
  Stove(f){
   const {p,hinge,block,drop,track,pool}=f
   const panel=hinge(p.slice(1,4),V(0,.18,.87))
   block(0,.66,.85,1.8,.95,.03,0x241d28)
   block(0,.5,.88,1.66,.05,.06,gold)
   track(t=>panel.rotation.x=1.43*smooth(t,0,.45))
   const pot=hinge(p.slice(-3,-2),V(-.54,1.93,.41))
   const lid=hinge(p.slice(-2),V(-.54,2.23,.41))
   const end=drop(pot,-.59,2.47,.12,Math.PI/2,.37)
   drop(lid,.67,2.65,.01,tau,.12)
   pool(-.68,2.94,0xf59345,.92,.72,end)
  },
  Table(f){
   const {p,drop,hinge}=f
   drop(hinge([p[6]],V(0,1.17,0)),.31,1.64,.13,Math.PI,.15)
   p.slice(7).forEach((o,i)=>drop(o,(i-2)*.65,1.42+(i%3)*.56,i*.067,tau,.18))
  },
  Cabinet(f){
   for(let i=0;i<2;i++){
    const y=.62+i*.56
    const drawer=f.hinge(f.p.slice(3+i*2,5+i*2),V(0,y,.63))
    f.block(0,-.14,-.35,.74,.045,.68,0xedb175,drawer)
    for(const x of [-.36,.36])f.block(x,0,-.35,.04,.28,.68,0xcb7952,drawer)
    f.track(t=>drawer.position.z=.63+(.49+i*.18)*smooth(t,i*.21,.3+i*.21))
    for(let j=0;j<3;j++){
     const cloth=f.block((j-1)*.19,y,.59,.22,.105,.28,[ivory,red,blue][j])
     f.drop(cloth,(j-1)*.43,1.37+i*.55,.16+i*.26+j*.06,Math.PI,.06)
    }
   }
  },
  'Shoe bench'(f){
   for(let i=0;i<6;i++){
    const x=i*.43-1.09
    const shoe=f.hinge(f.p.slice(7+i*2,9+i*2),V(x,.39,.12))
    f.drop(shoe,x*1.37,1.08+(i%2)*.84,.06*i,i%2?Math.PI:tau,.18)
   }
  },
  'Coat rack'(f){
   f.drop(f.hinge(f.p.slice(4,6),V(0,3.51,0)),.83,1.14,.02,tau,.08)
   f.drop(f.hinge(f.p.slice(6),V(.42,2.04,0)),-.64,1.38,.18,Math.PI/2,.18)
  },
  // The cat does its business: a little swirl on the sand, stink lines drifting up and a fly.
  'Litter box'(f){
   const {group,oval,track}=f
   const pile=group(0,.215,.05)
   pile.name='Business'
   for(const [y,r,c] of [[.03,.16,0x7a4b2c],[.09,.115,0x86542f],[.14,.075,0x7a4b2c],[.18,.04,0x8f5d35]])
    oval(0,y,0,r,.055,r*.9,c,pile)
   track(t=>{const s=.01+.99*smooth(t,0,.35);pile.scale.set(s,s,s)})
   const stink=new T.MeshBasicMaterial({color:0x9cc35a,transparent:true,opacity:.8,depthWrite:false})
   for(let i=0;i<3;i++){
    const curve=new T.CatmullRomCurve3(Array.from({length:7},(_,k)=>V(.06*Math.sin(k*1.7+i),k*.08,0)))
    const line=new T.Mesh(new T.TubeGeometry(curve,20,.024,6,false),stink)
    line.position.set((i-1)*.15,.32,.05)
    f.base.add(line)
    undo.push(()=>{line.removeFromParent();line.geometry.dispose()})
    // Keeps drifting after the strike animation ends, for as long as the mess stays.
    line.onBeforeRender=()=>{
     const u=(performance.now()*.00045+i/3)%1
     line.position.y=.3+.42*u
     line.scale.setScalar(.75+.5*u)
     line.material.opacity=.8*Math.sin(Math.PI*u)
    }
   }
   undo.push(()=>stink.dispose())
   const fly=oval(0,.55,.05,.035,.028,.045,0x231d26)
   fly.onBeforeRender=()=>{
    const a=performance.now()*.0026
    fly.position.set(.36*Math.cos(a),.5+.1*Math.sin(a*2.7),.05+.28*Math.sin(a))
   }
  },
  // Three strikes. Earlier strikes rebuild already landed, so only the newest one animates.
  Sofa(f){
   const {p,save,track,hinge,drop,tin,group,stage,stuffing}=f
   // 1: the throw pillows fly.
   stage(1)
   for(const [i,k] of [9,13].entries()){
    const x=i?1:-1
    drop(p[k],x*.98,1.8+i*.51,i*.18,Math.PI/2,.16)
   }
   stuffing(6,1)
   if(f.level<2)return
   // 2: seat cushions flung off, back cushions slump, springs pop out of the deck.
   stage(2)
   drop(p[7],-1.25,2.3,0,Math.PI,.16)
   drop(p[11],1.4,2.7,.12,-Math.PI,.16)
   for(const [i,o] of [p[8],p[12]].entries()){
    save(o)
    const r=o.rotation.x
    track(t=>o.rotation.x=r+.5*smooth(t,.08+i*.06,.42+i*.06)+.06*Math.sin(14*t)*Math.exp(-4*t)*Number(t>.3))
   }
   for(const [i,x] of [-1.15,-.2,.95].entries()){
    const coil=group(x,.74,.15+.1*(i%2))
    for(let k=0;k<5;k++)tin(0,k*.06,0,.085-.008*(k%2),.018,0xc9cbd6,coil)
    track(t=>{
     const u=smooth(t,.1+i*.07,.3+i*.07)
     coil.scale.set(1,.05+u*(1+.35*Math.sin(18*(t-.3))*Math.exp(-5*Math.max(0,t-.3))),1)
     coil.rotation.z=.25*(i-1)*u
    })
   }
   stuffing(10,1.2)
   if(f.level<3)return
   // 3: an arm and the front-left leg snap off, a back cushion is launched and the frame sags.
   stage(3)
   drop(hinge([p[6]],V(-1.94,.85,0)),-3.05,1.15,0,Math.PI/2,.19)
   drop(hinge([p[1]],V(-1.84,.41,.66)),-2.5,2.05,.06,tau*1.5,.06)
   drop(p[8],-.5,3.1,.1,Math.PI*1.5,.17)
   const frame=hinge([p[0],p[2],p[3],p[4],p[5],p[10],p[12]],V(2.1,0,0))
   track(t=>{
    const settle=Math.max(0,t-.22)
    frame.rotation.z=.068*smooth(t,0,.22)+.022*Math.sin(19*settle)*Math.exp(-5*settle)*Number(t>.22)
   })
   stuffing(18,1.5)
  },
  Chair(f){
   f.drop(f.hinge(f.p.slice(-2),V(0,1.19,-.24)),.42,1.74,.03,Math.PI/2,.2)
   f.stuffing()
  },
  Bed(f){
   for(const [i,key] of ['Left pillow','Right pillow'].entries()){
    if(inRoom(items[key]))f.drop(items[key].group,i?1.97:-1.97,-.95+i*1.1,.16*i,Math.PI,.23)
   }
   if(inRoom(items.Quilt)){
    const q=f.save(items.Quilt.group),z=q.position.z
    f.track(t=>{q.position.z=z+.5*smooth(t,0,.6);q.rotation.y=.1*smooth(t,0,.48)})
   }
   f.stuffing()
  },
  Desk(f){
   f.sweep(['Keyboard','Mouse','Glass','Notebook'],1.84)
   if(inRoom(items.Monitor)){
    const m=f.save(items.Monitor.group)
    f.track(t=>m.rotation.x=.38*smooth(t,0,.52))
   }
  },
  'TV stand'(f){
   f.sweep(['Controller 1','Controller 2','Console'],1.69)
   if(inRoom(items.Television)){
    const tv=f.save(items.Television.group)
    f.track(t=>tv.rotation.z=-.18*smooth(t,0,.37))
   }
  },
  Shelf(f){
   if(inRoom(items.Books))for(let i=0;i<3;i++){
    const book=f.hinge(items.Books.pieces.filter(o=>o.userData.book===i),V(0,.05+i*.104,0),items.Books.group)
    f.drop(book,(i-1)*.58,1.04+i*.63,.13*i,Math.PI,.07)
   }
   f.sweep(['Plant','Vase'],1.26)
   const plank=f.save(f.p[0])
   f.track(t=>plank.rotation.z=-.22*smooth(t,0,.44))
  },
  Box(f){
   f.save(f.base)
   const h=f.base.scale.y
   f.track(t=>f.base.scale.y=h*(1-.75*smooth(t,0,.22)+.13*smooth(t,.22,.46)))
  },
  Slippers(f){
   const half=f.p.length/2
   for(const i of [0,1]){
    const side=i?1:-1
    f.drop(f.hinge(f.p.slice(i*half,(i+1)*half),V(.32*side,.18,0)),side*1.26,i?1.1:-.57,i*.1,Math.PI,.19)
   }
  },
  Window(f){
   // The sash slips off the fixed sill. Keep the glass and crossbar together.
   const frame=f.hinge(f.p.filter((_,i)=>i!==3),V())
   frame.name='Fallen window'
   const end=f.landing(0,1.65,1.25*f.base.scale.x)
   end.y+=.075*f.base.scale.z
   f.base.worldToLocal(end)
   f.track(t=>{
    const fall=smooth(t,.07,.94)
    const slide=smooth(t,0,.84)
    const impact=Math.max(0,t-.94)
    const bounce=Math.abs(Math.sin(impact*14))*Math.max(0,1-impact/.45)**2
    const tilt=Math.PI/2*fall-.065*bounce
    frame.rotation.x=-tilt
    frame.position.set(end.x*slide,end.y*fall*fall+.14*bounce,end.z*slide)
   })
  },
  Print(f){
   f.save(f.base)
   f.track(t=>f.base.rotation.z=.36*smooth(t,0,.36)+Math.sin(13*t)*Math.exp(-3*t)*.42)
  },
  Rug(f){
   // Replace the overlapping flat discs with adjoining bands so the pattern
   // follows the cloth. Work in rug coordinates for every color and size.
   const cloth=f.base.userData,patches=[]
   let amount=0,cleaning=false
   const bell=x=>Math.exp(-x*x)
   function height(x,z){
    const u=x+.38*z+.12*Math.sin(3*z)
    const fold=.43*bell((u+.58)/.23)*bell((z-.3)/1.65)
     +.31*bell((u-.25-.18*z)/.19)*bell((z+.2)/1.5)
     +.23*bell((x-1.1+.25*z)/.17)*bell((z-.35)/.95)
    const edge=smooth(Math.hypot(x,z),1.64,2.06)
    return fold+edge*(.11+.09*Math.sin(6*x-2*z)+.18*bell((x+.3)/.46))
   }
   for(const [i,o] of f.p.entries()){
    const original=o.geometry
    f.save(o)
    let geo
    if(i<7){
     const outer=original.parameters.radiusTop
     const inner=i<6?f.p[i+1].geometry.parameters.radiusTop:0
     geo=new T.RingGeometry(inner,outer,112,Math.ceil((outer-inner)*17))
     geo.rotateX(-Math.PI/2)
     geo.translate(0,.062,0)
    }else{
     o.updateMatrix()
     geo=original.clone().applyMatrix4(o.matrix).translate(0,.011,0)
    }
    o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.setScalar(1)
    const cast=o.castShadow
    o.geometry=geo
    o.castShadow=i<7
    undo.push(()=>{o.geometry=original;o.castShadow=cast;geo.dispose()})
    patches.push(geo)
   }
   const hem=new T.CylinderGeometry(2.06,2.06,.05,112,1,true)
   hem.translate(0,.037,0)
   const rim=new T.Mesh(hem,f.p[0].material)
   f.base.add(rim);patches.push(hem)
   undo.push(()=>{rim.removeFromParent();hem.dispose();delete cloth.flatten;delete cloth.lift})
   const grids=patches.map(geo=>{
    const attr=geo.attributes.position,rest=attr.array.slice(),lift=[]
    for(let i=0;i<attr.count;i++){
     const x=attr.getX(i),z=attr.getZ(i)
     lift.push(height(.79*x-.07*z,z))
    }
    return {geo,attr,rest,lift}
   })
   function drape(a){
    if(a===amount)return
    amount=a
    for(const {geo,attr,rest,lift} of grids){
     for(let i=0;i<attr.count;i++){
      const j=i*3,x=rest[j],z=rest[j+2]
      attr.setXYZ(i,x-a*(.21*x+.07*z),rest[j+1]+a*lift[i],z)
     }
     attr.needsUpdate=true
     geo.computeBoundingSphere()
    }
   }
   cloth.lift=p=>{
    const local=f.base.worldToLocal(p.clone())
    const x=(local.x+.07*amount*local.z)/(1-.21*amount)
    return Math.hypot(x,local.z)<=2.06?amount*height(.79*x-.07*local.z,local.z):0
   }
   cloth.flatten=progress=>{
    cleaning=true
    drape(1-smooth(progress,.12,1))
   }
   f.track(t=>{
    if(cleaning)return
    const settle=Math.max(0,t-.32)
    drape(smooth(t,0,.32)*(1+.18*Math.sin(17*settle)*Math.max(0,1-settle/.66)**2))
   })
  },
  Palm(f){
   f.save(f.base)
   f.track(t=>f.base.rotation.x=.34*smooth(t,0,.45))
   f.pool(.21,1,0x402633,.31,.65)
   for(let i=0;i<21;i++){
    const clod=f.oval(.34*Math.cos(i),.91,.25*Math.sin(i),.09,.07,.077,0x684531)
    f.drop(clod,.91*Math.cos(i*2.4),.8+(i%7)*.21,i*.018,Math.PI,.07)
   }
  },
  // The tub stays whole: it rocks on its feet, sloshes water over the front
  // rim, launches the duck and pops a tap knob. Bubbles rise and burst.
  Bathtub(f){
   const {p,base,save,track,hinge,drop,pool,oval}=f
   const tagged=n=>p.filter(o=>o.userData.tub===n)
   const splash=0x8fd3e8
   save(base)
   const tilt=base.rotation.x
   track(t=>base.rotation.x=tilt+.16*Math.sin(11*t)*Math.exp(-2.6*t)*smooth(t,0,.05))
   const water=save(tagged('water')[0]),level=water.position.y
   track(t=>water.position.y=level-.38*smooth(t,.05,1.1)+.03*Math.sin(16*t)*Math.exp(-3*t))
   tagged('bubble').forEach((b,i)=>{
    save(b)
    const y=b.position.y,s=b.scale.clone(),start=.08+i*.06,rise=.9+(i%3)*.35
    track(t=>{
     const u=smooth(t,start,start+rise)
     b.position.y=y+1.5*u+.1*Math.sin(9*t+i)
     b.scale.copy(s).multiplyScalar(1+.6*u)
     b.visible=u<.97
    })
   })
   const duck=hinge(tagged('duck'),V(.72,1.2,.18))
   const land=drop(duck,1.3,2.35,.06,Math.PI*3,.16)
   const knob=hinge(tagged('knob').slice(0,1),V(-1.66,1.52,-.24))
   drop(knob,-2.1,1.4,.18,tau*2,.09)
   for(let i=0;i<22;i++){
    const x=-1.3+(i%11)*.26,drip=oval(x,1.12,.7,.08,.06,.08,splash)
    drop(drip,x*1.1+Math.sin(i*3)*.3,1.15+(i%4)*.32+(i>10?.35:0),.04+i*.035,.4,.05)
   }
   pool(0,1.55,splash,.32,1.25)
   pool(1.4,2.2,splash,.7,.5,land)
  },
  // Cabinet doors swing open, plates and the mug slide off, soap tips over
  // and the tap sprays a puddle in front.
  Sink(f){
   const {p,save,track,hinge,drop,pool,oval,block}=f
   const tagged=n=>p.filter(o=>o.userData.sink===n)
   block(0,.74,.685,1.98,1.12,.02,0x2c2433)
   block(0,.4,.42,1.9,.04,.5,0x4d7f93)
   for(const [x,side] of [[-1.03,-1],[1.03,1]]){
    const door=hinge(tagged(side<0?'left':'right'),V(x,0,.76))
    track(t=>door.rotation.y=side*(1.45*smooth(t,.04,.5)+.12*Math.sin(14*(t-.5))*Math.exp(-6*(t-.5))*Number(t>.5)))
   }
   for(let i=0;i<2;i++){
    const bottle=f.group(-.4+i*.7,.62,.35)
    f.tin(0,0,0,.1,.38,[0x6fb35a,0xffae39][i],bottle);f.tin(0,.24,0,.04,.1,ivory,bottle)
    drop(bottle,-.6+i*1.3,1.5+i*.4,.35+i*.12,Math.PI/2,.1)
   }
   tagged('dish').forEach((o,i)=>drop(hinge([o],o.position.clone()),.5+i*.42,1.25+(i%2)*.55,.08+i*.07,i===3?Math.PI/2:tau,.12))
   const soap=hinge(tagged('soap'),V(.34,1.76,-.52))
   drop(soap,.2,1.6,.18,Math.PI/2,.09)
   const knob=hinge(tagged('knob').slice(1),V(-.06,1.68,-.56))
   drop(knob,.9,1.9,.22,tau*2,.075)
   for(let i=0;i<14;i++){
    const drip=oval(-.3+Math.sin(i*2)*.3,1.7,.6,.06,.05,.06,0x8fd3e8)
    drop(drip,-.3+Math.sin(i*2.4)*.8,1.2+(i%4)*.28,.12+i*.05,.4,.045)
   }
   pool(-.2,1.45,0x8fd3e8,.4,.85)
  },
  // The basin rocks on its pedestal; cup, brushes, soap and a knob fly off.
  Washbasin(f){
   const {p,base,save,track,hinge,drop,pool,oval}=f
   const tagged=n=>p.filter(o=>o.userData.basin===n)
   save(base)
   const tilt=base.rotation.x
   track(t=>base.rotation.x=tilt+.2*Math.sin(12*t)*Math.exp(-2.8*t)*smooth(t,0,.04))
   const cup=hinge(tagged('cup'),V(.46,1.76,-.44))
   drop(cup,.85,1.3,.06,Math.PI*1.5,.08)
   const soap=hinge(tagged('soap'),V(-.44,1.68,-.44))
   drop(soap,-.9,1.1,.12,tau,.04)
   const knob=hinge(tagged('knob').slice(0,1),V(-.25,1.71,-.46))
   drop(knob,-.5,1.7,.2,tau*2,.065)
   for(let i=0;i<10;i++){
    const drip=oval(Math.sin(i*2)*.3,1.5,.3,.05,.045,.05,0x8fd3e8)
    drop(drip,Math.sin(i*2.4)*.7,.9+(i%3)*.3,.1+i*.06,.4,.04)
   }
   pool(0,1.1,0x8fd3e8,.35,.6)
  },
  Stool(f){
   f.save(f.base)
   const y=f.base.position.y
   f.track(t=>{
    const a=Math.PI/2*smooth(t,0,.51)
    f.base.rotation.x=a;f.base.position.y=y+.45*Math.sin(a)
   })
  }
 }
 function play(name,animate,level=1){
  const {group:base,pieces:p}=items[name],tracks=[]
  // Parts from earlier strikes are sampled late enough to have landed.
  let shift=0
  const track=fn=>{const s=shift;tracks.push(t=>fn(t+s))}
  const stage=k=>shift=k<level?10:0
  function save(o){
   const parent=o.parent,position=o.position.clone(),rotation=o.quaternion.clone(),scale=o.scale.clone(),visible=o.visible
   undo.push(()=>{
    if(o.parent!==parent)parent.add(o)
    o.position.copy(position);o.quaternion.copy(rotation);o.scale.copy(scale);o.visible=visible
   })
   return o
  }
  function add(o,x,y,z,parent=base){
   o.position.set(x,y,z);parent.add(o)
   undo.push(()=>o.removeFromParent())
   return o
  }
  function group(x,y,z,parent){return add(new T.Group(),x,y,z,parent)}
  function shape(geometry){
   return (x,y,z,w,h,d,c,parent)=>{
    const o=new T.Mesh(geometry,c.isMaterial?c:paint(c))
    o.scale.set(w,h,d);o.castShadow=true;o.receiveShadow=true
    return add(o,x,y,z,parent)
   }
  }
  const block=shape(cube),oval=shape(sphere),can=shape(cylinder)
  const tin=(x,y,z,r,h,c,parent)=>can(x,y,z,r,h,r,c,parent)
  function hinge(parts,pivot,parent=base){
   const joint=group(...pivot.toArray(),parent)
   for(const o of parts){
    save(o)
    joint.add(o);o.position.sub(pivot)
   }
   return joint
  }
  // Project each landing into the room. Test more than one angle when
  // the furniture faces a wall or another large object.
  function landing(x,z,r){
   const desired=base.localToWorld(V(x,0,z))
   const origin=base.getWorldPosition(V()).setY(0)
   const delta=desired.clone().setY(0).sub(origin)
   const solids=Object.entries(catFixtures).filter(([n,f])=>f.solid&&inRoom(items[n]))
   let best,penalty=Infinity
   for(const a of [0,.44,-.44,.9,-.9,1.57,-1.57,2.4,-2.4,Math.PI]){
    const end=delta.clone().applyAxisAngle(V(0,1,0),a).add(origin)
    end.x=clamp(end.x,-5.16+inset+r,5.38-inset-r);end.z=clamp(end.z,-3.74+r,4.06-r)
    let cost=end.distanceToSquared(desired)
    for(const [n,f] of solids){
     const local=items[n].group.worldToLocal(end.clone())
     const dx=f.solid[0]+r-Math.abs(local.x),dz=f.solid[1]+r-Math.abs(local.z)
     if(dx>0&&dz>0)cost+=25+Math.min(dx,dz)
    }
    if(cost<penalty){penalty=cost;best=end}
    if(cost<.001)break
   }
   const rug=items.Rug
   best.y=inRoom(rug)&&rug.group.worldToLocal(best.clone()).setY(0).length()<2.06?.084:.014
   return best
  }
  function drop(o,x,z,delay,spin,r){
   save(o)
   const start=o.position.clone(),end=landing(x,z,r)
   const height=o.getWorldPosition(V()).y
   end.y+=r
   const destination=o.parent.worldToLocal(end.clone())
   const rotation=o.rotation.clone()
   const duration=.27+Math.sqrt(Math.max(0,height))*.31
   const tilt=Math.sin(x*13+z*9)*.57
   track(t=>{
    const u=clamp((t-delay)/duration,0,1)
    const bounce=clamp((t-delay-duration)/.34,0,1)
    const f=1-(1-u)**1.25
    o.position.lerpVectors(start,destination,f)
    o.position.y=start.y+(destination.y-start.y)*u*u+.66*u*(1-u)+.13*(1-bounce)*Math.abs(Math.sin(tau*bounce))
    o.rotation.set(rotation.x+spin*(.92*f+.08*bounce),rotation.y+tilt*f,rotation.z)
   })
   return end
  }
  function pool(x,z,color,delay,r,source){
   const end=landing(x,z,.14)
   if(source&&end.distanceTo(source)>.77){end.x=source.x;end.z=source.z}
   end.x=clamp(end.x,-5.3+inset+r,5.4-inset-r);end.z=clamp(end.z,-3.8+r,4.15-r)
   const puddle=group(...end.toArray(),scene)
   puddle.name='Spill'
   for(let i=0;i<10;i++){
    const a=tau*i/10,offset=i===0?0:r*.68
    const size=i===0?r:.51*r
    oval(Math.cos(a)*offset,0,Math.sin(a)*offset*.73,size,.015,size*.73,color,puddle).castShadow=false
   }
   for(let i=0;i<7;i++){
    const a=i*2.4
    oval(1.45*r*Math.cos(a),0,1.22*r*Math.sin(a),.068,.016,.047,color,puddle).castShadow=false
   }
   track(t=>{
    puddle.visible=t>delay
    const s=.02+.98*smooth(t,delay,delay+1.12)
    puddle.scale.set(s,1,s)
   })
  }
  function sweep(names,edge){
   names.filter(n=>inRoom(items[n])).forEach((n,i)=>{
    const o=items[n].group
    drop(o,o.position.x*.89,edge+.42*(i%2),i*.12,n==='Vase'||n==='Glass'?Math.PI/2:tau,.11)
   })
  }
  function stuffing(count=16,spread=1){
   for(let i=0;i<count;i++){
    const tuft=oval(Math.sin(i)*.46,1.13,.2,.084,.07,.095,ivory)
    drop(tuft,1.58*spread*Math.cos(i*2.4+count),(1.15+i%5*.34)*spread,i*.026,Math.PI,.064)
   }
  }
  reactions[name]({p,base,save,group,block,oval,tin,track,hinge,landing,drop,pool,sweep,stuffing,stage,level})
  for(const fn of tracks)fn(animate?0:4)
  repairs.set(name,undo.splice(0))
  if(animate)live.set(name,{tracks,time:0})
 }
 function repair(name){
  live.delete(name)
  const actions=repairs.get(name)
  if(!actions)return
  while(actions.length)actions.pop()()
  repairs.delete(name)
 }
 return {
  has:name=>Object.hasOwn(reactions,name),play,
  step(dt){
   for(const [name,a] of live){
    a.time+=dt
    for(const fn of a.tracks)fn(a.time)
    if(a.time>=4)live.delete(name)
   }
  },
  repair,clear(){for(const name of [...repairs.keys()].reverse())repair(name)}
 }
}
