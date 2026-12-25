import * as T from 'three';
   const CAST={};
CAST.dad=(DialKit,document,long)=>{const save={},stage={};let viewer;const pi=Math.PI,V=T.Vector3;
function put(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
const group=(p,...a)=>put(p,new T.Group(),...a);
// Chamfered blocks: eight-sided rings {y,w,d,c,x,z} stacked into a closed solid.
function ring({y,w,d,c=.2,x=0,z=0}){
 const a=w/2,b=d/2,p=a*(1-2*c),q=b*(1-2*c);
 return [[a,q],[p,b],[-p,b],[-a,q],[-a,-q],[-p,-b],[p,-b],[a,-q]].map(([u,v])=>[u+x,y,v+z]);
}
function loft(...stack){
 const rings=stack.map(ring),out=[];
 for(let i=1;i<rings.length;i++)for(let k=0;k<8;k++){
  const n=(k+1)%8,a=rings[i-1][k],b=rings[i-1][n],c=rings[i][n],d=rings[i][k];
  // Split mirrored sides along mirrored diagonals.
  if(k<1||k>5)out.push(a,c,b,a,d,c);else out.push(a,d,b,b,d,c);
 }
 const low=rings[0],top=rings.at(-1);
 for(let k=1;k<7;k++)out.push(low[0],low[k],low[k+1],top[0],top[k+1],top[k]);
 return out;
}
function solid(points){
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));return facet(geo);
}
const block=(p,c,...stack)=>mesh(p,solid(loft(...stack)),c,0,0,0);
// Half width and half depth of the head at each height, before sculpting.
const HEAD=[[-1,.52,.5],[-.8,.84,.78],[-.55,.97,.93],[-.2,1,.96],[.4,1,.96],[.78,.82,.8],[1,.5,.5]],BEVEL=.16;
function headAt(y){
 let i=1;while(i<HEAD.length-1&&y>HEAD[i][0])i++;
 const [a,b]=[HEAD[i-1],HEAD[i]],t=T.MathUtils.clamp((y-a[0])/(b[0]-a[0]),0,1);
 return [a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
}
// Low-poly building blocks. Every triangle gets its own corners and one flat normal,
// so the facets are part of the model and of the saved GLB.
function facet(source){
 const flat=source.index?source.toNonIndexed():source,names=Object.keys(flat.attributes).filter(n=>n!=='normal');
 const a=new V(),b=new V(),c=new V(),keep=[],from=flat.attributes.position;
 for(let i=0;i<from.count;i+=3){
  a.fromBufferAttribute(from,i);b.fromBufferAttribute(from,i+1).sub(a);c.fromBufferAttribute(from,i+2).sub(a);
  if(b.cross(c).length()>1e-7)keep.push(i,i+1,i+2);
 }
 const geo=new T.BufferGeometry();
 for(const name of names){
  const {array,itemSize:k}=flat.attributes[name];
  geo.setAttribute(name,new T.Float32BufferAttribute(keep.flatMap(i=>[...array.slice(i*k,i*k+k)]),k));
 }
 geo.computeVertexNormals();return geo;
}
const gem=facet(new T.IcosahedronGeometry(1,0)),mats=new Map();
function mesh(p,geo,c,...a){
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.84}));
 return put(p,new T.Mesh(geo,mats.get(c)),...a)
}
function oval(p,c,x,y,z,w,h=w,d=w,geo=gem){let o=mesh(p,geo,c,x,y,z);o.scale.set(w,h,d);return o}
function line(p,c,r,...pts){return mesh(p,facet(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new V(...a))),pts.length+1,r,5,false)),c)}
const earPNG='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';

function buildCap(head){
 const cap=group(head,0,.304,0);
 cap.scale.setScalar(1.105);cap.name='Baseball cap';cap.visible=false;cap.rotation.x=-.079;
 const crown=0xf4f3f1,brim=0xb98552;
 block(cap,crown,{y:0,w:2.14,d:2.08,c:.17},{y:.4,w:2.14,d:2.06,c:.17},{y:.72,w:1.62,d:1.58},{y:.87,w:.9,d:.9});
 block(cap,brim,{y:-.02,w:1.72,d:1.02,c:.24,z:1.3},{y:.06,w:1.72,d:1.02,c:.24,z:1.3}).name='Curved brim';
 return cap;
}
// Chunky low-tops: a thick sole, a stepped upper, a toe cap and raised stripes.
function sneaker(foot,leather){
 const black=0x191a20,rubber=0xf4f3ef;
 block(foot,rubber,{y:0,w:.5,d:.92,c:.22,z:.139},{y:.15,w:.52,d:.94,c:.22,z:.139}).name='Cupsole';
 block(foot,leather,{y:.13,w:.46,d:.84,c:.22,z:.12},{y:.27,w:.43,d:.62,c:.22,z:.03},{y:.42,w:.38,d:.44,c:.22,z:-.05}).name='Upper';
 block(foot,rubber,{y:.13,w:.48,d:.36,c:.28,z:.4},{y:.26,w:.4,d:.25,c:.3,z:.37}).name='Shell toe';
 for(const s of [-1,1])for(let k=0;k<3;k++){
  const x=.115*k-.13;
  block(foot,black,{y:.14,w:.05,d:.05,x:s*.215,z:x+.05},{y:.33-.04*k,w:.05,d:.05,x:s*.2,z:x-.03}).name='Side stripe';
 }
 block(foot,black,{y:.15,w:.24,d:.06,z:-.3},{y:.4,w:.2,d:.06,z:-.262}).name='Heel tab';
 for(let k=0;k<2;k++)block(foot,rubber,{y:.29+.075*k,w:.34,d:.08,z:.3-.085*k},{y:.33+.075*k,w:.32,d:.08,z:.255-.085*k}).name='Strap';
}
// Size of the face painting and its pixels per unit of head.
const PAINT={size:1024,unit:312};
function buildDad(long){
 const dad=new T.Group(),head=group(dad,0,3.508,0);
 const skin=0xffd8c5,coffee=0x59372e,rim=0x382927,shirt=0xa35c48,
 shorts=0x596f58,shoeColor=0xfafafa;
 head.name='Head';
 const glasses=group(head),torso=group(dad);glasses.name='Glasses';torso.name='Torso';
 // One spherical texture carries the eyes, smile and freckles.
 const skull=solid(loft(...HEAD.map(([y,a,b])=>({y,w:2*a,d:2*b,c:BEVEL}))));
 {
  // The left half of the painting is projected from the front, across the two front bevels.
  // The right half wraps the sides and back: across is the distance from front to back.
  const {position:p,normal:n}=skull.attributes,uv=[];
  for(let i=0;i<p.count;i++){
   const x=.5+p.getX(i)*1.046*PAINT.unit/PAINT.size,back=T.MathUtils.clamp((.653-p.getZ(i))/1.6,0,1);
   uv.push(n.getZ(i)>.3?x/2:.505+.49*back,.5-p.getY(i)*1.037*PAINT.unit/PAINT.size);
  }
  skull.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 }
 const face=mesh(head,skull,0xffffff,0,0,0);
 face.name='Painted face';face.scale.set(1.046,1.037,1);
 face.material.userData.paint=true;
 const earMaterial=new T.MeshStandardMaterial({roughness:.84});
 earMaterial.userData.paint=earPNG;
 for(const s of [-1,1]){
  // Mirror the painted X onto the outer half of each ear's front surface.
  const earGeo=solid(loft({y:-1,w:1.5,d:1.5,c:.29},{y:-.1,w:2,d:2,c:.29},{y:1,w:1.6,d:1.6,c:.29}).map(([x,y,z])=>[x,-z,y]));
  const ep=earGeo.attributes.position,et=new T.Float32BufferAttribute(2*ep.count,2);earGeo.setAttribute('uv',et);
  for(let i=0;i<ep.count;i++){
   const k=i-i%3,front=ep.getZ(k)+ep.getZ(k+1)+ep.getZ(k+2)>.01;
   et.setXY(i,front?.5+.5*s*ep.getX(i):0,.5-.5*ep.getY(i));
  }
  const ear=put(head,new T.Mesh(earGeo,earMaterial),s*1.022,-.405,-.036);
  ear.name=s<0?'Left ear':'Right ear';
  ear.scale.set(.304,.302,.203);

  const lens=group(glasses,s*.512,-.174,1.003);
  lens.rotation.y=s*.24;
  const glass=group(lens);glass.name='Lens '+s;
  // One double-sided surface keeps the tint consistent through either side.
  const pane=mesh(glass,facet(new T.CircleGeometry(.4,8)),0x89b5ce);
  pane.name='Lens tint '+s;
  Object.assign(pane.material,{side:T.DoubleSide,forceSinglePass:true,roughness:.23,
    transparent:true,depthWrite:false,opacity:.28});
  for(const [x,y,w,h] of [[-.16,.152,.029,.12],[-.074,.154,.012,.065]]){
   const glint=mesh(glass,facet(new T.CircleGeometry(1,4)),0xf6fbff,x,y,.003);
   glint.scale.set(w,h,1);glint.rotation.z=-.65;glint.renderOrder=1;
   Object.assign(glint.material,{transparent:true,depthWrite:false,opacity:.42});
  }
  mesh(lens,facet(new T.TorusGeometry(.403,.036,4,8)),rim,0,0,0);
  line(glasses,0x36515a,.041,[s*.905,-.153,.906],[s*1.1,-.14,.475],[s*1.12,-.15,.051],[s*1.05,-.249,-.112]);
  oval(glasses,rim,s*.91,-.155,.91,.062,.057,.077);
 }
 line(glasses,rim,.041,[-.135,-.128,1.092],[0,-.074,1.103],[.135,-.128,1.092]);
 buildCap(head);
 block(torso,shirt,{y:1.33,w:1.08,d:.86},{y:1.42,w:1.08,d:.86},{y:2.02,w:.92,d:.76},{y:2.3,w:.8,d:.68},{y:2.42,w:.52,d:.48});
 block(torso,shirt,{y:2.36,w:.62,d:.58},{y:2.5,w:.62,d:.58}).name='Collar';
 block(dad,shorts,{y:1.14,w:.96,d:.76},{y:1.45,w:.98,d:.78});
 for(const s of [-1,1]){
  const arm=group(dad,s*.326,2.164,0);arm.name='Arm'+s;arm.rotation.z=s*.815;
  block(arm,shirt,{y:-.64,w:.42,d:.42},{y:-.1,w:.4,d:.4},{y:.17,w:.28,d:.32});
  block(arm,shirt,{y:-.77,w:.49,d:.49},{y:-.62,w:.49,d:.49}).name='Cuff';
  // A mitten fist with a thumb at the front.
  mesh(arm,solid([...loft({y:-1,w:1.35,d:1.4,c:.3},{y:0,w:2,d:1.9,c:.25},{y:.95,w:1.5,d:1.5,c:.3}),
   ...loft({y:-.35,w:.62,d:.6,x:-s*.2,z:.95},{y:.6,w:.62,d:.6,x:-s*.2,z:.9})]),skin,0,-.953,0).name='Hand'+s;
  const leg=group(dad,s*.241,1.31,0);leg.rotation.z=s*.089;
  if(long){
   // Trousers: a calf that bends at the knee, a turned-up hem and the thigh.
   block(leg,shorts,{y:-1.04,w:.42,d:.46},{y:-.36,w:.45,d:.51});
   block(leg,shorts,{y:-1.08,w:.48,d:.52},{y:-.95,w:.48,d:.52}).name='Hem';
   block(leg,shorts,{y:-.5,w:.46,d:.52},{y:.1,w:.46,d:.52});
  }else{
   block(leg,skin,{y:-1.06,w:.29,d:.29},{y:-.32,w:.33,d:.33});
   block(leg,shorts,{y:-.48,w:.5,d:.56},{y:-.36,w:.5,d:.56},{y:-.35,w:.46,d:.52},{y:.1,w:.46,d:.52});
  }
  const foot=group(dad,s*.322,0,0);foot.name='Shoe'+s;foot.rotation.y=s*.194;
  sneaker(foot,shoeColor);
 }
 dad.userData.clothes={Shirt:mats.get(shirt),Shorts:mats.get(shorts),Shoes:mats.get(shoeColor)};
 for(const [key,mat] of Object.entries(dad.userData.clothes))mat.name=key;
 dad.name='Dad';
 return dad;
}

// Sculpt the existing textured sphere from its rest coordinates, never from the last edit.
function headSculpt(geometry){
 const {position,normal}=geometry.attributes,base=position.array.slice();
 const smooth=T.MathUtils.smoothstep;
 let last='';
 return function sculpt({jawWidth,jawForward,jawHeight,jawRoundness,squareness,chin}){
  const key=[jawWidth,jawForward,jawHeight,jawRoundness,squareness,chin].join('/');
  if(key===last)return;
  last=key;
  // Height moves the projection up the cheek. Roundness widens its transition.
  const center=.5055-jawHeight,span=.05+.206*jawRoundness;
  function shape(x,y,z,out){
   const d=-y, jaw=smooth(d,.25,.83),front=smooth(z,0,.56);
   const wide=1+(jawWidth-1)*jaw;
   // Round off a boxier lower jaw, keeping the skull and painted eyes in place.
   const corner=1+squareness*jaw*.42;
   const advance=jawForward*smooth(d,center-span,center+span);
   const tip=chin*smooth(d,.55,.86);
   return out.set(x*wide*corner,y,z*corner+front*(advance+tip));
  }
  const p=new V();
  for(let i=0;i<position.count;i++){
   shape(base[3*i],base[3*i+1],base[3*i+2],p);position.setXYZ(i,p.x,p.y,p.z);
  }
  geometry.computeVertexNormals();
  position.needsUpdate=normal.needsUpdate=true;
  geometry.computeBoundingSphere();
  sculpt.shape=shape;sculpt.key=key;
 };
}

