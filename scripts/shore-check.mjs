import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {span,straight,fork,deckY,campusBank} from '../src/east-footbridge.js'
const folder='work/reviews/'+(process.argv[2]||'shore-test')
await mkdir(folder,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const errors=[],report={errors,routes:{}}
const routes={
 theatreRows:[[155.25,-53.8],[155.25,3]],
 theatreWestAisle:[[147.25,-48],[147.25,3]],
 theatreEastAisle:[[163.17,-48],[163.17,3]],
 theatreUnder:[[111,-49],[189,-49]],
 plazaToWet:[[-128,-12],[-122.72,-5.99],[-117.34,.08],[-114.25,-1.64],[-108,2.67],[-102,2.67]],
 wetlandReturn:[[-102,2.553],[-102,16.25]],
 westReturn:[[-103.44,2.553],[-103.44,16.25]],
 eastReturn:[[-100.57,2.553],[-100.57,16.25]],
 crossDeck:straight,
 crossWest:[[68,-86.6],[68,-57]],
 crossEast:[[70,-86.6],[70,-57]],
 toHall:[...fork,[105,-72]],
 toLibrary:[...straight.slice(-4),[62.47,-39.12],[60.4,-41.11],[57.7,-42.64],[53,-44.22],[44,-45.85],[38,-46.3]],
 northBank:[[44,-85.6],...campusBank.slice(4)],
 pondEast:[[168,-115.3],[170,-115.91],[180.4,-114.45],[185,-114.76],[196,-114.76]],
 pondLong:[[157.55,-142.3],[158.4,-139.87],[160,-130.7],[162,-121.7],[168,-115.3]],
 guanBoth:[[85.35,-167.7],[85.6,-164.6],[87.79,-161.21],[117.21,-131.79],[121,-128],[123,-124],[123,-119],[118,-111],[112,-92]],
}
try{
 const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(pathToFileURL(resolve(process.argv[3]||'dist/index.html')).href+'?check')
 await page.waitForSelector('#loading',{state:'hidden',timeout:60000})
 const {trees}=await page.evaluate(()=>window.campusLayout())
 await writeFile(folder+'/trees.json',JSON.stringify(trees))
 for(const [name,path] of Object.entries(routes)){
   const points=[]
   for(let i=1;i<path.length;i++){
     const [x,z]=path[i-1],[u,v]=path[i],n=Math.ceil(Math.hypot(x-u,z-v)*20)
     for(let j=0;j<=n;j++)points.push([x+(u-x)*j/n,z+(v-z)*j/n])
   }
   const samples=await page.evaluate(p=>window.groundSamples(p),points)
   const blocks=samples.filter(s=>!s.passable)
   const changes=samples.slice(1).map((s,i)=>s.height-samples[i].height)
   const gap=Math.max(...changes.map(Math.abs)),high=Math.max(...samples.map(s=>s.height)),at=changes.findIndex(t=>Math.abs(t)===gap)
   const ups=changes.filter(t=>t>.08).length,downs=changes.filter(t=>t<-.08).length
   const maxStep=name==='theatreRows'?.26:.18
   if(blocks.length||gap>maxStep)errors.push(name)
   report.routes[name]={samples:samples.length,blocked:blocks.length,high,gap,at:samples[at+1],up:ups,down:downs}
   console.log(name,samples.length,blocks.length,blocks[0]||'',gap.toFixed(3),high.toFixed(3),ups,downs,gap>maxStep?samples[at+1]:'')
 }
 const guards=[]
 for(let i=0;i<150;i++)for(const x of [span.x-span.rail,span.x+span.rail])guards.push([x,span.north+.05+i*.1])
 const probes=[[69,-71],[65,-71],[72,-71],[89,-80],[90,-80],[69,-84],[69,-57]]
 report.axis=await page.evaluate(p=>window.groundSamples(p),probes)
 if(report.axis.some(({x,z,passable,height},i)=>Math.abs(height-deckY(x,z))>.001||passable!==[true,false,false,false,false,true,true][i]))errors.push('east bridge alignment')
 for(let i=0;i<144;i++)for(const x of [146.24,164.26])guards.push([x,-39.95+i*.1])
 const blocked=await page.evaluate(p=>window.groundSamples(p),guards)
 report.barriers={total:guards.length,leaks:blocked.filter(s=>s.passable).length}
 if(report.barriers.leaks)errors.push('Barrier cross-through')
 console.log(report.barriers,errors)
 await writeFile(folder+'/shore-check.json',JSON.stringify(report,null,2))
 if(errors.length)process.exitCode=1
}finally{await browser.close()}
