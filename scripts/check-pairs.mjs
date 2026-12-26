import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1280,height:820}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL(resolve(process.argv[2]||'dist/同机位对照.html')).href)
 const count=await page.locator('#sel option').count()
 assert(count>15)
 for(let i=0;i<count;i++){
   await page.locator('#sel').selectOption(String(i))
   await page.evaluate(()=>Promise.all(Array.from(document.images,img=>img.decode())))
   assert(await page.evaluate(()=>Array.from(document.images).every(i=>i.naturalWidth===1280)))
 }
 await page.keyboard.press('Tab')
 await page.locator('#next').click()
 assert.equal(await page.locator('#sel').inputValue(),'0')
 for(const width of [1360,390,320]){
  await page.setViewportSize({width,height:850})
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth))
 }
 assert.deepEqual(errors,[])
 console.log('Verified offline image pairs',count)
}finally{await browser.close()}