function facePainter(face){
 const canvas=document.createElement('canvas'),w=PAINT.size,h=PAINT.size;
 canvas.width=2*w;canvas.height=h;
 const ctx=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);
 texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;
 face.material.map=texture;
 const clamp=x=>Math.max(-1,Math.min(1,x));
 let previous;
 function point(x,y,first){
  const u=w/2+x*PAINT.unit,v=h/2-y*PAINT.unit;
  if(first)ctx.moveTo(u,v);else ctx.lineTo(u,v);
 }
 function ellipse(x,y,rx,ry,color){
  ctx.beginPath();
  for(let i=0;i<=80;i++){
   const t=i*pi/40;
   point(x+rx*Math.cos(t),y+ry*Math.sin(t),i===0);
  }
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
 }
 return function redraw(eyes,mouth,beard,brows,pixels){
  const key=JSON.stringify([eyes,mouth,beard,brows,pixels]);
  if(key===previous)return;
  previous=key;
  const skin=eyes.style==='Fire'?'#e74651':'#ffd8c5';
  ctx.lineJoin='round';ctx.fillStyle=skin;ctx.fillRect(0,0,2*w,h);
  if(beard.visible){
   ctx.beginPath();ctx.moveTo(0,h);
   for(let i=0;i<=2*w;i+=2){
    // f runs from 1 at the nose, through 0 at the front edge of the sides, to -1 at the back.
    const x=clamp((i-w/2)/PAINT.unit/1.046),f=i<w?Math.sqrt(1-x*x):-Math.min(1,(i-w)/w);
    const depth=f>0?.24+.493*Math.sin(pi*f*.705):.24-.88*f;
    const edge=depth-beard.coverage+beard.roundness*Math.max(0,f)*(1-2*f*f);
    ctx.lineTo(i,h/2+edge*PAINT.unit);
   }
   ctx.lineTo(2*w,h);ctx.closePath();ctx.fillStyle=beard.color;ctx.fill();
  }
  // Heavier brows and mouth keep their shape when drawn in large pixels.
  const bold=pixels?1.5:1;
  const my=-.644+mouth.height,mw=.153*mouth.width;
  const gap=.087+mouth.open*.55+Math.max(0,Math.abs(mouth.smile)-.047)*.46;
  if(beard.moustache){
   ellipse(0,my+.026,.327*beard.width,gap+.071*beard.thickness,beard.color);
  }
  ellipse(0,my,.247*mouth.width,gap,skin);
  // A single closed ribbon ranges from a thin smile to an open mouth.
  ctx.beginPath();
  for(const side of [1,-1])for(let i=0;i<=64;i++){
   const t=side*(i/32-1),r=Math.sqrt(Math.max(0,1-t*t));
   const y=my+mouth.smile*(t*t-.5);
   point(mw*t,y+side*r*(mouth.thickness*bold+mouth.open*.5),side===1&&i===0);
  }
  ctx.closePath();ctx.fillStyle=mouth.color;ctx.fill();
  if(mouth.open>.035)ellipse(0,my-mouth.smile*.5-mouth.open*.24,mw*.49,mouth.open*.17,'#da8880');
  // Draw one eye in local coordinates, with positive X toward the nose.
  for(const s of [-1,1]){
   const x=s*(.49+eyes.spacing),y=-.216+eyes.height;
   const rx=.233*eyes.size,ry=.226*eyes.size*eyes.openness;
   const at=(u,v,start=false)=>point(x-s*rx*u,y+ry*v,start);
   function path(coords){
    ctx.beginPath();
    let [a,b]=coords[0];at(a,b,true);
    for(const [c,d,e,f,g,h] of coords.slice(1)){
     for(let i=1;i<=18;i++){
      const t=i/18,q=1-t;
      at(q*q*q*a+3*q*q*t*c+3*q*t*t*e+t*t*t*g,q*q*q*b+3*q*q*t*d+3*q*t*t*f+t*t*t*h);
     }
     a=g;b=h;
    }
   }
   if(eyes.openness<=.08){
    ctx.beginPath();
    for(let i=0;i<=24;i++)point(x+rx*(i/12-1),y-.043*Math.sin(pi*i/24),i===0);
    ctx.lineCap='round';ctx.lineWidth=9;ctx.strokeStyle='#382927';ctx.stroke();
    continue;
   }
   // All expression marks share the same spherical projection as the face.
   function stroke(points,color,width){
    ctx.beginPath();
    points.forEach(([u,v],i)=>at(u,v,i===0));
    ctx.lineWidth=width*eyes.size;ctx.strokeStyle=color;
    ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke();
   }
   function shape(points,color){
    ctx.beginPath();points.forEach(([u,v],i)=>at(u,v,i===0));
    ctx.closePath();ctx.fillStyle=color;ctx.fill();
   }
   const curve=(count,fn)=>Array.from({length:count+1},(_,i)=>fn(i/count));
   const style=eyes.style;
   if(eyes.blush){
    ellipse(x+s*.052,y-.226,.119,.044,'#f19b8a');
    for(let i=-1;i<=1;i++)stroke([[i*.23-.35,-1.04],[i*.23-.22,-.88]],'#d96b67',4);
   }
   if(style==='Laugh'||(style==='Wink'&&s>0)){
    stroke(curve(30,t=>[t*1.78-.89,.58*Math.sin(t*pi)-.26]),eyes.color,18);
    continue;
   }
   if(style==='Hearts'){
    shape(curve(80,t=>{
     const a=2*pi*t;
     return [Math.sin(a)**3,(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/17+.08];
    }),eyes.color);
    if(eyes.highlight)ellipse(x-.113*eyes.size,y+.111*eyes.size,.033,.026,'#ffffff');
    continue;
   }
   if(style==='Sparkle'){
    ellipse(x,y,rx,ry,eyes.color);
    for(const [cx,cy,r] of [[.17,.14,.78],[-.49,-.42,.27]]){
     shape(curve(8,t=>{const a=t*2*pi,k=(Math.round(t*8)%2?.29:1)*r;
      return [cx+Math.sin(a)*k,cy+Math.cos(a)*k];
     }),'#fff5a5');
    }
    continue;
   }
   if(style==='Dizzy'){
    stroke(curve(100,t=>[(1-t)*Math.cos(t*5*pi),(1-t)*Math.sin(t*5*pi)]),eyes.color,12);
    continue;
   }
   if(style==='Shock'||style==='Tears'){
    ellipse(x,y,rx,ry,eyes.color);
    ellipse(x,y,rx*.92,ry*.93,'#fffdf8');
    const px=x+rx*eyes.lookX,py=y+ry*eyes.lookY;
    ellipse(px,py,rx*.72*eyes.pupils,ry*.79*eyes.pupils,eyes.color);
    if(eyes.highlight){
     ellipse(px-.059,py+.079,.056,.054,'white');
     ellipse(px+.053,py-.082,.029,.027,'white');
    }
    if(style==='Tears'){
     shape([[-.86,-.54],[-.38,-.56],[-.27,-1.73],[-.75,-1.62]],'#84cef4');
     ellipse(x+s*rx*.6,y-.56*ry,.089,.056,'#a5e2fc');
     stroke([[-.64,-.75],[-.56,-1.38]],'white',4);
    }
    continue;
   }
   if(style==='Fire'){
    // Three rounded white flame tips lean in the same direction on both lenses.
    const flame=[[-.58,-.31],[-.91,.72,-.76,.58,-.29,.08],
     [-.74,1.86,-.39,1.58,.09,.32],[.05,1.19,.36,.96,.57,.14],
     [.81,-.79,.41,-.95,.03,-.93],[-.26,-.92,-.47,-.62,-.58,-.31]];
    path(flame.map(row=>row.map((v,i)=>i%2?v:-s*v)));
    ctx.closePath();ctx.fillStyle='#fffaf6';ctx.fill();
    ctx.lineJoin='round';ctx.strokeStyle=eyes.color;ctx.lineWidth=10*eyes.size;ctx.stroke();
    continue;
   }
   if(style==='Fury'){
    const wedge=[[-1,.77],[.99,-.21],[.63,-.62],[-.12,-.73],[-.75,-.54]];
    shape(wedge,'#fffaf1');ctx.save();ctx.clip();
    ellipse(x,y-.043,rx*.65*eyes.pupils,ry*.63*eyes.pupils,eyes.color);
    ctx.restore();stroke(wedge.slice(0,2),eyes.color,18);stroke(wedge.slice(1),eyes.color,7);
    continue;
   }
   if(style==='Deadpan'){
    stroke([[-.83,0],[.83,0]],eyes.color,16);
    continue;
   }
   const lid=[[-.59,-.87],[-.93,-.64,-1.05,.23,-.75,.68],[-.46,1.15,.25,1.08,.64,.61],[.93,.31,1.04,-.06,.96,-.5]];
   path([...lid,[.76,-.93,-.08,-1.1,-.59,-.87]]);
   ctx.closePath();ctx.fillStyle='#fffdf8';ctx.fill();
   ctx.save();ctx.clip();
   const pupil=[[.18,-.76],[-.28,-.71,-.48,-.3,-.4,.25],[-.34,1.04,.04,1.28,.65,.98],[1.06,.74,1.17,.08,.95,-.4],[.79,-.65,.58,-.77,.18,-.76]];
   path(pupil.map(row=>row.map((value,i)=>i%2?
    .16+(value-.16)*eyes.pupils+eyes.lookY:
    .29+(value-.29)*eyes.pupils-s*eyes.lookX)));
   ctx.fillStyle=eyes.color;ctx.fill();
   if(eyes.highlight){
    ctx.save();ctx.clip();
    const radius=.123*Math.min(rx,ry)*eyes.pupils;
    ellipse(x+rx*(eyes.lookX-.29*s-.215*eyes.pupils),
            y+ry*(eyes.lookY+.16+.236*eyes.pupils),radius,radius,'#ffffff');
    ctx.restore();
    path([[.57,-.88],[.68,-.7,.76,-.51,.86,-.42],[.9,-.55,.88,-.76,.86,-.9]]);
    ctx.fillStyle='#fffdf8';ctx.fill();
   }
   ctx.restore();
   path(lid);
   ctx.lineWidth=13*eyes.size;ctx.lineCap='round';ctx.strokeStyle=eyes.color;ctx.stroke();
   path([[-.85,.48],[-1.21,.57,-1.2,.56,-.94,.19]]);
   ctx.fillStyle=eyes.color;ctx.fill();
  }
  // Brows go on last, so lowered ones stay in front of the eyes.
  for(const s of [-1,1]){
   if(brows.visible){
    ctx.beginPath();
    for(const edge of [1,-1])for(let j=0;j<=40;j++){
     const t=edge===1?j/40:1-j/40;
     const bx=s*(.475+brows.spacing+(t-.5)*.47*brows.width);
     const by=.224+brows.height+brows.arch*4*t*(1-t)+(t-.5)*brows.tilt;
     const weight=brows.thickness*bold*(1-.42*t)*Math.sqrt(1-Math.pow(2*t-1,8));
     point(bx,by+edge*weight,edge===1&&j===0);
    }
    ctx.closePath();ctx.fillStyle=brows.color;ctx.fill();
   }
  }
  texture.generateMipmaps=!pixels;texture.magFilter=pixels?T.NearestFilter:T.LinearFilter;
  texture.minFilter=pixels?T.NearestFilter:T.LinearMipmapLinearFilter;texture.needsUpdate=true;
 };
}
function clothingEditor(dad){
 const palette={Olive:'#999848',Cream:'#fff2d4',Tan:'#c9a17a',Rust:'#ad5133',Coral:'#e58b75',Sky:'#77accc',Navy:'#303d5a',Plum:'#845a75',Charcoal:'#403a37',White:'#fafafa'};
 const byName=name=>dad.getObjectByName(name);
 const cap=byName('Baseball cap'),head=byName('Head'),glasses=byName('Glasses'),torso=byName('Torso');
 const panel=document.getElementById('wardrobe'),toggle=document.getElementById('capToggle');
 const faceMesh=byName('Painted face');
 const sculpt=headSculpt(faceMesh.geometry),paintFace=facePainter(faceMesh);
 const round={height:1,depth:1,jawWidth:1,jawForward:0,jawHeight:0,jawRoundness:.25,squareness:0,chin:0};
 const sketch={...round,jawWidth:1.04,jawForward:.21,squareness:.49,chin:.12};
 const presets={
  laugh:[{style:'Laugh',blush:true},{arch:.135,tilt:-.095},{width:1.42,smile:.107,open:.133}],
  wink:[{style:'Wink',blush:true,lookX:.21},{tilt:-.12},{width:1.2,smile:.091,open:.06}],
  sparkle:[{style:'Sparkle',color:'#ae581e',size:1.19},{arch:.115},{width:.62,smile:.035,open:.098}],
  hearts:[{style:'Hearts',blush:true,color:'#e43260',size:1.15},{arch:.115},{width:1.07,smile:.08,open:.115}],
  shock:[{style:'Shock',pupils:.4,size:1.2,highlight:false},{height:.115,arch:.144},{width:.54,open:.135,smile:0,thickness:.034}],
  tears:[{style:'Tears',size:1.16,pupils:1.05,lookY:.07,color:'#32334b'},{tilt:-.19,arch:-.02},{width:1.21,smile:-.092,open:.092}],
  fire:[{style:'Fire',color:'#252337',size:1.04,spacing:-.02,height:.01},
        {tilt:.2,arch:.083,height:.055,thickness:.058,width:.65,spacing:-.1,color:'#252337'},
        {width:.93,smile:-.109,open:0,thickness:.024,color:'#252337'}],
  fury:[{style:'Fury',pupils:.59},{tilt:.2,arch:-.039,height:-.08,thickness:.072},{width:1.29,smile:-.102,open:.043}],
  dizzy:[{style:'Dizzy',size:1.15},{tilt:-.16,arch:.048},{width:.81,smile:-.057,open:.096}],
  deadpan:[{style:'Deadpan'},{arch:0,tilt:0,thickness:.022},{width:.84,smile:0,open:0}]
 };
 function setExpression(name){
  if(name==='neutral'){
   kit.setValues({eyes:initial.eyes,brows:initial.brows,mouth:initial.mouth});return;
  }
  const [eyes,brows,mouth]=presets[name];
  kit.setValues({
   eyes:{...initial.eyes,style:'Classic',color:'#382927',size:1,openness:1,lookX:0,lookY:0,blush:false,highlight:true,...eyes},
   brows:{...initial.brows,visible:true,width:.92,spacing:0,height:.06,thickness:.038,arch:.075,tilt:0,...brows},
   mouth:{...initial.mouth,height:.044,thickness:.018,...mouth}
  });
 }
 const kit=DialKit.createDialKit('Dad',/* Dad controls */{
  "pixels": {
    "enabled": true,
    "size": [
      3,
      2,
      12,
      1
    ]
  },
  "expressions": {
    "neutral": {
      "type": "action",
      "label": "Neutral"
    },
    "laugh": {
      "type": "action",
      "label": "Big laugh"
    },
    "wink": {
      "type": "action",
      "label": "Playful wink"
    },
    "sparkle": {
      "type": "action",
      "label": "Starstruck"
    },
    "hearts": {
      "type": "action",
      "label": "Heart eyes"
    },
    "shock": {
      "type": "action",
      "label": "Total shock"
    },
    "tears": {
      "type": "action",
      "label": "Waterworks"
    },
    "fire": {
      "type": "action",
      "label": "Fire"
    },
    "fury": {
      "type": "action",
      "label": "Furious"
    },
    "dizzy": {
      "type": "action",
      "label": "Dizzy"
    },
    "deadpan": {
      "type": "action",
      "label": "Deadpan"
    }
  },
  "headShape": {
    "sketch": {
      "type": "action",
      "label": "Sketch profile"
    },
    "round": {
      "type": "action",
      "label": "Round head"
    },
    "height": [
      1,
      0.85,
      1.2,
      0.01
    ],
    "depth": [
      1,
      0.8,
      1.2,
      0.01
    ],
    "jawWidth": [
      1,
      0.72,
      1.24,
      0.01
    ],
    "jawForward": [
      0.31,
      -0.08,
      0.32,
      0.01
    ],
    "jawHeight": [
      0.06,
      -0.15,
      0.15,
      0.005
    ],
    "jawRoundness": [
      0.74,
      0,
      1,
      0.01
    ],
    "squareness": [
      0,
      0,
      0.8,
      0.01
    ],
    "chin": [
      0,
      -0.12,
      0.22,
      0.01
    ],
    "_collapsed": true
  },
  "eyes": {
    "style": {
      "type": "select",
      "options": [
        "Classic",
        "Laugh",
        "Wink",
        "Sparkle",
        "Hearts",
        "Shock",
        "Tears",
        "Fire",
        "Fury",
        "Dizzy",
        "Deadpan"
      ],
      "default": "Classic"
    },
    "blush": false,
    "_collapsed": true,
    "size": [
      1,
      0.55,
      1.2,
      0.01
    ],
    "height": [
      0.02,
      -0.1,
      0.13,
      0.01
    ],
    "spacing": [
      0,
      -0.14,
      0.1,
      0.01
    ],
    "openness": [
      1,
      0,
      1.18,
      0.01
    ],
    "pupils": [
      1,
      0.4,
      1.3,
      0.01
    ],
    "lookX": [
      0,
      -0.6,
      0.6,
      0.01
    ],
    "lookY": [
      0,
      -0.55,
      0.55,
      0.01
    ],
    "color": "#382927",
    "highlight": true
  },
  "brows": {
    "_collapsed": true,
    "visible": true,
    "height": [
      -0.08,
      -0.3,
      0.12,
      0.01
    ],
    "arch": [
      0.065,
      -0.08,
      0.15,
      0.005
    ],
    "tilt": [
      -0.01,
      -0.2,
      0.2,
      0.005
    ],
    "spacing": [
      -0.1,
      -0.1,
      0.08,
      0.005
    ],
    "width": [
      0.63,
      0.55,
      1.25,
      0.01
    ],
    "thickness": [
      0.053,
      0.012,
      0.075,
      0.001
    ],
    "color": "#59372e"
  },
  "mouth": {
    "_collapsed": true,
    "height": [
      0.1,
      -0.12,
      0.1,
      0.005
    ],
    "width": [
      0.75,
      0.5,
      1.45,
      0.01
    ],
    "smile": [
      0.044,
      -0.11,
      0.11,
      0.001
    ],
    "open": [
      0,
      0,
      0.135,
      0.005
    ],
    "thickness": [
      0.018,
      0.006,
      0.035,
      0.001
    ],
    "color": "#402521"
  },
  "beard": {
    "_collapsed": true,
    "visible": true,
    "coverage": [
      0.17,
      -0.18,
      0.17,
      0.005
    ],
    "roundness": [
      0,
      -0.12,
      0.12,
      0.005
    ],
    "moustache": true,
    "width": [
      1.13,
      0.65,
      1.45,
      0.01
    ],
    "thickness": [
      1,
      0.35,
      1.75,
      0.01
    ],
    "color": "#b29790"
  },
  "proportions": {
    "_collapsed": true,
    "headSize": [
      1,
      0.75,
      1.28,
      0.01
    ],
    "headWidth": [
      1,
      0.85,
      1.15,
      0.01
    ],
    "bodyWidth": [
      1,
      0.8,
      1.24,
      0.01
    ],
    "bodyLength": [
      1,
      0.8,
      1.23,
      0.01
    ]
  },
  "face": {
    "_collapsed": true,
    "earSize": [
      1,
      0.65,
      1.35,
      0.01
    ],
    "earHeight": [
      0,
      -0.16,
      0.16,
      0.01
    ],
    "glasses": true,
    "lensColor": "#d93ae8",
    "lensOpacity": [
      0.28,
      0,
      1,
      0.01
    ],
    "frameHeight": [
      0,
      -0.1,
      0.12,
      0.01
    ],
    "frameColor": "#382927"
  },
  "limbs": {
    "_collapsed": true,
    "armAngle": [
      45.1,
      22,
      70,
      0.1
    ],
    "armLength": [
      0.84,
      0.8,
      1.18,
      0.01
    ],
    "handSize": [
      1.32,
      0.7,
      1.32,
      0.01
    ],
    "shoeSize": [
      1.18,
      0.85,
      1.18,
      0.01
    ],
    "toeAngle": [
      11.1,
      0,
      32,
      0.1
    ]
  },
  "outfit": {
    "_collapsed": true,
    "shirt": "#a35c48",
    "shorts": "#596f58",
    "shoes": "#fafafa",
    "cap": false,
    "capTilt": [
      -4.5,
      -10,
      0,
      0.5
    ],
    "crown": "#f4f3f1",
    "brim": "#b98552"
  },
  "resetFace": {
    "type": "action",
    "label": "Reset face"
  },
  "resetModel": {
    "type": "action",
    "label": "Reset model"
  }
}/* End controls */,{id:'dad-lowpoly',onAction:key=>{if(key==='resetModel')kit.resetValues();
  if(key.startsWith('expressions.'))setExpression(key.split('.')[1]);
  if(key==='resetFace')kit.setValues(faceDefaults);
  if(key==='headShape.sketch'||key==='headShape.round'){
   kit.setValues({headShape:key==='headShape.sketch'?sketch:round});
   document.querySelector('[data-angle="1.570796327"]').click();
  }}});
 const initial=kit.getValues();
 const faceDefaults=Object.fromEntries(['eyes','brows','mouth','beard','face'].map(name=>[name,initial[name]]));
 const mount=document.getElementById('dialPanel');
 const button=document.getElementById('showDials');
 DialKit.createDialRoot({target:mount,mode:'inline',theme:'light'});
 function show(open){
  mount.hidden=!open;
  button.setAttribute('aria-expanded',String(open));
  button.textContent=open?'Hide DialKit':'Show DialKit';
 }
 show(innerWidth>760);
 button.onclick=()=>show(mount.hidden);
 toggle.onclick=()=>kit.setValue('outfit.cap',!cap.visible);
 const swatches=[],pickers=[];
 for(const item of Object.keys(dad.userData.clothes)){
  const row=document.createElement('div'),key=item.toLowerCase();
  row.setAttribute('role','group');row.setAttribute('aria-label',item);
  const title=document.createElement('strong');title.textContent=item;row.append(title);
  for(const [name,color] of Object.entries(palette)){
   if(name==="White"&&item!=="Shoes"||name==="Cream"&&item==="Shoes")continue;
   const dot=document.createElement('button');
   dot.title=item+' · '+name;dot.setAttribute('aria-label',dot.title);
   dot.style.setProperty('--color',color);
   dot.onclick=()=>kit.setValue('outfit.'+key,color);
   swatches.push({dot,key,color});row.append(dot);
  }
  if(key==='shirt'||key==='shorts'){
   const label=document.createElement('label'),input=document.createElement('input');
   label.className='custom-color';label.title='Custom '+key+' color';
   input.type='color';input.setAttribute('aria-label',label.title);
   input.oninput=()=>kit.setValue('outfit.'+key,input.value);
   label.append(input);row.append(label);
   pickers.push({key,label,input});
  }
  panel.append(row);
 }
 let url,dirty=true;
 function download(){
  if(dirty){
   if(url)URL.revokeObjectURL(url);
   url=URL.createObjectURL(exportDad(dad));dirty=false;
  }
  return url;
 }
 save.onclick=()=>{save.href=download()};
 kit.subscribe(({eyes,brows,mouth,beard,headShape:h,proportions:p,face:f,limbs:l,outfit:o,pixels:px})=>{
  sculpt(h);
  dad.userData.pixels=px.enabled?px.size:0;
  paintFace(eyes,mouth,beard,brows,px.enabled);
  // Repaints only the face, so a rigged body is left alone.
  faceMesh.userData.look=(x,y)=>paintFace({...eyes,lookX:eyes.lookX+x,lookY:eyes.lookY+y},mouth,beard,brows,px.enabled);
  // Keep the chin on the collar, the sleeves on the shoulders and the soles on the floor.
  head.scale.set(p.headSize*p.headWidth,p.headSize*h.height,p.headSize*h.depth);
  head.position.y=3.508+1.037*(head.scale.y-1)+1.06*(p.bodyLength-1);
  torso.scale.set(p.bodyWidth,p.bodyLength,p.bodyWidth);
  torso.position.y=1.356*(1-p.bodyLength);
  glasses.visible=f.glasses;glasses.position.y=f.frameHeight;
  // Leave clearance for the bottom of the frames when the cheeks project forward.
  const raised=Math.max(0,h.jawHeight+.1*(h.jawRoundness-.25));
  const clearance=Math.max(0,h.jawForward*(1+raised*3)+.19*h.squareness-.13);
  glasses.scale.z=1+.39*clearance;
  glasses.rotation.x=-.14*clearance;
  mats.get(0x382927).color.set(f.frameColor);
  const tint=mats.get(0x89b5ce);
  tint.color.set(f.lensColor);
  tint.opacity=f.lensOpacity;
  mats.get(0xf6fbff).opacity=Math.min(.55,1.5*f.lensOpacity);
  for(const s of [-1,1]){
   byName('Lens '+s).visible=f.lensOpacity>0;
   const ear=byName(s<0?'Left ear':'Right ear');
   ear.scale.set(.304,.302,.203).multiplyScalar(f.earSize);
   ear.position.y=-.405+f.earHeight;
   const jawBlend=T.MathUtils.smoothstep(-ear.position.y/1.037,.25,.83);
   ear.position.x=s*(1.13+jawBlend*(h.jawWidth-1+.42*h.squareness));
   const arm=byName('Arm'+s),hand=byName('Hand'+s);
   arm.position.set(s*.326*p.bodyWidth,1.356+.808*p.bodyLength,0);
   arm.rotation.z=s*T.MathUtils.degToRad(l.armAngle);
   arm.scale.y=l.armLength;
   hand.scale.set(.243,.251/l.armLength,.244).multiplyScalar(l.handSize);
   hand.position.y=-.759-.194*l.handSize/l.armLength;
   const foot=byName('Shoe'+s);
   foot.scale.setScalar(l.shoeSize);foot.rotation.y=s*T.MathUtils.degToRad(l.toeAngle);
  }
  for(const [item,mat] of Object.entries(dad.userData.clothes))mat.color.set(o[item.toLowerCase()]);
  cap.visible=o.cap;cap.rotation.x=T.MathUtils.degToRad(o.capTilt);
  mats.get(0xf4f3f1).color.set(o.crown);mats.get(0xb98552).color.set(o.brim);
  toggle.setAttribute('aria-pressed',String(o.cap));toggle.textContent=o.cap?'Cap on':'Cap off';
  for(const {dot,key,color} of swatches)dot.setAttribute('aria-pressed',String(o[key].toLowerCase()===color));
  for(const {key,label,input} of pickers){
   const color=o[key].toLowerCase();
   if(input.value!==color)input.value=color;
   label.style.setProperty('--color',color);
   label.setAttribute('data-selected',String(!swatches.some(s=>s.key===key&&s.color===color)));
  }
  const height=head.position.y+head.scale.y*(o.cap?1.32:1.037);
  dad.position.y=-height/2;dad.userData.height=height;
  dirty=true;viewer?.draw();
 });
 return {get url(){return download()}};
}
const model=buildDad(long);clothingEditor(model);return model};
CAST.girl=(DialKit,document)=>{const save={},stage={};let viewer;const pi=Math.PI,V=T.Vector3;
function put(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
const group=(p,...a)=>put(p,new T.Group(),...a);
// Chamfered blocks: eight-sided rings {y,w,d,c,x,z} stacked into a closed solid.
function ring({y,w,d,c=.2,x=0,z=0}){
 const a=w/2,b=d/2,p=a*(1-2*c),q=b*(1-2*c);
 return [[a,q],[p,b],[-p,b],[-a,q],[-a,-q],[-p,-b],[p,-b],[a,-q]].map(([u,v])=>[u+x,y,v+z]);
}
function loft(...stack){
 const rings=stack.map(ring),out=[];
 for(let i=1;i<rings.length;i++)for(let k=0;k<8;k++){
  const n=(k+1)%8,a=rings[i-1][k],b=rings[i-1][n],c=rings[i][n],d=rings[i][k];
  // Split mirrored sides along mirrored diagonals.
  if(k<1||k>5)out.push(a,c,b,a,d,c);else out.push(a,d,b,b,d,c);
 }
 const low=rings[0],top=rings.at(-1);
 for(let k=1;k<7;k++)out.push(low[0],low[k],low[k+1],top[0],top[k+1],top[k]);
 return out;
}
function solid(points){
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));return facet(geo);
}
const block=(p,c,...stack)=>mesh(p,solid(loft(...stack)),c,0,0,0);
// Half width and half depth of the head at each height, before sculpting.
const HEAD=[[-1,.52,.5],[-.8,.84,.78],[-.55,.97,.93],[-.2,1,.96],[.4,1,.96],[.78,.82,.8],[1,.5,.5]],BEVEL=.16;
function headAt(y){
 let i=1;while(i<HEAD.length-1&&y>HEAD[i][0])i++;
 const [a,b]=[HEAD[i-1],HEAD[i]],t=T.MathUtils.clamp((y-a[0])/(b[0]-a[0]),0,1);
 return [a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
}
// Low-poly building blocks. Every triangle gets its own corners and one flat normal,
// so the facets are part of the model and of the saved GLB.
function facet(source){
 const flat=source.index?source.toNonIndexed():source,names=Object.keys(flat.attributes).filter(n=>n!=='normal');
 const a=new V(),b=new V(),c=new V(),keep=[],from=flat.attributes.position;
 for(let i=0;i<from.count;i+=3){
  a.fromBufferAttribute(from,i);b.fromBufferAttribute(from,i+1).sub(a);c.fromBufferAttribute(from,i+2).sub(a);
  if(b.cross(c).length()>1e-7)keep.push(i,i+1,i+2);
 }
 const geo=new T.BufferGeometry();
 for(const name of names){
  const {array,itemSize:k}=flat.attributes[name];
  geo.setAttribute(name,new T.Float32BufferAttribute(keep.flatMap(i=>[...array.slice(i*k,i*k+k)]),k));
 }
 geo.computeVertexNormals();return geo;
}
const gem=facet(new T.IcosahedronGeometry(1,0)),mats=new Map();
function mesh(p,geo,c,...a){
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.84}));
 return put(p,new T.Mesh(geo,mats.get(c)),...a)
}
function oval(p,c,x,y,z,w,h=w,d=w,geo=gem){let o=mesh(p,geo,c,x,y,z);o.scale.set(w,h,d);return o}
function line(p,c,r,...pts){return mesh(p,facet(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new V(...a))),pts.length+1,r,5,false)),c)}
const earPNG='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';

