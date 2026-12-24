let life=null
// How far each side wall moves in. Narrow rooms such as the bathroom set it on load.
let inset=0
const T=THREE, scene=new T.Scene(), camera=new T.PerspectiveCamera(25,1,.1,80)
const renderer=new T.WebGLRenderer({alpha:true,canvas:document.querySelector('body > canvas')})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.BasicShadowMap
const sun=new T.DirectionalLight(0xffffff,1)
sun.position.set(5,12,7)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.1,far:32})
sun.shadow.mapSize.set(2048,2048)
sun.shadow.bias=-.00015
sun.shadow.normalBias=.012
scene.add(sun)
// Palette shading keeps the faces graphic even on curved surfaces.
const lightUniforms={
 deskPresent:{value:1},deskCenter:{value:new T.Vector3()},deskFocus:{value:0},tvCenter:{value:new T.Vector3()},tvForward:{value:new T.Vector3()},tvLight:{value:0},
 lampCenter:{value:new T.Vector3()},lampTint:{value:new T.Color()},
 roomTint:{value:new T.Color(0xffffff)},strength:{value:0}
}
const paints=new Map()
function paint(color){
 if(!paints.has(color)){
  const m=new T.MeshLambertMaterial({color,side:T.DoubleSide,flatShading:true})
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,lightUniforms)
   s.fragmentShader='uniform float deskPresent; uniform vec3 deskCenter; uniform float deskFocus; uniform vec3 lampCenter, lampTint, roomTint, tvCenter, tvForward; uniform float strength, tvLight;\n'+s.fragmentShader.replace('#include <shadowmap_pars_fragment>',
   '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
   .replace('#include <opaque_fragment>',`
    vec3 n=inverseTransformDirection(normal,viewMatrix);
    float tone=clamp(.81+.19*n.y-.17*n.x+.035*n.z,.54,1.);
    vec3 base=diffuseColor.rgb;
    vec3 lit=base*tone+vec3(.022,.009,.035)*(1.-tone);
    outgoingLight=mix(vec3(.044,.017,.096)+base*vec3(.047,.028,.065),lit,getShadowMask());
    vec3 delta=(viewMatrix*vec4(lampCenter,1.)).xyz+vViewPosition;
    float dist2=dot(delta,delta);
    float facing=max(0.,dot(normal,delta*inversesqrt(max(.0001,dist2))));
    float falloff=1./(1.+dist2*.46);
    outgoingLight*=roomTint;
    outgoingLight+=strength*lampTint*falloff*((base+.085)*(.29+.75*facing)
                   +1.35*(1.-smoothstep(.035,.13,dist2)));
    if(tvLight>0.){
     vec3 toTV=(viewMatrix*vec4(tvCenter,1.)).xyz+vViewPosition;
     float d2=max(dot(toTV,toTV),.001);
     vec3 dir=toTV*inversesqrt(d2);
     float beam=smoothstep(-.18,.84,dot(-dir,mat3(viewMatrix)*tvForward));
     float scatter=.10+.90*beam;
     float light=tvLight*scatter*(.36+.64*max(0.,dot(normal,dir)))/(1.+.29*d2);
     outgoingLight+=vec3(.22,.61,1.)*(base+.105)*light;
    }
    vec3 localPos=(transpose(mat3(viewMatrix))*(-vViewPosition))+cameraPosition-deskCenter;
    float key=length((localPos-vec3(-.43,3.47,-.82))*vec3(.62,1.,1.));
    float strip=length((localPos-vec3(.1,1.65,-.32))*vec3(.41,1.,1.));
    float edge=length(localPos-vec3(1.86,1.64,.61));
    outgoingLight*=mix(1.,.14,deskFocus);
    float wash=length((localPos-vec3(-.5,3.37,-1.05))*vec3(.57,1.33,1.));
    outgoingLight+=deskFocus*(vec3(.9,.46,.29)*(base+.075)*1.16/(1.+wash*wash*4.)
      +vec3(.56,.64,.81)*(base+.032)*.24/(1.+strip*strip)
      +vec3(.85,.32,.09)*(base+.14)*.91/(1.+edge*edge*5.));
    outgoingLight+=deskPresent*vec3(1.,.455,.19)*(base+.038)*(.91/(1.+key*key*1.7)+.92/(1.+strip*strip*3.)+.48/(1.+edge*edge*6.));
    #include <opaque_fragment>`)
  }
  paints.set(color,m)
 }
 return paints.get(color)
}
function mesh(g,c,x,y,z,cast=true,receive=true){
 const o=new T.Mesh(g,paint(c))
 o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=receive
 o.userData.item=current;o.userData.base=c;scene.add(o);return o
}
const cube=new T.BoxGeometry()
// The pixel look can be switched off in the pause menu. Storage can be blocked, for example in an embedded page.
let pixelated=true
try{pixelated=localStorage.getItem('neko-pixels')!=='0'}catch{}
// Round pieces come in pairs: a blocky one for the pixel look and a smooth one without it.
const twins=new Map()
function pair(blocky,round){
 round.userData.round=true
 twins.set(blocky,round);twins.set(round,blocky)
 return blocky
}
const shaped=geo=>twins.has(geo)&&!!geo.userData.round===pixelated?twins.get(geo):geo
// Blocky stand-in for round shapes: a cube with its edges cut away, like the family's heads.
const pebble=new T.BoxGeometry(2,2,2,3,3,3)
{
 const p=pebble.attributes.position
 for(let i=0;i<p.count;i++){
  const v=[p.getX(i),p.getY(i),p.getZ(i)],r=v.reduce((s,n)=>s+n**4,0)**.25
  p.setXYZ(i,v[0]/r,v[1]/r,v[2]/r)
 }
 pebble.computeVertexNormals()
 pair(pebble,new T.SphereGeometry(1,22,15))
}
function box(x,y,z,w,h,d,c,...flags){
 const o=mesh(cube,c,x,y,z,...flags);o.scale.set(w,h,d);return o
}
function ball(x,y,z,w,h,d,c,segments=10,...flags){
 // The cat keeps its soft shape.
 const o=mesh(current==='Cat'?new T.SphereGeometry(1,segments,7):shaped(pebble),c,x,y,z,...flags)
 o.scale.set(w,h,d);return o
}
function cone(x,y,z,a,b,h,c,n=10,...flags){
 // The rug stays round so its folds line up.
 const tube=sides=>new T.CylinderGeometry(a,b,h,sides)
 return mesh(current==='Cat'||current==='Rug'?tube(n):shaped(pair(tube(Math.min(n,8)),tube(24))),c,x,y,z,...flags)
}
function rod(start,end,r,c,cast=true){
 const a=new T.Vector3(...start),b=new T.Vector3(...end)
 const o=cone(...a.clone().lerp(b,.5).toArray(),r,r,a.distanceTo(b),c,7,cast)
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());return o
}
const cream=0xfff9e9, plum=0x763d37,wood=0xd69872,honey=0xffc583,white=0xfffff4
let current
const items={}
function part(name,x=0,y=0,z=0,kind='floor',parent=null){
 current=name
 items[name]={name,home:new T.Vector3(x,y,z),kind,parent,group:new T.Group(),pieces:[],color:0,style:0}
}
// Room shell and tiled floor
furnish()
part('Floor',0,0,0,'fixed')
box(0,-.075,0,11.2,.15,8.6,0xa698ac,false)
for(let i=-8;i<=8;i++){
 box(i,.002,0,.022,.003,8.6,0xc1b3c2,false)
 if(Math.abs(i)<=4)box(0,.002,i,11.2,.003,.022,0xc1b3c2,false)
}
part('Walls',0,0,0,'fixed')
box(0,2.35,-4.18,11.2,4.7,.24,0xffe6bd,false)
box(0,.6,-4.02,11.2,1.2,.08,0x61948b,false)
box(-5.48,2.35,.12,.24,4.7,8.36,0xffeccb,false)
box(-5.32,.6,.12,.08,1.2,8.36,0x61948b,false)
box(0,-.29,0,11.23,.31,8.63,0x754447,false)
for(const y of [.1,1.21,4.72]){
 box(0,y,-4.14,11.28,.12,.38,0xa45f48,false)
 box(-5.43,y,.14,.38,.12,8.44,0xa45f48,false)
}
for(const x of [-5.45,5.49])box(x,2.34,-4.1,.26,4.78,.33,0x915348,false)
box(-5.44,2.34,4.23,.34,4.78,.2,0x915348,false)
part('Rug',0,0,0)
for(const [i,r] of [2.06,1.96,1.86,1.74,1.66,.93,.81].entries())
 cone(0,.024+i*.006,0,r,r,.023,[0xb35336,cream,0xe47848,cream,0xe67949,cream,0xc85736][i],48,false)
for(let i=0;i<18;i++){
 const a=i*Math.PI/9
 ball(1.28*Math.cos(a),.059,1.28*Math.sin(a),.26,.015,.075,0xffcc7b,8,false).rotation.y=-a
}
// A pair of slippers moves as one item, with a slight splay at the toes.
part('Slippers')
const slipperRed=0xef2229
for(const side of [-1,1]){
 const first=scene.children.length
 const sole=cone(0,.044,0,.26,.255,.084,0x292733,22)
 sole.scale.z=2.04
 ball(0,.115,-.024,.245,.109,.478,slipperRed,16)
 ball(0,.151,.153,.259,.197,.369,slipperRed,18)
 ball(0,.206,-.244,.23,.156,.246,slipperRed,16)
 const collar=mesh(shaped(pair(new T.TorusGeometry(.189,.076,4,8),new T.TorusGeometry(.189,.076,10,24))),0xfff9ef,0,.339,-.245)
 collar.rotation.x=Math.PI/2
 ball(0,.324,-.244,.149,.022,.149,0x726368,16,false)
 const strap=mesh(new T.CylinderGeometry(.267,.267,.176,20,1,true,-Math.PI/2,Math.PI),0xfff9f4,0,.133,.043)
 strap.rotation.x=-Math.PI/2
 strap.scale.z=.96
 for(const h of [-.065,.065])box(.271*side,.21+h,.045,.044,.038,.256,0xffca21,false)
 for(const d of [-.11,.11])box(.271*side,.21,.045+d,.044,.148,.039,0xffca21,false)
 box(.254*side,.21,.045,.029,.095,.182,white,false)
 for(const piece of scene.children.slice(first)){
  piece.position.applyAxisAngle(new T.Vector3(0,1,0),side*.085)
  piece.position.x+=side*.321
  piece.position.z+=side*.053
  piece.rotateOnWorldAxis(new T.Vector3(0,1,0),side*.085)
 }
}
part('Window',.54,2.93,-3.92,'wall')
// Night window
box(.54,2.93,-3.92,2.48,2.12,.15,0xbb9f94)
box(.54,2.95,-3.83,2.2,1.86,.05,0x72b6cf,false,false)
box(.54,2.95,-3.77,.13,1.9,.1,0x967b89)
box(.54,1.88,-3.63,2.65,.12,.66,0xd5bca5)
for(const [x,y] of [[.86,3.16],[1.22,2.56],[.08,2.84],[-.14,3.4]])
 box(x,y,-3.79,.038,.043,.01,cream,false,false)
