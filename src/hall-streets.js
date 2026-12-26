import * as T from 'three'
import {tree,trees,block,leafPatch,box,cyl,bar,glow,scene,inside,intersects,solids,groundTuft} from './world.js'
import {halfLane,hallDrive,eastLink,libraryWalk,gardenWalk,pondWalk,parallel,section,distanceTo} from './hall-plan.js'
import {fork,straight,bankStrip} from './east-footbridge.js'

// The two rows of supported trees and the library grove are individually
// placed. Preserve the rest of the campus planting outside this envelope.
export function managedGrove(x,z){
  return x>68&&x<117&&z> -85&&z<27 || x>102&&x<190&&z> -114&&z< -72
}
const pale='#d8d0bf',granite='#b1afa9',rim='#e7e2d6',road='#716e70'
const gardenOutline=[[75,-37.4],[79,-42.5],[84,-42.1],[86.5,-38],[86,-32],
 [85,-27],[86.6,-18.1],[83.9,-16.3],[77.1,-16.5],[75.7,-21],[73.3,-27],[73.9,-31]]
const boxHedge=[[109,-33],[113.5,-37.6],[115.05,-37.6],[115.05,-16.6],[109,-16.6]]
const arc=(x,z,r,a,b,n=9)=>Array.from({length:n+1},(_,i)=>{
  const w=a+(b-a)*i/n
  return [x+r*Math.cos(w),z+r*Math.sin(w)]
})
function along(points,fn){
 for(let j=1;j<points.length;j++){
   const [x,z]=points[j-1],[u,v]=points[j],d=Math.hypot(x-u,z-v)
   if(d>.001)fn(x,z,u,v,d,Math.atan2(v-z,u-x))
 }
}

// A shallow segmented edging with lowered ends at each path. Use the
// same continuous corners for the painted plan and the stone courses.
function kerb(line,open=()=>false,height=.106){
 along(line,(x,z,u,v,d,a)=>{
   const n=Math.ceil(d/1.54)
   for(let i=0;i<n;i++){
     const f=(i+.5)/n,px=x+(u-x)*f,pz=z+(v-z)*f
     if(open(px,pz))continue
     const h=open(px-.98*Math.cos(a),pz-.98*Math.sin(a))||open(px+.98*Math.cos(a),pz+.98*Math.sin(a))?.046:height
     box(px,h/2-.012,pz,d/n-.009,h+.024,.155,i%3===0?'#b7b6ae':'#c9c7bf',a)
   }
 })
}
function streetLamp(x,z,a){
 const c='#c6c8c4',h=6.51
 cyl(x,.24,z,.146,.49,'#92938e')
 cyl(x,h/2,z,.074,h,c)
 const arm=(k,y)=>[x+k*Math.cos(a),y,z+k*Math.sin(a)]
 bar(arm(0,h-.56),arm(.63,h-.04),.054,c,true)
 bar(arm(0,h-.04),arm(1.21,h+.12),.065,c,true)
 box(...arm(1.36,h+.12),.74,.092,.25,c,a)
 glow(...arm(1.36,h+.068),.55,.025,.19,'#f8f1d9',a)
 block(x,z,.16,.16)
}
function row(x,z,length,count){
 for(let i=0;i<count;i++){
   const v=z+i*length/(count-1)
   cyl(x,.267,v,.113,.538,'#a5a19a')
   cyl(x,.437,v,.115,.045,'#ebe5d2')
   block(x,v,.212,.212)
 }
}