function buildCap(head){
 const cap=group(head,0,.304,0);
 cap.scale.setScalar(1.105);cap.name='Baseball cap';cap.visible=false;cap.rotation.x=-.079;
 const crown=0xf4f3f1,brim=0xb98552;
 block(cap,crown,{y:0,w:2.14,d:2.08,c:.17},{y:.4,w:2.14,d:2.06,c:.17},{y:.72,w:1.62,d:1.58},{y:.87,w:.9,d:.9});
 block(cap,brim,{y:-.02,w:1.72,d:1.02,c:.24,z:1.3},{y:.06,w:1.72,d:1.02,c:.24,z:1.3}).name='Curved brim';
 return cap;
}
// Chunky low-tops: a thick sole, a stepped upper, a toe cap and raised stripes.
function sneaker(foot,leather){
 const black=0x191a20,rubber=0xf4f3ef;
 block(foot,rubber,{y:0,w:.5,d:.92,c:.22,z:.139},{y:.15,w:.52,d:.94,c:.22,z:.139}).name='Cupsole';
 block(foot,leather,{y:.13,w:.46,d:.84,c:.22,z:.12},{y:.27,w:.43,d:.62,c:.22,z:.03},{y:.42,w:.38,d:.44,c:.22,z:-.05}).name='Upper';
 block(foot,rubber,{y:.13,w:.48,d:.36,c:.28,z:.4},{y:.26,w:.4,d:.25,c:.3,z:.37}).name='Shell toe';
 for(const s of [-1,1])for(let k=0;k<3;k++){
  const x=.115*k-.13;
  block(foot,black,{y:.14,w:.05,d:.05,x:s*.215,z:x+.05},{y:.33-.04*k,w:.05,d:.05,x:s*.2,z:x-.03}).name='Side stripe';
 }
 block(foot,black,{y:.15,w:.24,d:.06,z:-.3},{y:.4,w:.2,d:.06,z:-.262}).name='Heel tab';
 for(let k=0;k<2;k++)block(foot,rubber,{y:.29+.075*k,w:.34,d:.08,z:.3-.085*k},{y:.33+.075*k,w:.32,d:.08,z:.255-.085*k}).name='Strap';
}
// Scalp and bangs are painted by facePainter. Only tied hair needs volume.
function buildHair(head){
 const hair=group(head),brown=0xd0aa7e,tie=0xe8abe0;
 hair.name='Hair';
 function lock(parent,points,radii){
  const path=new T.CatmullRomCurve3(points.map(v=>new V(...v)));
  const profile=new T.CatmullRomCurve3(radii.map((r,i)=>new V(i,r,0)));
  const rings=5,sides=4;
  const geo=new T.TubeGeometry(path,rings,1,sides,false),pos=geo.attributes.position;
  for(let i=0;i<=rings;i++){
   const center=path.getPointAt(i/rings),r=profile.getPoint(i/rings).y;
   for(let j=0;j<=sides;j++){
    const n=i*(sides+1)+j;
    const v=new V().fromBufferAttribute(pos,n).sub(center).multiplyScalar(r).add(center);
    pos.setXYZ(n,v.x,v.y,v.z);
   }
  }
  mesh(parent,facet(geo),brown).name='Ponytail lock';
 }
 for(const s of [-1,1]){
  const bun=group(hair,s*.835,.735,-.35);bun.name='Bun'+s;
  block(bun,tie,{y:-.14,w:.5,d:.5},{y:.14,w:.5,d:.5}).rotation.z=-s*.7;
  oval(bun,brown,s*.125,.136,-.046,.44,.42,.43);
 }
 const pony=group(hair,.86,.66,-.66);pony.name='Ponytail';
 block(pony,tie,{y:-.2,w:.42,d:.42,x:.07,z:-.07},{y:.24,w:.42,d:.42,x:.07,z:-.07});
 const tail=group(pony,.13,.075,-.14);tail.name='Tail';
 lock(tail,[[0,0,0],[.34,.042,-.23],[.56,-.32,-.39],[.565,-.84,-.43],[.64,-1.235,-.4],[.855,-1.43,-.33]],
  [.125,.238,.303,.337,.348,.339,.309,.266,.203,.113,0]);
 const clip=group(hair,.98,.44,.92);clip.name='Flower clip';clip.rotation.y=.74;
 for(let i=0;i<5;i++){
  const a=2*pi*i/5;
  oval(clip,tie,.085*Math.sin(a),.085*Math.cos(a),0,.057,.088,.04).rotation.z=-a;
 }
 oval(clip,0xfff2d4,0,0,.04,.065,.065,.038);
}
// Size of the face painting and its pixels per unit of head.
const PAINT={size:1024,unit:312};
function buildGirl(){
 const girl=new T.Group(),head=group(girl,0,3.508,0),body=group(girl);body.name="Body";body.scale.setScalar(.84);
 const skin=0xffd8c5,coffee=0x59372e,rim=0x382927,shirt=0xe06a57,
 shorts=0x366b73,shoeColor=0xfafafa;
 head.name='Head';
 const glasses=group(head),torso=group(body);glasses.name='Glasses';torso.name='Torso';
 // One spherical texture carries the eyes, smile and freckles.
 const skull=solid(loft(...HEAD.map(([y,a,b])=>({y,w:2*a,d:2*b,c:BEVEL}))));
 {
  // The face is painted flat and projected from the front, across the two front bevels.
  const {position:p,normal:n}=skull.attributes,uv=[];
  for(let i=0;i<p.count;i++){
   const front=n.getZ(i)>.3;
   uv.push(front?.5+p.getX(i)*1.046*PAINT.unit/PAINT.size:.004,front?.5-p.getY(i)*1.037*PAINT.unit/PAINT.size:.004);
  }
  skull.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 }
 const face=mesh(head,skull,0xffffff,0,0,0);
 face.name='Painted face';face.scale.set(1.046,1.037,1);
 face.material.userData.paint=true;
 const earMaterial=new T.MeshStandardMaterial({roughness:.84});
 earMaterial.userData.paint=earPNG;
 for(const s of [-1,1]){
  // Mirror the painted X onto the outer half of each ear's front surface.
  const earGeo=solid(loft({y:-1,w:1.5,d:1.5,c:.29},{y:-.1,w:2,d:2,c:.29},{y:1,w:1.6,d:1.6,c:.29}).map(([x,y,z])=>[x,-z,y]));
  const ep=earGeo.attributes.position,et=new T.Float32BufferAttribute(2*ep.count,2);earGeo.setAttribute('uv',et);
  for(let i=0;i<ep.count;i++){
   const k=i-i%3,front=ep.getZ(k)+ep.getZ(k+1)+ep.getZ(k+2)>.01;
   et.setXY(i,front?.5+.5*s*ep.getX(i):0,.5-.5*ep.getY(i));
  }
  const ear=put(head,new T.Mesh(earGeo,earMaterial),s*1.022,-.405,-.036);
  ear.name=s<0?'Left ear':'Right ear';
  ear.scale.set(.304,.302,.203);

  const lens=group(glasses,s*.512,-.174,1.003);
  lens.rotation.y=s*.24;
  const glass=group(lens);glass.name='Lens '+s;
  // One double-sided surface keeps the tint consistent through either side.
  const pane=mesh(glass,facet(new T.CircleGeometry(.4,8)),0x89b5ce);
  pane.name='Lens tint '+s;
  Object.assign(pane.material,{side:T.DoubleSide,forceSinglePass:true,roughness:.23,
    transparent:true,depthWrite:false,opacity:.28});
  for(const [x,y,w,h] of [[-.16,.152,.029,.12],[-.074,.154,.012,.065]]){
   const glint=mesh(glass,facet(new T.CircleGeometry(1,4)),0xf6fbff,x,y,.003);
   glint.scale.set(w,h,1);glint.rotation.z=-.65;glint.renderOrder=1;
   Object.assign(glint.material,{transparent:true,depthWrite:false,opacity:.42});
  }
  mesh(lens,facet(new T.TorusGeometry(.403,.036,4,8)),rim,0,0,0);
  line(glasses,0x36515a,.041,[s*.905,-.153,.906],[s*1.1,-.14,.475],[s*1.12,-.15,.051],[s*1.05,-.249,-.112]);
  oval(glasses,rim,s*.91,-.155,.91,.062,.057,.077);
 }
 line(glasses,rim,.041,[-.135,-.128,1.092],[0,-.074,1.103],[.135,-.128,1.092]);
 buildHair(head);buildCap(head);
 block(torso,shirt,{y:1.33,w:1.08,d:.86},{y:1.42,w:1.08,d:.86},{y:2.02,w:.92,d:.76},{y:2.3,w:.8,d:.68},{y:2.42,w:.52,d:.48});
 block(torso,shirt,{y:2.36,w:.62,d:.58},{y:2.5,w:.62,d:.58}).name='Collar';
 block(body,shorts,{y:1.14,w:.96,d:.76},{y:1.45,w:.98,d:.78});
 for(const s of [-1,1]){
  const arm=group(body,s*.326,2.164,0);arm.name='Arm'+s;arm.rotation.z=s*.815;
  block(arm,shirt,{y:-.64,w:.42,d:.42},{y:-.1,w:.4,d:.4},{y:.17,w:.28,d:.32});
  block(arm,shirt,{y:-.77,w:.49,d:.49},{y:-.62,w:.49,d:.49}).name='Cuff';
  // A mitten fist with a thumb at the front.
  mesh(arm,solid([...loft({y:-1,w:1.35,d:1.4,c:.3},{y:0,w:2,d:1.9,c:.25},{y:.95,w:1.5,d:1.5,c:.3}),
   ...loft({y:-.35,w:.62,d:.6,x:-s*.2,z:.95},{y:.6,w:.62,d:.6,x:-s*.2,z:.9})]),skin,0,-.953,0).name='Hand'+s;
  const leg=group(body,s*.241,1.31,0);leg.rotation.z=s*.089;
  block(leg,skin,{y:-1.06,w:.29,d:.29},{y:-.32,w:.33,d:.33});
  // Slouchy scrunched sock with one stripe.
  block(leg,0xfff2d4,{y:-1.06,w:.34,d:.34},{y:-.98,w:.41,d:.41},{y:-.9,w:.34,d:.34},{y:-.82,w:.41,d:.41},{y:-.76,w:.36,d:.36});
  block(leg,shirt,{y:-.77,w:.39,d:.39},{y:-.7,w:.39,d:.39});
  block(leg,shorts,{y:-.48,w:.5,d:.56},{y:-.36,w:.5,d:.56},{y:-.35,w:.46,d:.52},{y:.1,w:.46,d:.52});
  const foot=group(body,s*.322,0,0);foot.name='Shoe'+s;foot.rotation.y=s*.194;
  sneaker(foot,shoeColor);
 }
 girl.userData.clothes={Shirt:mats.get(shirt),Shorts:mats.get(shorts),Shoes:mats.get(shoeColor)};
 for(const [key,mat] of Object.entries(girl.userData.clothes))mat.name=key;
 girl.name='Girl';
 return girl;
}

