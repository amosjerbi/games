import {createDialKit,createDialRoot} from 'dialkit/vanilla'
import css from 'dialkit/vanilla/styles.css?inline'
import {DAD_POSE,GIRL_POSE,CAT_POSE} from './title-poses'

// Live sliders for the title poses, on the left so the family stays in view.
// change(i,values) reports Dad, the girl or the cat. Returns a closing function.
export function posePanel({change,replay,start}){
 const style=document.createElement('style')
 style.textContent=css
 document.head.append(style)
 const root=createDialRoot({position:'top-left',defaultOpen:true})
 const dial=createDialKit('Dad pose',DAD_POSE,{
  id:'dad-pose',
  persist:true,
  onAction:action=>action==='replay'?replay():start()
 })
 const girl=createDialKit('Girl pose',GIRL_POSE,{id:'girl-pose',persist:true,defaultCollapsed:true})
 const cat=createDialKit('Cat pose',CAT_POSE,{id:'cat-loaf',persist:true,defaultCollapsed:true})
 const dials=[dial,girl,cat]
 dials.forEach((item,i)=>item.subscribe(values=>change(i,values)))
 return ()=>{dials.forEach(item=>item.destroy());root.destroy();style.remove()}
}
