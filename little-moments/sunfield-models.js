// Sunfield model builders isolated from the meadow's mesh helpers.
function sunfieldModels(){
  const lerp=T.MathUtils.lerp, B=(...args)=>new T.BoxGeometry(...args);
  const toon=(color,params)=>new T.MeshLambertMaterial({color,...params});
  function mesh(geo,material,x,y,z,parent){
    const o=new T.Mesh(geo,material);o.position.set(x,y,z);parent.add(o);return o;
  }
function bakeGroup(g){const by=new Map();g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),M=new THREE.Matrix4(),NM=new THREE.Matrix3();
  g.traverse(o=>{if(!o.isMesh)return;const q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();M.multiplyMatrices(inv,o.matrixWorld);q.applyMatrix4(M);const e=by.get(o.material)||by.set(o.material,{p:[],n:[],t:[]}).get(o.material);
    for(const a of q.attributes.position.array)e.p.push(a);for(const a of q.attributes.normal.array)e.n.push(a);if(q.attributes.uv)for(const a of q.attributes.uv.array)e.t.push(a);});
  g.clear();for(const[m,e] of by){const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(e.p,3));q.setAttribute('normal',new THREE.Float32BufferAttribute(e.n,3));if(m.map)q.setAttribute('uv',new THREE.Float32BufferAttribute(e.t,2));mesh(q,m,0,0,0,g);}
  return g;}
// a boat hull along z (bow at +z): rounded plan, flared sides, raised bow
function hullGeo(L,W,H,bow=.35,cap=true){const n=18,ring=[],p=[],ix=[];
  for(let j=0;j<=n;j++){const t=j/n,z=(t-.5)*L,w=W/2*(t<.55?lerp(.78,1,Math.sin(t/.55*Math.PI/2)):Math.max(.02,Math.cos((t-.55)/.45*Math.PI/2)**.7)),top=H+bow*Math.max(0,(t-.45)/.55)**2,kl=.28*H*Math.max(0,(t-.7)/.3)**2;
    const row=[[w,top],[w*.93,top*.6+kl*.4],[w*.7,H*.18+kl],[0,kl],[-w*.7,H*.18+kl],[-w*.93,top*.6+kl*.4],[-w,top]];for(const[x,y] of row)p.push(x,y,z);ring.push(top);}
  const m=7;for(let j=0;j<n;j++){for(let i=0;i<m-1;i++){const a=j*m+i;ix.push(a,a+m,a+1,a+1,a+m,a+m+1);}if(cap){const a=j*m,b=a+m-1;ix.push(a,b,a+m,b,b+m,a+m);}}
  for(let i=1;i<m-1;i++)ix.push(0,i,i+1);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);const q=g.toNonIndexed();q.computeVertexNormals();return q;}
// the hull's top edge, as a ring of points (starboard bow-ward, then port back): for the rim and the deck
function hullEdge(L,W,H,bow,n=26){const w=t=>W/2*(t<.55?lerp(.78,1,Math.sin(t/.55*Math.PI/2)):Math.max(.02,Math.cos((t-.55)/.45*Math.PI/2)**.7)),top=t=>H+bow*Math.max(0,(t-.45)/.55)**2,a=[],b=[];
  for(let j=0;j<=n;j++){const t=j/n,z=(t-.5)*L;a.push([w(t),top(t),z]);b.unshift([-w(t),top(t),z]);}return{pts:[...a,...b.slice(1,-1)],w,top};}
