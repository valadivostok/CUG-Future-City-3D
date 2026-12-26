import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {hallDrive,eastLink,pondWalk,libraryWalk,gardenWalk,parallel} from '../src/hall-plan.js'
import {fork,campusBank,bankStrip} from '../src/east-footbridge.js'
import assert from 'node:assert/strict'
const folder=process.argv[2]||'output/roads'
mkdirSync(folder,{recursive:true})
const routes={
 drive:[[...hallDrive,[97.5,36]],2.94],
 east:[[...eastLink,[197,-78]],2.93],
 apron:[[[101.2,-79],[108.5,-79]],1.49],
 library:[libraryWalk,1.18],
 bend:[[...gardenWalk,[97.5,-15.09]],1.03],
 theatre:[[[108.5,-49],[135,-49],[166,-49],[190,-49]],1.41],
 fork:[[...fork,[108.5,-71.55]],1.17],
 pond:[[[115.9,-105.88],...pondWalk],.86],
 avenue:[[[104.1,27.5],[104.1,-29.2],[113.22,-39.67],[115.31,-45],[115.31,-73],[115.31,-78]],1],
 bank:[campusBank.slice(3,-1),2.56],
 red:[parallel(bankStrip,2.19),.68],
 mainCross:[[[197,-91],[197,-62]],3.7],
 southCross:[[[74,36],[113,36]],3.51],
 dorm:[[[86.5,36],[86.5,81]],2.21],
 hallFront:[[[131,36],[131,15.28]],2.72]
}
function trace(p){
 const points=[]
 for(let i=1;i<p.length;i++){
   const [x,z]=p[i-1],[a,b]=p[i],n=Math.ceil(Math.hypot(a-x,b-z)*10)
   for(let j=0;j<n;j++)points.push([x+(a-x)*j/n,z+(b-z)*j/n])
 }
 return [...points,p.at(-1)]
}
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-unsafe-swiftshader']})
const report={routes:{},total:0,blocked:0,gaps:0,errors:[]}
try{
 const page=await browser.newPage({offline:true,reducedMotion:'reduce'})
 page.on('pageerror',e=>report.errors.push(e.message))
 await page.goto(pathToFileURL(resolve('dist/index.html')).href+'?check#hall-road')
 await page.waitForFunction(()=>window.campusCheck&&window.inspectPaving,null,{timeout:45000})
 await page.waitForFunction(()=>campusCheck().walking)
 report.entry=await page.evaluate(()=>campusCheck().position)
 assert.ok(Math.abs(report.entry[2]+62.8)<.01)
 const lanes=Object.entries(routes).flatMap(([name,[line,w]])=>
   [-w,0,w].map(offset=>({name,offset,points:trace(parallel(line,offset))})))
 const result=await page.evaluate(lanes=>{
   const points=lanes.flatMap(l=>l.points),samples=groundSamples(points),colors=inspectPaving(points)
   let i=0
   return lanes.map(({name,offset,points})=>{
     const bad=[],grass=[],wrongSurface=[]
     let step=0,last,stepAt
     for(const p of points){
       const s=samples[i],[r,g,b]=colors[i++]
       const detail=[...p.map(v=>+v.toFixed(2)),r,g,b]
       if(!s.passable)bad.push(detail)
       if(g>r+13&&g>b+19)grass.push(detail)
       if(name==='red'&&r-g<22||['drive','east'].includes(name)&&Math.abs(b-r)>28)wrongSurface.push(detail)
       if(Math.abs(s.height-(last??s.height))>step){step=Math.abs(s.height-last);stepAt=detail.slice(0,2)}
       last=s.height
     }
     const compact=entries=>entries.filter((v,j)=>j===0||j===entries.length-1||j%20===0).slice(0,8)
     return {name,offset,samples:points.length,step,stepAt,blocked:bad.length,obstacles:compact(bad),gaps:grass.length,grass:compact(grass),surfaceMismatches:wrongSurface.length,colour:compact(wrongSurface)}
   })
 },lanes)
 for(const {name,...r} of result){
   ;(report.routes[name]??=[]).push(r)
   report.total+=r.samples;report.gaps+=r.gaps;report.blocked+=r.blocked
   if(r.gaps||r.blocked||r.step>.18||r.surfaceMismatches){report.errors.push(name+' '+r.offset);console.log(name,r)}
 }
 console.log(report.total,'samples',report.blocked,'blocked',report.gaps,'gaps',report.errors)
 writeFileSync(folder+'/road-checks.json',JSON.stringify(report,null,2))
 assert.deepEqual(report.errors,[])
}finally{await browser.close()}
