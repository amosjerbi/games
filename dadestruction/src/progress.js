// Scoring rules, and the player's progress kept in this browser.
const KEY='dadestruction-save'
// 3 since Coffee Shop became the second aisle. 2 had it last, and saves without
// a number count from Breakfast Rush, before Sugar Rush opened the run.
const ORDER=3
const EMPTY={broken:0,damage:0,girl:0,cat:0}
// Move a list kept in aisle order from an older order to today's.
function reorder(list,from,blank){
 if(from===ORDER)return list
 if(from!==2)return [blank,blank,...list]
 const [sugar=blank,...rest]=list
 // Coffee Shop moves from the end to second place.
 const coffee=rest.length>6?rest.pop():blank
 return rest.length||coffee!==blank?[sugar,coffee,...rest]:[sugar]
}

// The streak pays: longer runs multiply what each smash is worth.
export const multiplier=hits=>hits>=150?5:hits>=75?3:hits>=25?2:1
// Finishing an aisle is one star. Each further step of demolished products adds one.
export const MAX_STARS=5
export const starsFor=(broken,steps)=>1+steps.filter(step=>broken>=step).length
// The counts that earn each rating: '0–39', '40–69' and so on up to '130+'.
export const starRanges=steps=>[0,...steps].map((from,i)=>i<steps.length?from+'–'+(steps[i]-1):from+'+')

// Saves from the three-star days: each rating moves to the five-star one with the
// same damage threshold, and bats already open stay open.
function rescale(save){
 const total=save.stars.reduce((sum,n)=>sum+Math.min(3,n),0)
 save.kept=[['baguette',3],['pan',7],['chicken',12]].filter(([,need])=>total>=need).map(([id])=>id)
 save.stars=save.stars.map(n=>[0,1,3,5][Math.min(3,n)])
}

// Storage can be full, blocked or edited by hand, so never trust or require it.
export function load(aisles){
 const save={order:ORDER,scale:MAX_STARS,run:null,stars:[],kept:[],best:0,bat:'bat'}
 try{
  const data=JSON.parse(localStorage.getItem(KEY))
  if(Array.isArray(data?.stars))save.stars=Array.from(reorder(data.stars,data.order,0),n=>n||0).slice(0,aisles).map(n=>Math.min(MAX_STARS,Math.max(0,n|0)))
  if(data?.scale!==MAX_STARS)rescale(save)
  else if(Array.isArray(data.kept))save.kept=data.kept
  if(data?.best>0)save.best=data.best
  if(typeof data?.bat==='string')save.bat=data.bat
  // Set once Dad has been white all over; it opens the sugar spoon.
  if(data?.coated)save.coated=true
  const run=data?.run
  const count=n=>Number.isFinite(n)&&n>=0
  if(run&&Array.isArray(run.aisles)&&run.aisles.length>0&&run.aisles.length<aisles&&
   count(run.total)&&count(run.boost)&&run.aisles.every(a=>a&&['broken','damage','girl','cat'].every(k=>count(a[k]))))
  {
   // A run in progress keeps its place. An aisle it has not met is left empty.
   const done=reorder(run.aisles,data.order,EMPTY)
   if(done.length<aisles)save.run={...run,aisles:done}
  }
 }catch{}
 return save
}
export function store(save){
 try{localStorage.setItem(KEY,JSON.stringify(save))}catch{}
}
