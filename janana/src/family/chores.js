// Dad's everyday tasks. Each one has a room, a spot at its furniture, a base move, props, and
// targets his hands follow, so he keeps at it until he is told to stop.
// Props and hands use his own frame: x to his left, y up from the floor, z forward.
function createChores(){
 const V=(...a)=>new T.Vector3(...a),up=V(0,1,0),{sin,cos,PI}=Math
 const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
 const wood=0x9b5643,oak=0xe79b65,steel=0xa0b7ad,foam=0xffffff,ink=0x2a2636

 // ---- Props ----
 function kit(){
  // `fixed` stays with the furniture, the rest with him.
  const group=new T.Group(),fixed=new T.Group(),movers=[]
  const add=(geo,color,[x,y,z],[w,h,d],parent=group)=>{
   const o=new T.Mesh(shaped(geo),typeof color==='number'?paint(color):color)
   o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=true;parent.add(o);return o
  }
  const block=(color,at,size,parent)=>add(cube,color,at,size,parent)
  const lump=(color,at,size,parent)=>add(pebble,color,at,size.length?size:[size,size,size],parent)
  const joint=(x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);group.add(g);return g}
  // Small pieces that rise, fall or drift in a loop. path(u,i) gives their place.
  function stream(n,color,size,life,path,geo=pebble,parent=group){
   const all=Array.from({length:n},()=>add(geo,color,[0,0,0],[size,size,size],parent))
   for(const o of all)o.castShadow=false
   movers.push(t=>all.forEach((o,i)=>{
    const u=(t/life+i/n)%1
    o.position.set(...path(u,i));o.scale.setScalar(Math.max(.001,size*(.6+.4*sin(i*7))*Math.min(1,5*u,5*(1-u))))
   }))
  }
  // A wooden step, so he can see over the counter.
  const step=h=>{block(oak,[0,h-.05,0],[1,.1,.62]);for(const x of [-.4,.4])block(wood,[x,(h-.1)/2,0],[.12,h-.1,.54])}
  return {group,fixed,movers,block,lump,joint,stream,step}
 }
 // A round of soft foam pieces.
 const heap=(k,n,r,[x,y,z],size,parent)=>{for(let i=0;i<n;i++)k.lump(foam,[x+r*cos(i*2.4)*(.6+.4*(i%3)/2),y+.03*(i%3),z+r*sin(i*2.4)*(.6+.4*(i%3)/2)],size*(.75+.25*sin(i*5)),parent)}

 // Lines of code scroll over the desk monitor.
 let code=null
 function codeScreen(){
  if(!code){
   const c=document.createElement('canvas');c.width=128;c.height=64
   const map=new T.CanvasTexture(c);map.magFilter=T.NearestFilter;map.minFilter=T.LinearFilter;map.colorSpace=T.SRGBColorSpace
   code={c,map,line:-1,pane:new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map}))}
  }
  return code
 }
 function type(screen,t){
  const line=Math.floor(t*3)
  if(line===screen.line)return
  screen.line=line
  const g=screen.c.getContext('2d'),inks=['#7ee0c0','#ffd36b','#f58fb0','#8fc7ff','#f4efe4']
  g.fillStyle='#1b1f38';g.fillRect(0,0,128,64)
  for(let row=0;row<8;row++){
   const n=line-7+row
   if(n<0)continue
   let x=6+8*(Math.abs(n*5)%4)
   for(let w=0;w<2+n%3;w++){const len=8+(n*7+w*13)%22;g.fillStyle=inks[(n+w*2)%5];g.fillRect(x,4+row*7,len,3);x+=len+4}
  }
  screen.map.needsUpdate=true
 }

 // Letters that drift up from a sleeper.
 function snore(k,z=-1){
  const letters=[0,1,2].map(()=>{const g=k.joint();k.block(0x5b4fa0,[0,.13,0],[.26,.06,.05],g);k.block(0x5b4fa0,[0,-.13,0],[.26,.06,.05],g);k.block(0x5b4fa0,[0,0,0],[.06,.3,.05],g).rotation.z=-.75;return g})
  return t=>letters.forEach((g,i)=>{const u=(t/3.6+i/3)%1;g.position.set(.35+.35*u+.1*sin(u*7),2.3+1.2*u,z);g.quaternion.copy(k.group.quaternion).invert().multiply(camera.quaternion);g.scale.setScalar(Math.max(.001,(.6+u)*Math.min(1,5*u,5*(1-u))))})
 }
 // Dad's own quilt, reshaped over his body while he sleeps. All sizes are in the bed's space.
 function blanket(){
  if(!inRoom(items.Quilt))return null
  const [cloth,fold]=items.Quilt.pieces,bed=items.Bed.group,FOOT=2.55
  // [z, height] along his body, from the chest to past his feet.
  const ridge=[[-1.36,2.12],[-.8,2.06],[-.3,1.92],[0,1.75],[.45,1.06]]
  function body(z){
   if(z<=ridge[0][0])return ridge[0][1]
   for(let i=1;i<ridge.length;i++)if(z<ridge[i][0]){const [a,h]=ridge[i-1],[b,g]=ridge[i];return h+(g-h)*smooth(z,a,b)}
   return 0
  }
  function height(x,z,on,t){
   const flat=fabric(x,z),breath=.035*sin(t*1.7)*(1-smooth(z,-1,0))
   return flat+on*Math.max(0,body(z)+breath-flat)*(1-smooth(Math.abs(x-.7),.36,.98))
  }
  const make=(old,rows,at)=>{
   const g=new T.BufferGeometry(),index=[]
   g.setAttribute('position',new T.BufferAttribute(new Float32Array(25*rows*3),3))
   const uv=old.geometry.attributes.uv
   if(uv.count===25*rows)g.setAttribute('uv',uv.clone())
   for(let j=1;j<rows;j++)for(let i=1;i<25;i++){const n=j*25+i;index.push(n-26,n-1,n,n-26,n,n-25)}
   g.setIndex(index)
   return {old,was:old.geometry,g,rows,at}
  }
  const sheets=[
   make(cloth,19,(v,edge)=>[edge+(FOOT-edge)*v,0]),
   make(fold,5,(v,edge)=>[edge-.24+.46*v,.05+.05*sin(PI*v)])
  ]
  for(const s of sheets)s.old.geometry=s.g
  const m=new T.Matrix4(),p=V()
  return {height,pull(edge,on,t){
   bed.updateMatrixWorld(true)
   for(const s of sheets){
    s.old.updateWorldMatrix(true,false)
    m.copy(s.old.matrixWorld).invert().multiply(bed.matrixWorld)
    const pos=s.g.attributes.position
    for(let j=0;j<s.rows;j++)for(let i=0;i<25;i++){
     const x=-1.546+i*.135,[z,up]=s.at(j/(s.rows-1),edge)
     // Pushed down, the cloth bunches up.
     const bunch=.07*Math.max(0,edge+1)*Math.abs(sin(z*9+x))
     p.set(x+.09*smooth(x,1.3,1.56),height(x,z,on,t)+up+bunch+.02,z+.04*sin(x*3)).applyMatrix4(m)
     pos.setXYZ(j*25+i,p.x,p.y,p.z)
    }
    pos.needsUpdate=true;s.g.computeVertexNormals();s.g.computeBoundingSphere();s.g.computeBoundingBox()
   }
  },restore(){for(const s of sheets){s.old.geometry=s.was;s.g.dispose()}}}
 }

 // spot: where he stands in the furniture's own space, `face` his turn there, `y` his height.
 // build: makes the props and returns act(t), which moves them and gives hand targets.
 const list=[
  {key:'work',label:'Work at the computer',room:'Bedroom',item:'Desk',spot:[.035,.73],face:PI,y:.34,clip:'Sit_Chair_Idle',build(k){
   k.block(0x3d5a73,[0,.96,-.57],[.92,.14,.8]);k.block(0x3d5a73,[0,1.42,-1.02],[.86,.62,.12])
   k.block(ink,[0,.5,-.57],[.14,.86,.14]);k.block(ink,[0,.08,-.57],[.95,.1,.14]);k.block(ink,[0,.08,-.57],[.14,.1,.95])
   const pane=items.Monitor.pieces.find(o=>o.userData.screen),screen=codeScreen()
   if(pane&&inRoom(items.Monitor)){
    const {width,height}=pane.geometry.parameters
    screen.pane.scale.set(width,height,1);screen.pane.position.z=.012;pane.add(screen.pane)
   }
   return {act(t){
    type(screen,t)
    // Bursts of typing, then a reach for the mouse.
    const rest=smooth(t%7,5,5.4)*(1-smooth(t%7,6.5,6.95)),tap=(s,r)=>.06*Math.max(0,sin(t*r+s))
    return {l:[.2+.05*sin(t*3),1.52+tap(0,19),.06],r:[-.2-.62*rest+.05*sin(t*2.3+1)*(1+rest),1.52+tap(2,23)*(1-rest),.06-.03*rest]}
   },end(){screen.pane.removeFromParent()}}
  }},
  {key:'dishes',label:'Wash the dishes',room:'Kitchen & living',item:'Sink',spot:[-.3,1.1],face:PI,side:{x:-.3,out:.62,z:1.16,face:1.95},y:.42,clip:'Idle_A',build(k){
   k.step(.42);heap(k,9,.34,[-.3,1.64,.08],.13,k.fixed)
   const plates=[0xffebc2,0xf3c27a,0x8fc7d8].map(c=>{
    const g=k.joint();k.block(c,[0,0,0],[.5,.36,.05],g);k.block(c,[0,0,0],[.36,.5,.05],g);k.block(0xffffff,[0,0,-.03],[.24,.24,.03],g);return g
   })
   const sponge=k.joint();k.block(0xffd23f,[0,0,0],[.2,.13,.08],sponge);k.block(0x6fb35a,[0,0,.05],[.2,.13,.04],sponge)
   k.stream(6,0x9fdcf0,.05,.4,(u,i)=>[-.3+.02*sin(i*4),2-.4*u,-.18],cube,k.fixed)
   k.stream(9,0xe9fbff,.075,2.6,(u,i)=>[-.3+.45*sin(i*2.4)+.08*sin(u*9+i),1.7+1.1*u,.2+.25*cos(i*3)],pebble,k.fixed)
   return {act(t){
    // Scrub, dip it in the water, take the next one.
    const u=t%4.4,dip=smooth(u,3,3.4)*(1-smooth(u,4,4.4)),n=Math.floor((t+.75)/4.4)%3
    const x=.1+.03*sin(t*5),y=1.98-.32*dip,z=.62+.2*dip
    plates.forEach((g,i)=>{g.visible=i===n;g.position.set(x,y,z);g.rotation.set(-.35,.25,.1*sin(t*5))})
    const a=t*9,sx=x-.02+.11*cos(a),sy=y+.11*sin(a)
    sponge.position.set(sx-.03,sy,z-.08)
    return {l:[x+.26,y-.06,z-.03],r:[sx-.12,sy-.04,z-.13]}
   }}
  }},
  {key:'cook',label:'Cook dinner',room:'Kitchen & living',item:'Stove',spot:[.42,1.3],face:PI,side:{x:0,out:.95,z:1.3,face:2.1},y:.5,clip:'Idle_A',build(k){
   k.step(.5)
   // The pot steps aside for the frying pan.
   const pot=items.Stove.pieces.slice(-3);for(const o of pot)o.visible=false
   const pan=k.joint()
   k.lump(ink,[0,0,0],[.36,.06,.36],pan);k.lump(0x57506a,[0,.04,0],[.29,.04,.29],pan);k.block(wood,[0,.03,-.5],[.09,.07,.42],pan)
   const cake=k.lump(0xf0b45c,[0,0,0],[.22,.045,.22]),turner=k.joint()
   k.block(steel,[0,0,.42],[.17,.03,.2],turner);k.block(ink,[0,0,.15],[.05,.05,.42],turner)
   k.stream(7,0xf4efe4,.11,2,(u,i)=>[-.1+.18*sin(i*2.4)+.06*sin(u*8+i),1.9+1.15*u,.9+.1*cos(i*3)])
   return {act(t){
    // Shake the pan, then flip.
    const u=t%2.8,f=Math.min(1,Math.max(0,(u-1.7)/.8)),jerk=.13*sin(PI*Math.min(1,Math.max(0,(u-1.5)/.4)))
    const px=-.12+.03*sin(t*8)*(u<1.4),py=1.75+jerk
    pan.position.set(px,py,.86);pan.rotation.x=-.8*jerk
    cake.position.set(px,py+.09+3.4*f*(1-f),.86);cake.rotation.x=f*PI*2
    turner.position.set(.34,1.93+.05*sin(t*3),.36);turner.rotation.set(.12*sin(t*3),-.35,0)
    return {r:[px,py+.03,.24],l:[.36,1.92+.05*sin(t*3),.3]}
   },end(){for(const o of pot)o.visible=true}}
  }},
  {key:'mop',label:'Mop the floor',room:'Kitchen & living',clip:'Idle_A',roam:true,build(k){
   const mop=k.joint()
   k.block(0xd9a066,[0,.98,0],[.06,1.75,.06],mop);k.block(0xc9423a,[0,.16,0],[.4,.1,.16],mop)
   for(let i=0;i<6;i++)k.block(0xf4efe4,[-.2+i*.08,.06,.02*(i%2)],[.07,.14,.26],mop)
   k.stream(8,0xe9fbff,.08,1.5,(u,i)=>[.7*sin(i*2.4),.06+.35*u,.85+.2*cos(i*3)])
   return {act(t){
    const s=sin(t*3.6)
    mop.position.set(.45*s,0,.86+.12*cos(t*3.6));mop.rotation.set(-.32,0,.24*s)
    const grip=h=>mop.localToWorld(V(0,h,0)).toArray()
    return {world:true,l:grip(1.5),r:grip(1.08)}
   }}
  }},
  {key:'bath',label:'Take a bath',room:'Bathroom',item:'Bathtub',clip:'Sit_Floor_Idle',y:.5,bare:true,
   spot:item=>[[-.45,0],PI/2,item],flip:[[.5,0],-PI/2],build(k){
   heap(k,14,.62,[0,1.12,.05],.2)
   // A foam hat.
   const hat=k.joint();for(const [x,y,z,s] of [[0,0,0,.26],[.2,-.06,.05,.17],[-.2,-.05,0,.18],[0,.2,0,.15]])k.lump(foam,[x,y,z],s,hat)
   const brush=k.joint();k.block(oak,[0,.18,0],[.06,.5,.06],brush);k.block(oak,[0,.46,0],[.18,.2,.07],brush);k.block(0xf4efe4,[0,.46,-.07],[.15,.17,.08],brush)
   k.stream(12,0xe9fbff,.085,3.6,(u,i)=>[.75*sin(i*2.4)+.12*sin(u*8+i),1.2+1.9*u,.55*cos(i*3.1)])
   return {hat,act(t){
    const a=t*5,scrub=.13*sin(a),splash=Math.max(0,sin(t*1.6))
    brush.position.set(-.52,1.45+scrub,.24);brush.rotation.set(-.35,0,-.25)
    return {r:[-.52,1.5+scrub,.24],l:[.5,1.18+.32*splash*Math.abs(sin(t*6)),.34]}
   }}
  }},
  {key:'teeth',label:'Brush his teeth',room:'Bathroom',item:'Washbasin',spot:[0,1.02],aside:true,y:.36,clip:'Idle_B',build(k,m){
   // m puts the brush in the hand nearer to us.
   k.step(.36)
   const brush=k.joint();k.block(0xf27fa0,[.22*m,0,0],[.5,.08,.08],brush);k.block(0xffffff,[0,.02,-.05],[.16,.09,.1],brush)
   for(let i=0;i<4;i++)k.lump(foam,[-.13+.09*i,1.98-.05*(i%2),.62],.08)
   k.stream(6,0xe9fbff,.055,1.8,(u,i)=>[.2*sin(i*2.4),2.02+.7*u,.74+.1*u])
   return {act(t){
    const s=.075*sin(t*13)*(t%5<4)
    brush.position.set(s,2.04,.74)
    const far=[-.42*m,1.62,.3],near=[.42*m+s,1.98,.66]
    return m>0?{l:near,r:far}:{r:near,l:far}
   }}
  }},
  {key:'tv',label:'Watch TV',room:'Kitchen & living',item:'Sofa',spot:[.45,.72],face:0,y:.3,clip:'Sit_Chair_Idle',build(k){
   const bowl=k.joint(.12,1.36,-.12)
   k.block(0xc9423a,[0,0,0],[.44,.2,.38],bowl);k.block(0xffffff,[0,0,0],[.15,.205,.385],bowl)
   for(let i=0;i<8;i++)k.lump(i%3?0xfff3cf:0xffdf7c,[.14*sin(i*2.4),.13,.12*cos(i*2.4)],.075,bowl)
   const corn=k.lump(0xfff3cf,[0,0,0],.06)
   return {act(t){
    // From the bowl to his mouth and back.
    const u=t%3.2,lift=smooth(u,.7,1.2)*(1-smooth(u,1.8,2.3)),r=[-.06-.1*lift,1.56+.24*lift,-.1+.12*lift]
    corn.visible=u>.6&&u<1.7;corn.position.set(r[0]+.08,r[1]+.06,r[2]+.08)
    return {l:[.38,1.32,-.14],r}
   }}
  }},
  {key:'laundry',label:'Do the laundry',room:'Bathroom',item:'Washer',spot:[0,1.12],face:PI,side:{x:0,out:.9,z:1.14,face:2.05},y:.3,clip:'Idle_A',build(k){
   k.step(.3)
   const colours=[0xc9423a,0x4e8fd0,0xffd36b,0x6fb35a,0xf58fb0],{fixed}=k
   // The load turns behind the glass.
   const drum=new T.Group();drum.position.set(0,.76,.775);fixed.add(drum)
   colours.forEach((c,i)=>k.lump(c,[.17*cos(i*1.26),.17*sin(i*1.26),0],[.13,.1,.02],drum))
   // A basket on top, and the pile he has folded.
   k.block(0xd9a066,[-.36,1.79,-.1],[.6,.24,.66],fixed)
   colours.forEach((c,i)=>k.lump(c,[-.36+.16*sin(i*2.4),1.94,-.1+.18*cos(i*2.4)],[.15,.1,.15],fixed))
   const pile=colours.map((c,i)=>k.block(c,[.4,1.73+.09*i,-.1],[.5,.08,.42],fixed))
   const halves=colours.map(c=>[1,-1].map(s=>k.block(c,[0,0,0],[.3,.42,.05])))
   k.stream(6,0xe9fbff,.07,2.8,(u,i)=>[.5*sin(i*2.4),1.75+1.2*u,.3+.2*cos(i*3)],pebble,fixed)
   return {act(t){
    // Hold it up, fold the sides together, lay it on the pile.
    const n=Math.floor(t/2.6),u=t%2.6,shut=smooth(u,.7,1.3),lay=smooth(u,1.6,2.1)*(1-smooth(u,2.35,2.6)),half=.3-.17*shut
    drum.rotation.z=-t*3.5
    pile.forEach((o,i)=>o.visible=i<(n%6)+(u>2.1))
    const y=1.86+.04*sin(t*4)-.12*lay,z=.6+.16*lay
    halves.forEach((pair,i)=>pair.forEach((o,j)=>{o.visible=i===n%5&&u<2.1;const s=j?-1:1;o.position.set(s*half/2,y,z+.05*shut*s);o.rotation.y=s*.5*shut}))
    return {l:[half+.06,y+.08,z-.04],r:[-half-.06,y+.08,z-.04]}
   }}
  }},
  {key:'nap',label:'Go to bed',room:'Bedroom',item:'Bed',spot:[.7,-.12],face:0,y:1.08,clip:'Death_A_Pose',asleep:true,build(k){
   const letters=snore(k,-1.6),quilt=blanket()
   return {act(t){
    letters(t)
    // Kick the quilt down, lie back, then pull it up to the chin.
    const edge=.75*smooth(t,0,.45)*(1-smooth(t,1.1,2.4))-1.36*smooth(t,1.1,2.4)-1.34*(1-smooth(t,0,.45))
    quilt?.pull(edge,smooth(t,.3,.9),t)
    // His hands hold the edge.
    const y=quilt?quilt.height(.7,Math.max(edge,-1.3),smooth(t,.3,.9),t)+.1:1.9
    return {tilt:.17,nod:.55,l:[.27,y-.02,edge+.2],r:[-.27,y-.02,edge+.2]}
   },end(){quilt?.restore()}}
  }},
  {key:'water',label:'Water the palm',room:'Hallway',item:'Palm',around:1.55,clip:'Idle_A',build(k){
   const can=k.joint();k.block(0xc9423a,[0,0,0],[.3,.34,.32],can);k.block(0xc9423a,[0,.05,.32],[.08,.08,.42],can).rotation.x=-.5
   k.block(0xffd23f,[0,.17,.52],[.17,.08,.1],can);k.block(0xffd23f,[0,.05,-.24],[.07,.3,.07],can);k.block(0xffd23f,[0,.2,-.14],[.07,.06,.26],can)
   k.stream(12,0x9fdcf0,.05,.55,(u,i)=>[-.08+.07*sin(i*2.4),1.42-.75*u*u-.1*u,.98+.4*u+.03*cos(i*3)],cube)
   return {act(t){
    can.position.set(-.08+.05*sin(t*1.8),1.46+.03*sin(t*2.4),.5);can.rotation.x=.42+.08*sin(t*1.8)
    return {r:[can.position.x-.04,1.52,.28],l:[can.position.x+.2,1.4,.46]}
   }}
  }}
 ]
 // What Girl and Kid get up to in their own room. They start these by themselves.
 const games=[
  {key:'blocks',item:'Toy blocks',spot:[0,-.95],face:0,y:0,clip:'Sit_Floor_Idle',build(k){
   const colours=[0xc9423a,0xffd36b,0x6fb35a,0x4e8fd0,0xf58fb0]
   const tower=colours.map(c=>k.block(c,[0,0,0],[.24,.22,.24]))
   return {act(t){
    // Stack five, then knock them over.
    const u=t%9,n=Math.min(4,Math.floor(u/1.4)),f=Math.min(1,u/1.4-n),fall=smooth(u,7.6,8.4)
    let grip=[.1,.5,.45]
    tower.forEach((o,i)=>{
     const up=.15+.22*i
     o.visible=i<=n
     o.position.set(0,up,.95);o.rotation.set(0,.25*sin(i*3),0)
     if(i===n&&u<7){const s=smooth(f,.1,.9);o.position.set(.5*(1-s),up+.25*sin(PI*s),.55+.4*s);grip=[o.position.x+.05,o.position.y,o.position.z-.12]}
     if(fall){o.position.set(.5*fall*sin(i*2.4+1),up+(.13-up)*fall,.95+.35*fall*cos(i*2.4));o.rotation.z=fall*i}
    })
    if(u>7)grip=[-.2+.4*smooth(u,7.3,7.8),.7,.75]
    return {r:[-.36,.36+.1*Math.max(0,sin(t*2)),.36],l:grip}
   }}
  }},
  {key:'horse',item:'Rocking horse',spot:[0,.3],face:0,y:.42,clip:'Sit_Chair_Idle',build(k){
   const g=items['Rocking horse'].group,order=g.rotation.order,y=g.rotation.y
   g.rotation.order='YXZ'
   return {act(t){
    const tilt=.17*sin(t*4.2);g.rotation.set(tilt,y,0)
    return {tilt,l:[.27,1.32,.26],r:[-.27,1.32,.26]}
   },end(){g.rotation.set(0,y,0);g.rotation.order=order}}
  }},
  {key:'read',item:'Play tent',spot:[0,.25],face:0,y:.05,clip:'Sit_Floor_Idle',build(k){
   const book=k.joint(0,.62,.5);book.rotation.x=-.9
   for(const s of [-1,1]){k.block(0xc9423a,[.16*s,0,-.02],[.32,.42,.03],book).rotation.y=-.25*s;k.block(0xfff6e4,[.15*s,0,.01],[.28,.37,.03],book).rotation.y=-.25*s}
   const page=k.joint(0,.02,.03);book.add(page);k.block(0xffffff,[.14,0,0],[.28,.36,.012],page)
   return {act(t){
    page.rotation.y=-PI*smooth(t%3.4,2.4,3.1)
    return {l:[.32,.6,.45],r:[-.32+.5*smooth(t%3.4,2,2.4)*(1-smooth(t%3.4,2.9,3.3)),.6,.47]}
   }}
  }},
  ...['Girl bed','Kid bed'].flatMap(item=>{
   const who=item==='Girl bed'?'girl':'kid'
   return [
    {key:'bounce-'+who,who,item,spot:[0,.35],face:0,y:.74,clip:'Jump_Idle',build(k){
     return {act(t){
      const u=t*1.5%1,lift=.85*4*u*(1-u),wave=.12*sin(t*12)
      return {lift,l:[.5,1.45+.5*lift+wave,.1],r:[-.5,1.45+.5*lift-wave,.1]}
     }}
    }},
    {key:'sleep-'+who,who,item,spot:[0,-.55],face:0,y:.76,clip:'Lie_Idle',asleep:true,build:k=>{const letters=snore(k);return {act(t){letters(t);return null}}}}
   ]
  })
 ]
 // Dinner time: Dad takes the bench, Girl and Kid the two chairs, each with a plate and fork.
 const meals=[['dad',0,-1.2,0,.08,.74,1.6],['girl',-.72,1.09,PI,.2,.6,1.45],['kid',.72,1.09,PI,.24,.6,1.38]].map(([who,x,z,face,y,far,mouth])=>(
  {key:'eat-'+who,label:'Dinner time',room:'Kitchen & living',item:'Table',spot:[x,z],face,y,clip:'Sit_Chair_Idle',build(k){
   // Noodles and chopsticks for the children, a plate and fork for Dad.
   const noodles=who!=='dad',yellow=0xffdc6e,u0=who.length*.9
   let strands=[]
   if(noodles){
    const bowl=who==='girl'?0xd65541:0x419dba
    k.block(0xfff9e9,[0,1.045,far],[.2,.04,.2]);k.block(bowl,[0,1.11,far],[.34,.1,.34]);k.block(0xfff9e9,[0,1.17,far],[.38,.025,.38])
    for(let i=0;i<16;i++)k.lump(yellow,[.12*sin(i*2.4)*((i%4+1)/4),1.19+.012*(i%3),far+.12*cos(i*2.4)*((i%4+1)/4)],[.075,.022,.028]).rotation.y=i*1.7
    k.lump(0x6fae4a,[.08,1.22,far-.05],.035);k.lump(0xf08a3c,[-.07,1.22,far+.06],.035)
    strands=[-.035,0,.035].map(()=>k.block(yellow,[0,0,0],[.022,1,.022]))
    k.stream(5,0xf4efe4,.05,2.2,(u,i)=>[.08*sin(i*2.4)+.03*sin(u*7+i),1.28+.45*u,far+.06*cos(i*3)])
   }else{
    k.block(0xfff9e9,[0,1.045,far],[.44,.03,.34])
    for(let i=0;i<6;i++)k.lump([0xf0b45c,0x6fae4a,0xd65541][i%3],[.11*sin(i*2.4),1.09,far+.08*cos(i*2.4)],.065)
   }
   const fork=k.joint()
   if(noodles)for(const side of [-.025,.025])k.block(wood,[side,0,.04],[.022,.022,.36],fork)
   else k.block(steel,[0,0,0],[.035,.035,.28],fork)
   const bite=k.lump(noodles?yellow:0xf0b45c,[0,0,0],noodles?.045:.055,fork);bite.position.z=noodles?.21:.15
   return {act(t){
    // From the bowl or plate to the mouth and back, each at their own pace.
    const u=(t+u0)%2.6,lift=smooth(u,.5,1)*(1-smooth(u,1.6,2.1))
    const r=[-.17+.07*lift,1.14+(mouth-1.14)*lift+(noodles?.1*(1-lift):0),far-.08-(far-.34)*lift]
    fork.position.set(r[0],r[1]+.03,r[2]+.08);bite.visible=u>.4&&u<1.5
    // Long noodles hang from the chopsticks down to the bowl until they are slurped up.
    const top=r[1]+.02,z=r[2]+.29,long=Math.max(0,top-1.2)*(1-smooth(u,1.25,1.6))
    strands.forEach((o,i)=>{o.visible=u>.5&&long>.02;o.scale.y=Math.max(.001,long);o.position.set(r[0]+(i-1)*.035+.008*sin(t*9+i),top-long/2,z)})
    return {r,l:[.24,1.12,far-.22],nod:.14*(1-lift)}
   }}
  }}))
 const order=['work','laundry','nap','dishes','cook','mop','bath','teeth','tv','water']
 list.sort((a,b)=>order.indexOf(a.key)-order.indexOf(b.key))
 const find=key=>[...list,...games,...meals].find(c=>c.key===key)

 // Where he stands or sits, in the room.
 function place(chore){
  const item=items[chore.item]
  if(!item)return null
  const g=item.group;g.updateMatrixWorld(true)
  if(chore.around){
   // Beside the plant, so we see him from the side.
   const d=V(-Math.sign(g.position.x)||1,0,g.position.z>0?-.3:.3).normalize()
   return {at:g.position.clone().setY(0).addScaledVector(d,chore.around),aim:Math.atan2(-d.x,-d.z)}
  }
  const yaw=Math.atan2(g.matrixWorld.elements[8],g.matrixWorld.elements[10])
  let spot=chore.spot,face=chore.face
  if(typeof spot==='function'){
   [spot,face]=chore.spot(item)
   // Take the end of the tub that turns him toward us.
   if(cos(yaw+face)<-.1)[spot,face]=chore.flip
  }
  // With his back to us he would cover his own hands: stand side on, toward the room's middle.
  if(chore.side&&cos(yaw+face)<-.6){
   const m=g.position.x>0?-1:1,{x,out,z,face:to}=chore.side
   spot=[x+m*out,z];face=-m*to
  }
  const at=g.localToWorld(V(spot[0],0,spot[1]))
  // Side on to the basin, looking into the room.
  const m=at.x>0?-1:1
  if(chore.aside)face=m*1.15-yaw
  return {at:at.setY(chore.y),aim:yaw+face,near:-m,base:g.position.clone().setY(0),yaw}
 }

 // ---- Hands: bend each arm so the palm meets its target. Short arms stretch a little. ----
 const a=V(),b=V(),c=V(),d=V(),pole=V(),q1=new T.Quaternion(),q2=new T.Quaternion()
 function relax(actor){
  if(!actor.armRest)return
  for(const [id,p] of actor.armRest)actor.bones[id].position.copy(p)
 }
 function reach(actor,hands,frame,amount){
  const {bones}=actor
  actor.armRest??=['lowerarm.l','hand.l','lowerarm.r','hand.r'].map(id=>[id,bones[id].position.clone()])
  relax(actor)
  if(!hands)return
  actor.root.parent.updateMatrixWorld(true)
  const scale=actor.root.parent.scale.x
  for(const [k,s] of [['l',1],['r',-1]]){
   if(!hands[k])continue
   const upper=bones['upperarm.'+k],lower=bones['lowerarm.'+k],hand=bones['hand.'+k]
   const goal=d.set(...hands[k]);if(!hands.world)frame.localToWorld(goal)
   const shoulder=upper.getWorldPosition(a)
   const l1=lower.position.length()*scale,l2=(hand.position.length()+actor.handOffset)*scale
   const way=b.copy(goal).sub(shoulder),far=way.length(),stretch=clamp(far/((l1+l2)*.97),1,1.75)
   const A=l1*stretch,B=l2*stretch,dist=clamp(far,Math.abs(A-B)+.01,A+B-.001)
   way.normalize()
   lower.position.multiplyScalar(1+(stretch-1)*amount);hand.position.multiplyScalar(1+(stretch-1)*amount)
   // Elbows point down and out.
   pole.set(s*.7,-1,-.2).transformDirection(frame.matrixWorld)
   pole.addScaledVector(way,-pole.dot(way)).normalize()
   const x=(A*A-B*B+dist*dist)/(2*dist),h=Math.sqrt(Math.max(0,A*A-x*x))
   const elbow=c.copy(shoulder).addScaledVector(way,x).addScaledVector(pole,h)
   const palm=way.multiplyScalar(dist).add(shoulder)
   for(const [bone,from,to] of [[upper,shoulder,elbow],[lower,elbow,palm]]){
    const dir=pole.copy(to).sub(from).normalize()
    bone.parent.getWorldQuaternion(q1).invert()
    q2.setFromUnitVectors(V(s,0,0),dir).premultiply(q1)
    bone.quaternion.slerp(q2,amount);bone.updateMatrixWorld(true)
   }
   hand.quaternion.slerp(q2.identity(),amount)
  }
 }
 // The shirt comes off for the bath.
 const skin=new T.Color(0xffd8c5)
 function undress(actor,on){
  actor.root.traverse(o=>{
   if(!o.isMesh)return
   const m=o.material
   m.userData.shirt??=m.color.getHexString()==='a35c48'
   if(m.userData.shirt)m.color.set(on?skin:0xa35c48)
  })
 }
 return {list,games,find,kit,place,reach,relax,undress}
}