function makeBoat(kind,col='#e07a2f'){const g=new THREE.Group(),hm=toon(col,{side:THREE.DoubleSide}),white=toon('#f1efe6'),cream=toon('#f4ead2',{emissive:'#3a3424'}),wood=toon('#a5734c'),woodD=toon('#7a5236'),seam=toon('#6b4630'),dark=toon('#2f3338'),glass=toon('#4f7f8c'),warm=toon('#f3cf6a',{emissive:'#6a5420'}),brass=toon('#c9a13b'),red=toon('#d0413a'),grey=toon('#8a9094');
  const V3=THREE.Vector3,deckM=toon('#b07a4f',{side:THREE.DoubleSide});
  // a thick rounded rim round the gunwale, like a fender all the way round
  const rim=(L,W,H,bow,y,r,m=cream)=>{const{pts}=hullEdge(L,W,H,bow);const c=new THREE.CatmullRomCurve3(pts.map(([x,yy,z])=>new V3(x*.985,yy+y,z)),true,'centripetal');mesh(new THREE.TubeGeometry(c,pts.length*3,r,8,true),m,0,0,0,g);};
  // a flat plank deck that fills the hull, planks running fore and aft
  const deck=(L,W,H,bow,y,inset=.9,z0=-1,z1=1)=>{const{w}=hullEdge(L,W,H,bow),sh=new THREE.Shape(),n=24,pt=[];
    for(let j=0;j<=n;j++){const t=j/n;pt.push([w(t)*inset,(t-.5)*L*.97]);}sh.moveTo(pt[0][0],-pt[0][1]);for(let j=1;j<=n;j++)sh.lineTo(pt[j][0],-pt[j][1]);for(let j=n-1;j>=0;j--)sh.lineTo(-pt[j][0],-pt[j][1]);sh.closePath();
    mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI/2),deckM,0,y,0,g);
    for(let x=-W/2+.3;x<W/2-.2;x+=.3){let s0=null;for(let j=0;j<=40;j++){const t=j/40,inn=w(t)*inset>Math.abs(x)+.05,z=(t-.5)*L*.97;if(inn&&s0===null)s0=z;if((!inn||j===40)&&s0!==null){const e=inn?z:z-L/40;if(e-s0>.3)mesh(B(.025,.012,e-s0),seam,x,y+.006,(s0+e)/2,g);s0=null;}}}};
  const porthole=(x,y,z,r,face,frame=brass)=>{const o=new THREE.Group();mesh(new THREE.TorusGeometry(r,r*.22,6,16),frame,0,0,0,o);mesh(new THREE.CircleGeometry(r,16),warm,0,0,-.005,o);o.position.set(x,y,z);o.rotation.y=face;g.add(o);};
  const lifeRing=(x,y,z,face,R=.3)=>{const o=new THREE.Group();for(let k=0;k<8;k++){const q=mesh(new THREE.TorusGeometry(R,R*.3,6,5,Math.PI/4),k%2?white:red,0,0,0,o);q.rotation.z=k*Math.PI/4;}o.position.set(x,y,z);o.rotation.y=face;g.add(o);};
  const barrel=(x,y,z,s=1)=>{const pts=[];for(let k=0;k<=8;k++){const t=k/8;pts.push(new THREE.Vector2(.26*s*(1+.18*Math.sin(t*Math.PI)),t*.62*s));}mesh(new THREE.LatheGeometry(pts,12),wood,x,y,z,g);for(const t of[.15,.85])mesh(new THREE.CylinderGeometry(.3*s,.3*s,.05*s,12),dark,x,y+t*.62*s,z,g);mesh(new THREE.CylinderGeometry(.24*s,.24*s,.02,12),woodD,x,y+.62*s,z,g);};
  const pole=(a,b,r,m)=>{const d=new V3().subVectors(b,a),o=mesh(new THREE.CylinderGeometry(r,r,d.length(),8),m,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,g);o.quaternion.setFromUnitVectors(new V3(0,1,0),d.normalize());return o;};
  const rbox=(w,h,d,r,m,x,y,z)=>{const sh=new THREE.Shape(),hw=w/2-r,hh=h/2-r;sh.moveTo(-hw,-h/2);sh.lineTo(hw,-h/2);sh.quadraticCurveTo(w/2,-h/2,w/2,-hh);sh.lineTo(w/2,hh);sh.quadraticCurveTo(w/2,h/2,hw,h/2);sh.lineTo(-hw,h/2);sh.quadraticCurveTo(-w/2,h/2,-w/2,hh);sh.lineTo(-w/2,-hh);sh.quadraticCurveTo(-w/2,-h/2,-hw,-h/2);
    return mesh(new THREE.ExtrudeGeometry(sh,{depth:d-.08,bevelEnabled:true,bevelThickness:.04,bevelSize:.04,bevelSegments:2}).translate(0,0,-(d-.08)/2),m,x,y,z,g);};
  const planks=(w,d,x,y,z,ov=0)=>{mesh(B(w,.12,d),wood,x,y,z,g);for(let k=1;k<Math.round(w/.26);k++)mesh(B(.025,.015,d),seam,x-w/2+k*w/Math.round(w/.26),y+.065,z,g);};
  if(kind==='sail'){const L=6.4,W=2,H=.95,bw=.25,Y=-.35;mesh(hullGeo(L,W,H,bw,false),hm,0,Y,0,g);rim(L,W,H,bw,Y,.09,white);deck(L,W,H,bw,Y+H-.12);
    rbox(1.2,.5,2.1,.12,white,0,.86,-.25);mesh(B(1.05,.06,1.9),wood,0,1.12,-.25,g);for(const s of[-1,1])for(const z of[-.9,-.25,.4])porthole(s*.61,.88,z,.09,s*Math.PI/2);
    for(const s of[-1,1])mesh(B(.32,.3,1.4),wood,s*.55,.72,-2.05,g);mesh(B(.06,.08,1.1),woodD,0,.95,-2.75,g).rotation.x=-.25;   // cockpit benches and the tiller
    mesh(new THREE.CylinderGeometry(.06,.08,7.4,8),white,0,4.2,.55,g);mesh(new THREE.CylinderGeometry(.045,.045,2.9,6).rotateX(Math.PI/2),wood,0,1.35,-1,g);
    for(const s of[-1,1]){pole(new V3(s*.85,.75,2.6),new V3(s*.85,1.25,2.6),.02,grey);pole(new V3(s*.85,1.25,2.6),new V3(0,1.25,3.15),.02,grey);pole(new V3(0,.8,3.15),new V3(0,1.25,3.15),.02,grey);}   // bow rail
    const sail=toon('#ffffff',{emissive:'#8a8a86',side:THREE.DoubleSide}),cloth=(a,b,c,bulge)=>{const p=[],n=7;const P=(i,j)=>{const s=i/n,t=j/n,q=[0,1,2].map(k=>a[k]*(1-s-t)+b[k]*s+c[k]*t);q[0]+=bulge*27*s*t*(1-s-t);return q;};
      for(let i=0;i<n;i++)for(let j=0;j<n-i;j++){p.push(...P(i,j),...P(i+1,j),...P(i,j+1));if(i+j<n-1)p.push(...P(i+1,j),...P(i+1,j+1),...P(i,j+1));}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(p,3));q.computeVertexNormals();mesh(q,sail,0,0,0,g);};
    cloth([0,1.5,.45],[0,1.5,-2.35],[0,7.6,.5],.4);cloth([0,1.1,3],[0,1.25,.75],[0,7.1,.62],.3);}

  return bakeGroup(g);
}
function train(){
  const scene=new T.Group();
const g=new THREE.Group(),body=new THREE.Group(),model=new THREE.Group();g.add(body);body.add(model);scene.add(g);
  const redC=toon('#d65f48',{emissive:'#331610'}),redD=toon('#b04a38'),cream=toon('#f3dfb4',{emissive:'#3a3020'}),dark=toon('#4a505b'),blk=toon('#24272c'),grey=toon('#6d747d'),rail=toon('#f1e6c8'),gl=toon('#6f9db2'),frm=toon('#4a3d36'),steel=toon('#9aa1a4'),amber=toon('#f0a22c'),tail=toon('#e0402c'),brass=toon('#e0963a'),lampW=toon('#fff3cf',{emissive:'#8a7a4a'});
  const bar=(p,m,x0,y0,z0,x1,y1,z1,r=.035)=>{const d=new THREE.Vector3(x1-x0,y1-y0,z1-z0),l=d.length(),o=mesh(new THREE.CylinderGeometry(r,r,l,6),m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,p);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o;};
  // a profile in x,y drawn along z, with softened edges
  const ext=(p,pts,z0,z1,m,bv=.07)=>{const s=new THREE.Shape();pts.forEach(([x,y],k)=>k?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return mesh(new THREE.ExtrudeGeometry(s,{depth:z1-z0-2*bv,bevelEnabled:bv>0,bevelThickness:bv,bevelSize:bv,bevelSegments:2}).translate(0,0,z0+bv),m,0,0,0,p);};
  const arc=(w,y,h,t)=>{const a=[],b=[];for(let k=0;k<=12;k++){const x=lerp(w,-w,k/12),c=1-(x/w)**2;a.push([x,y+h*Math.sqrt(Math.max(0,c*.8+c*c*.2))]);b.unshift([x,y+(h-t)*Math.sqrt(Math.max(0,c))]);}return[...a,...b];};
  const disc=(r,w,n=18)=>new THREE.CylinderGeometry(r,r,w,n).rotateZ(Math.PI/2),round=(r,w,n=18)=>new THREE.CylinderGeometry(r,r,w,n).rotateX(Math.PI/2);
  const bogie=(p,z,wb,wheel)=>{for(const o of[-wb/2,wb/2]){if(wheel)for(const s of[-1,1]){mesh(disc(.42,.16,20),blk,s*.78,.58,z+o,p);mesh(disc(.46,.05,20),grey,s*.69,.58,z+o,p);mesh(disc(.13,.24,10),steel,s*.8,.58,z+o,p);}
      for(const s of[-1,1]){mesh(B(.16,.34,.36),grey,s*.98,.6,z+o,p);mesh(round(.1,.08,10).rotateY(Math.PI/2),dark,s*1.07,.6,z+o,p);mesh(new THREE.CylinderGeometry(.08,.08,.24,8),steel,s*1.0,.87,z+o,p);}}
    for(const s of[-1,1]){mesh(B(.14,.2,wb+.75),dark,s*.98,.78,z,p);mesh(B(.16,.3,.5),dark,s*1.0,.66,z,p);for(const o of[-.14,0,.14])mesh(new THREE.CylinderGeometry(.065,.065,.3,8),steel,s*1.08,.66,z+o,p);}mesh(B(1.7,.18,.5),dark,0,.8,z,p);};
  const coupler=(p,z,s)=>{mesh(B(.34,.3,.5),blk,0,.86,z+s*.2,p);mesh(B(.46,.36,.2),dark,0,.86,z+s*.42,p);for(const x of[-.2,.2])mesh(new THREE.CylinderGeometry(.04,.04,.4,6),steel,x,.68,z+s*.22,p);};
  // --- locomotive ---
  const st=new THREE.Group(),add=(q,m,x,y,z)=>mesh(q,m,x,y,z,st);
  const hood=(w,y,c)=>[[-w+.07,1.4],[w-.07,1.4],[w-.07,y-c],[w-.07-c,y-.07],[-w+.07+c,y-.07],[-w+.07,y-c]];
  add(B(2.3,.2,8.3),dark,0,1.24,0);add(B(2.36,.07,8.36),grey,0,1.36,0);add(B(2.0,.3,3.0),dark,0,1.02,0);
  ext(st,hood(.92,2.98,.2),.4,3.32,redC);ext(st,hood(.88,2.7,.18),-3.4,-1.1,redC);      // hoods
  ext(st,[[-1.02,1.4],[1.02,1.4],[1.02,3.3],[-1.02,3.3]],-1.22,.62,redC,.06);             // cab
  ext(st,arc(1.24,3.3,.36,.0).slice(0,13),-1.42,.82,cream,.05);                           // curved roof
  // cream band all the way round
  for(const s of[-1,1]){add(B(.03,.32,2.86),cream,s*.925,2.14,1.86);add(B(.03,.32,2.24),cream,s*.885,2.14,-2.25);add(B(.03,.32,1.82),cream,s*1.085,2.14,-.3);add(B(.025,.04,1.82),redD,s*1.085,2.36,-.3);
    // side louvres: a dark panel of slats, two on the long hood
    for(const[z,w,x]of[[1.45,.62,.92],[-2.5,.8,.88]]){add(B(.04,.86,w),redD,s*(x+.01),1.96,z);for(let k=0;k<8;k++)add(B(.06,.045,w-.08),blk,s*(x+.025),1.6+k*.105,z);}
    add(B(.04,.5,.5),redD,s*.925,1.78,2.5);add(B(.05,.06,.05),steel,s*.94,1.8,2.32);for(const z of[.9,2.05,2.92])add(B(.03,1.16,.03),redD,s*.925,2.1,z);add(B(.03,1,.03),redD,s*.885,1.95,-1.9);
    // cab: door, windows and handrails
    add(B(.03,1.5,.03),redD,s*1.085,2.2,-.18);add(B(.03,1.5,.03),redD,s*1.085,2.2,.48);add(B(.06,.05,.16),steel,s*1.1,2.02,-.06);
    for(const[z,w]of[[.15,.5],[-.72,.66]]){add(B(.04,.74,w+.1),redD,s*1.08,2.86,z);add(B(.05,.62,w),gl,s*1.09,2.86,z);if(w>.6)add(B(.06,.62,.04),redD,s*1.095,2.86,z);}
    bar(st,rail,s*1.12,1.5,.56,s*1.12,2.5,.56,.025);bar(st,rail,s*1.12,1.5,-.26,s*1.12,2.5,-.26,.025);
    // front and back cab windows beside the hoods
    for(const z of[.63,-1.23]){add(B(.6,.42,.05),redD,s*.48,3.1,z);add(B(.5,.32,.07),gl,s*.48,3.1,z);}
    // walkway rails
    for(const[z0,z1]of[[.95,3.25],[-3.3,-1.4]]){const X=s*1.1;bar(st,rail,X,2.14,z0,X,2.14,z1);for(const z of[z0,(z0+z1)/2,z1])bar(st,rail,X,1.36,z,X,2.14,z);}
    // steps at the four corners
    for(const z of[3.75,-3.75]){for(const y of[.62,.92])add(B(.3,.06,.5),grey,s*1.05,y,z);for(const o of[-.26,.26])add(B(.06,.7,.05),dark,s*1.14,.96,z+o);}
    add(B(.34,.5,1.1),grey,s*.92,.84,0);add(new THREE.CylinderGeometry(.2,.2,1.2,12).rotateX(Math.PI/2),steel,s*.82,.72,.0);}
  // both ends: buffer beam, railings, lamps, striped plough
  for(const e of[1,-1]){const F=new THREE.Group();F.rotation.y=e>0?0:Math.PI;st.add(F);const a=(q,m,x,y,z)=>mesh(q,m,x,y,z,F);
    a(B(2.36,.52,.16),dark,0,1.12,4.16);for(const s of[-1,1]){a(round(.17,.14,16),dark,s*.95,1.56,4.2);a(round(.13,.16,16),lampW,s*.95,1.56,4.22);a(B(.4,.22,.12),blk,s*.82,1.14,4.24);a(B(.32,.15,.14),amber,s*.82,1.14,4.26);
      bar(F,rail,s*1.1,1.36,4.1,s*1.1,2.2,4.1);bar(F,rail,s*.42,1.36,4.14,s*.42,2.2,4.14);bar(F,rail,s*1.1,2.2,4.1,s*.42,2.2,4.14);bar(F,rail,s*1.1,2.2,4.1,s*1.1,2.2,3.5);bar(F,rail,s*1.1,2.2,3.5,s*1.1,1.36,3.5);}
    bar(F,rail,-.42,1.78,4.14,.42,1.78,4.14);coupler(F,4.2,1);
    // plough: cream with red chevrons
    const P=new THREE.Group();P.position.set(0,.5,4.36);P.rotation.x=.14;F.add(P);mesh(B(2.1,.56,.08),cream,0,0,0,P);for(const s of[-1,1])for(let k=0;k<4;k++){const x=.02+k*.29,c=q=>s*Math.min(q,1.05),sh=new THREE.Shape();sh.moveTo(c(x),.28);sh.lineTo(c(x+.15),.28);sh.lineTo(c(x+.15+.3),-.28);sh.lineTo(c(x+.3),-.28);sh.closePath();const q=new THREE.ShapeGeometry(sh);mesh(q,tail,0,0,.045,P);}}
  // nose: headlamp, outlined panel, grab irons
  const nose=(z,w,top,d)=>{const pts=[[-.56,.95],[.56,.95],[.66,.8],[.66,.5],[.42,0],[-.42,0],[-.66,.5],[-.66,.8]],mk=(k,m,zz)=>{const s=new THREE.Shape();pts.forEach(([x,y],i)=>{const X=x*k*w,Y=(y-.48)*k+top;i?s.lineTo(X,Y):s.moveTo(X,Y);});s.closePath();const o=mesh(new THREE.ExtrudeGeometry(s,{depth:.03,bevelEnabled:false}),m,0,0,0,st);o.position.z=z;if(d<0){o.rotation.y=Math.PI;o.position.z=z;}o.translateZ(zz);};mk(1,cream,0);mk(.84,redC,.02);mk(.5,redD,.03);mk(.45,redC,.04);};
  nose(3.32,1,2.0,1);nose(-3.4,.95,1.95,-1);
  for(const s of[-1,1]){add(B(.28,.32,.03),cream,s*.79,2.14,3.325);add(B(.24,.32,.03),cream,s*.76,2.14,-3.405);}
  add(round(.27,.3,20),redC,0,2.72,3.3);add(round(.25,.1,20),cream,0,2.72,3.45);add(round(.2,.13,20),lampW,0,2.72,3.45);add(round(.16,.2,16),dark,0,2.5,-3.42);add(round(.12,.24,16),tail,0,2.5,-3.42);
  // roof: stack, horn, vents
  add(B(.42,.36,.34),cream,-.3,3.72,-.45);add(B(.5,.08,.42),redD,-.3,3.9,-.45);add(new THREE.CylinderGeometry(.14,.17,.4,12),dark,0,3.1,1.6);add(B(.9,.08,.8),redD,0,2.97,2.4);add(B(.7,.07,.6),blk,0,3.0,2.4);add(B(.8,.07,1.2),redD,0,2.68,-2.3);
  bar(st,steel,.62,3.45,.6,.62,3.82,.6,.04);{const h=add(new THREE.CylinderGeometry(.2,.05,.5,16,1,false).rotateX(Math.PI/2),brass,.62,3.86,.78);h.rotation.x=-.06;add(round(.13,.03,14),blk,.62,3.885,1.02);}
  bogie(st,2.25,1.5,false);bogie(st,-2.25,1.5,false);bakeGroup(st);model.add(st);
  const wheels=[];for(const z of[3,1.5,-1.5,-3]){const W=new THREE.Group(),t=new THREE.Group(),h=new THREE.Group();W.position.set(0,.58,z);for(const s of[-1,1]){mesh(disc(.42,.16,20),blk,s*.78,0,0,t);mesh(disc(.46,.05,20),grey,s*.69,0,0,t);mesh(disc(.13,.24,10),steel,s*.8,0,0,h);mesh(B(.22,.07,.5),grey,s*.78,0,0,h);}bakeGroup(t);bakeGroup(h);W.add(t,h);W.userData.r=.42;model.add(W);wheels.push(W);}
  // --- carriages ---
  const wagon=L=>{const o={g:new THREE.Group(),L,b:L/2-1.75};scene.add(o.g);return o;};
  const base=(G,L)=>{mesh(B(2.2,.2,L),dark,0,1.14,0,G);mesh(B(1.5,.36,L*.34),dark,0,.86,0,G);for(const s of[-1,1]){mesh(B(.3,.42,1),grey,s*.8,.8,s*.5,G);bogie(G,s*(L/2-1.75),1.3,true);coupler(G,s*(L/2-.1),s);}};
  const coach=(lo,hi,ln,roofC)=>{const L=9.6,o=wagon(L),G=new THREE.Group(),lm=toon(lo,{emissive:'#10180a'}),hm=toon(hi,{emissive:'#33291a'}),lnM=toon(ln),rf=toon(roofC),wl=toon('#8fb0b4');base(G,L);const E=L/2-.95;
    mesh(B(2.3,.84,E*2),lm,0,1.66,0,G);mesh(B(2.28,1.14,E*2),hm,0,2.64,0,G);for(const s of[-1,1]){mesh(B(.03,.05,E*2),lnM,s*1.155,2.1,0,G);mesh(B(.03,.03,E*2),lnM,s*1.155,1.4,0,G);
      for(let k=0;k<8;k++){const z=-E+.62+(k+.5)*(E*2-1.24)/8;mesh(B(.04,.78,.6),frm,s*1.145,2.66,z,G);mesh(B(.05,.66,.48),wl,s*1.15,2.66,z,G);mesh(B(.06,.04,.48),frm,s*1.152,2.66,z,G);}
      for(const e of[-1,1]){mesh(B(.04,1.6,.5),lm,s*1.15,2.1,e*(E-.34),G);mesh(B(.05,.62,.34),wl,s*1.155,2.62,e*(E-.34),G);mesh(B(.06,.05,.1),lnM,s*1.17,2.0,e*(E-.5),G);}
      mesh(B(.04,.1,.7),lnM,s*1.16,1.72,0,G);mesh(B(.05,.14,E*2),rf,s*1.17,3.2,0,G);}
    ext(G,arc(1.26,3.16,.5,0).slice(0,13),-L/2+.12,L/2-.12,rf,.05);for(const z of[-3,-1,1,3]){mesh(B(.5,.2,.7),dark,0,3.72,z,G);mesh(B(.6,.06,.8),rf,0,3.84,z,G);}
    // open platforms at the ends: a shaded doorway under an arched canopy
    for(const e of[-1,1]){const z=e*(L/2-.5);mesh(B(1.9,1.84,.04),frm,0,2.24,e*(E+.01),G);mesh(B(.84,1.66,.06),lm,0,2.1,e*(E+.03),G);mesh(B(.52,.66,.08),wl,0,2.52,e*(E+.03),G);mesh(B(.06,.12,.12),lnM,.32,2,e*(E+.05),G);mesh(B(2.2,.1,.95),grey,0,1.27,z,G);
      for(const s of[-1,1]){mesh(B(.22,1.96,.1),hm,s*1.04,2.22,e*(L/2-.16),G);mesh(B(.24,.8,.11),lm,s*1.04,1.66,e*(L/2-.16),G);mesh(B(.16,.22,.1),tail,s*1.02,1.5,e*(L/2-.08),G);bar(G,rail,s*.9,2.05,e*(L/2-.14),s*.42,2.05,e*(L/2-.14),.03);bar(G,rail,s*.42,2.05,e*(L/2-.14),s*.42,1.3,e*(L/2-.14),.03);for(const y of[.62,.94])mesh(B(.28,.06,.6),grey,s*1.05,y,z,G);}
      ext(G,[[-1.15,3.16],[-1.15,2.92],[-.8,3.1],[-.4,3.2],[0,3.24],[.4,3.2],[.8,3.1],[1.15,2.92],[1.15,3.16],[.8,3.42],[0,3.6],[-.8,3.42]],e>0?L/2-.22:-L/2+.1,e>0?L/2-.1:-L/2+.22,hm,0);}
    bakeGroup(G);o.g.add(G);return o;};
  const green=coach('#7c9a52','#f0dcae','#d9b65a','#4d5362'),teal=coach('#5a979b','#e6e2c8','#d9b65a','#59606b');
  const box=wagon(7.4),load=new THREE.Group(),doors=new THREE.Group();{const L=7.4,G=new THREE.Group(),m=toon('#a04a38',{emissive:'#2a0d08'}),d=toon('#82382b'),rf=toon('#7c4034');base(G,L);
    for(const e of[-1,1]){mesh(B(2.2,2.0,L/2-1.05),m,0,2.22,e*(L/4+.38),G);}mesh(B(2.1,.1,2.2),frm,0,1.26,0,G);mesh(B(2.2,.18,L-.2),m,0,3.2,0,G);mesh(B(.2,1.9,1.9),blk,0,2.2,0,G);
    ext(G,[[-1.2,3.22],[1.2,3.22],[1.2,3.32],[0,3.66],[-1.2,3.32]],-L/2+.05,L/2-.05,rf,.04);for(const s of[-1,1]){for(let k=0;k<=8;k++){const z=-L/2+.2+k*(L-.4)/8;if(Math.abs(z)<.9)continue;mesh(B(.06,1.98,.09),d,s*1.12,2.22,z,G);}for(const y of[1.3,3.14])mesh(B(.07,.12,L-.3),d,s*1.12,y,0,G);for(const e of[-1,1])bar(G,d,s*1.12,1.4,e*1.2,s*1.12,3.05,e*2.9,.04);
      for(let k=0;k<4;k++)bar(G,steel,s*1.16,1.5+k*.42,L/2-.32,s*1.16,1.5+k*.42,L/2-.7,.025);
      mesh(B(.1,1.8,1.96),m,s*1.1,2.22,0,doors);for(const y of[1.4,2.2,3.02])mesh(B(.06,.1,1.9),d,s*1.16,y,0,doors);for(const z of[-.9,0,.9])mesh(B(.06,1.74,.09),d,s*1.16,2.22,z,doors);const b=bar(doors,d,s*1.17,1.45,-.85,s*1.17,2.15,.0,.03);mesh(B(.06,.26,.08),steel,s*1.19,2.0,.6,doors);
      // what you see through the doors when it's loaded
      for(const[y,z,w,h]of[[1.62,-.45,.8,.66],[1.6,.45,.84,.62],[2.24,-.42,.72,.56],[2.2,.46,.76,.54]]){mesh(B(.8,h,w),toon('#c08a4c'),s*.72,y,z,load);mesh(B(.84,.07,w+.04),toon('#8a5f43'),s*.72,y,z,load);}}
    for(const e of[-1,1]){for(const x of[-.6,0,.6])mesh(B(.09,1.98,.06),d,x,2.22,e*(L/2-.12),G);mesh(B(2.2,.1,.07),d,0,2.2,e*(L/2-.12),G);}
    bakeGroup(G);bakeGroup(load);bakeGroup(doors);load.visible=false;box.g.add(G,load,doors);}
  const cars=[green,box,teal];

  let gap=4.35;
  for(const car of cars){
    car.g.position.z=-gap-car.L/2;
    gap+=car.L+.35;
  }
  return {model:scene,wheels};
}
return {train,makeBoat};
}
