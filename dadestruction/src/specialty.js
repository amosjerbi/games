import * as T from 'three'
import {ball,wheel} from './departments'

// Upright cylinder and front-facing ring, all one unit across.
const drum=new T.CylinderGeometry(.5,.5,1,14)
const ring=new T.TorusGeometry(.34,.16,7,16)
const white='#fffaf0',black='#141027',gold='#ffc424'
const glow=color=>new T.MeshBasicMaterial({color})
const picture=map=>new T.MeshBasicMaterial({map})

const sprites={
 alien:['....##....','....##....','..######..','.########.','.##....##.','.##.##.##.','.########.','..##..##..','.##....##.'],
 rocket:['....#....','...###...','...#.#...','...###...','..#####..','.#######.','.##.#.##.','....#....'],
 skull:['..#####..','.#######.','.#..#..#.','.#..#..#.','.###.###.','..#####..','..#.#.#..'],
 cat:['.#.....#.','.##...##.','.#######.','.#.###.#.','.#######.','.###.###.','..#####..'],
 heart:['.##...##.','####.####','#########','#########','.#######.','..#####..','...###...','....#....'],
 star:['....#....','...###...','#########','.#######.','..#####..','.###.###.','.##...##.'],
 sword:['.......##','......###','.....###.','#...###..','##.###...','.####....','..###....','.##.##...','##...#...']
}
function pixels(g,name,x,y,size,color){
 g.fillStyle=color
 sprites[name].forEach((line,j)=>[...line].forEach((dot,i)=>{
  if(dot==='#')g.fillRect(x+i*size,y+j*size,size+.5,size+.5)
 }))
}

// Shared shelf builder. A stock entry draws itself around its own centre with
// x along the shelf, v upwards and d out into the aisle.
function toolkit({add}){
 const materials=new Map()
 function shape(geo,c){
  const key=geo.uuid+c
  if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color:c,flatShading:true}))
  return materials.get(key)
 }
 const put=(c,x,y,z,w,h,d,a,geo)=>add(geo?shape(geo,c):c,x,y,z,w,h,d,a,geo)
 function brush(s,y,z,parts){
  const a=-s*Math.PI/2
  const box=(c,x,v,d,w,h,depth,geo)=>parts.push(put(c,s*(2.25-d),y+v,z+s*x,w,h,depth,a,geo))
  return {
   box,
   oval:(c,x,v,d,w,h=w,depth=w)=>box(c,x,v,d,w,h,depth,ball),
   disc:(c,x,v,d,r,depth)=>box(c,x,v,d,r,r,depth,wheel),
   drum:(c,x,v,d,r,h)=>box(c,x,v,d,r,h,r,drum),
   ring:(c,x,v,d,r,depth=r)=>box(c,x,v,d,r,r,depth,ring)
  }
 }
 return {put,brush}
}

const bakes={
 challah(b,p){
  b.box('#8a5428',0,-.2,0,.6,.045,.36)
  for(let i=-2;i<=2;i++){
   const r=.27-.045*Math.abs(i)
   b.oval(p.color,i*.115,-.07,.03,r,r*.95,r)
   b.oval(p.accent,i*.115+.03,.02,.06,r*.62,r*.42,r*.62)
  }
 },
 baguette(b,p){
  b.box('#8f5a2b',0,-.12,0,.42,.21,.3)
  b.box('#c28a4b',0,-.03,0,.46,.045,.34)
  for(let i=0;i<4;i++){
   const x=-.135+i*.09,v=.08+.035*(i%2)
   b.oval(p.color,x,v,i%2*.08-.03,.1,.44,.1)
   b.oval(p.accent,x,v+.07,i%2*.08+.02,.045,.09,.04)
  }
 },
 cake(b,p){
  b.drum(white,0,-.205,0,.52,.03)
  b.drum(p.color,0,-.12,0,.44,.14)
  b.drum(white,0,-.035,0,.46,.04)
  b.drum(p.color,0,.045,0,.3,.13)
  b.drum(white,0,.12,0,.32,.04)
  b.oval('#d9152f',0,.18,0,.1)
  for(let i=0;i<5;i++){
   const t=(i-2)*.55
   b.oval(p.accent,.2*Math.sin(t),-.01,.2*Math.cos(t),.075)
  }
 },
 donuts(b,p){
  b.box('#fff0f6',0,-.205,0,.62,.04,.34)
  const glaze=[p.color,'#6b341d','#66d3ee']
  for(let i=0;i<3;i++){
   const x=(i-1)*.185,v=i===1?.05:-.065
   b.ring('#d99143',x,v,.03,.27,.3)
   b.ring(glaze[i],x,v,.056,.25,.3)
   for(const [u,w,c] of [[-.07,.05,white],[.075,.035,p.accent],[.01,-.09,white]])b.box(c,x+u,v+w,.12,.028,.012,.012)
  }
 },
 flour(b,p,art){
  b.box('#f6ead3',0,-.03,0,.38,.38,.25)
  b.oval('#f6ead3',0,-.03,0,.46,.4,.3)
  b.box('#e5d2ae',0,.185,0,.32,.06,.16)
  b.box('#c9302c',0,.155,0,.35,.024,.2)
  b.box(art.flour,0,-.035,.165,.27,.25,.012)
 },
 croissant(b,p){
  b.box('#8a5428',0,-.2,0,.6,.045,.36)
  for(let i=-3;i<=3;i++){
   const r=.25-.042*Math.abs(i)
   b.oval(i%2?p.accent:p.color,i*.082,-.06-.012*i*i+.05,.04+.013*i*i,r*.7,r,r)
  }
 }
}