function libraryGarden(path,fill){
  // The planting bed opposite the backstage wall is curved, with a
  // shallow pale rim and visible bands in the planting, 71507207/b.
  const curve=new T.CatmullRomCurve3(gardenOutline.map(([x,z])=>new T.Vector3(x,0,z)),true)
  const outline=curve.getSpacedPoints(70).map(p=>[p.x,p.z])
  path(outline,'#6f9648');path(outline,'#ddd1b4',.51,true)
  kerb(outline,()=>false,.178)
  // Keep the striping local to the low bed, without stretching a photo.
  for(let i=0;i<23;i++)for(let j=0;j<40;j++){
    const x=73.29+.617*i,z=-42.37+.71*j+.094*Math.sin(i)
    if(!inside(x,z,outline)||distanceTo(outline,x,z)<.45)continue
    const h=.178+.068*Math.sin(i*.77+j*.162)+.08*(j%5!==1)
    leafPatch(x,h*.92,z,.44,h,.491,['#486337','#618245','#617830','#708636','#59763b'][j%5],.16*Math.cos(i))
    if((i+j)%6===2)groundTuft(x,h*1.4,z,.27,.33,'#839d55',i)
  }
  // Continue the library's curved quay as a banded stone walk.
  const libraryLanding=[straight.at(-1),...libraryWalk]
  path(libraryLanding,'#aea896',4.9,false,'butt')
  path(libraryLanding,'#d5cfc1',4.52,false,'butt')
  for(let j=0;j<21;j++)fill(68.96,-22.16+2.38*j,4.43,.27,'#a4a6a5')
  path(gardenWalk,'#e4dfd0',3.34,false,'butt')
  path(gardenWalk,'#b9b7b1',3.03,false,'butt')
  for(const s of [-1,1])kerb(parallel(gardenWalk.slice(1),s*1.57),()=>false,.043)
}

