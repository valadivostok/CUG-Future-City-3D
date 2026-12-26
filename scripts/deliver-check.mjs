// Run with no arguments from the source tree, or give two absolute file paths.
// No server or generated files are needed. A failed check exits non-zero.
import assert from 'node:assert/strict'
import {access} from 'node:fs/promises'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {chromium} from 'playwright-core'

const args=process.argv.slice(2)
assert.ok(!args.length||args.length===2,'Usage: node scripts/deliver-check.mjs [campus.html comparison.html]')
const files=args.length?args.map(p=>resolve(p)):['../dist/index.html','../work/reviews/深化模型对照.html'].map(p=>fileURLToPath(new URL(p,import.meta.url)))
await Promise.all(files.map(p=>access(p)))
const [tour,comparison]=files.map(p=>pathToFileURL(p).href)
const report={files,external:[],errors:[],pages:[]}
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})

async function widthCheck(page,selector){
  const overflow=await page.evaluate(selector=>{
    const clipped=Array.from(document.querySelectorAll(selector)).filter(el=>{
      const r=el.getBoundingClientRect()
      return !r.width||!r.height||r.left<-.5||r.right>innerWidth+.5
    }).map(el=>el.id||el.tagName)
    if(document.documentElement.scrollWidth>innerWidth)clipped.push('document')
    return clipped
  },selector)
  assert.deepEqual(overflow,[],'Horizontal overflow or hidden control: '+overflow.join(', '))
}
async function visit(page,url){
  await page.goto(url,{timeout:60000})
  assert.equal(await page.evaluate(()=>navigator.onLine),false,'Offline mode required')
}
async function checkCampus(page,stats){
  const started=Date.now()
  await visit(page,tour+'?check')
  await page.locator('#loading').waitFor({state:'hidden',timeout:60000})
  await page.waitForFunction(()=>window.campusCheck?.().triangles>0)
  stats.startupMs=Date.now()-started
  const state=()=>page.evaluate(()=>window.campusCheck())
  const initial=await state()
  assert.equal(initial.active,0)
  assert.deepEqual(initial.invalid,[])
  assert.ok(initial.calls>0&&initial.triangles>0)
  const stops=await page.evaluate(()=>window.campusStops())
  const thumbnails=await page.locator('#places .photo img').evaluateAll(async imgs=>{
    await Promise.all(imgs.map(img=>img.decode()))
    return imgs.filter(img=>img.naturalWidth>0&&img.naturalHeight>0).length
  })
  assert.equal(thumbnails,stops.length)
  stats.destinations=thumbnails
  stats.arrivals=[]
  await widthCheck(page,'#view, #mini, #air, #walk, .rail')
  for(const [alias,name] of [['二食堂','荟萃苑'],['科教楼二','崇实楼']]){
    const id=stops.findIndex(s=>s.name===name)
    assert.ok(id>=0,name+' missing')
    await page.locator('#mini').click()
    const search=page.locator('#searchPlace')
    await search.fill(alias)
    const result=page.locator('#results button').first()
    assert.equal(await result.textContent(),name)
    await widthCheck(page,'#atlas, #searchPlace, #chart, #results button')
    if(alias==='二食堂')await result.click()
    else await search.press('Enter')
    await page.locator('#atlas').waitFor({state:'hidden'})
    for(const walk of [false,true]){
      if(walk)await page.locator('#walk').click()
      const target=stops[id], [x,z]=walk?target.walk:[target.eye[0],target.eye[2]]
      await page.waitForFunction(({id,x,z,walk})=>{
        const s=window.campusCheck()
        return s.active===id&&s.walking===walk&&Math.hypot(s.position[0]-x,s.position[2]-z)<.12
      },{id,x,z,walk})
      assert.equal(await page.locator('#places [aria-current=true]').textContent(),name)
      assert.equal(await page.locator('#walk').getAttribute('aria-pressed'),String(walk))
      const s=await state()
      if(walk)assert.ok(s.passable,name+' walking position blocked')
      stats.arrivals.push({alias,name,walk,position:s.position})
    }
    await page.locator('#air').click()
    await page.waitForFunction(()=>!window.campusCheck().walking)
  }
  await page.locator('#home').click()
  await page.waitForFunction(()=>window.campusCheck().active===0)
  await page.locator('#labels').click()
  const origin=await state()
  const {width,height}=page.viewportSize()
  await page.mouse.move(width*.45,height*.52)
  await page.mouse.down()
  await page.mouse.move(width*.65,height*.48,{steps:4})
  await page.mouse.up()
  await page.waitForFunction(yaw=>Math.abs(window.campusCheck().rotation[1]-yaw)>.15,origin.rotation[1])
  await page.locator('#walk').click()
  await page.waitForFunction(()=>window.campusCheck().walking)
  const {position}=await state()
  await page.keyboard.down('w')
  try{
    await page.waitForFunction(([x,,z])=>{
      const p=window.campusCheck().position
      return Math.hypot(p[0]-x,p[2]-z)>.3
    },position)
  }finally{await page.keyboard.up('w')}
  assert.ok((await state()).passable)
  await widthCheck(page,'#view, #mini, #air, #walk')
  stats.dragAndWalk=true
}