part('Curtains',.54,3.89,-3.59,'attached','Window')
for(const side of [-1,1]){
 for(let i=0;i<6;i++){
  const h=2.25+.1*Math.sin(i*3.7+side)
  const o=cone(.54+side*(.74+i*.136),3.88-h/2,-3.56+i%2*.065,.113,.146,h,i%2?0xe5dbd5:0xfff9f0,6,false,false)
  o.rotation.z=side*.058
 }
}
box(.54,3.89,-3.59,3.2,.12,.19,plum,false)
part('Door',4.55,0,-3.91,'door')
// Door
box(4.55,1.91,-3.91,2.12,3.82,.18,0x854e40)
box(4.55,1.78,-3.79,1.85,3.56,.09,0x397c72)
box(3.96,1.49,-3.71,.3,.6,.08,0xd49296)
box(3.96,1.49,-3.63,.11,.35,.11,plum)
part('Shelf',-2.98,2.19,-3.68,'wall')
// Shelf, books and plant
box(-2.98,2.19,-3.68,3.58,.14,.65,0x713e29)
for(const x of [-4,-1.96]) box(x,2,-3.83,.1,.34,.27,0xb99381)
box(-2.98,2.093,-3.467,2.92,.064,.112,0xffdb8f,false).userData.lit=true
part('Books',-3.78,2.28,-3.64,'prop','Shelf')
for(let i=0;i<3;i++){
 const start=scene.children.length,w=.62-i*.05,y=2.33+i*.104
 const cover=[0xb48798,0xffb557,0x739799][i]
 box(-3.78,y,-3.64,w-.02,.067,.345,cream)
 for(const side of [-1,1])box(-3.78,y+side*.041,-3.64,w,.018,.36,cover)
 box(-3.78-w/2+.014,y,-3.64,.028,.098,.36,cover)
 for(const piece of scene.children.slice(start)){
  piece.position.sub(new T.Vector3(-3.78,y,-3.64)).applyAxisAngle(new T.Vector3(0,1,0),i*.12).add(new T.Vector3(-3.78,y,-3.64))
  piece.rotation.y=i*.12
  piece.userData.book=i
 }
}
// Glazed stoneware with a hollow neck and two cream bands.
part('Vase',-1.67,2.27,-3.63,'prop','Shelf')
const vaseProfile=[[0,0],[.138,0],[.156,.032],[.211,.124],[.22,.231],[.194,.31],[.099,.41],[.09,.51],[.115,.54],[.117,.58],[.086,.58],[.066,.51],[.061,.425],[0,.384]]
mesh(shaped(pair(...[8,24].map(n=>new T.LatheGeometry(vaseProfile.map(([r,y])=>new T.Vector2(r,y)),n)))),0x469f9e,-1.67,2.27,-3.63)
for(const [h,r] of [[.145,.215],[.204,.22],[.56,.118]]){
 const ring=mesh(shaped(pair(new T.TorusGeometry(r,.012,4,8),new T.TorusGeometry(r,.012,6,24))),0xffe8b1,-1.67,2.27+h,-3.63)
 ring.rotation.x=Math.PI/2
}
part('Plant',-2.55,2.28,-3.66,'prop','Shelf')
cone(-2.55,2.48,-3.66,.19,.135,.42,0xe89491)
cone(-2.55,2.67,-3.66,.217,.217,.1,0xf9b09d)
for(let i=0;i<9;i++){
 const a=i*2.4, len=.33+(i%3)*.19
 const p=[-2.55+Math.cos(a)*len,2.72+(i%4)*.17,-3.66+Math.sin(a)*len*.55]
 rod([-2.55,2.66,-3.66],p,.019,0x849250,false)
 const leaf=ball(...p,.094,.265,.068,[0x9aa559,0xb8c56b,0x778c55][i%3],7,false,false)
 leaf.rotation.z=-Math.cos(a)*1.22
}
// Walnut workstation. Positions are relative to the desk until room assembly.
const charcoal=0x24222a,aluminium=0xb6b5b9,deskY=1.35
const deskScale=.77,deskHalf=2.86*deskScale
part('Desk')
for(const x of [-deskHalf+.23,deskHalf-.23]){
 for(const z of [-.94,.94])box(x,.61,z,.115,1.22,.115,charcoal)
 box(x,.065,0,.115,.13,2,charcoal)
}
box(0,1.26,0,deskHalf*2,.18,2.44,0xb3683d)
for(let i=0;i<30;i++){
 const x=Math.sin(37*i)*1.36
 box(x,1.351,-1.19+i*.081,.65+.9*Math.abs(Math.sin(i)),.002,.007,i%2?0xa65931:0xc77641,false)
}
box(-.04,1.366,.536,3.21,.026,1.19,0x36313a,false)
part('Monitor',.08,deskY,-.51,'prop','Desk')
box(.08,1.37,-.54,2.77,.04,.69,charcoal)
for(const x of [-1.19,1.35])box(x,1.483,-.54,.053,.24,.65,charcoal)
box(.08,1.622,-.54,2.81,.084,.71,0x5f392d)
box(.06,1.57,-.172,2.64,.022,.03,0xffb558,false).userData.lit=true
// The two displays share a procedurally drawn dusk landscape.
const wallpaper=document.createElement('canvas')
wallpaper.width=1024;wallpaper.height=576
const art=wallpaper.getContext('2d')
const skyGradient=art.createLinearGradient(0,0,0,576)
skyGradient.addColorStop(0,'#668391');skyGradient.addColorStop(1,'#c4bfab')
art.fillStyle=skyGradient;art.fillRect(0,0,1024,576)
art.fillStyle='#f9dfae';art.beginPath();art.arc(733,164,55,0,Math.PI*2);art.fill()
for(const [i,c] of ['#4e7177','#33545f','#233951','#171e36'].entries()){
 art.beginPath();art.moveTo(0,576)
 for(let x=0;x<=1024;x+=2)art.lineTo(x,232+i*85+73*Math.cos(x*.006+i*1.43)+22*Math.sin(x*.014+i*.8)+8*Math.cos(x*.022+i*3))
 art.lineTo(1024,576);art.fillStyle=c;art.fill()
}
const desktopMap=new T.CanvasTexture(wallpaper)
desktopMap.colorSpace=T.SRGBColorSpace
desktopMap.anisotropy=8
const keyInk=new T.MeshBasicMaterial({color:0xb8ada3})
const warmLED=new T.MeshBasicMaterial({color:0xffdfa3})
const desktopMaterial=new T.MeshBasicMaterial({map:desktopMap})
function screen(x,y,z,w,h){
 const pane=mesh(new T.PlaneGeometry(w,h),white,x,y,z,false,false)
 pane.userData.screen=true
 return pane
}
box(.08,1.686,-.56,.78,.044,.47,0x47454a)
box(.08,1.94,-.65,.15,.53,.12,charcoal)
box(.08,2.41,-.51,2.51,1.337,.106,0x171820)
screen(.08,2.427,-.454,2.435,1.233)
box(1.223,1.779,-.452,.024,.012,.006,0xb4ffdd,false).userData.lit=true
function keys(x,y,z,w,d,rows,cols,color){
 const dx=w/cols,dz=d/rows
 for(let r=0;r<rows;r++)for(let j=0;j<cols;j++){
  const space=r===rows-1&&j===4
  if(r===rows-1&&j>4&&j<10)continue
  const unit=space?6:1
  const key=box(x-w/2+dx*(j+unit/2),y,z-d/2+dz*(r+.5),dx*(unit-.16),dx*.31,dz*.81,j===cols-1&&r===2?0xd89156:color,false)
  key.userData.detail=true
  if(unit===1){
   const legend=box(key.position.x,y+.16*dx,key.position.z,dx*.26,.002,dz*.127,0xc4b6a6,false,false)
   legend.userData.legend=true
  }
 }
}
part('MacBook',-1.94,deskY,.18,'prop','Desk')
box(-1.94,1.412,.18,1.22,.056,.86,aluminium)
box(-1.94,1.444,.411,.455,.006,.242,0x949398,false)
keys(-1.94,1.451,.018,1.13,.422,5,14,0x39373f)
const lidStart=scene.children.length
box(-1.94,1.848,-.224,1.22,.796,.042,0x17171f)
box(-1.94,1.848,-.25,1.22,.796,.016,aluminium)
screen(-1.94,1.86,-.2,1.151,.706)
box(-1.94,2.209,-.191,.149,.026,.006,0x101015,false)
for(const o of scene.children.slice(lidStart)){
 const hinge=new T.Vector3(-1.94,1.45,-.224)
 o.position.sub(hinge).applyAxisAngle(new T.Vector3(1,0,0),-.205).add(hinge)
 o.rotation.x=-.205
}
part('Keyboard',.035,deskY,.51,'prop','Desk')
box(.035,1.412,.51,1.595,.059,.568,aluminium)
keys(.035,1.455,.51,1.554,.528,5,16,0x504e55)
part('Mouse',1.31,deskY,.61,'prop','Desk')
ball(1.31,1.434,.61,.14,.088,.212,0x29282c,14)
box(1.31,1.518,.557,.026,.024,.071,0x99999b)
part('Notebook',.06,deskY,-.52,'prop','Desk')
box(.06,1.423,-.52,1.15,.065,.545,0x9a5740)
box(.06,1.47,-.52,1.132,.055,.534,cream)
part('Glass',2.42,deskY,.61,'prop','Desk')
cone(2.42,1.393,.61,.147,.147,.082,0x28242a)
cone(2.42,1.573,.61,.121,.146,.31,0xefa458,12,false)
cone(2.42,1.733,.61,.122,.122,.016,cream,12,false).userData.lit=true
part('Desk plant',2.29,deskY,-.64,'prop','Desk')
cone(2.29,1.566,-.64,.298,.24,.43,0x4c3834)
cone(2.29,1.782,-.64,.285,.28,.018,0x20191b)
for(let i=0;i<12;i++){
 const a=i*2.4,end=[2.29+.36*Math.cos(a),1.87+i%5*.155,-.64+.36*Math.sin(a)]
 rod([2.29,1.72,-.64],end,.018,0x565832,false)
 const leaf=ball(...end,.123,.254,.067,[0x596e41,0x789753,0x304d38][i%3],8,false)
 leaf.rotation.order='YXZ';leaf.rotation.y=-a;leaf.rotation.z=-1.05
}
// The cable ends stay attached as the computer or screen moves.
const linkCable=new T.Mesh(new T.BufferGeometry(),paint(0x1a181b))
items.Desk.group.add(linkCable)
let previousLink=''
function connectDisplays(){
 const desk=items.Desk.group
 const a=desk.worldToLocal(items.MacBook.group.localToWorld(new T.Vector3(.61,.07,.26)))
 const b=desk.worldToLocal(items.Monitor.group.localToWorld(new T.Vector3(-.72,.61,-.065)))
 const id=[...a.toArray(),...b.toArray()].map(x=>x.toFixed(3)).join()
 if(previousLink===id)return
 previousLink=id
 const wire=new T.CatmullRomCurve3([a,a.clone().add(new T.Vector3(.18,.006,.18)),new T.Vector3(-.68,1.44,.16),new T.Vector3(-.55,1.59,.023),new T.Vector3(-.55,1.5,-.55),b])
 linkCable.geometry.dispose()
 linkCable.geometry=new T.TubeGeometry(wire,32,.024,6,false)
}
part('Stool',-3.25,0,-1.49)
for(const x of [-3.62,-2.89]) for(const z of [-1.83,-1.16]) box(x,.32,z,.095,.64,.095,wood)
box(-3.25,.66,-1.49,1,.15,.9,0xfab386)
part('Cabinet',2.66,0,-3.07)
// Bedside cabinet
for(const x of [2.25,3.07]) box(x,.24,-3.07,.16,.48,1,honey)
box(2.66,.91,-3.07,1.06,1.28,1.2,honey)
for(const y of [.62,1.18]){
 box(2.66,y,-2.46,.77,.34,.04,0xc5807d)
 box(2.66,y,-2.39,.16,.095,.12,0xffda97)
}
part('Lamp',2.56,1.55,-3,'prop','Cabinet')
cone(2.56,1.59,-3,.18,.2,.08,0x988296)
cone(2.56,1.77,-3,.045,.045,.39,plum)
cone(2.56,2.05,-3,.118,.223,.37,0xdfc4b0,8)
part('Bed',0,0,.04)
// Timber frame and bedding
for(const x of [-1.29,1.29]) for(const z of [-2.71,2.84]) box(x,.33,z,.135,.66,.17,0x956579)
box(0,.55,.04,2.99,.23,5.93,0xab7281)
box(0,1.07,-2.98,3.06,1.4,.16,0xfff7df)
box(0,.82,.04,3.1,.37,6.06,white)
// Pinch the edges of two fabric panels together at a soft edge.
function pillowPoint(u,v,side){
 const loft=Math.pow(Math.max(0,(1-u**4)*(1-v**4)),.48)
 const crease=.026*Math.cos(13*u+v)*v**6+.014*Math.cos(15*v)*u**6
 return new T.Vector3(.677*u*(1-.07*v**8),-.12*v+side*(.274+crease)*loft,.542*v*(1-.08*u**8))
}
const panels=new T.BufferGeometry(),points=[],indicesP=[]
const steps=32
for(const side of [1,-1]){
 const start=points.length/3
 for(let j=0;j<=steps;j++)for(let i=0;i<=steps;i++){
  points.push(...pillowPoint(2*i/steps-1,2*j/steps-1,side).toArray())
  const k=start+j*(steps+1)+i
  if(i*j){
   const a=k-steps-2,b=k-steps-1
   if(side>0)indicesP.push(a,k-1,k,a,k,b)
   else indicesP.push(a,k,k-1,a,b,k)
  }
 }
}
panels.setAttribute('position',new T.Float32BufferAttribute(points,3))
panels.setIndex(indicesP);panels.computeVertexNormals()
for(const x of [-.71,.71]){
 const y=1.282,z=-2.225
 part(x<0?'Left pillow':'Right pillow',x,y,z,'pillow','Bed')
 mesh(panels,0xfff6e4,x,y,z)
}
part('Quilt',0,1,0,'attached','Bed')
// Folded quilt, with the last strip hanging over the right edge
function fabric(x,z){
 return 1.059+.026*Math.sin(z*3+x*2)+.019*Math.cos(x*4-z)-Math.max(0,x-1.41)*.54-Math.max(0,x-1.56)*3.9
}
const verts=[],indices=[],quiltUV=[]
for(let j=0;j<=18;j++) for(let i=0;i<=24;i++){
 const x=-1.546+i*.135,z=-1.32+j*.215+.04*Math.sin(x*3)
 verts.push(x,fabric(x,z),z)
 quiltUV.push(j/18,i/24)
 const k=j*25+i
 if(i*j) indices.push(k-26,k-1,k,k-26,k,k-25)
}
const cloth=new T.BufferGeometry()
cloth.setAttribute('uv',new T.Float32BufferAttribute(quiltUV,2))
cloth.setAttribute('position',new T.Float32BufferAttribute(verts,3))
cloth.setIndex(indices);cloth.computeVertexNormals()
mesh(cloth,0x377e82,0,0,0)
box(0,1.149,-1.39,3.12,.16,.43,0xffd388)
part('TV stand')
box(0,.41,0,2.86,.78,2.05,wood)
box(0,.85,0,2.96,.1,2.16,honey)
for(const side of [-1,1]){
 box(side*.706,.425,1.036,1.37,.655,.045,0xb87555)
 box(side*.706,.436,1.064,1.28,.55,.02,0xd89163)
 box(side*.16,.56,1.102,.14,.068,.08,cream)
}
// Rounded gray CRT with a narrower rear housing and a recessed control strip.
const tvX=-.47,tvZ=-.35
part('Television',tvX,.9,tvZ,'prop','TV stand')
function tvCase(y,z,w,h,d,r,color){
 const shape=new T.BoxGeometry(w,h,d,20,18,14)
 const pos=shape.attributes.position,point=new T.Vector3(),core=new T.Vector3()
 const high=new T.Vector3(w/2-r,h/2-r,d/2-r),low=high.clone().negate()
 for(let i=0;i<pos.count;i++){
  point.fromBufferAttribute(pos,i)
  core.copy(point).clamp(low,high)
  point.sub(core).setLength(r).add(core)
  pos.setXYZ(i,point.x,point.y,point.z)
 }
 shape.computeVertexNormals()
 const piece=mesh(shape,color,tvX,.9+y,tvZ+z)
 piece.userData.casing=true
}
tvCase(.8,.216,1.69,1.31,.94,.092,0x898c8d)
tvCase(.68,-.387,1.49,1.02,.65,.095,0x797c7c)
tvCase(.131,0,1.55,.246,1.32,.062,0x787a7b)
tvCase(.032,.005,1.45,.064,1.206,.026,0x46494b)
tvCase(.842,.682,1.446,1.068,.068,.033,0x303332)
// Bow the glass and tint its center with a diffuse reflection.
const glassGeo=new T.PlaneGeometry(1.36,.99,36,28)
const glassPos=glassGeo.attributes.position,glassColors=[]
for(let i=0;i<glassPos.count;i++){
 const u=glassPos.getX(i)/.68,v=glassPos.getY(i)/.495
 const curve=(1-u*u)*(1-v*v)
 glassPos.setXYZ(i,.68*u*(1-.039*v**4),.495*v*(1-.055*u**4),.077*curve)
 const reflection=Math.exp(-((u+.36)**2+(v-.27)**2)*3.4)
 const tone=new T.Color(0x747e79).lerp(new T.Color(0xe3e5dd),.43*curve+.33*reflection)
 glassColors.push(tone.r,tone.g,tone.b)
}
glassGeo.setAttribute('color',new T.Float32BufferAttribute(glassColors,3))
glassGeo.computeVertexNormals()
const crtGlass=mesh(glassGeo,0xffffff,tvX,1.742,tvZ+.718,false,false)
const crtMaterial=paint(0xffffff).clone()
crtMaterial.onBeforeCompile=paint(0xffffff).onBeforeCompile
crtMaterial.vertexColors=true
box(tvX,1.134,tvZ+.693,.17,.028,.012,0xd8d8d3,false)
box(tvX-.34,1.013,tvZ+.666,.61,.077,.02,0x464a4b,false)
for(let i=0;i<5;i++)box(tvX-.565+i*.105,1.018,tvZ+.68,.072,.031,.024,0xb8bcba,false)
box(tvX+.58,1.016,tvZ+.666,.104,.051,.018,0x353839,false)
for(const side of [-1,1])for(let i=0;i<5;i++)
 box(tvX+side*.747,1.16+i*.049,tvZ-.47,.012,.02,.395,0x414446,false)
