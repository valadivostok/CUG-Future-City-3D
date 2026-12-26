import {junctionPaint,streetEdges} from './streets.js'
import {ringMarkings} from './ring-markings.js'
import {westRoad} from './west-road.js'
import {hallStreets,managedGrove} from './hall-streets.js'
import {groveSeeds,bankSeed} from './grove-seeds.js'
import {sw,livingPaths,angle as southAngle} from './southwest.js'
import {bikeBed,bikeXs,bikeZs,residentialLane,diningGarden} from './living.js'
import {athletics,goals} from './athletics.js'
import {eastVerge} from './east-verge.js'
import {courtLinks} from './court-links.js'
import {residenceVerge} from './residence-verge.js'
import {drives,roads,outer,northLane,northHalf,northX,undashed} from './road-plan.js'
import {northFrontage} from './north-link.js'
import {teachingX,teachingHalf,teachingDrive} from './teaching-plan.js'
import {rampXs,rampZs,rampFloor} from './zhi-plan.js'
import {campusFence} from './perimeter.js'
import {inlet,spit,campusBank as bank} from './east-footbridge.js'
import {approachPaving} from './east-span.js'
import {grandstand} from './grandstand.js'
import {stadiumXs,stadiumZs,inBowl} from './bowl-plan.js'
import {sportsAccess,meshPanels,courtLamp} from './sports-access.js'
import {mingde} from './mingde.js'
import {groundSurface} from './surfaces.js'
import {plantLayers} from './planting.js'
import {shoreReserve} from './shore.js'
import {grade,gardenPoint} from './terrain.js'
import * as T from 'three'
import {scene,seedPlanting,bar,block,PI,TAU,rand,pick,canvas,texture,inside,buildings,trees,intersects,box,cyl,tree,bush,rock,lamp,bench,pt} from './world.js'

