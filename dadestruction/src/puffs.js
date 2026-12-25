import * as T from 'three'

// Soft flour clouds for burst sacks.
export function puffs(scene){
 const face=document.createElement('canvas')
 face.width=face.height=64
 const g=face.getContext('2d'),fade=g.createRadialGradient(32,32,4,32,32,32)
 fade.addColorStop(0,'#fffffff0');fade.addColorStop(.55,'#fff8eaa8');fade.addColorStop(1,'#fff8ea00')
 g.fillStyle=fade;g.fillRect(0,0,64,64)
 const map=new T.CanvasTexture(face)
 map.colorSpace=T.SRGBColorSpace
 const pool=Array.from({length:30},()=>{
  const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
  sprite.visible=false
  scene.add(sprite)
  return {sprite,age:0,life:1,velocity:new T.Vector3()}
 })
 let next=0
 function burst({x,y,z}){
  for(let i=0;i<6;i++){
   const puff=pool[next++%pool.length]
   puff.age=0
   puff.life=.75+Math.random()*.45
   puff.sprite.visible=true
   puff.sprite.position.set(x*.86,y+(Math.random()-.4)*.3,z+(Math.random()-.5)*.4)
   puff.velocity.set(-Math.sign(x)*(.5+Math.random()*1.5),.35+Math.random()*.7,-1-Math.random()*2.4)
  }
 }
 function update(dt){
  for(const puff of pool){
   const {sprite,velocity,life}=puff
   if(!sprite.visible)continue
   puff.age+=dt
   const t=puff.age/life
   if(t>=1){sprite.visible=false;continue}
   sprite.position.addScaledVector(velocity,dt)
   velocity.multiplyScalar(Math.exp(-dt*2.2))
   sprite.scale.setScalar(.45+1.15*Math.sqrt(t))
   sprite.material.opacity=.85*(1-t)**1.3
  }
 }
 return {burst,update,clear(){for(const {sprite} of pool)sprite.visible=false}}
}
