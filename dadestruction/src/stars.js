import * as T from 'three'

// Four-point star with a soft halo.
function starTexture(){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
 canvas.width=canvas.height=128
 const glow=g.createRadialGradient(64,64,0,64,64,50)
 glow.addColorStop(0,'#ffd54a99');glow.addColorStop(1,'#ffd54a00')
 g.fillStyle=glow;g.fillRect(0,0,128,128)
 g.beginPath();g.moveTo(64,2)
 for(const [x,y] of [[126,64],[64,126],[2,64],[64,2]])g.quadraticCurveTo(64,64,x,y)
 const gold=g.createRadialGradient(64,64,0,64,64,60)
 gold.addColorStop(0,'#fffbe0');gold.addColorStop(.35,'#ffe678');gold.addColorStop(1,'#ffc21f')
 g.fillStyle=gold;g.fill()
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 return map
}
// Around the family: across, up and size. They hang just behind everyone.
const DEPTH=-1
const STARS=[[.72,2.4,.95],[1.5,2.3,.8],[2.2,1.45,.9],[2.12,.72,.65],[-.22,.42,.9]]

// Twinkling stars around the characters once the title is finished.
export function twinkle(scene){
 const map=starTexture(),gold=new T.SpriteMaterial({map,depthWrite:false,transparent:true})
 const stars=STARS.map(()=>new T.Sprite(gold)),root=new T.Group()
 root.add(...stars);root.visible=false
 scene.add(root)
 // time counts from the finished title. clear(x,y) shrinks a star too close to it.
 const spot=new T.Vector3()
 function update(time,camera,clear,still){
  root.visible=time>0
  if(time>0)stars.forEach((star,i)=>{
   const [x,y,size]=STARS[i],shown=still?1:T.MathUtils.smoothstep(time,.25+i*.05,.5+i*.05)
   star.position.set(x,y,DEPTH)
   spot.copy(star.position).project(camera)
   star.scale.setScalar(.17*size*clear((spot.x+1)/2,(1-spot.y)/2)*shown*(still?1:.84+.24*Math.sin(time*2.6+i*1.9)))
  })
 }
 return {update,dispose(){map.dispose();gold.dispose()}}
}