// Sculpt the existing textured sphere from its rest coordinates, never from the last edit.
function headSculpt(geometry){
 const {position,normal}=geometry.attributes,base=position.array.slice();
 const smooth=T.MathUtils.smoothstep;
 let last='';
 return function sculpt({jawWidth,jawForward,jawHeight,jawRoundness,squareness,chin}){
  const key=[jawWidth,jawForward,jawHeight,jawRoundness,squareness,chin].join('/');
  if(key===last)return;
  last=key;
  // Height moves the projection up the cheek. Roundness widens its transition.
  const center=.5055-jawHeight,span=.05+.206*jawRoundness;
  function shape(x,y,z,out){
   const d=-y, jaw=smooth(d,.25,.83),front=smooth(z,0,.56);
   const wide=1+(jawWidth-1)*jaw;
   // Round off a boxier lower jaw, keeping the skull and painted eyes in place.
   const corner=1+squareness*jaw*.42;
   const advance=jawForward*smooth(d,center-span,center+span);
   const tip=chin*smooth(d,.55,.86);
   return out.set(x*wide*corner,y,z*corner+front*(advance+tip));
  }
  const p=new V();
  for(let i=0;i<position.count;i++){
   shape(base[3*i],base[3*i+1],base[3*i+2],p);position.setXYZ(i,p.x,p.y,p.z);
  }
  geometry.computeVertexNormals();
  position.needsUpdate=normal.needsUpdate=true;
  geometry.computeBoundingSphere();
  sculpt.shape=shape;sculpt.key=key;
 };
}
// Blocky hair: a thick shell stepped around the face, wedge-shaped bangs and side locks.
// Everything passes through the head sculpting, so it follows the head sliders.
function hairSculptor(head){
 const material=mats.get(0xd0aa7e),hair=group(head);hair.name='Head hair';
 const part=name=>{const o=new T.Mesh(new T.BufferGeometry(),material);o.name=name;o.frustumCulled=false;hair.add(o);return o};
 const shell=part('Hair cap'),fringe=part('Bangs'),edges=part('Hair locks');
 let previous;
 return function update({style,bangs,fullness},capped,shape,shapeKey,scale){
  const key=[style,bangs,fullness,capped,shapeKey].join('/');
  if(key===previous)return;
  previous=key;
  const v=new V(),room=capped?.3:1,full=.09*fullness;
  function finish(mesh,points){
   mesh.geometry.dispose();
   mesh.geometry=solid(points.map(([x,y,z])=>shape(x,y,z,v).multiply(scale).toArray()));
  }
  // Ten points around the head: front bevels, front, sides split at the ear, and back.
  function around(y,out){
   const [w,d]=headAt(y),a=w+out,b=d+out,p=a*(1-2*BEVEL),q=b*(1-2*BEVEL),top=y===1?y+out:y;
   return [[a,q],[p,b],[-p,b],[-a,q],[-a,-.1],[-a,-q],[-p,-b],[p,-b],[a,-q],[a,-.1]].map(([x,z])=>[x,top,z]);
  }
  {
   const rows=[-.68,-.14,.42,.78,1],outer=rows.map(y=>around(y,y>.5?full*room:full)),inner=rows.map(y=>around(y,-.03));
   const used=(j,k)=>j===0?k>3&&k<9:j===1?k>2:true,out=[],directed=new Set(),faces=[];
   const quad=(a,b,c,d)=>out.push(a,b,c,a,c,d);
   for(let j=0;j<rows.length-1;j++)for(let k=0;k<10;k++)if(used(j,k)){
    const n=(k+1)%10,loop=[[j,k],[j+1,k],[j+1,n],[j,n]].reverse();
    // Counterclockwise from outside.
    loop.reverse();faces.push(loop);
    loop.forEach((p,i)=>directed.add(p+'>'+loop[(i+1)%4]));
    quad(...loop.map(([r,c])=>outer[r][c]));
   }
   for(const loop of faces)loop.forEach((p,i)=>{
    const q=loop[(i+1)%4];
    if(p[0]===rows.length-1&&q[0]===p[0]||directed.has(q+'>'+p))return;
    quad(outer[q[0]][q[1]],outer[p[0]][p[1]],inner[p[0]][p[1]],inner[q[0]][q[1]]);
   });
   const top=outer.at(-1);
   for(let k=1;k<9;k++)out.push(top[0],top[k+1],top[k]);
   finish(shell,out);
  }
  // Each wedge is a flat-cut lock: its outline seen from the front, and how far it stands out.
  function wedge(outline,depth){
   const at=out=>outline.map(([x,y])=>{
    const [w,d]=headAt(y),flat=w*(1-2*BEVEL),slope=T.MathUtils.clamp((Math.abs(x)-flat)/(w-flat),0,1);
    return [x*(1+.5*out),y,d-2*BEVEL*d*slope+out];
   });
   const front=at(depth*fullness*room),back=at(-.08),out=[],n=outline.length;
   for(let i=1;i<n-1;i++)out.push(front[0],front[i],front[i+1]);
   for(let i=0;i<n;i++){const j=(i+1)%n;out.push(front[j],front[i],back[i],front[j],back[i],back[j])}
   return out;
  }
  // Bangs swept from a side part, ending in jagged points.
  fringe.visible=bangs;
  finish(fringe,[
   ...wedge([[.44,.62],[-.2,.62],[-.24,.23],[.16,.42]],.2),
   ...wedge([[-.02,.6],[-.68,.58],[-.67,.15],[-.18,.4]],.16),
   ...wedge([[-.67,.57],[-1,.5],[-1,-.04],[-.67,.3]],.13),
   ...wedge([[.68,.58],[.34,.61],[.42,.42],[.68,.19]],.16),
   ...wedge([[1,.5],[.67,.57],[.67,.33],[1,-.04]],.13)
  ]);
  const list=[];
  for(const s of [-1,1])list.push(...loft({y:-.42,w:.08,d:.1,x:s*1.03,z:.42},{y:.02,w:.17*room+.04,d:.32,x:s*1.03,z:.4},{y:.5,w:.2*room+.04,d:.42,x:s*1.01,z:.36}));
  // Loose jagged locks at the back, only when the hair is not tied up.
  if(style==='Short')for(const [x,z,low] of [[-.78,-.62,-.86],[-.34,-.9,-.98],[.1,-.92,-.88],[.48,-.88,-1],[.86,-.55,-.86]])
   list.push(...loft({y:low,w:.06,d:.06,x:x*.9,z:z*.95},{y:-.6,w:.44,d:.26,x,z},{y:-.2,w:.36,d:.22,x,z}));
  finish(edges,list);
 };
}

