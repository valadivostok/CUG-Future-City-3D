// Exercise mobile controls and keyboard search independently of the main tour.
import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const out='work/reviews/'+(process.argv[2]||'compact')
await mkdir(out,{recursive:true})
const results={checks:[],errors:[]}
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,offline:true,reducedMotion:'reduce'})
 page.on('pageerror',error=>results.errors.push(error.message))
 page.on('console',e=>{if(e.type()==='error')results.errors.push(e.text())})
 await page.goto(pathToFileURL(resolve('dist/index.html')).href+'?check')
 await page.waitForSelector('#loading',{state:'hidden',timeout:60000})
 const shot=name=>page.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:88})
 for(const [width,height] of [[390,844],[320,568],[568,320],[740,360],[844,390],[1024,768]]){
   await page.setViewportSize({width,height})
   await page.locator('#air').click()
   await page.locator('#walk').click()
   await page.waitForTimeout(400)
   const issues=await page.evaluate(()=>{
     const selectors=['#stick','.rail','#north','#hint','#mini','.zoom','.tools','nav','header']
     const rects=selectors.map(q=>[q,document.querySelector(q).getBoundingClientRect()])
     const issues=[]
     for(let i=0;i<rects.length;i++){
       const [key,r]=rects[i]
       if(!r.width||r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)issues.push('bounds '+key)
       for(const [name,b] of rects.slice(i+1)){
         if(Math.min(b.right,r.right)-Math.max(b.left,r.left)>1&&Math.min(b.bottom,r.bottom)-Math.max(b.top,r.top)>1)issues.push([key,name])
       }
     }
     return issues
   })
   results.checks.push({width,height,issues})
   await shot('controls-'+width)
   await page.keyboard.press('/')
   await page.waitForSelector('#searchPlace:focus',{timeout:2500})
   assert.equal(await page.locator('#refScene option').count(),47)
   await page.locator('#refScene').selectOption('71472801')
   assert.equal(await page.locator('#openScene').getAttribute('href'),'https://visitfcc.cug.edu.cn/map/?scene_id=71472801')
   await page.locator('#searchPlace').fill('观水桥')
   assert.equal(await page.locator('#refScene').inputValue(),'71590151')
   await page.locator('#searchPlace').fill('科教 楼２')
   assert.equal(await page.locator('#refScene').inputValue(),'71590138')
   assert.equal(await page.locator('#results button').allTextContents().then(a=>a.join()),'崇实楼')
   await page.locator('#searchPlace').fill('食堂')
   await page.keyboard.press('ArrowDown')
   await page.keyboard.press('ArrowDown')
   await shot('search-'+width)
   assert.equal(await page.evaluate(()=>document.activeElement.textContent),'集锦园')
   await page.keyboard.press('Enter')
   await page.waitForFunction(()=>window.campusCheck().active===23)
   await page.locator('#mini').click()
   assert.equal(await page.locator('#searchPlace').inputValue(),'')
   assert.equal(await page.locator('#resultCount').textContent(),(await page.evaluate(()=>window.campusStops().length)-1)+' 个地点')
   await page.keyboard.press('Escape')
   await page.locator('#home').click()
 }
 console.log(JSON.stringify(results))
 assert.deepEqual(results.errors,[])
 assert.ok(results.checks.every(c=>!c.issues.length))
}finally{
 await writeFile(out+'/mobile.json',JSON.stringify(results,null,2))
 await browser.close()
}