// Local metre grid, with the library at (0,0). North is -Z.
export const boundary=[[-309,-331],[310,-331],[316,157],[35,157],[-55,148],[-126,128],[-202,92],[-295,37]]
export const waterline=[[0,-76],[21,-77],...inlet,[94,-117],[92,-132],[98,-146],[111,-155],[125,-161],[132,-174],[145,-182],[164,-180],[178,-173],[185,-161],[184,-145],[178,-139],[173,-141],[160,-149],[156,-147],[152,-129],[144,-125],[132,-134],[123,-146],[114,-148],[103,-143],[98,-132],[99,-114],[95,-99],...spit,[50,-50],[40,-48.7],[30,-48.5],[0,-48.6],[-26,-48.6],[-38,-48.7],[-53,-47],[-61,-37],[-64,-20],[-73,-7],[-86,4],[-107,6],[-118,-6],[-129,-19],[-126,-37],[-113,-48],[-103,-68],[-96,-82],[-84,-83],[-70,-78],[-54,-81],[-40,-78],[-27,-81],[-12,-77]]
export const lake=new T.CatmullRomCurve3(waterline.map(([x,z])=>new T.Vector3(x,0,z)),true).getSpacedPoints(410).map(p=>[p.x,p.z])
export const onWater=(x,z)=>x>-140&&x<190&&z>-195&&z<10&&inside(x,z,lake)
export {roads}
const gx=canvas(4096,3072)
const X=-390,Z=-398,W=800,H=600,scale=4096/W
gx.setTransform(scale,0,0,scale,-X*scale,-Z*scale)
export function fill(x,z,w,d,col,a=0){
  gx.save();gx.translate(x,z);gx.rotate(a)
  gx.fillStyle=col;gx.fillRect(-w/2,-d/2,w,d)
  gx.restore()
}
// Read the painted layer on demand in the offline scene inspector. A
// grass gap is walkable, so collision checks alone cannot detect it.
export function inspectPaving(points){
  const data=gx.getImageData(0,0,gx.canvas.width,gx.canvas.height).data
  return points.map(([x,z])=>{
    const k=(Math.floor((x-X)*scale)+gx.canvas.width*Math.floor((z-Z)*scale))*4
    return [data[k],data[k+1],data[k+2]]
  })
}
function path(points,color,width=0,closed=false,cap=gx.lineCap){
  gx.beginPath()
  for(const [x,z] of points)gx.lineTo(x,z)
  if(closed)gx.closePath()
  if(width){
    const previous=gx.lineCap
    gx.lineCap=cap;gx.lineWidth=width;gx.strokeStyle=color;gx.stroke()
    gx.lineCap=previous
  }else{gx.fillStyle=color;gx.fill()}
}
function circle(x,z,r,color,width=0){
  gx.beginPath();gx.arc(x,z,r,0,TAU)
  if(width){gx.lineWidth=width;gx.strokeStyle=color;gx.stroke()}
  else{gx.fillStyle=color;gx.fill()}
}
function shadow(x,z,w,d,a=0){
  gx.save();gx.translate(x,z);gx.rotate(a)
  for(let i=1;i<=7;i++)fill(0,0,w+i*.83,d+i*.83,'rgba(25,39,47,'+(.115/i**.55)+')')
  gx.restore()
}
const grass='#93b958', hedge='#618f3c',pave='#dcd7c8',kerb='#f2ecdb',asphalt='#757b7d'
function plaza(x,z,w,d){
  fill(x,z,w,d,pave)
  for(let u=-w/2;u<=w/2;u+=4)fill(x+u,z,.15,d,'#b6b2aa')
  for(let v=-d/2;v<=d/2;v+=4)fill(x,z+v,w,.15,'#b6b2aa')
}
const crossings=[]
function crossing(x,z,a=0){
  crossings.push([x,z])
  fill(x,z,4.8,9.72,asphalt,a)
  for(let i=-5;i<=5;i++){
    const [u,v]=pt(x,z,a,0,i*.9)
    fill(u,v,4,.46,'#f6f4e8',a)
  }
}
// Two offset bends and a central lawn visible from the third pool. Pale
// margins distinguish the raised path from the grassed slope below it.
function pondGarden(){
  const loop=(r,a,b,n)=>Array.from({length:n+1},(_,i)=>gardenPoint(a+(b-a)*i/n,r))
  const turns=[...loop(20,-.33,TAU-.96,62),[134.6,-214.3],[133.8,-211.5],...loop(12,-.63,TAU-.21,55)]
  const spur=[[141.6,-202.6],[152,-209],[165,-223]]
  for(const segment of [turns,spur]){
    path(segment,'#d2d0bf',3.76)
    path(segment,'#926365',3.19)
    path(segment,'#aa7370',2.86)
    for(let i=2;i<segment.length;i+=3){
      const [x,z]=segment[i-1],[u,v]=segment[i]
      const a=Math.atan2(v-z,u-x)
      fill(x,z,.085,3.18,'#c0867d',a)
    }
  }
  for(let i=0;i<2;i++){
    const arc=loop(i?9.9:17.9,i?.15:.21,i?3.39:3.04,i?28:46)
    for(let k=1;k<arc.length;k++){
      const [x,z]=arc[k-1],[u,v]=arc[k]
      const h=grade(x,z),H=grade(u,v)
      bar([x,h+.12,z],[u,H+.12,v],.19,'#c1a5a0',false,.26)
    }
  }
  // Trees follow the toes of the banks. Keep both paved bends clear.
  for(let j=0;j<17;j++){
    const a=.29+j*.306
    for(const r of j%3===0?[15.74,6.95]:[15.74]){
      const [x,z]=gardenPoint(a,r),h=5.61+Math.sin(j*2.84)*1.37,y=grade(x,z)
      const n=trees.length
      tree(x,z,h,'green',y)
      if(trees.length===n)continue
      for(let t=0;t<3;t++){
        const dx=.76*Math.cos(t*TAU/3),dz=.76*Math.sin(t*TAU/3)
        bar([x+dx,grade(x+dx,z+dz),z+dz],[x,y+1.96,z],.054,'#78674c',true)
      }
    }
  }
  for(const [x,z] of [[93,-196],[142,-188],[131,-181],[126,-181],[101,-183],[117,-178],[150,-190],[159,-186]]){
    tree(x,z,5.4+Math.sin(x)*1.29)
    for(let j=-1;j<=1;j++){
      const u=x+1.17*j,v=z+.82*Math.cos(j*x)
      bush(u,grade(u,v)+.45,v,.87,.54,.69,j?'#7d9a4c':'#69833e')
    }
  }
  for(let j=0;j<13;j++){
    const [x,z]=gardenPoint(.68+j*.143,24.56)
    rock(x,grade(x,z)+.19,z,.42+(j%3)*.13,.31,.51,j%2?'#b3aa92':'#bdb8a2')
  }
  // Short, dark posts and drooping ropes along the far bank.
  let last=null
  for(let i=0;i<lake.length;i++){
    const [x,z]=lake[i]
    if(x<123||x>176||z>-161)continue
    const [u,v]=lake[(i+1)%lake.length],a=Math.atan2(v-z,u-x)
    const p=pt(x,z,a,0,-1.68)
    if(onWater(...p))continue
    if(last&&Math.hypot(last[0]-p[0],last[1]-p[1])<2.35)continue
    const [px,pz]=p,h=grade(px,pz)
    box(px,h+.37,pz,.075,.74,.075,'#504c42')
    if(last&&Math.hypot(last[0]-px,last[1]-pz)<5.6){
      const [lx,lz,ly]=last
      for(const y of [.31,.699]){
        const mid=[(px+lx)/2,(h+ly)/2+y-.09,(pz+lz)/2]
        bar([lx,ly+y,lz],mid,.024,'#5e564a')
        bar(mid,[px,h+y,pz],.024,'#5e564a')
      }
      block((px+lx)/2,(pz+lz)/2,Math.hypot(px-lx,pz-lz),.07,Math.atan2(pz-lz,px-lx))
    }
    last=[px,pz,h]
  }
}
export function landscape(){
  gx.lineCap='round';gx.lineJoin='round'
  fill(0,-80,1000,800,'#769c58')
  path(boundary,grass)
  for(let i=0;i<21000;i++){
    const x=rand()*650-330,z=rand()*500-338
    circle(x,z,rand()*6,pick(['#c3d45118','#57943817','#93a53020','#fffbaa10']))
  }
  // Main axis and paved courtyards
  plaza(0,-163,42,153);plaza(0,-286,65,86)
  plaza(0,-159,178,22);plaza(-5,26,123,18)
  plaza(0,79,65,64)
  for(let x of [-55,54])for(let z of [-124,-201])plaza(x,z,66,63)
  for(let x of [-59,139,-139])plaza(x,-284,58,65)
  plaza(53.5,-284,45,65)
  for(const s of [-1,1]){
    for(const z of [-198,-124]){
      if(s===-1)plaza(-17,z,13,53)
      else plaza(14,z,14,51)
      for(let i=-2;i<=2;i++){
        if(s===-1&&Math.abs(z+9.1*i+(z===-198?194.3:125.7))<7.7)continue
        tree(14*s,z+9.1*i,5.71+rand()*1.95,'green',.4)
        if(s<0){
          const centre=z+9.1*i
          box(-14,.19,centre,2.68,.38,2.69,'#b7aa94')
          box(-14,.39,centre,2.71,.06,2.74,'#cbbcac')
          box(-14,.43,centre,2.42,.04,2.43,'#625346')
          for(const d of [-1,1])bush(-14+d*.61,.64,centre,.69,.58,.91,'#5a7439')
          block(-14,centre,2.68,2.69)
         }else{
          // 72430208/l,r. Stone tree wells flank the lawn along the axis.
          const v=z+9.1*i
          box(14,.18,v,2.6,.36,2.6,'#93806b')
          for(let j=0;j<4;j++)box(14,.083+j*.076,v,2.64,.035,2.64,'#c6b7a0')
          box(14,.39,v,2.81,.08,2.81,'#d5c4ac')
          box(14,.43,v,2.36,.03,2.36,'#64513d')
          block(14,v,2.64,2.64)
          for(let t=0;t<6;t++)bush(14+.73*Math.cos(t*PI/3),.65,v+.7*Math.sin(t*PI/3),.54,.46,.56,t%2?'#546d36':'#5e793c')
          if(i!==0)bench(10*s,z+9*i,PI/2)
        }
      }
      for(let i of [-1,1])lamp(9*s,z+17*i,0,true)
    }
    for(let i=0;i<3;i++){
      fill(s*16,-303+18*i,13,15,hedge)
      fill(s*16,-303+18*i,12,14,'#804b38')
      if(s>0||i!==1)for(let j of [-1,1])tree(s*16,-303+18*i+j*3,6+rand()*1.5,i===1?'gold':'green')
      if(s>0||i!==1)tree(s*27,-303+18*i,8+rand())
    }
    for(let z of [-190,-129]){
      fill(0,z,11,27,grass)
      fill(0,z,10,25,'#9bbf4a')
    }
    for(const z of [56,75]){
      fill(s*18,z,17,13,grass);tree(s*18,z,7)
      for(const i of [-1,1])tree(s*23,z+3.5*i,5,'pink')
    }
  }
  path([[-310,-174],[-214,-174],[-210,-157]],pave,6)
  for(const [x,end] of [[-108,123],[-93,113],[-31,91],[31,91],[94,81],[152,81],[258,81]])
    path([[x,39],[x,end]],pave,4)
  for(let z of [73,113])path([[-105,z],[148.4,z]],pave,4)
  // Footpaths serving the angled dormitory wings and second dining entrance.
  path([[-154,30],[-157,51],[-112,65],[-93,65]],pave,3.1)
  path([[-179.4,65],[-171,65],[-116,85],[-93,85]],pave,3.2)
  path([[-179,39],[-172,49],[-184,75],[-166,83]],pave,3.6)
  livingPaths(path,fill)
  path([[-64,13],[-92,14],[-119,9],[-133,-10]],pave,7)
  path([[-143,-44],[-190,-70],[-235,-97]],pave,14)
  path([[-195,-150],[-143,-150],[-107,-150]],pave,4.5)
  path([[-138,-58],[-178,-79],[-211,-97],[-222,-102]],pave,4.2)
  path([[-176,-86],[-182,-75]],pave,10)
  path([[teachingX,-232],[165,-223],[164,-184]],pave,3)
  pondGarden()
  // Curved promenades follow the lake outline.
  path(lake,kerb,10,true);path(lake,'#d7c7af',8.8,true);path(lake,'#89a74e',4.4,true)
  path(lake,'#d8d0b8',1.2,true)
  path(lake.filter(([x,z])=>x>122&&z< -123),grass,10.2)
  // The east street reaches the north ring. Lay the footways first to
  // avoid a pale seam across the T and the fork by 观水桥.
  path(teachingDrive,pave,9.6)
  path(bank,pave,9.6)
  // 71507207/d. The trees by the classroom street grow down to a
  // revetment. The parallel path belongs on the opposite bank only.
  const lawn=lake.slice(0,lake.findIndex(([x,z])=>z< -88)).filter(([x])=>x>16)
  path(lawn,'#90ac56',9.92)
  path(lawn,'#baba9c',1.23)
  path(lake,'#598e86')
  approachPaving(path)
  for(const wide of [16,11,9.9])for(const road of drives){
    if(road===northLane&&wide===16)continue
    const w=road===outer?wide+9:road===northLane?2*northHalf+(wide===11?.40:0):wide
    path(road,wide===16?pave:wide===11?kerb:asphalt,w)
  }
  junctionPaint(path,fill)
  gx.setLineDash([3,4])
  for(const road of drives)if(!undashed.has(road))path(road,'#ede3bc',.22)
  gx.setLineDash([])
  // Interrupt the centre dash at cross streets, including the gym drive.
  for(const [x,z] of [[197,-78],[197,-19],[262,-78],[262,-19],[262,81],[northX,-322],
    [-93,-322],[-264,-258],[-264,-322],[-92,-243]]){
    fill(x,z,9.74,9.74,asphalt)
  }
  for(let i=-5;i<=5;i++)fill(...sw(i*.82,69),.43,3.8,kerb,southAngle)
  for(const s of [-1,1])for(let j=0;j<4;j++)sphereBollard(...sw(s*(4.8+j*.88),73))
  // Paired crossings on the approach to the main gate, 71464667/l,r.
  fill(0,-326,51,8.34,asphalt)
  for(const side of [-1,1]){
    for(let j=0;j<17;j++)fill(side*14,-348.06+j*1.012,4.84,.56,'#f3f2df')
    fill(side*17.16,-340, .29,17.1,'#e3e2d0')
  }
  // Narrow access along the north bank and the zebra crossing at the bridge.
  const bankAsphalt='#686e73'
  path(bank,bankAsphalt,6.8)
  path(teachingDrive,bankAsphalt,2*teachingHalf,false,'butt')
  path([[85.6,-164.6],[87.79,-161.21]],bankAsphalt,7.56)
  for(let x=-5;x<=5;x++)fill(x,-88,.5,5.6,kerb)
  for(let x of [-60,0,59])crossing(x,36)
  for(let z of [-86,-28])crossing(197,z,PI/2)
  crossing(186.2,-198.85,Math.atan2(33,31))
  circle(0,-243,18,pave);circle(0,-243,16.5,asphalt)
  fill(0,-243,38,9.9,asphalt)
  crossing(0,-260,PI/2);crossing(0,-229,PI/2)
  path([[-7,-243],[7,-243]],kerb,11);path([[-7,-243],[7,-243]],hedge,10)
  for(let i=-4;i<=4;i++)bush(i*2,.48,-243,1.7,.75,2.6)
  for(let i=-8;i<9;i++)sphereBollard(i*1.75,-225)
  // The perimeter boulevard is wider than the internal drives. Keep both
  // rows behind its kerbs, not on the traffic lanes.
  for(const z of [-329.2,-351.4])for(let x=-290;x<=308;x+=10)if(Math.abs(x)>27&&Math.abs(x+264)>10){
    const tz=z===-329.2?(x< -270?-327.75:x===-250?-329.66:x>=210?-328.92:z):z
    fill(x,tz,1.44,1.54,'#807453')
    tree(x,tz,6+rand()*3)
  }
  for(let x=-293;x<309;x+=11){
    if(Math.abs(x)>22&&x<112&&Math.abs(x+215)>6&&Math.abs(x+66)>8&&Math.abs(x+92)>7&&Math.abs(x+264)>7){
      // Keep the garage threshold, crossing and corner paving clear.
      const tx=x===81?76.36:x===103?113.3:x
      const tz=x< -158&&x>=-194?-251+(x+158)*14/47:x===92||x===103?-256.4:x===81?-255:-251
      tree(tx,tz,6+rand()*2)
    }
    if(Math.abs(x)>64&&x<123&&x>-139)tree(x===70?73.32:x,x===-128?24.2:28,7+rand()*2)
  }
  for(let z=-320;z<151;z+=10)tree(311,z===-80?-85:z===-20?-26:z===80?74:z,6+rand()*3)
  // Service forecourt (71590164).
  plaza(-60,-253.4,46,9.55)
  for(const x of [-78,-53,-45]){
    fill(x,-255.8,6.9,3.5,'#87a256')
    for(const s of [-1,0,1])bush(x+s*2,.49,-255.8,1.26,.63,1.42)
    if(x!==-78)tree(x,-255.8,5.2)
  }
  crossing(-67.8,-243)
  // White stop bars at the crossings and two near-edge gutter lines on the
  // southern ring (71590157/f,r). End each bar short of the crossing.
  for(const u of [-60,0,59]){
    for(const s of [-1,1])fill(u+s*3.47,36-s*2.52,.28,4.29,'#efecdf')
  }
  for(const s of [-1,1])fill(-67.8+s*3.47,-243-s*2.52,.28,4.31,'#efecdf')
  for(const x of [-72.5,-71,-61,-59.5])sphereBollard(x,-249)
  // 71590148: red cycle path, buffer strip and two rows of planting.
  fill(205.12,-48.38,2.71,43.75,kerb)
  fill(205.12,-48.38,2.36,43.75,'#995c61')
  const stripe='#eeeade'
  for(const s of [-1,1])box(205.12+1.22*s,.012,-48.38,.085,.021,43.75,stripe)
  for(const z of [-65,-34]){
    // Keep the bicycle symbols legible below the campus map's pixel size.
    const mark=(a,b)=>bar([205.12+a[0],.02,z+a[1]],[205.12+b[0],.02,z+b[1]],.044,stripe,false,.037)
    for(const v of [-.76,.76]){
      const p=a=>[.366*Math.sin(a),v+.366*Math.cos(a)]
      for(let j=0;j<20;j++)mark(p(j*PI/10),p((j+1)*PI/10))
    }
    const outline=[[0,.76],[-.39,.28],[0,.09],[0,.76],[.43,.44],[-.39,.28],[-.35,-.54],[0,-.76]]
    for(let j=1;j<outline.length;j++)mark(outline[j-1],outline[j])
    mark([-.45,-.43],[.43,-.43]);mark([-.14,.02],[.17,.05])
  }
  for(const z of [-64,-56,-38,-30]){
    fill(202.93,z,1.57,6.25,grass)
    tree(202.94,z,5.92)
    for(let i=-3;i<=3;i++)bush(202.95,.45,z+.83*i,.75,.64,.71,'#637e3a')
  }
  northStreets()
  fireLane()
  for(let x=-127;x<136;x+=24)lamp(x,x===-127?25.9:30)
  for(let z=-180;z<-28;z+=26)lamp(z===-180?201.9:z>-71?203:204,z===-128?-141:z===-76?-93:z===-50?-60:z)
  for(let x=-259;x<160;x+=30)if(Math.abs(x)>18)lamp(x,x===131?-234:-237)
  for(const x of [-1,1])for(let i=0;i<6;i++){
    tree(x*(15+i*6),25,5+rand()*1.7,i%4===1?'pink':'green')
    if(i>=4)sphereBollard(x*(2+i*2.1),28)
  }
}
function sphereBollard(x,z){cyl(x,.32,z,.23,.64,'#b1b0a5')}
export function sports(){
  const mesh=meshPanels()
  const line='#f7f5e6'
  function arc(x,z,r,start,end,width=.18){
    gx.beginPath();gx.arc(x,z,r,start,end);gx.strokeStyle=line
    gx.lineWidth=width;gx.stroke()
  }
  function field(x,z,w,d){
    const count=18,u=w*.49,v=d*.49
    for(let i=0;i<count;i++)fill(x,z+d*((i+.5)/count-.5),w,d/count+.03,i%2?'#397048':'#83a84a')
    path([[x-u,z-v],[x+u,z-v],[x+u,z+v],[x-u,z+v]],line,.23,true)
    fill(x,z,2*u,.22,line);circle(x,z,w*.133,line,.22);circle(x,z,.23,line)
    for(const s of [-1,1]){
      const edge=z+s*v
      for(const [a,b] of [[.598,.31],[.273,.104]]){
        path([[x-u*a,edge],[x-u*a,edge-s*v*b],[x+u*a,edge-s*v*b],[x+u*a,edge]],line,.19)
      }
      circle(x,edge-s*v*.209,.17,line)
      const opening=Math.acos(.101*v/(w*.133))
      arc(x,edge-s*v*.209,w*.133,-s*PI/2-opening,-s*PI/2+opening,.19)
    }
    goals(x,z,v)
  }
  function court(x,z,w,d,tennis=false){
    const u=w/2-.91,v=d/2-1.73
    fill(x,z,w,d,'#bb514e');fill(x,z,2*u,2*v,tennis?'#558d98':'#4b8d79')
    path([[x-u,z-v],[x+u,z-v],[x+u,z+v],[x-u,z+v]],line,.15,true)
    fill(x,z,2*u,.16,line)
    if(tennis){
      const half=(w-.75)/2
      for(const t of [-1,1]){
        cyl(x+half*t,.54,z,.044,1.08,'#366353')
        block(x+half*t,z,.1,.1)
        for(let i=0;i<6;i++){
          const u=x+half*t*i/6,v=x+half*t*(i+1)/6
          const h=.918+.15*(i/6)**2,top=.918+.15*((i+1)/6)**2
          mesh.panel(u,z,v,z,.04,h-.04,.074)
          bar([u,h,z],[v,top,z],.048,line)
        }
      }
      block(x,z,2*half,.062)
      for(const s of [-1,1]){
        fill(x,z+v*s*.535,1.5*u,.15,line)
        fill(x+s*u*.75,z,.15,2*v,line)
      }
      fill(x,z,.15,v*1.07,line)
      return
    }
    circle(x,z,1.76,'#b94e43');circle(x,z,1.76,line,.16)
    for(const s of [-1,1]){
      const edge=z+s*v,hoop=edge-s*1.55
      fill(x,edge-s*2.88,4.73,5.73,'#b94e43')
      circle(x,edge-s*5.75,1.72,'#b94e43');circle(x,edge-s*5.75,1.72,line,.15)
      for(const k of [-1,1]){
        fill(x+k*2.38,edge-s*2.88,.14,5.73,line)
        fill(x+k*6.43,edge-s*1.36,.15,2.7,line)
      }
      arc(x,hoop,6.54,-s*PI/2-1.39,-s*PI/2+1.39)
      // Open steel truss and net, 71590130/d and 71590131/d.
      const pole=edge+.89*s,board=hoop+.42*s,frame='#20645d'
      box(x,.14,pole,.87,.28,1.37,frame)
      block(x,pole,.87,1.37)
      box(x,1.32,pole,.321,2.64,.38,frame)
      for(const k of [-1,1]){
        bar([x+k*.13,.34,pole+s*.58],[x+k*.13,1.55,pole],.066,frame)
        bar([x,2.27,pole],[x+k*.45,3.33,board],.068,frame)
        bar([x,2.57,pole],[x+k*.59,3.83,board],.061,frame)
        box(x+k*.878,3.465,board,.056,1.1,.072,line)
        box(x,3.465+k*.535,board,1.81,.064,.072,line)
        box(x+k*.29,3.29,board-s*.046,.041,.46,.039,line)
        box(x,3.29+.214*k,board-s*.046,.59,.045,.039,line)
      }
      box(x,3.465,board,1.717,1.018,.035,'#8dafb3')
      box(x,3.039,hoop+.343*s,.135,.051,.2,'#be4c28')
      const point=(i,r,y)=>[x+r*Math.cos(i*PI/8),y,hoop+r*Math.sin(i*PI/8)]
      for(let i=0;i<16;i++){
        bar(point(i,.235,3.05),point(i+1,.235,3.05),.024,'#d35529')
        for(const k of [-1,1])bar(point(i,.229,3.035),point(i+k,.139,2.649),.009,line)
      }
    }
  }
  athletics()
  grandstand()
  field(176,120,46,63.4)
  for(let i=0;i<2;i++)for(let j=0;j<2;j++)court(179.4+i*15.6,-273.3+j*32.3,15.6,32.3)
  for(let i=0;i<6;i++)for(let j=0;j<2;j++)court(209+i*16.7,104+j*31.6,16.7,31.6)
  for(let i=0;i<3;i++)court(275+i*12.1,63,12.1,28,true)
  // Southern group. Leave gaps along the sideline and behind the baskets
  // for access from the path, avoiding the 81 m cross street.
  for(const x of [200.65,234.05,267.45,300.85]){
    for(const z of [92,110,127,146])courtLamp(x,z)
  }
  for(const x of [200.65,300.85]){
    for(const [a,b] of [[88.2,112],[116,135],[138,151]])mesh.fence(x,a,x,b)
  }
  for(const z of [88.19,151.47])for(let i=0;i<6;i++){
    const x=209+i*16.7
    mesh.fence(x-(i===0&&z<90?4.08:6.78),z,x+6.78,z)
  }
  mesh.finish()

}

