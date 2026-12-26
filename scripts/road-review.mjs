import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const [stage='after',pixels='1920',filter='.']=process.argv.slice(2)
const shots={
  // Original camera from the user's red circle, then an eastward aerial.
  bridge:[[118,59,3],[66,1,-70]],
  hall:[[6,95,-27],[113,0,-27]],
  junction:[[96,38,-103],[132,1,-57]],
  road:[[108.5,1.72,-64],[99,1.4,-27]],
  avenue:[[97.5,1.72,18],[98,2.2,-29]],
  court:[[108.5,2.6,-39.9],[146,2,-51]],
  pond:[[134,57,-55],[114,0,-116]],
  guan:[[118.7,2.2,-129.9],[111,1.7,-89]],
  classroom:[[49,22,-62],[62,1,-86.8]],
  strip:[[68.4,1.72,-84.9],[84,1.98,-97]],
  library:[[39,53,25],[96,0,-18]],
  grove:[[70.1,1.72,-13.4],[93,2,-23]],
  gym:[[232,39,-40],[186,0,-87]],
  dorm:[[122,31,62],[93,0,29]],
  west:[[-249,90,7],[-200,1,-69]],
  garden:[[-209,22,-22],[-203,2,-61]],
  gate:[[-20,53,-362],[1,0,-284]],
  south:[[-140,44,85],[-173,0,10]],
  ring:[[41,19,15],[92,1,36]]
}
const folder=(['before','after'].includes(stage)?'output/roads/':'work/road-review/')+stage
mkdirSync(folder,{recursive:true})
const file=stage==='before'?'work/road-review/baseline/index.html':'dist/index.html'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:+pixels,height:Math.round(pixels*9/16)},offline:true,reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
 await page.goto(pathToFileURL(resolve(file)).href+'?check&quality=high')
 await page.waitForFunction(()=>window.campusCheck,null,{timeout:60000})
 const info=await page.evaluate(()=>campusCheck()), layout=await page.evaluate(()=>campusLayout())
 console.log(stage,info.width,info.height,info.trees,info.invalid)
 writeFileSync(folder+'/layout.json',JSON.stringify(layout))
 const results={}
 for(const [name,camera] of Object.entries(shots)){
   if(!new RegExp(filter).test(name))continue
   const {jpeg,...stats}=await page.evaluate(pair=>window.inspectCampus(...pair),camera)
   writeFileSync(folder+'/'+name+'.jpg',Buffer.from(jpeg.split(',')[1],'base64'))
   results[name]={camera,...stats}
 }
 writeFileSync(folder+'/review.json',JSON.stringify({info,results,errors},null,2))
 console.log(Object.keys(results).length,'views',errors)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
