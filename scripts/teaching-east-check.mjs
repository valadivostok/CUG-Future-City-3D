// Pair the same camera poses with the snapshot in work/teaching-east/baseline
// or the current offline release. No network or debug UI in the images.
import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {teachingCourt,teachingDrive} from '../src/teaching-plan.js'

const stage=process.argv[2]||'after'
const base=stage==='before'
const out='output/teaching-east/'+stage
const url=pathToFileURL(resolve(base?'work/teaching-east/baseline/index.html':'dist/index.html')).href+'?check&quality=high'
const shots={
  overview:[[157,69,-79],[75,3,-172]],
  east:[[184,69,-160],[64,3,-160]],
  north:[[110,23,-222],[69,5,-200]],
  south:[[110,23,-98],[69,5,-120]],
  walkNorth:[[87.4,2.38,-206.925],[53,6,-206.925]],
  walkSouth:[[87,2.38,-113.075],[53,6,-113.075]],
  lane:[[86.2,3.45,-176.8],[86.2,3,-241]],
  bridge:[[126,32,-148],[76,0,-186]],
  library:[[82,13,-19],[49,5,-2]],
  hall:[[69,2,-2],[51,4.8,-2]],
  steps:[[93,42,28],[45,3,-4]],
  evening:[[120,32,-94],[6,20,-7]],
  lights:[[87,14,-28],[48,6,-3]]
}
mkdirSync(out,{recursive:true})
const errors=[]
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const width=+(process.argv[3]||1920)
  const p=await browser.newPage({viewport:{width,height:Math.round(width*9/16)},offline:true,reducedMotion:'reduce'})
  p.setDefaultTimeout(60000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
  await p.goto(url)
  await p.waitForFunction(()=>window.campusCheck&&document.querySelector('#loading').hidden)
  const courts=[teachingCourt(-1),teachingCourt(1)]
  const info=await p.evaluate(({courts,drive})=>{
    function check(points){
      const samples=groundSamples(points)
      const blocked=samples.filter(s=>!s.passable)
      const heights=samples.map(s=>s.height)
      return {count:samples.length,blocked:blocked.length,first:blocked[0],low:Math.min(...heights),high:Math.max(...heights),
        maxStep:Math.max(...heights.slice(1).map((h,i)=>Math.abs(h-heights[i])))}
    }
    const gates=courts.map(({street,gate,mid})=>{
      const pts=[]
      for(let i=0;i<=340;i++)for(const dz of [-1.55,-.8,0,.8,1.55])pts.push([street-(street-52)*i/340,gate+dz])
      return {...check(pts),wing:!groundSamples([[76,mid]])[0].passable}
    })
    const lane=[]
    for(let i=1;i<drive.length;i++){
      const [x,z]=drive[i-1],dx=drive[i][0]-x,dz=drive[i][1]-z,d=Math.hypot(dx,dz)
      for(let j=0;j<d*10;j++)for(const offset of [-2.85,-1.4,0,1.4,2.85]){
        lane.push([x+(j*.1*dx-offset*dz)/d,z+(j*.1*dz+offset*dx)/d])
      }
    }
    const rgb=inspectPaving(lane)
    const missed=lane.filter((_,i)=>Math.max(...rgb[i])>159||rgb[i][1]-rgb[i][0]>20)
    const approaches=[-15.8,15.8].map(z=>check(Array.from({length:331},(_,j)=>[69-j*.1,z])))
    const entrance=check(Array.from({length:161},(_,j)=>[69-j*.1,-2]))
    return {gates,lane:check(lane),offRoad:missed.length,firstGap:missed[0],approaches,entrance,invalid:campusCheck().invalid}
  },{courts,drive:teachingDrive})
  console.log(JSON.stringify(info))
  for(const [name,pose] of Object.entries(shots)){
    if(name==='evening')await p.evaluate(()=>document.querySelector('#light').click())
    const img=await p.evaluate(pair=>inspectCampus(...pair).jpeg,pose)
    writeFileSync(out+'/'+name+'.jpg',Buffer.from(img.split(',')[1],'base64'))
  }
  const report={...info,shots,errors,walk:{}}
  const save=()=>writeFileSync(out+'/results.json',JSON.stringify(report,null,2))
  save()
  assert.deepEqual(errors,[])
  if(stage==='after'){
    assert.deepEqual(info.invalid,[])
    for(const g of info.gates)assert.ok(!g.blocked&&g.wing&&g.maxStep<.02)
    assert.equal(info.lane.blocked+info.offRoad,0)
    assert.ok(!info.entrance.blocked&&info.entrance.high<.1)
    for(const a of info.approaches)assert.ok(!a.blocked&&a.high>=4.9&&a.maxStep<.2)
    for(const [link,start,end] of [['teaching-north',courts[0].street,62],['teaching-south',courts[1].street,62],['library-east',69,54]]){
      await p.goto(url+'#'+link)
      await p.waitForFunction(x=>campusCheck().walking&&Math.abs(campusCheck().position[0]-x)<.01&&campusCheck().passable,start)
      await p.keyboard.down('w')
      await p.waitForFunction(x=>campusCheck().position[0]<x,end)
      await p.keyboard.up('w')
      report.walk[link]=await p.evaluate(()=>campusCheck().position)
      save()
    }
    assert.deepEqual(errors,[])
    console.log('Walk',report.walk)
  }
}finally{await browser.close()}
