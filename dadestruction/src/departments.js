import * as T from 'three'

export const ball=new T.DodecahedronGeometry(.54,0)
export const wheel=new T.CylinderGeometry(.5,.5,1,12).rotateX(Math.PI/2)
const halo=new T.TorusGeometry(.5,.021,6,32).rotateX(Math.PI/2)
const black='#111528',white='#fbfcff',gold='#ffc424'
const glow=color=>new T.MeshBasicMaterial({color})
const picture=map=>new T.MeshBasicMaterial({map})

// Original screen demos, painted once and shared across the wall.
function landscape(paint,index){
 return picture(paint(512,288,(g)=>{
  const palettes=[['#051649','#15eeb2','#bae7ff'],['#7f25ab','#ff5d42','#ffea42'],['#080827','#5b29d7','#ea75ff'],['#0065db','#55f4eb','#fffac4']]
  const [sky,water,sun]=palettes[index]
  const gradient=g.createLinearGradient(0,0,0,213)
  gradient.addColorStop(0,sky);gradient.addColorStop(1,water)
  g.fillStyle=gradient;g.fillRect(0,0,512,288)
  const circle=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
  for(let i=0;i<55;i++)circle(i*131%512,i*i*7%161,1.3,'#ffffff99')
  circle(323,119,index===2?89:61,sun)
  if(index===2){
   circle(301,107,78,'#5626b7')
   g.strokeStyle='#ffdf98';g.lineWidth=9;g.beginPath();g.ellipse(323,119,151,21,-.32,0,7);g.stroke()
  }
  if(index===0){
   for(let i=0;i<120;i++){
    g.fillStyle='rgba(100,255,185,.38)'
    g.fillRect(i*4,48+32*Math.sin(i*.07)+14*Math.cos(i*.11),4,38+26*Math.cos(i*.05))
   }
  }
  for(let j=0;j<3;j++){
   g.fillStyle=['#34318177','#162051aa','#071330'][j]
   g.beginPath();g.moveTo(0,237)
   for(let i=0;i<=18;i++)g.lineTo(i*31,124+j*28+Number(i>7&&i<14)*40+35*Math.sin(i*1.35+j*2+index))
   g.lineTo(512,240);g.fill()
  }
  g.fillStyle=water;g.fillRect(0,226,512,62)
  for(let i=0;i<58;i++){
   g.fillStyle=i%3?'#120e584d':sun
   g.fillRect(i%3?i*91%512:267+i*31%94,226+i*17%62,15+i%6*8,3)
  }
 }))
}

function toyBox(paint,p){
 return picture(paint(384,280,(g,text)=>{
  const rect=(c,...r)=>{g.fillStyle=c;g.fillRect(...r)}
  rect(p.color,0,0,384,280);rect('#bfeaff',10,57,364,194);rect('#72d580',10,210,364,41)
  text(p.name,192,28,44,white)
  if(p.kind==='castle'){
   for(const [x,y] of [[162,90],[81,123],[244,123]]){
    rect('#fc8abf',x,y,60,224-y)
    g.beginPath();g.moveTo(x-12,y);g.lineTo(x+30,y-40);g.lineTo(x+72,y);g.fillStyle='#982464';g.fill()
    rect('#6b3187',x+19,y+22,22,35)
   }
   rect('#622480',177,183,31,41)
  }else if(p.kind==='train'){
   rect('#dd3325',63,147,264,53);rect('#dd3325',201,94,80,80);rect(gold,191,87,102,16)
   rect(black,103,110,28,41);rect(white,216,113,47,31)
   for(let i=0;i<4;i++){g.fillStyle=black;g.beginPath();g.arc(100+i*61,204,24,0,7);g.fill()}
  }else{
   for(let i=0;i<3;i++)for(let j=0;j<3-i;j++){
    const x=51+95*j+i*47,y=179-i*48,c=['#f33b31','#1c70d8',gold][(i+j)%3]
    rect(c,x,y,92,46);rect(c,x+9,y-10,24,11);rect(c,x+57,y-10,24,11)
   }
  }
  text('★ ★ ★',192,265,22,gold)
 }))
}