export function bakery({level,L,span,products,paint,board,light,items,add}){
 const {put,brush}=toolkit({add})
 const stock=products.filter(p=>p.category==='BAKERY')
 const heights=[.5,1.09,1.68,2.27]
 const tags=stock.map(p=>board(p.name+'  \u2066₪'+p.price+'\u2069','#fff3da','#5b2c14',117))
 const art={flour:picture(paint(256,240,(g,text)=>{
  g.fillStyle='#f6ead3';g.fillRect(0,0,256,240)
  g.fillStyle='#c9302c';g.beginPath();g.arc(128,120,108,0,7);g.fill()
  g.fillStyle='#fff6e2';g.beginPath();g.arc(128,120,94,0,7);g.fill()
  text('קמח',128,112,92,'#c9302c');text('1 ק״ג',128,176,34,'#5b2c14')
 }))}
 const signs=[board('BAKERY','#6a2c12','#ffe3a1',112),board('FRESH BREAD','#6a2c12','#ffe3a1',104)]
 // Terracotta and cream floor under a timber ceiling.
 put('#8f4f33',0,-.09,0,12,.1,span)
 for(let n=-L-4;n<L+5;n++)for(let x=-2;x<=2;x++)put((x+n)%2?'#e39a6b':'#fff0d8',x,-.035,n,.985,.07,.985)
 put('#ffe7c4',0,4.9,0,12,.16,span)
 for(let z=-L-2;z<=L+4;z+=2.5)put('#8b5230',0,4.68,z,9,.26,.24)
 for(let z=-L+1;z<=L;z+=5){
  for(const s of [-1,1]){
   put('#4d2a1c',s*1.25,4.2,z,.03,.9,.03)
   put('#d2562b',s*1.25,3.74,z,.46,.2,.46,0,drum)
   add(light,s*1.25,3.62,z,.3,.05,.3)
  }
  // Giant iced doughnuts hang over the middle of the aisle.
  const k=Math.round((z+L)/5)
  if(k%2===0){
   put('#4d2a1c',0,4.45,z+2,.03,.5,.03)
   put('#dc9447',0,3.72,z+2,1.2,1.2,1.1,0,ring)
   put(['#ff77ad','#7a3c20','#5fd0ea'][k/2%3],0,3.72,z+2.09,1.12,1.12,1.05,0,ring)
   for(let i=0;i<9;i++){
    const t=i*.7
    put(['#ffffff','#ffd93b'][i%2],.38*Math.cos(t),3.72+.38*Math.sin(t),z+2.27,.1,.04,.03)
   }
  }
 }
 for(const s of [-1,1]){
  const a=-s*Math.PI/2
  put('#b9643d',s*2.75,2.2,0,.16,4.4,span)
  for(let i=0;i<18;i++)put('#a35331',s*2.66,.13+i*.25,0,.02,.02,span)
  put('#7a4526',s*2.36,.1,0,.68,.2,span)
  for(const y of heights){
   put('#c98b4e',s*2.34,y-.26,0,.7,.065,span)
   put('#ffe0a0',s*1.985,y-.26,0,.02,.03,span)
  }
  // Scalloped awning.
  let n=0
  for(let z=-L-3;z<L+3;z+=.5){
   const c=n++%2?'#fff6e6':s<0?'#d9412f':'#e87f1e'
   put(c,s*2.32,3.02,z+.25,.62,.32,.5)
   put(c,s*2.0,2.86,z+.25,.5,.26,.04,a,wheel)
  }
  for(let z=-L+2.5;z<L;z+=5)add(signs[(Math.round((z+L)/5)+(s>0?1:0))%2],s*2.2,3.46,z,2.5,.5,.05,a)
  const spacing=.7
  for(let i=0;i<Math.floor(level.length/spacing);i++){
   const z=L-(i+.5)*spacing
   heights.forEach((y,row)=>{
    const k=(i+row*2+(s>0?3:0)+Math.floor(i/6))%6,p=stock[k],parts=[]
    bakes[p.kind](brush(s,y,z,parts),p,art)
    add(tags[k],s*1.97,y-.26,z,.4,.085,.018,a)
    items.push({x:s*2.25,y,z,p,row,parts})
   })
  }
 }
 return heights
}

// Two-handled gamepad resting in front of a console.
function pad(b,color){
 b.box(color,0,-.19,.15,.28,.1,.06)
 for(const s of [-1,1]){
  b.disc(color,s*.11,-.195,.155,.135,.066)
  b.oval(color,s*.155,-.255,.15,.09,.16,.075)
 }
}
function diamond(b,colors,x=.11,v=-.2,d=.2){
 [[0,.032],[.032,0],[0,-.032],[-.032,0]].forEach(([i,j],k)=>b.disc(colors[k],x+i,v+j,d,.032,.016))
}

function cabinet(b,color,accent,screen,marquee){
 b.box(color,0,-.02,-.04,.38,.6,.26)
 b.box(black,0,.09,.095,.32,.25,.012)
 b.box(screen,0,.09,.103,.27,.21,.012)
 b.box(marquee,0,.25,.1,.38,.1,.05)
 b.box(accent,0,-.075,.15,.38,.05,.16)
 b.box(black,-.09,-.025,.16,.018,.07,.018);b.oval('#ff3355',-.09,.02,.16,.06)
 b.disc('#49f2ff',.05,-.075,.235,.04,.016);b.disc('#ffe13a',.115,-.075,.235,.04,.016)
 b.box(black,0,-.21,.095,.14,.11,.012)
}

// Tiered cartridge rack: each row back stands a step higher, so every label shows.
function rack(columns,rows,draw){
 const pitch=.76/columns
 for(let j=rows-1;j>=0;j--)for(let i=0;i<columns;i++){
  draw((i-(columns-1)/2)*pitch,-.13+j*.36/rows,.2-j*.4/rows,pitch,i+j*columns,j)
 }
}
const shells=['#ffd22e','#ff5a3c','#35d0b0','#ff6fb5','#3b6cf0','#f5f1e6','#7be04a','#ff9a2e']

