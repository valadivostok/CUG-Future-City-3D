import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const stage=process.argv[2]||'after'
const base=stage==='before'
const out='output/north-link/'+stage
const url=pathToFileURL(resolve(base?'work/north-link/front-entry/index.html':'dist/index.html')).href+'?check&quality=high'
const shots={
  overview:[[93,101,-228],[93,0,-282]],
  corner:[[92.2,1.85,-235.2],[115,10.17,-269]],
  garage:[[105.12,2.45,-260.38],[86,3.13,-267.1]],
  lane:[[102.5,1.72,-245],[102.5,2.43,-285]],
  north:[[105,17,-340],[99,0,-300]],
  forecourt:[[122,25,-243],[88,0,-268]],
  ramp:[[104.6,1.72,-267],[86,2.43,-267]],
  side:[[103.8,1.72,-274.6],[86,3.04,-266.78]]
}
mkdirSync(out,{recursive:true})
const errors=[]
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const w=+(process.argv[3]||1920)
 const p=await browser.newPage({viewport:{width:w,height:Math.round(w*9/16)},offline:true,reducedMotion:'reduce'})
 p.setDefaultTimeout(60000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,250))})
 await p.goto(url)
 await p.waitForFunction(()=>window.campusCheck&&document.querySelector('#loading').hidden)
 await p.locator('#mini').click()
 await p.waitForFunction(()=>document.querySelector('#chart canvas').getContext('2d').getImageData(920,159,1,1).data[3]>0)
 const map=await p.evaluate(()=>{
   const data={}
   for(const sel of ['#chart canvas','#mini canvas']){
     const can=document.querySelector(sel),c=can.getContext('2d')
     const pixel=(x,z)=>c.getImageData(Math.round((356+x)*can.width/712),Math.round((360+z)*can.height/555),1,1).data
     const rows=[]
     for(const z of [-303,-287,-271]){
       const spans=[]
       for(let x=76;x<110;x++){
         const [r,g,b]=pixel(x,z)
         if(r>248&&g>248&&b>237){
           if(x===spans.at(-1)?.[1]+1)spans.at(-1)[1]=x
           else spans.push([x,x])
         }
       }
       rows.push(spans.filter(([l,r])=>r-l>=4))
     }
     data[sel]=rows
   }
   return data
 })
 const r=await p.locator('#chart canvas').boundingBox()
 await p.screenshot({path:out+'/map.png',clip:{x:r.x+r.width*363/712,y:r.y+r.height*6/555,width:r.width*181/712,height:r.height*130/555}})
 await p.keyboard.press('Escape')
 const info=await p.evaluate(()=>{
   const {roads,buildings,trees}=campusLayout()
   const lines=roads.filter(r=>r.some(([x,z])=>x>76&&x<110&&z<=-310)&&r.some(([x,z])=>x>76&&x<110&&z>=-249))
   const points=[]
   for(let j=0;j<=790;j++)for(const x of [99.55,101,102.5,104,105.45])points.push([x,-322+j/10])
   const access=[]
   for(const z of [-269.5,-268.25,-267,-265.75,-264.5])
     for(let i=0;i<=254;i++)access.push([102.5-i/10,z])
   const through=groundSamples(points),drive=groundSamples(access)
   const all=inspectPaving([...points,...access,[81,-255],[81,-250]]),paint=all.slice(0,points.length)
   const ramp=all.slice(points.length,-2),old=all.slice(-2)
   const main=buildings.find(b=>b.cz===-285&&b.d===50&&b.cx>60)
   const throughEast=buildings.filter(b=>b.cz<-270&&b.cz>-310&&b.cx>75&&b.cx<99)
   const verge=99.05-Math.max(...throughEast.map(b=>b.cx+b.w/2))
   const profile=drive.slice(0,255).map(s=>s.height)
   const drops=profile.slice(1).map((h,i)=>profile[i]-h)
   const turn=[]
   for(let i=0;i<=80;i++){
     const t=i*Math.PI/160
     for(const r of [3.12,4.52,5.92])turn.push([97.98+r*Math.cos(t),-262.48-r*Math.sin(t)])
   }
   const turnBlocked=groundSamples(turn).filter(p=>!p.passable).length
   const outside=inspectPaving(turn).filter(([r,g,b])=>g-r>18||r>166).length
   const obstacles=rows=>rows.filter(s=>!s.passable||Math.abs(s.height)>.01).length
   return {lines,invalid:campusCheck().invalid,through:through.length,blocked:obstacles(through),
    offRoad:paint.filter(([r,g,b])=>Math.max(r,g,b)>158||g>r+20||b>r+27).length,
    drive:drive.length,driveBlocked:drive.filter(s=>!s.passable).length,turn:turn.length,turnBlocked,outside,
    rampGaps:ramp.filter(([r,g,b])=>g-r>18||r>166).length,old,verge,mainEast:main?.cx+main?.w/2,
    profile:{end:profile.at(-1),maxStep:Math.max(...drops),minStep:Math.min(...drops)},
    garageEnd:!groundSamples([[76.3,-267]])[0].passable,
    formerLaneBlocked:!groundSamples([[82,-287]])[0].passable,
    trees:trees.filter(t=>t.x>76&&t.x<110&&t.z<-245&&t.z>-317),
    wing:buildings.filter(b=>b.cx>76&&b.cx<106&&b.cz<-260&&b.cz>-310)}
 })
 for(const [name,pose] of Object.entries(shots)){
   const img=await p.evaluate(pair=>inspectCampus(...pair).jpeg,pose)
   writeFileSync(out+'/'+name+'.jpg',Buffer.from(img.split(',')[1],'base64'))
 }
 const report={map,shots,...info,errors}
 writeFileSync(out+'/results.json',JSON.stringify(report,null,2))
 console.log(JSON.stringify({...report,shots:undefined,trees:info.trees.length,wing:info.wing.length}))
 assert.deepEqual(errors,[])
 if(stage==='after'){
   assert.equal(info.lines.length,1)
   for(const rows of Object.values(map))for(const spans of rows){
     assert.equal(spans.length,1)
     assert.ok(spans[0][0]<=102&&spans[0][1]>=103)
   }
   assert.deepEqual(info.invalid,[])
   assert.equal(info.blocked+info.driveBlocked+info.offRoad,0)
   assert.equal(info.rampGaps+info.turnBlocked+info.outside,0)
   assert.ok(info.mainEast===76&&Math.abs(info.verge-13.05)<.001)
   assert.ok(info.profile.end< -2&&info.profile.maxStep<.013&&info.profile.minStep>=0)
   assert.ok(info.old[0][1]>info.old[0][0]+16&&info.old[1][0]>160)
   assert.ok(info.formerLaneBlocked&&info.garageEnd)
   await p.goto(url+'#north-link')
   await p.waitForFunction(()=>campusCheck().walking&&Math.abs(campusCheck().position[2]+245)<.01)
   await p.keyboard.down('w')
   await p.waitForFunction(()=>campusCheck().position[2]<-253)
   await p.keyboard.up('w')
   report.walk=await p.evaluate(()=>campusCheck().position)
   assert.ok(Math.abs(report.walk[0]-102.5)<.01)
   await p.goto(url+'#chongzhi-parking')
   await p.waitForFunction(()=>campusCheck().walking&&Math.abs(campusCheck().position[0]-104.6)<.01
     &&Math.abs(campusCheck().position[2]+267)<.01&&campusCheck().passable)
   report.parkingView=await p.evaluate(()=>campusCheck().position)
   await p.keyboard.down('w')
   await p.waitForFunction(()=>campusCheck().position[0]<82)
   await p.keyboard.up('w')
   report.walkInside=await p.evaluate(()=>campusCheck().position)
   assert.ok(report.walkInside[1]<.2&&report.walkInside[0]>76.75)
   await p.keyboard.down('s')
   await p.waitForFunction(()=>campusCheck().position[0]>100)
   await p.keyboard.up('s')
   report.walkOut=await p.evaluate(()=>campusCheck().position)
   assert.ok(Math.abs(report.walkOut[1]-1.72)<.01)
   assert.deepEqual(errors,[])
   writeFileSync(out+'/results.json',JSON.stringify(report,null,2))
   console.log('Walk',report.walk)
 }
}finally{await browser.close()}