export function department({level,L,span,products,paint,board,light,items,add}){
 const toys=level.type==='toys',tv=level.type==='tv'
 const category=toys?'TOYS':tv?'TV':'ELECTRONICS'
 const stock=products.filter(p=>p.category===category)
 const heights=toys?[.42,.97,1.52,2.07,2.62]:tv?[.64,1.62,2.60]:[.81,1.56,2.31]
 const materials=new Map()
 // Separate geometry batches even where two shapes share a colour.
 function shape(geo,c){
  const key=geo.uuid+c
  if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color:c,flatShading:true}))
  return materials.get(key)
 }
 const screens=toys?[]:[0,1,2,3].map(i=>landscape(paint,i))
 const tags=stock.map(p=>board(p.name+'  \u2066₪'+p.price+'\u2069',toys?gold:white,black,117))
 const art=toys?stock.map((p,i)=>i>=3?toyBox(paint,p):null):[]
 const cyan=glow('#4ff8ff'),pink=glow('#ff29ab')
 const palette=['#ff375e','#ffcb22','#22cdb4','#2f75fe','#b955ff']
 const title=board(toys?"TOYS R' NOW":tv?'TV ROOM':'ELECTRO STORE',toys?'#e62561':tv?'#251154':'#06374a',toys?gold:white)
 if(toys){
  add('#f8f5dc',0,-.085,0,12,.15,span)
  for(let n=-L-4;n<L+5;n++){
   for(let x=-2;x<=2;x++){
    const color=(x+n)%3===0?palette[Math.abs(n+2*x)%5]:'#fffbef'
    add(color,x,-.035,n,.98,.07,.98)
   }
  }
  add('#ffefe0',0,5.12,0,12,.18,span)
  for(let z=-L;z<=L;z+=5){
   const color=palette[(z+L)/5%5]
   add(color,0,4.57,z,5,.28,.38)
   for(const s of [-1,1]){
    add(color,s*1.91,3.71,z,.22,1.76,.38)
    add(light,s*1.27,4.38,z,1,.08,.34)
    for(let k=0;k<3;k++){
     const x=s*(1.43+k*.31)
     add(shape(ball,palette[((z+L)/5+k+(s+1))%5]),x,3.62+.25*(k%2),z+1,.52,.7,.53,0,ball)
     add(white,x,3.18,z+1,.012,.66,.012)
    }
   }
  }
 }else if(tv){
  add('#050619',0,-.075,0,10,.15,span)
  add('#08091c',0,4.95,0,10,.15,span)
  for(const s of [-1,1]){
   add(s>0?pink:cyan,s*1.81,.008,0,.034,.012,span)
   add(s>0?pink:cyan,s*1.86,4.18,0,.065,.065,span)
  }
  for(let z=-L;z<=L;z+=4){
   add('#202346',0,.006,z,4,.008,.024)
   add((z+L)%8?pink:cyan,0,4.48,z,4.45,.045,.06)
  }
  // Soft coloured pools under each bank of glass.
  for(const s of [-1,1]){
   const pool=picture(paint(256,16,g=>{
    const grad=g.createLinearGradient(0,0,256,0)
    grad.addColorStop(0,'#08091a');grad.addColorStop(1,s>0?'#681647':'#075073')
    g.fillStyle=grad;g.fillRect(0,0,256,16)
   }))
   add(pool,s*1.35,.001,0,1.42,.004,span,s>0?0:Math.PI)
  }
 }else{
  add('#c0cdd4',0,-.05,0,12,.09,span)
  for(let n=-L-4;n<=L+4;n+=2){
   for(const s of [-1,1])add('#e7f2f5',s*1.12,-.03,n,2.23,.06,1.987)
  }
  add('#426478',0,4.42,0,10,.15,span)
  for(let z=-L;z<=L;z+=4){
   add(light,0,3.89,z,2.67,1,2.67,0,halo)
   for(const s of [-1,1]){
    add(black,s*1.3,4.14,z,.025,.51,.025)
    add('#aed2d9',s*2.68,2,z,.35,4,.16)
   }
  }
 }
 const cracked=picture(paint(512,288,g=>{
  g.fillStyle='#101322';g.fillRect(0,0,512,288)
  g.strokeStyle='#bddafa';g.lineWidth=2
  for(let k=0;k<13;k++){
   g.beginPath();g.moveTo(257,137)
   for(let i=1;i<=8;i++){
    const angle=k*.485+.08*Math.sin(k+i)
    g.lineTo(257+42*i*Math.cos(angle),137+42*i*Math.sin(angle))
   }
   g.stroke()
  }
 }))
 for(const s of [-1,1]){
  const a=-s*Math.PI/2
  add(toys?'#e6e1d3':tv?'#05051a':'#daf1f5',s*2.72,2.28,0,.16,4.56,span)
  if(toys){
   for(let i=0;i<26;i++)add('#c3bcb2',s*2.62,i*.16,0,.02,.018,span)
   add('#ef2647',s*2.34,.08,0,.65,.16,span)
  }else if(tv){
   for(let z=-L;z<L;z+=4){
    add(screens[((z+L)/4+1+s)%4],s*2.36,3.72,z+2,3.94,1.31,.055,a)
   }
   add(s>0?pink:cyan,s*2.04,.085,0,.05,.05,span)
  }else{
   for(let z=-L;z<L;z+=4){
    add('#c18a57',s*2.33,.245,z+2,.61,.49,3.75)
    add(black,s*2.32,.44,z+2,.66,.12,3.86)
    add('#80acae',s*2.59,1.87,z+2,.09,2.62,3.8)
    add(title,s*2.32,3.02,z+2,2.4,.5,.05,a)
   }
  }
  for(const y of heights){
   if(!tv){
    const h=y-(toys?.257:.32)
    add(toys?white:'#d8a975',s*2.34,h,0,.68,toys?.057:.096,span)
    add(toys?'#265cd2':light,s*1.995,h,0,.023,.033,span)
   }
  }
  const spacing=toys?.625:tv?5/3:1
  for(let i=0;i<Math.round(level.length/spacing);i++){
   const z=L-(i+.5)*spacing
   for(let row=0;row<heights.length;row++){
    const y=heights[row]
    const k=toys?(i+row*2+1+s)%6:(i+row+1+s)%4
    const p=stock[k],parts=[]
    const fixtures=[]
    // Local x runs along the shelf and positive depth faces the aisle.
    function part(mat,x,v,d,w,h,depth,geo){
     const material=geo?shape(geo,mat):mat
     parts.push(add(material,s*(2.25-d),y+v,z+s*x,w,h,depth,a,geo))
    }
    function oval(c,x,v,d,w,h=w,depth=w){part(c,x,v,d,w,h,depth,ball)}
    function disc(c,x,v,d,r,depth){part(c,x,v,d,r,r,depth,wheel)}
    const c=p.color
    if(toys){
     if(k>=3){
      part(c,0,0,0,.595,.45,.32)
      part(art[k],0,0,.167,.584,.44,.018)
     }else if(k===0){
      part(c,0,-.06,0,.55,.15,.29)
      part('#399ded',-.02,.06,0,.31,.13,.25)
      part(c,-.02,.14,0,.34,.04,.26)
      part(gold,.21,-.045,.15,.085,.06,.018)
      for(const x of [-.165,.165]){
       disc(black,x,-.13,.117,.193,.13);disc(white,x,-.13,.188,.085,.02)
      }
     }else if(k===1){
      part(c,0,-.042,0,.24,.21,.19)
      part(gold,0,.14,0,.33,.174,.21);part(black,0,.14,.112,.27,.093,.02)
      for(const side of [-1,1]){
       part(c,side*.178,-.035,0,.072,.18,.14)
       part(black,side*.082,-.185,.03,.112,.09,.2)
       oval('#41eeff',side*.07,.14,.132,.043)
      }
     }else{
      oval(c,0,-.07,0,.32,.32,.27);oval(c,0,.10,0,.35,.29,.27)
      oval(p.accent,0,.07,.127,.17,.104,.066);oval(black,0,.097,.164,.05)
      for(const side of [-1,1]){
       oval(c,side*.133,.195,0,.13);oval(black,side*.078,.135,.127,.04)
       oval(p.accent,side*.116,-.17,.084,.125)
      }
     }
    }else if(tv){
     part('#111421',0,0,0,1.632,.943,.109)
     part(screens[k],0,.009,.059,1.57,.87,.019)
     part(light,0,-.451,.059,.065,.01,.012)
     part(tags[k],.579,-.361,.08,.34,.084,.016)
     fixtures.push(add(cracked,s*2.26,y,z,1.57,.87,.023,a))
    }else if(k===0){
     part(c,0,-.239,0,.8,.052,.47)
     part(black,0,-.207,.03,.68,.011,.21)
     part('#242839',0,.008,-.149,.8,.456,.039)
     part(screens[(i+row)%4],0,.008,-.124,.749,.404,.016)
    }else if(k===1){
     part(black,0,-.068,0,.616,.373,.221)
     part('#a4adb5',-.035,.14,0,.232,.084,.155)
     disc('#596977',-.024,-.068,.152,.334,.22)
     disc('#0e1532',-.024,-.068,.269,.24)
     disc('#2555a4',-.024,-.068,.276,.149,.018)
     oval(white,-.057,-.026,.286,.04)
     part('#f03933',.23,.064,.118,.073,.034,.02)
    }else if(k===2){
     part(white,0,-.231,0,.39,.059,.305)
     part(black,0,.025,0,.29,.525,.056)
     part(screens[3],0,.025,.032,.254,.481,.013)
     part(black,0,.245,.043,.091,.02,.008)
    }else{
     part(black,0,-.009,0,.382,.513,.281)
     for(const h of [.131,-.097]){
      disc(p.accent,0,h,.145,.207,.031);disc('#333645',0,h,.165,.163,.022)
      disc('#0a1221',0,h,.18,.078,.018)
     }
    }
    if(!tv)add(tags[k],s*1.979,y-(toys?.257:.32),z,toys?.31:.48,toys?.067:.099,.018,a)
    items.push({x:s*2.25,y,z,p,row,parts,fixtures})
   }
  }
 }
 return heights
}