function facePainter(face){
 const canvas=document.createElement('canvas'),w=PAINT.size,h=PAINT.size;
 canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);
 texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;
 face.material.map=texture;
 let previous;
 function point(x,y,first){
  const u=w/2+x*PAINT.unit,v=h/2-y*PAINT.unit;
  if(first)ctx.moveTo(u,v);else ctx.lineTo(u,v);
 }
 function ellipse(x,y,rx,ry,color){
  ctx.beginPath();
  for(let i=0;i<=80;i++){
   const t=i*pi/40;
   point(x+rx*Math.cos(t),y+ry*Math.sin(t),i===0);
  }
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
 }
 return function redraw(eyes,mouth,freckles,brows,pixels){
  const key=JSON.stringify([eyes,mouth,freckles,brows,pixels]);
  if(key===previous)return;
  previous=key;
  const skin=eyes.style==='Fire'?'#e74651':'#ffd8c5';
  ctx.lineJoin='round';ctx.fillStyle=skin;ctx.fillRect(0,0,w,h);
  // Heavier brows and mouth keep their shape when drawn in large pixels.
  const bold=pixels?1.5:1;
  const my=-.644+mouth.height,mw=.153*mouth.width;
  // A single closed ribbon ranges from a thin smile to an open mouth.
  ctx.beginPath();
  for(const side of [1,-1])for(let i=0;i<=64;i++){
   const t=side*(i/32-1),r=Math.sqrt(Math.max(0,1-t*t));
   const y=my+mouth.smile*(t*t-.5);
   point(mw*t,y+side*r*(mouth.thickness*bold+mouth.open*.5),side===1&&i===0);
  }
  ctx.closePath();ctx.fillStyle=mouth.color;ctx.fill();
  if(mouth.open>.035)ellipse(0,my-mouth.smile*.5-mouth.open*.24,mw*.49,mouth.open*.17,'#da8880');
  // Draw one eye in local coordinates, with positive X toward the nose.
  for(const s of [-1,1]){
   const x=s*(.49+eyes.spacing),y=-.216+eyes.height;
   const rx=.233*eyes.size,ry=.226*eyes.size*eyes.openness;
   const at=(u,v,start=false)=>point(x-s*rx*u,y+ry*v,start);
   function path(coords){
    ctx.beginPath();
    let [a,b]=coords[0];at(a,b,true);
    for(const [c,d,e,f,g,h] of coords.slice(1)){
     for(let i=1;i<=18;i++){
      const t=i/18,q=1-t;
      at(q*q*q*a+3*q*q*t*c+3*q*t*t*e+t*t*t*g,q*q*q*b+3*q*q*t*d+3*q*t*t*f+t*t*t*h);
     }
     a=g;b=h;
    }
   }
   if(eyes.openness<=.08){
    ctx.beginPath();
    for(let i=0;i<=24;i++)point(x+rx*(i/12-1),y-.043*Math.sin(pi*i/24),i===0);
    ctx.lineCap='round';ctx.lineWidth=9;ctx.strokeStyle='#382927';ctx.stroke();
    continue;
   }
   // All expression marks share the same spherical projection as the face.
   function stroke(points,color,width){
    ctx.beginPath();
    points.forEach(([u,v],i)=>at(u,v,i===0));
    ctx.lineWidth=width*eyes.size;ctx.strokeStyle=color;
    ctx.lineJoin='round';ctx.lineCap='round';ctx.stroke();
   }
   function shape(points,color){
    ctx.beginPath();points.forEach(([u,v],i)=>at(u,v,i===0));
    ctx.closePath();ctx.fillStyle=color;ctx.fill();
   }
   const curve=(count,fn)=>Array.from({length:count+1},(_,i)=>fn(i/count));
   const style=eyes.style;
   if(eyes.blush){
    ellipse(x+s*.052,y-.302,.119,.044,'#f19b8a');
    for(let i=-1;i<=1;i++)stroke([[i*.23-.35,-1.36],[i*.23-.22,-1.20]],'#d96b67',4);
   }
   if(freckles.visible){
    for(const [dx,dy,r] of [[.51,-.48,.013],[.606,-.438,.017],[.694,-.485,.014],[.576,-.536,.011]])
     ellipse(s*dx,dy,r*freckles.size,r*freckles.size,freckles.color);
   }
   if(style==='Laugh'||(style==='Wink'&&s>0)){
    stroke(curve(30,t=>[t*1.78-.89,.58*Math.sin(t*pi)-.26]),eyes.color,18);
    continue;
   }
   if(style==='Hearts'){
    shape(curve(80,t=>{
     const a=2*pi*t;
     return [Math.sin(a)**3,(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/17+.08];
    }),eyes.color);
    if(eyes.highlight)ellipse(x-.113*eyes.size,y+.111*eyes.size,.033,.026,'#ffffff');
    continue;
   }
   if(style==='Sparkle'){
    ellipse(x,y,rx,ry,eyes.color);
    for(const [cx,cy,r] of [[.17,.14,.78],[-.49,-.42,.27]]){
     shape(curve(8,t=>{const a=t*2*pi,k=(Math.round(t*8)%2?.29:1)*r;
      return [cx+Math.sin(a)*k,cy+Math.cos(a)*k];
     }),'#fff5a5');
    }
    continue;
   }
   if(style==='Dizzy'){
    stroke(curve(100,t=>[(1-t)*Math.cos(t*5*pi),(1-t)*Math.sin(t*5*pi)]),eyes.color,12);
    continue;
   }
   if(style==='Shock'||style==='Tears'){
    ellipse(x,y,rx,ry,eyes.color);
    ellipse(x,y,rx*.92,ry*.93,'#fffdf8');
    const px=x+rx*eyes.lookX,py=y+ry*eyes.lookY;
    ellipse(px,py,rx*.72*eyes.pupils,ry*.79*eyes.pupils,eyes.color);
    if(eyes.highlight){
     ellipse(px-.059,py+.079,.056,.054,'white');
     ellipse(px+.053,py-.082,.029,.027,'white');
    }
    if(style==='Tears'){
     shape([[-.86,-.54],[-.38,-.56],[-.27,-1.73],[-.75,-1.62]],'#84cef4');
     ellipse(x+s*rx*.6,y-.56*ry,.089,.056,'#a5e2fc');
     stroke([[-.64,-.75],[-.56,-1.38]],'white',4);
    }
    continue;
   }
   if(style==='Fire'){
    // Three rounded white flame tips lean in the same direction on both lenses.
    const flame=[[-.58,-.31],[-.91,.72,-.76,.58,-.29,.08],
     [-.74,1.86,-.39,1.58,.09,.32],[.05,1.19,.36,.96,.57,.14],
     [.81,-.79,.41,-.95,.03,-.93],[-.26,-.92,-.47,-.62,-.58,-.31]];
    path(flame.map(row=>row.map((v,i)=>i%2?v:-s*v)));
    ctx.closePath();ctx.fillStyle='#fffaf6';ctx.fill();
    ctx.lineJoin='round';ctx.strokeStyle=eyes.color;ctx.lineWidth=10*eyes.size;ctx.stroke();
    continue;
   }
   if(style==='Fury'){
    const wedge=[[-1,.77],[.99,-.21],[.63,-.62],[-.12,-.73],[-.75,-.54]];
    shape(wedge,'#fffaf1');ctx.save();ctx.clip();
    ellipse(x,y-.043,rx*.65*eyes.pupils,ry*.63*eyes.pupils,eyes.color);
    ctx.restore();stroke(wedge.slice(0,2),eyes.color,18);stroke(wedge.slice(1),eyes.color,7);
    continue;
   }
   if(style==='Deadpan'){
    stroke([[-.83,0],[.83,0]],eyes.color,16);
    continue;
   }
   if(style==='Open'){
    // A big iris set toward the nose, a white crescent on the outer side, and a lid
    // that is heavy above and outside, thin at the nose and open underneath.
    const lid=[[-.36,-1],[-.8,-.86,-1.02,-.45,-1,-.02],[-1,.55,-.55,1,.1,1],[.65,1,1,.55,1.02,.05],[1.04,-.3,1.03,-.7,.98,-.92]];
    path([...lid,[.7,-1.06,0,-1.08,-.36,-1]]);
    ctx.closePath();ctx.fillStyle='#ffffff';ctx.fill();
    ctx.save();ctx.clip();
    const px=x-s*rx*.37+rx*eyes.lookX,py=y+ry*(eyes.lookY+.04);
    ellipse(px,py,.65*rx*eyes.pupils,.86*ry*eyes.pupils,eyes.color);
    if(eyes.highlight)ellipse(px-.2*rx,py+.36*ry,.052*eyes.size,.052*eyes.size*eyes.openness,'#ffffff');
    ctx.restore();
    ctx.fillStyle='#403b45';
    path([...lid,[.96,-.7,.95,-.45,.93,-.2],[.86,.45,.5,.7,.05,.67],[-.4,.63,-.7,.3,-.72,-.1],[-.72,-.5,-.6,-.8,-.36,-1]]);
    ctx.closePath();ctx.fill();
    // Two short lashes at the outer corner.
    path([[-.99,.12],[-1.08,.3,-1.17,.42,-1.33,.55],[-1.3,.72,-1.13,.68,-1.08,.58],[-1,.52,-.9,.5,-.8,.52],[-.86,.38,-.93,.24,-.99,.12]]);
    ctx.closePath();ctx.fill();
    path([[-.86,.5],[-.88,.64,-.93,.74,-1.02,.86],[-.92,.99,-.76,.95,-.68,.87],[-.6,.84,-.52,.84,-.42,.86],[-.58,.74,-.72,.62,-.86,.5]]);
    ctx.closePath();ctx.fill();
    continue;
   }
   if(style==='Storybook'||style==='Wink'){
    const lid=[[-1,-.19],[-.94,.5,-.54,.96,.08,.97],[.72,.99,1.02,.53,.97,-.49]];
    path([...lid,[.67,-.98,-.56,-1.03,-1,-.19]]);
    ctx.closePath();ctx.fillStyle='#f5fbff';ctx.fill();
    ctx.save();ctx.clip();
    const px=x+rx*(eyes.lookX-.08*s),py=y+ry*(eyes.lookY+.08);
    ellipse(px,py,.807*rx*eyes.pupils,1.01*ry*eyes.pupils,eyes.color);
    ctx.clip();
    const row=v=>h/2-v*PAINT.unit;
    const wash=ctx.createLinearGradient(0,row(py+ry),0,row(py-ry));
    wash.addColorStop(0,'rgba(22,32,80,.48)');
    wash.addColorStop(.54,'rgba(39,58,94,0)');
    wash.addColorStop(1,eyes.highlight?'rgba(183,239,255,.68)':'rgba(183,239,255,0)');
    ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
    if(eyes.highlight){
     const radius=.135*Math.min(rx,ry)*eyes.pupils;
     ellipse(px-.25*rx*eyes.pupils,py+.32*ry*eyes.pupils,radius,radius,'#ffffff');
    }
    ctx.restore();
    if(eyes.lowerLiner){
     // Follow the lower lid from the outer corner, tapering toward the center.
     path([[-.979,-.15],[-.72,-.725,-.12,-.952,.39,-.833],
           [-.14,-1.036,-.84,-.79,-1.07,-.133]]);
     ctx.closePath();ctx.fillStyle='#343555';ctx.fill();
    }
    // Broad outer corner tapering to a narrow inner lash.
    path([...lid,[1.09,.4,.91,1.11,.13,1.14],[-.56,1.2,-.99,.63,-1.19,-.06],[-1.12,-.09,-1.05,-.13,-1,-.19]]);
    ctx.closePath();ctx.fillStyle='#343555';ctx.fill();
    continue;
   }
   const lid=[[-.59,-.87],[-.93,-.64,-1.05,.23,-.75,.68],[-.46,1.15,.25,1.08,.64,.61],[.93,.31,1.04,-.06,.96,-.5]];
   path([...lid,[.76,-.93,-.08,-1.1,-.59,-.87]]);
   ctx.closePath();ctx.fillStyle='#fffdf8';ctx.fill();
   ctx.save();ctx.clip();
   const pupil=[[.18,-.76],[-.28,-.71,-.48,-.3,-.4,.25],[-.34,1.04,.04,1.28,.65,.98],[1.06,.74,1.17,.08,.95,-.4],[.79,-.65,.58,-.77,.18,-.76]];
   path(pupil.map(row=>row.map((value,i)=>i%2?
    .16+(value-.16)*eyes.pupils+eyes.lookY:
    .29+(value-.29)*eyes.pupils-s*eyes.lookX)));
   ctx.fillStyle=eyes.color;ctx.fill();
   if(eyes.highlight){
    ctx.save();ctx.clip();
    const radius=.123*Math.min(rx,ry)*eyes.pupils;
    ellipse(x+rx*(eyes.lookX-.29*s-.215*eyes.pupils),
            y+ry*(eyes.lookY+.16+.236*eyes.pupils),radius,radius,'#ffffff');
    ctx.restore();
    path([[.57,-.88],[.68,-.7,.76,-.51,.86,-.42],[.9,-.55,.88,-.76,.86,-.9]]);
    ctx.fillStyle='#fffdf8';ctx.fill();
   }
   ctx.restore();
   path(lid);
   ctx.lineWidth=13*eyes.size;ctx.lineCap='round';ctx.strokeStyle=eyes.color;ctx.stroke();
   path([[-.85,.48],[-1.21,.57,-1.2,.56,-.94,.19]]);
   ctx.fillStyle=eyes.color;ctx.fill();
  }
  // Brows go on last, so lowered ones stay in front of the eyes.
  for(const s of [-1,1]){
   if(brows.visible){
    ctx.beginPath();
    for(const edge of [1,-1])for(let j=0;j<=40;j++){
     const t=edge===1?j/40:1-j/40;
     const bx=s*(.475+brows.spacing+(t-.5)*.47*brows.width);
     const by=.224+brows.height+brows.arch*4*t*(1-t)+(t-.5)*brows.tilt;
     const weight=brows.thickness*bold*(1-.42*t)*Math.sqrt(1-Math.pow(2*t-1,8));
     point(bx,by+edge*weight,edge===1&&j===0);
    }
    ctx.closePath();ctx.fillStyle=brows.color;ctx.fill();
   }
  }
  texture.generateMipmaps=!pixels;texture.magFilter=pixels?T.NearestFilter:T.LinearFilter;
  texture.minFilter=pixels?T.NearestFilter:T.LinearMipmapLinearFilter;texture.needsUpdate=true;
 };
}
function clothingEditor(girl){
 const palette={Olive:'#999848',Cream:'#fff2d4',Tan:'#c9a17a',Rust:'#ad5133',Coral:'#e58b75',Sky:'#77accc',Navy:'#303d5a',Plum:'#845a75',Charcoal:'#403a37',White:'#fafafa'};
 const byName=name=>girl.getObjectByName(name);
 const cap=byName('Baseball cap'),head=byName('Head'),glasses=byName('Glasses'),torso=byName('Torso');
 const panel=document.getElementById('wardrobe'),toggle=document.getElementById('capToggle');
 const faceMesh=byName('Painted face');
 const sculpt=headSculpt(faceMesh.geometry),shapeHair=hairSculptor(head),paintFace=facePainter(faceMesh);
 const round={height:1,depth:1,jawWidth:1,jawForward:0,jawHeight:0,jawRoundness:.25,squareness:0,chin:0};
 const sketch={...round,jawWidth:1.04,jawForward:.21,squareness:.49,chin:.12};
 const presets={
  laugh:[{style:'Laugh',blush:true},{arch:.135,tilt:-.095},{width:1.42,smile:.107,open:.133}],
  wink:[{style:'Wink',color:'#527bc0',blush:true,lookX:.12},{tilt:-.12},{width:1.2,smile:.091,open:.06}],
  sparkle:[{style:'Sparkle',color:'#ae581e',size:1.19},{arch:.115},{width:.62,smile:.035,open:.098}],
  hearts:[{style:'Hearts',blush:true,color:'#e43260',size:1.15},{arch:.115},{width:1.07,smile:.08,open:.115}],
  shock:[{style:'Shock',pupils:.4,size:1.2,highlight:false},{height:.115,arch:.144},{width:.54,open:.135,smile:0,thickness:.034}],
  tears:[{style:'Tears',size:1.16,pupils:1.05,lookY:.07,color:'#32334b'},{tilt:-.19,arch:-.02},{width:1.21,smile:-.092,open:.092}],
  fire:[{style:'Fire',color:'#252337',size:1.04,spacing:-.02,height:.01},
        {tilt:.2,arch:.083,height:.055,thickness:.058,width:.65,spacing:-.1,color:'#252337'},
        {width:.93,smile:-.109,open:0,thickness:.024,color:'#252337'}],
  fury:[{style:'Fury',pupils:.59},{tilt:.2,arch:-.039,height:-.08,thickness:.072},{width:1.29,smile:-.102,open:.043}],
  dizzy:[{style:'Dizzy',size:1.15},{tilt:-.16,arch:.048},{width:.81,smile:-.057,open:.096}],
  deadpan:[{style:'Deadpan'},{arch:0,tilt:0,thickness:.022},{width:.84,smile:0,open:0}]
 };
 function setExpression(name){
  if(name==='neutral'){
   kit.setValues({eyes:initial.eyes,brows:initial.brows,mouth:initial.mouth});return;
  }
  const [eyes,brows,mouth]=presets[name];
  kit.setValues({
   eyes:{...initial.eyes,style:'Classic',color:'#382927',size:1,openness:1,lookX:0,lookY:0,blush:false,highlight:true,...eyes},
   brows:{...initial.brows,visible:true,width:.92,spacing:0,height:.06,thickness:.038,arch:.075,tilt:0,...brows},
   mouth:{...initial.mouth,height:.044,thickness:.018,...mouth}
  });
 }
 const kit=DialKit.createDialKit('Girl',/* Girl controls */{
  "pixels": {
    "enabled": true,
    "size": [
      3,
      2,
      12,
      1
    ]
  },
  "expressions": {
    "neutral": {
      "type": "action",
      "label": "Neutral"
    },
    "laugh": {
      "type": "action",
      "label": "Big laugh"
    },
    "wink": {
      "type": "action",
      "label": "Playful wink"
    },
    "sparkle": {
      "type": "action",
      "label": "Starstruck"
    },
    "hearts": {
      "type": "action",
      "label": "Heart eyes"
    },
    "shock": {
      "type": "action",
      "label": "Total shock"
    },
    "tears": {
      "type": "action",
      "label": "Waterworks"
    },
    "fire": {
      "type": "action",
      "label": "Fire"
    },
    "fury": {
      "type": "action",
      "label": "Furious"
    },
    "dizzy": {
      "type": "action",
      "label": "Dizzy"
    },
    "deadpan": {
      "type": "action",
      "label": "Deadpan"
    }
  },
  "hair": {
    "style": {
      "type": "select",
      "options": [
        "Ponytail",
        "Buns",
        "Short"
      ],
      "default": "Ponytail"
    },
    "color": "#d0aa7e",
    "bangs": true,
    "length": [
      1,
      0.55,
      1.38,
      0.01
    ],
    "fullness": [
      1,
      0.68,
      1.16,
      0.01
    ],
    "clip": false,
    "accessoryColor": "#e8abe0"
  },
  "headShape": {
    "sketch": {
      "type": "action",
      "label": "Sketch profile"
    },
    "round": {
      "type": "action",
      "label": "Round head"
    },
    "height": [
      1,
      0.85,
      1.2,
      0.01
    ],
    "depth": [
      1,
      0.8,
      1.2,
      0.01
    ],
    "jawWidth": [
      1.04,
      0.72,
      1.24,
      0.01
    ],
    "jawForward": [
      0.24,
      -0.08,
      0.32,
      0.01
    ],
    "jawHeight": [
      0.01,
      -0.15,
      0.15,
      0.005
    ],
    "jawRoundness": [
      0.8,
      0,
      1,
      0.01
    ],
    "squareness": [
      0.28,
      0,
      0.8,
      0.01
    ],
    "chin": [
      0,
      -0.12,
      0.22,
      0.01
    ],
    "_collapsed": true
  },
  "eyes": {
    "style": {
      "type": "select",
      "options": [
        "Open",
        "Storybook",
        "Classic",
        "Laugh",
        "Wink",
        "Sparkle",
        "Hearts",
        "Shock",
        "Tears",
        "Fire",
        "Fury",
        "Dizzy",
        "Deadpan"
      ],
      "default": "Open"
    },
    "blush": true,
    "_collapsed": true,
    "size": [
      1.15,
      0.55,
      1.2,
      0.01
    ],
    "height": [
      -0.09,
      -0.1,
      0.13,
      0.01
    ],
    "spacing": [
      -0.02,
      -0.14,
      0.1,
      0.01
    ],
    "openness": [
      1,
      0,
      1.18,
      0.01
    ],
    "pupils": [
      1,
      0.4,
      1.3,
      0.01
    ],
    "lookX": [
      0.02,
      -0.6,
      0.6,
      0.01
    ],
    "lookY": [
      -0.23,
      -0.55,
      0.55,
      0.01
    ],
    "color": "#668047",
    "lowerLiner": true,
    "highlight": true
  },
  "brows": {
    "_collapsed": true,
    "visible": true,
    "height": [
      -0.08,
      -0.3,
      0.12,
      0.01
    ],
    "arch": [
      0.065,
      -0.08,
      0.15,
      0.005
    ],
    "tilt": [
      -0.01,
      -0.2,
      0.2,
      0.005
    ],
    "spacing": [
      -0.1,
      -0.1,
      0.08,
      0.005
    ],
    "width": [
      0.73,
      0.55,
      1.25,
      0.01
    ],
    "thickness": [
      0.032,
      0.012,
      0.075,
      0.001
    ],
    "color": "#673b2c"
  },
  "mouth": {
    "_collapsed": true,
    "height": [
      0.085,
      -0.12,
      0.1,
      0.005
    ],
    "width": [
      0.89,
      0.5,
      1.45,
      0.01
    ],
    "smile": [
      0.074,
      -0.11,
      0.11,
      0.001
    ],
    "open": [
      0,
      0,
      0.135,
      0.005
    ],
    "thickness": [
      0.018,
      0.006,
      0.035,
      0.001
    ],
    "color": "#402521"
  },
  "freckles": {
    "visible": true,
    "size": [
      1,
      0.4,
      2,
      0.05
    ],
    "color": "#b65c43",
    "_collapsed": true
  },
  "proportions": {
    "_collapsed": true,
    "headSize": [
      1.11,
      0.75,
      1.28,
      0.01
    ],
    "headWidth": [
      1,
      0.85,
      1.15,
      0.01
    ],
    "bodyWidth": [
      1,
      0.8,
      1.24,
      0.01
    ],
    "bodyLength": [
      1,
      0.8,
      1.23,
      0.01
    ]
  },
  "face": {
    "_collapsed": true,
    "earSize": [
      1.04,
      0.65,
      1.35,
      0.01
    ],
    "earHeight": [
      0.06,
      -0.16,
      0.16,
      0.01
    ],
    "glasses": false,
    "lensColor": "#d93ae8",
    "lensOpacity": [
      0.28,
      0,
      1,
      0.01
    ],
    "frameHeight": [
      0,
      -0.1,
      0.12,
      0.01
    ],
    "frameColor": "#382927"
  },
  "limbs": {
    "_collapsed": true,
    "armAngle": [
      34,
      22,
      70,
      0.1
    ],
    "armLength": [
      0.92,
      0.8,
      1.18,
      0.01
    ],
    "handSize": [
      1.08,
      0.7,
      1.32,
      0.01
    ],
    "shoeSize": [
      1.09,
      0.85,
      1.18,
      0.01
    ],
    "toeAngle": [
      11.1,
      0,
      32,
      0.1
    ]
  },
  "outfit": {
    "_collapsed": true,
    "shirt": "#e8abe0",
    "shorts": "#302960",
    "shoes": "#e8abe0",
    "cap": false,
    "capTilt": [
      -4.5,
      -10,
      0,
      0.5
    ],
    "crown": "#f4f3f1",
    "brim": "#b98552"
  },
  "resetFace": {
    "type": "action",
    "label": "Reset face"
  },
  "resetModel": {
    "type": "action",
    "label": "Reset model"
  }
}/* End controls */,{id:'girl-lowpoly',onAction:key=>{if(key==='resetModel')kit.resetValues();
  if(key.startsWith('expressions.'))setExpression(key.split('.')[1]);
  if(key==='resetFace')kit.setValues(faceDefaults);
  if(key==='headShape.sketch'||key==='headShape.round'){
   kit.setValues({headShape:key==='headShape.sketch'?sketch:round});
   document.querySelector('[data-angle="1.570796327"]').click();
  }}});
 const initial=kit.getValues();
 const faceDefaults=Object.fromEntries(['eyes','brows','mouth','freckles','face'].map(name=>[name,initial[name]]));
 const mount=document.getElementById('dialPanel');
 const button=document.getElementById('showDials');
 DialKit.createDialRoot({target:mount,mode:'inline',theme:'light'});
 function show(open){
  mount.hidden=!open;
  button.setAttribute('aria-expanded',String(open));
  button.textContent=open?'Hide DialKit':'Show DialKit';
 }
 show(innerWidth>760);
 button.onclick=()=>show(mount.hidden);
 toggle.onclick=()=>kit.setValue('outfit.cap',!cap.visible);
 const swatches=[],pickers=[];
 for(const item of Object.keys(girl.userData.clothes)){
  const row=document.createElement('div'),key=item.toLowerCase();
  row.setAttribute('role','group');row.setAttribute('aria-label',item);
  const title=document.createElement('strong');title.textContent=item;row.append(title);
  for(const [name,color] of Object.entries(palette)){
   if(name==="White"&&item!=="Shoes"||name==="Cream"&&item==="Shoes")continue;
   const dot=document.createElement('button');
   dot.title=item+' · '+name;dot.setAttribute('aria-label',dot.title);
   dot.style.setProperty('--color',color);
   dot.onclick=()=>kit.setValue('outfit.'+key,color);
   swatches.push({dot,key,color});row.append(dot);
  }
  const label=document.createElement('label'),input=document.createElement('input');
  label.className='custom-color';label.title='Custom '+key+' color';
  input.type='color';input.setAttribute('aria-label',label.title);
  input.oninput=()=>kit.setValue('outfit.'+key,input.value);
  label.append(input);row.append(label);
  pickers.push({key,label,input});
  panel.append(row);
 }
 let url,dirty=true;
 function download(){
  if(dirty){
   if(url)URL.revokeObjectURL(url);
   url=URL.createObjectURL(exportGirl(girl));dirty=false;
  }
  return url;
 }
 save.onclick=()=>{save.href=download()};
 kit.subscribe(({eyes,brows,mouth,freckles,hair,headShape:h,proportions:p,face:f,limbs:l,outfit:o,pixels:px})=>{
  sculpt(h);
  shapeHair(hair,o.cap,sculpt.shape,sculpt.key,faceMesh.scale);
  mats.get(0xd0aa7e).color.set(hair.color);
  mats.get(0xe8abe0).color.set(hair.accessoryColor);
  byName('Flower clip').visible=hair.clip&&!o.cap;
  byName('Ponytail').visible=hair.style==='Ponytail';
  byName('Tail').scale.set(hair.fullness,hair.length,hair.fullness);
  for(const s of [-1,1]){
   const bun=byName('Bun'+s);
   bun.visible=hair.style==='Buns';
   bun.position.y=o.cap?-.06:.735;
   bun.position.z=o.cap?-.57:-.35;
  }
  girl.userData.pixels=px.enabled?px.size:0;
  paintFace(eyes,mouth,freckles,brows,px.enabled);
  // Repaints only the face, so a rigged body is left alone.
  faceMesh.userData.look=(x,y)=>paintFace({...eyes,lookX:eyes.lookX+x,lookY:eyes.lookY+y},mouth,freckles,brows,px.enabled);
  // Keep the chin on the collar, the sleeves on the shoulders and the soles on the floor.
  head.scale.set(p.headSize*p.headWidth,p.headSize*h.height,p.headSize*h.depth);
  head.position.y=.84*(2.471+1.06*(p.bodyLength-1))+1.037*head.scale.y;
  torso.scale.set(p.bodyWidth,p.bodyLength,p.bodyWidth);
  torso.position.y=1.356*(1-p.bodyLength);
  glasses.visible=f.glasses;glasses.position.y=f.frameHeight;
  // Leave clearance for the bottom of the frames when the cheeks project forward.
  const raised=Math.max(0,h.jawHeight+.1*(h.jawRoundness-.25));
  const clearance=Math.max(0,h.jawForward*(1+raised*3)+.19*h.squareness-.13);
  glasses.scale.z=1+.39*clearance;
  glasses.rotation.x=-.14*clearance;
  mats.get(0x382927).color.set(f.frameColor);
  const tint=mats.get(0x89b5ce);
  tint.color.set(f.lensColor);
  tint.opacity=f.lensOpacity;
  mats.get(0xf6fbff).opacity=Math.min(.55,1.5*f.lensOpacity);
  for(const s of [-1,1]){
   byName('Lens '+s).visible=f.lensOpacity>0;
   const ear=byName(s<0?'Left ear':'Right ear');
   ear.scale.set(.304,.302,.203).multiplyScalar(f.earSize);
   ear.position.y=-.405+f.earHeight;
   const jawBlend=T.MathUtils.smoothstep(-ear.position.y/1.037,.25,.83);
   ear.position.x=s*(1.13+jawBlend*(h.jawWidth-1+.42*h.squareness));
   const arm=byName('Arm'+s),hand=byName('Hand'+s);
   arm.position.set(s*.326*p.bodyWidth,1.356+.808*p.bodyLength,0);
   arm.rotation.z=s*T.MathUtils.degToRad(l.armAngle);
   arm.scale.y=l.armLength;
   hand.scale.set(.243,.251/l.armLength,.244).multiplyScalar(l.handSize);
   hand.position.y=-.759-.194*l.handSize/l.armLength;
   const foot=byName('Shoe'+s);
   foot.scale.setScalar(l.shoeSize);foot.rotation.y=s*T.MathUtils.degToRad(l.toeAngle);
  }
  for(const [item,mat] of Object.entries(girl.userData.clothes))mat.color.set(o[item.toLowerCase()]);
  cap.visible=o.cap;cap.rotation.x=T.MathUtils.degToRad(o.capTilt);
  mats.get(0xf4f3f1).color.set(o.crown);mats.get(0xb98552).color.set(o.brim);
  toggle.setAttribute('aria-pressed',String(o.cap));toggle.textContent=o.cap?'Cap on':'Cap off';
  for(const {dot,key,color} of swatches)dot.setAttribute('aria-pressed',String(o[key].toLowerCase()===color));
  for(const {key,label,input} of pickers){
   const color=o[key].toLowerCase();
   if(input.value!==color)input.value=color;
   label.style.setProperty('--color',color);
   label.setAttribute('data-selected',String(!swatches.some(s=>s.key===key&&s.color===color)));
  }
  const height=head.position.y+head.scale.y*(o.cap?1.32:1.037);
  girl.position.y=-height/2;girl.userData.height=height;
  dirty=true;viewer?.draw();
 });
 return {get url(){return download()}};
}
const model=buildGirl();clothingEditor(model);return model};
const LOWPOLY=true;const BONES=["hips","chest","head","upperarm.l","lowerarm.l","hand.l","upperarm.r","lowerarm.r","hand.r","upperleg.l","lowerleg.l","foot.l","upperleg.r","lowerleg.r","foot.r"],FPS=30,REST={"hips":[0,0.40566343069077115,0],"chest":[0,0.97262889146807,0],"head":[0,1.2414254546165762,0],"upperarm.l":[0.21200737357140192,1.106761038303401,8.402461713775466e-8],"lowerarm.l":[0.4535074872195268,1.106761029675295,-0.013856832412451644],"hand.l":[0.787007767542125,1.106761172327773,-7.771204283083671e-7],"upperarm.r":[-0.21200737357140192,1.106761038303401,8.402462316336589e-8],"lowerarm.r":[-0.4535075023360216,1.1067610453270134,-0.013856844833318031],"hand.r":[-0.787007764207426,1.1067612036404313,-8.107836462680623e-7],"upperleg.l":[0.17094506323338043,0.5192506909370512,1.3923272312866117e-8],"lowerleg.l":[0.17094503451943485,0.2923102658421764,0.007888950902514708],"foot.l":[0.17094503719422616,0.1452370907589395,-0.01858585735428992],"upperleg.r":[-0.17094506323338043,0.5192506909370512,1.3923272312866117e-8],"lowerleg.r":[-0.17094503283994913,0.29231026584217623,0.007888950902513561],"foot.r":[-0.17094503719421933,0.1452370907589399,-0.018585857354295]},CLIPS=[["Melee_1H_Attack_Chop","CombatMelee",33,1.0667,1],["Melee_1H_Attack_Jump_Chop","CombatMelee",41,1.3333,1],["Melee_1H_Attack_Slice_Diagonal","CombatMelee",31,1,1],["Melee_1H_Attack_Slice_Horizontal","CombatMelee",42,1.3667,0],["Melee_1H_Attack_Stab","CombatMelee",49,1.6,1],["Melee_2H_Attack_Chop","CombatMelee",50,1.6333,1],["Melee_2H_Attack_Slice","CombatMelee",34,1.1,1],["Melee_2H_Attack_Spin","CombatMelee",73,2.4,1],["Melee_2H_Attack_Spinning","CombatMelee",21,0.6667,1],["Melee_2H_Attack_Stab","CombatMelee",49,1.6,1],["Melee_2H_Idle","CombatMelee",33,1.0667,1],["Melee_Block","CombatMelee",33,1.0667,0],["Melee_Block_Attack","CombatMelee",33,1.0667,1],["Melee_Block_Hit","CombatMelee",33,1.0667,1],["Melee_Blocking","CombatMelee",33,1.0667,1],["Melee_Dualwield_Attack_Chop","CombatMelee",39,1.2667,1],["Melee_Dualwield_Attack_Slice","CombatMelee",36,1.1667,1],["Melee_Dualwield_Attack_Stab","CombatMelee",49,1.6,1],["Melee_Unarmed_Attack_Kick","CombatMelee",29,0.9333,1],["Melee_Unarmed_Attack_Punch_A","CombatMelee",36,1.1667,1],["Melee_Unarmed_Idle","CombatMelee",33,1.0667,1],["Ranged_1H_Aiming","CombatRanged",33,1.0667,0],["Ranged_1H_Reload","CombatRanged",36,1.1667,1],["Ranged_1H_Shoot","CombatRanged",33,1.0667,1],["Ranged_1H_Shooting","CombatRanged",49,1.6,1],["Ranged_2H_Aiming","CombatRanged",49,1.6,0],["Ranged_2H_Reload","CombatRanged",49,1.6,1],["Ranged_2H_Shoot","CombatRanged",33,1.0667,0],["Ranged_2H_Shooting","CombatRanged",33,1.0667,1],["Ranged_Bow_Aiming_Idle","CombatRanged",56,1.8333,1],["Ranged_Bow_Draw","CombatRanged",41,1.3333,0],["Ranged_Bow_Draw_Up","CombatRanged",41,1.3333,0],["Ranged_Bow_Idle","CombatRanged",48,1.5667,1],["Ranged_Bow_Release","CombatRanged",41,1.3333,0],["Ranged_Bow_Release_Up","CombatRanged",42,1.3667,0],["Ranged_Magic_Raise","CombatRanged",64,2.1,1],["Ranged_Magic_Shoot","CombatRanged",29,0.9333,1],["Ranged_Magic_Spellcasting","CombatRanged",21,0.6667,1],["Ranged_Magic_Spellcasting_Long","CombatRanged",77,2.5333,1],["Ranged_Magic_Summon","CombatRanged",130,4.3,1],["Death_A","General",25,0.8,0],["Death_A_Pose","General",1,0,1],["Death_B","General",80,2.6333,0],["Death_B_Pose","General",1,0,1],["Hit_A","General",21,0.6667,1],["Hit_B","General",27,0.8667,1],["Idle_A","General",33,1.0667,1],["Idle_B","General",65,2.1333,1],["Interact","General",40,1.3,1],["PickUp","General",40,1.3,1],["Spawn_Air","General",40,1.3,0],["Spawn_Ground","General",40,1.3,0],["Throw","General",42,1.3667,1],["Use_Item","General",49,1.6,1],["Crawling","MovementAdvanced",33,1.0667,1],["Crouching","MovementAdvanced",33,1.0667,1],["Dodge_Backward","MovementAdvanced",13,0.4,0],["Dodge_Forward","MovementAdvanced",13,0.4,0],["Dodge_Left","MovementAdvanced",13,0.4,0],["Dodge_Right","MovementAdvanced",13,0.4,0],["Running_HoldingBow","MovementAdvanced",25,0.8,1],["Running_HoldingRifle","MovementAdvanced",25,0.8,1],["Running_Strafe_Left","MovementAdvanced",25,0.8,1],["Running_Strafe_Right","MovementAdvanced",25,0.8,1],["Sneaking","MovementAdvanced",65,2.1333,1],["Walking_Backwards","MovementAdvanced",33,1.0667,1],["Jump_Full_Long","MovementBasic",71,2.3333,1],["Jump_Full_Short","MovementBasic",36,1.1667,1],["Jump_Idle","MovementBasic",33,1.0667,1],["Jump_Land","MovementBasic",21,0.6667,0],["Jump_Start","MovementBasic",19,0.6,0],["Running_A","MovementBasic",25,0.8,1],["Running_B","MovementBasic",25,0.8,1],["Walking_A","MovementBasic",33,1.0667,1],["Walking_B","MovementBasic",33,1.0667,1],["Walking_C","MovementBasic",49,1.6,1],["Cheering","Simulation",51,1.6667,1],["Lie_Down","Simulation",91,3,0],["Lie_Idle","Simulation",81,2.6667,1],["Lie_StandUp","Simulation",71,2.3333,0],["Push_Ups","Simulation",32,1.0333,1],["Sit_Chair_Down","Simulation",25,0.8,0],["Sit_Chair_Idle","Simulation",109,3.6,1],["Sit_Chair_StandUp","Simulation",25,0.8,0],["Sit_Floor_Down","Simulation",31,1,0],["Sit_Floor_Idle","Simulation",121,4,1],["Sit_Floor_StandUp","Simulation",35,1.1333,0],["Sit_Ups","Simulation",53,1.7333,1],["Waving","Simulation",65,2.1333,1],["Skeletons_Awaken_Standing","Special",31,1,0],["Skeletons_Idle","Special",129,4.2667,1],["Skeletons_Inactive_Standing_Pose","Special",1,0,1],["Skeletons_Taunt","Special",32,1.0333,0],["Skeletons_Taunt_Longer","Special",91,3,0],["Skeletons_Walking","Special",49,1.6,1],["Chop","Tools",131,4.3333,1],["Chopping","Tools",41,1.3333,1],["Dig","Tools",141,4.6667,1],["Digging","Tools",43,1.4,1],["Fishing_Bite","Tools",68,2.2333,1],["Fishing_Cast","Tools",59,1.9333,1],["Fishing_Catch","Tools",98,3.2333,1],["Fishing_Idle","Tools",71,2.3333,1],["Fishing_Reeling","Tools",49,1.6,1],["Fishing_Struggling","Tools",104,3.4333,1],["Fishing_Tug","Tools",58,1.9,1],["Hammer","Tools",131,4.3333,1],["Hammering","Tools",81,2.6667,1],["Holding_A","Tools",31,1,1],["Holding_B","Tools",31,1,1],["Holding_C","Tools",31,1,1],["Lockpick","Tools",91,3,1],["Lockpicking","Tools",71,2.3333,1],["Pickaxe","Tools",182,6.0333,1],["Pickaxing","Tools",113,3.7333,1],["Saw","Tools",73,2.4,1],["Sawing","Tools",21,0.6667,1],["Work_A","Tools",77,2.5333,1],["Work_B","Tools",94,3.1,1],["Work_C","Tools",111,3.6667,1],["Working_A","Tools",46,1.5,1],["Working_B","Tools",77,2.5333,1],["Working_C","Tools",61,2,1]],MOTION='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';
   
