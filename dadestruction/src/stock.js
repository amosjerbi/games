import {config} from './config'

// Each side of the aisle is cut into short stretches, and each stretch stocks only
// some of its shelves. The stocked heights move from one stretch to the next, so
// the player has to follow them with the bat. Golden arcades always stay.
export function pick(items,L,rows){
 const count=Math.max(1,Math.round(rows*config.stockedShare))
 const stretches=new Map()
 const last=new Map()
 function choose(side){
  const before=last.get(side)||[]
  let next
  // Never the same shelves twice running.
  do{
   const order=Array.from({length:rows},(_,row)=>row)
   for(let i=order.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [order[i],order[j]]=[order[j],order[i]]
   }
   next=order.slice(0,count)
  }while(count<rows&&next.every(row=>before.includes(row)))
  last.set(side,next)
  return next
 }
 // Items arrive one side at a time, so walk them by distance down the aisle.
 return [...items].sort((a,b)=>b.z-a.z).filter(item=>{
  const side=Math.sign(item.x),key=side+':'+Math.floor((L-item.z)/config.stockStretch)
  if(!stretches.has(key))stretches.set(key,choose(side))
  return item.p.kind==='gold'||stretches.get(key).includes(item.row)
 })
}
