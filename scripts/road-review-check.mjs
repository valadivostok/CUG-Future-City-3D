import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out='output/roads/'
const url=pathToFileURL(resolve(out+'index.html')).href
const shots=stage=>JSON.parse(readFileSync(out+stage+'/review.json')).results
const a=shots('before'),b=shots('after')
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true})
const errors=[],pairs=[],report={pairs,errors}
try{
 const p=await browser.newPage({viewport:{width:1440,height:900},offline:true})
 p.setDefaultTimeout(9500)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))})
 await p.goto(url+'#hall')
 const buttons=p.locator('#places button')
 assert.equal(await buttons.count(),19)
 for(let i=0;i<19;i++){
   await buttons.nth(i).click()
   const id=new URL(p.url()).hash.slice(1)
   await p.waitForFunction(key=>['old','fresh'].every(name=>{
     const im=document.getElementById(name)
     return im.src.endsWith('/'+key+'.jpg')&&im.complete&&im.naturalWidth===1920&&im.naturalHeight===1080
   }),id)
   assert.deepEqual(a[id].camera,b[id].camera)
   assert.equal(await p.locator('#old').getAttribute('src'),'before/'+id+'.jpg')
   assert.equal(await p.locator('#fresh').getAttribute('src'),'after/'+id+'.jpg')
   if(!i){
     await p.screenshot({path:out+'viewer.jpg',quality:91})
     await p.locator('[data-split="0"]').click()
     assert.equal(await p.inputValue('#slide'),'0')
     await p.locator('#slide').press('ArrowRight')
     assert.equal(await p.inputValue('#slide'),'1')
     await p.locator('[data-split="50"]').click()
     await p.locator('#expand').click()
     await p.locator('#viewer.large').waitFor()
     await p.setViewportSize({width:812,height:375})
     await p.locator('#exit').click()
     await p.locator('#viewer.large').waitFor({state:'detached'})
     await p.setViewportSize({width:1440,height:900})
   }
   assert.match(await p.locator('#ref').getAttribute('href'),/^https:\/\/visitfcc\.cug\.edu\.cn\/map\/\?scene_id=\d+$/)
   pairs.push(id)
 }
 assert.equal(new Set(pairs).size,19)
 await p.setViewportSize({width:390,height:844})
 await p.locator('#next').click()
 assert.equal(new URL(p.url()).hash,'#hall')
 await p.selectOption('#select','1')
 await p.waitForFunction(()=>document.getElementById('fresh').src.endsWith('/bridge.jpg'))
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 report.mobile=true
 // Load both new tour anchors directly from the file URL and move forward.
 await p.setViewportSize({width:1280,height:720})
 p.setDefaultTimeout(60000)
 for(const [id,dir,expectedX,expectedZ] of [['hall-road',1,108.5,-62.8],['library-avenue',-1,97.5,19]]){
   await p.goto(pathToFileURL(resolve('dist/index.html')).href+'?check#'+id)
   await p.waitForFunction(()=>window.campusCheck&&campusCheck().walking)
   await p.waitForFunction(([u,v])=>{
     const [x,y,z]=campusCheck().position
     return Math.hypot(x-u,z-v,y-1.72)<.001
   },[expectedX,expectedZ])
   const start=await p.evaluate(()=>campusCheck().position)
   await p.keyboard.down('w')
   await p.waitForFunction(([z,d])=>(campusCheck().position[2]-z)*d>5,[start[2],dir],{timeout:18000})
   await p.keyboard.up('w')
   const end=await p.evaluate(()=>campusCheck().position)
   assert.ok(Math.abs(end[1]-1.72)<.01)
   report[id]={start,end}
 }
 assert.deepEqual(errors,[])
 report.ok=true
} catch(e){errors.push(e.message);process.exitCode=1}
finally{
 await browser.close()
 writeFileSync(out+'comparison.json',JSON.stringify(report,null,2))
 console.log(report)
}
