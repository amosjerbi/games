'use strict';
const $=id=>document.getElementById(id), T=THREE, pi=Math.PI,{sin,cos}=Math;
let seed=153,rand=()=> (seed=seed*16807%2147483647)/2147483647;
const pick=a=>a[Math.floor(rand()*a.length)],weather=['Sunny','Cloudy','Rainy','Snow'],times=['Day','Sunset','Night','Dawn'],actions=['Reading','Relaxing','Drawing','Music'];
let w=0,d=0,a=0,W,H,scale,night=false;
const SNOW=3;
const paths=[
'M2 5Q7 3 12 6Q17 3 22 5V20Q17 18 12 21Q7 18 2 20Z M12 6V21',
'M20 14A9 9 0 0 1 10 3A9 9 0 1 0 20 14 M18 2v6m-3-3h6',
'M3 21l1-5L17 3q1-1 2 0l2 2q1 1 0 2L8 20Z M14 6l4 4M4 16l4 4',
'M4 16V11a8 8 0 0 1 16 0v5M4 13h4v8H6q-2 0-2-2ZM20 13h-4v8h2q2 0 2-2Z',
'M17 12a5 5 0 1 0-10 0a5 5 0 1 0 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
'M6 17a4 4 0 0 1 0-8 6 6 0 0 1 12 1 3.5 3.5 0 0 1 0 7Z',
'', 'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M12 6v6l4 2',
'M2 9h4l5-4v14l-5-4H2ZM16 9l6 6m0-6-6 6',
'M2 9h4l5-4v14l-5-4H2ZM15 9q3 3 0 6m3-9q6 6 0 12'];
paths[6]=paths[5]+'M8 20l-1 2m6-2-1 2m6-2-1 2';
paths[10]='M12 1v22M9 3l3 3 3-3M9 21l3-3 3 3M2.5 6.5l19 11M3 10.5l4-1-1-4M21 13.5l-4 1 1 4M2.5 17.5l19-11M6 18.5l1-4-4-1M18 5.5l-1 4 4 1';
const icon=i=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[i]+'"/></svg>';
const buttons=actions.map((name,i)=>{let b=document.createElement('button');b.innerHTML=icon(i)+'<span>'+name+'</span>';b.onclick=()=>select(i);document.querySelector('aside').append(b);return b});
const sky=$('sky').getContext('2d'),fx=$('fx').getContext('2d');
function ellipse(c,x,y,rx,ry,color,r=0){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,r,0,2*pi);c.fill()}
// Only offer scenery without passing vehicles or drifting boats.
const quietPlaces=[0,2];
let place=quietPlaces[0];
function nextPlace(){return quietPlaces[(quietPlaces.indexOf(place)+1)%quietPlaces.length]}
const places=['Clock Tower','Railway','Sea','Sailing','Waterfall'];
const placeArt=[
 'M5 7l7-6 7 6H5ZM6 7v15h12V7M4 22h16M15.5 13a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M12 11.4V13l1.3.8M12 19v3',
 'M5 15V6Q5 3 12 3T19 6V15Q19 18 16 18H8Q5 18 5 15ZM5 10H19M12 4V10M8 14h1m6 0h1m-8 4-3 3m11-3 3 3',
 'M2 7q2 3 5 0t5 0 5 0 5 0M2 12q2 3 5 0t5 0 5 0 5 0M2 17q2 3 5 0t5 0 5 0 5 0',
 'M2 16h20l-4 5H6ZM11 13H4l7-10ZM14 5l6 8h-6Z',
 'M2 4h11q5 0 5 5v6M2 8h8q4 0 4 5v3M8 12v4M2 19q2 3 5 0t5 0 5 0 5 0'
];
$('place').onclick=()=>{place=nextPlace();travel=0;update()};
let towerMinute=-1;
function drawClockHands(c,now){
  towerMinute=Math.floor(now.getTime()/60000);
  const minutes=now.getMinutes();
  const hours=now.getHours()%12+minutes/60;
  c.save();
  c.translate(0,-316);
  c.lineCap='round';
  c.strokeStyle='#223e57';
  function hand(turns,length,width){
    const angle=turns*2*pi;
    c.lineWidth=width;
    c.beginPath();
    c.moveTo(0,0);
    c.lineTo(length*sin(angle),-length*cos(angle));
    c.stroke();
  }
  hand(hours/12,19,5.5);
  hand(minutes/60,28,3.4);
  ellipse(c,0,0,3.5,3.5,'#223e57');
  c.restore();
}
function scenery(){
seed=328;let c=sky,L=W/H*1000;c.setTransform(H/1000,0,0,H/1000,0,0);
function gradient(y,h,...colors){let g=c.createLinearGradient(0,y,0,y+h);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));c.fillStyle=g;c.fillRect(0,y,L,h)}
gradient(0,820,...(w&&d===0?['#819fbb','#dae8e7']:[['#208ef3','#52aff8','#bbe9ff'],['#8f84ce','#ffafa0','#ffdf92'],['#151e52','#31518a','#74a7bb'],['#82abde','#fac4bd','#fff1cf']][d]));
if(night)for(let i=0;i<240;i++)ellipse(c,rand()*L,rand()*300,rand()*1.5,1.3,'#ffffdf');
if(d&&!w)ellipse(c,L*.66,d===1?266:165,37,37,'#fffbd4');
// The distant clock house sits behind the rising ridge.
function poly(color,...p){c.fillStyle=color;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.fill()}
// Keep the skyline in front of passing clouds.
if(horizon.width!==W||horizon.height!==H)horizonMap.dispose();
horizon.width=W;horizon.height=H;
c=horizon.getContext('2d');c.setTransform(H/1000,0,0,H/1000,0,0);
horizonMap.needsUpdate=true;
skyline.scale.set(L,1000,1);
cloudCam.right=L;cloudCam.updateProjectionMatrix();
cloudMat.color.set(['#f3fcff','#ffd0a0','#3a4668','#f8dcc8'][d]);
cloudMat.color.multiplyScalar(w===2?.47:w===SNOW?.77:w===1?.8:1);
$('place').innerHTML=quietPlaces.map(i=>
  '<span class="place-label"'+(i===place?'':' aria-hidden="true"')+'><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+placeArt[i]+'"/></svg>'+places[i]+'</span>'
).join('');
$('place').title='Change scenery to '+places[nextPlace()];
spray.visible=place===4;
haze.visible=place===2||place===4;
coast.visible=place===2;
if(coast.visible){
  coast.scale.set(L,1000-seaLevel,1);
  coast.position.set(L/2,(1000-seaLevel)/2,340);
  const water=coast.material.uniforms;
  water.widthView.value=L;water.light.value=night?.42:1;water.storm.value=w===SNOW?.79:w*.5;
}
renderer.shadowMap.needsUpdate=true;
if(place===2||place===4){headland(c,L,poly,place===4);return}
if(place!==0){panorama(c,L,poly,gradient);return}
c.save();c.translate(L*.095,625);let k=Math.min(1,L/1050);c.scale(k,k);
poly('#6298c7',-350,170,90,-100,135,-80,224,-173,345,-47,421,-89,690,170);
function rect(x,y,b,h,f){c.fillStyle=f;c.fillRect(x,y,b,h)}
rect(-150,-52,506,280,'#476686');
poly('#979db8',-150,-52,-118,-113,319,-113,369,-52);
for(let x=90;x<340;x+=93){rect(x,-149,16,49,'#54718b');rect(x-4,-152,24,7,'#435875')}
rect(-64,-353,128,520,'#44627e');rect(31,-353,33,520,'#395972');
rect(-73,-375,146,122,'#547796');rect(-78,-380,156,12,'#38546c');rect(-76,-260,152,10,'#7292a7');
rect(-38,-433,76,53,'#587d99');poly('#375e85',-52,-430,0,-512,52,-430);
if(w===SNOW){
  const frost=night?'#889ac1':'#f5fbff';
  poly(frost,-54,-429,0,-516,54,-429,17,-446,-6,-439,-19,-447);
  rect(-79,-385,158,9,frost);
  poly(frost,64,-114,320,-114,368,-53,64,-53);
  for(let x=90;x<340;x+=93){rect(x,-149,16,42,'#54718b');rect(x-4,-155,24,7,frost)}
}
ellipse(c,0,-316,45,45,'#385570');ellipse(c,0,-316,38,38,'#d9dfcf');
drawClockHands(c,new Date());
for(let i=0;i<12;i++)ellipse(c,31*cos(i*pi/6),-316+31*sin(i*pi/6),2,2,'#395572');
for(let x=-24;x<=24;x+=24)rect(x-5,-421,10,33,night?'#ffe399':'#36516e');
for(let x=-143;x<345;x+=55)rect(x,-25,19,37,night?'#ffe399':'#304f6e');
for(let i=0;i<36;i++)ellipse(c,rand()*600-200,rand()*94+46,64,79,pick(['#408469','#509677','#468d73']));
c.restore();
}
const renderer=new T.WebGLRenderer({canvas:$('world'),alpha:true,antialias:true}),scene=new T.Scene(),cam=new T.OrthographicCamera();
// Sunfield's shaded cloud clusters, drifting across an orthographic sky.
const cloudScene=new T.Scene(), cloudCam=new T.OrthographicCamera(0,1000,1000,0,.1,2000);
cloudCam.position.z=1000;
const horizon=document.createElement('canvas'),horizonMap=new T.CanvasTexture(horizon);
horizonMap.colorSpace=T.SRGBColorSpace;
const skyline=new T.Sprite(new T.SpriteMaterial({map:horizonMap,depthWrite:false}));
skyline.center.set(0,0);skyline.position.z=500;cloudScene.add(skyline);
const clouds=[],cloudMat=new T.MeshBasicMaterial({vertexColors:true,fog:false});
{
  const sg=new T.SphereGeometry(1,12,8),tint=[];
  for(let i=0;i<sg.attributes.position.count;i++){
    const k=T.MathUtils.smoothstep(sg.attributes.position.getY(i),-.95,.45);
    tint.push(.34+.74*k,.68+.48*k,1.18+.14*k);
  }
  sg.setAttribute('color',new T.Float32BufferAttribute(tint,3));
  const R=(min,max)=>min+(max-min)*rand();
  for(let k=0;k<26;k++){
    const g=new T.Group(),n=4+Math.floor(rand()*4);
    for(let p=0;p<n;p++){
      const m=new T.Mesh(sg,cloudMat),s=R(18,34);
      m.scale.set(s*1.5,s*(.84+.36*sin(p*2.1+k)),s);
      m.position.set(R(-40,40),R(-4,6),R(-15,15));g.add(m);
    }
    cloudScene.add(g);
    clouds.push({g,phase:rand(),offset:0,speed:R(2,6),size:R(.78,1.68),y:R(161,448)});
  }
}
// Atmospheric perspective sits between the distant skyline and the foreground.
const haze=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,
  uniforms:{blue:{value:new T.Vector3()}},
  vertexShader:`
    varying float height;
    void main(){height=uv.y;gl_Position=vec4(position.xy,0.,1.);}
  `,
  fragmentShader:`
    uniform vec3 blue;
    varying float height;
    void main(){
      float veil=.09+.16*smoothstep(.28,.69,height);
      gl_FragColor=vec4(blue,veil);
    }
  `
}));
haze.frustumCulled=false;
haze.renderOrder=5;
cloudScene.add(haze);
// One short flyby every five minutes. The sky clock continues across scene changes.
const flock=new T.Group(),birdPeriod=300,flyby=16;
flock.visible=false;
cloudScene.add(flock);
const plumage=new T.MeshBasicMaterial({color:'#263f52',side:T.DoubleSide});
const wingShape=new T.Shape();
wingShape.moveTo(0,0);
wingShape.quadraticCurveTo(7,10,21,4);
wingShape.quadraticCurveTo(10,6,3,-1.5);
wingShape.lineTo(0,-1);
const wingGeo=new T.ShapeGeometry(wingShape);
const birds=[[0,0,1],[64,30,.84],[109,-32,.91],[167,47,.69],[211,-50,.79]].map(([lag,lift,size],i)=>{
  const bird=new T.Group();
  flock.add(bird);
  const body=new T.Mesh(new T.SphereGeometry(1,10,6),plumage);
  body.scale.set(4.3,2,2);bird.add(body);
  const wings=[-1,1].map(side=>{
    const pivot=new T.Group(),wing=new T.Mesh(wingGeo,plumage);
    pivot.scale.x=side;pivot.add(wing);bird.add(pivot);
    return pivot;
  });
  bird.scale.setScalar(size);
  return {bird,wings,lag,lift,phase:i*2.3};
});
function flyBirds(t,width){
  const pass=Math.floor(t/birdPeriod),elapsed=t%birdPeriod;
  flock.visible=pass>0&&elapsed<flyby;
  if(!flock.visible)return;
  const direction=pass%2?1:-1,spacing=Math.min(1,width/850);
  const lead=(width+56+211*spacing)*elapsed/flyby-28;
  plumage.color.set(night?'#acbfd3':'#263f52');
  for(const {bird,wings,lag,lift,phase} of birds){
    const x=lead-lag*spacing;
    bird.position.set(direction>0?x:width-x,783+lift+25*sin(x/width*pi)+7*sin(elapsed*.9+phase),405);
    bird.rotation.z=.12*sin(elapsed*.76+phase);
    const glide=T.MathUtils.smoothstep(sin(elapsed*1.45+phase),-.72,.12);
    const flap=.06+.49*glide*sin(elapsed*10.1+phase);
    wings[0].rotation.z=-flap;wings[1].rotation.z=flap;
  }
}
let lastCloudTime=0;
function drawSky(t){
  // Refresh once per minute, including after a sleeping tab wakes up.
  if(place===0&&Math.floor(Date.now()/60000)!==towerMinute)scenery();
  const blue=haze.material.uniforms.blue.value;
  if(night)blue.set(.14,.26,.51);
  else if(w===2)blue.set(.35,.56,.77);
  else if(d===1||d===3)blue.set(.43,.60,.91);
  else blue.set(.31,.66,.97);
  const width=cloudCam.right,dt=Math.min(.1,t-lastCloudTime);
  lastCloudTime=t;
  const seaside=place===2;
  const count=seaside?Math.min(26,Math.ceil(width/[182,134,97,122][w])+4)
                      :Math.min(26,Math.ceil(width/[330,178,116,165][w])+1);
  for(let i=0;i<clouds.length;i++){
    const cloud=clouds[i],g=cloud.g;
    g.visible=i<count&&(place===0||seaside||i<3);
    if(!g.visible)continue;
    const span=width+440;
    cloud.offset=(cloud.offset+dt*cloud.speed*.08/span)%1;
    const height=seaside?120+cloud.phase*85+((i*3)%5)*32:cloud.y;
    const size=seaside?cloud.size*(i%3===0?.75:1.1):cloud.size;
    g.scale.setScalar(size*(1+Math.min(w,2)*.28));
    g.position.set(((i+.3+cloud.phase*.35)/count+cloud.offset)%1*span-220,1000-height,i*10);
  }
  flyBirds(t,width);
  renderer.clear();renderer.render(cloudScene,cloudCam);renderer.clearDepth();
}
renderer.setClearColor(0,0);renderer.autoClear=false;
renderer.domElement.addEventListener("webglcontextrestored",()=>{renderer.setClearColor(0,0);renderer.shadowMap.needsUpdate=true;});
renderer.shadowMap.autoUpdate=false;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
let hemi=new T.HemisphereLight(0xfffaff,0xffdfaa,1.75),sun=new T.DirectionalLight(0xffefd1,2.05);
sun.position.set(-5,10,4);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10});sun.shadow.normalBias=.013;scene.add(hemi,sun);
const group=(p,x=0,y=0,z=0)=>{let g=new T.Group();p.add(g);g.position.set(x,y,z);return g};
const sphere=new T.SphereGeometry(1,24,16),cube=new T.BoxGeometry(),mats={};
function mesh(p,geo,color,x,y,z,sx=1,sy=1,sz=1){
let mat=color.isMaterial?color:mats[color]??=new T.MeshStandardMaterial({color,roughness:.92});
let o=new T.Mesh(geo,mat);p.add(o);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=o.receiveShadow=true;return o}
const ball=(p,c,...v)=>mesh(p,sphere,c,...v),box=(p,c,...v)=>mesh(p,cube,c,...v),V=(...v)=>new T.Vector3(...v);
function rod(p,c,start,end,r,r2=r){
let u=V(...start),v=V(...end),mid=u.clone().lerp(v,.5),o=mesh(p,new T.CylinderGeometry(r2,r,u.distanceTo(v),20),c,...mid.toArray());o.quaternion.setFromUnitVectors(V(0,1,0),v.sub(u).normalize());return o}
function arc(p,c,points,r){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>V(...v))),24,r,8),c,0,0,0)}
// The meadow follows the original hillside silhouette.
const meadow=group(scene);
const edge=x=>-4.55-4.95*Math.tanh(x/6.8)+.14*sin(x*.8);
function inMeadow(x,z){return z>=edge(x)}
const bladeMotion=`
      vec3 transformed=position;
      float breeze=sin(1.54*uTime+position.x*.86+position.z*.69)
                   +.32*sin(2.49*uTime+position.z*1.83-position.x*.55);
      transformed.x+=.126*position.y*position.y*wind*breeze;
`;
// Blend toward snow at the blade tips while leaving the lower stems visible.
function frostShader(shader){
  shader.uniforms.snow=grassU.snow;
  shader.vertexShader='uniform float snow;\n'+shader.vertexShader.replace('#include <color_vertex>',`
    #include <color_vertex>
    if(snow>0.){
      float drift=.5+.24*sin(position.x*1.72+position.z)+.18*cos(position.z*2.41)+.08*sin(position.x*5.);
      float cover=smoothstep(.07,.72,drift+position.y*.48);
      vec3 frost=mix(vec3(.62,.77,.89),vec3(1.13,1.18,1.22),cover);
      vColor.rgb=mix(vColor.rgb,frost,.57+.43*cover);
    }
  `);
}
const grassU={snow:{value:0},uTime:{value:0},wind:{value:1}};
  const smooth=T.MathUtils.smoothstep;
  function heightAt(x,z){
    const clear=smooth(Math.hypot(x,z),1.75,4.6);
    const ridge=smooth(z-edge(x),0,3.3);
    return (.21+.79*clear)*(.27+.73*ridge)*(.75+.53*smooth(z,.8,5.1));
  }
