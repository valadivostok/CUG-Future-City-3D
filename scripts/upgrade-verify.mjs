// Run with node scripts/upgrade-verify.mjs. No HTTP server or network access.
import {chromium} from 'playwright-core'
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const root=new URL('../output/upgrade/',import.meta.url)
const local=path=>new URL(path,root)
const url=local('index.html').href
const report={ok:false,expectedPairs:59,checkedPairs:0,fpvPairs:0,checks:{},pairs:[],errors:[]}
let browser
try{
  const stages=['before','after']
  const [before,after]=stages.map(s=>JSON.parse(readFileSync(local(s+'/review.json'),'utf8')))
  assert.deepEqual(after.views,before.views,'The capture cameras or FPV timestamps differ')
  assert.equal(after.views.length,16)
  assert.deepEqual(after.views.slice(-2).map(v=>v[0]),['15-fence','16-bridge'])
  report.regions=after.views.length
  report.checks.cameraDefinitionsMatch=true
  const pairs=after.views.flatMap(([id,...poses],i)=>{
    const time=poses.at(-1)
    const kinds=['air','walk','close']
    if(time!=null)kinds.push('fpv')
    return kinds.map(kind=>({i,id,kind,stem:id+'-'+kind,time:kind==='fpv'?time:undefined}))
  })
  assert.equal(pairs.length,report.expectedPairs)
  for(const stage of stages){
    const files=readdirSync(local(stage+'/')).filter(x=>x.endsWith('.jpg'))
    assert.deepEqual(files.sort(),pairs.map(p=>p.stem+'.jpg').sort(),stage+' file inventory')
  }
  report.checks.files=2*pairs.length
  browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true})
  const page=await browser.newPage({viewport:{width:1366,height:768},offline:true})
  page.setDefaultTimeout(8000)
  page.on('pageerror',e=>report.errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())})
  page.on('request',r=>{if(!r.url().startsWith(root.href))report.errors.push('Non-local request '+r.url())})
  const click=selector=>page.locator(selector).click()
  async function checkPair(stem){
    await page.locator('#frame[aria-busy=false]').waitFor()
    assert.equal(await page.locator('.alert').isVisible(),false,stem+' failed to load')
    const images=await page.evaluate(async()=>{
      const image=async(id,link)=>{
        const el=document.getElementById(id)
        await el.decode()
        return {url:el.currentSrc,href:document.getElementById(link).href,width:el.naturalWidth,height:el.naturalHeight}
      }
      return Promise.all([image('old','openOld'),image('fresh','openNew')])
    })
    const size=[]
    for(const [i,img] of images.entries()){
      const expected=local(stages[i]+'/'+stem+'.jpg').href
      assert.equal(img.url,expected)
      assert.equal(img.href,expected)
      assert.ok(img.width>0&&img.width*9===img.height*16,stem+' must be 16:9')
      size.push(img.width+'×'+img.height)
    }
    return size
  }
  await page.goto(url+'#14-lane')
  assert.equal(await page.locator('#title').innerText(),'宿舍楼后小路')
  assert.equal(await page.inputValue('#select'),'13')
  await checkPair('14-lane-air')
  report.checks.deepLink='#14-lane'
  const lane=page.locator('#walkLane')
  assert.ok(await lane.isVisible())
  assert.equal(await lane.getAttribute('href'),'../../dist/index.html#rear-lane')
  report.checks.laneEntry='#rear-lane'
  await page.goto(url+'#15-fence')
  await page.locator('#title').filter({hasText:'校园外围栅栏'}).waitFor()
  assert.equal(await page.inputValue('#select'),'14')
  assert.equal(await lane.isVisible(),false)
  await checkPair('15-fence-air')
  report.checks.fenceDeepLink='#15-fence'
  await page.goto(url+'#16-bridge')
  await page.locator('#title').filter({hasText:'镜湖东侧步行桥'}).waitFor()
  assert.equal(await page.inputValue('#select'),'15')
  await checkPair('16-bridge-air')
  report.checks.bridgeDeepLink='#16-bridge'
  assert.ok(await page.locator('#crossBridge').isVisible())
  assert.equal(await page.locator('#crossBridge').getAttribute('href'),'../../dist/index.html#east-bridge')
  assert.equal(await page.locator('#places button').count(),report.regions)
  assert.equal(await page.locator('#select option').count(),report.regions)
  await page.locator('#places img').evaluateAll(images=>Promise.all(images.map(img=>img.decode())))
  report.checks.thumbnails=report.regions
  for(const {i,id,kind,stem,time} of pairs){
    if(kind==='air'){
      await click('#places button:nth-child('+(i+1)+')')
      assert.equal(await page.locator('#number').innerText(),id.slice(0,2))
      assert.equal(await page.locator('[data-view=fpv]').isVisible(),i<11)
    }
    await click('[data-view='+kind+']')
    const [oldSize,newSize]=await checkPair(stem)
    if(time!=null){
      // Filtered re-exports can have a partial samples table.
      for(const capture of [before,after])if(capture.samples[stem])assert.equal(capture.samples[stem].t,time)
      report.fpvPairs++
    }
    report.pairs.push({file:stem+'.jpg',oldSize,newSize,time})
    report.checkedPairs++
  }
  assert.equal(report.fpvPairs,11)
  const slider=page.locator('#slide')
  const split=async value=>{
    assert.equal(+await slider.inputValue(),value)
    const clip=await page.locator('#old').evaluate(el=>getComputedStyle(el).clipPath)
    assert.equal(clip,'inset(0px '+(100-value)+'% 0px 0px)')
  }
  for(const value of [100,0,50]){
    await click('[data-split="'+value+'"]')
    await split(value)
  }
  const {x,y,width,height}=await slider.boundingBox()
  await page.mouse.move(x+width*.5,y+height*.5)
  await page.mouse.down()
  await page.mouse.move(x+width*.23,y+height*.5,{steps:8})
  await page.mouse.up()
  const n=+await slider.inputValue()
  assert.ok(Math.abs(n-23)<=2)
  await split(n)
  await slider.press('ArrowRight')
  await split(n+1)
  await slider.dblclick()
  await split(50)
  report.checks.slider={dragPercent:n,keyboardPercent:n+1,resetPercent:50}
  await click('#expand')
  await page.locator('#viewer.large').waitFor()
  await page.setViewportSize({width:812,height:375})
  await click('#exit')
  await page.locator('#viewer.large').waitFor({state:'detached'})
  report.checks.expandedView=true
  await page.setViewportSize({width:390,height:844})
  await click('#next')
  await checkPair('01-campus-close')
  await page.selectOption('#select','13')
  await click('[data-view=walk]')
  await checkPair('14-lane-walk')
  assert.ok(await lane.isVisible())
  await click('#next')
  await checkPair('15-fence-walk')
  assert.equal(await lane.isVisible(),false)
  assert.equal(await page.locator('[data-view=fpv]').isVisible(),false)
  await click('[data-view=close]')
  await checkPair('15-fence-close')
  await click('[data-view=air]')
  await checkPair('15-fence-air')
  await click('#next')
  assert.equal(await page.locator('[data-view=fpv]').isVisible(),false)
  await checkPair('16-bridge-air')
  await click('[data-view=walk]')
  await checkPair('16-bridge-walk')
  await click('[data-view=close]')
  await checkPair('16-bridge-close')
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await click('#prev')
  await checkPair('15-fence-close')
  await click('#prev')
  await checkPair('14-lane-close')
  assert.ok(await lane.isVisible())
  report.checks.mobileNavigation=true
  report.ok=report.errors.length===0
}catch(e){
  report.errors.push(e.message)
}finally{
  await browser?.close()
  writeFileSync(local('comparison.json'),JSON.stringify(report,null,2)+'\n')
  console.log('Comparison',report.checkedPairs+'/'+report.expectedPairs,report.checks,report.errors)
  if(!report.ok)process.exitCode=1
}