const smooth=T.MathUtils.smoothstep,clamp=T.MathUtils.clamp,V3=T.Vector3,Q=T.Quaternion;

// ---- Characters: run each sheet's own builder with its saved control values. ----
function savedValues(config){
 const out={};
 for(const [key,v] of Object.entries(config)){
  if(key==='_collapsed'||v?.type==='action')continue;
  if(Array.isArray(v))out[key]=v[0];
  else if(v&&typeof v==='object')out[key]='type' in v?(v.default??v.value??v.options?.[0]?.value??v.options?.[0]):savedValues(v);
  else out[key]=v;
 }
 return out;
}
const loading=[];
function create(name,options={}){
 let repaint;
 const kit={createDialRoot(){},createDialKit(_,config){
  const values=savedValues(config); for(const key of Object.keys(options))Object.assign(values[key],options[key]);
  return {getValues:()=>values,setValue(){},setValues(){},resetValues(){},subscribe(fn){fn(values);repaint=scale=>fn({...values,eyes:{...values.eyes,openness:values.eyes.openness*scale}})}};
 }};
 // The editor expects its own page controls. Give it detached ones.
 const page={getElementById:()=>document.createElement('button'),querySelector:()=>document.createElement('button'),createElement:tag=>document.createElement(tag)};
 const model=CAST[name](kit,page,options.outfit?.long);
 // Paint the eyelid positions once, using the sheet's own eye openness control.
 const face=model.getObjectByName('Painted face').material,open=face.map;
 const lids=[.62,.25,0].map(scale=>{
  repaint(scale);
  const copy=document.createElement('canvas');copy.width=LOWPOLY?open.image.width:1024;copy.height=LOWPOLY?open.image.height:512;
  copy.getContext('2d').drawImage(open.image,0,0,copy.width,copy.height);
  const map=new T.CanvasTexture(copy);map.flipY=false;map.colorSpace=T.SRGBColorSpace;
  if(LOWPOLY)for(const k of ['generateMipmaps','minFilter','magFilter'])map[k]=open[k];
  return map;
 });
 repaint(1);
 model.userData.eyes={face,frames:[open,...lids],look:model.getObjectByName('Painted face').userData.look};
 model.traverse(part=>{
  const mat=part.material;
  // Facets stay flat while the limbs bend.
  if(LOWPOLY&&mat)mat.flatShading=true;
  if(typeof mat?.userData.paint!=='string'||mat.map)return;
  loading.push(new Promise((done,fail)=>{mat.map=new T.TextureLoader().load('data:image/png;base64,'+mat.userData.paint,done,undefined,fail)}));
  mat.map.flipY=false;mat.map.colorSpace=T.SRGBColorSpace;
 });
 return model;
}

