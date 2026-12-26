import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import {innerLanes,offset,laneWidth} from '../src/residence-path.js'
import {sw} from '../src/southwest.js'
import assert from 'node:assert/strict'
const stage=process.argv[2]||'after'
const out=stage==='after'||stage==='before'?'output/upgrade/rear/'+stage:'work/upgrade/'+stage
mkdirSync(out,{recursive:true})
const shots={
  // Long axis of the uploaded frame. Campus south is on the left.
  panorama:[[342,257,93],[-22,0,-7]],
  lane:[[169,106,193],[-7,0,124]],
  southGate:[[-224,49,132],[-170,0,82]],
  west:[[-138,57,179],[-111,0,118]],
  dining:[[-18,57,220],[-5,0,130]],
  east:[[108,59,216],[86,0,136]],
  field:[[205,64,184],[126,0,126]],
  underTrees:[[25,1.72,149.22],[-10,2,147.2]],
  turn:[[-128,1.72,114.86],[-98,2.6,126]],
  eastWalk:[[95,1.72,149.48],[67,2,149.42]],
  alley:[[148.4,1.72,138],[148.4,2,99]]
}
const chrome=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-unsafe-swiftshader']})
const w=Number(process.argv[3])||1600
const page=await chrome.newPage({viewport:{width:w,height:w*9/16},offline:true})
try{
 const url=stage==='before'?'work/upgrade/baseline/dist/index.html':'dist/index.html'
 await page.goto(pathToFileURL(resolve(url)).href+'?check&quality=high')
 await page.waitForFunction(()=>window.campusCheck,null,{timeout:70000})
 const {solids=[],trees}=await page.evaluate(()=>campusLayout())
 const distance=([x,z],{cx,cz,w,d,c,s})=>Math.hypot(Math.max(Math.abs((x-cx)*c+(z-cz)*s)-w*.5,0),Math.max(Math.abs((z-cz)*c-(x-cx)*s)-d*.5,0))
 const tracks=[]
 for(const [j,line] of innerLanes.entries()){
   const length=line.slice(1).reduce((n,[x,z],i)=>n+Math.hypot(x-line[i][0],z-line[i][1]),0)
   const report={segment:j,length,lanes:[],nearestWall:Infinity,nearestTree:Infinity,intrusions:[],closeTrees:[]}
   for(const p of line){
     for(const s of solids){
       const d=distance(p,s)
       if(d<report.nearestWall){report.nearestWall=d;report.closest={p,s}}
       if(d<laneWidth*.5+.10&&!report.intrusions.includes(s))report.intrusions.push(s)
     }
     for(const t of trees){
       const d=Math.hypot(t.x-p[0],t.z-p[1])
       if(d<report.nearestTree)report.nearestTree=d
       if(d<laneWidth*.5+.31&&!report.closeTrees.includes(t))report.closeTrees.push(t)
     }
   }
   for(const shift of [-1.59,-.82,0,.82,1.59]){
     const fine=[]
     for(let i=1;i<line.length;i++){
       const [x,z]=offset(line,i-1,shift),[a,b]=offset(line,i,shift)
       const n=Math.ceil(Math.hypot(x-a,z-b)/.1)
       for(let k=0;k<n;k++)fine.push([x+(a-x)*k/n,z+(b-z)*k/n])
     }
     fine.push(offset(line,line.length-1,shift))
     const result=await page.evaluate(points=>{
       const samples=groundSamples(points),blocked=samples.filter(s=>!s.passable)
       return {samples:points.length,blocked:blocked.length,example:blocked[0],maxHeight:Math.max(...samples.map(o=>Math.abs(o.height)))}
     },fine)
     report.lanes.push({shift,...result})
   }
   console.log(j,'metres',length.toFixed(2),'wall',report.nearestWall.toFixed(3),'tree',report.nearestTree.toFixed(3),'blocked',report.lanes.map(l=>l.blocked))
   tracks.push(report)
 }
 writeFileSync(out+'/checks.json',JSON.stringify({width:laneWidth,tracks,shots},null,2))
 for(const [name,points] of Object.entries(shots)){
   const jpg=await page.evaluate(([a,b])=>inspectCampus(a,b).jpeg,points)
   writeFileSync(out+'/'+name+'.jpg',Buffer.from(jpg.split(',')[1],'base64'))
 }
 if(stage==='after'){
   for(const report of tracks){
     assert(!report.intrusions.length&&!report.closeTrees.length)
     assert(report.lanes.every(l=>!l.blocked&&l.maxHeight===0))
   }
   const atLane=()=>page.waitForFunction(()=>campusCheck().walking&&Math.abs(campusCheck().position[0]-95)<.001)
   await page.keyboard.press('m')
   await page.locator('#searchPlace').fill('宿舍楼后小路')
   await page.locator('#searchPlace').press('Enter')
   await atLane()
   await page.keyboard.down('Shift')
   await page.keyboard.down('w')
   await page.waitForFunction(()=>campusCheck().position[0]<78,null,{timeout:9000})
   await page.keyboard.up('w');await page.keyboard.up('Shift')
   const across=await page.evaluate(()=>campusCheck())
   assert(across.walking&&across.passable&&Math.abs(across.position[2]-149.5)<.14)
   await page.goto(pathToFileURL(resolve(url)).href+'?check&quality=high#rear-lane')
   await atLane()
   const entry=await page.evaluate(()=>campusCheck())
   assert(entry.passable&&entry.active===-1)
   writeFileSync(out+'/walk.json',JSON.stringify({entry,across},null,2))
   console.log('Walking from search and #rear-lane',entry.position,across.position)
 }
}finally{await chrome.close()}
