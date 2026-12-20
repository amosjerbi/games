// Keep the highest scoring partial arrangements at each search depth.
// Each side of the entry aisle is a separate furnishing zone.
const plans={
 Hallway:['Shoe bench','Coat rack','Cabinet','Palm','Box','Slippers','Litter box'],
 Kitchen:['Fridge','Stove','Sink','Table','Stool','Cabinet','Palm'],
 'Living room':['Sofa','TV stand','Table','Chair','Palm','Cabinet'],
 Bedroom:['Bed','Desk','Stool','Cabinet','Slippers'],
 Bathroom:['Bathtub','Washbasin','Cabinet','Litter box','Stool','Palm','Slippers']
}
// Half-widths are pulled in by this much on each side.
const roomInsets={Bathroom:1.8}
const roomInset=n=>roomInsets[n]||0
function planRoom(room){
 const k=roomInset(room)
 const layouts=[{score:0,placed:[]}]
 const random=a=>a[Math.floor(Math.random()*a.length)]
 let beam=layouts
 for(const name of plans[room]){
  const [w,d]=floorSizes[name],next=[]
  for(const {placed,score} of beam){
   const anchor=placed.find(p=>p.name===(room==='Kitchen'?'Table':'Desk'))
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
     if(turn===0&&depth===0||turn===-side)merit+=2
     if(turn===2)merit-=6
     if(['Fridge','Stove','Desk','Bathtub','Sink','Washbasin'].includes(name)&&turn===0&&depth===0)merit+=3
     if(['Fridge','Desk','Stove','Coat rack'].includes(name))merit-=.55*z
     if(name==='Stool'&&anchor)merit-=distance(anchor)*1.6
     if(name==='TV stand'&&placed[0])merit+=side*placed[0].x<0?5-Math.abs(z-placed[0].z):0
     if(name==='Cabinet'&&room==='Bedroom')merit-=distance(placed[0])
     next.push({score:score+merit,placed:[...placed,{name,x,z,dx,dz,turn,apron}]})
    }
   }
  }
  if(next.length)beam=next.sort((a,b)=>b.score-a.score).slice(0,32)
 }
 const state=initial.map((v,i)=>i<all.length?v.slice():v)
 const row=n=>state[all.indexOf(items[n])]
 const place=(n,x,z,t=0)=>{const r=row(n);r[0]=x;r[2]=z;r[3]=t*Math.PI/2}
 const show=new Set(['Cat','Floor','Walls','Rug','Door','Window','Shelf','Print','Clock','Pendant'])
 for(const p of random(beam).placed){place(p.name,p.x,p.z,p.turn);show.add(p.name)}
 place('Cat',0,.79);row('Cat')[5]=0
 place('Door',0,-3.93);place('Rug',0,1.36);place('Pendant',-1.47,-1.48)
 place('Shelf',2.96,-3.71);place('Print',-2.95,-3.94)
 if(k){
  place('Shelf',1.4,-3.71);place('Print',-2.2,-3.94);place('Pendant',-.9,-1.48)
  // Items hung on the left wall follow it in.
  for(const n of ['Window','Clock'])row(n)[0]+=k
 }
 if(room==='Kitchen'){
  const side=Math.sign(row('Fridge')[0])
  place('Shelf',-side*3.06,-3.71)
  place('Print',side*2.29,-3.94)
  place('Pendant',-side*1.56,-1.48)
 }
 row('Shelf')[1]=3.73
 const hues=random([[2,5,3],[3,6,2],[4,2,5],[6,3,5]])
 for(const n of ['Sofa','Rug','Quilt','Print','Door','Chair','Stool','Cabinet'])row(n)[4]=random(hues)
 row('Floor')[5]=room==='Kitchen'||room==='Bathroom'?random([0,2,3]):random([1,1,4])
 state[all.length]={...initial[all.length],mood:random([0,1]),level:80}
 state[all.length+2]=null
 state[all.length+3]=row('Floor')[5]
 state[all.length+4]=all.filter(it=>it.parent?['Cigarette','Notebook'].includes(it.name):!show.has(it.name)).map(it=>it.name)
 return state
}
