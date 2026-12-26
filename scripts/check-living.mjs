import {chromium} from 'playwright-core'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const folder='work/reviews/'+(process.argv[2]||'living-check')
await mkdir(folder,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const report={routes:{},errors:[]}
const routes={
  terrace:[[[-27,93.08],[-14.83,93.08],[0,93.08],[0,96.37]],0,.81,.02],
  steps:[[[0,72],[0,96.37]],0,.81,.163],
  foodLower:[[[6.5,82],[6.5,97.06]],-2.4,0,.161],
  centre:[[[-92,36],[-92,73]],0,1.8,.016],
  westStair:[[[-96.17,39],[-96.17,58.54],[-103.11,58.54]],0,1.8,.151],
  eastStair:[[[-87.83,39],[-87.83,57.95],[-82.5,57.95]],0,1.8,.151],
  landing:[[[-101.28,57],[-83,57]],1.8,1.8,.001],
  westCycle:[[[-99.71,36],[-99.71,50.2]],-.992,0,.017],
  eastCycle:[[[-84.29,36],[-84.29,50.2]],-.992,0,.017],
  li:[[[86.5,36],[86.5,81],[148,81]],0,0,.001],
  liLeft:[[[84.1,36],[84.1,79]],0,0,.001],
  liRight:[[[88.9,36],[88.9,79]],0,0,.001],
  cycleEast:[[[13.2,43.01],[75,43.01]],0,0,.001],
  cycleWest:[[[-77,43.01],[-12,43.01]],0,0,.001]
}
try{
  const page=await browser.newPage({viewport:{width:1360,height:850},reducedMotion:'reduce'})
  page.on('pageerror',e=>report.errors.push(e.message))
  await page.goto((process.env.TEST_URL||pathToFileURL(resolve('dist/index.html')).href)+'?check')
  await page.waitForSelector('#loading',{state:'hidden',timeout:60000})
  for(const [id,[points,lo,hi,rise]] of Object.entries(routes)){
    const samples=[]
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[u,v]=points[i],n=Math.ceil(Math.hypot(x-u,z-v)*10)
      for(let j=0;j<=n;j++)samples.push([x+(u-x)*j/n,z+(v-z)*j/n])
    }
    const data=await page.evaluate(p=>window.groundSamples(p),samples)
    const blocked=data.filter(v=>!v.passable)
    const heights=data.map(v=>v.height),deltas=heights.slice(1).map((v,i)=>Math.abs(v-heights[i]))
    const gap=Math.max(...deltas),min=Math.min(...heights),max=Math.max(...heights)
    const steps=deltas.filter(v=>v>.08).length
    report.routes[id]={min,max,gap,steps,samples:data.length,blocked:blocked.length,first:blocked[0]}
    if(Math.abs(min-lo)>.001||Math.abs(max-hi)>.001||gap>rise||blocked.length>0||id.endsWith('Stair')&&steps!==12)
       report.errors.push(id)
  }
  const barriers=[[-92.74,42.5],[-86,48],[-98.04,47],[-99.71,51],[-84.29,51],[-21.46,92.13],[-16.48,95.3],[91.11,43.4]]
  report.barriers=await page.evaluate(points=>window.groundSamples(points),barriers)
  if(report.barriers.some(s=>s.passable))report.errors.push('guards')
  console.log(report)
  assert.deepEqual(report.errors,[])
}finally{
  await writeFile(folder+'/living-check.json',JSON.stringify(report,null,2))
  await browser.close()
}
