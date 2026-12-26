import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:720},offline:true})
 const stage=process.argv[2]||'after'
 await page.goto(pathToFileURL(resolve(stage==='before'?'work/upgrade/baseline/dist/index.html':'dist/index.html')).href+'?check')
 await page.waitForFunction(()=>window.campusCheck)
 const audit=await page.evaluate(()=>{
   const {roads,roadRadii,trees,buildings,solids=[]}=window.campusLayout()
   const report={treeCount:trees.length,buildingVolumes:buildings.length,invalidStops:campusCheck().invalid,segments:{},paths:{}}
   function sample(vertices,street=false){
     const points=[]
     for(let i=1;i<vertices.length;i++){
       const [x,z]=vertices[i-1],[a,b]=vertices[i],n=Math.ceil(Math.hypot(x-a,z-b)/(street?.48:.1))
       for(let j=0;j<n;j++)points.push([x+(a-x)*j/n,z+(b-z)*j/n])
     }
     points.push(vertices.at(-1))
     const arr=groundSamples(points)
     let last=arr[0].height
     const result={samples:arr.length,peakStep:0,blocked:0,insideBuilding:0,examples:[],treeInLane:[]}
     for(const {x,z,passable,height} of arr){
       result.peakStep=Math.max(result.peakStep,Math.abs(last-height));last=height
       if(!passable){
         result.blocked++
         if(!result.collision)result.collision=solids.find(k=>Math.abs((x-k.cx)*k.c+(z-k.cz)*k.s)<k.w/2+.45&&Math.abs((z-k.cz)*k.c-(x-k.cx)*k.s)<k.d/2+.45)
         if(result.examples.length<4||Math.hypot(x-result.examples.at(-1)[0],z-result.examples.at(-1)[1])>5)
          result.examples.push([+x.toFixed(1),+z.toFixed(1)])
       }
       if(street){
         if(buildings.some(k=>Math.abs((x-k.cx)*k.c+(z-k.cz)*k.s)<k.w/2&&Math.abs((z-k.cz)*k.c-(x-k.cx)*k.s)<k.d/2))result.insideBuilding++
         const index=street===true?0:street
         const radius=index===roads.length-1?4.35:index===roads.length-2?3.91:
           index===roads.length-4?9.45:Math.min(roadRadii?.[index]??4.95,4.88)
         for(const t of trees)if((x-t.x)**2+(z-t.z)**2<radius**2&&!result.treeInLane.includes(t))result.treeInLane.push(t)
       }
     }
     return result
   }
   // The outer belt, north gate islands and off-campus terminations are
   // included as diagnostics, not assumed to be public pedestrian routes.
   roads.forEach((r,i)=>report.segments[i]=sample(r,i||true))
   const paths={
     teachingSouth:[[8,-137],[22.4,-137]],teachingNorth:[[8,-182.9],[22.4,-182.9]],
     gallery:[[7,-160],[87,-160]],bridgeCrossing:[[-17,-88],[18,-88]],
     bridge:[[0,-88],[0,-46]],northAxis:[[7,-221],[7,-113]],
     plaza:[[-22,-166.3],[19,-166.3]],library:[[0,-51],[0,-39]],
     service:[[166.87,-310],[166.87,-232]],sports:[[207,-162],[207,-89]],
     training:[[204,81],[204,98]],gymEntry:[[197,-130],[221,-130]],
     laneWest:[[-266.6,-330],[-266.6,-309]],laneEast:[[-261.4,-330],[-261.4,-309]],
     librarySideW:[[-62,12],[-61,-4],[-51,-4]],librarySideE:[[69,19],[69,-15.8],[53,-15.8]],
     residence2:[[59.5,73],[59.5,86.5]],residence2rear:[[59.5,113],[59.5,126.5]],
     residence3:[[117,113],[117,127.5]],residentialSpine:[[86.5,82],[86.5,148]],
     residence5:[[262,18.5],[235,18.5],[235,25.5]],residenceEast:[[262,18.5],[286,18.5],[286,25.5]],
     angledCourt:[[169,10.55],[197.6,39.4],[198.1,42.25],[197.8,51.5],[177,51.5],[177,58.4]],
     gateLane:[[-4.8,-330],[-4.8,-303]],
     chongyiRamp:[[118.175,-259],[118.175,-267]],chongyiDoor:[[125.2,-247],[125.2,-267]]}
   for(const [name,p] of Object.entries(paths))report.paths[name]=sample(p)
   return report
 })
 writeFileSync('output/upgrade/audit-'+stage+'.json',JSON.stringify(audit,null,2))
 for(const [k,v] of Object.entries({...audit.segments,...audit.paths}))if(v.blocked||v.treeInLane.length)console.log(k,v.blocked,v.insideBuilding,v.examples.slice(0,2),v.treeInLane.map(t=>[Math.round(t.x),Math.round(t.z)]))
}finally{await browser.close()}
