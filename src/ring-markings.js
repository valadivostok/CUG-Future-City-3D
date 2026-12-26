import * as T from 'three'
import {scene,pt} from './world.js'
import {sw,angle} from './southwest.js'
import {ring as ringDrive,west as westDrive,diagonal,northX,northHalf} from './road-plan.js'
import {garageZ,garageHalf,rampTop} from './zhi-plan.js'
import {teachingX,teachingHalf} from './teaching-plan.js'

// The main road in 71507207/b,r,l has a single solid yellow centre line.
// Distances along the centre line let the markings follow each bend. The
// survey points are visual estimates relative to doors and intersections.
function carriageway(vertices){
  const segments=[]
  let length=0
  for(let i=1;i<vertices.length;i++){
    const [x,z]=vertices[i-1],[u,v]=vertices[i],d=Math.hypot(u-x,v-z)
    if(d<.001)continue
    segments.push({x,z,dx:(u-x)/d,dz:(v-z)/d,d,start:length})
    length+=d
  }
  function station(x,z){
    let nearest=Infinity,result
    for(const p of segments){
      const u=x-p.x,v=z-p.z,t=T.MathUtils.clamp(u*p.dx+v*p.dz,0,p.d)
      const distance=(u-t*p.dx)**2+(v-t*p.dz)**2
      if(distance<nearest){nearest=distance;result=p.start+t}
    }
    return result
  }
  function at(s){
    const p=segments.find(p=>s<=p.start+p.d)||segments.at(-1)
    const t=s-p.start
    return [p.x+t*p.dx,p.z+t*p.dz,Math.atan2(p.dz,p.dx)]
  }
  return {segments,station,at,length}
}

