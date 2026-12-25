import * as T from 'three'

// Chunky dust kicked up by running feet. Clouds swell, drift back and shrink.
export function dustTrail(scene){
 const geometry=new T.DodecahedronGeometry(.5,0)
 const materials=['#f3dfbd','#dcc194','#fff3dc'].map(color=>new T.MeshStandardMaterial({color,flatShading:true}))
 const pool=Array.from({length:54},(_,i)=>{
  const mesh=new T.Mesh(geometry,materials[i%3])
  mesh.visible=false
  scene.add(mesh)
  return {mesh,age:0,life:1,size:1,velocity:new T.Vector3(),spin:0}
 })
 const random=(a,b)=>a+Math.random()*(b-a)
 let next=0
 function kick({x,z},count=2){
  for(let i=0;i<count;i++){
   const puff=pool[next++%pool.length]
   puff.age=0
   puff.life=random(.34,.58)
   puff.size=random(.17,.36)
   puff.spin=random(-7,7)
   puff.mesh.visible=true
   puff.mesh.scale.setScalar(.01)
   puff.mesh.position.set(x+random(-.1,.1),.07,z+random(0,.22))
   puff.mesh.rotation.set(random(0,6),random(0,6),0)
   // Carried along a little, so the trail hangs behind the heels.
   puff.velocity.set(random(-1.3,1.3),random(.5,1.7),random(-5.6,-3.2))
  }
 }
 function update(dt){
  for(const puff of pool){
   const {mesh,velocity}=puff
   if(!mesh.visible)continue
   puff.age+=dt
   const t=puff.age/puff.life
   if(t>=1){mesh.visible=false;continue}
   mesh.position.addScaledVector(velocity,dt)
   velocity.multiplyScalar(Math.exp(-dt*2.6))
   mesh.rotation.z+=puff.spin*dt
   mesh.scale.setScalar(puff.size*Math.sin(Math.PI*Math.min(1,.12+t*.88)**.6))
  }
 }
 return {kick,update,clear(){for(const {mesh} of pool)mesh.visible=false}}
}
