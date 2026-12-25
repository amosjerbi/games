// How the family stands on the title screen. The game reads the first number of each entry;
// the rest are the slider limits for the panel that opens with ?dev in the address.
// Angles are in degrees. Arm lift: -90 hangs down, 0 points sideways, 90 points up.
export const DAD_POSE={
 replay:{type:'action',label:'Replay intro'},
 start:{type:'action',label:'Start game'},
 body:{
  leftRight:[.48,-1.5,3,.01],
  upDown:[0,-.6,.6,.01],
  nearFar:[.1,-1.5,1.5,.01],
  size:[1.02,.6,1.5,.01],
  turn:[-2,-90,90,1],
  lean:[0,-25,25,.5]
 },
 head:{
  nod:[13,-35,35,.5],
  turn:[15.5,-50,50,.5],
  tilt:[4,-30,30,.5]
 },
 chest:{
  nod:[-2,-30,30,.5],
  turn:[29.5,-50,50,.5],
  tilt:[-2,-25,25,.5]
 },
 batArm:{
  upperLift:[-20.5,-90,90,.5],
  upperForward:[7,-90,120,.5],
  lowerLift:[32,-90,90,.5],
  lowerForward:[37,-90,150,.5]
 },
 freeArm:{
  upperLift:[-66.5,-90,90,.5],
  upperForward:[3,-90,120,.5],
  lowerLift:[-79.5,-90,90,.5],
  lowerForward:[49.5,-90,150,.5]
 },
 bat:{
  rise:[34,-90,90,.5],
  direction:[-16.5,-180,180,.5],
  length:[1.12,.6,1.6,.01],
  grip:[0,-.5,.5,.01]
 },
 legs:{
  spread:[9.5,-8,25,.5]
 },
 breathing:[2,0,4,.05]
}

export const GIRL_POSE={
 body:{
  leftRight:[1.35,-1.5,3,.01],
  upDown:[-.2,-.6,1,.01],
  nearFar:[-.77,-2,1.5,.01],
  size:[.8,.4,1.6,.01],
  turn:[36,-90,90,1],
  lean:[-6,-25,25,.5]
 },
 head:{
  nod:[9,-35,35,.5],
  turn:[-38.5,-50,50,.5],
  tilt:[0,-30,30,.5]
 },
 chest:{
  nod:[9.5,-30,30,.5],
  turn:[5.5,-50,50,.5],
  tilt:[0,-25,25,.5]
 },
 batArm:{
  upperLift:[6.5,-90,90,.5],
  upperForward:[-20,-90,120,.5],
  lowerLift:[43.5,-90,90,.5],
  lowerForward:[63,-90,150,.5]
 },
 freeArm:{
  upperLift:[-46,-90,90,.5],
  upperForward:[-3.5,-90,120,.5],
  lowerLift:[-46,-90,90,.5],
  lowerForward:[83.5,-90,150,.5]
 },
 bat:{
  rise:[-2,-90,90,.5],
  direction:[-6.5,-180,180,.5],
  length:[1,.6,1.6,.01],
  grip:[.06,-.5,.5,.01]
 },
 legs:{
  spread:[0,-8,25,.5]
 },
 breathing:[1,0,4,.05]
}

// The cat loafs on the girl's head and rides along with it. Its position is
// measured from the top of her head. Paw tuck: 90 folds the legs flat underneath.
export const CAT_POSE={
 body:{
  leftRight:[0,-1,1,.01],
  upDown:[-.17,-.6,.6,.01],
  nearFar:[-.05,-1,1,.01],
  size:[.81,.4,1.8,.01],
  turn:[14,-180,180,1],
  lean:[0,-30,30,.5]
 },
 head:{
  height:[.8,.5,1.1,.01],
  nod:[4,-40,40,.5],
  turn:[0,-60,60,.5],
  tilt:[0,-40,40,.5]
 },
 paws:{
  tuck:[80,-90,100,.5],
  spread:[0,-30,60,.5]
 },
 tail:{
  side:[0,-60,60,.5],
  wag:[17,0,60,.5]
 },
 breathing:[1,0,4,.05]
}

// The plain values: {body:{size:1.02,…},…}.
export const poseValues=config=>Object.fromEntries(Object.entries(config).filter(([,entry])=>entry.type!=='action').map(([key,entry])=>[key,Array.isArray(entry)?entry[0]:poseValues(entry)]))
