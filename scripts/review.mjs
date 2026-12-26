// Deterministic, full scene inspections in a real browser, from the same pose each run.
import { chromium } from 'playwright-core'
import { mkdir,writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const [phase='latest',...selection]=process.argv.slice(2)
const cameras={
 liGate:[[86.5,1.8,34],[86.5,2.5,59]],liRoad:[[84,27,21],[90,0,59]], liAxis:[[0,2,80],[-37,7,91]], liGrille:[[0,9,88],[41,13,95]],renDoor:[[-92,3.5,56],[-104,3.6,59]],
 renRoad:[[-92,2.4,26],[-92,3,53]],renCycle:[[-98.4,1.75,38],[-99.8,1.4,52]],renDeck:[[-92,9,74],[-92,1.8,48]],
 renGates:[[-82,8,30],[-96,2,52]],renCourt:[[-84,32,19],[-92,1,59]],liSt:[[101,1.8,36],[96,3,76]],
 foodFront:[[0,1.93,72],[0,3.8,98]],foodWest:[[-22.5,3,86],[-14,1,94]],foodUpper:[[-39,37,60],[0,4,95]],foodAxis:[[0,2.1,86],[0,6,16]],

  wetWest:[[-126,4,3],[-106,.5,6.5]],wetEast:[[-74,4,1],[-94,.75,8]],wetReturn:[[-102,2,16.1],[-102,2.5,5]],
  guanRelief:[[102.13,2.458,-150.24],[102.99,1.57,-151.15]],guanStatue:[[106.25,2.25,-146.65],[107.1,1.58,-147.37]],
  pondRoad:[[190,2.3,-114.76],[176,1.6,-115.4]],
  theatreLanding:[[155.25,2,-42],[155.25,2.7,-30]],theatreExit:[[154.6,8,14],[155.5,3,-10]],
  theatreReturn:[[150,5.88,-12],[153,.42,3]],theatreWest:[[148.8,2.95,-36.1],[146,3.6,-31]],
  wetHigh:[[-97,19,23],[-94,0,-4]],wetAcross:[[-87,2,-.2],[-90,1.8,10]],wetEnd:[[-115,2.03,.09],[-119,1.7,-6]],
  wetStair:[[-102,1.95,3],[-106,2.2,11]],pondDeck:[[134,19,-122],[163,1,-129]],pondCap:[[158,2,-150],[160,1.5,-132]],
  guanExit:[[111.5,2.3,-137.5],[124,1.9,-119]],guanTurn:[[86,1.73,-175],[93,1.95,-156]],
  sideBridge:[[69,1.72,-82],[69,1.85,-57]],sideTop:[[98,45,-32],[69,0,-71]],
 csEastStep:[[-118.5525, 1.91, -86.1317], [-135.1523, 4.67, -95.3755]],
 csEastTop:[[-145.6364, 9.41, -101.2136], [-128.8865, 2.17, -96.3502]],
 csYard:[[-168, 94, -110], [-168, 0, -111]],
 csEastPlan:[[-130, 39, -101], [-130, 0, -102]],
 csRamp:[[-192.1851, 5.81, -153.9184], [-194.3751, 5.54, -135.6798]],
 csRampTop:[[-194.3653, 6.74, -134.793], [-189.2915, 4.55, -144.2949]],
 csEntry:[[-207.4949, 5.98, -141.8412], [-197.4749, 7.51, -129.3938]],
 csEast:[[-97, 8, -103], [-143, 8, -98]],
 csDoor:[[-211.1659, 5.44, -133.584], [-197.1871, 8, -125.7998]],
 csSteps:[[-212.4867, 5.35, -124.0182], [-200.5927, 6, -119.6841]],
 csRoad:[[-218.6418, 6.48, -136.6025], [-218.7617, 5, -113.7774]],
 csPano:[[-208.8326, 5.47, -135.7185], [-202.0523, 9.65, -117.0631]],
 csPortal:[[-182.7433, 1.73, -73.1174], [-173.986, 4, -88.8435]],
 csGround:[[-217.2336, 5, -87.7454], [-187.3198, 2, -85.9672]],
 csPlan:[[-200, 84, -111], [-200, 0, -112]],
 csCorner:[[-229, 9, -92], [-199, 6, -116]],
 csStepsTop:[[-198.3316, 6.34, -126.4371], [-210.2922, 4.22, -133.0975]],
 csPanLeft:[[-208.8326, 5.47, -135.7185], [-188.8067, 7.2, -153.1817]],
 csPanBack:[[-204.663, 5.8, -128.8183], [-230.8732, 8.8, -143.4137]],
 duskCs:[[-211.2652, 5.47, -131.3502], [-197.1871, 8, -125.7998]],

 bowl:[[311,65,-137],[246,0,-241]],bowlPlan:[[251,220,-238],[251,0,-249]],
 southCut:[[287,6,-219],[249,1,-169]],backLane:[[208,2,-286],[208,.4,-215]],
 standTop:[[206,2.9,-275],[218,.4,-238]],gymLane:[[210,1.82,-169],[252,1.02,-169]],
 bowlSouth:[[286,13,-253],[225,3,-190]],bowlNorth:[[280,13,-250],[213,2,-294]],
 homeStraight:[[243,3,-216],[215,1,-244]],pressBox:[[243,3,-257],[215,0,-252]],
 sportGate:[[194,3,-175],[222,1.2,-190]],courtWest:[[195,14,-274],[166,6,-244]],
 courtBack:[[181,15,-273],[224,3,-207]],northNet:[[189,9,-267],[187,0,-303]],
 endWall:[[265,7,-219],[265,1,-167]],eastBend:[[270,10,-267],[300,1,-315]],
 duskBowl:[[315,36,-220],[224,2,-246]],terraceView:[[213,1.72,-232],[243,-1,-251]],
 southCourt:[[211,41,55],[242,2,122]],southPlan:[[227,142,118],[227,0,105]],
 gateWest:[[-5,2.3,-338],[-18,3.25,-318]],gateSign:[[2,1.93,-331],[1,2.6,-316]],gateLook:[[0,1.8,-330],[10,7,-356]],northPond:[[39,72,-161],[161,33,-339]],
 gardenBank:[[147,8,-155],[119,3,-202]],gardenRun:[[120,2.5,-181],[99,3,-203]],gardenLoop:[[139,51,-172],[119,0,-200]],
 duskGuan:[[134,8,-161],[102,1,-146]],duskHall:[[131,2,36],[131,7,9]],duskCourt:[[155,2,-53.8],[155,4.6,-31]],
 guanWillow:[[102.5,2.58,-146.5],[96,2,-140]],guanJamb:[[104.12,2.32,-144.88],[107.1,1.58,-146.97]],yiApron:[[123,2.4,-241],[126,6.3,-268]],
 tcLane:[[15,2.5,-157],[17,5,-120]],gymApproach:[[203,2.2,-130],[224,5.3,-130]],jsPano:[[-125,2.24,-13],[-131,2.2,-23]],
 gymSide:[[249,1.8,-84.9],[263,3.1,-100]],gymNorth:[[250,9,-209],[262,10,-149]],
 jsCenter:[[-128,2.22,-12],[-140,4,-12]],jsLake:[[-128,2.22,-12],[-112,2,-12]],jsStep:[[-138,4,-15],[-127,1,-12]],jsRoof:[[-108,21,-12],[-128,0,-12]],
 tcFacade:[[5,8,-146],[24,9,-121]],tcLobby:[[13,1.75,-137],[24,3.5,-137]],tcCorner:[[11,8,-159],[24,8,-187]],tcScreen:[[-6,14,-160],[27,10.8,-160]],tcLake:[[143,13,-160],[79,11,-160]],tcRoof:[[37,56,-73],[49,16,-135]],
 gymWest:[[210,1.7,-130],[224,3.45,-130]],gymSouth:[[266,2,-79],[261,6,-101]],gymRoof:[[319,54,-84],[267,16,-132]],
 yiDoor:[[124,2,-249],[126,8,-268]],yiEast:[[188,13,-267],[156,12,-285]],yiRoof:[[99,34,-218],[136,11,-286]],
 hyDoor:[[131,2,36],[131,7,9]],hyCourt:[[155,2,-53.8],[155,4.6,-31]],hyEast:[[205,2,-49],[170,6.5,-49]],hyUnder:[[151,2,-48],[180,3,-48]],hyDeck:[[155,6,-21],[155,4,-48]],hyRoof:[[86,54,-87],[144,10,-26]],
 guan:[[136,8,-162],[102.5,1.2,-146.5]],guanWalk:[[104.6,2.58,-144.4],[86,2.8,-163]],guanRail:[[102.5,2.58,-146.5],[108.5,1.8,-152.5]],guanTop:[[105,67,-136],[105,0,-137]],guanFront:[[100.4,2.58,-148.6],[119,2,-130]],
 tcCourt:[[53,2,-160],[32,8,-160]],tcEntry:[[3,2,-120],[25,8,-120]],tcGate:[[2,2,-200],[23,9,-200]],tcPond:[[111,2,-128],[77,10,-119]],tcNorth:[[92,2,-236],[69,9,-208]],tcPass:[[32,2,-160],[11,5,-160]],
 duskAtrium:[[0,6,-112],[0,21,-5]],duskLake:[[-149,22,-53],[-14,18,-24]],duskTower:[[103,63,-91],[0,17,0]],duskSouth:[[13,9,72],[0,13,21]],
 libSouth:[[2,2.3,48],[0,5,19]],libLobby:[[-5,6.65,-28.7],[.4,7.6,-20.55]],libSteps:[[-68,2,-3],[-38,5,-3]],
 libEast:[[62,2,4],[37,4,0]],libCorner:[[60,28,-41],[30,22,-16]],libWall:[[8,29,-54],[22,29,-21]],libWalk:[[0,2,-50],[0,8,-23]],
 
 shiFront:[[-4,8,-189],[-23,9,-200]],huiFront:[[-4,10,-133],[-23,9,-120]],fireTop:[[6,16,-160],[-62,5,-160]],firePaint:[[-22,6,-161],[-35,0,-161]],
 zhiSign:[[28,2,-276],[34,1.3,-273]],zhiWalk:[[18,1.72,-278],[37,6,-279]],zhiRoof:[[33,67,-221],[56,9,-284]], fireLow:[[-24,2,-160],[-89,4,-160]],
 tree2:[[10,2,-216],[14,4,-207]],tree3:[[-200,2.3,-63],[-212,6,-52]],
 shi:[[-3,12,-170],[-28,10,-198]],hui:[[4,14,-156],[-29,11,-123]],zhi:[[3,20,-264],[41,10,-284]],zhiDoor:[[20,2,-278],[37,7,-280]],
 shiDoor:[[-9.7,2.25,-194.3],[-26,5.4,-194.3]],huiDoor:[[-10.4,2.2,-125.7],[-26,5.2,-125.7]],fire:[[3,4,-160],[-65,3,-160]],labsRoof:[[-48,130,-175],[-52,0,-161]],
 sunken:[[9,5,84],[7,-1,97]],lower:[[6.5,-.68,94.6],[7.62,-1.16,98.4]],corner2:[[-167,3,5],[-185,7,18]],door2:[[-184,3,-5],[-199,6,13]],
 stairTop:[[214.4,6.58,-58.1],[214.4,5,-45]],laneMark:[[205.1,3.6,-30.7],[205.1,0,-34.8]],staffDoor:[[201.3,2.1,-48],[215,4.2,-50]],

 jjy:[[195,3,-49],[220,5,-52]],jjyTop:[[177,44,-27],[232,5,-51]],bike:[[205,1.95,-29],[205,2,-69]], staffStair:[[204,2.5,-48],[215,5,-59]],

 inscription:[[-162.5,1.74,-195.2],[-155,2.3,-194]],liDoor:[[-166,2.1,-197],[-146,8,-194]], bus:[[-127,6,-276],[-162,3,-295]],lowLane:[[-93,2,-202],[-94,6,-172]],

 liWest:[[-191,9,-192],[-143,9,-194]],yuFace:[[-217,7,-108],[-250,9,-132]], parking:[[-210,32,-271],[-170,2,-302]],
 avenue:[[-93,2,-157],[-93,4,-238]],crown:[[26,3,-202],[12,7,-164]],glade:[[-190,12,-76],[-223,4,-38]],

 ren:[[-92,2,34],[-92,5,51]],cheng:[[128,15,83],[168,13,52]],deck:[[38,6,65],[42,3,80]],
 yu:[[-214,41,-86],[-255,10,-136]], researchGate:[[-265,2,-297],[-262,9,-234]],
 resCourt:[[-183,42,-160],[-132,15,-200]], lee:[[-121,3,-157],[-139,9,-173]],
 newHall:[[-67.8,1.8,-247],[-67.8,5,-261]], eastDoor:[[-20,3,-281],[-41,7,-282]],

 nw:[[-192,116,-100],[-198,4,-245]], energy:[[-254,6,-326],[-288,6,-305]], northwest:[[-263,2.1,-337],[-266,4,-289]],
 service:[[-70.5,2.1,-244],[-70,5,-260]], serviceSide:[[-52,5,-249],[-73,4,-259]], zhengxin:[[-12,5,-282],[-40,8,-281]], zxRoof:[[-16,55,-231],[-61,12,-277]],
 chongli:[[-153,4,-149],[-133,8,-174]], chongxin:[[-182,7,-222],[-225,10,-205]], research:[[-68,78,-112],[-168,8,-204]],
 street:[[-82,2.15,-250],[-34,3,-253]], dormRamp:[[-92,3,40],[-92,4,58]], dormRoof:[[96,41,41],[68,13,92]],
 wetland:[[-112,2.1,1],[-71,4,-21]],decks:[[-99,37,-41],[-89,0,1]],pond:[[136,8,-168],[161,2,-137]],pergola:[[154,2,-144],[165,2,-128]],
 campus:[[0,623,-80],[0,0,-81]],axis:[[5,113,-321],[0,0,-102]],
 west:[[-72,54,-59],[-163,10,-108]],garden:[[-95,19,-99],[-160,10,-112]],
 south:[[-148,10,-44],[-177,13,-89]],entry:[[-220,7,-161],[-191,13,-127]],
 labs:[[-111,51,-170],[-163,10,-117]],crossing:[[-106,2,-85],[-164,10,-110]],
 bridge:[[-2,3.1,-85],[0,16,0]],library:[[80,51,-83],[0,20,-4]],lake:[[-132,60,13],[-61,4,-40]],
 east:[[122,76,-100],[45,10,-156]],teach:[[5,12,-149],[39,10,-167]],quad:[[-110,70,-213],[-43,7,-155]],
 sport:[[151,74,-78],[261,9,-136]],track:[[174,100,-170],[251,0,-245]],arches:[[194,4,-127],[231,10,-129]],
 dorm:[[15,90,194],[88,6,99]],food:[[-27,9,58],[0,6,115]],terrace:[[-93,37,-72],[-131,3,-12]],
 activity:[[155,4,-15],[155,7,-46]],foyer:[[88,3,-15],[119,8,-15]],geo:[[123,5,-244],[126,9,-268]],second:[[-170,19,-25],[-204,6,21]],dormEnd:[[23,12,34],[42,11,55]],housingPlan:[[-110,215,69],[-110,0,68]],lattice:[[-7,4,71],[0,7,98]],gallery:[[-5,9,-160],[34,9,-160]],plaza:[[-110,5,-24],[-128,2,-12]],stand:[[283,11,-295],[219,6,-246]],porch:[[-188,4,-67],[-175,11,-87]], hall:[[78,33,38],[138,9,-22]],gate:[[-11,15,-365],[0,6,-298]]
}
const out='work/reviews/'+phase
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 page.on('console',m=>{if(m.type()==='error'){console.error(m.text());errors.push(m.text())}})
 await page.goto(pathToFileURL(resolve(process.env.REVIEW_HTML||'dist/index.html')).href+'?check')
 await page.waitForSelector('#loading',{state:'hidden',timeout:60000})
 await page.screenshot({path:out+'/overview.png'})
 const stats={initial:await page.evaluate(()=>window.campusCheck())}
 console.log(stats.initial)
 const {roads,buildings}=await page.evaluate(()=>window.campusLayout())
 const conflicts=[]
 for(const [roadId,road] of roads.entries())for(let i=1;i<road.length;i++){
   const [x,z]=road[i-1],[u,v]=road[i],count=Math.ceil(Math.hypot(x-u,z-v))
   for(const {cx,cz,w,d,c,s} of buildings){
     let nearest=Infinity,where=null
     for(let k=0;k<=count;k++){
       const dx=x+(u-x)*k/count-cx,dz=z+(v-z)*k/count-cz
       const clearance=Math.max(Math.abs(dx*c+dz*s)-w/2,Math.abs(dz*c-dx*s)-d/2)
       if(clearance<nearest){nearest=clearance;where=[Math.round(cx+dx),Math.round(cz+dz)]}
     }
     if(nearest<4.95)conflicts.push({roadId,where,building:[cx,cz],clearance:+nearest.toFixed(2)})
   }
 }
 stats.roadConflicts=conflicts
 console.log('Road proximity',conflicts.length,'centre intrusions',conflicts.filter(o=>o.clearance<0).length)
 for(const name of selection.length?selection:Object.keys(cameras)){
   const warm=Number(name.startsWith('dusk'))
   if((await page.evaluate(()=>window.campusCheck().warm))!==warm){
     await page.locator('#light').click()
     await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
   }
   const {jpeg,...report}=await page.evaluate(p=>window.inspectCampus(...p),cameras[name])
   await writeFile(out+'/'+name+'.jpg',Buffer.from(jpeg.split(',')[1],'base64'))
   stats[name]={...report,camera:cameras[name],warm}
   console.log(name,report.calls,report.triangles)
 }
 await writeFile(out+'/metrics.json',JSON.stringify({...stats,errors},null,2))
 if(errors.length||stats.initial.invalid.length||conflicts.some(o=>o.clearance<0))throw new Error('Review failed, see metrics.json')
}finally{await browser.close()}
