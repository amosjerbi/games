// Morning selfies: the cat poses in front of the wreckage of a room with a paw up
// (holding the phone) and pulls funny faces. Each shot is captured as a full-screen photo.
// Everything it moves (cat, face, camera) is put back afterwards.
;(()=>{
 // Per face: cat offset across the room, camera roll (degrees), how far the lens is from the cat.
 const poses={
  Silly:{across:.2,roll:-7,reach:1.75},
  Winking:{across:-.45,roll:6,reach:1.9},
  Grinning:{across:.55,roll:-4,reach:1.7},
  Curious:{across:-.15,roll:8,reach:1.85}
 }
 // Furniture footprints in the room, so the cat and the lens stand in clear floor space.
 const skip=new Set(['Cat','Floor','Walls','Rug'])
 function obstacles(){
  const boxes=[]
  for(const item of all){
   if(skip.has(item.name)||!item.group.visible||!inRoom(item)||['wall','door'].includes(item.kind))continue
   const box=new T.Box3().setFromObject(item.group)
   if(!box.isEmpty()&&box.max.y>.12)boxes.push(box)
  }
  return boxes
 }
 const blocked=(boxes,x,z,r,y0=0,y1=9)=>boxes.some(b=>x+r>b.min.x&&x-r<b.max.x&&z+r>b.min.z&&z-r<b.max.z&&y1>b.min.y&&y0<b.max.y)
 // Is anything in the way between the lens and the cat's face?
 function clearView(boxes,from,to){
  for(let t=.15;t<=.85;t+=.1){
   const x=from.x+(to.x-from.x)*t,y=from.y+(to.y-from.y)*t,z=from.z+(to.z-from.z)*t
   if(blocked(boxes,x,z,.08,y-.08,y+.08))return false
  }
  return true
 }
 const up=new T.Vector3(0,1,0)
 function snap(W,H){
  const photo=document.createElement('canvas')
  photo.width=W;photo.height=H
  const source=renderer.domElement
  // Crop the middle of the canvas to the photo's shape.
  const sw=Math.min(source.width,source.height*W/H),sh=sw*H/W
  const c=photo.getContext('2d')
  // The canvas is see-through above the walls: paint the morning backdrop behind it.
  const sky=c.createLinearGradient(0,0,0,H)
  sky.addColorStop(0,'#ffe9c2');sky.addColorStop(1,'#f0c3a3')
  c.fillStyle=sky;c.fillRect(0,0,W,H)
  c.drawImage(source,(source.width-sw)/2,(source.height-sh)/2,sw,sh,0,0,W,H)
  return photo.toDataURL('image/jpeg',.86)
 }
 // damaged: names of the broken items, so the lens lines them up right behind the cat.
 // faces: which faces to shoot, one photo each. width, height: the photo size in pixels.
 globalThis.takeSelfies=function(damaged=[],{faces=Object.keys(poses),width=600,height=800}={}){
  const cat=items.Cat,g=cat.group
  const saved={position:g.position.clone(),rotation:g.rotation.y,style:cat.style,expression,
   camPos:camera.position.clone(),camQuat:camera.quaternion.clone(),fov:camera.fov,aspect:camera.aspect,
   zoom:camera.zoom,view:camera.view?.enabled?{...camera.view}:null}
  const floor=new T.Box3().setFromObject(items.Floor.group),center=floor.getCenter(new T.Vector3())
  const target=center.clone().setY(0)
  const spots=damaged.filter(n=>items[n]).map(n=>items[n].group.getWorldPosition(new T.Vector3()))
  if(spots.length){target.set(0,0,0);for(const v of spots)target.add(v.setY(0));target.divideScalar(spots.length)}
  else target.z=floor.min.z+2
  const photos=[]
  // Wide photos (desktop): hold the lens further out and tilt down, so the face sits above the total.
  const wide=width>height
  try{
   camera.clearViewOffset()
   camera.zoom=1
   camera.aspect=innerWidth/innerHeight
   // Fit the photo's shape inside the canvas, then set a phone front camera's field of view:
   // about 70° across a 3:4 photo, and no more than 84° top to bottom on a tall one.
   const photoAspect=width/height,canvasAspect=camera.aspect
   const across=Math.tan(35*Math.PI/180),tall=Math.tan(42*Math.PI/180)
   const halfHeight=Math.min(across/Math.max(photoAspect,.75),tall)
   const cropScale=Math.min(1,canvasAspect/photoAspect)
   camera.fov=2*Math.atan(halfHeight/cropScale)*180/Math.PI
   camera.updateProjectionMatrix()
   for(const face of faces){
    const pose=poses[face]||poses.Silly,shot={...pose,reach:pose.reach*(wide?1.45:1)}
    cat.style=4
    expression=expressions.indexOf(face)
    look(cat)
    render()
    const boxes=obstacles()
    const want=center.x+(target.x-center.x)*.6+shot.across
    // Try spots near the front of the room, closest to the wanted one first. The lens sits on the
    // line from the wreckage through the cat, so the damage is right behind it; skip any spot where
    // the cat would stand in furniture or something blocks the lens.
    let best=null
    for(let z=floor.max.z-.5;z>floor.max.z-2.6&&!best;z-=.35){
     const xs=[]
     for(let x=floor.min.x+.6;x<=floor.max.x-.6;x+=.3)xs.push(x)
     xs.sort((a,b)=>Math.abs(a-want)-Math.abs(b-want))
     for(const x of xs){
      if(blocked(boxes,x,z,.42))continue
      const spot=new T.Vector3(x,0,z)
      const back=spot.clone().sub(target).setY(0)
      if(back.lengthSq()<.01)back.set(0,0,1)
      back.normalize()
      if(back.z<.35){back.z=.35;back.normalize()}
      const lens=spot.clone().addScaledVector(back,shot.reach).add(new T.Vector3(-back.z,0,back.x).multiplyScalar(.22))
      lens.x=clamp(lens.x,floor.min.x+.25,floor.max.x-.25)
      if(lens.z<floor.max.z&&blocked(boxes,lens.x,lens.z,.2,0,2.2))continue
      if(!clearView(boxes,new T.Vector3(lens.x,1.5,lens.z),new T.Vector3(x,.9,z)))continue
      best={spot,back,lens};break
     }
    }
    if(!best){
     const spot=new T.Vector3(clamp(want,floor.min.x+.8,floor.max.x-.8),0,floor.max.z-.5)
     best={spot,back:new T.Vector3(0,0,1),lens:spot.clone().add(new T.Vector3(.22,0,shot.reach))}
    }
    const {spot,back,lens}=best
    g.position.copy(spot)
    // Face the lens.
    g.rotation.y=Math.atan2(lens.x-g.position.x,lens.z-g.position.z)
    look(cat)
    render()
    const body=new T.Box3()
    cat.pieces.forEach(o=>o.visible&&body.expandByObject(o))
    const top=body.isEmpty()?1.2:body.max.y
    camera.position.set(lens.x,top+(wide?.6:.35),lens.z)
    // Look slightly down past the cat: its face sits just below the middle of the photo, above the
    // total, with the wrecked room filling the frame around and above it.
    camera.up.copy(up)
    const aim=g.position.clone().addScaledVector(back,-2)
    camera.lookAt(aim.x,top*(wide?.1:.55),aim.z)
    camera.rotateZ(shot.roll*Math.PI/180)
    camera.updateMatrixWorld()
    renderer.render(scene,camera)
    photos.push({url:snap(width,height),face})
   }
  }finally{
   g.position.copy(saved.position);g.rotation.y=saved.rotation
   cat.style=saved.style;expression=saved.expression
   look(cat)
   camera.position.copy(saved.camPos);camera.quaternion.copy(saved.camQuat)
   camera.fov=saved.fov;camera.aspect=saved.aspect;camera.zoom=saved.zoom
   if(saved.view)camera.setViewOffset(saved.view.fullWidth,saved.view.fullHeight,saved.view.offsetX,saved.view.offsetY,saved.view.width,saved.view.height)
   else camera.clearViewOffset()
   camera.updateProjectionMatrix()
   render()
  }
  return photos
 }
})()