// Neutral shell and switches with matching four-color accents.
const shellColor=0xd8d5d3,graphite=0x484a4c,panelGray=0x939397
const padButtons=[[0,-.115,0x3479da],[.113,0,0xe84737],[0,.115,0xffce35],[-.113,0,0x269e70]]
part('Console',.966,.9,-.19,'prop','TV stand')
box(.966,.936,-.19,.758,.072,.883,0xa8a6a6)
box(.966,1.055,-.19,.824,.183,.94,shellColor)
box(.966,1.16,-.275,.77,.066,.691,panelGray)
box(.966,1.202,-.307,.61,.023,.112,graphite)
box(.966,1.266,-.307,.51,.15,.09,0x797b7d)
box(.966,1.275,-.257,.402,.09,.014,0xb9b9b7)
box(.966,1.218,-.016,.267,.054,.118,0xb7b6b5)
for(const side of [-1,1]){
 box(.966+side*.245,1.212,-.016,.14,.046,.143,graphite)
 box(.966+side*.147,1.061,.287,.202,.068,.021,graphite)
}
for(const [dx,dz,color] of padButtons)
 cone(1.22+dx*.44,1.2,-.489+dz*.44,.032,.032,.014,color,10,false)
const pad=new T.Shape()
pad.moveTo(-.34,-.25)
pad.bezierCurveTo(-.52,-.23,-.47,.194,-.306,.194)
pad.lineTo(.306,.194)
pad.bezierCurveTo(.47,.194,.52,-.23,.34,-.25)
pad.bezierCurveTo(.22,-.266,.204,-.088,.11,-.088)
pad.lineTo(-.11,-.088)
pad.bezierCurveTo(-.204,-.088,-.22,-.266,-.34,-.25)
pad.closePath()
const padShape=new T.ExtrudeGeometry(pad,{depth:.036,bevelSize:.019,bevelThickness:.018,bevelSegments:2,curveSegments:8})
for(const [i,x] of [-.42,.73].entries()){
 part('Controller '+(i+1),x,.9,.755,'prop','TV stand')
 mesh(padShape,0xaaa8ab,x,.919,.755).rotation.x=-Math.PI/2
 mesh(padShape,shellColor,x,.968,.755).rotation.x=-Math.PI/2
 box(x-.245,1.034,.719,.23,.038,.074,graphite,false)
 box(x-.245,1.035,.719,.075,.039,.228,graphite,false)
 cone(x+.248,1.029,.736,.183,.183,.014,panelGray,20,false)
 for(const [dx,dz,color] of padButtons)
  cone(x+.248+dx,1.055,.736+dz,.057,.059,.039,color,12,false)
 for(const side of [-1,1])
  box(x+side*.048,1.034,.765,.068,.023,.034,graphite,false).rotation.y=.58
 box(x,1.028,.638,.166,.012,.029,0x828183,false)
}
part('Pendant',.08,4.46,-1.66,'ceiling')
// Hanging shade
box(.08,.63+4.46,-2.22,.09,.09,1.26,plum,false)
rod([.08,5.09,-1.66],[.08,4.5,-1.66],.026,plum,false)
ball(.08,4.01,-1.66,.36,.43,.36,0xfffee4,12,false,false)
cone(.08,4.46,-1.66,.48,.73,.54,0xd66a36,12,false,false)
part('Clock',0,0,0,'side')
for(const [z,r,color] of [[0,.71,0x91462f],[.06,.62,cream]]){
 const disk=cone(0,0,z,r,r,.09,color,32,false)
 disk.rotation.x=Math.PI/2
}
for(let i=0;i<12;i++){
 const a=i*Math.PI/6
 box(.51*Math.sin(a),.51*Math.cos(a),.115,.042,.106,.02,plum,false).rotation.z=-a
}
function clockHand(length,width,z,color){
 const shape=new T.BoxGeometry(width,length,.018)
 shape.translate(0,length/2,0)
 return mesh(shape,color,0,0,z,false,false)
}
const hourHand=clockHand(.31,.077,.14,0x382837)
const minuteHand=clockHand(.46,.052,.164,0x382837)
const secondHand=clockHand(.55,.025,.187,0xe15534)
ball(0,0,.203,.064,.064,.025,0xe67344,10,false)
function updateClock(){
 const now=new Date()
 const seconds=now.getSeconds()
 const minutes=now.getMinutes()+seconds/60
 const hours=now.getHours()%12+minutes/60
 hourHand.rotation.z=-hours*Math.PI/6
 minuteHand.rotation.z=-minutes*Math.PI/30
 secondHand.rotation.z=-seconds*Math.PI/30
}
// Upholstered reading chair
part('Chair')
const velvet=0xe4a33f, piping=0xffd47d
for(const x of [-.62,.62])for(const z of [-.53,.53])
 rod([x*1.14,.035,z*1.14],[x,.57,z],.087,0x82483a)
box(0,.54,0,1.75,.25,1.54,0xae582d)
box(0,1.27,-.67,1.82,1.57,.41,velvet).rotation.x=-.13
ball(0,2.02,-.77,.91,.21,.21,velvet)
const cushion=box(0,.79,.09,1.43,.32,1.37,piping)
box(0,.705,.78,1.41,.05,.035,cream)
for(const side of [-1,1]){
 box(side*.824,.9,0,.3,.79,1.53,velvet)
 rod([side*.824,1.29,-.68],[side*.824,1.29,.77],.15,velvet)
 ball(side*.824,1.29,.77,.15,.15,.15,velvet)
 for(const y of [1.33,1.72])ball(side*.35,y,-.435-(y-1.33)*.13,.065,.064,.045,0x9d582f)
}
const throwPillow=box(0,1.19,-.24,1.02,.52,.34,0x28786d)
const pillowStripe=box(0,1.2,-.06,.18,.47,.017,cream)
throwPillow.rotation.x=pillowStripe.rotation.x=-.22

// Pose meshes share one selection pivot. Only the active pose is pickable.
part('Box')
box(0,.045,0,1.54,.09,1.54,0xb57a4b)
for(const side of [-1,1]){
 box(side*.74,.31,0,.06,.56,1.54,0xce955e)
 box(0,.31,side*.74,1.43,.56,.06,0xe4ae72)
 box(side*.85,.53,0,.25,.045,1.48,0xf1c789).rotation.z=-side*.49
 box(0,.61,side*.82,1.41,.045,.21,0xe7ba85).rotation.x=-side*.36
 box(0,.32,side*.776,.26,.54,.015,0xf2cb91)
}
// Stamped paw on the front of the carton.
for(const [x,y,r] of [[.39,.27,.075],[.3,.36,.03],[.38,.39,.032],[.46,.37,.03]])
 ball(x,y,.775,r,r,.014,0x895439)