seed=9;
{
  const points=[],colors=[];
  function triangle(a,b,c,color){
    points.push(...a,...b,...c);
    for(let j=0;j<3;j++)colors.push(color.r,color.g,color.b);
  }
  function addSurface(material){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    material.onBeforeCompile=frostShader;
    const ground=mesh(meadow,geo,material,0,0,0);ground.castShadow=false;ground.layers.enable(1);
    points.length=colors.length=0;
  }
  function patch(a,b,c){
    const x=(a[0]+b[0]+c[0])/3,z=(a[2]+b[2]+c[2])/3;
    const tone=.92+.09*sin(.76*x+.67*z)+.07*cos(1.45*z)+.19*(rand()-.5);
    triangle(a,b,c,new T.Color('#83c94b').multiplyScalar(tone));
  }
  let last=[];
  for(let j=0;j<=16;j++){
    const row=[];
    for(let i=0;i<=36;i++){
      const x=(i-18+(rand()-.5)*.52)*1.3;
      const f=(j+(j>0&&j<16?(rand()-.5)*.5:0))/16;
      row.push([x,0,edge(x)*(1-f)+20*f]);
      if(j&&i){
        const a=last[i-1],b=last[i],c=row[i-1],d=row[i];
        if(rand()<.5){patch(a,c,b);patch(b,c,d)}
        else{patch(a,c,d);patch(a,d,b)}
      }
    }
    last=row;
  }
  addSurface(new T.MeshLambertMaterial({vertexColors:true}));
  // Tapered ribbons with a shared lean and a soft root-to-tip change of color.
  const normals=[],indices=[];
  function vertex(x,y,z,tint){
    points.push(x,y,z);colors.push(tint.r,tint.g,tint.b);normals.push(0,1,0);
  }
  for(let i=0;i<32600;i++){
    const x=rand()*31-15.5,z=rand()*23-10;
    if(!inMeadow(x,z))continue;
    const reach=heightAt(x,z);
    const h=(.52+.64*rand())*reach;
    const width=(.036+rand()*.053)*(.66+.34*reach);
    const lean=h*(-.28+.20*sin(1.25*z+x*.8)+.44*(rand()-.5));
    const k=.5+.23*sin(x*.92+z*.62)+.15*cos(z*1.65-x*.37);
    const root=new T.Color('#47aa47').lerp(new T.Color('#73c83e'),k).multiplyScalar(.8+.28*rand());
    const tip=new T.Color('#59be4b').lerp(new T.Color('#68cc48'),k).multiplyScalar(.89+.155*rand());
    const mid=root.clone().lerp(tip,.76),p=points.length/3;
    vertex(x-width,0,z,root);vertex(x+width,0,z,root);
    vertex(x+lean*.36-width*.69,h*.54,z,mid);vertex(x+lean*.36+width*.69,h*.54,z,mid);
    vertex(x+lean,h,z,tip);
    indices.push(p,p+1,p+2,p+2,p+1,p+3,p+2,p+3,p+4);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geo.setIndex(indices);
  const blades=new T.MeshLambertMaterial({vertexColors:true});
  blades.onBeforeCompile=shader=>{
    frostShader(shader);
    Object.assign(shader.uniforms,grassU);
    shader.vertexShader='uniform float uTime,wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
${bladeMotion}    `);
  };
  const grass=mesh(meadow,geo,blades,0,0,0);grass.castShadow=false;grass.layers.enable(2);
}
// Keep a flower's leaves and petals attached to its stem as it pivots at the root.
const flowers=[],part=new T.Object3D();
function batch(geo,count){
  const instances=new T.InstancedMesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide}),count);
  instances.count=0;
  instances.instanceMatrix.setUsage(T.DynamicDrawUsage);
  meadow.add(instances);
  return (x,y,z,l,h,t,rx,ry,rz,c)=>{
    part.position.set(x,y,z);part.scale.set(l,h,t);part.rotation.set(rx,ry,rz);
    part.updateMatrix();
    const index=instances.count++;
    instances.setMatrixAt(index,part.matrix);
    instances.setColorAt(index,new T.Color(c));
    flowers[flowers.length-1].parts.push({instances,index,rest:part.matrix.clone()});
  };
}
// Small groups of white star-shaped flowers rise above the grass.
seed=761957976;
const stem=batch(new T.CylinderGeometry(.011,.018,1,4),1200);
const petal=batch(new T.OctahedronGeometry(1,0),9600);
for(let i=0;i<96;i++){
  const cx=rand()*29-14.5,cz=rand()*22-10;
  const count=3+Math.floor(rand()*5);
  for(let n=0;n<count;n++){
    const x=cx+rand()*1.24-.62,z=cz+rand()*1.1-.55;
    const show=inMeadow(x,z)&&Math.hypot(x,z)>=3.22;if(!show)continue;
    const s=.083+rand()*.059;
    const y=heightAt(x,z)*(.78+rand()*.39)+.14;
    const spin=rand()*pi;
    if(cz>2&&Math.abs(cx)<4.6 || cz>1&&i%3===0)continue;
    plantFlower(x,y,z,s,spin);
  }
}
function plantFlower(x,y,z,s,spin){
    flowers.push({x,y,z,parts:[],angle:0,speed:0});
    stem(x,y/2,z,1,y,1,0,0,0,'#43903b');
    for(const sign of [-1,1]){
      petal(x+sign*.124,y*(.63+sign*.08),z,.21,.044,.097,0,0,sign*.57,'#40943b');
    }
    const turn=spin;
    for(let j=0;j<5;j++){
      const t=j*pi*.4+turn;
      petal(x+s*.74*cos(t),y+s*(.37-.27*sin(t)),z+s*.72*sin(t),s*1.03,s*.32,s*.52,.34,-t,.46,'#effaff');
    }
    petal(x,y+.037,z,s*.44,s*.38,s*.44,0,0,0,'#e5f5b4');
}
// Keep a few blossoms in reach on narrow screens.
for(const side of [-1,1]){
  for(const [x,z,size] of [[2.79,2.04,.106],[3.11,1.88,.129],[3.32,2.28,.109]]){
    plantFlower(side*x,heightAt(side*x,z)+.25,z,size,x*side);
  }
}
const base=group(scene);
const cream='#fff4d9',red='#2087ad',hair='#142728',skin='#ffb680',gold='#ffe133',blue='#405456',ink='#311f25';
let body=group(base),rest=group(body),seat=group(body);
// NPC lineup fabric colors and motifs wrap around the torso in both poses.
const fabric=new T.MeshStandardMaterial({roughness:1});
const sleeves=new T.MeshStandardMaterial({roughness:1});
const shirts=[
  ['Daisies','#26857d','flowers'],['Sailor stripes','#39478c','bands'],
  ['Sunshine',gold],['Coral stripes','#e54632','bands'],
  ['Berry flowers','#b84166','flowers'],['Sky blue','#419dc6'],
  ['Pine pinstripes','#263e52','fine'],['Tangerine','#f07f50']
];
function wearShirt(index){
  const [,color,pattern]=shirts[index];
  const cloth=document.createElement('canvas');cloth.width=768;cloth.height=384;
  const c=cloth.getContext('2d');c.fillStyle=color;c.fillRect(0,0,768,384);
  c.fillStyle=cream;
  if(pattern==='bands'||pattern==='fine'){
    for(let i=0;i<4;i++)c.fillRect(0,78+i*74,768,pattern==='fine'?11:29);
  }else if(pattern==='flowers'){
    for(let j=0;j<3;j++)for(let k=0;k<8;k++){
      const x=30+96*k+32*(j%2),y=102+94*j;
      for(let n=0;n<5;n++){
        const t=n*2*pi/5+j;
        ellipse(c,x+14*cos(t),y+14*sin(t),13,7.5,cream,t);
      }
      ellipse(c,x,y,8,8,'#ffb324');
    }
  }
  fabric.map?.dispose();
  fabric.map=new T.CanvasTexture(cloth);fabric.map.colorSpace=T.SRGBColorSpace;
  fabric.map.anisotropy=4;fabric.needsUpdate=true;sleeves.color.set(color);
}
const chest=ball(rest,fabric,-.39,.49,0,1.03,.48,.571);
rod(rest,skin,[-1.05,.51,0],[-1.47,.66,0],.235,.207);
chest.geometry=sphere.clone().rotateZ(pi/2);
ball(body,blue,.54,.47,0,.58,.44,.57);
rod(seat,fabric,[.48,.54,0],[.46,1.77,0],.585,.401);
ball(seat,sleeves,.46,1.73,0,.41,.263,.418);
rod(seat,skin,[.46,1.79,0],[.46,2.22,0],.2);
let head=group(body,-1.81,.86,0);head.rotation.z=-.22;
// Project the lineup's painted features onto the front of the head.
function expression(shut,down){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const c=canvas.getContext('2d');
  c.translate(256,256);c.scale(256,-256);c.fillStyle=skin;c.fillRect(-1,-1,2,2);
  function stroke(col,width,x,y,u,v,r,t){
    c.strokeStyle=col;c.lineWidth=width;c.lineCap='round';
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,r,t);c.stroke();
  }
  for(const side of [-1,1]){
    c.save();c.translate(.387*side,-.055);c.scale(side,1);
    ellipse(c,.17,-.212,.165,.081,'#ec545975');
    stroke(ink,.045,-.145,.267,0,.341,.146,.257);
    if(shut)stroke(ink,.051,-.148,.01,0,-.117,.153,.019);
    else{
      c.save();c.scale(.154,.194);
      const outline=new Path2D('M-1 0C-1 1.43 1 1.31 1 .05C1 -1.25 -1 -1.51 -1 0Z');
      c.fillStyle=ink;c.translate(0,.10);c.fill(outline);c.translate(0,-.10);
      c.fillStyle='#fffaf3';c.fill(outline);c.clip(outline);
      const y=down?-.23:-.05;
      ellipse(c,-.14,y,.73,.865,'#291f21');
      ellipse(c,-.14-.235*side,y+.35,.175,.144,'#fffdf5');
      c.restore();
    }
    c.restore();
  }
  stroke('#853934',.049,-.176,-.428,0,-.603,.18,-.425);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
const faces=[expression(false,true),expression(false,false),expression(true,false)];
const faceGeo=new T.SphereGeometry(1,64,48);
const {position:fp,uv:ft}=faceGeo.attributes;
for(let i=0;i<fp.count;i++)ft.setXY(i,fp.getZ(i)>0?.5+.5*fp.getX(i):0,.5+.5*fp.getY(i));
const faceMat=new T.MeshStandardMaterial({map:faces[0],roughness:1});
mesh(head,faceGeo,faceMat,0,0,0,.799,.813,.793);
ball(head,'#ef9868',0,-.189,.766,.068,.052,.057);
for(const side of [-1,1])ball(head,skin,side*.77,-.11,0,.119,.164,.118);
// Fit a single hair cap to the skull, with a sweeping fringe and low neckline.
const cap=new T.SphereGeometry(1,64,24),cp=cap.attributes.position;
for(let i=0;i<cp.count;i++){
  const u=(i%65)/64,v=cap.attributes.uv.getY(i),angle=u*2*pi;
  const front=T.MathUtils.smoothstep(sin(angle),.29,.67);
  const limit=2.37-front*(1.29+.116*sin(angle*4)+.047*sin(angle*9));
  const theta=limit*(1-v);
  cp.setXYZ(i,-cos(angle)*sin(theta),cos(theta),sin(angle)*sin(theta));
}
// The sphere's bottom ring is now an open hairline, so complete its last row.
const triangles=Array.from(cap.index.array);
for(let i=0;i<64;i++){
  const b=23*65+i;
  triangles.push(b,b+65,b+66);
}
cap.setIndex(triangles);
cap.computeVertexNormals();
const styles=[
 ['Twin buns',8,0x4b2b24],['Side sweep',2,0x883c24],['Short bob',3,0x221e25],
 ['Curls',11,0x331b19],['Ponytail',12,0x543032],['Spikes',13,0xd89339],
 ['Pigtails',14,0xa65a30],['Beanie',15,0x251b19],['Sailor cap',9,0x23202c],
 ['Sun hat',10,0x4b2b24],['Topknot',0,0x221e25],['Braids',6,0x63353b],['Crop',4,0x4b2b24],['Fringe',16,0x883c24],
 ['Olive cap',5,0x221e25],['Backwards cap',7,0x331b19],['Original',-1,hair]
];
const locks=mesh(head,cap,new T.MeshStandardMaterial({side:T.DoubleSide}),0,.044,-.036,.858,.887,.876);
// Fit the lineup's hair pieces to the meadow head and keep its painted face.
function haircut(i,hair){
 const p=group(head),w=.61,h=.6,d=.561,adult=false,white=cream,red=0xe54632,v={trim:0x419dc6};
 const oval=(parent,color,x,y,z,rx,ry=rx,rz=rx)=>ball(parent,color,x,y,z,rx,ry,rz);
 if(i===-1){
ball(p,'#139fb9',-.28,.898,-.14,.151,.098,.14);
rod(p,hair,[-.28,.89,-.14],[-.55,1.26,-.37],.112,.158);
ball(p,hair,-.55,1.26,-.37,.16,.16,.16);
rod(p,hair,[-.55,1.26,-.37],[-.88,1.31,-.71],.16,.013);
 return p;
 }
 p.scale.set(1.34,1.37,1.37);
 if(i===0||i===6||i===9){
 for(let k=-2;k<=2;k++)oval(p,hair,k*w*.305,h*(.72-Math.abs(k)*.035),d*(.74-.054*k*k),w*.22,h*(k===0?.42:.344),.138).rotation.z=.17*k+.16;
 if(!i){oval(p,0x1f99ae,0,h*1.15,0,.152,.092,.152);oval(p,hair,.109,h*1.39,0,.286,.139,.149).rotation.z=.47}
 if(i===6)for(let s of [-1,1]){for(let k=0;k<(adult?6:4);k++)oval(p,hair,s*(.49+.04*k),-.35-.146*k,.03+.07*k,.122-.008*k,.12,.112);
 oval(p,red,s*(adult?.711:.635),adult?-1.17:-.877,adult?.445:.326,.1,.052,.073);oval(p,hair,s*(adult?.73:.645),adult?-1.28:-.991,adult?.46:.351,.103,.105,.077)}
 }
 if(i===1||i===8){
 for(let s of [-1,1]){
 oval(p,hair,s*w*.5,h*.68,d*.583,w*.33,h*.65,.153).rotation.z=s*.744;
 if(i===1)for(let k=0;k<5;k++)oval(p,hair,s*(.4+.069*k),.13-(adult?.285:.189)*k,-.254,.243+.032*k,.48,.33);
 else oval(p,hair,s*.476,.512,-.164,.306)
 }
 if(i===1)oval(p,hair,0,adult?-.57:-.391,-.39,.78,adult?1.12:.83,.32)
 }
 if(i===3||i===4){
 if(i===3)for(let k=-4;k<=4;k++)oval(p,hair,k*.125,.421,d*(.699-.022*k*k),.12,.214,.134);
 else oval(p,hair,0,.397,.162,.707,.334,.481).rotation.z=.075;
 for(let s of [-1,1])oval(p,hair,s*w*.917,i===3?.046:.262,-.024,.18,i===3?.482:.293,.38);
 if(i===3)oval(p,hair,0,-.041,-.24,.706,.476,.408)
 }
 if(i===2){for(let k=-1;k<=1;k++)oval(p,hair,.122*k,.59+.08*k,.19,.418,.227,.341).rotation.z=.32}
 if(i===11)for(let k=0;k<14;k++){let a=k*pi/13;oval(p,hair,.63*Math.cos(a),.59*Math.sin(a)+.111,-.047,.252+(k%3)*.032)}
 if(i===12){ // high ponytail
 oval(p,hair,0,.48,-.51,.248,.264,.239);
 oval(p,v.trim,0,.489,-.66,.213,.204,.102);
 oval(p,hair,0,-.02,-.786,.329,.698,.256).rotation.x=.22;
 oval(p,hair,-.183,.39,.419,.42,.142,.15).rotation.z=.394
 }
 if(i===13)for(let k=-3;k<=3;k++)oval(p,hair,k*.143,.53-.022*k*k,.163,.132,.387,.26).rotation.z=-.45-k*.066;
 if(i===14)for(let s of [-1,1]){
 oval(p,hair,s*.537,.126,-.141,.232,.747,.393);
 oval(p,hair,s*.285,.409,.308,.245,.471,.205).rotation.z=s*.864;
 oval(p,v.trim,s*.602,-.525,-.118,.168,.068,.185);
 oval(p,hair,s*.629,-.77,-.138,.191,.236,.216)
 }
 if(i===15){
 oval(p,v.trim,0,.36,0,.739,.44,.687);
 oval(p,v.trim,0,.232,0,.765,.161,.712);
 oval(p,white,0,.837,0,.149)
 }
 if(i===16)for(let k=0;k<9;k++)oval(p,hair,(k-4)*.132,.435-.011*(k-4)**2,.396-.014*(k-4)**2,.166,.174,.163);
 if([5,7,9,10].includes(i)){
 let c=i===7?red:i===5?0x49533e:i===9?white:0xdf9d42;
 const cap=group(p,0,.365,0);cap.rotation.z=i===7?-.11:.043;
 oval(cap,c,0,.152,0,w*1.182,.384,d*1.23);
 oval(cap,c,0,.032,i===7?-.51:i===10?0:.41,i===10?1:w*1.11,.063,i===10?.911:.432);
 if(i===10||i===9)oval(cap,i===10?red:0x294d79,0,.131,0,w*1.2,.065,d*1.24);
 if(i===7)oval(cap,white,0,.204,.769,.069,.076,.024)
 }
 return p;
}
const cuts=styles.map(([,i,color])=>haircut(i,color));
function wearHair(index){
  cuts.forEach((cut,j)=>cut.visible=index===j);
  const [,id,color]=styles[index];
  locks.material.color.set(color);
  phones.scale.x=id===11?1.36:[3,14].includes(id)?1.15:1;
  phones.scale.y=id===11?1.22:1;
  renderer.shadowMap.needsUpdate=true;
}
function choice(id,items,change){
  const el=$(id);
  items.forEach(([name],index)=>el.add(new Option(name,index)));
  el.onchange=()=>change(el.selectedIndex);
  el.selectedIndex=0;change(0);
}

function closet(open){
  $('closet').hidden=!open;
  $('dress').setAttribute('aria-expanded',String(open));
}
$('dress').onclick=()=>closet($('closet').hidden);
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('#closet,#dress'))closet(false);
});
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('closet').hidden){closet(false);$('dress').focus()}
});
function leg(parent,side,k,foot,angle,roll){
  const z=side*.32;
  rod(parent,skin,k,foot,.176,.14);
  ball(parent,skin,...k,.18,.18,.18);
  rod(parent,blue,[.52,.47,z],k,.323,.218);
  const shoe=group(parent,...foot);
  shoe.rotation.set(roll,0,angle);
rod(shoe,cream,[-.35,0,0],[0,0,0],.159);
ball(shoe,red,0,.145,0,.227,.391,.214);
ball(shoe,cream,.151,.147,0,.095,.418,.232);
ball(shoe,cream,0,.427,0,.185,.14,.196);
for(let j=0;j<3;j++)box(shoe,cream,-.18,.095+j*.08,0,.038,.033,.296)}
leg(seat,1,[1.52,1.12,.32],[2.16,.33,.32],-.45,0);
leg(seat,-1,[1.62,.36,-.32],[2.64,.315,-.32],-.05,0);
leg(rest,1,[1.56,.26,.39],[2.62,.213,.46],.08,.62);
leg(rest,-1,[1.43,1.01,-.46],[2.19,.235,-.49],-.52,-.08);
const modes=actions.map(()=>group(body)),book=group(modes[0],1.61,1.43,0);
book.rotation.z=-.33;
for(let side of [-1,1]){
let page=group(book);page.rotation.y=-side*.39;
box(page,'#177475',0,0,side*.347,.075,.91,.699);
box(page,cream,-.068,0,side*.345,.085,.841,.638);
for(let line=0;line<9;line++){
  const length=line===0?.27:line===8?.32:.48;
  box(page,line===0?'#328374':'#928474',-.113,.31-line*.078,side*.342,.005,line===0?.033:.016,length);
}
for(let y of [-.36,.36])box(page,'#ffda76',.042,y,side*.35,.009,.018,.6);
if(side===1){for(let j=0;j<6;j++){let t=j*pi/3;ball(page,cream,.047,.108*cos(t),.35+.108*sin(t),.013,.074,.074)}ball(page,gold,.062,0,.35,.016,.07,.07)}}
box(book,red,-.04,-.503,0,.054,.22,.063);
let pad=group(modes[2],1.53,1.34,0);pad.rotation.z=-1.08;
box(pad,'#ad5834',0,0,0,.085,.98,1.32);box(pad,cream,-.055,0,0,.04,.92,1.26);
for(let i=-5;i<=5;i++)ball(pad,ink,0,.47,i*.106,.066,.056,.03);
for(let j=0;j<8;j++){let t=j*pi/4;ball(pad,'#fe9041',-.081,.19*sin(t),.19*cos(t),.009,.09,.085)}
ball(pad,gold,-.09,0,0,.012,.115,.115);
// Pencil tip and grip move together in the notebook's coordinate system.
const pencil=group(pad,-.095,0,-.21);
rod(pencil,ink,[0,0,0],[-.11,.051,-.065],.008,.045);
rod(pencil,gold,[-.11,.051,-.065],[-.92,.43,-.54],.045);
ball(pencil,red,-.92,.43,-.54,.054,.054,.054);
let writingArm,writingHand;
for(let side of [-1,1]){
let z=side*.59;
for(let [i,m] of modes.entries()){
let elbow=[.82,1.12,z*1.18],hand=[1.46,1.34,z];
if(i===1){
  elbow=side<0?[-1.41,.236,-1.25]:[-.68,.31,.85];
  hand=side<0?[-1.96,.39,-.51]:[-.21,.94,.14];
}
if(i===2){
  elbow=[.81,1.13,z*1.28];
  hand=side<0?[1.26,1.62,-.39]:[1.35,1.26,.59];
}
if(i===3){elbow=[.75,1.07,z*1.1];hand=[1.26,side<0?.65:1.26,z*.74]}
const shoulder=i===1?[-1,.49,z*.63]:[.46,1.72,z*.59];
const cuff=V(...shoulder).lerp(V(...elbow),.58).toArray();
rod(m,sleeves,shoulder,cuff,.245,.2);
ball(m,sleeves,...shoulder,.218,.218,.218);
rod(m,skin,cuff,elbow,.157,.148);
ball(m,skin,...elbow,.152,.152,.152);
if(i===2&&side<0){
  writingArm=rod(m,skin,[0,0,0],[0,1,0],.146,.125);
  writingHand=ball(pencil,skin,-.35,.16,-.205,.17,.171,.162);
}else{
  rod(m,skin,elbow,hand,.146,.125);
  ball(m,skin,...hand,.173,.162,.157);
}
}}
const elbowPoint=V(.81,1.13,-.59*1.28),up=V(0,1,0),grip=V(0,0,0);
function write(t){
  pencil.position.z=-.17+.12*sin(t*3.7);
  pencil.position.y=.095*sin(t*7.4);
  grip.copy(writingHand.position).add(pencil.position).applyQuaternion(pad.quaternion).add(pad.position);
  writingArm.position.copy(elbowPoint).lerp(grip,.5);
  writingArm.scale.y=grip.distanceTo(elbowPoint);
  writingArm.quaternion.setFromUnitVectors(up,grip.sub(elbowPoint).normalize());
}
const phones=group(head);
for(const side of [-1,1]){
  ball(phones,'#23475e',side*.845,-.074,0,.175,.317,.309);
  ball(phones,'#40c9b7',side*.965,-.074,0,.091,.236,.229);
}
arc(phones,'#23475e',[[-.91,-.074,0],[-.74,.64,0],[0,.99,0],[.74,.64,0],[.91,-.074,0]],.077);
// Keep the activity defaults until the user picks a heading.
const seatedAngle=4.02,relaxingAngle=-2.07;
let heading=null,drag=null;
const surface=$('world'),step=pi/12;
function applyAngle(){
  base.rotation.y=heading??(a===1?relaxingAngle:seatedAngle);
  renderer.shadowMap.needsUpdate=true;
}
function turn(angle){
  heading=angle===null?null:angle%(2*pi);
  applyAngle();
}
const bending=new Set(),screenPoint=new T.Vector3();
const pivot=new T.Matrix4(),localRoot=new T.Matrix4(),bent=new T.Matrix4();
const axis=new T.Vector3(),root=new T.Vector3();
let brushTime=0;
function brushFlowers(e){
  const touch=e.pointerType==='touch';
  const radius=touch?54:38;
  let hit=false;
  cam.updateMatrixWorld();
  for(const f of flowers){
    screenPoint.set(f.x,f.y,f.z).project(cam);
    const dx=(1+screenPoint.x)*innerWidth/2-e.clientX;
    const dy=(1-screenPoint.y)*innerHeight/2-e.clientY;
    const distance=Math.hypot(dx,dy);
    if(distance>=radius)continue;
    if(distance<(touch?27:16))hit=true;
    const force=1-T.MathUtils.smoothstep(distance,0,radius);
    const side=Math.abs(dx)<3?(f.x>0?1:-1):Math.sign(dx);
    if(!bending.has(f))f.speed=side*force*5;
    f.target=side*force*.62;
    f.until=performance.now()+155;
    bending.add(f);
  }
  return hit;
}
function swayFlowers(ms){
  const elapsed=Math.min(.075,Math.max(0,(ms-brushTime)/1000));
  brushTime=ms;
  if(!bending.size)return;
  const steps=Math.max(1,Math.ceil(elapsed*120)),dt=elapsed/steps;
  for(const f of bending){
    const target=ms<f.until?f.target:0;
    for(let i=0;i<steps;i++){
      f.speed+=((target-f.angle)*180-9*f.speed)*dt;
      f.angle+=f.speed*dt;
    }
    if(!target&&Math.abs(f.speed)<.025&&Math.abs(f.angle)<.003){
      f.angle=f.speed=0;bending.delete(f);
    }
    axis.set(.23*sin(f.z*4),0,-1).normalize();
    pivot.makeRotationAxis(axis,f.angle).setPosition(root.set(f.x,0,f.z));
    pivot.multiply(localRoot.makeTranslation(-f.x,0,-f.z));
    for(const {instances,index,rest} of f.parts){
      instances.setMatrixAt(index,bent.multiplyMatrices(pivot,rest));
      instances.instanceMatrix.needsUpdate=true;
    }
  }
}

surface.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||drag)return;
  surface.setPointerCapture(e.pointerId);
  if(brushFlowers(e))return;
  drag={id:e.pointerId,x:e.clientX,angle:base.rotation.y};
  surface.classList.add('dragging');
});
surface.addEventListener('pointermove',e=>{
  brushFlowers(e);
  if(drag?.id!==e.pointerId)return;
  const dx=e.clientX-drag.x;
  if(!drag.moved&&Math.abs(dx)<3)return;
  drag.moved=true;
  turn(drag.angle+dx*2*pi/Math.min(innerWidth*.85,610));
});
function release(e){
  if(drag?.id!==e.pointerId)return;
  drag=null;surface.classList.remove('dragging');
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(event,release);
$('turnLeft').onclick=()=>turn(base.rotation.y-step);
$('turnRight').onclick=()=>turn(base.rotation.y+step);
$('resetAngle').onclick=()=>turn(null);
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.target.tagName==='SELECT')return;
  const action={ArrowLeft:'turnLeft',ArrowRight:'turnRight',Home:'resetAngle'}[e.key];
  if(action){e.preventDefault();$(action).click()}
});
const headScreen=new T.Vector3();
choice('hairstyle',styles,wearHair);
choice('shirt',shirts,wearShirt);
function select(i){
  renderer.shadowMap.needsUpdate=true;a=i;
  const sitting=i!==1;
  phones.visible=i===3;seat.visible=sitting;rest.visible=!sitting;
  body.position.x=sitting?-1.12:0;
  applyAngle();
  if(sitting){
    head.position.set(.46,2.6,0);
    head.rotation.set(i===3?-.12:i===2?.47:.33,1.48,0,'YXZ');
  }else{
    head.position.set(-1.98,.87,0);
    head.rotation.set(-.99,.19,1.19,'XZY');
  }
  modes.forEach((m,j)=>{m.visible=j===i;buttons[j].setAttribute('aria-pressed',m.visible)})
}
function update(){
grassU.snow.value=w===SNOW?1:0;
night=d===2;$('weather').innerHTML=icon(w===SNOW?10:night&&!w?1:4+w)+(night&&!w?'Clear':weather[w]);$('time').innerHTML=icon(7)+times[d];
$('weather').title='Change weather';$('time').title='Change time of day';
sun.color.set(['#fff0da','#ffac62','#a4cbff','#ffcfad'][d]);
$('tone').style.background=['transparent','#ffb6a584','#8398cf','#ffc8d363'][d];scenery()}
$('weather').onclick=()=>{w=(w+1)%weather.length;update()};$('time').onclick=()=>{d=(d+1)%4;update()};
function resize(){
let ratio=innerWidth/innerHeight;W=$('sky').width=$('fx').width=Math.round(innerWidth*Math.min(devicePixelRatio,1.6));H=$('sky').height=$('fx').height=Math.round(innerHeight*Math.min(devicePixelRatio,1.6));
renderer.setSize(W,H,false);scale=Math.max(10.6,8.6/ratio);
Object.assign(cam,{left:-scale*ratio/2,right:scale*ratio/2,top:scale*.742,bottom:-scale*.258,near:.1,far:100});
cam.position.set(0,15,26);cam.lookAt(0,0,0);cam.updateProjectionMatrix();update()}
// Background traffic shares the sky camera, behind the grass and character.
const models=sunfieldModels(),traffic=new T.Scene(),rail=models.train();
const fill=new T.HemisphereLight(0xfffaff,0xc9d6ef,1.8),key=new T.DirectionalLight(0xfff7eb,2);
key.position.set(-3,7,5);
traffic.add(fill,key,rail.model);
rail.model.rotation.y=-pi/2;
const yachts=['#e55b37','#256a9c','#e9ad33'].map(color=>{
  const boat=models.makeBoat('sail',color);
  traffic.add(boat);return boat;
});
const glitter=new T.InstancedMesh(cube,new T.MeshBasicMaterial({color:0xfffbe0,transparent:true,opacity:.66}),420);
glitter.frustumCulled=false;traffic.add(glitter);
const ripples=Array.from({length:420},()=>[rand(),rand(),rand()]);
// Shoreline measured in the same 1000-unit view as the lighthouse.
const seaDrop=162,seaLevel=282+seaDrop;
const coast=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
  uniforms:{time:{value:0},widthView:{value:1},light:{value:1},storm:{value:0}},
  vertexShader:`
    varying vec2 vUv;
    void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
    varying vec2 vUv;
    uniform float time,widthView,light,storm;
    float hash(vec2 p){return fract(sin(dot(p,vec2(41.37,73.83)))*4137.21);}
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    void main(){
      float x=vUv.x*widthView,y=(1.-vUv.y)*${1000-seaLevel}.;
      float t=time*(1.+storm*.32);
      float span=widthView*(widthView<734.5?.51:.32);
      float n=noise(vec2(x*.025,y*.26-t*.37));
      float shore=span*(1.25-.86*smoothstep(0.,300.,y));
      float dist=x-shore+5.*sin(y*.042+t*.65)+n*4.;
      float shallows=1.-smoothstep(0.,span*.4,dist);
      vec3 sea=mix(vec3(.015,.57,.85),vec3(.16,.83,.92),shallows);
      sea+=.045*(n-.5)+.1*smoothstep(.86,.99,n);
      float rim=dist-19.-10.*sin(.076*y-t);
      float foam=1.-smoothstep(7.,12.,abs(dist-4.));
      float crest=(1.-smoothstep(0.,4.,abs(rim)))*smoothstep(-.5,.5,sin(.046*y+t));
      vec3 sand=mix(vec3(1.,.83,.57),vec3(1.,.938,.73),smoothstep(0.,span*.76,-dist));
      vec3 color=mix(sea,sand,smoothstep(-15.,12.,-dist));
      color=mix(color,vec3(.87,1.,1.),max(foam,crest));
      color=mix(color,vec3(.51,.6,.66),storm*.37);
      gl_FragColor=vec4(color*light,1.);
    }
  `
}));
cloudScene.add(coast);
// Broad coastal silhouettes share a palette and a few cut stone facets.
function headland(c,L,poly,falls){
  const s=Math.min(1,L/1100),span=L*(L<735?.51:.32);
  const grass=w===SNOW?'#e3eef7':'#94bf55';
  function fade(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
  }
  function rect(x,y,b,h,f){c.fillStyle=f;c.fillRect(x,y,b,h)}
  function palm(x,y,h,tilt){
    c.save();c.translate(x,y);c.scale(h/150,h/150);
    ellipse(c,-35,2,55,6,'#71422e50',-.09);
    poly('#75422d',-8,0,tilt*.36,-91,tilt-4,-150,tilt+5,-150,tilt*.36+10,-92,7,0);
    poly('#ca8753',-5,0,tilt*.36,-91,tilt-3,-148,tilt*.36+5,-91,2,0);
    c.translate(tilt,-150);
    for(const side of [-1,1])for(let j=0;j<4;j++){
      c.save();c.scale(side,1);c.rotate(-.86+j*.56+side*.08);
      poly(['#41833e','#235e37','#307141','#1b5237'][j],0,0,19,-13,49,-8,72,17,48,5,46,-1,41,4,23,1);
      c.restore();
    }
    c.restore();
  }
  function pine(x,y,h){
    c.save();c.translate(x,y);c.scale(h/100,h/100);
    rect(-3,-80,6,82,'#603d33');
    for(let j=0;j<4;j++){
      const b=29-j*5,v=-9-j*19;
      poly('#23543e',-b,v,0,v-37,b,v,3,v-6);
      poly('#548533',-b,v,0,v-37,5,v-14,-7,v-15);
    }
    c.restore();
  }
  function bluff(x,y,b,h,tone,cap=true){
    c.save();c.translate(x,y);c.scale(b/100,h/100);
    poly(fade(0,100,tone,'#926251'),-5,99,0,24,10,4,77,0,94,18,101,72,91,96,54,100);
    poly('#613e414f',54,100,67,51,59,13,77,0,94,18,101,72,91,96);
    poly('#ffe6c530',0,24,10,4,59,13,67,51,38,39,5,60);
    poly('#58313946',-5,99,5,60,38,39,21,64,25,97);
    if(cap){
      poly('#5a413d',0,18,8,4,79,0,94,18,61,14,50,18,19,12);
      poly(grass,-2,15,7,1,71,-3,88,4,96,15,72,9,67,12,51,10,47,14,16,9);
    }
    c.restore();
  }
  c.save();
  const horizonY=falls?282:seaLevel;
  if(!night)rect(0,0,L,horizonY,fade(0,horizonY,'#1bbff500','#8be3ff40','#f4fbffb5'));
  if(!falls){
    c.translate(0,seaDrop);
    const k=span/680;
    c.save();c.scale(k,1);
    bluff(557,213,169,79,'#c3967b');
    bluff(384,158,217,158,'#cf9073');
    bluff(206,131,234,221,'#bb8068');
    bluff(-48,132,330,273,'#d89070');
    bluff(162,252,175,127,'#db9979',false);
    bluff(501,278,97,45,'#a57868',false);
    poly('#594940',580,330,594,308,660,307,679,322,668,330);
    poly('#887467',580,330,594,308,660,307,637,317);
    c.restore();
    pine(span*.92,215,85*s);pine(span*.58,150,54*s);
    palm(span*.81,349,119*s,23);
    palm(span*.56,391,172*s,-19);
    // A short timber landing at the foot of the cliff.
    c.save();c.scale(k,1);
    for(let j=0;j<4;j++){
      const x=7+j*94,y=428-j*25;
      poly('#85533752',x,y,x-80,y+9,x-65,y+12,x+17,y);
      rect(x,y-114,21,114,'#5b392e');rect(x,y-114,7,113,'#9a5d39');
    }
    for(const y of [310,371]){
      poly('#633c2a',-14,y,319,y-51,319,y-25,-14,y+33);
      poly('#bb7650',-14,y,319,y-51,319,y-32,-14,y+25);
    }
    c.restore();
  }else{
    const x=L*(L<740?.28:.245);
    rect(0,282,L,422,fade(282,375,'#409ada','#13b9c4'));
    const rockWidth=Math.max(245,L*.245);
    bluff(x+91*s,165,rockWidth*1.5,331,'#c98e70');
    bluff(x+rockWidth,129,rockWidth*1.36,334,'#d29b7b');
    bluff(x+2*rockWidth,146,L*.68,302,'#a67769');
    bluff(x-116*s,184,258*s,306,'#ba846d');
    bluff(x-374*s,147,306*s,368,'#db9c7b');
    bluff(x+84*s,318,237*s,176,'#d4987b',false);
    pine(x+156*s,181,80*s);pine(x-119*s,166,50*s);
    pine(x+rockWidth*1.53,131,48*s);
    poly('#559049',0,475,x+110*s,464,L,384,L,780,0,780);
    ellipse(c,x,606,439*s,154,'#85d7c1');
    ellipse(c,x,610,429*s,153,fade(460,210,'#128ab3','#18baca','#38cdcf'));
    c.save();c.translate(x,0);c.scale(s,1);
    poly('#534547',-79,232,-68,207,-21,200,52,201,76,226,55,263,-56,268);
    poly(fade(217,272,'#eaffff','#46ccf2','#1fabe1','#a1f1ff'),-72,217,66,217,58,256,54,388,75,479,-77,479,-63,364,-63,257);
    poly('#ebffff',-74,218,-57,218,-63,250,-60,368,-75,477,-86,478,-70,364,-70,239);
    poly('#edffff',50,217,69,217,61,245,59,400,80,476,66,475,52,396,55,243);
    poly('#ffffff82',-34,217,-21,217,-33,361,-38,317);
    poly('#c1f6ff96',29,229,35,452,21,427);
    for(const [a,b,r] of [[-82,477,39],[-36,472,48],[22,477,47],[65,475,38]]){
      ellipse(c,a,b,r,14,'#eaffff');
    }
    ellipse(c,0,488,126,8,'#b1eff2');
    c.restore();
    palm(x+239*s,463,140*s,24);
    palm(x-223*s,472,111*s,-12);
    for(let [dx,y,r] of [[-274,497,39],[-218,502,24],[151,494,33],[205,489,44],[236,497,22]]){
      const a=x+dx*s;r*=Math.sqrt(s);
      poly('#685557',a-r,y,a-r*.55,y-24,a+r*.38,y-30,a+r,y);
      poly('#aa8873',a-r,y,a-r*.55,y-24,a+r*.38,y-30,a,y-11);
    }
    spray.scale.set(336*s,308,1);spray.position.set(x,631,545);
  }
  c.globalCompositeOperation='source-atop';
  if(night||w===2)rect(0,0,L,1000,night?'#0d1f47a3':'#45607a48');
  c.restore();
}
// Only the narrow strip of moving water needs repainting.
const foam=document.createElement('canvas');foam.width=336;foam.height=308;
const sprayMap=new T.CanvasTexture(foam);sprayMap.colorSpace=T.SRGBColorSpace;
sprayMap.generateMipmaps=false;sprayMap.minFilter=T.LinearFilter;
const spray=new T.Sprite(new T.SpriteMaterial({map:sprayMap,depthWrite:false}));
spray.renderOrder=2;cloudScene.add(spray);
function cascade(t){
  const c=foam.getContext('2d');c.clearRect(0,0,336,308);
  c.globalAlpha=night?.25:.72;
  for(let i=0;i<9;i++){
    const f=(i*.618+t*.67)%1,x=168+sin(i*34)*49;
    ellipse(c,x,14+228*f*f,.45+i%3*.35,4+21*f,'#f6ffff93');
  }
  for(let i=0;i<12;i++){
    const f=(i*.382+t*.48)%1;
    ellipse(c,168+sin(i*42)*(51+f*65),254-sin(f*pi)*(13+i%5*9),1.2,1.6,'#f5ffffa3');
  }
  for(let i=0;i<6;i++){
    const f=(i*.339+t*.23)%1;
    ellipse(c,168+sin(i*252)*114,274+29*f,12+11*f,.9,'rgba(218,255,255,'+(1-f)*.72+')');
  }
  sprayMap.needsUpdate=true;
}
function panorama(c,L,poly,gradient){
  const isRail=place===1,seaY=place===3?307:seaLevel;
  const tint=night?'#263d63':w===2?'#577f96':'#4a9eaf';
  rail.model.visible=isRail;glitter.visible=place===3;
  fill.intensity=night?.61:w?1.45:1.88;key.intensity=night?.25:w?.91:2;
  glitter.material.opacity=night?.24:w?.37:.76;
  if(isRail){
    gradient(365,580,tint,night?'#192e49':'#67af79');
    for(let layer=0;layer<3;layer++){
      for(let x=-1;x<L+4;x+=3){
        const y=260+layer*82+52*sin(x*.009+layer)+28*cos(x*.018+layer);
        c.fillStyle=night?['#384774','#294568','#243d51'][layer]:['#81b4d3','#579cae','#448875'][layer];
        c.fillRect(x,y,4,640-y);
        if(layer===2)poly(c.fillStyle,x-8,y+4,x,y-15-rand()*24,x+8,y+4);
      }
    }
    for(let x=-10;x<L+230;x+=190){
      c.fillStyle=night?'#20283e':'#73635d';c.fillRect(x,396,30,380);
      c.strokeStyle=night?'#20283e':'#847570';c.lineWidth=31;c.beginPath();c.arc(x+110,520,95,pi,pi*2);c.stroke();
      c.fillStyle=night?'#343453':'#a99986';c.fillRect(x-4,508,38,14);
    }
    c.fillStyle=night?'#28273b':'#907d6b';c.fillRect(0,396,L,41);
    c.fillStyle='#454852';c.fillRect(0,388,L,10);
    for(let x=0;x<L;x+=21)c.fillRect(x,396,7,10);
    return;
  }
  if(place===3)gradient(seaY,1000-seaY,...(night?['#243e69','#164368','#142e52']:w===2?['#4e809b','#3d8ea3','#337284']:['#2683c0','#28bfd0','#5cdcd1']));
  for(let i=0;i<8;i++){
    let x=rand()*L,r=32+rand()*95;
    poly(tint,x-r,seaY+1,x-r*.48,seaY-r*.23,x-r*.26,seaY-r*.21,x,seaY-r*.44,x+r,seaY+1);
  }

}
const glint=new T.Object3D();
let travel=0,previous=0;
function animateLocation(t){
  const dt=Math.min(.12,t-previous);previous=t;
  if(!place||place===4)return;
  if(place===2)return;
  travel+=dt;
  const L=cloudCam.right;
  if(place===1){
    const size=Math.min(34,L/24);
    const period=L+41*size;
    rail.model.scale.setScalar(size);
    rail.model.position.set(L+5*size-(travel*94+L*.72+5*size)%period,605,0);
    rail.wheels.forEach(wheel=>wheel.rotation.x=travel*94/(size*.42));
    yachts.forEach(g=>g.visible=false);
  }else{
    const sailing=place===3;
    if(!sailing)t=0;
    yachts.forEach((boat,i)=>{
      const size=Math.min(1,L/940)*(sailing?[39,20,13]:[12,8,6])[i];
      boat.visible=sailing?(i===0||L>670):i===0;
      boat.rotation.set(.095,pi*.5+.16*sin(t*.33+i),.042*sin(t*1.4+i));
      boat.scale.setScalar(size);
      boat.position.set((L*(sailing?[.205,.48,.74]:[.35,.62,.92])[i]+160+travel*(i+1)*10)%(L+320)-160,1000-(sailing?307:seaLevel)-(sailing?[157,85,46]:[82,48,35])[i]+3*sin(t*1.7+i),0);
    });
    if(sailing)ripples.forEach(([x,y,s],i)=>{
      glint.position.set(((x+1-(travel*(sailing?.018:.012)*(.43+y))%1)%1)*L,(sailing?690:668)*(1-y),-165);
      glint.scale.set(1+(1+sin(t*2+x*54))*s*21,.7+s*1.8,1);
      glint.updateMatrix();glitter.setMatrixAt(i,glint.matrix);
    });
    glitter.instanceMatrix.needsUpdate=true;
  }
  renderer.render(traffic,cloudCam);renderer.clearDepth();
}

window.onresize=resize;resize();select(0);
let ac,noise,bus;
$('sound').innerHTML=icon(8);
$('sound').onclick=async()=>{
if(!ac){ac=new AudioContext();bus=ac.createGain();bus.gain.value=.14;bus.connect(ac.destination);
let buf=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),out=buf.getChannelData(0);
for(let i=0;i<out.length;i++)out[i]=Math.random()*2-1;
let src=ac.createBufferSource();src.buffer=buf;src.loop=true;noise=ac.createBiquadFilter();src.connect(noise).connect(bus);src.start();
setInterval(()=>{if(ac.state!=='running'||w>=2&&a!==3)return;
let osc=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime,f=a===3?pick([261,329,392,523,659]):night?3200:pick([1450,2100,1800]);osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(f*(a===3?1:1.45),t+.16);
g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a===3?.37:.088,t+.042);g.gain.exponentialRampToValueAtTime(.0001,t+(a===3?1.6:.235));osc.connect(g).connect(bus);osc.start();osc.stop(t+2)},800);await ac.resume()
}else if(ac.state==='running')await ac.suspend();else await ac.resume();
$('sound').setAttribute('aria-pressed',ac.state==='running');$('sound').innerHTML=icon(ac.state==='running'?9:8)};
const motes=Array.from({length:420},()=>[rand(),rand(),rand()]);
// Intermittent sunlight breaks through from the same direction as the key light.
const fadeIn=.84,climbTime=60,fadeOut=1.85;
const fadeStart=fadeIn+climbTime;
const burstLength=fadeStart+fadeOut;
let nextSun=null;
function daylight(t){
  let power=0;
  if(d!==0||w>=2)nextSun=null;
  else{
    if(nextSun===null)nextSun=t+4;
    const elapsed=t-nextSun;
    if(elapsed>=burstLength){
      nextSun=t+12+Math.random()*16;
    }else if(elapsed>0){
      const smooth=T.MathUtils.smoothstep;
      power=smooth(elapsed,0,fadeIn)*(1-smooth(elapsed,fadeStart,burstLength));
    }
  }
  sun.intensity=(w?.57:2.05)*(night?.27:1);
  hemi.intensity=(night?1.15:w?1.58:1.77);
  return power;
}
// A separate transparent paint pass uses the existing scene depth. Sky and UI
// stay clear, and the character's contour follows each new pose and outfit.
const gleam={strength:{value:0},sweep:{value:0},...grassU};
const paintVertex=`
  varying vec3 n;
  varying vec3 point;
  uniform float uTime,wind;
  void main(){
    #ifdef GRASS
      ${bladeMotion}
    #else
      vec3 transformed=position;
    #endif
    n=normalMatrix*normal;
    point=(modelMatrix*vec4(transformed,1.)).xyz;
    #include <project_vertex>
  }
`;
function paintLayer(fragmentShader,defines={}){
  return new T.ShaderMaterial({
    uniforms:gleam,defines,vertexShader:paintVertex,transparent:true,
    depthWrite:false,depthFunc:T.LessEqualDepth,
    fragmentShader:`
      varying vec3 n;
      varying vec3 point;
      uniform float strength,sweep;
      void main(){
        ${fragmentShader}
      }
    `
  });
}
const rimPaint=paintLayer(`
  vec3 N=normalize(n);
  float left=dot(N.xy,vec2(-.78,.625));
  float rim=smoothstep(.62,.73,left-.16*N.z);
  float gold=smoothstep(.28,.48,left);
  float warmth=.105+.18*gold;
  vec3 tint=mix(vec3(1.,.59,.29),vec3(1.,.985,.72),rim);
  // The beam crosses the feet first and reaches the head last.
  float offset=point.z-1.733*point.y-sweep;
  float lit=1.-smoothstep(1.8,3.1,abs(offset));
  gl_FragColor=vec4(tint,strength*lit*mix(warmth,.94,rim));
`);
const fieldFragment=`
  vec2 p=point.xz;
  float line=p.y+.29*sin(p.x*1.45)+.13*sin(p.x*3.+p.y*1.5)-sweep;
  float sunPatch=1.-smoothstep(1.9,2.64,abs(line));
  float fleck=1.-smoothstep(.25,.51,abs(line-3.22));
  float shine=max(sunPatch,fleck*.76);
  vec3 color=mix(vec3(.16,.23,.34),vec3(1.,.944,.44),shine);
  gl_FragColor=vec4(color,strength*mix(.21,.39,shine));
`;
const groundPaint=paintLayer(fieldFragment),bladePaint=paintLayer(fieldFragment,{GRASS:1});
function drawSunOverlay(t,power){
  if(power<=0)return;
  gleam.strength.value=power;
  // Move at a steady speed from the lower screen edge to the crest.
  const climb=T.MathUtils.clamp((t-nextSun-fadeIn)/climbTime,0,1);
  const front=-cam.bottom/Math.sin(-cam.rotation.x);
  const crest=edge(cam.right*.78);
  gleam.sweep.value=T.MathUtils.lerp(front,crest,climb);
  const original=cam.layers.mask;
  for(const [layer,material] of [[1,groundPaint],[2,bladePaint],[3,rimPaint]]){
    cam.layers.set(layer);
    scene.overrideMaterial=material;
    renderer.render(scene,cam);
  }
  scene.overrideMaterial=null;
  cam.layers.mask=original;
}
base.traverse(o=>{if(o.isMesh)o.layers.enable(3)});
// Soft, depth-tested mist leaves the painted mouth along the face's forward axis.
const exhale=group(head,0,-.414,.692);
const vaporMap=(()=>{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
  const c=canvas.getContext('2d');
  // Feather each round lobe into a single billowing silhouette.
  for(const [x,y,r] of [[96,98,81],[49,100,44],[80,73,55],[120,79,48],[144,106,44],[108,119,48],[66,119,36]]){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#ffffffdd');g.addColorStop(.48,'#f9fdffaf');
    g.addColorStop(.76,'#effaff60');g.addColorStop(1,'#eaf6ff00');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex;
})();
const mist=Array.from({length:2},(_,i)=>{
  const o=new T.Sprite(new T.SpriteMaterial({map:vaporMap,transparent:true,depthWrite:false}));
  o.renderOrder=2+i;exhale.add(o);return o;
});
const rise=new T.Vector3(),inverseHead=new T.Quaternion();
function visibleBreath(t){
  exhale.visible=w===2||w===SNOW;
  if(!exhale.visible)return;
  // Lift in world space even when the head tilts back to rest.
  head.getWorldQuaternion(inverseHead).invert();
  rise.set(0,1,0).applyQuaternion(inverseHead);
  // Show vapor on every other breath and slow the entire cloud animation.
  const phase=((t+.08)%(4*pi/1.85))*.60,cold=w===SNOW;
  for(let i=0;i<mist.length;i++){
    const puff=mist[i],age=(phase-i*.32)/2.18;
    puff.visible=age>0&&age<1;
    if(!puff.visible)continue;
    const expansion=1-Math.pow(1-age,3);
    puff.position.set(.06*sin(age*5+i),0,.09+1.76*(1-(1-age)**2));
    puff.position.addScaledVector(rise,1.03*age*age+((a===0||a===2)?.99*age:.19*age));
    const diameter=(.27+1.24*expansion)*(i?.77:1);
    puff.scale.set(diameter,diameter,1);
    puff.material.rotation=.18*sin(age*4+i*3);
    puff.material.opacity=(cold?.85:.72)*T.MathUtils.smoothstep(age,0,.12)*(1-T.MathUtils.smoothstep(age,.38,1));
  }
}
function frame(ms){
swayFlowers(ms);
let t=ms*.001,c=fx,L=W/H*1000;
if(noise)noise.frequency.value=(w===2?3100:470)+100*sin(t);
body.position.y=.015;chest.scale.y=.48+.016*sin(t*1.85);book.rotation.z=-.33+.025*sin(t*1.8);if(a===2)write(t);
let shut=a===1||a===3||t%4.3<.135;faceMat.map=faces[shut?2:a===0?0:1];
grassU.uTime.value=t;grassU.wind.value=w===SNOW?.17:.28+w*.1;
if(place===2)coast.material.uniforms.time.value=t*.25;
if(place===4)cascade(t);
visibleBreath(t);
const power=daylight(t);
drawSky(t);animateLocation(t);renderer.render(scene,cam);c.setTransform(H/1000,0,0,H/1000,0,0);c.clearRect(0,0,L,1000);
drawSunOverlay(t,power);
motes.forEach(([x,y,s],i)=>{
if(w===SNOW){
  if(i>Math.min(420,L*.235))return;
  const speed=32+89*s*s,phase=x*53+y*29;
  const v=(y*1040+t*speed)%1040-20;
  const u=((x*L+t*(7+16*s)+21*sin(.66*t+phase)+7*sin(1.14*t+phase*2))%L+L)%L;
  const radius=.96+3.2*s*s;
  c.globalAlpha=.45+.49*s;
  if(s>.83)ellipse(c,u,v,radius*1.8,radius*1.8,'#ffffff37');
  ellipse(c,u,v,radius,radius,'#faffff');
  c.globalAlpha=1;
}else if(w===2){let v=(y*1100+t*(640+s*530))%1100-40,u=(x*L+L-v*.19)%L;c.strokeStyle='#e5f8ff88';c.lineWidth=.6+s;c.beginPath();c.moveTo(u,v);c.lineTo(u-4,v+20);c.stroke()}
else if(night&&i<7){let u=x*L,v=400+y*600+3*sin(t*.4+x*22);ellipse(c,u,v,1+s*2,1+s*2,night?'#fff967':'#fffbcdac');if(night)ellipse(c,u,v,7,7,'#ffea3333')}});
if(a===1||a===3){
head.getWorldPosition(headScreen).project(cam);
const labelX=(headScreen.x+1)*L/2, labelY=(1-headScreen.y)*500-1020/scale;
c.fillStyle='#fffdf2';for(let i=0;i<3;i++){let r=(t*.32+i/3)%1;c.globalAlpha=sin(pi*r);c.font='bold '+(19+r*19)+'px Georgia';c.fillText(a===1?'z':'♫',labelX+15*sin(6*r),labelY-r*110)}c.globalAlpha=1}
requestAnimationFrame(frame)}
requestAnimationFrame(frame);
