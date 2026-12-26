import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir,writeFile} from 'node:fs/promises'
import {aisles,endAisles,promenades,bowl} from '../src/bowl-plan.js'
const dir='work/reviews/'+(process.argv[2]||'bowl-walk')
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const report={errors:[],routes:{},samples:0}
try{
 const p=await browser.newPage({viewport:{width:1360,height:850},reducedMotion:'reduce',offline:true})
 p.on('pageerror',e=>report.errors.push(e.message))
 await p.goto(pathToFileURL(resolve(process.env.REVIEW_HTML||'dist/index.html')).href+'?check')
 await p.waitForSelector('#loading',{state:'hidden',timeout:60000})
 const route=async(name,points,bottom,top,limit,levels)=>{
   const dots=[]
   for(let i=1;i<points.length;i++){
     const [x,z]=points[i-1],[u,v]=points[i],n=Math.ceil(Math.hypot(x-u,z-v)*15)
     for(let j=0;j<=n;j++)dots.push([x+(u-x)*j/n,z+(v-z)*j/n])
   }
   const rows=await p.evaluate(points=>window.groundSamples(points),dots)
   const blocked=rows.filter(r=>!r.passable),ys=rows.map(r=>r.height)
   const gap=Math.max(...ys.slice(1).map((h,i)=>Math.abs(h-ys[i])))
   const min=Math.min(...ys),max=Math.max(...ys),count=new Set(ys.map(h=>h.toFixed(3).replace('-0.000','0.000'))).size
   report.routes[name]={points,min,max,gap,levels:count,samples:ys.length,blocked:blocked.length,first:blocked[0]}
   report.samples+=ys.length
   if(blocked.length||Math.abs(min-bottom)>.0001||Math.abs(max-top)>.0001||gap>limit+.0001||levels&&count!==levels){
     report.errors.push(name);console.log(name,report.routes[name])
   }
 }
 for(const [z] of aisles)await route('west'+z,[[208.3,z],[223.55,z]],-3.6,0,.15,25)
 for(const x of endAisles)await route('south'+x,[[x,-166],[x,-181]],-3.6,0,.2,19)
 // Approach through the opening next to the central canopy column.
 await route('podium',[[208.3,-253.6],[219.7,-253.6]],0,0,0)
 await route('topRow',[[208.3,-273],[213.73,-273]],0,0,0)
 await route('southRim',[[237,-169],[237,-174.42],[243,-174.42]],0,0,0)
 for(let i=0;i<2;i++)await route('lane'+i,promenades[i],0,0,0)
 await route('northEntrance',[[166.87,-305.9],[177,-305.9]],0,0,0)
 await route('courtToStand',[[198,-260.31],[208.3,-260.31],[208.3,-226.2],[224,-226.2]],-3.6,0,.15,25)
 const loop=[]
 for(const s of [1,-1])for(let i=0;i<=160;i++){
   const a=Math.PI*i/160
   loop.push([bowl.x+s*39.3*Math.cos(a),bowl.z+s*(31.75+39.3*Math.sin(a))])
 }
 await route('lap',[...loop,loop[0]],-3.6,-3.6,0)
 const barriers=[[213.07,-252],[220.44,-252],[215,-272],[308.47,-232],[265,-327],[242,-176],[202.8,-237]]
 report.barriers=await p.evaluate(points=>window.groundSamples(points),barriers)
 if(report.barriers.some(r=>r.passable))report.errors.push('barriers')
 const state=await p.evaluate(()=>window.campusCheck())
 if(state.invalid.length)report.errors.push(state.invalid)
 console.log('Stadium check',Object.keys(report.routes).length,report.samples,report.errors)
 await writeFile(dir+'/levels.json',JSON.stringify(report,null,2))
 if(report.errors.length)process.exitCode=1
}finally{await browser.close()}
