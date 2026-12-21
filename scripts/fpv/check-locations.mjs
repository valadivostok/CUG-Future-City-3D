import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {locate,caption,zones} from '../../src/fpv/locations.js'
const out='output/fpv/'
const {frames}=JSON.parse(await readFile(out+'flight_path.json'))
const cues=locate(frames)
assert.deepEqual(cues,JSON.parse(await readFile(out+'locations.json')).cues)
let previous='',a=0,delta=0,active=0
const visits=[]
for(const frame of frames){
 const label=caption(cues,frame,frame.t)
 const name=label?.name||''
 if(name){
   const z=zones.find(z=>z.name===name)
   assert(frame.p.every((v,i)=>v>=z.min[i]&&v<=z.max[i]))
   assert(!caption(cues,{...frame,p:[frame.p[0],300,frame.p[2]]},frame.t))
   if(name!==previous)visits.push(name)
   active++
 }
 previous=name
 delta=Math.max(delta,Math.abs((label?.alpha||0)-a))
 a=label?.alpha||0
}
assert.equal(visits.length,new Set(visits).size)
assert.equal(visits.length,cues.length)
// Maximum slope of smoothstep is 1.5 per normalized unit.
assert(delta<=1.5*(1/60+.000001)/Math.min(...cues.map(c=>c.fade)))
const report={poses:frames.length,visits,active,maxOpacityStep:delta}
console.log(report)
await writeFile(out+'verify_locations.json',JSON.stringify(report,null,2))
