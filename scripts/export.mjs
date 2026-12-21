import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
const {outputFiles}=await build({entryPoints:['scripts/model.js'],bundle:true,format:'iife',write:false,loader:{'.jpg':'dataurl','.glb':'binary'}})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true})
try{
  const page=await browser.newPage()
  await page.addScriptTag({content:outputFiles[0].text})
  const result=await page.evaluate(()=>window.exportCampus())
  console.log('GLB import verified',result)
  const buffers=[]
  for(let i=0;i<result.length;i+=1048576)buffers.push(Buffer.from(await page.evaluate(i=>window.chunk(i,1048576),i),'base64'))
  const bytes=Buffer.concat(buffers)
  if(bytes.length!==result.length||bytes.readUInt32LE(8)!==bytes.length)throw Error('Truncated GLB')
  await mkdir('dist',{recursive:true})
  await writeFile('dist/CUG-Future-City.glb',bytes)
}finally{await browser.close()}