// ---- Rig: move the rigid parts onto bones, and skin the parts that bend. ----
const SIDES=[[1,'l'],[-1,'r']];
// Low-poly limbs have no edges at the joints. Cut their triangles there, so they can bend.
function slice(geo,along,levels){
 const p=geo.attributes.position;
 let tris=[];
 for(let i=0;i<p.count;i+=3)tris.push([0,1,2].map(k=>new V3().fromBufferAttribute(p,i+k)));
 for(const level of levels)tris=tris.flatMap(tri=>{
  const side=tri.map(v=>along(v)>level),above=side.filter(Boolean).length;
  if(above%3===0)return [tri];
  const i=side.indexOf(above===1),[a,b,c]=[0,1,2].map(k=>tri[(i+k)%3]);
  const cut=v=>a.clone().lerp(v,(level-along(a))/(along(v)-along(a))),d=cut(b),e=cut(c);
  return [[a,d,e],[d,b,c],[d,c,e]];
 });
 const out=new T.BufferGeometry().setFromPoints(tris.flat());
 out.computeVertexNormals();return out;
}
function rig(name,options){
 const source=create(name,options);
 source.position.set(0,0,0);
 const body=source.getObjectByName('Body')||source,b=body.scale.x;
 const find=n=>source.getObjectByName(n),head=find('Head');
 const legs=body.children.filter(o=>o.isGroup&&!o.name&&Math.abs(o.position.y-1.31)<.01);
 if(legs.length!==2)throw Error('Could not find the legs of '+name);
 for(const leg of legs){
  const s=Math.sign(leg.position.x);leg.rotation.z=0;leg.position.x=s*.27;
  find('Shoe'+s).position.x=s*.285;
 }
 for(const [s] of SIDES)find('Arm'+s).rotation.z=s*Math.PI/2;
 source.updateMatrixWorld(true);

 const root=new T.Group(),bones={},at={};
 const armY=find('Arm1').position.y,armScale=find('Arm1').scale.y,hipY=1.31*b;
 at.hips=[0,hipY*REST.hips[1]/REST['upperleg.l'][1],0];
 at.chest=[0,1.75*b,0];
 at.head=[0,head.position.y-1.0*head.scale.y,0];
 for(const [s,k] of SIDES){
  const arm=find('Arm'+s).position,reach=d=>[(arm.x+s*d*armScale)*b,arm.y*b,0];
  at['upperarm.'+k]=reach(0);at['lowerarm.'+k]=reach(.4);at['hand.'+k]=reach(.76);
  at['upperleg.'+k]=[s*.27*b,hipY,0];at['lowerleg.'+k]=[s*.27*b,.74*b,0];at['foot.'+k]=[s*.27*b,.33*b,0];
 }
 const parents={chest:'hips',head:'chest'};
 for(const [,k] of SIDES)Object.assign(parents,{['upperarm.'+k]:'chest',['lowerarm.'+k]:'upperarm.'+k,['hand.'+k]:'lowerarm.'+k,['upperleg.'+k]:'hips',['lowerleg.'+k]:'upperleg.'+k,['foot.'+k]:'lowerleg.'+k});
 for(const id of BONES){
  const bone=bones[id]=new T.Bone(),p=parents[id];bone.name=id;
  bone.position.fromArray(at[id]).sub(p?new V3().fromArray(at[p]):new V3());
  (p?bones[p]:root).add(bone);
 }
 root.updateMatrixWorld(true);
 const list=BONES.map(id=>bones[id]),skeleton=new T.Skeleton(list);

 function attach(part,id){
  const m=bones[id].matrixWorld.clone().invert().multiply(part.matrixWorld);
  bones[id].add(part);part.matrixAutoUpdate=false;part.matrix.copy(m);part.matrixWorldNeedsUpdate=true;
 }
 // weight(p) gives the share of the second bone at a rest position.
 function skin(part,first,second,weight,along,levels){
  let geo=part.geometry;
  if(geo.type==='CylinderGeometry'){
   const g=geo.parameters;geo=new T.CylinderGeometry(g.radiusTop,g.radiusBottom,g.height,g.radialSegments,18);
  }else geo=geo.clone();
  geo.applyMatrix4(part.matrixWorld);
  if(LOWPOLY)geo=slice(geo,along,levels);
  const pos=geo.attributes.position,index=[],weights=[],i=BONES.indexOf(first),j=BONES.indexOf(second),p=new V3();
  for(let k=0;k<pos.count;k++){
   const w=weight(p.fromBufferAttribute(pos,k));
   index.push(i,j,0,0);weights.push(1-w,w,0,0);
  }
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(index,4));
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  const mesh=new T.SkinnedMesh(geo,part.material);
  mesh.frustumCulled=false;root.add(mesh);mesh.updateMatrixWorld(true);mesh.bind(skeleton);
 }
 const centre=part=>{part.geometry.computeBoundingBox();return part.geometry.boundingBox.getCenter(new V3()).applyMatrix4(part.matrixWorld)};
 // Size in the part's own units.
 const size=part=>{part.geometry.computeBoundingBox();return part.geometry.boundingBox.getSize(new V3())};
 attach(head,'head');
 for(const part of [...find('Torso').children]){
  if(LOWPOLY?size(part).y>.5:part.geometry.type==='LatheGeometry')skin(part,'hips','chest',p=>smooth(p.y/b,1.45,2.05),p=>p.y/b,[1.6,1.75,1.9]);
  else attach(part,centre(part).y>1.8*b?'chest':'hips');
 }
 for(const [s,k] of SIDES){
  const arm=find('Arm'+s),elbow=Math.abs(at['lowerarm.'+k][0]),shoulder=Math.abs(at['upperarm.'+k][0]),soft=.13*b;
  for(const part of [...arm.children]){
   const x=Math.abs(centre(part).x),long=LOWPOLY?part.name!=='Hand'+s&&size(part).y>.4:part.geometry.type==='CylinderGeometry'&&part.geometry.parameters.height>.4;
   if(long)skin(part,'upperarm.'+k,'lowerarm.'+k,p=>smooth(Math.abs(p.x),elbow-soft,elbow+soft),p=>Math.abs(p.x),[elbow-soft,elbow,elbow+soft]);
   else if(part.name==='Hand'+s)attach(part,'hand.'+k);
   else attach(part,(x-shoulder)<.2*b?'upperarm.'+k:'lowerarm.'+k);
  }
  attach(find('Shoe'+s),'foot.'+k);
 }
 for(const leg of legs){
  const k=leg.position.x>0?'l':'r',knee=.74*b,soft=.12*b;
  for(const part of [...leg.children]){
   const {y:length}=size(part);
   if(LOWPOLY?part.geometry.boundingBox.max.y>0:part.geometry.type==='LatheGeometry')attach(part,'upperleg.'+k);
   else if(length>.6)skin(part,'upperleg.'+k,'lowerleg.'+k,p=>1-smooth(p.y,knee-soft,knee+soft),p=>p.y,[knee-soft,knee,knee+soft]);
   else attach(part,'lowerleg.'+k);
  }
 }
 for(const part of [...body.children])if(part.isMesh)attach(part,'hips');
 const ears=['Left ear','Right ear'].map(n=>{
  const ear=head.getObjectByName(n);return {at:ear.position.clone().multiply(head.scale).add(new V3(0,head.position.y-at.head[1],0)),r:ear.scale.x*head.scale.x};
 });
 return {name,root,eyes:source.userData.eyes,bones,at,b,ears,unit:hipY/REST['upperleg.l'][1],
  // Half width, height and depth of the blocky head.
  headBox:new V3(1.09,1.04,1.02).multiply(head.scale),
  headRadius:1.02*Math.max(head.scale.x,head.scale.y),headCentre:new V3(0,head.position.y-at.head[1],0),
  handRadius:.25*b*Math.cbrt(find2(bones,'Hand1')),handOffset:.193*b*armScale};
}
function find2(bones,name){const m=bones['hand.l'].children.find(o=>o.name===name),s=m.scale;return s.x*s.y*s.z/(.243*.251*.244)}