// Low plastic tray with a lowered front lip for stepping in.
part('Litter box')
box(0,.03,0,1.3,.06,1,0x5f9c98)
box(0,.17,-.465,1.3,.34,.07,0x5f9c98)
for(const side of [-1,1])box(side*.615,.17,0,.07,.34,1,0x5f9c98)
box(0,.11,.465,1.3,.22,.07,0x5f9c98)
box(0,.35,-.465,1.36,.04,.11,0x8cc4bd)
for(const side of [-1,1])box(side*.615,.35,0,.11,.04,1.04,0x8cc4bd)
box(0,.23,.465,1.36,.04,.11,0x8cc4bd)
box(0,.2,0,1.16,.03,.86,0xe9d8b4,false).userData.keep=true
for(let i=0;i<9;i++)ball(.45*Math.sin(i*2.4),.215,.32*Math.cos(i*1.7),.03,.012,.025,0xcdb88f,6,false).userData.keep=true
// Scoop leaning against the side.
rod([.68,.05,.34],[.69,.44,.02],.022,0xf3a35b)
box(.69,.06,.38,.04,.1,.22,0xf3a35b).rotation.x=-.3
part('Cat')
const poses=['Sitting','Loaf','Sleeping','Stretching','Waving']
let breed=0
const kittenHeadScale=1.24
const coats=[0x35334c,0xfffdf6,0xeab485,0xfff3c9,0xffb66e]
const fur=0xfffdf8,pink=0xf99aa8,gray=0x999493
// Bend colored strips around the same ellipsoid as the head.
// The narrow lids, moving pupil boundaries and mouth are separate curves.
const expressions=['Auto','Grinning','Winking','Curious','Sleepy','Silly']
let expression=0
const faceMaterial=paint(0xffffff).clone()
faceMaterial.onBeforeCompile=paint(0xffffff).onBeforeCompile
faceMaterial.vertexColors=true
function expressionMesh(mode,black=false){
 const points=[],colors=[],index=[]
 const dark=0x30252e,ink=black?0xffdcc0:dark
 function strip(color,layer,edges,n=22,m=4){
  const tint=new T.Color(color),start=points.length/3
  for(let i=0;i<=n;i++){
   const [x1,y1,x2,y2]=edges(i/n)
   for(let j=0;j<=m;j++){
    const t=j/m,x=(x1+(x2-x1)*t)/256,y=1-(y1+(y2-y1)*t)/256
    const z=Math.sqrt(Math.max(0,1-x*x-y*y))
    points.push(.489*x*(1-.16*y),.431*y,.394*z+.003+layer*.002)
    colors.push(tint.r,tint.g,tint.b)
    if(i*j){
     const k=start+i*(m+1)+j
     index.push(k-m-2,k-m-1,k,k-m-2,k,k-1)
    }
   }
  }
 }
 function line(color,level,width,curve){
  strip(color,level,t=>{
   const [x,y]=curve(t),[u,v]=curve(t+.001)
   const s=width*.5/Math.max(.000001,Math.hypot(u-x,v-y))
   return [x+(v-y)*s,y-(u-x)*s,x-(v-y)*s,y+(u-x)*s]
  },18,1)
 }
 for(const side of [-1,1]){
  const closed=mode===4||mode===2&&side===1
  if(closed){
   line(ink,3,11,t=>[side*(43+t*128),321-15*t+(mode===4?90:-105)*t*(1-t)])
  }else{
   const wide=mode===3||mode===5
   const x=t=>side*(42+135*t)
   const top=t=>330-30*t-(wide?240:141)*t*(1-t)
   const bottom=t=>330-30*t+(wide?116:-27)*t*(1-t)
   const eye=t=>[x(t),top(t),x(t),bottom(t)]
   strip(0xffffff,0,eye,32,7)
   // Silly: pupils pulled in toward the nose, so the cat goes cross-eyed.
   strip(dark,1,t=>eye((mode===5?.04:.274)+t*(wide?.36:.27)),16,7)
   line(dark,2,10,t=>[x(t),top(t)])
   line(dark,2,6,t=>[x(t),bottom(t)])
  }
  for(const [x,y,u,v] of [[181,244,10,-18],[192,258,17,-11],[201,272,13,-3],[154,349,34,3],[150,371,22,4]]){
   line(black?0xe2b4ae:0xa95034,1,black?5:8,t=>[side*(x+t*u),y+t*v])
  }
 }
 strip(black?0xff9c9e:0x967278,1,t=>[(t-.5)*23,352,(t-.5)*23,364-24*Math.abs(t-.5)])
 if(mode===1||mode===2||mode===5){
  const lip=t=>[(2*t-1)*29,378+120*t*(1-t)]
  strip(0xf18ba5,0,t=>[lip(t)[0],377-6*(1-Math.abs(2*t-1)),...lip(t)])
  line(0x763c4a,1,6,lip)
 }
 if(mode===5){
  // Tongue hanging out of one side of the grin, with a darker center line.
  strip(0xff7f9b,2,t=>{const x=8+(t-.5)*44,tip=468-26*(2*t-1)**2;return [x,400,x,tip]},16,6)
  line(0xd9546f,3,4,t=>[8,404+50*t])
 }
 for(const side of [-1,1])line(ink,3,8,t=>[side*42*t,369+4*t+31*t*(1-t)])
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(index);g.computeVertexNormals()
 return g
}
const faces=[false,true].map(black=>expressions.map((_,i)=>i?expressionMesh(i,black):null))
let features=faces[1]
function facePaint(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const c=canvas.getContext('2d')
 const texture=new T.CanvasTexture(canvas)
 // Sample the original linework instead of averaging it into small mip levels.
 texture.generateMipmaps=false
 texture.minFilter=T.LinearFilter
 texture.magFilter=T.LinearFilter
 texture.colorSpace=T.SRGBColorSpace
 const material=paint(0xffffff).clone()
 material.onBeforeCompile=paint(0xffffff).onBeforeCompile
 material.map=texture
 function drawFace(coat){
  c.fillStyle=coat.getStyle()
  c.fillRect(0,0,512,512)
  function fill(color,d){c.fillStyle=color;c.fill(new Path2D(d))}
  if(breed===3)fill('#d57139','M144 0H342Q295 195 170 146Z')
  features=faces[breed===0&&coat.getHex()===coats[0]?1:0]
  if(breed===2||breed===4)for(const x of [187,251,315])fill(breed===4?'#de8241':'#ab503a','M'+(x-18)+' 10h36l-18 138Z')
  texture.needsUpdate=true
 }
 return {material,drawFace}
}
const coatPaint=facePaint()
function catHead(x,y,z,asleep=false){
 const start=scene.children.length
 for(const front of [false,true]){
  const geo=new T.SphereGeometry(1,24,20,front?0:Math.PI,Math.PI)
  const {position,uv}=geo.attributes
  for(let i=0;i<position.count;i++){
   const py=position.getY(i)
   uv.setXY(i,.5+.5*position.getX(i),.5+.5*py)
   position.setX(i,position.getX(i)*(1-.16*py))
  }
  const head=mesh(geo,fur,0,0,0)
  head.scale.set(.489,.431,.394)
  if(front)head.userData.face=coatPaint
 }
 const details=mesh(features[1],0xffffff,0,0,0,false,false)
 details.userData.expression=expressions.indexOf(asleep?'Sleepy':'Curious')
 for(const side of [-1,1]){
  const ear=new T.Shape()
  ear.moveTo(.125,.307)
  ear.quadraticCurveTo(.274,.449,.384,.551)
  ear.quadraticCurveTo(.435,.594,.447,.527)
  ear.quadraticCurveTo(.473,.347,.393,.133)
  ear.closePath()
  const shell=mesh(new T.ExtrudeGeometry(ear,{depth:.12,bevelSize:.016,bevelThickness:.025,bevelSegments:3}),fur,0,0,-.115)
  shell.scale.x=side
 }
 const tilt=asleep?-.34:-.53
 for(const o of scene.children.slice(start)){
  const right=new T.Vector3(1,0,0)
  o.position.applyAxisAngle(right,tilt).add(new T.Vector3(x,y,z))
  o.rotateOnWorldAxis(right,tilt)
  o.receiveShadow=false
  o.userData.head=[x,y,z]
  if(o.geometry.type==='ExtrudeGeometry')o.userData.ear=o.scale.x
 }
 if(y>.5){
  cone(x,y-.316,z,.348,.326,.075,0x8e4536,20,false,false)
  ball(x,y-.378,z+.344,.076,.081,.065,0xf0bd44,12,false,false)
  ball(x,y-.383,z+.407,.013,.031,.01,0x623426,8,false,false)
 }
}
function tail(points){
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
 mesh(new T.TubeGeometry(curve,16,.09,7,false),gray,0,0,0).userData.tail=points[0]
 ball(...points.at(-1),.098,.098,.098,fur).userData.tail=points[0]
}
for(let pose=0;pose<poses.length;pose++){
 const start=scene.children.length
 if(pose===0||pose===4){
  ball(0,.43,-.06,.368,.505,.38,fur)
  ball(.233,.45,-.136,.175,.308,.279,gray)
  for(const side of [-1,1]){
   ball(.274*side,.234,-.09,.19,.233,.31,fur)
   const wave=pose===4&&side===1
   const paw=wave?[.552,.97,.34]:[.159*side,.1,.363]
   rod([.197*side,.59,.18],paw,.102,fur).userData.arm=side
   ball(...paw,.122,wave?.14:.087,.13,fur).userData.paw=side
   if(wave)ball(.552,.966,.462,.059,.056,.015,pink,8,false)
  }
  tail([[-.14,.24,-.31],[-.53,.13,-.28],[-.74,.115,.03],[-.64,.112,.382],[-.39,.109,.484]])
  catHead(0,1,.079)
 }else if(pose===1){
  ball(0,.314,-.09,.425,.314,.648,fur)
  for(const side of [-1,1])ball(.15*side,.094,.487,.145,.092,.19,fur)
  tail([[.1,.2,-.51],[.45,.1,-.42],[.46,.1,.02],[.31,.1,.25]])
  catHead(0,.576,.325)
 }else if(pose===2){
  ball(.058,.299,-.1,.65,.31,.542,fur,14)
  ball(.36,.238,.152,.35,.23,.316,gray)
  ball(-.122,.124,.435,.21,.112,.16,fur)
  catHead(-.314,.443,.18,true)
  tail([[.438,.183,-.23],[.716,.167,.09],[.507,.15,.47],[.132,.147,.572],[-.22,.144,.563]])
 }else{
  ball(0,.513,-.118,.323,.291,.645,fur).rotation.x=.48
  for(const side of [-1,1]){
   rod([.174*side,.66,-.49],[.204*side,.083,-.63],.115,fur)
   rod([.16*side,.31,.23],[.24*side,.08,.864],.094,fur)
   for(const z of [-.588,.9])ball(.219*side,.079,z,.124,.079,.15,fur)
  }
  tail([[0,.64,-.56],[.13,1,-.76],[.322,1.333,-.74],[.549,1.29,-.645]])
  catHead(0,.394,.533)
 }
 for(const piece of scene.children.slice(start))piece.userData.pose=pose
}
// The walking pose is temporary and never replaces the saved pose selector.
{
 const start=scene.children.length
 ball(0,.564,0,.322,.339,.63,fur,14)
 ball(.098,.607,-.295,.265,.309,.336,gray,12)
 for(const side of [-1,1])for(const end of [-1,1]){
  const foot=[side*.18,.085,end*.385]
  const leg=rod([foot[0],.57,foot[2]],foot,.101,fur)
  const pad=ball(...foot,.126,.086,.148,fur)
  leg.userData.stride=pad.userData.stride=[side,end]
 }
 tail([[0,.56,-.48],[.04,.76,-.69],[.11,1.12,-.79],[.21,1.28,-.75],[.32,1.31,-.63]])
 catHead(0,.895,.435)
 for(const o of scene.children.slice(start))o.userData.pose=5
}
// Modeled along local +X so the inventory preview shows the whole accessory.
part('Cigarette',0,0,0,'attached','Cat')
for(const [x,length,r,color] of [[.064,.128,.031,0xe69443],[.133,.011,.032,0xc07930],[.315,.355,.031,0xfff8df],[.507,.033,.032,0xff6133],[.534,.024,.029,0x918887]]){
 const segment=cone(x,0,0,r,r,length,color,12,false,false)
 segment.rotation.z=-Math.PI/2
}
const ember=new T.MeshBasicMaterial({color:0xff6935})
part('Palm',0,0,0)
cone(0,.45,0,.55,.39,.9,0xc55d42,12)
cone(0,.83,0,.58,.58,.16,0xf8a45b,12)
cone(0,.92,0,.5,.5,.04,0x6a4235,12)
for(let i=0;i<13;i++){
 const a=i*2.4,r=.26+(i%5)*.14,y=1.3+(i%4)*.33
 const end=[r*Math.cos(a),y,r*Math.sin(a)]
 rod([0,.86,0],end,.032,0x385c47)
 const leaf=ball(...end,.25,.64,.11,[0x347365,0x568747,0x90a94c][i%3],8)
 leaf.rotation.order='YXZ';leaf.rotation.y=-a;leaf.rotation.z=-r*1.36
}
part('Print',0,0,0,'wall')
box(0,0,0,1.53,1.86,.095,0x894a39)
box(0,0,.055,1.39,1.72,.025,cream)
box(0,0,.075,1.14,1.44,.025,0xffc579)
ball(.14,.26,.1,.31,.31,.014,0xda5734,18,false)
box(0,-.47,.12,1.14,.5,.025,0x30766e)
for(let i=0;i<3;i++)ball(-.38+i*.38,-.23,.12,.19,.31-i*.08,.019,0x30766e,12,false)
// Security camera on a wall bracket. Breaking it switches the picture to night vision.
part('Camera',0,0,0,'wall')
box(0,.02,.05,.42,.5,.1,0x4a4458)
box(0,.02,.24,.13,.13,.34,0x6d667c)
box(0,.06,.62,.56,.44,.86,0xf4efe4)
box(0,.31,.42,.6,.08,.5,0xc9423a)
box(0,.06,1.05,.42,.32,.06,0x2a2636)
cone(0,.05,1.12,.13,.15,.12,0x3f6f8f).rotation.x=Math.PI/2
box(.15,.17,1.09,.06,.06,.03,0xff3b30,false).userData.keep=true
// It hangs in the shade of the shelf, so keep it bright enough to spot.
for(const o of scene.children)if(o.userData.item==='Camera')o.receiveShadow=false
const defaultYaw=-5
let yaw=defaultYaw,closeView=true,deskView=false
// Tall phone screens: during the night, look down more steeply and come in closer
// so the room fills the height instead of a thin band across the middle.
const tallView=()=>innerWidth/innerHeight<.8&&document.body.dataset.mode==='play'
// How much closer than the fit-to-width view the tall layout goes. Narrower screens need more to fill the height.
const tallZoom=k=>Math.max(1,k*innerHeight/innerWidth)
// Cut away walls between the viewer and the room, including their fixtures.
function cutWalls(){
 const side=camera.position.x>-5.2,back=camera.position.z>-3.95
 items.Walls.pieces.forEach((piece,i)=>{
  piece.visible=i===4||([2,3,6,8,10,13].includes(i)?side:i===11?side||back:back)
 })
 return {side,back}
}
function orbit(degrees){
 yaw=((degrees+180)%360+360)%360-180
 const angle=yaw*Math.PI/180,ratio=innerWidth/innerHeight
 const blend=Math.min(1,Math.abs(yaw)/32)
 const tall=tallView()
 const zoom=(closeView?Math.max(1,1.48/ratio):Math.max(1.32,2.1/ratio)*(1-blend)+Math.max(1.8,2.36/ratio)*blend)*(inset<0?1-inset*(closeView?.05:.17):1)
 camera.fov=2*Math.atan(Math.tan(13.2*Math.PI/180)*zoom)*180/Math.PI
 camera.position.set(1.48,tall?13.5:8.65,tall?10:15).applyAxisAngle(new T.Vector3(0,1,0),angle)
 camera.lookAt(0,1.48,0)
 if(closeView){camera.clearViewOffset();camera.aspect=ratio;camera.updateProjectionMatrix()}
 else camera.setViewOffset(innerWidth,innerHeight,-.055*(1-blend)*Math.min(innerWidth,1.6*innerHeight),.055*blend*Math.min(innerHeight,innerWidth),innerWidth,innerHeight)
 if(deskView){
  camera.clearViewOffset()
  camera.aspect=ratio
  camera.fov=2*Math.atan(.342*Math.max(1,1.05/ratio))*180/Math.PI
  const focus=items.Desk.group.position.clone().add(new T.Vector3(0,2.18,0))
  camera.position.copy(focus).add(new T.Vector3(4.27,2.56,4.98).applyAxisAngle(new T.Vector3(0,1,0),angle))
  camera.lookAt(focus)
  camera.updateProjectionMatrix()
 }
 document.body.classList.toggle('desk',deskView)
 $('workView').setAttribute('aria-pressed',deskView)
 // Cut away walls between the viewer and the room, including their fixtures.
 const {side,back}=cutWalls()
 for(const name of ['Window','Clock'])items[name].cutaway=!side
 for(const name of ['Shelf','Print','Door','Pendant','Camera'])items[name].cutaway=!back
 $('closeView').setAttribute('aria-pressed',closeView)
 $('home').setAttribute('aria-pressed',!deskView&&!closeView)
 $('viewName').textContent=deskView?'Desk':closeView?'Close-up':'Front'
 $('cameraMenu').title='Camera view ('+Math.round(yaw)+'°)'
 render()
}
// Screen pixels per drawn pixel. 1 is smooth, larger is chunkier. Small screens need finer ones.
let pixelSize=3
function sizeCanvas(){
 canvas.style.imageRendering=pixelated?'pixelated':'auto'
 if(!pixelated){
  // Smooth: at least 1.5 drawn pixels per screen pixel softens the edges.
  renderer.setPixelRatio(clamp(window.devicePixelRatio||1,1.5,2))
  renderer.setSize(innerWidth,innerHeight,false)
  canvas.style.width=innerWidth+'px';canvas.style.height=innerHeight+'px'
  return
 }
 pixelSize=Math.min(innerWidth,innerHeight)<600?2:3
 // Draw a small picture and enlarge it with hard edges, in whole pixels.
 const fit=n=>Math.ceil(n/pixelSize)*pixelSize,w=fit(innerWidth),h=fit(innerHeight)
 renderer.setPixelRatio(1/pixelSize)
 renderer.setSize(w,h,false)
 canvas.style.width=w+'px';canvas.style.height=h+'px'
}
function draw(){
 sizeCanvas()
 orbit(yaw)
}
// Switch looks without moving the view: the picture, every round object, and the family.
function setPixelated(on){
 pixelated=on
 try{localStorage.setItem('neko-pixels',on?'1':'0')}catch{}
 scene.traverse(o=>{if(o.geometry)o.geometry=shaped(o.geometry)})
 family.dressUp()
 previews.clear()
 sizeCanvas()
 renderer.render(scene,camera)
}
// Local pivots let furniture carry everything resting on it.
const all=Object.values(items),objects=scene.children.filter(o=>o.isMesh)
const $=id=>document.getElementById(id),canvas=renderer.domElement
for(const o of objects){
 const item=items[o.userData.item]
 item.pieces.push(o)
 o.position.sub(item.home)
 item.group.add(o)
}
for(const item of all){
 const {name,group,home,parent}=item
 group.position.copy(home)
 if(parent){
  group.position.sub(items[parent].home)
  if(parent==='Desk')group.position.x*=deskScale
  items[parent].group.add(group)
 }else scene.add(group)
 item.origin=group.position.clone()
 $('item').add(new Option(name,name))
}
const palette=[['Original',0],['Ivory',0xfff2d5],['Honey',0xeeb466],['Rose',0xdd878f],['Lilac',0xb09acf],['Lagoon',0x69b6b2],['Sage',0x99b67b],['Midnight',0x554774]]
const historyStack=[]
let stored=new Set(['Girl bed','Kid bed','Play tent','Toy chest','Rocking horse','Toy blocks','Bathtub','Washer','Sink','Washbasin','Fridge','Stove','Sofa','Coat rack','Shoe bench','Table','Box','Vase','Cigarette'])
function inRoom(item){
 return !stored.has(item.name)&&(!item.parent||inRoom(items[item.parent]))
}
let selected=null,drag=null
// The emitting shade follows the bedside cabinet and its own pivot.
const moods=[
 ['Candlelight',0xffac57,0x9782a2],
 ['Sunset',0xff775d,0xd18da2],
 ['Moonlight',0x9bdfff,0x697bbc],
 ['Lavender',0xe09aff,0x9675b6],
 ['Mint',0x90ffd4,0x719fa8],
 ['Reading',0xffedbd,0xc7c1c9]
]
let lighting={on:true,mood:0,level:75,tv:true}
const haloMap=document.createElement('canvas')
haloMap.width=haloMap.height=128
const ctx=haloMap.getContext('2d'),fade=ctx.createRadialGradient(64,64,0,64,64,64)
fade.addColorStop(0,'white');fade.addColorStop(.32,'rgba(255,255,255,.35)');fade.addColorStop(1,'rgba(255,255,255,0)')
ctx.fillStyle=fade;ctx.fillRect(0,0,128,128)
const glow=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(haloMap),blending:T.AdditiveBlending,depthWrite:false}))
scene.add(glow)
const tvGlow=new T.Sprite(new T.SpriteMaterial({map:glow.material.map,blending:T.AdditiveBlending,depthWrite:false,color:0x69caff}))
scene.add(tvGlow)
const liveScreen=new T.ShaderMaterial({
 vertexShader:`varying vec2 screenUV;
 void main(){
  screenUV=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`varying vec2 screenUV;
 void main(){
  vec2 p=screenUV-.5;
  float scan=.93+.07*cos(screenUV.y*150.);
  vec3 blue=mix(vec3(.36,.91,1.),vec3(.044,.25,.88),smoothstep(.02,.53,dot(p,p)));
  gl_FragColor=vec4(blue*scan,1.);
  #include <colorspace_fragment>
 }`
})
function toggleTV(){
 remember()
 lighting.tv=life?.mischief.dirty.includes('remote')?false:!lighting.tv
 life?.mischief.antics.switched()
 render()
}
$('tvButton').onclick=toggleTV
function updateTV(u){
 const active=lighting.tv&&inRoom(items.Television)
 crtGlass.getWorldPosition(u.tvCenter.value)
 crtGlass.getWorldDirection(u.tvForward.value)
 u.tvCenter.value.addScaledVector(u.tvForward.value,.075)
 u.tvLight.value=active?2.6:0
 crtGlass.material=active?liveScreen:crtMaterial
 tvGlow.visible=active
 tvGlow.position.copy(u.tvCenter.value).addScaledVector(u.tvForward.value,.18)
 tvGlow.scale.set(2.65,2.15,1)
 tvGlow.material.opacity=.46
 $('tvButton').setAttribute('aria-pressed',active)
 $('tvButton').title=$('tvButton').disabled?'Place the TV from Inventory':active?'Turn TV off':'Turn TV on'
}
// Local support areas, independent of furniture rotation and height.
const supports={
 Keyboard:{width:1.59,depth:.568,y:.121,z:0},
 Box:{width:1.38,depth:1.38,y:.092,z:0},
 'Litter box':{width:1.16,depth:.86,y:.215,z:0},
 Shelf:{width:3.4,depth:.63,y:.072,z:0},
 Window:{width:1.18,depth:.62,y:-.99,z:.29},
 Bed:{width:2.96,depth:3.86,y:1.06,z:.92},
 Desk:{width:1.58,depth:1.24,y:1.38,z:.584},
 Chair:{width:1.34,depth:1.39,y:cushion.position.y+cushion.scale.y/2,z:.22},
 Stool:{width:1.04,depth:.98,y:.735,z:0},
 Cabinet:{width:1.03,depth:.89,y:1.55,z:.19},
 Television:{width:1.56,depth:.94,y:1.455,z:.216}
}
let perch=null
function land(name,hit){
 const cat=items.Cat.group
 if(!name||!inRoom(items[name])){
  perch=null
  return
 }
 const surface=supports[name],group=items[name].group
 const local=hit?group.worldToLocal(hit.clone()):new T.Vector3(0,0,surface.z)
 if(name==='Keyboard'){
  if(perch?.name!=='Keyboard'||items.Cat.style!==poses.indexOf('Loaf')){
   items.Cat.style=poses.indexOf('Loaf')
   $('pose').value=items.Cat.style
   look(items.Cat)
  }
  cat.rotation.y=items.Desk.group.rotation.y+group.rotation.y+1.26
  perch={name,x:0,z:0}
  return
 }
 if(name!==perch?.name)cat.rotation.y=name==='Chair'?group.rotation.y:0
 perch={name,x:local.x,z:local.z}
}
$('perch').add(new Option('Floor',''))
for(const key of Object.keys(supports))$('perch').add(new Option(key,key))
$('perch').onchange=e=>{
 remember()
 land(e.target.value)
 if(!perch)items.Cat.group.position.copy(items.Rug.group.position)
 render()
}
const lampOffsets=items.Lamp.pieces.map(piece=>piece.position.clone())
function placeCat(){
 const cat=items.Cat.group,rug=items.Rug.group
 const name=inRoom(items.Cat)?perch?.name:null
 $('perch').value=name||''
 if(name==='Desk'){
  items.Keyboard.group.visible=inRoom(items.Keyboard)&&['lid','hunt','block','selfie','tangle','frame','sneeze','gravity'].includes(life?.activity)
  items.Mouse.group.visible=inRoom(items.Mouse)&&(life?.deskTarget==='Mouse'||['lid','hunt','block','selfie','tangle','frame','sneeze','gravity'].includes(life?.activity))
 }
 throwPillow.visible=pillowStripe.visible=name!=='Chair'
 // Slide the lamp to the rear corner only while the cabinet is occupied.
 const lamp=items.Lamp.group
 items.Lamp.pieces.forEach((piece,i)=>{
  piece.position.copy(lampOffsets[i])
  if(name==='Cabinet'){
   const offset=new T.Vector3(-.31-lamp.position.x,0,-.39-lamp.position.z)
   piece.position.add(offset.applyQuaternion(lamp.quaternion.clone().invert()).divide(lamp.scale))
  }
 })
 if(!inRoom(items.Cat))return
 if(!perch){
  if(life?.airborne)return
  cat.scale.setScalar(life?.floorScale()??1)
  cat.position.y=inRoom(items.Rug)&&Math.hypot(cat.position.x-rug.position.x,cat.position.z-rug.position.z)<2.06*rug.scale.x?.068:0
  return
 }
 const support=items[name].group,surface=supports[name]
 if(name==='Desk'&&['frame','sneeze','forbidden','hunt'].includes(life?.activity)){
  cat.scale.setScalar(.61)
  cat.position.set(clamp(perch.x,-deskHalf+.4,deskHalf-.4),surface.y,clamp(perch.z,-.76,.77))
  support.localToWorld(cat.position)
  return
 }
 if(name==='Keyboard'){
  cat.scale.setScalar(.75*support.getWorldScale(new T.Vector3()).x)
  cat.position.set(0,surface.y,0)
  support.localToWorld(cat.position)
  return
 }
 if(name==='Stool'&&items.Cat.style===0){
  cat.scale.setScalar(.77)
  cat.position.set(0,surface.y,.09)
  support.localToWorld(cat.position)
  return
 }
 if(['Shelf','Window','Box','Litter box'].includes(name)){
  const limit=name==='Box'?.84:name==='Shelf'?.60:name==='Litter box'?.7:.65
  cat.scale.setScalar(limit*Math.min(1,support.scale.x))
  cat.position.set(clamp(perch.x,-surface.width/2+.44,surface.width/2-.44),surface.y,surface.z)
  support.localToWorld(cat.position)
  return
 }
 support.updateWorldMatrix(true,false)
 const rotation=new T.Quaternion(),worldScale=new T.Vector3()
 support.getWorldQuaternion(rotation)
 support.getWorldScale(worldScale)
 const bounds=new T.Box3(),point=new T.Vector3()
 const turn=new T.Matrix4().makeRotationFromQuaternion(rotation.invert()).multiply(new T.Matrix4().makeRotationY(cat.rotation.y))
 const transform=new T.Matrix4()
 for(const piece of items.Cat.pieces){
  if(!piece.visible)continue
  piece.updateMatrix()
  transform.multiplyMatrices(turn,piece.matrix)
  const vertices=piece.geometry.attributes.position
  for(let i=0;i<vertices.count;i++){
   point.fromBufferAttribute(vertices,i).applyMatrix4(transform)
   bounds.expandByPoint(point)
  }
 }
 let left=-surface.width/2,right=surface.width/2
 let near=surface.z-surface.depth/2,far=surface.z+surface.depth/2
 if(name==='Desk'){
  const glass=items.Glass.group.position
  if(glass.x>=0)right=Math.min(right,glass.x-.18)
  else left=Math.max(left,glass.x+.18)
 }
 if(name==='Bed'&&inRoom(items.Quilt))near=items.Quilt.pieces[1].position.z-.04+.24
 const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3())
 const scale=Math.min(1,(right-left)*worldScale.x/size.x,(far-near)*worldScale.z/size.z)
 const halfX=size.x*scale/(2*worldScale.x),halfZ=size.z*scale/(2*worldScale.z)
 const x=clamp(perch.x,left+halfX,right-halfX)-center.x*scale/worldScale.x
 const z=clamp(perch.z,near+halfZ,far-halfZ)-center.z*scale/worldScale.z
 let y=surface.y
 if(name==='Bed'){
  const stretch=items.Quilt.pieces[0].scale.z
  y=!inRoom(items.Quilt)||z+.04>2.55*stretch?1.005:fabric(x,(z+.04)/stretch)
 }
 if(name==='Desk'){
  y=1.38
 }
 cat.scale.setScalar(scale)
 cat.position.set(x,y,z)
 support.localToWorld(cat.position)
 cat.position.y-=bounds.min.y*scale
}
function render(){
 life?.rest()
 if(deskView&&!inRoom(items.Desk)){deskView=false;closeView=true;orbit(defaultYaw);return}
 for(const item of all)item.group.visible=inRoom(item)&&!item.cutaway&&life?.fallen!==item.name
 $('lightButton').disabled=!inRoom(items.Lamp)
 $('tvButton').disabled=!inRoom(items.Television)
 $('workView').disabled=!inRoom(items.Desk)
 for(const opt of $('item').options)opt.disabled=!inRoom(items[opt.value])
 for(const opt of $('perch').options)if(opt.value)opt.disabled=!inRoom(items[opt.value])
 $('bedtime').disabled=!inRoom(items.Cat)
 const slippers=items.Slippers.group,mat=items.Rug.group
 const carton=items.Box.group
 carton.position.y=inRoom(items.Rug)&&mat.worldToLocal(carton.position.clone()).setY(0).length()<2.06?.068:0
 const tray=items['Litter box'].group
 tray.position.y=inRoom(items.Rug)&&mat.worldToLocal(tray.position.clone()).setY(0).length()<2.06?.068:0
 const offset=mat.worldToLocal(slippers.position.clone())
 slippers.position.y=inRoom(items.Rug)&&Math.hypot(offset.x,offset.z)<2.06?.068:0
 placeCat()
 if(breed===2)items.Cat.group.scale.multiplyScalar(.72)
 const hanger=items.Pendant.pieces[0]
 hanger.scale.z=items.Pendant.group.position.z+4.1
 hanger.position.z=-hanger.scale.z/2
 connectDisplays()
 linkCable.visible=inRoom(items.MacBook)&&inRoom(items.Monitor)
 const {mood,level}=lighting,on=lighting.on&&inRoom(items.Lamp)
 const intensity=on?level/100:0
 const u=lightUniforms
 u.deskCenter.value.copy(items.Desk.group.position)
 u.deskPresent.value=+inRoom(items.Desk)
 u.deskFocus.value=deskView&&u.deskPresent.value?1:0
 updateTV(u)
 items.Lamp.pieces[2].getWorldPosition(u.lampCenter.value)
 u.lampTint.value.set(moods[mood][1])
 u.roomTint.value.set(on?moods[mood][2]:0xffffff)
 if(on)u.roomTint.value.multiplyScalar(.47+.7*intensity)
 u.strength.value=1.55*intensity
 glow.visible=intensity>0
 glow.position.copy(u.lampCenter.value)
 glow.scale.setScalar(1.25+intensity)
 glow.material.color.copy(u.lampTint.value)
 glow.material.opacity=intensity*.38
 $('lightButton').setAttribute('aria-pressed',on)
 $('lightButton').title=$('lightButton').disabled?'Place the lamp from Inventory':on?'Turn lamp off':'Turn lamp on'
 $('mood').value=mood
 $('brightness').value=level
 $('level').value=level+'%'
 life?.drawMess()
 globalThis.applyDamage?.()
 renderer.render(scene,camera)
}
moods.forEach(([name],i)=>$('mood').add(new Option(name,i)))
$('lightButton').onclick=()=>{
 remember()
 lighting.on=!lighting.on
 if(lighting.on&&!lighting.level)lighting.level=75
 render()
}
$('mood').onchange=e=>{remember();lighting.on=true;lighting.mood=Number(e.target.value);render()}
let dimming=false
$('brightness').oninput=e=>{
 if(!dimming){remember();dimming=true}
 lighting.on=true;lighting.level=Number(e.target.value);render()
}
$('brightness').onchange=()=>{dimming=false}
// Keep a single GPU texture. Undo states share the decoded local photo.
let quiltPrint=null,photoRequest=0
const printCanvas=document.createElement('canvas')
const printMap=new T.CanvasTexture(printCanvas)
printMap.colorSpace=T.SRGBColorSpace
printMap.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
const printedFabric=paint(0xffffff).clone()
printedFabric.onBeforeCompile=paint(0xffffff).onBeforeCompile
printedFabric.map=printMap
function applyPrint(sheet){
 const {source,mode,turn}=quiltPrint
 const w=1280,h=Math.round(w*3.24/(3.87*sheet.scale.z))
 if(printCanvas.width!==w||printCanvas.height!==h){
  printMap.dispose()
  printCanvas.width=w
  printCanvas.height=h
 }
 const ctx=printCanvas.getContext('2d')
 ctx.fillStyle=sheet.material.color.getStyle()
 ctx.fillRect(0,0,w,h)
 const iw=turn%2?source.height:source.width,ih=turn%2?source.width:source.height
 const scale=mode==='repeat'?w/(4*iw):(mode==='fit'?Math.min:Math.max)(w/iw,h/ih)
 function stamp(x,y){
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(turn*Math.PI/2)
  ctx.drawImage(source,-source.width*scale/2,-source.height*scale/2,source.width*scale,source.height*scale)
  ctx.restore()
 }
 if(mode==='repeat'){
  const tileHeight=Math.max(1,ih*scale)
  for(let y=0;y<h;y+=tileHeight)for(let i=0;i<4;i++)stamp((i+.5)*w/4,y+tileHeight/2)
 }else stamp(w/2,h/2)
 printMap.needsUpdate=true
 sheet.material=printedFabric
}
function changePrint(next){
 remember()
 quiltPrint=next
 look(items.Quilt)
 select(selected)
 render()
}
$('addPhoto').onclick=()=>$('quiltFile').click()
$('quiltFile').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 e.target.value=''
 const request=++photoRequest
 const url=URL.createObjectURL(file)
 $('photoMessage').textContent='Loading…'
 try{
  const image=new Image()
  image.src=url
  await image.decode()
  if(request!==photoRequest)return
  const source=document.createElement('canvas')
  const ratio=Math.min(1,1600/Math.max(image.naturalWidth,image.naturalHeight))
  source.width=Math.max(1,Math.round(image.naturalWidth*ratio))
  source.height=Math.max(1,Math.round(image.naturalHeight*ratio))
  source.getContext('2d').drawImage(image,0,0,source.width,source.height)
  $('photoMessage').textContent=''
  changePrint({source,mode:'fill',turn:0})
 }catch{
  if(request===photoRequest)$('photoMessage').textContent='Could not open photo. Try a JPG or PNG.'
 }finally{URL.revokeObjectURL(url)}
}
$('printMode').onchange=e=>changePrint({...quiltPrint,mode:e.target.value})
$('turnPhoto').onclick=()=>changePrint({...quiltPrint,turn:(quiltPrint.turn+1)%4})
$('removePhoto').onclick=()=>{photoRequest++;$('photoMessage').textContent='';changePrint(null)}
function snapshot(){
 return all.map(({group,color,style})=>[...group.position.toArray(),group.rotation.y,color,style]).concat([{...lighting},expression,perch,items.Floor.baseStyle,[...stored],quiltPrint])
}
const arrangement={
 Clock:[-5.28,3.45,-2.19,1],Bed:[-2.16,0,2.32,1],Cabinet:[-4.61,0,-.12,1],Window:[-5.24,3.15,2.15,1],
 Door:[-1.24,0,-3.93],Desk:[3.23,0,-2.71],Stool:[3.2,0,-1.22],
 Shelf:[2.37,3.69,-3.73],Print:[-3.45,3,-3.94],Camera:[1.5,2.85,-3.94],
 'TV stand':[3.86,0,1.97,-1],Console:[-1.06,.9,.57],
 'Controller 1':[-.06,.9,.43],'Controller 2':[.9,.9,.61,1/3],
 Pendant:[-1.24,3.84,-2.83],
 Box:[1.84,0,.64],'Litter box':[.2,0,-3.25],Chair:[-4.01,0,-2.6,.64],Cat:[2,.068,1.59],
 Slippers:[1.65,.068,1.92,-.44],Rug:[2.26,0,1.04],Palm:[4.9,0,3.6]
}
for(const [name,[x,y,z,turn=0]] of Object.entries(arrangement)){
 const item=items[name]
 item.origin.set(x,y,z);item.group.position.copy(item.origin)
 item.angle=item.group.rotation.y=turn*Math.PI/2
}
// Seat the CRT at the near end of the stand, facing the bed.
items.Television.origin.x=items.Television.group.position.x=.43
items.Television.angle=items.Television.group.rotation.y=.12
items.MacBook.angle=items.MacBook.group.rotation.y=.63
items.Floor.style=1
items.Floor.baseStyle=items.Floor.style

// Pull the side walls in by k on each side. The floor texture keeps its tile size.
function setInset(k){
 inset=k
 const width=11.2-2*k
 const floor=items.Floor.pieces,walls=items.Walls.pieces
 for(const o of [...floor,...walls]){
  o.userData.x??=o.position.x
  o.userData.w??=o.scale.x
 }
 floor[0].scale.x=floor[0].userData.w-2*k
 for(const line of floor.slice(1)){
  if(line.userData.w>1)line.scale.x=line.userData.w-2*k
  else line.userData.outside=Math.abs(line.userData.x)>width/2-.1
 }
 floorLook(items.Floor)
 texture.repeat.x=width/5.92
 // Back wall, its trims and the base slab shrink; left wall pieces slide in; the right post slides in.
 walls.forEach((o,i)=>{
  if([0,1,4,5,7,9].includes(i))o.scale.x=o.userData.w-2*k
  else o.position.x=o.userData.x+(o.userData.x<0?k:-k)
 })
}
function remember(){
 life?.clearFrame()
 historyStack.push(snapshot())
 if(historyStack.length>100)historyStack.shift()
}
function restore(state){
 life?.clean(false);life?.reset()
 if(state===initial)life?.mischief.forget()
 photoRequest++
 $('photoMessage').textContent=''
 quiltPrint=state[all.length+5]
 lighting={...state[all.length]}
 expression=state[all.length+1]
 perch=state[all.length+2]
 items.Floor.baseStyle=state[all.length+3]
 stored=new Set(state[all.length+4])
 all.forEach((item,i)=>{
  const [x,y,z,r,color,style]=state[i]
  item.group.position.set(x,y,z)
  item.group.rotation.y=r
  Object.assign(item,{color,style})
  look(item)
 })
 select(selected&&inRoom(selected)?selected:null);render();refreshInventory()
}
const flooring=['Tiles','Wood planks','Checkerboard','Diamonds','Terrazzo','Solid']
const floorMaterial=paint(0xa698ac).clone()
floorMaterial.color.set(0xffffff)
floorMaterial.onBeforeCompile=paint(0xa698ac).onBeforeCompile
const surface=document.createElement('canvas')
surface.width=surface.height=512
const texture=new T.CanvasTexture(surface)
texture.colorSpace=T.SRGBColorSpace
texture.wrapS=texture.wrapT=T.RepeatWrapping
texture.repeat.set(11.2/5.92,8.6/5.92)
texture.anisotropy=4
floorMaterial.map=texture
function floorLook(item){
 const {style,color,pieces}=item
 const ctx=surface.getContext('2d')
 // Only a manual pattern choice changes the floor's original color.
 const base=new T.Color(color?palette[color][1]:[0xa698ac,0xd69d75,0x9684ad,0x81b7b6,0xe7d6bf,0xa698ac][item.baseStyle])
 const tone=t=>base.clone().lerp(new T.Color(t>0?0xfffaee:0x271533),Math.abs(t)).getStyle()
 function rect(x,y,w,h,t){
  ctx.fillStyle=tone(t);ctx.fillRect(x,y,w,h)
 }
 let seed=12
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 rect(0,0,512,512,0)
 if(style===1){
  rect(0,0,512,512,-.49)
  for(let j=0;j<10;j++)for(let i=-1;i<2;i++){
   const x=i*256+(j*91)%256,y=j*51.2
   rect(x,y,254,49,random()*.35-.2)
   for(let k=0;k<8;k++)rect(x+random()*165,y+random()*46,18+random()*67,1.6,-.12-random()*.16)
  }
 }else if(style===2||style===3){
  ctx.save()
  if(style===3)ctx.transform(.5,.5,-.5,.5,256,256)
  for(let i=-4;i<4;i++)for(let j=-4;j<4;j++)
   rect(i*128,j*128,128,128,(i+j)%2?.51:-.15)
  ctx.restore()
 }else if(style===4){
  for(let i=0;i<680;i++){
   ctx.fillStyle=tone(random()>.5?.62:-.43)
   ctx.beginPath()
   ctx.ellipse(6+random()*500,6+random()*500,2+random()*5,1+random()*3,random()*Math.PI,0,7)
   ctx.fill()
  }
 }
 texture.needsUpdate=true
 pieces[0].material=style===0?paint(base.getHex()):floorMaterial
 for(const line of pieces.slice(1)){
  line.visible=style===0&&!line.userData.outside
  line.material=paint(color||item.baseStyle!==0?new T.Color(tone(.26)).getHex():0xc1b3c2)
 }
}
flooring.forEach((label,i)=>$('pattern').add(new Option(label,i)))
$('pattern').onchange=e=>{
 remember();items.Floor.style=Number(e.target.value)
 items.Floor.baseStyle=items.Floor.style
 floorLook(items.Floor);render()
}
function look(item){
 if(item===items.Floor)return floorLook(item)
 const {name,group,kind,pieces,color,style}=item
 const tint=new T.Color(palette[color][1])
 if(name==='Cat'){if(!color)tint.set(coats[breed]);coatPaint.drawFace(tint)}
 pieces.forEach((o,i)=>{
  const base=o.userData.base
  const shade=new T.Color(base)
  if(color){
   const brightness=shade.getHSL({}).l
   const amount=(i===0||name==='Door'&&i===1)?.98:.7
   shade.lerp(tint,amount).multiplyScalar(.52+.57*brightness)
   if((name==='Console'||name.startsWith('Controller'))&&base!==shellColor)shade.set(base)
   if(name==='Window'&&i>2)shade.set(cream)
   if(name==='Vase'&&i>0||name==='Plant'&&i>1||name==='Television'&&!o.userData.casing||name==='Pendant'&&i===2||o.userData.keep)shade.set(base)
  }
  if(name==='Slippers'&&base!==slipperRed)shade.set(base)
  if(name==='Clock'&&i>0)shade.set(base)
  if(name==='Cat'){
   o.visible=o.userData.pose===style
   if(base===fur||base===gray)shade.copy(tint).multiplyScalar(base===gray?.72:1)
   else shade.set(base)
   if(base===0xf0bd44)o.scale.setScalar(breed===3?.15:.076)
   if(base===0x8e4536&&breed===3)shade.set(0xfa3439)
  }
  if(name==='Cigarette'&&i===3)o.material=ember
  else if(o.userData.legend)o.material=keyInk
  else if(o.userData.detail)o.material=paint(base)
  else if(o.userData.screen)o.material=desktopMaterial
  else if(o.userData.lit)o.material=warmLED
  else if(o.userData.expression){
   o.material=faceMaterial
   o.geometry=features[expression||o.userData.expression]
  }else o.material=o===crtGlass?crtMaterial:o.userData.face?.material||paint(shade.getHex())

 })
 const s=[1,.82,1.12][style]
 group.scale.set(1,1,1)
 if(name==='Cat')return
 if(kind==='fixed'){
  for(const i of [1,3]){
   pieces[i].scale.y=[1.2,2,.55][style];pieces[i].position.y=pieces[i].scale.y/2
  }
  for(const i of [7,8])pieces[i].position.y=pieces[1].scale.y+.01
 }else if(name==='Quilt'){
  pieces[0].scale.z=[1,.8,1.14][style]
  pieces[1].position.z=-1.39*pieces[0].scale.z
  if(quiltPrint)applyPrint(pieces[0])
 }else if(name==='Curtains'){
  for(const p of pieces.slice(0,-1)){
   if(p.userData.offset===undefined)p.userData.offset=p.position.x
   p.position.x=p.userData.offset*[1,.64,1.16][style]
  }
 }else if(name==='Pendant'){
  pieces[3].scale.set(s,[1,1.7,.54][style],s)
 }else if(name==='Bed'){
  pieces[5].scale.y=[1.4,1.94,1.05][style]
  pieces[5].position.y=.37+pieces[5].scale.y/2
 }else if(name==='Rug')group.scale.set([1,.8,1.19][style],1,[1,.93,1.04][style])
 else if(kind==='wall'||kind==='door')group.scale.x=s
 else if(kind==='pillow'){
  group.scale.set([1,.96,.9][style],[1,.76,1.18][style],[1,.9,1][style])
  group.position.y=1.282+.28*(group.scale.y-1)
 }
 else if(item.parent==='TV stand'){
  group.scale.set([1,.85,.93][style],[1,1.12,.8][style],[1,.85,.93][style])
  if(name==='Television')group.scale.multiplyScalar(.75)
 }
 else if(item.parent==='Desk'){
  group.scale.setScalar(deskScale*s)
  if(['MacBook','Keyboard','Mouse'].includes(name))group.position.y=deskY+.03*(1-group.scale.y)
 }
 else if(kind==='prop')group.scale.set(s,[1,1.16,.77][style],s)
 else group.scale.y=s
}
function mover(item){
 return item.kind==='attached'?items[item.parent]:item
}
function select(item){
 if(item!==items.Cat)life?.lookAway()
 if(item&&life?.fallen===item.name)life.clean()
 selected=item
 $('photoBar').hidden=item!==items.Bed&&item!==items.Quilt
 $('addPhoto').textContent=quiltPrint?'Replace photo':'Add quilt photo'
 $('printMode').hidden=$('turnPhoto').hidden=$('removePhoto').hidden=!quiltPrint
 $('printMode').value=quiltPrint?.mode||'fill'
 $('lightButton').hidden=$('lighting').hidden=item!==items.Lamp
 $('tvButton').hidden=item!==items.Television
 $('switches').hidden=item!==items.Lamp&&item!==items.Television
 $('panel').hidden=!item
 $('hint').hidden=!!item
 if(!item)return
 $('item').value=item.name
 $('store').hidden=item.kind==='fixed'
 $('pattern').hidden=item!==items.Floor
 $('catTools').hidden=item!==items.Cat
 $('expression').value=expression
 if(item===items.Cat)$('pose').value=item.style
 $('style').hidden=item===items.Floor||item===items.Cat
 if(item===items.Floor)$('pattern').value=item.style
 $('rotate').hidden=item===items['Cigarette']||!['floor','prop'].includes(mover(item).kind)
 $('style').textContent='Style '+(item.style+1)
 for(const [i,b] of Array.from($('colors').children).entries())
  b.setAttribute('aria-pressed',i===item.color)
}
palette.forEach(([label,color],i)=>{
 const b=document.createElement('button')
 b.title=label;b.setAttribute('aria-label',label)
 b.style.background=i?'#'+color.toString(16).padStart(6,'0'):'conic-gradient(#eda678,#eb8da4,#ae99d7,#78cabb,#efdc8a,#eda678)'
 b.onclick=()=>{remember();selected.color=i;look(selected);select(selected);render()}
 $('colors').append(b)
})
$('item').onchange=e=>{select(items[e.target.value]);if(selected===items.Cat)life.catchCat()}
$('close').onclick=()=>select(null)
expressions.forEach((name,i)=>$('expression').add(new Option(i?name:'Auto face',i)))
$('expression').onchange=e=>{
 remember();expression=Number(e.target.value);look(items.Cat);render()
}
poses.forEach((pose,i)=>$('pose').add(new Option(pose,i)))
$('pose').onchange=e=>{
 remember();items.Cat.style=Number(e.target.value)
 look(items.Cat);render()
}
$('style').onclick=()=>{
 remember();selected.style=(selected.style+1)%3
 look(selected);select(selected);render()
}
$('rotate').onclick=()=>{
 remember()
 const item=mover(selected)
 item.group.rotation.y+=item.kind==='floor'&&item!==items.Cat&&item!==items.Chair?Math.PI/2:Math.PI/6
 if(perch&&(item.name===perch.name||items[perch.name].parent===item.name))
  items.Cat.group.rotation.y+=item.kind==='floor'&&item!==items.Chair?Math.PI/2:Math.PI/6
 if(item!==items.Cat||!perch)constrain(item)
 render()
}
// Undo has no button; Cmd/Ctrl+Z still steps back through edits.
function undo(){if(historyStack.length)restore(historyStack.pop())}
// Randomize swaps decor in and out, then finds a fresh layout: big furniture backs onto
// a wall, loose pieces take open floor, nothing overlaps and the door stays clear.
const shuffleOdds={Box:.5,Palm:.7,Slippers:.7,Rug:.85,Chair:.85,Stool:.7,Cabinet:.85,'TV stand':.85,Lamp:.85,Curtains:.75,Print:.75,Clock:.8,Pendant:.8,
 Books:.8,Vase:.55,Plant:.75,'Desk plant':.7,Glass:.6,Notebook:.6,Mouse:.85,MacBook:.75,Console:.8,'Controller 1':.7,'Controller 2':.55,'Left pillow':.9,'Right pillow':.9}
const keepers=['Bed','Desk','Shelf','Camera','Door','Window','Monitor','Keyboard','Television','Quilt','Litter box','Cat']
function shuffleRoom(){
 const pick=n=>Math.floor(Math.random()*n),rand=(a,b)=>a+Math.random()*(b-a)
 for(const [name,odds] of Object.entries(shuffleOdds))Math.random()<odds?stored.delete(name):stored.add(name)
 for(const name of keepers)stored.delete(name)
 perch=null
 for(const item of all){
  const {name,group,origin}=item
  group.position.copy(origin)
  group.rotation.y=item.angle||0
  item.style=name==='Cat'?pick(poses.length):name==='Floor'?pick(flooring.length):['Shelf','Door','Window','Quilt','Rug'].includes(name)?pick(2):pick(3)
  look(item)
 }
 // Back wall first: the door, with a clear approach in front of it.
 const door=items.Door.group,doorHalf=1.06*door.scale.x
 let doorway,taken
 // Small pieces use snug footprints here; their drag limits are roomier than the pieces.
 const snug={Cat:[.42,.55],Slippers:[.5,.5]}
 const overlaps=(r,o,gap=.22)=>!(r.x1+gap<o.x0||o.x1+gap<r.x0||r.z1+gap<o.z0||o.z1+gap<r.z0)
 function rect(name,x,z,turn){
  const g=items[name].group,[w,d]=snug[name]||floorSizes[name]
  const square=Math.abs(Math.sin(2*turn))<.01,side=Math.abs(Math.sin(turn))>.5
  const hx=square?(side?d*g.scale.z:w*g.scale.x):Math.max(w,d),hz=square?(side?w*g.scale.x:d*g.scale.z):Math.max(w,d)
  return {name,x0:x-hx,x1:x+hx,z0:z-hz,z1:z+hz,hx,hz}
 }
 function place(name,walls){
  if(!inRoom(items[name]))return
  const g=items[name].group
  for(let tries=0;tries<90;tries++){
   let turn,x,z
   if(walls){
    const wall=walls[pick(walls.length)]
    turn={back:0,left:Math.PI/2,right:-Math.PI/2}[wall]
    const r=rect(name,0,0,turn)
    if(wall==='back'){z=-3.94+r.hz;x=rand(-5.28+inset+r.hx,5.55-inset-r.hx)}
    else{x=wall==='left'?-5.28+inset+r.hx:5.55-inset-r.hx;z=rand(-3.94+r.hz,4.25-r.hz)}
   }else{
    turn=name==='Chair'?pick(12)*Math.PI/6:pick(4)*Math.PI/2
    const r=rect(name,0,0,turn)
    x=rand(-5.28+inset+r.hx,5.55-inset-r.hx);z=rand(-3.94+r.hz,4.25-r.hz)
   }
   const r=rect(name,x,z,turn)
   if(taken.some(o=>overlaps(r,o)))continue
   if(r.z0<-2.6&&r.x1>doorway[0]&&r.x0<doorway[1])continue
   taken.push(r);g.position.set(x,0,z);g.rotation.y=turn
   return true
  }
  // No room left: optional pieces go back to storage. A keeper that can't fit fails the layout.
  if(!keepers.includes(name))stored.add(name)
  return false
 }
 const optional=['TV stand','Cabinet','Chair','Box','Stool','Palm','Slippers']
 const wanted=optional.filter(n=>!stored.has(n))
 let fits=false
 for(let attempt=0;attempt<20&&!fits;attempt++){
  for(const n of wanted)stored.delete(n)
  taken=[]
  door.position.x=rand(-5.26+inset+doorHalf,5.48-inset-doorHalf)
  doorway=[door.position.x-doorHalf-.2,door.position.x+doorHalf+.2]
  fits=place('Bed',['back','left'])&&place('Desk',['back','left'])
  for(const name of ['TV stand','Cabinet'])place(name,['back','left','right'])
  fits=fits&&place('Litter box')
  for(const name of ['Chair','Box','Stool','Palm','Slippers'])place(name)
 }
 // The cat takes open floor, or curls up on the bed when it prefers to or the floor is full.
 if(Math.random()<.3||!place('Cat')){
  perch={name:'Bed',x:0,z:1.27}
  items.Cat.style=poses.indexOf('Sleeping');look(items.Cat)
 }
 if(inRoom(items.Rug))items.Rug.group.position.set(rand(-3,3.4),0,rand(-2.2,2.4))
 // Back-wall decor avoids the door; the print also avoids tall furniture against the wall.
 const tall=taken.filter(r=>['Desk','TV stand','Cabinet'].includes(r.name)&&r.z0<-3.4).map(r=>[r.x0,r.x1])
 const wall=[[doorway[0]+.2,doorway[1]-.2]]
 function hang(name,half,low,high,avoid=[]){
  if(!inRoom(items[name]))return
  const g=items[name].group,h=half*g.scale.x
  for(let i=0;i<60;i++){
   const x=rand(-5.26+inset+h,5.48-inset-h)
   if([...wall,...avoid].some(([a,b])=>x+h+.15>a&&x-h-.15<b))continue
   wall.push([x-h,x+h]);g.position.x=x;g.position.y=rand(low,high)
   return
  }
  if(!keepers.includes(name))stored.add(name)
 }
 hang('Shelf',1.79,3.3,4)
 hang('Camera',.77,2.6,3.1,tall)
 hang('Print',.77,3,3.5,tall)
 // Side wall: window anywhere along it, clock clear of the window frame.
 const win=items.Window.group,clock=items.Clock.group
 win.position.z=rand(-2.28,2.52)
 if(inRoom(items.Clock)){
  const z=[...Array(40)].map(()=>rand(-3.2,3.4)).find(z=>Math.abs(z-win.position.z)>1.24*win.scale.x+.8)
  if(z===undefined)stored.add('Clock')
  else clock.position.set(clock.position.x,rand(2.4,3.6),z)
 }
 if(inRoom(items.Pendant))items.Pendant.group.position.set(rand(-4.2,4.2),items.Pendant.group.position.y,rand(-3,2.3))
 // Shelf props spread out along the board.
 const props=['Books','Vase','Plant'].filter(n=>inRoom(items[n])).sort(()=>Math.random()-.5),spots=[]
 for(const n of props){
  const g=items[n].group,r={Books:.32,Vase:.22,Plant:.2}[n]*g.scale.x
  const x=[...Array(40)].map(()=>rand(-1.45+r,1.45-r)).find(x=>spots.every(([o,or])=>Math.abs(x-o)>r+or+.12))
  if(x===undefined)stored.add(n)
  else{g.position.x=x;spots.push([x,r])}
 }
 for(const item of all)if(!item.parent&&item.kind!=='fixed'&&inRoom(item)&&item!==items.Cat)constrain(item)
}
$('shuffle').onclick=()=>{
 life.clean(false);remember();select(null)
 shuffleRoom()
 render();life.edit('Rug');refreshInventory()
}
const ray=new T.Raycaster()
function aim(e){
 ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera)
}
const clamp=T.MathUtils.clamp
const deskSizes={MacBook:[.74,.72],Monitor:[1.41,.4],Keyboard:[.8,.29],Mouse:[.15,.22],'Desk plant':[.33,.33],Glass:[.16,.16],Notebook:[.57,.28]}
const floorSizes={'Girl bed':[.9,1.8],'Kid bed':[.9,1.8],'Play tent':[1.15,1.05],'Toy chest':[.85,.55],'Rocking horse':[.45,.95],'Toy blocks':[.62,.55],Bathtub:[1.7,.84],Washer:[.76,.78],Sink:[1.13,.78],Washbasin:[.64,.56],Fridge:[.94,1],Stove:[1.12,.96],Sofa:[2.16,.96],'Coat rack':[.6,.6],'Shoe bench':[1.49,.56],Table:[1.57,1.66],Box:[.97,.89],'Litter box':[.68,.53],Slippers:[.78,.78],Cat:[.77,.97],Chair:[1.18,1.18],Bed:[1.62,3.12],Palm:[.65,.65],Rug:[2.06,2.06],Desk:[deskHalf,1.22],Stool:[.5,.45],Cabinet:[.54,.61],'TV stand':[1.48,1.08]}
function constrain(item){
 const {group,kind,name}=item,p=group.position
 if(kind==='prop'){
  if(item.parent==='Desk'){
   const [dx,dz]=deskSizes[name].map(v=>v*group.scale.x)
   p.x=clamp(p.x,-deskHalf+dx,deskHalf-dx)
   p.z=clamp(p.z,-1.22+dz,1.22-dz)
   return
  }
  const [w,d]={Desk:[deskHalf,1.22],Shelf:[1.45,.32],Cabinet:[.53,.6],'TV stand':[1.48,1.08]}[item.parent]
  if(item.parent==='TV stand'){
   const [x,z]=name==='Television'?[.845,.8]:name==='Console'?[.42,.49]:[.46,.27]
   const cos=Math.abs(Math.cos(group.rotation.y)),sin=Math.abs(Math.sin(group.rotation.y))
   const dx=Math.max(0,w-(x*cos+z*sin)*group.scale.x)
   const dz=Math.max(0,d-(z*cos+x*sin)*group.scale.z)
   p.x=clamp(p.x,-dx,dx);p.z=clamp(p.z,-dz,dz)
   return
  }
  const r={Books:.32,Vase:.22,Plant:.2,Lamp:.2,Glass:.14,Notebook:.34}[name]
  const margin=r*group.scale.x
  p.x=clamp(p.x,-w+margin,w-margin)
  const space=Math.max(0,d-Math.min(.25,margin))
  p.z=clamp(p.z,-space,space)
 }else if(kind==='pillow'){
  p.x=clamp(p.x,-.86,.86);p.z=clamp(p.z,-2.37,2.44)
 }else if(kind==='side'){p.x=-5.28+inset;p.z=clamp(p.z,-3.2,3.4);p.y=clamp(p.y,1,3.8)
 }else if(kind==='wall'||kind==='door'){
  p.x=clamp(p.x,-4.7+inset,4.7-inset)
  if(name==='Window'){p.x=-5.24+inset;p.z=clamp(p.z,-2.28,2.52)}
  if(name!=='Window')p.x=clamp(p.x,-5.26+inset+group.scale.x*(name==='Shelf'?1.79:name==='Door'?1.06:.77),5.48-inset-group.scale.x*(name==='Shelf'?1.79:name==='Door'?1.06:.77))
  if(name==='Shelf'){p.y=clamp(p.y,1.45,4.5);return}
  if(kind==='wall')p.y=clamp(p.y,1.35,name==='Window'?3.5:name==='Print'?3.7:3.15)
 }else if(kind==='ceiling'){
  p.x=clamp(p.x,-4.6+inset,4.6-inset);p.z=clamp(p.z,-3.25,2.6)
 }else if(kind==='floor'){
  const [w,d]=floorSizes[name]
  const sideways=Math.abs(Math.sin(group.rotation.y))>.5
  const half=sideways?w*group.scale.x:d*group.scale.z
  p.z=clamp(p.z,-3.94+half,4.25-half)
  const width=sideways?d*group.scale.z:w*group.scale.x
  p.x=clamp(p.x,-5.28+inset+width,5.55-inset-width)
 }
}
function showMenu(id){
 for(const button of [$('cameraMenu')]){
  const open=button.id===id
  $(button.getAttribute('aria-controls')).hidden=!open
  button.setAttribute('aria-expanded',open)
 }
}
for(const id of ['cameraMenu']){
 $(id).onclick=()=>showMenu($(id).getAttribute('aria-expanded')==='true'?null:id)
}
document.addEventListener('click',e=>{
 if(!e.target.closest('#cameraMenu'))showMenu(null)
 if(e.target.closest('nav')&&!e.target.closest('#inventory'))toggleInventory(false)
})
$('left').onclick=()=>orbit(yaw-30)
$('right').onclick=()=>orbit(yaw+30)
$('workView').onclick=()=>{deskView=true;closeView=false;orbit(0)}
$('home').onclick=()=>{deskView=false;closeView=false;orbit(0)}
$('closeView').onclick=()=>{deskView=false;closeView=!closeView;orbit(0)}
function visible(o){
 for(let node=o;node;node=node.parent)if(!node.visible)return false
 return true
}
canvas.onpointerdown=e=>{
 showMenu(null)
 toggleInventory(false)
 if(e.button!==0||drag)return
 aim(e)
 const hit=ray.intersectObjects(objects,false).find(h=>visible(h.object))
 const cover=life.mischief.cover(life.activity)
 const wrapped=cover&&['wrap','boxWalk','rugHide'].includes(life.activity)&&ray.intersectObject(cover,true).some(h=>visible(h.object)&&(!hit||h.distance<hit.distance))
 const lump=life.activity==='blanket'&&cover&&hit?.object.userData.item==='Quilt'&&hit.point.y>1.22
 if(!e.shiftKey&&(wrapped||lump)){
  drag={id:e.pointerId,orbit:true,x:e.clientX,y:e.clientY,yaw,clicked:items.Cat}
  canvas.setPointerCapture(e.pointerId)
  return
 }
 if(!hit||e.shiftKey||items[hit.object.userData.item].kind==='fixed'){
  drag={id:e.pointerId,orbit:true,x:e.clientX,y:e.clientY,yaw,clicked:hit?items[hit.object.userData.item]:null}
  canvas.setPointerCapture(e.pointerId)
  return
 }
 const item=mover(items[hit.object.userData.item])
 const wall=['wall','door'].includes(item.kind)
 const plane=new T.Plane().setFromNormalAndCoplanarPoint(item.kind==='side'||item.name==='Window'?new T.Vector3(1,0,0):wall?new T.Vector3(0,0,1):new T.Vector3(0,1,0),hit.point)
 drag={id:e.pointerId,item,clicked:items[hit.object.userData.item],plane,start:hit.point,initial:item.group.position.clone(),x:e.clientX,y:e.clientY,moved:false}
 if(item===items.Cat){
  drag.grip=hit.point.clone().sub(item.group.position)
  drag.plane.constant=-drag.grip.y
  drag.angle=item.group.rotation.y
 }
 canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const {item,plane,start,initial,x,y}=drag
 if(!drag.moved&&Math.hypot(e.clientX-x,e.clientY-y)<5)return
 if(drag.orbit){
  drag.moved=true;canvas.style.cursor='grabbing'
  orbit(drag.yaw+(e.clientX-x)*360/Math.max(650,innerWidth))
  return
 }
 aim(e)
 const point=ray.ray.intersectPlane(plane,new T.Vector3())
 if(!point)return
 if(!drag.moved){if(item===items.Cat)life.reset();life.rest();remember();drag.moved=true;canvas.style.cursor='grabbing';select(item)}
 if(item===items.Cat){
  const floorPoint=point.sub(drag.grip)
  const hit=ray.intersectObjects(objects,false).find(h=>visible(h.object)&&h.object.userData.item!=='Cat')
  const target=hit&&items[hit.object.userData.item]
  const surface=target&&(supports[target.name]?target.name:target.name==='TV stand'?'Television':target.parent)
  if(supports[surface])land(surface,hit.point)
  else land(null)
  if(!perch){
   item.group.rotation.y=drag.angle
   item.group.position.copy(floorPoint)
   constrain(item)
  }
  render()
  return
 }
 const parent=item.group.parent
 const delta=parent.worldToLocal(point).sub(parent.worldToLocal(start.clone()))
 item.group.position.copy(initial).add(delta)
 constrain(item);render()
}
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{
 if(!drag||drag.id!==e.pointerId)return
 if(!drag.moved){
  select(drag.clicked)
  if(drag.clicked===items.Cat)life.catchCat()
 }else if(drag.item){
  life.mischief.antics.moved(drag.item,drag.initial)
  life.edit(drag.item.name)
 }
 drag=null;canvas.style.cursor=''
}
addEventListener('keydown',e=>{
 if(document.body.dataset.mode!=='edit')return
 if(e.key==='Escape'){if(document.querySelector('.popup:not([hidden])'))showMenu(null);else if(!$('library').hidden)toggleInventory(false);else select(null)}
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo()}
})
let clockTimer
function tickClock(){
 clearTimeout(clockTimer)
 if(document.hidden)return
 updateClock()
 if(items.Clock.group.visible&&(!life||!inRoom(items.Cat)))renderer.render(scene,camera)
 clockTimer=setTimeout(tickClock,1000-Date.now()%1000)
}
items.Cat.style=poses.indexOf('Sleeping')
look(items.Cat)
perch={name:'Bed',x:0,z:1.27}
placeCat()
// Each preview uses the actual meshes in local coordinates, without room lighting.
const collections={
 Apartment:['Fridge','Stove','Sofa','Coat rack','Shoe bench','Table','Bathtub','Sink','Washbasin','Washer'],
 'Kids room':['Girl bed','Kid bed','Play tent','Toy chest','Rocking horse','Toy blocks'],
 Furniture:['Bed','Chair','Stool','Cabinet','Desk','Shelf','TV stand'],
 'Cozy touches':['Cigarette','Box','Litter box','Cat','Slippers','Rug','Quilt','Left pillow','Right pillow'],
 'Plants & lighting':['Palm','Plant','Desk plant','Lamp','Pendant','Glass'],
 'Desk & gaming':['Monitor','MacBook','Keyboard','Mouse','Notebook','Television','Console','Controller 1','Controller 2'],
 'Walls & decor':['Window','Curtains','Door','Clock','Print','Camera','Books','Vase']
}
const inventoryItems=Object.values(collections).flat().map(name=>items[name])
let filter=0
const previews=new Map()
function makePreviews(){
 life?.rest()
 const stage=new T.Scene(),key=new T.DirectionalLight(0xfff3e1,2.1)
 key.position.set(3,6,4)
 stage.add(key,new T.AmbientLight(0xfff4ff,1.65))
 const view=new T.OrthographicCamera(-1.5,1.5,1,-1,.01,60)
 const materials=new Map()
 const ratio=renderer.getPixelRatio()
 renderer.setPixelRatio(1)
 renderer.setSize(192,128,false)
 try{
  for(const item of inventoryItems){
   const model=new T.Group()
   for(const piece of item.pieces){
    if(!piece.visible)continue
    const copy=new T.Mesh(piece.geometry,piece.material)
    if(piece.material.isMeshLambertMaterial&&!piece.material.map){
     if(!materials.has(piece.material))materials.set(piece.material,new T.MeshLambertMaterial({color:piece.material.color,side:T.DoubleSide,flatShading:true}))
     copy.material=materials.get(piece.material)
    }
    copy.position.copy(piece.position);copy.quaternion.copy(piece.quaternion);copy.scale.copy(piece.scale)
    model.add(copy)
   }
   stage.add(model)
   const box=new T.Box3().setFromObject(model)
   model.position.sub(box.getCenter(new T.Vector3()))
   view.position.set(item.kind==='side'?12:5,8,item.kind==='side'?5:12)
   view.lookAt(0,0,0);view.updateMatrixWorld()
   const size=box.applyMatrix4(view.matrixWorldInverse).getSize(new T.Vector3())
   view.zoom=.9/Math.max(size.x/3,size.y/2,.01)
   view.updateProjectionMatrix()
   renderer.render(stage,view)
   previews.set(item.name,canvas.toDataURL())
   stage.remove(model)
  }
 }finally{
  materials.forEach(m=>m.dispose())
  renderer.setPixelRatio(ratio);draw()
 }
}
function toggleInventory(open){
 if(open!==$('library').hidden)return
 $('library').hidden=!open
 $('inventory').setAttribute('aria-expanded',open)
 if(open){
  life?.clearFrame()
  if(!previews.size)makePreviews()
  if(filter===2&&inventoryItems.every(inRoom)||filter===1&&!inventoryItems.some(inRoom))filter=0
  refreshInventory()
 }
}
function refreshInventory(){
 if($('library').hidden)return
 const count=inventoryItems.filter(inRoom).length
 $('count').textContent=count+' of '+inventoryItems.length+' in room'
 $('empty').disabled=!count
 const list=$('catalog'),scroll=list.scrollTop
 list.replaceChildren()
 Array.from($('filters').children).forEach((b,i)=>b.setAttribute('aria-pressed',filter===i))
 for(const [title,names] of Object.entries(collections)){
  const section=document.createElement('section')
  for(const name of names){
   const item=items[name],placed=inRoom(item)
   if(filter===1&&!placed||filter===2&&placed)continue
   const card=document.createElement('div'),button=document.createElement('button')
   card.className='tile'
   const parent=item.parent&&!inRoom(items[item.parent])?item.parent:null
   button.className=placed?'edit':'add'
   button.innerHTML='<img alt="" draggable="false" src="'+previews.get(name)+'">'+name+'<small>'+(placed?'Edit':parent?'+ With '+parent:'+ Place')+'</small>'
   button.setAttribute('aria-label',(placed?'Edit ':'Place ')+name)
   button.draggable=item.kind!=='attached'
   button.ondragstart=e=>{
    carrying=item
    e.dataTransfer.setData('text/plain',name)
    e.dataTransfer.effectAllowed='move'
    requestAnimationFrame(()=>{if(carrying)document.body.classList.add('carrying')})
   }
   button.onclick=()=>placeItem(item)
   card.append(button)
   if(placed){
    const stash=document.createElement('button')
    stash.className='stash';stash.textContent='−';stash.title='Put away '+name
    stash.setAttribute('aria-label',stash.title)
    stash.onclick=()=>putAway(item)
    card.append(stash)
   }
   section.append(card)
  }
  if(section.childElementCount){
   const h=document.createElement('h3');h.textContent=title;list.append(h,section)
  }
 }
 if(!list.childElementCount)list.innerHTML='<p>'+(count?'Everything is in the room. Use the minus button to put an item away.':'The room is empty. Choose Stored to place an item.')+'</p>'
 list.scrollTop=scroll
}
function putAway(item){
 remember()
 life.mischief.antics.emptied(item?.name)
 for(const entry of item?[item]:inventoryItems){
  if(inRoom(entry))life.mischief.shelved.add(entry.name)
  stored.add(entry.name)
 }
 if(perch&&!inRoom(items[perch.name])){
  perch=null
  items.Cat.group.position.copy(items.Rug.group.position)
 }
 select(selected&&inRoom(selected)?selected:null)
 render()
 life.edit(item?.name)
 refreshInventory()
}
let carrying=null
function finishCarry(){
 carrying=null
 document.body.classList.remove('carrying')
}
document.addEventListener('dragend',finishCarry)
canvas.ondragover=e=>{
 if(!carrying)return
 e.preventDefault()
 e.dataTransfer.dropEffect='move'
}
canvas.ondrop=e=>{
 if(!carrying)return
 e.preventDefault()
 const item=carrying
 finishCarry()
 placeItem(item,e)
}
function dropPosition(item,e){
 aim(e)
 if(item===items.Cat){
  const hit=ray.intersectObjects(objects,false).find(h=>visible(h.object)&&h.object.userData.item!=='Cat')
  if(hit){
   const target=items[hit.object.userData.item]
   const surface=supports[target.name]?target.name:target.parent
   if(supports[surface]){land(surface,hit.point);return}
  }
  perch=null
 }
 if(item.kind==='attached')return
 const group=item.group,point=group.getWorldPosition(new T.Vector3())
 const side=item.kind==='side'||item.name==='Window'
 const back=item.kind==='wall'||item.kind==='door'
 const normal=side?new T.Vector3(1,0,0):back?new T.Vector3(0,0,1):new T.Vector3(0,1,0)
 if(item.kind==='floor')point.y=0
 const plane=new T.Plane().setFromNormalAndCoplanarPoint(normal,point)
 if(!ray.ray.intersectPlane(plane,point))return
 group.parent.worldToLocal(point)
 if(side)group.position.set(group.position.x,point.y,point.z)
 else if(back)group.position.set(point.x,item.kind==='door'?0:point.y,group.position.z)
 else group.position.set(point.x,group.position.y,point.z)
 constrain(item)
}
function placeItem(item,drop){
 const root=item.parent?items[item.parent]:item
 const clearDesk=perch?.name==='Desk'&&inRoom(items.Cat)&&[items.Keyboard,items.Mouse].includes(item)
 const placing=drop||!inRoom(item)||clearDesk
 if(placing){
  remember()
  if(!inRoom(item))life.mischief.returned(item.name)
  stored.delete(root.name);stored.delete(item.name)
  if(clearDesk){perch=null;items.Cat.group.position.copy(items.Rug.group.position)}
 }
 if(drop)dropPosition(item,drop)
 toggleInventory(false)
 if(root.cutaway||deskView&&root!==items.Desk||!closeView&&Math.abs(yaw)>85){
  deskView=false;closeView=false;orbit(defaultYaw)
 }else render()
 select(item)
 if(placing&&item!==items.Cigarette)life.edit(item.name)
}
$('inventory').onclick=()=>toggleInventory($('library').hidden)
$('dismiss').onclick=()=>toggleInventory(false)
$('store').onclick=()=>putAway(selected)
$('empty').onclick=()=>{putAway(null);filter=2;refreshInventory()}
Array.from($('filters').children).forEach((b,i)=>b.onclick=()=>{
 filter=i;refreshInventory();$('catalog').scrollTop=0
})

const initial=snapshot()
restore(initial)
select(items.Stool)
addEventListener('resize',draw)
draw()
document.addEventListener('visibilitychange',tickClock)
tickClock()
life=createCatLife()
const night=createNight()
