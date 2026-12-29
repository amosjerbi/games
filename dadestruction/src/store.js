import * as T from 'three'
import {department} from './departments'
import {bakery,arcade,coffee,sugar} from './specialty'
import {entrance} from './entrance'
import {pick} from './stock'
import products from './products.json'
import {config} from './config'
const W=config.aisleHalfWidth
const cube=new T.BoxGeometry(),matrix=new T.Matrix4()
function paint(w,h,draw){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 const g=c.getContext('2d')
 g.direction='rtl';g.textAlign='center';g.textBaseline='middle'
 draw(g,(s,x,y,size,color,max=w*.94)=>{
  g.font='900 '+size+'px Rubik, Arial, sans-serif'
  g.fillStyle=color;g.fillText(s,x,y,max)
 })
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
function label(p){
 return paint(256,384,(g,text)=>{
  g.fillStyle=p.color;g.fillRect(0,0,256,384)
  g.fillStyle=p.accent
  for(let i=0;i<16;i++){
   g.save();g.translate(128,228);g.rotate(i*Math.PI/8)
   g.beginPath();g.moveTo(0,0);g.lineTo(-19,155);g.lineTo(19,155);g.fill();g.restore()
  }
  const oval=(x,y,w,h,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,7);g.fill()}
  if(p.category==='DAIRY'){
   oval(128,360,200,132,'white')
   oval(128,217,56,62,'white')
   text(p.name==='חלב'?'3%':'טרי',128,221,52,p.color)
   text('מהמשק',128,323,34,p.color)
  }else if(p.category==='CEREAL'){
   oval(128,259,93,62,'#193054');oval(128,249,94,62,'white')
   oval(128,231,94,39,'#ffecd1')
   for(let i=0;i<22;i++){
    let x=128+Math.sin(i*4)*71,y=212+Math.cos(i*7)*25
    oval(x,y,16,12,'#a64611');oval(x,y-5,16,12,'#ffb825');oval(x,y-5,7,5,'#a64611')
   }
   text('דגני בוקר',128,350,30,'white')
  }
  g.translate(128,92);g.rotate(-.12)
  g.font='900 62px Rubik,Arial';g.lineWidth=14;g.lineJoin='round';g.strokeStyle='#152555'
  g.strokeText(p.name,0,0,224);text(p.name,0,0,62,'white',224)
 })
}
// full leaves every shelf stocked, for the title screen.
export function store(scene,level,{full=false}={}){
 const L=level.length/2, span=level.length+12
 const group=new T.Group()
 scene.add(group)
 const batches=new Map(),items=[],geometries=new Map()
 scene.background.set(level.fog)
 scene.fog.color.set(level.fog)
 scene.fog.density={tv:.045,games:.05}[level.type]||.064
 let heights=Array.from({length:5},(_,row)=>.48+.49*row)
 function box(material,x,y,z,w,h,d,angle=0,geometry=cube){
  geometries.set(material,geometry)
  if(!batches.has(material))batches.set(material,[])
  const list=batches.get(material)
  const index=list.length
  list.push(new T.Matrix4().makeRotationY(angle).scale(new T.Vector3(w,h,d)).setPosition(x,y,z))
  return index
 }
 function finish(){
  for(const [key,list] of batches){
   const mat=typeof key==='string'?new T.MeshStandardMaterial({color:key}):key
   const mesh=new T.InstancedMesh(geometries.get(key),mat,list.length)
   list.forEach((m,i)=>mesh.setMatrixAt(i,m))
   mesh.frustumCulled=false
   group.add(mesh);list.mesh=mesh
  }
 }
 function board(text,bg,fg='white',size=108){
  return new T.MeshBasicMaterial({map:paint(768,160,(g,write)=>{
   g.fillStyle=bg;g.fillRect(0,0,768,160);write(text,384,81,size,fg)
  })})
 }
 const silver='#acbbc7',white='#f9fcff',navy='#122549'
 const light=new T.MeshBasicMaterial({color:0xffffff})
 if(level.type==='food'){
 box('#9f9183',0,-.07,0,13,.1,span)
 for(let i=-7;i<=7;i++)for(let j=-Math.ceil(span/1.6);j<=Math.ceil(span/1.6);j++)
  box((i+j+Math.floor(j/25))%2?'#f9e7ce':'#ffefd7',i*.8,-.04,j*.8,.789,.08,.789)
 box('#d6dae2',0,4.74,0,14,.16,span)
 for(let i=-6;i<=6;i++)box(silver,i,4.64,0,.018,.04,span)
 for(let j=-L-5;j<=L+5;j++)box(silver,0,4.64,j,13,.04,.018)
 for(let x of [-1.45,1.45])for(let z=-L-5;z<L+5;z+=2.5){
  box(silver,x,4.52,z,.48,.2,2.32);box(light,x,4.41,z,.39,.04,2.22)
 }
 for(const s of [-1,1]){
  const index=s===1?1:0,angle=-s*Math.PI/2,theme=level.colors[index]
  const category=level.categories[index]
  const sign=board(category,theme)
  const slim=category==='DAIRY'
  box(navy,s*(W+.81),2,0,.18,4,2*L)
  box(theme,s*(W+.31),3.03,0,.7,.55,2*L)
  box(white,s*(W+.31),2.735,0,.75,.06,2*L)
  box(silver,s*(W+.4),.12,0,.88,.24,2*L)
  for(let z=-L+2;z<=L-2;z+=4)box(sign,s*(W-.05),3.03,z,2.6,.54,.02,angle)
  for(let z=-L;z<=L;z+=2)box(silver,s*(W+.61),1.52,z,.23,2.6,.055)
  const packs=products.filter(p=>p.category===category).map(p=>{
   const side=new T.MeshStandardMaterial({color:p.color})
   const front=new T.MeshStandardMaterial({map:label(p)})
   const tag=board('\u2066₪'+p.price.toFixed(2)+'\u2069', '#ffe035','#151828',140)
   return {mat:[side,side,side,side,front,side],p,tag}
  })
  for(let row=0;row<5;row++){
   const y=.24+row*.49
   box(white,s*(W+.37),y,0,.86,.065,2*L)
   box(silver,s*(W-.069),y-.024,0,.018,.023,2*L)
   for(let i=0;i<6*L;i++){
    const z=(i+.5)/3-L,{mat,p,tag}=packs[(Math.floor(i/5)+row*3+Math.floor(i/15))%4]
    const h=slim?.37:.414,x=s*(W+.155)
    const id=box(mat,x,y+.034+h/2,z,slim?.245:.312,h,.26,angle)
    items.push({row,x,y:y+.034+h/2,z,p,id,list:batches.get(mat)})
    if(i%5===2)box(tag,s*(W-.084),y,z,.34,.082,.016,angle)
   }
  }
 }
 }else{
  heights=({bakery,coffee,sugar,games:arcade}[level.type]||department)({level,L,span,products,paint,board,light,items,
   add(material,...args){
    const id=box(material,...args)
    return {list:batches.get(material),id}
   }
  })
 }
 entrance({z:L+5.2,level,paint,board,box})
 const goal=board('FINISH','#162341','#ffdf32',126)
 box(goal,0,3.07,-L,3.45,.72,.14)
 for(const s of [-1,1])box(navy,s*1.93,1.72,-L,.22,3.44,.24)
 for(let i=0;i<20;i++)for(let j=0;j<3;j++){
  box((i+j)%2?navy:white,(i-9.5)*.2,.012,-L+j*.2,.2,.02,.2)
  if(j<2)box((i+j)%2?navy:white,(i-9.5)*.2,3.54+j*.2,-L,.2,.2,.2)
 }
 box(level.fog,0,2.35,-L-5,13,4.7,.2)
 box(board('DADESTRUCTION','#15284c','#ffdb27',88),0,2.2,-L-4.86,4,.87,.05)
 finish()
 function dispose(){
  scene.remove(group)
  const materials=new Set()
  for(const mesh of group.children){
   mesh.dispose()
   for(const mat of [mesh.material].flat())materials.add(mat)
  }
  for(const mat of materials){mat.map?.dispose();mat.dispose()}
 }
 function hide({list,id}){
  list.mesh.setMatrixAt(id,matrix.makeScale(0,0,0))
  list.mesh.instanceMatrix.needsUpdate=true
 }
 function show(item,on){
  for(const part of [...(item.parts||[item]),...(item.glass||[])]){
   const {list,id}=part
   list.mesh.setMatrixAt(id,on?list[id]:matrix.makeScale(0,0,0))
   list.mesh.instanceMatrix.needsUpdate=true
  }
  item.broken=!on
 }
 // Thin the shelves so the player has to hunt. Removed products never reach the
 // columns, so nothing can hit them or count them as broken.
 const stocked=full?items:pick(items,L,heights.length)
 if(!full){
  const kept=new Set(stocked)
  for(const item of items){
   if(kept.has(item))continue
   // Fixtures go too: glass case frames, and the cracked screen behind a TV.
   for(const part of [...(item.parts||[item]),...(item.glass||[]),...(item.fixtures||[])])hide(part)
  }
 }
 const columns=Array.from({length:level.length*3},()=>[])
 for(const item of stocked)columns[Math.floor((L-item.z)*3)].push(item)
 return {columns,dispose,show,heights}
}
