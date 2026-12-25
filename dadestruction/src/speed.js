import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

// Blur only the moving supermarket. The player and HUD are drawn afterwards.
export function speedPass(renderer){
 const target=new T.WebGLRenderTarget(1,1,{colorSpace:T.SRGBColorSpace})
 const uniforms={frame:{value:target.texture},focus:{value:new T.Vector2()},strength:{value:0},rush:{value:0},clock:{value:0},aspect:{value:1}}
 const quad=new FullScreenQuad(new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,
  vertexShader:`
   varying vec2 coord;
   void main(){
    coord=uv;
    gl_Position=vec4(position.xy,0.,1.);
   }`,
  fragmentShader:`
   varying vec2 coord;
   uniform sampler2D frame;
   uniform vec2 focus;
   uniform float strength,rush,clock,aspect;
   float hash(float n){return fract(sin(n*91.345)*47453.545);}
   void main(){
    vec2 ray=coord-focus;
    float edge=length((coord-.5)*vec2(2.,1.52));
    float amount=strength*smoothstep(.48,1.12,edge);
    vec3 color=texture2D(frame,coord).rgb;
    if(amount>.0001){
     for(int i=1;i<10;i++){
      color+=texture2D(frame,coord-ray*amount*float(i)/9.).rgb;
     }
     color*=.1;
    }
    if(rush>.01){
     // Tapered streaks racing outwards from the vanishing point.
     // Measured against the narrow side, so an upright phone gets streaks too.
     vec2 spoke=ray*vec2(aspect,1.)/min(aspect,1.);
     float r=length(spoke),turn=atan(spoke.y,spoke.x)/6.28318+.5;
     for(int k=0;k<2;k++){
      float n=k==0?74.:118.,cell=floor(turn*n),seed=hash(cell+float(k)*200.);
      float across=abs(fract(turn*n)-.5)*2.;
      float along=fract(r*.85-clock*(1.9+seed*1.5)+seed*7.);
      float dash=smoothstep(.12,.7,along)*smoothstep(1.,.93,along)*step(.42,hash(cell*3.7+float(k)));
      float width=(.16+.62*dash)*smoothstep(.2,.95,r);
      float line=smoothstep(width,width*.45,across)*dash*smoothstep(.27,.62,r);
      float light=smoothstep(.45,.85,dot(color,vec3(.3,.6,.1)));
      vec3 ink=mix(mix(vec3(1.),vec3(1.,.85,.3),step(.8,seed)),vec3(.09,.42,.95),light);
      color=mix(color,ink,line*rush*mix(.86,.62,light));
     }
    }
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }`
 }))
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const touch=matchMedia('(pointer: coarse)')
 renderer.autoClear=false
 const horizon=new T.Vector3(),size=new T.Vector2()
 return (scene,foreground,camera,amount,rush=0,clock=0)=>{
  const blur=reduced.matches?0:amount
  // Phones keep the boost streaks with Reduce Motion on; only the blur is dropped.
  const streaks=reduced.matches&&!touch.matches?0:rush
  const pass=blur>0||streaks>.01
  if(pass){
   renderer.getDrawingBufferSize(size)
   target.setSize(size.x,size.y)
   horizon.set(camera.position.x,camera.position.y,camera.position.z-30).project(camera)
   uniforms.focus.value.set(.5+.5*horizon.x,.5+.5*horizon.y)
   uniforms.strength.value=blur
   uniforms.rush.value=streaks
   uniforms.clock.value=clock
   uniforms.aspect.value=camera.aspect
   renderer.setRenderTarget(target)
  }
  renderer.clear()
  renderer.render(scene,camera)
  if(pass){
   renderer.setRenderTarget(null)
   quad.render(renderer)
  }
  renderer.clearDepth()
  renderer.render(foreground,camera)
 }
}
