import {build} from 'esbuild'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {zones,locate} from '../../src/fpv/locations.js'
const route=JSON.parse(await readFile('output/fpv/flight_path.json','utf8'))
await writeFile('output/fpv/locations.json',JSON.stringify({units:route.units,axes:route.axes,zones,cues:locate(route.frames)},null,2))
export const meta=JSON.parse(await readFile('output/fpv/music_analysis.json','utf8'))
import {existsSync} from 'node:fs'
meta.source='music.mp3'
const hasMusic=existsSync(meta.source)
const music=hasMusic?await readFile(meta.source):Buffer.alloc(0)
const assets={name:'fpv-assets',setup(b){
 b.onLoad({filter:/\.glb$/},async({path})=>({contents:gzipSync(await readFile(path),{level:9}),loader:'binary'}))
 // Allow the main colour & depth buffer, while still excluding recursive mirror views.
 b.onLoad({filter:/(lake|entry-reflection)\.js$/},async({path})=>({
  contents:(await readFile(path,'utf8')).replaceAll('args[0].getRenderTarget()','(args[0].getRenderTarget()&&!args[0].getRenderTarget().userData?.fpv)'),loader:'js'
 }))
}}
const {outputFiles:[bundle]}=await build({entryPoints:['src/fpv/flight.js'],format:'iife',bundle:true,plugins:[assets],loader:{'.jpg':'dataurl'},minify:true,write:false,target:'es2020',legalComments:'inline'})
const css=await readFile('src/fpv/controls.css','utf8')
const tag=await readFile('THIRD-PARTY.txt','utf8')
const html=`<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>暮色飞行 · 中国地质大学（武汉）未来城校区</title><style>html,body{margin:0;background:#111827;overflow:hidden}#view{display:block;width:100vw;height:100dvh}#loading{position:fixed;inset:0;display:grid;place-items:center;font:16px system-ui;color:#fdf6eb;letter-spacing:.12em}${css}</style></head><body><canvas id="view" tabindex="0"></canvas><div id="loading">未来城校区　·　准备黄昏航线</div><script>if(!location.search.includes("render"))window.musicData="${music.toString('base64')}";${bundle.text.replace(/<\/script/gi,'<\\/script')}</script></body></html><!--${tag}-->`
await mkdir('dist',{recursive:true})
await writeFile('dist/fpv.html',html)
export const hash=createHash('sha256').update(bundle.contents).digest('hex').slice(0,16)
console.log('FPV',hash,html.length,'bytes')
