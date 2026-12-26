// Survey the built scene, including gate approaches and the rear lane.
// Run after building dist/index.html. Report distances to axes in local m.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {perimeterSegments} from '../src/perimeter-plan.js'
import {rearLane} from '../src/residence-path.js'
import {sw} from '../src/southwest.js'
const out='output/upgrade/perimeter'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1600,height:900},offline:true,reducedMotion:'reduce'})
const report={errors:[],gates:{}}
page.on('pageerror',e=>report.errors.push(e.message))
page.on('console',e=>{if(e.type()==='error')report.errors.push(e.text())})
function distance([x,z]){
  return Math.min(...perimeterSegments.map(p=>{
    const c=Math.cos(p.a),s=Math.sin(p.a)
    const m=Math.min(p.length,Math.max(0,(x-p.x)*c+(z-p.z)*s))
    return Math.hypot(x-p.x-m*c,z-p.z-m*s)
  }))
}
function trace(a,b,step=.12){
  const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/step)
  return Array.from({length:n+1},(_,i)=>[a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n])
}
try{
  const url=pathToFileURL('dist/index.html').href+'?check&quality=high'
  await page.goto(url+'#east-bridge')
  await page.waitForFunction(()=>window.campusCheck?.().walking,null,{timeout:80000})
  const {perimeter,solids,trees,buildings}=await page.evaluate(()=>campusLayout())
  report.perimeter=perimeter
  assert.equal(perimeter.segments.length,perimeterSegments.length)
  const points=perimeterSegments.flatMap(({x,z,u,v})=>trace([x,z],[u,v]))
  const taken=await page.evaluate(p=>groundSamples(p).filter(o=>o.passable).length,points)
  const barrier=solids.filter(s=>s.d===.32&&s.w>3&&distance([s.cx,s.cz])<.01)
  // Independent solid coverage, since the previous campus walk limits also
  // prevent walking off the map and could hide a missing fence collision.
  const open=points.filter(([x,z])=>!barrier.some(s=>{
    const dx=x-s.cx,dz=z-s.cz
    return Math.abs(dx*s.c+dz*s.s)<=s.w/2+.001&&Math.abs(dz*s.c-dx*s.s)<=.17
  }))
  const insideBuilding=points.filter(([x,z])=>buildings.some(s=>{
    const dx=x-s.cx,dz=z-s.cz
    return Math.abs(dx*s.c+dz*s.s)<s.w/2+.26&&Math.abs(dz*s.c-dx*s.s)<s.d/2+.26
  }))
  report.fence={samples:points.length,passable:taken,gaps:open.length,insideBuilding:insideBuilding.length,
    missing:open.slice(0,2),intersections:insideBuilding.slice(0,2),
    nearestTrunk:Math.min(...trees.map(t=>distance([t.x,t.z]))),rearLane:Math.min(...rearLane.map(distance))}
  console.log(report.fence)
  for(const [id,route] of Object.entries({
    north:[[-4.8,-330],[-4.8,-303]],nwLeft:[[-266.6,-330],[-266.6,-309]],
    nwRight:[[-261.4,-330],[-261.4,-309]],west:[[-306,-258],[-287,-258]],
    south:[sw(0,97),sw(0,44)],east:[ [306,81],[311,81] ]
  })){
    const pts=trace(...route)
    const blocked=await page.evaluate(p=>groundSamples(p).filter(v=>!v.passable),pts)
    report.gates[id]={samples:pts.length,blocked:blocked.length,first:blocked[0],nearestFence:Math.min(...pts.map(distance))}
  }
  console.log(report.gates)
  const entry=await page.evaluate(()=>campusCheck())
  assert.equal(entry.position[0],69)
  await page.keyboard.down('w')
  await page.waitForFunction(()=>campusCheck().position[2]>-72,null,{timeout:8500})
  const mid=await page.evaluate(()=>campusCheck())
  await page.waitForFunction(()=>campusCheck().position[2]>-57,null,{timeout:8500})
  await page.keyboard.up('w')
  const exit=await page.evaluate(()=>campusCheck())
  await page.keyboard.press('m')
  await page.locator('#searchPlace').fill('小桥')
  await page.locator('#searchPlace').press('Enter')
  await page.waitForFunction(()=>campusCheck().position[2]<-83)
  report.walk=[entry,mid,exit].map(r=>r.position)
  console.log('Walk',report.walk)
  const shots={
    overview:[[319,108,209],[240,4,128]],
    northwest:[[-249,7,-345],[-267,2,-328]],
    north:[[69,13,-362],[30,3,-315]],
    south:[[-226,32,144],[-208,1,77]],
    west:[[-332,7,-220],[-301,2,-247]],
    east:[[328,6,-220],[307,2,-190]],
    bridgeTop:[[84,78,-63],[73,0,-65]],
    fromZhishan:[[7.42,3,-66],[68,.9,-70]],
    toLibrary:[[69,1.72,-57],[65,1,-36]],
    toHall:[[69,1.72,-56.2],[84,1.2,-55]]
  }
  report.views=shots
  for(const [id,view] of Object.entries(shots)){
    const jpeg=await page.evaluate(([eye,target])=>inspectCampus(eye,target).jpeg,view)
    writeFileSync(out+'/'+id+'.jpg',Buffer.from(jpeg.split(',')[1],'base64'))
  }
  assert.equal(open.length+taken+insideBuilding.length,0)
  assert(report.fence.nearestTrunk>.51&&report.fence.rearLane>5)
  assert(Object.values(report.gates).every(g=>g.blocked===0&&g.nearestFence>2.2))
  assert(mid.position[1]>2.25&&exit.position[1]<1.73&&mid.passable&&exit.passable)
  assert.deepEqual(report.errors,[])
  report.passed=true
}finally{
  writeFileSync(out+'/checks.json',JSON.stringify(report,null,2))
  await browser.close()
}