const collectables={
 cartGrey(b,p,art){
  rack(2,4,(x,v,d,w,n,j)=>{
   b.box(p.color,x,v,d,w*.94,.34,.055)
   b.box(art.labels[(n*3)%8],x,v+.05,d+.03,w*.68,.17,.01)
   if(!j){b.box('#77788a',x,v-.095,d+.03,w*.5,.016,.01);for(const s of [-1,1])b.box('#77788a',x+s*w*.4,v-.05,d+.03,.014,.2,.01)}
  })
 },
 cartBlack(b,p,art){
  rack(3,4,(x,v,d,w,n,j)=>{
   b.box(p.color,x,v-.01,d,w*.92,.32,.055)
   b.box(art.labels[(n*5+1)%8],x,v+.035,d+.03,w*.74,.21,.01)
   if(!j)b.disc('#c9cbe0',x,v-.115,d+.028,.05,.012)
  })
 },
 cartColor(b,p,art){
  rack(3,5,(x,v,d,w,n)=>{
   b.box(shells[(n*3+(n>>2))%8],x,v-.02,d,w*.95,.3,.05)
   b.box(art.labels[(n*3+2)%8],x,v+.02,d+.028,w*.78,.17,.01)
  })
 },
 cartTall(b,p,art){
  rack(3,3,(x,v,d,w,n,j)=>{
   b.box(p.color,x,v+.02,d,w*.93,.4,.06)
   b.box(art.labels[(n*3+4)%8],x+w*.1,v+.05,d+.033,w*.42,.27,.01)
   if(!j)for(let k=0;k<4;k++)b.box('#6c6b76',x-w*.29,v+.15-k*.035,d+.033,w*.2,.012,.01)
  })
 },
 cartSpines(b,p){
  // Two shelves of cartridges filed spine-out.
  for(let row=0;row<2;row++){
   const v=-.17+row*.29,d=.1-row*.14
   for(let i=0;i<10;i++){
    const x=(i-4.5)*.075
    b.box(p.color,x,v,d,.066,.27,.24)
    b.box(shells[(i*5+row*3)%8],x,v+.025,d+.122,.036,.17,.008)
   }
  }
 },
 // Consoles stand upright, so the lid and buttons face the aisle.
 ps1(b,p){
  const dark='#a3a2aa'
  b.box(p.color,0,.08,-.05,.6,.42,.13)
  b.disc(dark,0,.115,.018,.34,.02);b.disc(p.color,0,.115,.028,.31,.02);b.disc(dark,0,.115,.038,.08,.012)
  b.disc(dark,-.235,-.06,.02,.09,.03);b.disc('#35c46a',-.235,-.06,.036,.03,.012)
  b.disc(dark,.235,-.06,.02,.09,.03)
  for(const s of [-1,1]){
   b.box('#4a4952',s*.095,-.095,.018,.13,.028,.014)
   for(let i=0;i<3;i++)b.box(dark,s*.25,.2-i*.035,.018,.06,.012,.012)
  }
  pad(b,p.color)
  b.box('#4a4952',-.1,-.2,.2,.07,.022,.012);b.box('#4a4952',-.1,-.2,.2,.022,.07,.012)
  diamond(b,['#35c49a','#f0506a','#5a8df0','#e58ad0'])
 },
 megadrive(b,p){
  b.box(p.color,0,.07,-.05,.64,.4,.12)
  b.box('#2c2c36',0,.235,-.02,.64,.07,.09)
  b.disc('#3d3d49',-.06,.07,.014,.38,.03);b.disc(p.color,-.06,.07,.026,.33,.03)
  b.box('#32323d',-.06,.09,.045,.24,.045,.012)
  b.box('#e9e9f0',-.06,.0,.045,.17,.022,.012)
  b.box('#e0263a',.22,.15,.014,.12,.028,.014)
  b.box('#e9e9f0',.22,.08,.014,.045,.075,.03);b.box('#7d7d8a',.22,-.02,.014,.075,.045,.03)
  b.box('#17171f',-.06,.31,-.06,.27,.12,.05);b.box('#e0263a',-.06,.315,-.032,.2,.07,.01)
  b.oval('#22222b',0,-.2,.15,.36,.15,.09)
  for(const s of [-1,1])b.oval('#22222b',s*.13,-.225,.15,.16,.17,.1)
  b.disc('#4b4b58',-.12,-.2,.2,.09,.014)
  b.box('#e9e9f0',-.12,-.2,.21,.05,.016,.01);b.box('#e9e9f0',-.12,-.2,.21,.016,.05,.01)
  for(let i=0;i<3;i++)b.disc('#c9c9d4',.07+i*.052,-.225+i*.018,.2,.04,.02)
 },
 snes(b,p){
  b.box(p.color,0,.07,-.05,.56,.42,.13)
  b.box('#b9b8c6',0,.12,.018,.34,.24,.03)
  b.box('#77748a',0,.13,.036,.26,.045,.012)
  for(const s of [-1,1]){
   b.box(p.accent,s*.225,.1,.026,.055,.12,.035)
   b.box('#77748a',s*.12,-.09,.018,.17,.05,.014)
  }
  b.box('#8d8b9c',0,.3,-.05,.3,.13,.06);b.box('#ffce35',0,.305,-.016,.21,.08,.01)
  b.box(p.color,0,-.21,.15,.26,.12,.055)
  for(const s of [-1,1])b.disc(p.color,s*.14,-.21,.15,.18,.058)
  b.box('#3b3947',-.14,-.21,.185,.08,.026,.012);b.box('#3b3947',-.14,-.21,.185,.026,.08,.012)
  for(const x of [-.03,.03])b.box('#77748a',x,-.22,.184,.035,.013,.01)
  diamond(b,['#3a6fe8','#e8364a','#f2c62b','#2fae5c'],.14,-.21,.186)
 },
 n64(b,p){
  b.box(p.color,0,.09,-.05,.48,.32,.13)
  for(const s of [-1,1]){
   b.oval(p.color,s*.235,.05,-.04,.17,.38,.16)
   b.box('#1d1e26',s*.13,.02,.018,.035,.06,.03)
  }
  b.oval('#51535f',0,.17,.005,.36,.16,.08)
  b.box('#1d1e26',0,-.035,.018,.4,.05,.014)
  for(let i=0;i<4;i++)b.disc('#8b8d99',(i-1.5)*.095,-.035,.028,.034,.014)
  b.box('#a9abb8',0,.29,-.04,.28,.15,.07);b.box('#27a35a',0,.3,0,.2,.09,.01)
  // Three-pronged pad.
  const grey='#c3c4cd'
  b.oval(grey,0,-.18,.14,.42,.14,.09)
  for(const x of [-.15,0,.15])b.oval(grey,x,-.245,.14,.09,.17,.09)
  b.disc('#55575f',0,-.22,.19,.05,.03)
  b.box('#55575f',-.14,-.17,.186,.07,.022,.012);b.box('#55575f',-.14,-.17,.186,.022,.07,.012)
  b.disc('#e8364a',0,-.155,.187,.03,.014)
  b.disc('#2f68e0',.085,-.2,.187,.04,.014);b.disc('#2fae5c',.055,-.165,.187,.034,.014)
  for(const [x,v] of [[0,.03],[0,-.03],[.03,0],[-.03,0]])b.disc('#ffcf2b',.155+x,-.165+v,.186,.028,.016)
 },
 nes(b,p){
  b.box(p.color,0,.15,-.05,.6,.24,.14)
  b.box('#6d6b74',0,-.035,-.055,.57,.14,.13)
  b.box('#1f1e26',.13,.15,.024,.03,.24,.012)
  b.box('#aeaab0',-.1,.12,.024,.36,.13,.014);b.box('#8a868e',-.1,.065,.034,.36,.018,.012)
  b.box('#e0263a',-.1,.215,.024,.17,.025,.012)
  for(const x of [-.21,-.12])b.box('#d5d2d6',x,-.02,.014,.07,.034,.02)
  b.box('#ff3b3b',-.262,-.02,.014,.018,.018,.014)
  for(const x of [.1,.2])b.box('#1f1e26',x,-.035,.014,.065,.08,.014)
  b.box(p.color,0,-.21,.14,.4,.165,.05);b.box('#1f1e26',0,-.22,.168,.37,.115,.012)
  b.box(p.color,-.125,-.22,.177,.075,.025,.01);b.box(p.color,-.125,-.22,.177,.025,.075,.01)
  b.box('#8a868e',-.01,-.225,.176,.1,.04,.01)
  for(const x of [.085,.145])b.disc('#e0263a',x,-.225,.178,.047,.016)
 },
 gameboy(b,p,art){
  b.box('#2b2545',0,-.29,-.02,.34,.05,.24)
  b.box(p.color,0,.02,0,.38,.6,.1)
  b.box('#a9a7a0',0,.302,.0,.38,.012,.104)
  b.box('#5d5f70',0,.145,.052,.33,.255,.012)
  b.box('#a02a62',0,.257,.06,.28,.008,.006);b.box('#e02a3c',-.137,.16,.06,.016,.016,.008)
  b.box(art.lcd,.012,.14,.06,.225,.195,.01)
  b.box(black,-.1,-.075,.056,.115,.038,.022);b.box(black,-.1,-.075,.056,.038,.115,.022)
  b.disc(p.accent,.065,-.095,.058,.066,.024);b.disc(p.accent,.135,-.06,.058,.066,.024)
  for(const x of [-.045,.03])b.box('#85838a',x,-.185,.054,.055,.016,.012)
  for(let i=0;i<4;i++)b.box('#8f8d88',.075+i*.026,-.225+i*.012,.052,.01,.06,.008)
 },
 gamegear(b,p,art){
  b.box('#2b2545',0,-.29,-.02,.4,.05,.24)
  b.box(p.color,0,-.04,0,.46,.42,.11)
  for(const s of [-1,1])b.oval(p.color,s*.225,-.04,0,.2,.42,.115)
  b.box('#4a4b5c',0,.0,.057,.34,.3,.012)
  b.box(art.gear,0,.015,.066,.265,.215,.01)
  ;['#e8364a','#2fae5c','#3a7bf0'].forEach((c,i)=>b.box(c,-.05+i*.05,-.122,.066,.045,.016,.008))
  b.disc('#4a4b5c',-.24,-.02,.056,.12,.016)
  b.box('#15151c',-.24,-.02,.068,.085,.026,.014);b.box('#15151c',-.24,-.02,.068,.026,.085,.014)
  b.disc('#7b7d90',.225,-.06,.06,.052,.022);b.disc('#7b7d90',.268,-.01,.06,.052,.022)
  b.box(p.accent,.24,.09,.058,.06,.022,.014)
  for(let i=0;i<3;i++)b.box('#15151c',-.24,-.12-i*.025,.056,.07,.009,.008)
 },
 arcade(b,p,art){cabinet(b,p.color,p.accent,art.play,art.marquee)},
 gold(b,p,art){
  b.disc(art.halo,0,.02,-.2,.74,.02)
  cabinet(b,'#ffbf1f','#fff0a0',art.jackpot,art.goldMarquee)
 },
 racer(b,p,art){
  b.box(p.color,0,.08,-.1,.42,.4,.16)
  b.box(black,0,.07,-.015,.38,.28,.012);b.box(art.road,0,.07,-.006,.34,.24,.012)
  b.box(art.raceMarquee,0,.255,.0,.44,.1,.06)
  b.box(p.color,0,-.21,.02,.42,.2,.34)
  b.box(p.accent,0,-.105,.08,.42,.025,.2)
  b.ring('#20202b',0,-.05,.15,.19,.13);b.box('#20202b',0,-.05,.15,.17,.026,.02);b.disc('#ff3355',0,-.05,.165,.05,.02)
  for(const s of [-1,1])b.box(p.accent,s*.15,-.22,.195,.05,.13,.012)
  b.box('#20202b',-.03,-.25,.195,.05,.07,.02);b.box('#ff3355',.04,-.25,.195,.05,.07,.02)
 },
 pinball(b,p,art){
  for(const s of [-1,1])for(const d of [-.12,.17])b.box('#c9c9d8',s*.16,-.235,d,.03,.16,.03)
  // Stepped playfield rising towards the backbox.
  for(let i=0;i<4;i++){
   const d=.18-i*.095,v=-.125+i*.035
   b.box(p.color,0,v,d,.4,.13,.096)
   b.box('#123a7a',0,v+.068,d,.34,.012,.096)
  }
  b.disc('#e9e9f5',.17,-.13,.235,.045,.03)
  b.box('#ffffff',-.06,-.045,.2,.09,.02,.02);b.box('#ffffff',.06,-.045,.2,.09,.02,.02)
  for(const [x,v,d,c] of [[-.08,.0,.08,'#ff3f7d'],[.09,.0,.08,'#ffe13a'],[0,.04,-.01,'#41e0ff']]){b.drum(c,x,v,d,.08,.05);b.drum('#ffffff',x,v+.03,d,.05,.014)}
  b.oval('#f4f6ff',.1,-.02,.15,.045)
  b.box(p.color,0,.17,-.15,.44,.28,.09)
  b.box(art.pinball,0,.17,-.1,.4,.24,.012)
 },
 claw(b,p,art){
  b.box(p.color,0,-.2,0,.42,.2,.32)
  b.box(art.clawMarquee,0,.27,.02,.44,.09,.33)
  b.box('#bfeaff',0,.06,-.14,.4,.33,.02)
  for(const s of [-1,1])for(const d of [-.14,.145])b.box(p.accent,s*.195,.06,d,.03,.33,.03)
  b.box('#c9c9d8',.03,.18,.02,.016,.1,.016);b.box('#8b8ba0',.03,.13,.02,.09,.03,.06)
  for(const s of [-1,1])b.box('#8b8ba0',.03+s*.04,.095,.02,.016,.06,.03)
  ;['#ff5c8a','#ffd93b','#5fe08a','#6aa8ff','#ff9a3c','#c58bff'].forEach((c,i)=>b.oval(c,-.13+i%3*.125,-.055+.035*(i>2),i>2?-.06:.07,.13))
  b.box(black,.1,-.2,.163,.14,.12,.012)
  b.box(p.accent,-.09,-.13,.17,.18,.03,.07);b.box(black,-.12,-.095,.18,.016,.05,.016);b.oval('#ff3355',-.12,-.06,.18,.05);b.disc('#5fff9a',-.05,-.13,.21,.03,.014)
 },
 games(b,p,art){
  for(let i=0;i<3;i++){
   const x=(i-1)*.2,d=i===1?.07:-.04
   b.box(['#28c7ff','#ff4c86','#8be32b'][i],x,-.06,d,.27,.42,.07)
   b.box(art.covers[i],x,-.06,d+.04,.25,.39,.012)
  }
 }
}