export function ringMarkings({path,fill,level,crossings}){
  const white='#f3f1df',yellow='#f3c564',grey='#757b7d',half=Math.PI/2
  const positions=[],colors=[],indices=[],inks={}
  // Fine linework is batched into one flush, shadow-receiving surface.
  // On the Chongshan slope paint directly into the terrain UVs instead.
  function paint(points,ink=white){
    if(points.some(([x,z])=>x< -149&&z< -40&&z> -216)){
      path(points,ink)
      return
    }
    const color=inks[ink]??=new T.Color(ink),first=positions.length/3
    for(const [x,z] of points){
      positions.push(x,level(x,z)+.006,z)
      colors.push(color.r,color.g,color.b)
    }
    for(let i=2;i<points.length;i++)indices.push(first,first+i,first+i-1)
  }
  function strip(x,z,a,w,d,ink){
    paint([[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>pt(x,z,a,u/2,v/2)),ink)
  }
  function stroke([x,z],[u,v],width,ink){
    strip((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),Math.hypot(u-x,v-z),width,ink)
  }
  function centre(road,openings){
    const gaps=openings.map(([x,z,start,end=start])=>{
      const t=road.station(x,z)
      return [t-start,t+end]
    }).sort((a,b)=>a[0]-b[0])
    for(const {start,d} of road.segments){
      let t=start
      for(const [a,b] of gaps){
        if(a>=start+d)break
        if(a>t)stroke(road.at(t),road.at(a),.166,yellow)
        t=Math.max(t,b)
      }
      if(t<start+d)stroke(road.at(t),road.at(start+d),.166,yellow)
    }
  }
  function zebra(x,z,a,width=9.72,span=3.93,registered=false){
    // Clear any earlier low-resolution crossing so that the vector stripes
    // retain their sharp outline on approach and in the exported model.
    fill(x,z,registered?4.86:span+.33,width,grey,a)
    const n=Math.round(width/.94),pitch=width/n
    for(let i=0;i<n;i++)strip(...pt(x,z,a,0,(i-(n-1)/2)*pitch),a,span,pitch*.49)
    if(!registered)crossings.push([x,z])
  }
  // Offset into the right-hand lane. "turn" is relative to the direction
  // of travel. The diamond is the advance pedestrian crossing marking.
  function symbol(x,z,a,type='diamond'){
    const p=(u,v)=>pt(x,z,a,u,v+2.41)
    if(type==='stop')return strip(...p(0,0),a,.32,4.81)
    if(type==='diamond'){
      for(const s of [-1,1])for(const t of [-1,1])
        paint([p(1.41*s,0),p(0,.672*t),p(0,.484*t),p(1.01*s,0)])
      return
    }
    const through=type!=='onlyRight'
    strip(...p(through?-.32:-.78,0),a,through?2.58:1.64,.19)
    if(through)paint([p(.65,-.41),p(1.86,0),p(.65,.41)])
    for(const t of [-1,1]){
      if(type!=='both'&&type!==(t<0?'left':'right')&&!(t===1&&!through))continue
      paint([p(-.84,0),p(-.43,0),p(.19,.613*t),p(-.13,.613*t)])
      paint([p(-.13,.607*t),p(.19,.607*t),p(.19,.95*t),p(-.13,.95*t)])
      paint([p(-.416,.876*t),p(.03,1.46*t),p(.476,.876*t)])
    }
  }
  const ring=carriageway(ringDrive),west=carriageway(westDrive)
  const along=(road,x,z,dir,marks)=>{
    const s=road.station(x,z)
    for(const [offset,type] of marks){
      const [u,v,a]=road.at(s-dir*offset)
      symbol(u,v,a+(dir<0?Math.PI:0),type)
    }
  }
  for(const [x,z] of crossings){
    if(z===36||x===-67.8)zebra(x,z,0,9.72,4,true)
    if(x===197||x===0&&z===-260)zebra(x,z,half,9.72,4,true)
    if(x===186.2)zebra(x,z,Math.atan2(33,31),9.72,4,true)
  }
  const gate=sw(0,0)
  centre(ring,[
    [-92.5,-243,7],[-67.8,-243,3.47],[0,-243,25.45],
    [186.2,-198.85,3.65],[197,-78,11.65],[197,-19,12.65,6.3],
    [141,33,6.8,11.8],[92,36,16.64],...[59,0,-60].map(x=>[x,36,3.47]),
    [...gate,11.84],[-241,-97,12],[-185,-197,4.1],[-158,-244,7]
  ])
  // One crossing at the street mouth. The other runs north-south across
  // the side entrance. Only the west kerb is cut there (see streetEdges).
  zebra(northX,-250.74,half,2*northHalf-.12,2.53)
  zebra(teachingX,-235.4,half,2*teachingHalf-.12,2.53)
  for(let j=-3;j<=3;j++)strip((northX-northHalf+rampTop)/2,garageZ+j*(2*garageHalf/7),0,2.05,.423)
  // 71507207/r and 71464667. The two diagonal pieces on the street side
  // meet the existing kerb beside the school name, leaving both lanes open.
  for(const s of [-1,1]){
    zebra(s*21.9,-243,0)
    symbol(25.45*s,-243,s>0?Math.PI:0,'stop')
    stroke([s*3.31,-313.3],[0,-297.5],.166,yellow)
  }
  // Clip each hatch to the two legs of the triangular taper.
  const slope=3.31/15.8,hatch=.368
  for(let j=0;j<12;j++){
    const z=-313.2+1.28*j,x=(z+297.5)*slope
    const length=-2*x/(1+hatch*slope)
    stroke([x,z],[x+length,z+length*hatch],.41,white)
  }
  stroke([0,-297.5],[0,-263.54],.166,yellow)
  symbol(0,-263.54,half,'stop')
  for(const z of [-268,-278.5])symbol(0,z,half,'onlyRight')
  for(const z of [-286,-292.5])symbol(0,z,half)
  // Opposite ends of the gym / dining block. 71590148/f,l and
  // 71507207/b show the side-street zebras, matching warning diamonds
  // and the short stop bars. The west arm is narrower than the east one.
  zebra(197,-70,half)
  zebra(205,-78,0)
  zebra(189,-78,0,7.05)
  zebra(205,-19,0)
  for(const [z,dir,turn] of [[-86,1,'both'],[-70,-1,'both'],[-28,1,'left']])
    along(ring,197,z,dir,[[3.65,'stop'],[8,turn],[17,turn],[26],[33]])
  for(const s of [-1,1])along(ring,186.2,-198.85,s,[[3.65,'stop'],[9,'straight'],[19]])
  // 71507207/b. The centre line stops at the gym end of the service
  // road and before the triangular hardstanding near the east fence.
  stroke([208.65,-78],[256,-78],.166,yellow)
  symbol(208.65,-78,Math.PI,'stop')
  for(const x of [213,222])symbol(x,-78,Math.PI,'both')
  for(const x of [231,238])symbol(x,-78,Math.PI)
  // 71590144/b, 71649360/b. The oblique mouth leads into a pedestrian
  // court, so its zebra belongs to the mouth and not across the ring.
  const court=[[170.17,11.85],[174.62,16.30],[176.34,18.02]]
  path(court,'#d0ccbd',6.24,false,'butt')
  path(court,grey,5.96,false,'butt')
  zebra(173.14,14.82,Math.PI/4,5.9,3.17)
  // The return by the main entrance curves into the existing north-south
  // footway. Keep the staggered crossing clear of the clipped corner.
  const frontage=[[142.54,37.11],[145.3,41.92],[146.35,43.03],[148.66,44.6],
    [150.11,45.82],[151.15,47.33],[151.8,49.16],[152,50.98],[152,52.1]]
  // Rejoin the original narrow walk, which begins at (152,39).
  path([[149.7,35.6],[152,39],[152,51]],'#ccc6b7',4.26,false,'butt')
  path([[149.7,35.6],[152,39],[152,51]],'#dcd7c8',3.99,false,'butt')
  path(frontage,'#d7d1c6',6.46,false,'butt')
  path(frontage.slice(0,4),grey,5.97,false,'butt')
  path(frontage.slice(3),'#dcd7c8',5.91,false,'butt')
  zebra(144.71,40.89,Math.atan2(4.81,2.76),5.91,3.3)
  zebra(...ring.at(ring.station(141,33)+8.15))
  along(ring,141,33,1,[[6.8,'stop'],[11.2,'left'],[20],[26.3]])
  // 71590157/l,r and 71507207/b. The front of the hall and the
  // dormitory lane meet the main carriageway on slightly offset axes.
  zebra(97.5,28.88,half,6.83,3.32)
  zebra(86.5,43.01,half,5.87,3.42)
  along(ring,105,36,1,[[3.65,'stop'],[8,'left'],[16.2,'left']])
  along(ring,79.05,36,-1,[[3.65,'stop'],[8,'right']])
  along(ring,141,33,-1,[[11.8,'stop'],[16.5,'straight'],[23.5],[29.75]])
  for(const [x,dir] of [[59,1],[59,-1],[0,1],[0,-1],[-60,1],[-60,-1]])
    along(ring,x,36,dir,x===59&&dir===1?[[8]]:[[8,'straight'],[18],[25]])
  // 72430207/b, 71590132/b and 71472802/f. Align to the physical
  // carriageway rather than the façade angle at the south gate.
  for(const dir of [-1,1]){
    const s=ring.station(...gate)
    zebra(...ring.at(s-dir*8.2))
    along(ring,...gate,dir,[[11.84,'stop'],[16.55,'both'],[25.4,'both'],[34],[41.2]])
  }
  const side=angle+half
  zebra(...sw(0,8.2),side)
  // Small lane between the fourth dormitory group and the canteen. Its
  // stripes stop at the two edges of the narrower asphalt footway.
  path([sw(-45,4.51),sw(-45,14)],grey,4.82,false,'butt')
  zebra(...sw(-45,7.54),side,4.81,3.36)
  stroke(sw(0,11.84),sw(0,65.3),.166,yellow)
  symbol(...sw(0,11.84),side+Math.PI,'stop')
  for(const v of [16.4,25.5])symbol(...sw(0,v),side+Math.PI,'both')
  for(const v of [34,41.2])symbol(...sw(0,v),side+Math.PI)
  zebra(...west.at(8.2))
  centre(west,[[...gate,11.84],[-143,-44,7.5],[-109,-97,6],[-92,-160,6],[-92,-243,6]])
  // The single line below Chongshan ends short of both crossings, 71590132/f.
  centre(carriageway(diagonal),[[-143,-44,10.15],[-235,-97,9.1]])
  along(west,...gate,-1,[[11.84,'stop'],[16.55,'both'],[25.4,'both'],[34],[41.2]])
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.83,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  const mesh=new T.Mesh(geo,material)
  mesh.receiveShadow=true;mesh.name='校园环路 · 实线、导向与过街标识';scene.add(mesh)
}
