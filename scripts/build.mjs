import {build} from 'esbuild'
import {gzipSync} from 'node:zlib'
// Keep native .glb files in src for authoring. Embed compressed bytes for file://.
const compressGLB={name:'campus-glb',setup(builder){
  builder.onLoad({filter:/\.glb$/},async({path})=>({
    contents:gzipSync(await readFile(path),{level:9}),loader:'binary'
  }))
}}
import {readFile, mkdir, writeFile} from 'node:fs/promises'
await mkdir('dist',{recursive:true})
const [{outputFiles:[bundle]},html,css,licenses] = await Promise.all([
  build({entryPoints:['src/app.js'],plugins:[compressGLB],bundle:true,format:'iife',minify:true,write:false,loader:{'.jpg':'dataurl','.glb':'binary'}, legalComments:'inline',target:'es2020'}),
  readFile('src/index.html','utf8'),readFile('src/style.css','utf8'),readFile('THIRD-PARTY.txt','utf8')
])
const page=html.replace('/*style*/',()=>css).replace('/*bundle*/',()=>bundle.text.replace(/<\/script/gi,'<\\/script'))
await writeFile('dist/index.html',page+'\n<!--\n'+licenses+'\n-->')
console.log('dist/index.html',Math.round(Buffer.byteLength(page)/1024),'KiB')
