import {chromium} from 'playwright-core'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
page.on('pageerror',e=>console.log('error:',e.stack))
page.on('console',m=>{if(!m.text().includes('ReadPixels'))console.log(m.type(),m.text().slice(0,800))})
await page.goto(pathToFileURL(path.resolve('dist/index.html')).href+'?check')
await page.waitForSelector('#loading',{state:'hidden',timeout:35000})
for(let cmd of process.argv.slice(2)){
  if(cmd.includes('x')&&/^\d+x\d+$/.test(cmd)){
    const [width,height]=cmd.split('x').map(Number)
    await page.setViewportSize({width,height})
  }else if(/^\d+$/.test(cmd))await page.locator('.photo').nth(Number(cmd)).evaluate(el=>el.click())
  else if(cmd!=='open')await page.locator('#'+cmd).evaluate(el=>el.click())
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  console.log(cmd,await page.evaluate(()=>window.campusCheck()))
  await page.screenshot({path:'work/'+cmd+'.png',timeout:30000})
}
}finally{await browser.close()}
