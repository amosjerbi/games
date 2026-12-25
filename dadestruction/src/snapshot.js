import * as T from 'three'

// Keep a transparent portrait after the original scene is disposed.
export function snapshot(renderer,scene,camera,n){
 const target=new T.WebGLRenderTarget(n,n,{colorSpace:T.SRGBColorSpace})
 const prev=renderer.getRenderTarget(),color=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
 const pixels=new Uint8Array(n*n*4)
 renderer.setRenderTarget(target)
 renderer.setClearColor(0,0)
 renderer.clear()
 renderer.render(scene,camera)
 renderer.readRenderTargetPixels(target,0,0,n,n,pixels)
 renderer.setRenderTarget(prev)
 renderer.setClearColor(color,alpha)
 target.dispose()
 const face=document.createElement('canvas')
 face.width=face.height=n
 const ctx=face.getContext('2d'),data=ctx.createImageData(n,n)
 for(let i=0;i<n;i++)data.data.set(pixels.subarray(i*n*4,(i+1)*n*4),(n-1-i)*n*4)
 ctx.putImageData(data,0,0)
 return face
}