const consoles=new Set(['ps1','megadrive','snes','n64','nes','gameboy','gamegear'])
// The frame is a fixture and stays behind; the returned panes shatter.
function cabinetGlass(brush,s,y,z,glass,fixtures){
 const frame=brush(s,y,z,fixtures),panes=[],pane=brush(s,y,z,panes)
 for(const side of [-1,1]){
  for(const d of [-.24,.25])frame.box('#d5d9ee',side*.382,.0,d,.024,.68,.024)
  frame.box('#d5d9ee',0,side*.332,.25,.76,.022,.024)
  pane.box(glass.side,side*.382,0,0,.008,.64,.47)
 }
 pane.box(glass.front,0,0,.25,.74,.64,.008)
 return panes
}

export function arcade({level,L,span,products,paint,board,light,items,add}){
 const {put,brush}=toolkit({add})
 const all=products.filter(p=>p.category==='GAMES')
 const carts=all.filter(p=>p.kind.startsWith('cart'))
 const stock=all.filter(p=>p.kind!=='gold'&&!carts.includes(p)),treasure=all.find(p=>p.kind==='gold')
 const heights=[.66,1.42,2.18]
 const tag=(p,bg,ink)=>board(p.name+'  \u2066₪'+p.price.toLocaleString('en-US')+'\u2069',bg,ink,112)
 const tags=new Map(all.map(p=>[p,p===treasure?tag(p,gold,'#3a1500'):tag(p,'#fff',black)]))
 const scene=(sky,ground,hero,ink)=>picture(paint(256,256,g=>{
  g.fillStyle=sky;g.fillRect(0,0,256,256)
  for(let i=0;i<26;i++){g.fillStyle='#ffffff99';g.fillRect(i*73%256,i*i*11%150,5,5)}
  g.fillStyle=ground;for(let i=0;i<8;i++)g.fillRect(i*32,196+(i*5%3)*12,32,70)
  pixels(g,hero,50,52,17,ink)
 }))
 const art={
  covers:[scene('#1b1464','#ff4c86','sword','#7df3ff'),scene('#7b1fa2','#2de2a6','alien','#ffe13a'),scene('#043c5c','#ff8a1c','heart','#ff4568')],
  labels:[['#ff7a1a','#7a1f0a','rocket','#fff3c4'],['#2a7de8','#2fbf4f','star','#ffe13a'],['#12122b','#e8263f','skull','#ffffff'],['#ffe13a','#e8263f','cat','#3a1a6e'],
   ['#ff5aa5','#7a1fd0','heart','#ffffff'],['#19c2b0','#0b4a6e','sword','#fff6d8'],['#5b2bd6','#ff9a2e','alien','#9dff5a'],['#f7f3e8','#2a7de8','rocket','#e8263f']].map(c=>scene(...c)),
  play:scene('#07122e','#1fd07a','alien','#5dff8d'),
  lcd:scene('#9bbc2f','#5f7f1f','alien','#1f3d12'),
  gear:scene('#2f8dff','#2fbf4f','star','#ffe13a'),
  marquee:board('PLAY','#ff2d78','#fff36b',130),
  jackpot:scene('#5a1500','#ffb21c','star','#fff3a8'),
  goldMarquee:board('JACKPOT','#8a2a00','#ffe98a',120),
  raceMarquee:board('TURBO','#0b1d5c','#ffe13a',130),
  clawMarquee:board('GRAB IT','#7a1fd0','#fff36b',120),
  pinball:scene('#3a0f6e','#ff2d78','heart','#ffe13a'),
  road:picture(paint(256,192,g=>{
   g.fillStyle='#ff8a4c';g.fillRect(0,0,256,96);g.fillStyle='#ffe13a';g.beginPath();g.arc(128,92,40,0,7);g.fill()
   g.fillStyle='#2fae5c';g.fillRect(0,92,256,100)
   g.fillStyle='#3a3b4d';g.beginPath();g.moveTo(112,92);g.lineTo(144,92);g.lineTo(250,192);g.lineTo(6,192);g.fill()
   g.fillStyle='#fff';for(const [y,w,h] of [[100,4,10],[120,7,16],[148,11,26]])g.fillRect(128-w/2,y,w,h)
   g.fillStyle='#e8263f';g.fillRect(140,142,58,26);g.fillRect(150,128,38,16);g.fillStyle='#15151c';g.fillRect(142,166,14,12);g.fillRect(182,166,14,12)
  })),
  halo:'#fff3a8'
 }
 // Faint tint with diagonal glare, so the panes read as glass at speed.
 const glare=paint(256,224,g=>{
  g.clearRect(0,0,256,224)
  g.fillStyle='rgba(160,225,255,.13)';g.fillRect(0,0,256,224)
  for(const [x,w,a] of [[70,34,.42],[118,12,.34],[196,20,.24]]){
   g.fillStyle='rgba(255,255,255,'+a+')'
   g.beginPath();g.moveTo(x,0);g.lineTo(x+w,0);g.lineTo(x+w-80,224);g.lineTo(x-80,224);g.fill()
  }
 })
 const glass={
  front:new T.MeshBasicMaterial({map:glare,transparent:true,depthWrite:false}),
  side:new T.MeshBasicMaterial({color:'#a9e4ff',transparent:true,opacity:.2,depthWrite:false})
 }
 const lime=glow('#a6ff3d'),pink=glow('#ff3f9e'),blue=glow('#41d9ff'),yellow=glow('#ffe13a')
 const neon=[lime,pink,blue,yellow]
 // Loud arcade carpet, painted once and repeated.
 const carpet=picture(paint(512,512,g=>{
  g.fillStyle='#24135c';g.fillRect(0,0,512,512)
  const colors=['#ff3f9e','#41d9ff','#ffe13a','#a6ff3d','#8d5bff']
  g.lineWidth=9;g.lineCap='round'
  for(let i=0;i<20;i++){
   const x=40+i*197%432,y=40+i*311%432,c=colors[i%5]
   g.save();g.translate(x,y);g.rotate(i*1.7);g.globalAlpha=.72
   g.strokeStyle=g.fillStyle=c;g.beginPath()
   if(i%4===0){g.moveTo(-26,0);g.lineTo(-9,-15);g.lineTo(9,15);g.lineTo(26,0);g.stroke()}
   else if(i%4===1){g.moveTo(0,-19);g.lineTo(18,14);g.lineTo(-18,14);g.closePath();g.stroke()}
   else if(i%4===2){g.arc(0,0,15,0,7);g.stroke()}
   else g.fillRect(-11,-11,22,22)
   g.restore()
  }
 }))
 put('#160b3b',0,-.1,0,12,.1,span)
 for(let z=-L-5;z<L+6;z+=2)for(let x=-1;x<=1;x++)add(carpet,x*2,-.03,z,2,.06,2)
 put('#1a0f45',0,4.95,0,12,.15,span)
 // Voxel sprites float along the ceiling between neon hoops.
 const names=['alien','heart','star','sword']
 for(let z=-L+3,k=0;z<L;z+=6,k++){
  const lines=sprites[names[k%4]],size=.105,mat=neon[(k+1)%4]
  lines.forEach((line,j)=>[...line].forEach((dot,i)=>{
   if(dot==='#')add(mat,(i-(line.length-1)/2)*size,4.32-j*size,z,size*.93,size*.93,.16)
  }))
  add(neon[k%4],0,4.78,z+3,5,.06,.07)
  for(const s of [-1,1])add(neon[k%4],s*2.02,3.98,z+3,.06,1.6,.07)
 }
 const banners=[board('RETRO GAME','#ff2d78','#fff36b',100),board('MINI ARCADES','#3b22b5','#7df3ff',92),board('CARTRIDGES','#0a7f8f','#f5ff8a',100)]
 for(const s of [-1,1]){
  const a=-s*Math.PI/2
  put('#2c1a70',s*2.75,2.4,0,.16,4.8,span)
  put('#190d42',s*2.36,.13,0,.68,.26,span)
  add(s<0?pink:blue,s*2.0,.27,0,.03,.035,span)
  put('#3a2391',s*2.4,3.08,0,.6,.6,span)
  add(s<0?blue:pink,s*2.08,2.77,0,.03,.035,span)
  heights.forEach((y,row)=>{
   put('#4a30ad',s*2.34,y-.355,0,.7,.07,span)
   add(neon[(row+(s>0?1:0))%4],s*1.985,y-.325,0,.02,.022,span)
  })
  for(let z=-L+2,k=s>0?1:0;z<L;z+=4,k++)add(banners[k%3],s*2.07,3.08,z,2.7,.5,.04,a)
  const spacing=.8
  for(let i=0;i<Math.floor(level.length/spacing);i++){
   const z=L-(i+.5)*spacing
   heights.forEach((y,row)=>{
    // One golden cabinet per side every dozen spots, on a changing shelf.
    const rare=i%12===(s>0?9:4)&&row===(Math.floor(i/12)+(s>0?1:0))%3
    // Alternate bays of cartridge racks with consoles and machines.
    const bay=Math.floor(i/3),wall=(bay+row+(s>0?1:0))%2===0
    const pick=wall?carts[(bay+row*2+(s>0?2:0))%carts.length]
     :stock[(i+row*5+(s>0?6:0)+Math.floor(i/stock.length)*3)%stock.length]
    const p=rare?treasure:pick,parts=[]
    const cased=rare||(consoles.has(p.kind)&&(bay*7+row*3+(s>0?1:0))%5<3)
    collectables[p.kind](brush(s,y,z,parts),p,art)
    const fixtures=[]
    add(tags.get(p),s*1.965,y-.37,z,.52,.095,.018,a)
    items.push({x:s*2.25,y,z,p,row,parts,glass:cased&&cabinetGlass(brush,s,y,z,glass,fixtures),fixtures})
   })
  }
 }
 return heights
}

