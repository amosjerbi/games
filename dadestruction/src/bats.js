// The bats Dad can unlock with stars, or by getting coated in sugar. Each is built along the same axis and
// length as the wooden one, so the swing and aim work unchanged.
import * as T from 'three'
import {makeBat} from './character'

// No emoji shows a wooden bat like Dad's, so it is drawn here.
const wooden='<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true"><g transform="rotate(45 14 14)"><path d="M10.4 3.6C10.4.6 17.6.6 17.6 3.6L15.3 19v5h-2.6v-5Z" fill="#f0a23c"/><path d="M10.7 5.6h6.6l-.3 2h-6Zm.6 3.8h5.4l-.2 1.3h-5Z" fill="#d8362f"/><path d="M12.7 19h2.6v5h-2.6Z" fill="#7a2f4a"/><rect x="11.6" y="23.6" width="4.8" height="2.8" rx="1.2" fill="#f0a23c"/></g></svg>'
export const bats=[
 {id:'bat',name:'Slugger',icon:wooden,stars:0},
 {id:'baguette',name:'Baguette',icon:'🥖',stars:5},
 {id:'pan',name:'Frying pan',icon:'🍳',stars:12},
 {id:'chicken',name:'Rubber chicken',icon:'🐔',stars:20},
 {id:'chopsticks',name:'Sticks',icon:'🥢',stars:40},
 {id:'spoon',name:'Sugar spoon',icon:'🥄',stars:0,coat:true}
]
export const unlocked=(bat,stars,coated,kept=[])=>bat.coat?!!coated:stars>=bat.stars||kept.includes(bat.id)

const materials=new Map()
function add(group,geometry,color,x,y,z){
 if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,flatShading:true}))
 const mesh=new T.Mesh(geometry,materials.get(color))
 mesh.position.set(x,y,z)
 group.add(mesh)
 return mesh
}
const rod=(top,bottom,length)=>new T.CylinderGeometry(top,bottom,length,10)
const ball=(radius)=>new T.SphereGeometry(radius,10,8)

const builds={
 spoon(g){
  add(g,rod(.05,.058,.34),0xe2338a,0,.0,0)
  add(g,rod(.04,.045,.6),0xaeb9cc,0,.46,0)
  add(g,ball(.27),0xaeb9cc,0,.99,0).scale.set(1,1.22,.32)
  // Heaped with sugar on both faces, so it shows from either side.
  for(const s of [-1,1]){
   add(g,ball(.2),0xffffff,0,.99,s*.055).scale.set(1,1.2,.42)
   for(const [x,y] of [[-.08,.92],[.07,1.0],[-.02,1.11]])add(g,new T.BoxGeometry(.085,.085,.085),0xffffff,x,y,s*.14).rotation.set(.5,.6,.3)
  }
 },
 chopsticks(g){
  // A pair held together at the grip and opening towards the tips.
  for(const s of [-1,1]){
   const stick=new T.Group()
   add(stick,rod(.035,.055,1.02),0xd9a25f,0,.51,0)
   add(stick,rod(.057,.057,.3),0xc8322b,0,.06,0)
   add(stick,rod(.06,.06,.04),0xffd45a,0,.23,0)
   stick.position.set(s*.06,-.12,0)
   stick.rotation.z=-s*.09
   g.add(stick)
  }
 },
 baguette(g){
  add(g,new T.CapsuleGeometry(.1,1.08,4,10),0xd9923f,0,.47,0)
  for(const y of [.22,.46,.7,.94])for(const z of [-.092,.092])add(g,new T.BoxGeometry(.13,.05,.03),0xffd995,0,y,z).rotation.z=.6
 },
 pan(g){
  add(g,rod(.042,.05,.72),0x2b2030,0,.17,0)
  add(g,new T.CylinderGeometry(.29,.25,.1,18),0x3d4656,0,.82,0).rotation.x=Math.PI/2
  for(const s of [-1,1]){
   add(g,new T.CylinderGeometry(.19,.19,.02,14),0xfff6dc,0,.82,s*.055).rotation.x=Math.PI/2
   add(g,ball(.075),0xffc21c,.02,.84,s*.06).scale.z=.4
  }
 },
 chicken(g){
  for(const s of [-1,1])add(g,rod(.022,.022,.36),0xff8a1e,s*.045,.02,0)
  add(g,ball(.15),0xffdc2e,0,.48,0).scale.set(1,2.1,1)
  add(g,rod(.055,.085,.3),0xffdc2e,0,.85,0)
  add(g,ball(.12),0xffdc2e,0,1.04,0)
  add(g,new T.ConeGeometry(.055,.17,8),0xff8a1e,.14,1.02,0).rotation.z=-Math.PI/2
  add(g,new T.BoxGeometry(.14,.09,.035),0xe5324c,0,1.18,0)
  for(const s of [-1,1])add(g,ball(.028),0x17123a,.06,1.08,s*.095)
 }
}

export function dressBat(bat,id){
 for(const part of [...bat.children])bat.remove(part)
 if(builds[id])builds[id](bat)
 else for(const part of [...makeBat().children])bat.add(part)
}
