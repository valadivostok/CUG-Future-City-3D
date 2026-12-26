import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1230,height:830},offline:true})
 await page.goto(pathToFileURL(resolve(process.argv[2]||'work/reviews/校园实景复核.html')).href)
 const select=page.locator('select'),n=await select.locator('option').count()
 for(let i=0;i<n;i++){
   await select.selectOption(String(i))
   await page.evaluate(async()=>Promise.all([...document.images].map(im=>im.decode())))
   if(i===5)await page.screenshot({path:'work/reviews/compact2/reference.jpg',type:'jpeg',quality:91})
 }
 await page.locator('button:last-child').click()
 assert.equal(await select.inputValue(),'0')
 await page.setViewportSize({width:390,height:844})
 await page.locator('button').first().click()
 assert.equal(await select.inputValue(),String(n-1))
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 console.log(n,'reference pairs decoded, both controls work')
}finally{await browser.close()}
