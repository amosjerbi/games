import * as T from 'three'
import {ball} from './departments'

// Shopfront behind the front-facing camera at the start of each aisle.
export function entrance({z,level,paint,board,box}){
 const dark=level.type==='tv'||level.type==='games'
 const wall=dark?'#3a2f6b':'#f4e7d3',trim=dark?'#251d4d':'#d9c4a5',metal='#4a566b'
 const street=new T.MeshBasicMaterial({fog:false,map:paint(1024,560,g=>{
  const rect=(c,...r)=>{g.fillStyle=c;g.fillRect(...r)}
  const disc=(c,x,y,r)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
  const sky=g.createLinearGradient(0,0,0,360)
  sky.addColorStop(0,'#58bdf5');sky.addColorStop(1,'#e2f6ff')
  rect(sky,0,0,1024,560)
  disc('#fff3b0',805,92,48)
  for(const [x,y] of [[190,90],[560,62]])for(const [i,r] of [[-42,24],[0,36],[42,26]])disc('#ffffff',x+i,y,r)
  // Low blocks across the road.
  for(const [x,y,w,c] of [[0,190,170,'#f6d9b0'],[170,140,150,'#f2b98f'],[320,215,190,'#fbe7c4'],[510,165,150,'#e9c9a4'],[660,205,190,'#f8d2a6'],[850,150,174,'#f3e0c2']]){
   rect(c,x,y,w,240)
   for(let i=18;i<w-24;i+=42)for(let j=22;j<330-y;j+=46)rect('#7fb4cf',x+i,y+j,22,26)
  }
  for(const x of [90,415,745,960]){rect('#8a5a35',x-7,290,14,85);disc('#3fa34d',x,272,46);disc('#5cbf5f',x-15,256,28)}
  rect('#dcd6c8',0,366,1024,30);rect('#6d7484',0,396,1024,82);rect('#e8dfcd',0,478,1024,82)
  for(let x=20;x<1024;x+=130)rect('#f6f3e4',x,432,66,8)
  for(const [x,c] of [[120,'#ffb52e'],[700,'#2fb39a']]){
   rect(c,x,392,190,42);rect(c,x+38,358,108,38);rect('#d8f3ff',x+48,366,40,28);rect('#d8f3ff',x+96,366,40,28)
   disc('#232735',x+42,436,19);disc('#232735',x+148,436,19)
  }
 })})
 const pane=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(256,384,g=>{
  g.fillStyle='rgba(190,235,255,.24)';g.fillRect(0,0,256,384)
  for(const [x,w,a] of [[120,46,.38],[190,16,.3]]){
   g.fillStyle='rgba(255,255,255,'+a+')'
   g.beginPath();g.moveTo(x,0);g.lineTo(x+w,0);g.lineTo(x+w-120,384);g.lineTo(x-120,384);g.fill()
  }
 })})
 const leaf=new T.MeshStandardMaterial({color:'#3fae58',flatShading:true})
 const half=2.7,top=3.1
 box(street,0,1.7,z+.95,9.6,3.8,.04)
 box('#e8dfcd',0,-.03,z+.5,9,.05,1)
 // Plain walls around the doorway.
 for(const s of [-1,1]){
  box(wall,s*(half+3),2.4,z,6,4.9,.24)
  box(trim,s*(half+3),.14,z-.13,6,.28,.05)
 }
 box(wall,0,top+1.2,z,half*2,2.3,.24)
 // Door frame, fixed side panes and leaves slid halfway open.
 for(const s of [-1,1]){
  box(metal,s*half,top/2,z-.05,.14,top,.3)
  box(pane,s*2.02,top/2,z,1.3,top-.1,.02)
  const x=s*1.62
  box(pane,x,top/2,z-.09,1.2,top-.16,.02)
  for(const i of [-1,1])box(metal,x+i*.6,top/2,z-.09,.06,top-.1,.05)
  box(metal,x,.06,z-.09,1.2,.12,.05)
  box('#ffdf32',x,1.12,z-.105,.34,.1,.015)
 }
 box(metal,0,top,z-.07,half*2+.14,.16,.34)
 box('#1c2233',0,top+.0,z-.25,.36,.09,.04)
 box(board('יציאה','#15284c','#ffdf32',138),0,top+.62,z-.17,4.4,.86,.1)
 box('#4b5568',0,.012,z-1.15,2.9,.024,1.5)
 box('#69758c',0,.02,z-1.15,2.6,.024,1.2)
 for(const s of [-1,1]){
  box('#c56a3c',s*3.2,.27,z-.5,.46,.54,.46)
  for(const [x,y,r] of [[0,.86,.74],[-.2,.7,.5],[.2,.72,.52],[.04,1.2,.5]])box(leaf,s*3.2+x,y,z-.5,r,r,r,0,ball)
 }
 // Nested trolleys on one side, a stack of baskets on the other.
 for(let i=0;i<3;i++){
  const x=4.15+i*.34
  for(const d of [-.27,.27]){
   box('#c4cedb',x,.62,z-.8+d,.84,.34,.025);box('#8995a8',x,.28,z-.8+d,.7,.04,.04)
   for(const e of [-.3,.3])box('#232735',x+e,.09,z-.8+d,.14,.16,.06)
  }
  box('#c4cedb',x+.41,.62,z-.8,.025,.34,.56);box('#aab6c6',x,.47,z-.8,.8,.03,.54)
  box('#ff9f1c',x-.46,.88,z-.8,.07,.07,.62)
 }
 for(let i=0;i<5;i++){
  box('#ff9f1c',-4.4,.1+i*.13,z-.7,.72,.1,.5);box('#ffc46b',-4.4,.155+i*.13,z-.7,.78,.025,.56)
 }
}
