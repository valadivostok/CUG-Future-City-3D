import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
// XYZ world coordinates in metres. FPV samples use the actual fixed-step route.
const views=[
 ['01-campus',[-149,396,-526],[0,0,-80],[2,1.72,-114],[0,13,0],[-4.8,1.72,-330],[-1,2.5,-318],16.6],
 ['02-dorm',[12,91,193],[75,6,85],[47,1.72,73],[70,7,93],[100,2.6,113],[84,7,100],82],
 ['03-library',[70,67,-130],[0,14,-4],[0,1.72,-81],[0,18,0],[-13,3,-43],[0,10,-20],99.85],
 ['04-chongyi',[94,66,-198],[135,10,-277],[123,1.72,-241],[126,6.3,-268],[119,2,-255],[126,5,-270],39.15],
 ['05-gallery',[-24,78,-203],[36,5,-161],[6,1.72,-159],[32,8,-160],[25,1.72,-160],[42,3,-159],26.1],
 ['06-mingde',[15,55,-211],[0,0,-159],[0,1.72,-174],[0,4,-159],[-4,1.72,-170],[0,3,-159],21.55],
 ['07-lake',[-180,74,-70],[-50,5,-39],[-99,1.72,-86],[-69,6,-15],[-104,2,2.4],[-80,2,-5],95.85],
 ['08-sport',[381,156,-126],[253,0,-210],[249,-1.88,-218],[215,.1,-259],[203,1.72,-130],[224,5.3,-130],55.45],
 ['09-roads',[43,64,-346],[0,0,-276],[6,1.72,-308],[-2,3,-251],[208.3,1.72,-181],[208.3,1,-243],14.95],
 ['10-garden',[-155,65,37],[-122,1,-28],[-131,1.72,-12],[-120,1.28,-12],[104.6,2,-144.4],[86,2.8,-163],93.65],
 ['11-gym',[177,80,-58],[256,8,-130],[230,1.72,-169],[244,6,-149],[207.3,1.72,-157],[211,2,-124],65.85],
 ['12-west',[-322,143,-47],[-192,5,-195],[-166,1.72,-197],[-147,6,-194],[-199,1.72,-211],[-224,7,-211],null],
 ['13-south',[-163,88,175],[-144,1,70],[212,1.72,100],[209,2.7,89],[182,1.72,-268],[179,2.8,-258],null],
 ['14-lane',[232,194,139],[-35,0,69],[69,1.72,149.5],[27,2,149.2],[-52,2.75,141.23],[-92,3.8,135.7],null],
 ['15-fence',[130,31,202],[79,5,140],[134,1.72,150],[113,1.7,158.4],[-244,1.67,-333.9],[-237,1.78,-327.95],null],
 ['16-bridge',[118,59,3],[66,1,-70],[69,1.72,-82],[69,2,-49],[56,4,-50],[70,.6,-66],null]]
const [stage='after',size='1600',filter='']=process.argv.slice(2)
const width=+size,height=width*9/16, root=stage==='before'?'work/upgrade/baseline/dist':'dist'
const out=(['before','after'].includes(stage)?'output/upgrade/':'work/upgrade/')+stage
mkdirSync(out,{recursive:true})
const chrome=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--mute-audio','--enable-unsafe-swiftshader']})
const page=await chrome.newPage({viewport:{width,height},offline:true})
const report={width,height,views,errors:[],samples:{}}
page.on('pageerror',e=>{report.errors.push(e.message);console.error(e.message)})
page.on('console',m=>{if(m.type()==='error'){report.errors.push(m.text());console.error(m.text().slice(0,1600))}})
function save(name,{jpeg,...rest}){
 writeFileSync(out+'/'+name+'.jpg',Buffer.from(jpeg.split(',')[1],'base64'))
 report.samples[name]=rest
 console.log(name)
}
try{
 await page.goto(pathToFileURL(resolve(root,'index.html')).href+'?check&quality=high')
 await page.waitForFunction(()=>window.campusCheck,null,{timeout:100000})
 report.scene=await page.evaluate(()=>campusCheck())
 for(const [id,a,b,c,d,e,f] of views)for(const [label,eye,target] of [['air',a,b],['walk',c,d],['close',e,f]]){
   const key=id+'-'+label
   if(!new RegExp(filter).test(key))continue
   save(key,await page.evaluate(([x,y])=>inspectCampus(x,y),[eye,target]))
 }
 if(views.some(([id,...rest])=>new RegExp(filter).test(id+'-fpv')&&rest.at(-1))){
   await page.goto(pathToFileURL(resolve(root,'fpv.html')).href+'?render&quality=high')
   await page.waitForFunction(()=>window.flight,null,{timeout:100000})
   report.gpu=await page.evaluate(([w,h])=>{flight.resize(w,h);return flight.device},[width,height])
   for(const [id,...rest] of views){
     const t=rest.at(-1),key=id+'-fpv'
     if(t&&new RegExp(filter).test(key))save(key,await page.evaluate(t=>{flight.draw(t,60);return {jpeg:flight.canvas.toDataURL('image/jpeg',.96),t}},t))
   }
 }
 if(report.errors.length)process.exitCode=1
}finally{
 writeFileSync(out+'/review.json',JSON.stringify(report,null,2))
 await chrome.close()
}
