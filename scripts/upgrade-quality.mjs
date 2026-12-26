import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const out='output/upgrade/quality'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--mute-audio','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1600,height:900},offline:true,reducedMotion:'reduce'})
const report={errors:[],motion:[],switches:[],fpv:[],phone:[]}
page.on('pageerror',e=>report.errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,850))})
const url=file=>pathToFileURL(resolve('dist/'+file+'.html')).href
const profiles=['performance','balanced','high']
const settle=()=>page.evaluate(async()=>{for(let i=0;i<5;i++)await new Promise(requestAnimationFrame)})
try{
  await page.goto(url('index')+'?check')
  await page.waitForFunction(()=>window.campusCheck,null,{timeout:80000})
  report.gpu=await page.evaluate(()=>{const gl=document.querySelector('#view').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)})
  // Warm the same orbit before collecting frame times, so lazy creation of
  // shader variants is not charged to whichever profile is measured first.
  await page.locator('#view').focus()
  await page.keyboard.down('e')
  await page.evaluate(async()=>{for(let i=0;i<130;i++)await new Promise(requestAnimationFrame)})
  await page.keyboard.up('e')
  await page.locator('#home').click();await settle()
  for(const name of [...profiles,'performance','high','balanced','high']){
    await page.locator('#help').click()
    await page.locator('#quality').selectOption(name)
    await page.keyboard.press('Escape')
    await page.locator('#home').click()
    await page.waitForFunction(()=>Math.abs(campusCheck().position[0]+81)<.001)
    await settle()
    const s=await page.evaluate(()=>campusCheck())
    assert.equal(s.profile.name,name)
    report.switches.push({name,memory:s.memory})
    if(report.switches.length>3)continue
    // Warm this profile as well: direct rendering and offscreen MSAA use
    // different pipelines. Avoid the still-camera probe during this orbit.
    await page.keyboard.down('e')
    await page.evaluate(async()=>{for(let i=0;i<100;i++)await new Promise(requestAnimationFrame)})
    await page.keyboard.up('e')
    await page.locator('#home').click()
    await page.waitForFunction(()=>Math.abs(campusCheck().position[0]+81)<.001)
    await settle()
    const ready=await page.evaluate(()=>campusCheck())
    await page.keyboard.down('e')
    const data=await page.evaluate(async()=>{
      const t=[],p=[]
      for(let i=0;i<114;i++){
        const time=await new Promise(requestAnimationFrame)
        if(i>=13){t.push(time);p.push(campusCheck().position.map(v=>v.toFixed(5)).join(','))}
      }
      const delta=t.slice(1).map((v,i)=>v-t[i]).sort((a,b)=>a-b)
      return {frames:delta.length,unique:new Set(p).size,fps:1000*delta.length/(t.at(-1)-t[0]),median:delta[50],p95:delta[94]}
    })
    await page.keyboard.up('e')
    report.motion.push({...data,...ready})
    console.log(name,data.fps,data.unique,ready.triangles,ready.width,ready.height)
    assert(data.unique>75)
    const shot=await page.evaluate(()=>inspectCampus([-12,3,-178],[0,4,-159]))
    writeFileSync(out+'/'+name+'.jpg',Buffer.from(shot.jpeg.split(',')[1],'base64'))
  }
  for(const warm of [1,0,1,0]){
    await page.locator('#light').click();await settle()
    const {warm:observed,memory,environment}=await page.evaluate(()=>campusCheck())
    assert.equal(observed,warm)
    report.switches.push({warm,memory,environment})
  }
  await page.goto(url('fpv'))
  const el=page.locator('[data-id="quality"]')
  await el.waitFor({timeout:80000})
  for(const name of profiles){
    await el.selectOption(name)
    await settle()
    const dims=await page.evaluate(()=>{const c=document.querySelector('#view');return [c.width,c.height,c.getContext('webgl2').isContextLost()]})
    report.fpv.push({name,dims})
    assert.equal(dims[2],false)
  }
  for(const width of [820,390,320]){
    await page.setViewportSize({width,height:740});await settle()
    const bounds=await page.evaluate(()=>[...document.querySelectorAll('.fpv-row button,.fpv-row select')].flatMap(e=>{
      const b=e.getBoundingClientRect()
      return b.width?[{id:e.dataset.id,x:b.x,right:b.right}]:[]
    }))
    report.phone.push({width,bounds})
    for(let i=0;i<bounds.length;i++)assert(bounds[i].right<=width+1&&bounds[i].x>=0&&(!i||bounds[i].x+1>=bounds[i-1].right))
  }
  assert.deepEqual(report.errors,[])
}finally{
  writeFileSync(out+'/report.json',JSON.stringify(report,null,2))
  await browser.close()
}