// Along the teaching buildings a red strip follows the water side, with
// a white dividing stripe. Only the narrow approach to the bridge breaks it.
function bankRibbon(path,bank){
 const vertices=[]
 for(const p of [bank.slice(0,3).concat([[-11.3,-88]]),bankStrip]){
   // Extend the end-grain by one texel so the angled cut remains solid
   // red right up to the tangent at both granite bridge approaches.
   const extend=([x,z],[u,v])=>{
     const r=.29/Math.hypot(x-u,z-v)
     return [x+r*(x-u),z+r*(z-v)]
   }
   path(section([extend(p[0],p[1]),...p.slice(1,-1),extend(p.at(-1),p.at(-2))],1.04,3.34),'#aa6661')
   for(const distance of [-3.15,1.04,3.24]){
     path(section(p,distance-.081,distance+.081),'#f6f1e0')
     const l=parallel(p,distance-.061),r=parallel(p,distance+.061)
     for(let i=1;i<l.length;i++)for(const [x,z] of [l[i-1],r[i-1],l[i],l[i],r[i-1],r[i]])
       vertices.push(x,.001,z)
   }
 }
 // Flush paint across the footbridge landing, without a raised sill.
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geom.computeVertexNormals()
 const paint=new T.Mesh(geom,new T.MeshStandardMaterial({color:'#f4efe2',roughness:.88,
   side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
 paint.name='教学楼临湖路 · 沿线白漆';paint.receiveShadow=true;scene.add(paint)
 // Clipped strip along the wall, broken for the building entrance.
 for(const [x0,x1] of [[24.03,59.1],[63.16,74.4]]){
   const n=Math.ceil((x1-x0)/.81)
   for(let i=0;i<n;i++){
     const x=x0+(x1-x0)*(i+.5)/n,z=-91.73
     leafPatch(x,.425,z,.61,.496+.076*Math.cos(i*1.44),.72,i%5?'#729446':'#8c9f49',.1*Math.sin(i))
   }
 }
 for(const [x,z,a] of [[27,-82.95,-1.57],[54,-82.44,-1.57],[88.88,-113.7,3.14],[88.88,-139,3.14]])streetLamp(x,z,a)
 // Keep the water-side verge broken at the bridge and the timber deck.
 for(const [l,r] of [[19.6,34.1],[37.48,51.7],[54.3,64.1],[73.76,78.7]]){
   for(let x=l;x<r;x+=.87){
     const z=-81.22+.33*Math.cos(x*.47)-.032*Math.max(0,x-59)
     const h=.28+.081*Math.sin(2.9*x)
     leafPatch(x,h*.75,z,.69,h,.46,Math.sin(x*.45)>.7?'#8b6d47':'#668039',.06*x)
   }
 }
}

export function hallStreets({path,fill,bank,onWater}){
 // The actual forecourt has a grey pedestrian band, buff edging and a
 // recess at the stage doors. Leave the existing timber platform exposed.
 const forecourt=[[112,-74.51],[136.1,-74.51],[136.1,-55.4],[134.5,-55.4],
 [134.5,-40],[116,-40],[116,11.5],[118,13.37],[118,28.06],
 [101,28.06],[101,-30.55],[112,-42.36]]
 path(forecourt,pale)
 fill(159,-72,46.48,4.52,'#c5c1b6')
 fill(124,-49.05,21.15,7.32,'#b8b8b4')
 fill(122.51,-69.07,16.96,4.8,'#b9b6ae')
 fill(114.54,-58.78,5.64,30.94,'#d9ccaf')
 fill(126.94,-60.35,16.21,7.71,'#ddd9cb')
 fill(126.94,-60.35,15.87,7.37,'#8fa459')
 for(let i=0;i<17;i++)for(const s of [-1,1]){
   leafPatch(119.66+i*.906,.37,-60.4+s*3.28,.64,.466,.55,s>0?'#54743c':'#688344',.22)
 }
 path([[101,-30.9],[111.54,-42.37],[117,-40],[116,13.38],[101,13.38]],'#bab9b5')
 fill(103.1,-1.85,4.47,58.7,'#d8ccbb')
 fill(109.72,19.89,9.07,16.24,'#b3b4b2')
 path([[101,-30.89],[112,-42.5],[112,-74.61]],'#decfb6',1.87,false,'butt')
 path(boxHedge,granite,.56,true);path(boxHedge,'#809c51')
 for(let i=0;i<5;i++)for(let j=0;j<17;j++){
   const x=109.64+1.161*i,z=-36.74+1.212*j
   if(inside(x,z,boxHedge))leafPatch(x,.407,z,.84,.453,.87,(i+j)%5?'#68823e':'#815443',j)
 }
 fill(112.3,-3.14,6.28,22.96,'#4e5451')
 for(let j=0;j<5;j++){
   const v=-13.3+j*4.58
   fill(111.97,v,2.83,4.05,'#67774e')
   for(let k=-2;k<=2;k++)leafPatch(112.26,.47,v+k*.757,.71,.559,.641,k%2?'#54733c':'#658144',k)
 }
 for(const [a,b] of [[-34,-17.2],[-14.58,8.09]])kerb([[109.05,a],[109.05,b]],()=>false,.089)
 for(const z of [-28,-9,11]){
   box(94.39,.008,z,.43,.016,1.01,'#4d5354')
   for(let j=-4;j<=4;j++)box(94.39,.019,z+j*.103,.41,.011,.029,'#929693')
 }
 for(const z of [-64,-55]){
   cyl(106.49,.006,z,.319,.012,'#999791');cyl(106.49,.017,z,.277,.01,'#555958')
   for(let j=-3;j<=3;j++)box(106.49,.024,z+j*.062,.4-.012*j*j,.006,.017,'#767b74')
 }
 // Follow the clipped corners and the gap between shrub beds at the passage.
 row(101.73,-27,10.24,5);row(101.73,-10.3,32.4,13)
 row(112.92,-71.8,15.9,7)
 for(let j=0;j<4;j++){
   const x=103.25+j*2.31,z=-32.62-j*2.39
   cyl(x,.272,z,.112,.546,'#b4b1a8');block(x,z,.22,.22)
 }
 libraryGarden(path,fill)
 path(pondWalk,'#d9d6ce',2.93,false,'butt')
 path(pondWalk,'#b9b6a7',2.6,false,'butt')
 path(pondWalk.slice(-2),'#b9b6a7',2.6,false,'round')
 // The branch aligns with the gym / canteen drive at the ring road. No
 // centre line is visible on the two narrow asphalt drives in the aerial.
 for(const p of [hallDrive,eastLink]){
   path(section(p,-3.81,3.81),'#b8b4aa')
   path(section(p,-3.66,3.66),rim)
 }
 // A small shoulder continues into the triangular clearing at the junction.
 const pullout=[[105.21,-81.64],[100.17,-81.64],[100.17,-76.56],[105.16,-76.56]]
 path(pullout,rim,.51,true);path(pullout,road)
 for(const p of [hallDrive,eastLink])path(section(p,-halfLane,halfLane),road)
 // Keep the asphalt connected through each opening; no strip crosses a T.
 const openings=(x,z)=>x>111.9&&Math.abs(z+78)<4.64||
  x<105.44&&(Math.abs(z+79)<3.22||Math.abs(z+71.55)<2.41||Math.abs(z+14.95)<2.08)||
  x>111.6&&z> -54.12&&z< -43.5||z>26.22||
  z< -98.1&&x>118&&z> -109.4
 path([[112,-81.5],[112,-74.5]],road,1,false,'butt')
 for(const side of [-1,1]){
   kerb(parallel(hallDrive,side*3.575),openings)
   kerb(parallel(eastLink,side*3.575),(x,z)=>x<112.7||x>186.52)
   const curves=[arc(97.5+side*5.54,28.97,2.04,side===1?Math.PI:0,Math.PI/2),
     arc(190.14,-78+side*5.53,2.03,-side*Math.PI/2,0)]
   for(const p of curves){
     path(p.concat([[p.at(-1)[0],p[0][1]]]),road)
     path(p,rim,.173)
     kerb(p,()=>false,.075)
   }
 }
 // Full-width joins at the bridge ramp and both ring-road mouths.
 path([[114.08,-128.97],[120.03,-134.97],[121.89,-132.06],[116.96,-127.11]],road)
 for(const s of [-1,1]){
   const a=parallel(hallDrive,3.34*s)
   for(let i=1;i<a.length;i++){
     const [x,z]=a[i-1],[u,v]=a[i]
     const n=Math.ceil(Math.hypot(x-u,z-v)/.67)
     const point=t=>[x+t*(u-x),z+t*(v-z)]
     let start=null
     for(let j=0;j<=n;j++){
       const [px,pz]=point((j+.5)/n)
       const draw=j<n&&!openings(px+(s<0?.28:0),pz)
       if(draw&&start===null)start=j
       if(!draw&&start!==null){
         path([point(start/n),point(j/n)],'#e6ded3',.13,false,'butt')
         start=null
       }
     }
   }
 }
 bankRibbon(path,bank)
 // Rows in 71507207/b: the west approach has an open grove; the east
 // approach has clipped planting and a clear through route to the stage.
 function sapling(x,z,h=5.78,stakes=true){
   if(onWater(x,z)||intersects(x,z,solids,.91)||trees.some(t=>Math.hypot(x-t.x,z-t.z)<3.29))return
   if(distanceTo(hallDrive,x,z)<4.71||distanceTo(eastLink,x,z)<4.81||
      [pondWalk,gardenWalk,fork,libraryWalk].some(p=>distanceTo(p,x,z)<2.72))return
   const n=trees.length
   tree(x,z,h+.55*Math.cos(x*4.8+z*.67),'green')
   if(trees.length===n||!stakes)return
   cyl(x,.98,z,.113,1.05,'#d9d6c2')
   for(let i=0;i<3;i++){
     const a=i*2.094+.42
     bar([x+.84*Math.cos(a),0,z+.84*Math.sin(a)],[x,1.68,z],.047,'#a19374',true)
   }
 }
 for(let j=0;j<6;j++)for(let i=0;i<4;i++)sapling(74.25+i*5.94,-7.51+j*5.89,5.73+.28*i)
 for(let j=0;j<6;j++)sapling(91.86,-48.12+j*5.95,5.43)
 for(const z of [-83.8,-75.04,-68.5,-61.5,-55.2])sapling(102.82,z,6.12)
 for(let i=0;i<3;i++)sapling(111.79,-30.76+6*i,5.42,false)
 for(const [x,z] of [[75,-49],[80,-46.8],[87.55,-58.4],[99.38,-56.2],[95.33,-62.25],[99.75,-38.1],[101.9,-48.35],[97.65,-49.97]])sapling(x,z,5.28)
 for(let i=0;i<11;i++)for(let j=0;j<4;j++)
   sapling(123.01+6.25*i+.31*Math.sin(j*3+i),-84.06-j*6.26,5.87+.53*Math.cos(i),j===0)
 for(const [x,z] of [[105.31,-91.05],[108.87,-102.21],[113.22,-111.89],[114.42,-119.2],
   [129.16,-119.03],[130.28,-112.63],[136.81,-114.52],[144,-117.05]])sapling(x,z,5.46)
 for(const [x,z,a] of [[92.56,4.65,0],[92.56,-22.53,0],[103.58,-64.24,0],
    [107.17,-94.26,0],[133.54,-82.66,1.57],[159,-82.66,1.57],[182.6,-82.66,1.57]])streetLamp(x,z,a)
}