export function finishGround(includeOutside=true){
  sportsAccess({path,fill,plaza,crossing})
  eastVerge({fill,path})
  courtLinks({fill,path})
  seedPlanting()
  residentialLane(fill,path,circle,crossing)
  diningGarden(fill)
  mingde(fill)
  residenceVerge({path,fill,boundary})
  westRoad({path,fill,tree})
  hallStreets({path,fill,bank,onWater})
  ringMarkings({path,fill,level:grade,crossings})
  northFrontage({path,fill})
  const data=gx.getImageData(0,0,4096,3072)
  const land=(x,z)=>{
    const i=4*(Math.floor((z-Z)*scale)*4096+Math.floor((x-X)*scale))
    return data.data[i+1]>data.data[i]+14&&data.data[i]<172&&data.data[i+2]<109
  }
  for(const seed of groveSeeds){
    seedPlanting(seed)
    const x=rand()*616-306,z=rand()*478-327
    if(managedGrove(x,z)||x>76&&x<110.5&&z>-317&&z<-248)continue
    if(z>-243&&z< -164&&Math.abs(x-teachingX)<teachingHalf+1.5)continue
    if(shoreReserve(x,z)||!inside(x,z,boundary)||!land(x,z)||onWater(x,z)||intersects(x,z,buildings,3.6))continue
    if(x>-251&&x< -129&&z>-313&&z< -268)continue
    if(z>36&&x< -170){
      const u=(x+173)*Math.cos(southAngle)+(z-11)*Math.sin(southAngle)
      const v=(z-11)*Math.cos(southAngle)-(x+173)*Math.sin(southAngle)
      if(Math.abs(u)<28&&v>69||u> -44&&u< -9&&v<=69)continue
    }
    if(x>-220&&x< -186&&z> -220&&z< -201||x> -160&&x< -108&&z> -174&&z< -150)continue
    if(x>200&&x<251&&z>-72&&z< -25)continue
    if(x>143&&x<168&&z>-56&&z<-4)continue
    if(x>81&&x<136&&z>-184&&z<-110)continue
    if(x>89&&x<149&&z>-226&&z<-176)continue
    if(x>196&&z< -159||x>161&&z<-170||x>145&&z>80||x>256&&z>44||Math.abs(x)<31&&z<-49||Math.abs(x)<70&&z>-52&&z<28||Math.abs(x)<30&&z>28)continue
    if(trees.some(t=>Math.hypot(t.x-x,t.z-z)<t.r+1.55))continue
    tree(x,z,4.2+rand()*5.4,pick(['green','green','green','green','green','green','pink','pine','gold','green']))
  }
  seedPlanting(bankSeed)
  for(let i=0;i<lake.length;i++){
    const [x,z]=lake[i]
    if(shoreReserve(x,z)||Math.abs(x)<15||x>-64&&x<53&&z>-49||Math.hypot(x+128,z+12)<16)continue
    const [u,v]=lake[(i+1)%lake.length],a=Math.atan2(v-z,u-x)
    const [m,n]=pt(x,z,a,0,-1.1)
    if(i%5===0)rock(m,.24,n,.65+rand(),.3+rand()*.45,.9,'#b4ab91')
    else if(i%3!==0)bush(m,.45,n,.85+rand(),.45+rand()*.41,.96)
    if(i%11===0){
      const [p,q]=pt(x,z,a,0,-5.9)
      if(land(p,q)&&!shoreReserve(p,q)&&!intersects(p,q,buildings,2)&&!(Math.abs(p)<61&&q>-47&&q<22)&&!trees.some(t=>Math.hypot(t.x-p,t.z-q)<1.8))tree(p,q,5+rand()*3,i%4===0?'pink':'green')
    }
    if(i%24===0&&!(x>16&&x<96&&z< -74.5&&z> -88)){
      const [p,q]=pt(x,z,a,0,-4)
      if(!shoreReserve(p,q)&&!shoreReserve(p+1.6,q)&&!intersects(p,q,buildings,1)&&!(Math.abs(p)<61&&q>-47&&q<22)){bench(p,q,a);lamp(p+1.6,q,0,true)}
    }
  }
  // 71507207/d and t35_5 show a line of small trees separating the north
  // bank from the classroom street, with a clearing at the bridgehead.
  for(let x=19;x<80;x+=6.6){
    const z=-80.18-.019*(x-19)
    if(shoreReserve(x,z)||onWater(x,z)||intersects(x,z,buildings,2)||
        trees.some(t=>Math.hypot(x-t.x,z-t.z)<3.78))continue
    tree(x,z,5.86+.84*Math.cos(x*2),'green')
  }
  scene.userData.planting=plantLayers({land,onWater,boundary,roads,lake})
  for(const b of buildings){
    shadow(b.cx,b.cz,b.w,b.d,b.a)
  }
  for(const {x,z,r} of trees){
    const g=gx.createRadialGradient(x,z,0,x,z,r*1.46)
    g.addColorStop(0,'#1c331f92');g.addColorStop(1,'#233e2300')
    circle(x,z,r*1.46,g)
  }
  const pixels=gx.getImageData(0,0,4096,3072)
  for(let i=0;i<pixels.data.length;i+=4){
    const k=(rand()-.5)*12
    for(let j=0;j<3;j++)pixels.data[i+j]+=k
  }
  gx.putImageData(pixels,0,0)
  const material=groundSurface(texture(gx))
  // Sub-metre paving seams and aggregate complement the campus-scale map.
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 world=vMapUv*vec2(800.,600.);
      vec2 cell=world*vec2(1.1,1.55);
      vec2 edge=abs(fract(cell+.5)-.5);
      vec2 scale=max(fwidth(cell),vec2(.00001));
      float line=1.-smoothstep(0.,1.,min(edge.x/scale.x,edge.y/scale.y));
      float paved=smoothstep(.22,.48,min(diffuseColor.r,diffuseColor.b));
      float fade=1.-smoothstep(.05,.3,max(scale.x,scale.y));
      // Aggregate belongs to the ground, not to screen pixels. Attenuate
      // the finest pattern when a pixel spans more than one stone.
      vec2 aggregate=texture2D(normalMap,vNormalMapUv).rg;
      float noise=clamp(.5+dot(aggregate-.5,vec2(3.37,2.16)),0.,1.);
      float grit=1.-smoothstep(.015,.128,max(scale.x,scale.y));
      float road=(1.-paved)*(1.-smoothstep(.02,.082,abs(diffuseColor.g-diffuseColor.r)+abs(diffuseColor.b-diffuseColor.g)));
      float blade=smoothstep(.03,.16,diffuseColor.g-diffuseColor.r);
      vec2 turf=texture2D(normalMap,vNormalMapUv*.091).rg-.5;
      float mottling=sin(world.x*.94+world.y*.4+1.46*sin(world.y*.27))*sin(world.y*.86-world.x*.16);
      float shade=blade*(.045*mottling+.026*sin(world.x*3.55+sin(world.y*2.3))+.69*turf.r+.32*turf.g);
      float slab=fract(52.982*fract(dot(floor(cell),vec2(.0731,.00867))))-.5;
      diffuseColor.rgb*=1.+shade+paved*(slab*.055-line*.26)*fade+(.5-noise)*grit*(.12+road*.24+blade*.31);
    `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(.85-.17*paved+.066*road+.12*blade+.06*noise*grit+.14*paved*line*fade,.62,.99);
    `)
  }
  // Subdivide at grade changes only. Retain UVs throughout the site and
  // join the garden grid to the western grade without a triangle seam.
  const xs=[X,...Array.from({length:65},(_,i)=>-278+2*i),3.3,3.33,12.37,12.4,...Array.from({length:33},(_,i)=>87+i*2),X+W]
  const zs=[Z,...Array.from({length:25},(_,i)=>-226+2*i),...Array.from({length:68},(_,i)=>-176+2*i),89,89.03,98.47,98.5,Z+H]
  xs.push(...stadiumXs,...bikeXs);zs.push(...stadiumZs,...bikeZs)
  xs.push(...rampXs);zs.push(...rampZs)
  xs.sort((a,b)=>a-b);zs.sort((a,b)=>a-b)
  const terrain=new T.PlaneGeometry(W,H,xs.length-1,zs.length-1)
  const {position:pos,uv}=terrain.attributes
  for(let i=0;i<pos.count;i++){
    const x=xs[i%xs.length],z=zs[Math.floor(i/xs.length)]
    pos.setXYZ(i,x-X-W/2,Z+H/2-z,x>3.3&&x<12.4&&z>89&&z<98.5?-2.46:rampFloor(x,z)??bikeBed(x,z)??grade(x,z))
    uv.setXY(i,(x-X)/W,1-(z-Z)/H)
  }
  // Remove the campus plane inside the athletics excavation. Dedicated wall
  // faces and turf meet this boundary at full precision, including in GLB.
  const indices=[]
  for(let j=1;j<zs.length;j++)for(let i=1;i<xs.length;i++){
    if(inBowl((xs[i]+xs[i-1])/2,(zs[j]+zs[j-1])/2))continue
    const a=(j-1)*xs.length+i-1,b=a+xs.length
    indices.push(a,b,a+1,b,b+1,a+1)
  }
  terrain.setIndex(indices)
  terrain.computeVertexNormals()
  const ground=new T.Mesh(terrain,material)
  ground.rotation.x=-PI/2;ground.position.set(X+W/2,0,Z+H/2);ground.receiveShadow=true
  scene.add(ground)
  // Interpolate the exact terrain triangles beneath each curb vertex. This
  // also follows the steep diagonal street on the west of Chongshan.
  function level(x,z){
    if(x< -279||x> -149||z< -216||z> -40)return 0
    const i=xs.findIndex(k=>k>x),j=zs.findIndex(k=>k>z)
    const a=(j-1)*xs.length+i-1,b=a+xs.length
    const u=(x-xs[i-1])/(xs[i]-xs[i-1]),v=(z-zs[j-1])/(zs[j]-zs[j-1])
    if(u+v<=1)return (1-u-v)*pos.getZ(a)+u*pos.getZ(a+1)+v*pos.getZ(b)
    return (u+v-1)*pos.getZ(b+1)+(1-u)*pos.getZ(b)+(1-v)*pos.getZ(a+1)
  }
  streetEdges({roads,bank,crossings,level})
  campusFence(level)
  if(includeOutside)box(0,-6.2,0,4600,2,4600,'#829f62')
}

