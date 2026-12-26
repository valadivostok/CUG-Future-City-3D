// Supplementary inspection points for the junctions and landings.
import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
const views={
  eastDorm:[[230,167,93],[231,0,33]],
  southDorm:[[21,153,172],[10,0,98]],
  librarySteps:[[2,160,-39],[2,0,-5]],
  eastCourt:[[141,88,-231],[135,0,-266]],
  axialCourt:[[-9,38,-194],[4,0,-195]],
  westColleges:[[-293,92,-218],[-164,5,-208]],
  dining:[[-164,58,100],[-205,2,32]],
  gate:[[4,36,-303],[1,0,-251]],
  dock:[[-111,6,-4],[-82,1,0]],
  frontage:[[-61,2.3,41],[-80,3,48]],
  landings:[[68,2,71],[59,1.3,87]],
  podium:[[207.5,3,-223],[224,2,-275]],
  libraryCrossing:[[-26,1.75,-88],[4,1.9,-85]],
  gallery:[[15,1.77,-159],[36,3.15,-158.2]],
  path:[[111,2,-251],[142,2,-264]],
  bend:[[-115,1.78,36],[-158,2,21]],
  approach:[[236,18,-148],[264,0,-207]],
  gateSouth:[[-195,26,112],[-203,1,75]]
}
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-unsafe-swiftshader']})
const path=process.argv[2]||'output/upgrade/details'
mkdirSync(path,{recursive:true})
try{
 const w=+(process.argv[3]||1600)
 const tab=await browser.newPage({viewport:{width:w,height:w*9/16},offline:true})
 const errors=[]
 tab.on('pageerror',e=>errors.push(e.message))
 tab.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 await tab.goto(pathToFileURL(resolve('dist/index.html')).href+'?check&quality=high')
 await tab.waitForFunction(()=>window.campusCheck,null,{timeout:70000})
 for(const [name,points] of Object.entries(views)){
   const data=await tab.evaluate(([a,b])=>inspectCampus(a,b).jpeg,points)
   writeFileSync(path+'/'+name+'.jpg',Buffer.from(data.split(',')[1],'base64'))
 }
 if(errors.length)throw Error(errors.join('\n'))
 writeFileSync(path+'/views.json',JSON.stringify(views,null,2))
}finally{await browser.close()}
