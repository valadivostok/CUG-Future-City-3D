// Refresh just the new shortcut images from actual Three.js captures.
import { chromium } from 'playwright-core'
import { writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const sources={
  shi:'shi',hui:'hui',zhi:'zhi',second:'door2',food:'lattice',
  staff:'staffStair',service:'service',zhengxin:'zhengxin',energy:'energy',
  li:'liDoor',xin:'chongxin',yu:'yu',
  reeds:'wetland',shelter:'pond',guan:'guan',theatre:'hyCourt',activity:'hyEast'
}
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true})
try{
  const page=await browser.newPage({viewport:{width:320,height:212},deviceScaleFactor:1})
  for(const [name,path] of Object.entries(sources)){
    const view=(process.argv[2]||'sunrise2')+'/'+path
    const file=pathToFileURL(resolve('work/reviews/'+view+'.jpg')).href
    await page.goto(file)
    await page.evaluate(async()=>{
      const image=document.images[0];await image.decode()
      image.removeAttribute('width');image.removeAttribute('height')
      image.style='position:fixed;inset:0;margin:0;object-fit:cover;width:100vw;height:100vh;max-width:none;max-height:none'
    })
    await writeFile('photos/model-'+name+'.jpg',await page.screenshot({type:'jpeg',quality:86}))
  }
}finally{await browser.close()}