// North parking courts and the edge of the western research blocks.
// 71507207/f shows long parallel bays, planted strips and larger coach spaces.
// Mark the stalls without treating parked vehicles in one frame as permanent.
function northStreets(){
  const grey='#787c7c',edge='#e8e8e1',stone='#c9c7bf'
  fill(-190,-291,123,45,stone)
  fill(-190,-291,121.7,43.7,grey)
  for(const x of [-253,-129]){
    fill(x,-291,6.8,14.7,grey)
    fill(x+(x===-253?-6:5),-291,x===-253?7:6,10,grey)
  }
  for(const x of [-240,-221,-202,-183]){
    fill(x,-291,11.98,31,'#989b93')
    for(const s of [-1,1]){
      fill(x+s*5.96,-291,.17,30.88,edge)
      for(let i=0;i<=12;i++)fill(x+s*3.42,-306.36+2.56*i,5.18,.132,edge)
      for(let i=0;i<12;i++){
        const v=-305.08+2.56*i
        fill(x+s*1.82,v,.22,1.73,'#ddd2b5')
      }
      box(x+s*.89,.098,-291,.14,.196,30.9,stone)
    }
    fill(x,-291,1.8,30.95,'#778f51')
    for(let k=-2;k<=2;k++)tree(x,-291+k*6.66,5.76+.72*Math.cos(k*4+x))
  }
  for(let i=0;i<=8;i++){
    const z=-306.44+3.82*i
    for(const x of [-163,-141])fill(x,z,13.28,.17,edge)
  }
  for(const x of [-169.65,-134.35])fill(x,-291,.18,30.86,edge)
  for(let i=0;i<3;i++){
    const z=-304+i*13
    fill(-152,z,1.73,7.93,'#778f51')
    tree(-152,z,5.36)
  }
  // Thin roof and open steel frame next to the paved approach.
  const x=-114,z=-270
  fill(x,z,26,10,'#c3c5c0')
  for(const s of [-1,1]){
    box(x,2.9,z+s*2.01,22,.092,4.08,'#9eaeb0',0,s*.079)
    for(let j=-3;j<=3;j++){
      const u=x+j*3.53
      box(u,1.4,z+3.54*s,.11,2.8,.12,'#7b8685')
      box(u,2.84,z+s*2,.12,.12,4.07,'#576569',0,s*.079)
      block(u,z+3.54*s,.16,.16)
    }
  }
  for(let j=-8;j<=8;j++)box(x,2.97-.078*Math.abs(j)*.49,z+j*.49,22.01,.048,.058,'#d7d9d7')
  // Access road running down the east face of Chongxin. The western branch
  // meets the gate road and stops outside the gap between the two buildings.
  const access=[[-215,-258],[-215,-183],[-220,-171],[-294,-171]]
  path(access,stone,10.2);path(access,edge,7.35);path(access,grey,6.91)
  for(const s of [-1,1]){
    const x=-215+s*3.59
    for(const [a,b] of [[-241,-215.6],[-208.4,-199.6],[-194.1,-183]])
      box(x,.072,(a+b)*.5,.19,.144,b-a,stone)
    fill(x-s*.5,-212,.13,57,edge)
  }
  for(let j=0;j<7;j++)fill(-215,-215+.89*j,5.9,.39,edge)
  for(const z of [-233,-225,-201,-193,-185])tree(-209,z,5.92)
  // Paved links, driveway breaks and red pedestrian strips in 71590164/l,r.
  fill(-172.65,-196.9,18,4.21,stone)
  fill(-198.5,-196.9,17.2,4.21,stone)
  fill(-164.5,-201,3.36,42,stone)
  for(let j=-5;j<=5;j++)fill(-185+j*.89,-197,.38,4,edge)
  for(const z of [-207,-183]){
    for(const s of [-1,1]){
      const x=-92+s*5.21
      box(x,.066,z,.27,.132,16.2,edge)
      fill(x-s*.63,z,.145,16.2,edge)
    }
  }
  for(const [x,w] of [[-78.4,8.45],[-48.3,22.6]]){
    fill(x,-250.95,w,1.86,'#985e53')
    box(x,.088,-248.49,w,.176,.23,stone)
    for(let i=0;i<w/2-1;i++)bush(x-w*.5+1.1+i*2,.45,-249.3,1.05,.56,.73,'#56783d')
  }
  // Entrance crossing and stone sidewalk along the energy centre.
  crossing(-264,-336,PI/2)
  fill(-256.5,-301,3.05,27,stone)
  for(let j=0;j<10;j++)fill(-257.6,-322+j*3.5,.17,1.43,'#eeeee8')
}


