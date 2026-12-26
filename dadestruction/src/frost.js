// Sugar powder that settles on a character. One shared amount, 0 (clean) to 1
// (coated), mixes patches of white into whatever each part already looks like.
export const frost={value:0}

export function frosted(group,skip){
 const seen=new Set()
 group.traverse(part=>{
  if(!part.isMesh)return
  for(let node=part;node;node=node.parent)if(node===skip)return
  for(const material of [part.material].flat()){
   if(seen.has(material)||material.userData.frosted)continue
   seen.add(material)
   material.userData.frosted=true
   const before=material.onBeforeCompile,key=material.customProgramCacheKey.bind(material)
   material.onBeforeCompile=(shader,renderer)=>{
    before.call(material,shader,renderer)
    shader.uniforms.frost=frost
    shader.vertexShader='varying vec3 vFrost;\n'+shader.vertexShader
     .replace('#include <begin_vertex>','#include <begin_vertex>\n vFrost=position;')
    shader.fragmentShader=`uniform float frost;
varying vec3 vFrost;
float grain(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float clump(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(grain(i),grain(i+vec3(1,0,0)),f.x),mix(grain(i+vec3(0,1,0)),grain(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(grain(i+vec3(0,0,1)),grain(i+vec3(1,0,1)),f.x),mix(grain(i+vec3(0,1,1)),grain(i+vec3(1,1,1)),f.x),f.y),f.z);
}
`+shader.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>
 float powder=.65*clump(vFrost*7.)+.35*clump(vFrost*23.);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.97,.98,1.),.9*smoothstep(1.-frost,1.16-frost,powder+.08*frost)*step(.001,frost));`)
   }
   material.customProgramCacheKey=()=>key()+'frost'
   material.needsUpdate=true
  }
 })
}
