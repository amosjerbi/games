import {dialkit} from 'dialkit/vite'

// Browsers block external module scripts on file://, so the build inlines
// the JS and CSS to keep dist/index.html playable by double-clicking it.
// Music stays in separate files beside it.
const singleFile={
 name:'single-file',
 apply:'build',
 enforce:'post',
 generateBundle(_,bundle){
  const html=bundle['index.html']
  let page=html.source.replace(/<script data-file-redirect>[\s\S]*?<\/script>\s*/,'')
  for(const [name,item] of Object.entries(bundle)){
   if(name===html.fileName)continue
   const css=name.endsWith('.css')
   if(!css&&item.type!=='chunk')continue
   const tag=css
    ?new RegExp('<link[^>]*href="[^"]*'+RegExp.escape(name)+'"[^>]*>')
    :new RegExp('<script[^>]*src="[^"]*'+RegExp.escape(name)+'"[^>]*></script>')
   if(!tag.test(page))this.error('Could not inline '+name)
   const code=css?item.source:item.code.replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--')
   page=page.replace(tag,()=>css?'<style>'+code+'</style>':'<script type="module">'+code+'</script>')
   delete bundle[name]
  }
  html.source=page
 }
}

// index.html sends visitors to the built game, both on a website and when
// double-clicked. The dev server runs the source instead.
const stay={
 name:'stay-in-dev',
 apply:'serve',
 transformIndexHtml:{order:'pre',handler:html=>html.replace(/<script data-file-redirect>[\s\S]*?<\/script>\s*/,'')}
}

export default {
 base:'./',
 // dialkit lets the ?dev panel save slider values into the source.
 plugins:[singleFile,stay,dialkit()],
 // Flat output keeps the music paths valid once the script is inlined.
 build:{assetsDir:'',rolldownOptions:{output:{codeSplitting:false}}}
}