// Coffee shop stock: beans, mugs, tins, capsules, moka pots and machines.
function mug(b,x,v,d,color){
 b.drum(color,x,v,d,.15,.17)
 b.drum('#4a2614',x,v+.087,d,.12,.008)
 b.ring(color,x+.09,v,d,.1,.06)
}
const brews={
 beans(b,p){
  b.box(p.color,0,-.04,0,.34,.38,.2)
  b.oval(p.color,0,-.09,0,.44,.3,.26)
  b.box('#2f170d',0,.18,0,.36,.07,.12)
  b.box(p.accent,0,-.04,.125,.26,.17,.016)
  b.oval('#4a2614',0,-.04,.14,.09,.13,.03);b.box(p.accent,0,-.04,.158,.012,.11,.006)
  for(const [x,d] of [[-.24,.08],[.23,.12],[.27,-.02]])b.oval('#4a2614',x,-.21,d,.07,.05,.05)
 },
 mugs(b,p){
  b.box('#c98b4e',0,-.215,0,.62,.035,.3)
  mug(b,-.2,-.11,.02,p.color);mug(b,.11,-.11,-.02,white)
  mug(b,-.04,.075,0,p.accent)
  b.box('#c98b4e',-.04,-.016,0,.3,.016,.2)
 },
 tin(b,p){
  for(const [x,d] of [[-.14,.02],[.15,-.02]]){
   b.drum('#cfd4dc',x,-.215,d,.26,.035);b.drum(p.color,x,-.055,d,.25,.3)
   b.drum(p.accent,x,-.055,d,.257,.11);b.drum('#cfd4dc',x,.11,d,.26,.035)
   b.disc('#4a2614',x,-.055,d+.13,.08,.012)
  }
 },
 capsules(b,p){
  b.box(p.color,-.09,-.02,-.05,.38,.42,.16)
  b.box(p.accent,-.09,.08,.034,.3,.1,.012)
  const foil=['#e8a838','#c8262c','#2fa8a0','#8a4fd0']
  for(let i=0;i<4;i++)b.disc(foil[i],-.21+i*.08,-.09,.036,.065,.02)
  for(let i=0;i<5;i++){
   const x=.17+(i%2)*.1,v=-.19+Math.floor(i/2)*.085
   b.drum(foil[(i+1)%4],x,v,.07,.085,.07)
  }
 },
 moka(b,p){
  b.drum(p.color,0,-.14,0,.3,.18)
  b.drum(p.accent,0,-.035,0,.22,.04)
  b.drum(p.color,0,.07,0,.27,.18)
  b.oval(p.color,0,.17,0,.24,.09,.24);b.oval(p.accent,0,.235,0,.08)
  b.box(p.accent,.19,.09,0,.12,.045,.05);b.box(p.accent,.23,.02,0,.045,.17,.05)
  b.box(p.color,-.16,.12,0,.08,.04,.06)
  mug(b,-.26,-.15,.08,'#e2483d')
 },
 espresso(b,p){
  b.box('#2a2c34',0,-.205,.04,.54,.06,.34)
  b.box(p.color,0,.01,-.09,.5,.4,.16)
  b.box(p.color,0,.17,.03,.52,.14,.3)
  b.box(p.accent,0,.25,.03,.54,.025,.32)
  for(const s of [-1,1])b.disc(white,s*.16,.17,.19,.085,.02)
  b.disc('#22242c',0,.17,.19,.05,.03)
  b.drum(p.accent,0,.075,.08,.14,.055)
  b.box('#22242c',0,.055,.19,.05,.035,.14)
  mug(b,0,-.12,.08,white)
  b.box(p.accent,.22,0,.06,.022,.18,.022)
 }
}