async function checkComparison(page,stats){
  await visit(page,comparison)
  const select=page.locator('#sel')
  const count=await select.locator('option').count()
  assert.ok(count>0,'No comparison views')
  for(let i=0;i<count;i++){
    await select.selectOption({index:i})
    const pair=await page.evaluate(async()=>{
      const q=s=>document.querySelector(s)
      const a=q('#old'),b=q('#now')
      await Promise.all([a.decode(),b.decode()])
      return {
        title:q('h1').textContent,selected:q('#sel').selectedOptions[0].textContent,
        sameSize:a.naturalWidth===b.naturalWidth&&a.naturalHeight===b.naturalHeight&&a.naturalWidth>0,
        embedded:[a,b].every(im=>im.src.startsWith('data:image/'))
      }
    })
    assert.equal(pair.title,pair.selected)
    assert.ok(pair.sameSize&&pair.embedded,'Invalid comparison images for '+pair.title)
    await widthCheck(page,'#sel, #prev, #next, figure, #now, #old')
  }
  stats.pairs=count
  stats.decoded=count*2
  await page.locator('#next').click()
  assert.equal(await select.evaluate(el=>el.selectedIndex),0)
  await page.locator('#prev').click()
  assert.equal(await select.evaluate(el=>el.selectedIndex),count-1)
  const range=page.locator('input[type=range]')
  const r=await range.boundingBox()
  await page.mouse.move(r.x+r.width*.5,r.y+r.height*.5)
  await page.mouse.down()
  await page.mouse.move(r.x+r.width*.78,r.y+r.height*.5,{steps:5})
  await page.mouse.up()
  async function readSlider(){
    return range.evaluate(el=>{
      const rect=document.querySelector('figure').getBoundingClientRect()
      const bar=document.querySelector('#bar').getBoundingClientRect()
      return {value:el.valueAsNumber,bar:100*(bar.left-rect.left)/rect.width,clip:document.querySelector('#old').style.clipPath}
    })
  }
  const moved=await readSlider()
  assert.ok(moved.value>65&&Math.abs(moved.bar-moved.value)<.1)
  await range.press('ArrowLeft')
  const adjusted=await readSlider()
  assert.ok(adjusted.value<moved.value&&adjusted.clip!==moved.clip&&adjusted.bar<moved.bar)
  stats.slider={drag:moved.value,key:adjusted.value}
}

try{
  report.chrome=browser.version()
  for(const [width,height] of [[1360,850],[390,844]]){
    const context=await browser.newContext({viewport:{width,height},offline:true,serviceWorkers:'block',reducedMotion:'reduce'})
    try{
      context.on('request',r=>{
        if(/^https?:/i.test(r.url()))report.external.push(r.url())
      })
      context.on('page',page=>{
        page.on('websocket',ws=>report.external.push(ws.url()))
        page.on('pageerror',e=>report.errors.push(e.message))
        page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())})
      })
      const page=await context.newPage()
      const stats={width,height}
      report.pages.push(stats)
      await checkCampus(page,stats)
      await checkComparison(page,stats)
    }finally{await context.close()}
  }
  assert.deepEqual(report.external,[])
  assert.deepEqual(report.errors,[])
  report.passed=true
}finally{
  await browser.close()
  console.log(JSON.stringify(report,null,2))
}
