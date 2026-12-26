import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--mute-audio']})
const report={errors:[],sizes:[]}
try{
 const p=await b.newPage({offline:true,viewport:{width:1280,height:720}})
 p.setDefaultTimeout(50000)
 p.on('pageerror',e=>report.errors.push(e.message))
 await p.addInitScript(()=>{const A=window.Audio;window.Audio=class extends A{constructor(...args){super(...args);window.track=this}}})
 await p.goto(pathToFileURL(resolve('dist/index.html')).href)
 await p.waitForSelector('#loading',{state:'hidden'})
 for(const [width,height] of [[1280,720],[1024,768],[820,660],[690,600],[390,844],[320,568]]){
  await p.setViewportSize({width,height})
  const overlaps=await p.evaluate(()=>{
   const r=document.querySelector('nav').getBoundingClientRect()
   return ['header','.tools','#north'].filter(s=>{
    const b=document.querySelector(s).getBoundingClientRect()
    return Math.min(r.right,b.right)>Math.max(r.left,b.left)+1&&Math.min(r.bottom,b.bottom)>Math.max(r.top,b.top)+1
   })
  })
  report.sizes.push({width,overlaps})
 }
 await p.setViewportSize({width:1280,height:720})
 await p.locator('#fpvLink').click()
 const ui=id=>p.locator('[data-id="'+id+'"]')
 const click=id=>ui(id).click()
 await ui('start').waitFor()
 await p.waitForTimeout(500)
 await p.screenshot({path:'work/fpv/viewer.jpg'})
 await click('start')
 await p.waitForFunction(()=>window.track.currentTime>.38&&!track.paused)
 await click('play')
 assert(await p.evaluate(()=>track.paused))
 await click('chapters');await ui('chaptersMenu').locator('button').filter({hasText:'图书馆'}).first().click()
 await p.waitForFunction(()=>track.currentTime>98&&!track.paused)
 await click('sound');assert(await p.evaluate(()=>track.muted))
 await click('rate');await ui('rateMenu').locator('button').last().click()
 report.speed=await p.evaluate(()=>track.playbackRate)
 await click('free');await p.waitForTimeout(600)
 await p.keyboard.down('w');await p.waitForTimeout(500);await p.keyboard.up('w')
 await p.mouse.move(580,360);await p.mouse.down();await p.mouse.move(660,330,{steps:8});await p.mouse.up()
 await click('auto');await click('replay')
 await p.waitForFunction(()=>track.currentTime<5)
 await click('export');report.video=await ui('download').getAttribute('href')
 await p.keyboard.press('Escape');await p.keyboard.press('h');await p.waitForTimeout(600)
 assert(await p.locator('#fpv').evaluate(e=>e.classList.contains('fpv-hidden')))
 await p.keyboard.press('h')
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(500)
 await p.screenshot({path:'work/fpv/phone.jpg'})
 assert.deepEqual(report.errors,[])
 assert(report.sizes.every(s=>!s.overlaps.length))
}finally{console.log(report);await writeFile('work/fpv/ui-check.json',JSON.stringify(report,null,2));await b.close()}
