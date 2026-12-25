import * as T from 'three'
import {character,makeBat} from './character'
import {config} from './config'

export async function girlModel(){
 const {height,model}=config.family.girl
 if(!model)return character('girl',height)
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
 const {scene,animations}=await new GLTFLoader().loadAsync(model)
 const group=new T.Group(),bat=makeBat(),mixer=new T.AnimationMixer(scene)
 const bounds=new T.Box3().setFromObject(scene,true)
 const scale=height/(bounds.max.y-bounds.min.y)
 scene.scale.multiplyScalar(scale)
 scene.position.y-=bounds.min.y*scale
 group.add(scene,bat)
 const actions=new Map(animations.map(c=>[c.name.toLowerCase(),mixer.clipAction(c)]))
 const hands=[-1,1].map(s=>scene.getObjectByName(s<0?'hand.l':'hand.r')||scene.getObjectByName(s<0?'handl':'handr'))
 const direction=new T.Vector3(),up=new T.Vector3(0,1,0)
 function update(dt,side,y,boost,phase,sweep){
  const action=(boost&&actions.get('ninja_run'))||actions.get('run')
  if(action){
   for(const a of actions.values())a.enabled=a===action
   action.play()
   action.time=phase%action.getClip().duration
   mixer.update(0)
  }
  const hand=hands[side>0?1:0]
  if(hand)group.worldToLocal(hand.getWorldPosition(bat.position))
  else bat.position.set(-side*.4,.76,.1)
  direction.set(-side*1.55,y,.2-sweep-(boost?.22:0)).sub(bat.position)
  bat.scale.y=direction.length()/1.045
  bat.quaternion.setFromUnitVectors(up,direction.normalize())
 }
 return {group,bat,update}
}