export function coffee({level,L,span,products,paint,board,light,items,add}){
 const {put,brush}=toolkit({add})
 const stock=products.filter(p=>p.category==='COFFEE')
 const heights=[.5,1.09,1.68,2.27]
 const tags=stock.map(p=>board(p.name+'  \u2066₪'+p.price+'\u2069','#f3e2c4','#3a1f12',117))
 const signs=[board('COFFEE SHOP','#2f170d','#ffd9a0',104),board('FRESH ROAST','#14594a','#fff1d6',104)]
 // Dark roast floorboards under a warm ceiling.
 put('#3a2114',0,-.09,0,12,.1,span)
 for(let x=-4;x<=4;x++)for(let n=-L-4;n<L+5;n+=2)put((x+Math.round(n/2))%2?'#8a5533':'#9c643d',x*.55,-.035,n+(x%2)*.5,.53,.07,1.97)
 put('#e9d3b0',0,4.9,0,12,.16,span)
 for(let z=-L-2;z<=L+4;z+=2.5)put('#4a2a1a',0,4.68,z,9,.24,.22)
 for(let z=-L+1;z<=L;z+=5){
  for(const s of [-1,1]){
   put('#22140c',s*1.25,4.25,z,.03,.8,.03)
   put('#14594a',s*1.25,3.8,z,.5,.24,.5,0,drum)
   add(light,s*1.25,3.66,z,.3,.05,.3)
  }
  // Giant steaming cups hang over the middle of the aisle.
  if(Math.round((z+L)/5)%2===0){
   const c=['#e2483d','#f3e2c4','#2fa8a0'][Math.round((z+L)/10)%3]
   put('#22140c',0,4.55,z+2,.03,.6,.03)
   put(c,0,3.6,z+2,.9,.8,.9,0,drum)
   put('#4a2614',0,4.01,z+2,.76,.03,.76,0,drum)
   put(c,.52,3.6,z+2,.62,.62,.6,0,ring)
   put(white,0,3.16,z+2,1.25,.08,1.25,0,drum)
   for(let i=0;i<3;i++)put(white,(i-1)*.18,4.2+.07*(i%2),z+2,.09,.22,.06,0,ball)
  }
 }
 for(const s of [-1,1]){
  const a=-s*Math.PI/2
  put('#6b3f27',s*2.75,2.2,0,.16,4.4,span)
  for(let z=-L-3;z<L+3;z+=.8)put('#57321f',s*2.66,2.2,z,.02,4.4,.03)
  put('#2f170d',s*2.36,.1,0,.68,.2,span)
  for(const y of heights){
   put('#c98b4e',s*2.34,y-.26,0,.7,.065,span)
   put('#ffd9a0',s*1.985,y-.26,0,.02,.03,span)
  }
  put('#14594a',s*2.32,2.95,0,.62,.22,span)
  for(let z=-L+2.5;z<L;z+=5)add(signs[(Math.round((z+L)/5)+(s>0?1:0))%2],s*2.2,3.46,z,2.5,.5,.05,a)
  const spacing=.7
  for(let i=0;i<Math.floor(level.length/spacing);i++){
   const z=L-(i+.5)*spacing
   heights.forEach((y,row)=>{
    const k=(i+row*2+(s>0?3:0)+Math.floor(i/6))%6,p=stock[k],parts=[]
    brews[p.kind](brush(s,y,z,parts),p)
    add(tags[k],s*1.97,y-.26,z,.4,.085,.018,a)
    items.push({x:s*2.25,y,z,p,row,parts})
   })
  }
 }
 return heights
}

