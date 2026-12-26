import {sw} from '../src/southwest.js'
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const folder='work/reviews/'+(process.argv[2]||'walk-check')
await mkdir(folder,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const errors=[]
const report={errors}
try{
  const page=await browser.newPage({viewport:{width:1360,height:850},reducedMotion:'reduce'})
  const shot=name=>page.screenshot({path:folder+'/'+name+'.jpg',type:'jpeg',quality:90})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const url=process.env.TEST_URL||pathToFileURL(resolve('dist/index.html')).href
  const start=Date.now()
  await page.goto(url+'?check')
  await page.waitForSelector('#loading',{state:'hidden',timeout:60000})
  report.loadMs=Date.now()-start
  report.initial=await page.evaluate(()=>window.campusCheck())
  report.renderer=await page.evaluate(()=>{
    const gl=document.querySelector('#view').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info')
    return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
  })
  const stops=await page.evaluate(()=>window.campusStops())
  console.log('Initial state',report.renderer,report.initial.invalid)
  const routes={
    csEastStep:[[-120.2999, -87.1047], [-145.6364, -101.2136], [-141.3064, -108.9893]],
    csRamp:[[-187.3851, -147.2394], [-198.8183, -126.7081]],
    csDoor:[[-215.5342, -136.0166], [-197.8424, -126.1647]],
    csPortal:[[-185.6624, -67.8753], [-172.9984, -90.617]],
    csSide:[[-195.5939, -145.5153], [-217.4871, -106.2001]],

    jsStairs:[[-128,-12],[-145,-12]],jsPool:[[-128,-12],[-122.72,-5.99],[-119.43,-2.24]],
    bank:[[117.21,-131.79],[121,-128],[123,-124],[123,-119],[118,-111],[112,-92]],
    gallery:[[12,-160],[87,-160]],tcLobby:[[15.8,-137],[22.6,-137]],gymLeft:[[257.75,-86],[257.75,-100]],gymRight:[[264.25,-86],[264.25,-100]],
    bridgeApproach:[[87.79,-161.21],[117.21,-131.79]],
    theatre:[[155,-52],[155,3]],
    theatreLane:[[110,-49],[189,-49]],
    auditorium:[[131,27],[131,10.99]],
    yiSteps:[[125.2,-247],[125.2,-267]],
    yiRamp:[[118.175,-259],[118.175,-267]],
    southPortal:[[0,31],[0,17.64]],
    westSteps:[[-61,-3.7],[-34.2,-3.7]],
    eastSeats:[[68,12],[35,12]],
    shi:[[-9.7,-194.3],[-25.84,-194.3]],
    hui:[[-10.4,-125.7],[-25.84,-125.7]],
    zhi:[[19,-279.5],[37.83,-279.5]],
    lane:[[-23,-160],[-92,-160]],
    sunken:[[6.5,88],[6.5,97.32]],
    food:[[-.48,88],[-.48,96.48]],
    second:[sw(-28,9),sw(-28,23.4)],
    staff:[[214.4,-68.2],[214.4,-47]],
    staffLobby:[[199,-50],[215,-50]],
    hall:[[-67.78,-248],[-67.78,-260.65]],
    east:[[-30,-282],[-44.52,-282]],
    ramp:[[-63.19,-251],[-63.19,-257.64]],
    dorm:[[-92,43],[-92,63]],
    reeds:[[-114,-2],[-108,2.55],[-96,2.55],[-88.8,1.04],[-81.65,-1.1],[-76.15,-5.61],[-76.1,-12.1],[-68.1,-12.1],[-68.1,-20.1],[-61.1,-20.1],[-61.1,-27.6]],
    chongli:[[-151.5,-195],[-145.31,-195]],
    xin:[[-221.8,-212],[-225.95,-212]]
  }
  // The two real doors flank a structural pier. Check the obstacles as well
  // as both free paths, so removing collisions cannot make this test pass.
  const barriers=[[-204.3416,-119.9404],[-196.2843,-135.0261],[261,-99],[261,-84.34],[102.5+3.95*Math.SQRT1_2,-146.5-3.95*Math.SQRT1_2]]
  report.barriers=await page.evaluate(p=>window.groundSamples(p),barriers)
  if(report.barriers.some(s=>s.passable))errors.push('Missing pier, planter or bridge rail')
  for(const offset of [-3,-1.5,1.5,3]){
    const d=offset*Math.SQRT1_2
    routes['bridge'+offset]=routes.bridgeApproach.map(([x,z])=>[x-d,z+d])
  }
  for(const r of [12,20])routes['garden'+r]=Array.from({length:67},(_,i)=>{
    const a=.18+i*.071
    return [119+1.13*r*Math.cos(a),-201+.9*r*Math.sin(a)]
  })
  const {csSlope}=await import('../src/chongshan-site.js')
  routes.csSwitchback=Array.from({length:97},(_,j)=>{
    const i=Math.min(5,Math.floor(j/16)),v=j/16-i
    return csSlope(j/96,i%2?.94-.87*v:.07+.87*v)
  }).reverse()
  report.routes={}
  for(const [key,path] of Object.entries(routes)){
    const points=[]
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i],n=Math.ceil(Math.hypot(x-u,z-v)*10)
      for(let j=0;j<=n;j++)points.push([x+(u-x)*j/n,z+(v-z)*j/n])
    }
    const data=await page.evaluate(p=>window.groundSamples(p),points)
    const blocked=data.filter(s=>!s.passable),gap=Math.max(...data.slice(1).map((s,i)=>Math.abs(s.height-data[i].height)))
    report.routes[key]={samples:data.length,blocked:blocked.length,first:blocked[0],minHeight:Math.min(...data.map(s=>s.height)),maxHeight:Math.max(...data.map(s=>s.height)),gap}
  }
  if(Math.abs(report.routes.sunken.minHeight+2.4)>.01)errors.push('Lower lobby level')
  for(const [name,h] of Object.entries({csEastStep:7.63,csDoor:5.02,csRamp:5.02,csPortal:1.47,westSteps:4.92,eastSeats:4.92,food:.81,second:.6,shi:1.65,hui:1.35,zhi:.3,staff:4.86,bridgeApproach:.86,theatre:4.08,auditorium:.45,yiSteps:.3,yiRamp:.3,gymLeft:.42,gymRight:.42}))
    if(Math.abs(report.routes[name].maxHeight-h)>.01)errors.push(name+' floor level')
  console.log(report.routes)
  report.views=[]
  for(const [width,height] of [[1360,850],[390,844]]){
    await page.setViewportSize({width,height})
    await page.locator('#mini').click()
    await page.waitForTimeout(250)
    await shot('map-'+width)
    const collisions=await page.evaluate(()=>{
      const b=Array.from(document.querySelectorAll('#chart button:not([hidden])')).map(el=>({name:el.textContent,r:el.getBoundingClientRect()}))
      return b.flatMap(({name,r},i)=>b.slice(i+1).filter(({r:q})=>r.left<q.right&&r.right>q.left&&r.top<q.bottom&&r.bottom>q.top).map(({name:m})=>[name,m]))
    })
    console.log('Map overlaps',width,collisions)
    if(collisions.length)errors.push(JSON.stringify(collisions))
    const input=page.locator('#searchPlace')
    await input.fill('材化')
    assert.equal(await page.locator('#results button').textContent(),'崇理楼（材料与化学学院）')
    if(width===390)await shot('search-390')
    await input.press('Enter')
    await page.waitForFunction(()=>window.campusCheck().active===18)
    for(const walk of [true,false]){
      await page.locator(walk?'#walk':'#air').click()
      for(let id=1;id<stops.length;id++){
        await page.locator('#places button').nth(id).evaluate(el=>el.click())
        await page.waitForFunction(({id,walk})=>{
          const p=window.campusCheck(),t=window.campusStops()[id],xy=walk?t.walk:[t.eye[0],t.eye[2]]
          return p.active===id&&p.walking===walk&&Math.hypot(xy[0]-p.position[0],xy[1]-p.position[2])<.1
        },{id,walk},{timeout:6000}).catch(()=>errors.push('Destination '+id+' '+walk))
        const result=await page.evaluate(()=>window.campusCheck())
        if(walk&&await page.evaluate(()=>{
          const hint=document.querySelector('#hint.show')?.getBoundingClientRect()
          return hint&&Array.from(document.querySelectorAll('#pins button:not([hidden])')).some(pin=>{
            const r=pin.getBoundingClientRect()
            return hint.left<r.right&&hint.right>r.left&&hint.top<r.bottom&&hint.bottom>r.top
          })
        }))errors.push('Hint overlaps pin '+id)
        if(id===6&&!walk&&await page.locator('#pins button:visible').filter({hasText:'观水桥'}).count())errors.push('Occluded bridge label')
        report.views.push({name:stops[id].name,width,walk,passable:result.passable,triangles:result.triangles,calls:result.calls})
        if(walk&&!result.passable)errors.push('Blocked '+id)
        if(width===1360||[16,18,21,22,24,25,26,27].includes(id))await shot((walk?'walk':'fly')+width+'-'+id)
      }
    }
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  }
  await page.setViewportSize({width:1280,height:800})
  await page.locator('#home').click()
  await page.waitForFunction(()=>window.campusCheck().active===0)
  await page.locator('#light').click()
  await page.waitForTimeout(250)
  await shot('dusk')
  await page.locator('#light').click()
  await page.keyboard.down('e')
  report.performance=await page.evaluate(async()=>{
    const time=[],pose=[]
    for(let i=0;i<50;i++){
      time.push(await new Promise(resolve=>requestAnimationFrame(resolve)))
      pose.push(window.campusCheck().position)
    }
    const d=time.slice(6).map((t,i)=>t-time[i+5]).sort((a,b)=>a-b)
    return {width:innerWidth,height:innerHeight,frames:d.length,meanFPS:1000*d.length/(time.at(-1)-time[5]),medianMs:d[22],p95Ms:d[41],start:pose[5],end:pose.at(-1)}
  })
  await page.keyboard.up('e')
  console.log('Rotation',report.performance)
  for(const [key,v] of Object.entries(report.routes))if(v.blocked||v.gap>=.8)errors.push(key+' route')
  assert.deepEqual(report.initial.invalid,[])
  assert.deepEqual(errors,[])
}finally{
  await writeFile(folder+'/walk.json',JSON.stringify(report,null,2))
  await browser.close()
}