// ---- Motion: unpack the baked clips. ----
async function unpack(){
 const packed=Uint8Array.from(atob(MOTION),c=>c.charCodeAt(0));
 const bytes=new Uint8Array(await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
 const count=bytes.length/2,ints=new Int16Array(count);
 for(let i=0;i<count;i++)ints[i]=bytes[i]|bytes[count+i]<<8;
 let start=0;
 return CLIPS.map(([name,pack,frames,duration,loop])=>{
  const tracks=3+3*BONES.length,data=ints.subarray(start,start+=tracks*frames);
  for(let k=0;k<tracks;k++)for(let f=1;f<frames;f++)data[k*frames+f]+=data[k*frames+f-1];
  // How far the hips travel upwards, so the camera can make room for jumps.
  let rise=0;for(let f=0;f<frames;f++)rise=Math.max(rise,data[frames+f]/8000);
  return {name,pack,rise:Math.min(2.2,Math.max(0,rise*2.5-.35)),label:name.replace(/_/g,' '),frames,duration,loop:!!loop,data};
 });
}
const emptyPose=()=>({hips:new V3(),q:BONES.map(()=>new Q())});
const qa=new Q(),qb=new Q();
function sample(clip,time,out){
 const {frames:n,data}=clip,f=clip.duration?clamp(time/clip.duration,0,1)*(n-1):0,i=Math.floor(f),j=Math.min(n-1,i+1),u=f-i;
 const read=(k,x)=>data[k*n+x];
 const quat=(q,k,x)=>{const a=read(k,x)/32767,b=read(k+1,x)/32767,c=read(k+2,x)/32767;return q.set(a,b,c,Math.sqrt(Math.max(0,1-a*a-b*b-c*c))).normalize()};
 out.hips.fromArray([0,1,2].map(k=>(read(k,i)*(1-u)+read(k,j)*u)/8000));
 for(let k=0;k<BONES.length;k++)out.q[k].slerpQuaternions(quat(qa,3+3*k,i),quat(qb,3+3*k,j),u);
 return out;
}

// ---- Pose: apply rotations, then keep big heads, hands and feet from sinking into things. ----
const at=BONES.reduce((o,id,i)=>(o[id]=i,o),{});
const heel=(LOWPOLY?[[-.15,-.33],[.15,-.33],[-.26,.1],[.26,.1],[-.26,.4],[.26,.4],[-.15,.61],[.15,.61]]:[[0,-.28],[-.2,.1],[.2,.1],[-.17,.42],[.17,.42],[0,.54]]).map(([x,z])=>new V3(x,-.33,z));
const swing=new Q(),lean=new Q(),v1=new V3(),v2=new V3(),v3=new V3(),v4=new V3();
function pose(actor,motion,buried){
 const {bones,unit,b,root}=actor,q=motion.q;
 const world=actor.world??=BONES.map(()=>new Q());
 world.forEach((w,i)=>w.copy(q[i]));
 const offset=id=>bones[id].position;
 bones.hips.position.set(motion.hips.x*unit,actor.at.hips[1]+motion.hips.y*unit,motion.hips.z*unit);
 root.position.set(0,0,0);root.quaternion.identity();
 const chest=offset('chest').clone().applyQuaternion(world[at.hips]).add(bones.hips.position);
 const neck=offset('head').clone().applyQuaternion(world[at.chest]).add(chest);
 const ears=actor.ears.map(e=>({p:e.at.clone().applyQuaternion(world[at.head]).add(neck),r:e.r}));
 const skull=v4.copy(actor.headCentre).applyQuaternion(world[at.head]).add(neck).clone();
 const inHips=world[at.hips].clone().invert(),inChest=world[at.chest].clone().invert(),inHead=world[at.head].clone().invert();
 const spots=[];
 for(const [s,k] of SIDES){
  const up=at['upperarm.'+k],low=at['lowerarm.'+k],hand=at['hand.'+k];
  const shoulder=offset('upperarm.'+k).clone().applyQuaternion(world[at.chest]).add(chest);
  const palm=new V3();
  const reach=()=>{
   palm.set(s*actor.handOffset,0,0).applyQuaternion(world[hand]).add(v1.copy(offset('hand.'+k)).applyQuaternion(world[low])).add(v1.copy(offset('lowerarm.'+k)).applyQuaternion(world[up])).add(shoulder);
  };
  for(let pass=0;pass<(LOWPOLY?24:8);pass++){
   reach();v2.copy(palm);
   // Head: a sphere. Torso: a cone that widens towards the hem.
   v1.copy(palm).sub(skull);
   const clear=actor.headRadius+actor.handRadius*.9;
   if(LOWPOLY){
    // A box with rounded edges, turned with the head.
    const p=v1.applyQuaternion(inHead),r=actor.handRadius*.9,box=actor.headBox;
    const depth=((p.x/(box.x+r))**4+(p.y/(box.y+r))**4+(p.z/(box.z+r))**4)**.25;
    if(depth<1)v2.copy(p.multiplyScalar(1/Math.max(.05,depth)).applyQuaternion(world[at.head])).add(skull);
   }else if(v1.length()<clear)v2.copy(skull).addScaledVector(v1.normalize(),clear);
   for(const ear of ears){
    const room=ear.r+actor.handRadius*.9;
    if(v1.copy(v2).sub(ear.p).length()<room)v2.copy(ear.p).addScaledVector(v1.normalize(),room);
   }
   v1.copy(v2).sub(bones.hips.position).applyQuaternion(inChest);
   const y=v1.y/b,wide=(y<1.2?.545-.13*clamp(y-.3,0,.9):0)*b+actor.handRadius*.72,flat=Math.hypot(v1.x,v1.z);
   if(y>-.35&&y<1.2&&flat<wide){
    if(flat<.01)v1.set(s*.01,v1.y,0);
    const grow=wide/Math.hypot(v1.x,v1.z);v1.x*=grow;v1.z*=grow;
    v2.copy(v1.applyQuaternion(world[at.chest])).add(bones.hips.position);
   }
   if(v2.distanceToSquared(palm)<1e-6)break;
   swing.setFromUnitVectors(v1.copy(palm).sub(shoulder).normalize(),v3.copy(v2).sub(shoulder).normalize());
   for(const i of [up,low,hand])world[i].premultiply(swing);
  }
  reach();spots.push([palm,actor.handRadius*.9]);
  const hip=offset('upperleg.'+k).clone().applyQuaternion(world[at.hips]).add(bones.hips.position);
  const knee=offset('lowerleg.'+k).clone().applyQuaternion(world[at['upperleg.'+k]]).add(hip);
  const ankle=offset('foot.'+k).clone().applyQuaternion(world[at['lowerleg.'+k]]).add(knee);
  spots.push([knee,.16*b]);
  for(const h of heel)spots.push([h.clone().multiplyScalar(b).applyQuaternion(world[at['foot.'+k]]).add(ankle),0]);
 }
 // The torso rests on its surface: sample the hem and the shoulders.
 for(const [centre,rot,r] of [[bones.hips.position,world[at.hips],.44],[neck,world[at.chest],.3]]){
  for(let a=0;a<8;a++)spots.push([new V3(Math.cos(a*Math.PI/4)*r*b,0,Math.sin(a*Math.PI/4)*r*b).applyQuaternion(rot).add(centre),0]);
 }
 bones.hips.quaternion.copy(world[at.hips]);
 bones.chest.quaternion.copy(inHips).multiply(world[at.chest]);
 bones.head.quaternion.copy(inChest).multiply(world[at.head]);
 for(const [,k] of SIDES)for(const [id,parent] of [['upperarm.','chest'],['lowerarm.','upperarm.'],['hand.','lowerarm.'],['upperleg.','hips'],['lowerleg.','upperleg.'],['foot.','lowerleg.']]){
  const p=parent.endsWith('.')?parent+k:parent;
  bones[id+k].quaternion.copy(world[at[p]]).invert().multiply(world[at[id+k]]);
 }
 // Lying down: rest on the oversized head by tipping the whole body, then lift out of the floor.
 lean.identity();
 if(!buried){
  const dip=actor.headRadius-skull.y;
  if(dip>0){
   let far=null,best=.01;
   for(const [p] of spots){const d=Math.hypot(p.x-skull.x,p.z-skull.z);if(p.y<.6*b&&d>best){best=d;far=p}}
   if(far){
    const angle=Math.asin(clamp(dip/best,0,.55))*smooth(best,.8*b,1.8*b);
    v1.set(skull.x-far.x,0,skull.z-far.z).normalize();
    lean.setFromAxisAngle(v2.set(-v1.z,0,v1.x),angle);
   }
  }
  let low=v1.copy(skull).applyQuaternion(lean).y-actor.headRadius;
  for(const [p,r] of spots)low=Math.min(low,v1.copy(p).applyQuaternion(lean).y-r);
  root.position.y=Math.max(0,-low);
  root.quaternion.copy(lean);
 }
 actor.centre=v1.copy(bones.hips.position).applyQuaternion(root.quaternion).add(root.position).clone();
}


   // Blink: seconds spent at each eyelid frame. Negative time counts down to the next blink.
const LIDS=[[1,.03],[2,.03],[3,.07],[2,.035],[1,.035]],BLINK=LIDS.reduce((s,l)=>s+l[1],0);
function blink(actor,dt,asleep){
 actor.blink+=dt;
 // Every so often, blink twice in a row.
 if(actor.blink>=BLINK)actor.blink=Math.random()<.15?-.12:-(1.8+Math.random()*3.4);
 let lid=0,t=actor.blink;
 if(asleep)lid=3;
 else if(t>=0)for(const [frame,length] of LIDS){lid=frame;if((t-=length)<0)break}
 actor.eyes.face.map=actor.eyes.frames[lid];
}

   const motions=unpack(); export {rig,motions,emptyPose,sample,pose,blink,loading}