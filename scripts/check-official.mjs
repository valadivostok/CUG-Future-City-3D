import {chromium} from 'playwright-core'
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const base=resolve('work/reviews',process.argv[2]||'official-final')
const url=file=>pathToFileURL(resolve(file)).href
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true})
const errors=[],stats={errors,shots:0}
try{
  const page=await browser.newPage({offline:true,viewport:{width:1320,height:850}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await page.goto(url(base+'/实景对照.html'))
  const sel=page.locator('#views'),count=await sel.locator('option').count()
  assert.ok(count>=40)
  for(let i=0;i<count;i++){
    await sel.selectOption({index:i})
    await page.evaluate(async()=>{
      const imgs=Array.from(document.querySelectorAll('img'))
      if(imgs.length!==3)throw Error('Missing old camera')
      await Promise.all(imgs.map(el=>el.decode()))
    })
    stats.shots+=3
  }
  await sel.selectOption({index:1})
  for(const width of [1320,390,320]){
    await page.setViewportSize({width,height:844})
    await page.locator('#wipe').focus()
    await page.keyboard.press('Home')
    assert.equal(await page.locator('#wipe').inputValue(),'0')
    await page.keyboard.press('ArrowRight')
    await page.locator('#whole').click()
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
    await page.screenshot({path:base+'/pairs-'+width+'.png',fullPage:true})
  }
  const ref=JSON.parse(await readFile('work/references/official/index.json','utf8')).scenes
  await page.goto(url('dist/index.html')+'?check')
  await page.waitForSelector('#loading',{state:'hidden',timeout:50000})
  await page.locator('#mini').click()
  const ids=await page.locator('#refScene option').evaluateAll(options=>options.map(o=>o.value))
  assert.deepEqual(ids.sort(),ref.map(r=>String(r.scene)).sort())
  for(const scene of ref){
    await page.locator('#refScene').selectOption(String(scene.scene))
    assert.equal(await page.locator('#openScene').getAttribute('href'),'https://visitfcc.cug.edu.cn/map/?scene_id='+scene.scene)
  }
  stats.pairs=count;stats.urls=ids.length
  assert.deepEqual(errors,[])
  console.log(stats)
}finally{
  await writeFile(base+'/official.json',JSON.stringify(stats,null,2))
  await browser.close()
}
