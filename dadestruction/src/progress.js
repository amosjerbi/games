// Scoring rules, and the player's progress kept in this browser.
const KEY='dadestruction-save'
// 2 since Sugar Rush opened the run. Older saves count from Breakfast Rush.
const ORDER=2

// The streak pays: longer runs multiply what each smash is worth.
export const multiplier=hits=>hits>=150?5:hits>=75?3:hits>=25?2:1
// One star for the target, two for 1.4 times it, three for 1.8 times.
export const starsFor=(damage,goal)=>[1,1.4,1.8].filter(step=>damage>=goal*100*step).length
export const starText=count=>'★'.repeat(count)+'☆'.repeat(3-count)

// Storage can be full, blocked or edited by hand, so never trust or require it.
export function load(aisles){
 const save={order:ORDER,run:null,stars:[],best:0,bat:'bat'}
 try{
  const data=JSON.parse(localStorage.getItem(KEY))
  const older=!!data&&data.order!==ORDER
  if(Array.isArray(data?.stars))save.stars=(older?[0,...data.stars]:data.stars).slice(0,aisles).map(n=>Math.min(3,Math.max(0,n|0)))
  if(data?.best>0)save.best=data.best
  if(typeof data?.bat==='string')save.bat=data.bat
  // Set once Dad has been white all over; it opens the sugar spoon.
  if(data?.coated)save.coated=true
  const run=data?.run
  const count=n=>Number.isFinite(n)&&n>=0
  if(run&&Array.isArray(run.aisles)&&run.aisles.length>0&&run.aisles.length<aisles&&
   count(run.total)&&count(run.boost)&&run.aisles.every(a=>a&&['broken','damage','girl','cat'].every(k=>count(a[k]))))
   // A run begun before Sugar Rush keeps its place, with that aisle left empty.
   save.run=older?{...run,aisles:[{broken:0,damage:0,girl:0,cat:0},...run.aisles]}:run
 }catch{}
 return save
}
export function store(save){
 try{localStorage.setItem(KEY,JSON.stringify(save))}catch{}
}