// Sugar Rush: nothing but white sugar. A coloured band tells the packs apart.
const sweets={
 sack(b,p){
  for(const x of [-.15,.15]){
   b.box(white,x,-.04,0,.27,.38,.2);b.box('#eef1f6',x,.175,0,.25,.06,.11)
   b.box(p.accent,x,-.05,.105,.25,.13,.012);b.box(white,x,-.05,.114,.13,.05,.008)
  }
 },
 cubes(b,p){
  b.box(white,-.06,-.1,0,.46,.26,.26);b.box(p.accent,-.06,-.1,.136,.46,.08,.012)
  for(const [x,v] of [[-.14,.07],[-.02,.07],[.1,.07],[-.08,.17],[.04,.17],[.26,-.19],[.25,-.09]])b.box(white,x,v,.04,.095,.085,.095)
 },
 big(b,p){
  b.box(white,0,-.04,0,.48,.38,.26);b.oval(white,0,-.07,0,.6,.34,.3)
  b.box('#e7ebf2',0,.19,0,.26,.09,.13);b.box(p.accent,0,.15,0,.3,.028,.17)
  b.box(p.accent,0,-.05,.162,.3,.16,.012);b.box(white,0,-.05,.172,.18,.06,.008)
 },
 icing(b,p){
  b.drum(white,-.12,-.07,0,.3,.33);b.drum(p.accent,-.12,-.07,0,.307,.12);b.drum(p.accent,-.12,.11,0,.31,.03)
  b.drum(white,.19,-.13,.02,.22,.21);b.drum(p.accent,.19,-.13,.02,.227,.07)
  b.oval(white,.02,-.2,.13,.16,.08,.12)
 },
 sachets(b,p){
  b.box(p.accent,0,-.16,0,.5,.14,.28)
  for(let i=0;i<6;i++){
   const x=-.19+i*.076,v=-.02+(i%2)*.04
   b.box(white,x,v,(i%3-1)*.04,.064,.24,.03);b.box(p.accent,x,v+.03,(i%3-1)*.04+.018,.064,.04,.008)
  }
 },
 stack(b,p){
  for(const [x,v] of [[-.16,-.15],[.16,-.15],[0,.04]]){
   b.box(white,x,v,0,.3,.17,.22);b.box(p.accent,x,v,.116,.3,.05,.012)
  }
  b.box(white,0,.18,0,.18,.11,.18)
 }
}

