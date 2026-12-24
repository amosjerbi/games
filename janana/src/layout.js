// Keep the highest scoring partial arrangements at each search depth.
// Each side of the entry aisle is a separate furnishing zone.
const plans={
 Hallway:['Shoe bench','Coat rack','Cabinet','Palm','Box','Slippers','Litter box'],
 'Kitchen & living':['Fridge','Stove','Sink','Table','Sofa','TV stand','Chair','Palm','Cabinet'],
 Bedroom:['Bed','Desk','Stool','Cabinet','Slippers'],
 Bathroom:['Bathtub','Washbasin','Washer','Cabinet','Litter box','Stool','Slippers'],
 'Kids room':['Girl bed','Kid bed','Cabinet','Play tent','Toy chest','Rocking horse','Toy blocks']
}
// Half-widths are pulled in by this much on each side. Negative values make a room wider.
const roomInsets={Bathroom:1.8,'Kitchen & living':-2.9}
// Rooms with a set arrangement: x, z and quarter turns. Each plan may be mirrored and nudged a little.
const setPlans={
 'Kitchen & living':{
  // Kitchen on one side of the door, sofa and TV on the other.
  Fridge:[-7.12,-2.74,0],Stove:[-4.95,-2.78,0],Sink:[-2.62,-2.96,0],Table:[-4.7,.85,0,.2],Cabinet:[-7.4,2.7,1],
  Sofa:[4.35,-2.72,0,.15],'TV stand':[6.95,1.2,-1,.3],Chair:[2.3,2.55,1,.15],Palm:[7.35,-2.95,0]
 },
 'Kids room':{
  'Girl bed':[-4.1,-1.85,0],'Kid bed':[4.15,-1.85,0],Cabinet:[2.45,-3.1,0],'Play tent':[-3.85,2.2,0,.2],
  'Toy chest':[4.55,1.1,-1,.15],'Rocking horse':[3.55,3,-.5,.1],'Toy blocks':[1.5,1.2,0,.15]
 }
}
function setPlan(room){
 const flip=Math.random()<.5?-1:1,nudge=(d=0)=>(Math.random()*2-1)*d
 return Object.entries(setPlans[room]).map(([name,[x,z,turn,loose]])=>({name,x:flip*(x+nudge(loose)),z:z+nudge(loose),turn:flip*turn}))
}
const roomInset=n=>roomInsets[n]||0
function planRoom(room){
 const k=roomInset(room)
 const layouts=[{score:0,placed:[]}]
 const random=a=>a[Math.floor(Math.random()*a.length)]
 let beam=layouts
 const ready=setPlans[room]&&setPlan(room)
 for(const name of ready?[]:plans[room]){
  const [w,d]=floorSizes[name],next=[]
  for(const {placed,score} of beam){
   const anchor=placed.find(p=>p.name==='Desk')
   for(const side of [-1,1])for(const turn of [0,-side,2]){
    const dx=turn%2?d:w,dz=turn%2?w:d
    if(dx>2.16)continue
    for(const depth of [0,.23,.5,.74,1]){
     if(name==='Fridge'&&(turn!==0||depth!==0))continue
     const z=-3.76+dz+(7.72-2*dz)*depth
     const x=side*(5.22-k-dx)
     if(placed.some(p=>Math.abs(p.x-x)<p.dx+dx+.15&&Math.abs(p.z-z)<p.dz+dz+.15))continue
     // Narrow rooms bring the side zones close to the door: keep its aisle open.
     if(k&&Math.abs(x)-dx<1.3&&z-dz<-1.2)continue
     // Leave a landing area in front of the fridge and oven.
     if(placed.some(p=>p.apron&&Math.abs(p.x-x)<p.dx+dx&&z+dz>p.z+p.dz&&z-dz<p.z+p.dz+p.apron))continue
     const apron=turn===0?(name==='Fridge'?2.36:name==='Stove'||name==='Sink'?1.72:0):0
     if(apron&&(z+dz+apron>4||placed.some(p=>Math.abs(p.x-x)<p.dx+dx&&p.z-p.dz>z&&p.z-p.dz<z+dz+apron)))continue
     const distance=p=>Math.hypot(x-p.x,z-p.z)
     let merit=Math.random()*3.6
     // Keep the working side of a piece clear for whoever uses it.
     for(const p of placed)if(p.front&&Math.abs(p.front[0]-x)<dx+.4&&Math.abs(p.front[1]-z)<dz+.4)merit-=6
     const ahead=['Desk','Sink','Stove','Washbasin','Washer','Sofa'].includes(name)?d+.35:0,yaw=turn*Math.PI/2
     const front=ahead&&[x+Math.sin(yaw)*ahead,z+Math.cos(yaw)*ahead]
     if(front&&placed.some(p=>Math.abs(p.x-front[0])<p.dx+.4&&Math.abs(p.z-front[1])<p.dz+.4))merit-=6
     if(turn===0&&depth===0||turn===-side)merit+=2
     if(turn===2)merit-=6
     if(['Fridge','Stove','Desk','Bathtub','Sink','Washbasin','Washer'].includes(name)&&turn===0&&depth===0)merit+=3
     if(['Fridge','Desk','Stove','Coat rack'].includes(name))merit-=.55*z
     if(name==='Stool'&&anchor)merit-=distance(anchor)*1.6
     if(name==='TV stand'&&placed[0])merit+=side*placed[0].x<0?5-Math.abs(z-placed[0].z):0
     if(name==='Cabinet'&&room==='Bedroom')merit-=distance(placed[0])
     next.push({score:score+merit,placed:[...placed,{name,x,z,dx,dz,turn,apron,front}]})
    }
   }
  }
  if(next.length)beam=next.sort((a,b)=>b.score-a.score).slice(0,32)
 }
 const state=initial.map((v,i)=>i<all.length?v.slice():v)
 const row=n=>state[all.indexOf(items[n])]
 const place=(n,x,z,t=0)=>{const r=row(n);r[0]=x;r[2]=z;r[3]=t*Math.PI/2}
 const show=new Set(['Cat','Floor','Walls','Rug','Door','Window','Shelf','Print','Clock','Pendant','Camera'])
 for(const p of ready||random(beam).placed){place(p.name,p.x,p.z,p.turn);show.add(p.name)}
 place('Cat',0,.79);row('Cat')[5]=0
 place('Door',0,-3.93);place('Rug',0,1.36);place('Pendant',-1.47,-1.48)
 place('Shelf',2.96,-3.71);place('Print',-2.95,-3.94)
 if(k>0){
  place('Shelf',1.4,-3.71);place('Print',-2.2,-3.94);place('Pendant',-.9,-1.48)
  // Items hung on the left wall follow it in.
  for(const n of ['Window','Clock'])row(n)[0]+=k
 }
 if(k<0){
  const kitchen=Math.sign(row('Fridge')[0])
  place('Shelf',-kitchen*4.3,-3.71);place('Print',kitchen*2.6,-3.94)
  place('Pendant',kitchen*4.7,.35);place('Rug',-kitchen*3.7,.75)
  for(const n of ['Window','Clock'])row(n)[0]+=k
 }
 row('Shelf')[1]=3.73
 // Under the shelf, beside the door.
 place('Camera',Math.sign(row('Shelf')[0])*1.62,-3.94);row('Camera')[1]=2.75
 const hues=random([[2,5,3],[3,6,2],[4,2,5],[6,3,5]])
 for(const n of ['Sofa','Rug','Quilt','Print','Door','Chair','Stool','Cabinet'])row(n)[4]=random(hues)
 row('Floor')[5]=room==='Kitchen & living'||room==='Bathroom'?random([0,2,3]):random([1,1,4])
 state[all.length]={...initial[all.length],mood:random([0,1]),level:80}
 state[all.length+2]=null
 state[all.length+3]=row('Floor')[5]
 state[all.length+4]=all.filter(it=>it.parent?['Cigarette','Notebook'].includes(it.name):!show.has(it.name)).map(it=>it.name)
 return state
}