// 72430208/b. The access lane fits between the open courts, clear of the main axis.
function fireLane(){
  const slateGrey='#687374',line='#ffcd62',edge='#eceee6'
  fill(-55.6,-160,65.9,18.19,'#7c8282')
  fill(-56,-160,72,7.4,'#616972')
  for(let s of [-1,1]){
    const z=-160+s*6.49
    fill(-53.94,z,52.6,5.3,'#a7a69d')
    for(let i=0;i<=20;i++)box(-80.1+2.62*i,.017,z,.095,.032,5.24,edge)
    box(-53.91,.017,z+s*2.59,52.49,.031,.102,edge)
    box(-54,.018,-160+s*3.37,53,.033,.14,line)
    fill(-57.8,z+s*3.23,44,1.2,'#788f4b')
    for(let i=0;i<6;i++){
      const x=-76+6.79*i
      tree(x,z+s*3.27,5.45+Math.sin(i*2))
      bush(x,.55,z+s*3.27,1.38,.59,.7,'#557534')
    }
    const c=-37.94
    for(let i=0;i<8;i++){
      const p=-2.5+i*.625
      const y=q=>2.88-.059*q*q
      const a=Math.atan2(y(p)-y(p+.625),.625)
      box(c,(y(p)+y(p+.625))/2,z+p+.3125,10.6,.074,.64/Math.cos(a),'#e3e1d5',0,a)
      for(let j of [-1,0,1])bar([c+5.14*j,y(p)-.07,z+p],[c+5.14*j,y(p+.625)-.07,z+p+.625],.083,slateGrey)
    }
    for(let j of [-1,0,1]){
      const u=c+5.14*j,v=z+s*1.99
      cyl(u,1.315,v,.081,2.63,slateGrey);block(u,v,.19,.19)
      bar([u,1.83,v],[u,2.66,z],.091,slateGrey)
    }
    for(let i=0;i<2;i++){
      const x=-80.4+i*26.47
      if(i!==1||s>0)for(let t of [-1,1])bar([x,.04,-160+s*1.67+t*1.62],[x+26.45,.04,-160+s*1.67-t*1.62],.092,line)
    }
  }
  const ink=canvas(1536,200)
  ink.fillStyle=line;ink.font='bold 162px Microsoft YaHei';ink.textBaseline='middle'
  ink.textAlign='center'
  for(const [i,glyph] of [...'消防通道禁止停车'].entries()){
    ink.save();ink.translate(96+192*i,102);ink.rotate(-PI/2);ink.fillText(glyph,0,0);ink.restore()
  }
  const label=new T.Mesh(new T.PlaneGeometry(13.55,1.75),new T.MeshLambertMaterial({map:texture(ink),transparent:true,depthWrite:false}))
  label.rotation.order='YXZ';label.rotation.set(-PI/2,0,0)
  label.position.set(-35.09,.076,-161.68)
  label.receiveShadow=true;scene.add(label)
  box(-53.92,.021,-160,53.07,.034,.22,line)
  for(let x of [-80.45,-27.44])box(x,.023,-160,.14,.03,6.8,line)
  for(let i=-4;i<=4;i++)fill(-84,-160+i*.81,3.72,.43,edge)
}

