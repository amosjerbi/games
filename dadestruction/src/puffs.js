import * as T from 'three'

// Soft flour clouds for burst sacks.
export function puffs(scene,size=30){
 const face=document.createElement('canvas')
 face.width=face.height=64
 const g=face.getContext('2d'),fade=g.createRadialGradient(32,32,4,32,32,32)
 fade.addColorStop(0,'#fffffff0');fade.addColorStop(.55,'#fff8eaa8');fade.addColorStop(1,'#fff8ea00')
 g.fillStyle=fade;g.fillRect(0,0,64,64)
 const map=new T.CanvasTexture(face)
 map.colorSpace=T.SRGBColorSpace
 const pool=Array.from({length:size},()=>{
  const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
  sprite.visible=false
  scene.add(sprite)
  return {sprite,age:0,life:1,velocity:new T.Vector3()}
 })
 let next=0
 function burst({x,y,z}){
  for(let i=0;i<6;i++){
   const puff=pool[next++%pool.length]
   Object.assign(puff,{wide:1,thick:.85,drag:2.2})
   puff.age=0
   puff.life=.75+Math.random()*.45
   puff.sprite.visible=true
   puff.sprite.position.set(x*.86,y+(Math.random()-.4)*.3,z+(Math.random()-.5)*.4)
   puff.velocity.set(-Math.sign(x)*(.5+Math.random()*1.5),.35+Math.random()*.7,-1-Math.random()*2.4)
  }
 }
 // A slow, soft cloud left hanging where a runner was. It keeps some of their
 // pace, so it stays in view as a fog behind them.
 function trail(x,z,pace){
  const puff=pool[next++%pool.length]
  Object.assign(puff,{wide:1.2,thick:.55,drag:.25,age:0,life:1.2+Math.random()*.6})
  puff.sprite.visible=true
  puff.sprite.position.set(x*(.55+Math.random()*.4),.15+Math.random()*.55,z+.5+Math.random()*.9)
  puff.velocity.set((Math.random()-.5)*.5,.08+Math.random()*.18,-pace*(.25+Math.random()*.55))
 }
 function update(dt){
  for(const puff of pool){
   const {sprite,velocity,life,wide=1,thick=.85,drag=2.2}=puff
   if(!sprite.visible)continue
   puff.age+=dt
   const t=puff.age/life
   if(t>=1){sprite.visible=false;continue}
   sprite.position.addScaledVector(velocity,dt)
   velocity.multiplyScalar(Math.exp(-dt*drag))
   sprite.scale.setScalar((.45+1.15*Math.sqrt(t))*wide)
   sprite.material.opacity=thick*(1-t)**1.3
  }
 }
 return {burst,trail,update,clear(){for(const {sprite} of pool)sprite.visible=false}}
}