export function sugar({level,L,span,products,paint,board,light,items,add}){
 const {put,brush}=toolkit({add})
 const stock=products.filter(p=>p.category==='SUGAR')
 const heights=[.5,1.09,1.68,2.27]
 const tags=stock.map(p=>board(p.name+'  \u2066₪'+p.price+'\u2069','#2f6fd6','#ffffff',117))
 const signs=[board('SUGAR RUSH','#e2338a','#ffffff',112),board('PURE WHITE','#2f6fd6','#ffffff',104)]
 put('#3d6aa8',0,-.09,0,12,.1,span)
 for(let n=-L-4;n<L+5;n++)for(let x=-2;x<=2;x++)put((x+n)%2?'#4f7fbe':'#6f9ad2',x,-.035,n,.985,.07,.985)
 put('#a9c6ea',0,4.9,0,12,.16,span)
 for(let z=-L+1;z<=L;z+=5){
  for(const s of [-1,1])add(light,s*1.25,4.78,z,.7,.06,1.6)
  // Giant sugar cubes tumble overhead.
  const k=Math.round((z+L)/5)
  for(let i=0;i<3;i++)put(white,(i-1)*.85,3.95+((k+i)%2)*.34,z+2+i*.3,.42,.42,.42,(k+i)*.6)
 }
 for(const s of [-1,1]){
  const a=-s*Math.PI/2
  put('#7fb0e0',s*2.75,2.2,0,.16,4.4,span)
  put('#5b8fc9',s*2.36,.1,0,.68,.2,span)
  for(const y of heights){
   put('#4f86c6',s*2.34,y-.26,0,.7,.065,span)
   put('#ff5fae',s*1.985,y-.26,0,.02,.03,span)
  }
  put('#e2338a',s*2.32,2.95,0,.62,.2,span)
  for(let z=-L+2.5;z<L;z+=5)add(signs[(Math.round((z+L)/5)+(s>0?1:0))%2],s*2.2,3.46,z,2.5,.5,.05,a)
  const spacing=.7
  for(let i=0;i<Math.floor(level.length/spacing);i++){
   const z=L-(i+.5)*spacing
   heights.forEach((y,row)=>{
    const k=(i+row*2+(s>0?3:0)+Math.floor(i/6))%6,p=stock[k],parts=[]
    sweets[p.kind](brush(s,y,z,parts),p)
    add(tags[k],s*1.97,y-.26,z,.4,.085,.018,a)
    items.push({x:s*2.25,y,z,p,row,parts})
   })
  }
 }
 return heights
}
