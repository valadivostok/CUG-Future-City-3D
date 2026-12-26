import * as T from 'three'
import {scene,box,cyl,buildings,intersects,trees,leafPatch} from './world.js'
import {inBowl,promenades} from './bowl-plan.js'
import {northX,northHalf,northLane,outer,axis,west,southGateDrive,roadRadius} from './road-plan.js'
import {garageZ,garageHalf} from './zhi-plan.js'
import {teachingCourt,teachingX,teachingHalf,teachingDrive} from './teaching-plan.js'
import {sw} from './southwest.js'

// Offsets are measured from the existing road centres. Small corner radii,
// local kerb heights and stone lengths are inferred, not survey values.
// The right turn on the east service drive and its two Ts, and the short
// links north of the library, appear in the portal plan and 71507207.
const turns=[
  [197,-78,[1],[-1,1]],[197,-19,[1],[-1]],
  [262,-78,[-1,1],[1]],[262,-19,[-1,1],[-1,1]],[262,81,[-1,1],[-1]],
  [northX,-243,[-1,1],[-1],northHalf],
  [teachingX,-243,[-1,1],[1],teachingHalf],
  [northX,-322,[-1,1],[1],northHalf],[-93,-322,[-1,1],[1]],
  [-264,-258,[-1,1],[-1]],[-264,-322,[1],[-1,1]]
]
const corners=[]
for(const [x,z,xs,zs,half=4.95] of turns)for(const sx of xs)for(const sz of zs){
  const r=2.25,yaw=Math.PI/2,reach=half+r
  const arc=Array.from({length:10},(_,i)=>[x+sx*(reach-r*Math.cos(i*yaw/9)),z+sz*(7.20-r*Math.sin(i*yaw/9))])
  corners.push({x,z,sx,sz,arc,reach,half})
}
export function junctionPaint(path,fill){
  for(const {x,z,sx,sz,arc,half} of corners){
    path([[x+(half-.13)*sx,z+4.82*sz],...arc],'#757b7d')
    path(arc,'#e8e5da',.18)
  }
}
const branch=[[-215,-258],[-215,-183],[-220,-171],[-294,-171]]
const court=[[166.87,-322],[166.87,-231],[171.5,-218.1],[181.27,-204.1]]
const levels=[-.04,.0,.0,.0,-.04]
const stoneColors=[0xc4c3bb,0xb4b7b5,0xbfc3c3,0xbfc1ba].map(v=>new T.Color(v))
const wall=new T.Color('#929590'),back=new T.Color('#a1a49e'),lip=new T.Color('#dadbd4')
const edgeX=[-.108,-.108,-.074,.109,.109]
function segment(a,b,road,radius){
  const dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz)
  return {x:a[0],z:a[1],dx:dx/d,dz:dz/d,d,road,radius,
    minX:Math.min(a[0],b[0])-radius-3,maxX:Math.max(a[0],b[0])+radius+3,
    minZ:Math.min(a[1],b[1])-radius-3,maxZ:Math.max(a[1],b[1])+radius+3}
}
const insideLane=(l,x,z,extra)=>{
  if(x<l.minX||x>l.maxX||z<l.minZ||z>l.maxZ)return false
  const dx=x-l.x,dz=z-l.z,p=Math.min(l.d,Math.max(0,dx*l.dx+dz*l.dz))
  return (dx-p*l.dx)**2+(dz-p*l.dz)**2<(l.radius+extra)**2
}
// Wheelchair and bicycle access, apron openings, bridge abutments and the
// service entrances. These cuts remain on the original ground height.
const openings=[
  [69,-87.25,2.648],
  [97.5,36,6.02],[197,-78,5.4],[69,36,3.1],
  [-182.81,-66.97,1.55],[-165.19,-4.23,1.63],[-230,-92.45,1.73],
  [85,-159.5,5.55],
  ...[-1,1].map(k=>{const {street,gate}=teachingCourt(k);return [street,gate,2.25]}),
  [teachingX,-232,1.69],
  [-92,36,13.35],[-60,36,4.6],[0,36,12.3],[59,36,5],[86.5,36,11.16],[131,36,8.25],
  [0,-88,15],[87,-91,6.4],[-92,-89,9.2],[-92,-160,11],[-92,-196.9,5.3],
  [-67.8,-243,7.5],[-43,-243,5],[124,-243,13.6],[-264,-291,8.5],
  [-215,-212,5.61],[-185,-197,6.2],[-215,-196.9,5.12],[-176,-76,8.5],
  [197,-130,11.6],[197,-49,6.7],[196,-169,6.41],[262,-78,11],
  [86.5,81,5.5],[148.4,81,4.1],[262,51.5,3.2],[262,18.5,3.2],[169,11.0,4.1],
  [166.87,-255.1,6.64],[166.87,-221,5.75],[166.87,-306,4.7],
  [196,-198.9,4.58],[-218,-260,4.5],[-264,-334,9.17],
  ...[14,62.3,68,80,98].map(v=>[...sw(0,v),6.5]),[...sw(-26,0),6.75],[...sw(-45,0),5.4],
  ...[[-109,-97],[-222,-102],[-133,-10],[-140,28],[-235,-97],[-182,-75],[-191,-70],
    [101,81],[117,81],[152,81],[177,81],[209,81],[235,81],[286,81],[262,34],[262,-4],
    [262,67],[262,15],[305.6,-78],[197,-86],[197,-28],[-93,-282]].map(([x,z])=>[x,z,5.65])
]
export function streetEdges({roads,bank,crossings,level}){
  const lanes=[]
  function route(points,id,r){
    for(let j=1;j<points.length;j++)lanes.push(segment(points[j-1],points[j],id,r))
  }
  roads.forEach(road=>route(road,road,roadRadius(road)))
  route(bank,20,3.4);route(branch,21,3.455);route(court,22,3.29)
  route([[-92,-160],[-23,-160]],23,3.7)
  route([[86.5,36],[86.5,81]],24,2.95)
  route(teachingDrive,25,teachingHalf)
  const cuts=[...openings,...crossings.map(([x,z])=>[x,z,3.35])]
  const pos=[],colors=[],idx=[]
  let count=0
  function at(x,z,nx,nz,h){
    return edgeX.map((offset,k)=>{
      const u=x+nx*offset,v=z+nz*offset
      return [u,level(u,v)+(k===1?h*.72:k===2||k===3?h:levels[k]),v]
    })
  }
  function quad(a,b,c,d,color,reverse){
    const q=pos.length/3
    pos.push(...a,...b,...c,...d)
    for(let i=0;i<4;i++)colors.push(color.r,color.g,color.b)
    if(reverse)idx.push(q,q+2,q+1,q+2,q,q+3)
    else idx.push(q,q+1,q+2,q+2,q+3,q)
  }
  function stone(a,b,reverse){
    const tint=stoneColors[(count*79)%stoneColors.length]
    for(let i=0;i<4;i++)quad(a[i],a[i+1],b[i+1],b[i],i===0?wall:i===1?lip:i===2?tint:back,reverse)
    count++
  }
  function close(p,reverse){quad(p[0],p[1],p[3],p[4],wall,reverse)}
  // The curved stones use the same tangent points as the painted return.
  for(const {x,z,sx,sz,arc,reach} of corners){
    const c=x+sx*reach,v=z+sz*7.20
    let p
    for(const [u,w] of arc){
      const m=(c-u)/2.25,n=(v-w)/2.25,q=at(u+m*.11,w+n*.11,m,n,.116)
      if(p)stone(p,q,sx*sz<0)
      p=q
    }
  }
  for(const l of lanes){
    if(l.road===outer||l.road===axis||promenades.includes(l.road)||l.road===23||l.d<3)continue
    const {x,z,dx,dz,d,radius:r}=l
    const nearby=lanes.filter(o=>l!==o&&o.minX<l.maxX&&o.maxX>l.minX&&o.minZ<l.maxZ&&o.maxZ>l.minZ)
    const n=Math.ceil(d/1.46)
    for(const s of [-1,1]){
      const nx=-dz*s,nz=dx*s
      const mid=t=>[x+t*dx+nx*(r+.11),z+t*dz+nz*(r+.11)]
      function available(t){
        const [u,v]=mid(t)
        if(inBowl(u,v)||Math.hypot(u,v+243)<18.85)return false
        if(l.road===northLane&&u<northX&&Math.abs(v-garageZ)<garageHalf+1.8)return false
        if(Math.abs(u)<31&&v< -310||v< -329||u>309||u< -307||v>156)return false
        if(l.road===21&&v> -242&&v< -182)return false
        if(l.road===west&&v> -215&&v< -147)return false
        if(l.road===24&&v<46)return false
        if(v> -252&&v< -246&&u> -83&&u< -36)return false
        if(l.road===southGateDrive&&v>sw(0,72)[1])return false
        if(l.road===22&&v> -227&&s<0)return false
        if(nearby.some(o=>insideLane(o,u,v,.38)))return false
        if(corners.some(k=>Math.abs(u-k.x)<k.reach+.14&&Math.abs(v-k.z)<7.34&&k.sx*(u-k.x)>0&&k.sz*(v-k.z)>0))return false
        if(cuts.some(([a,b,w])=>Math.abs((a-u)*dz-(b-v)*dx)<8.5&&Math.abs((a-u)*dx+(b-v)*dz)<w))return false
        if(intersects(u,v,buildings,.42)||trees.some(t=>(t.x-u)**2+(t.z-v)**2<.12))return false
        return true
      }
      // Trim and taper at entrances, rather than placing continuous high
      // kerbs across driveways or the two lowerings around a crossing.
      const ok=Array.from({length:n},(_,i)=>available((i+.08)*d/n)&&available((i+.92)*d/n))
      for(let i=0;i<n;i++)if(ok[i]){
        const a=at(...mid(i*d/n),nx,nz,ok[i-1]?.116:.016)
        const b=at(...mid((i+1)*d/n),nx,nz,ok[i+1]?.116:.016)
        stone(a,b,s<0)
        if(!ok[i-1])close(a,s<0)
        if(!ok[i+1])close(b,s>0)
      }
    }
  }
  // Rounded island at the north end of the academic axis, 71507207.
  // Clipped green rim around a smaller red-leaved centre, 71472797/d.
  for(const s of [-1,1]){
    for(let layer=0;layer<2;layer++){
      const r=layer?2.98:4.23
      const tuft=(x,z,a,i)=>leafPatch(x,layer?.455:.326,z,.84,layer?.452:.343,.72,
        layer?(i%4?'#86483b':'#9b613d'):(i%3?'#597735':'#719242'),a,.031)
      for(let j=0;j<14;j++)tuft(-6.5+j,-243+s*r,0,j)
      for(let j=0;j<14;j++){
        const a=(j/13-.5)*Math.PI
        tuft(s*(7+r*Math.cos(a)),-243+r*Math.sin(a),Math.PI/2+s*a,j)
      }
    }
    let prev
    for(let j=0;j<=22;j++){
      const a=(j/22-.5)*Math.PI,nx=s*Math.cos(a),nz=Math.sin(a)
      const row=at(7*s+5.10*nx,-243+5.10*nz,nx,nz,.175)
      if(prev)stone(prev,row,s>0)
      prev=row
    }
    for(let i=0;i<12;i++){
      const row=x=>at(x,-243+s*5.10,0,s,.175)
      stone(row(-7+i*14/12),row(-7+(i+1)*14/12),s<0)
    }
  }
  // Turnout limits leave the entry, exit and two transverse lanes open.
  for(const sx of [-1,1])for(const sz of [-1,1]){
    let prev
    for(let j=0;j<=13;j++){
      const a=.44+j*(Math.PI/2-.88)/13,nx=sx*Math.cos(a),nz=sz*Math.sin(a)
      const row=at(16.62*nx,-243+16.62*nz,nx,nz,j===0||j===13?.016:.116)
      if(prev)stone(prev,row,sx*sz>0)
      prev=row
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(idx);geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.83}))
  mesh.name='校园道路 · 降缘、弧形转角与分段石材'
  mesh.userData.kerbStones=count
  mesh.receiveShadow=true;scene.add(mesh)
  // Cast covers and kerbside catch basins are legible in 71590164/l and
  // 71590157/f. Keep their tops flush with the asphalt, clear of crossings.
  for(const [x,z,a] of [[-58.78,-247.61,0],[-74.41,-247.61,0],[73.5,40.61,0],[-77.2,40.61,0],
    [94,40.61,0],[201.61,-109.4,Math.PI/2],[201.61,-148,Math.PI/2],[201.61,-60.3,Math.PI/2]]){
    box(x,.009,z,1.07,.018,.54,'#505654',a)
    for(let i=-4;i<=4;i++)box(x+i*.107*Math.cos(a),.02,z+i*.107*Math.sin(a),.038,.018,.47,'#8e908a',a)
    box(x,.022,z,1.06,.012,.042,'#9a9991',a)
  }
  for(const [x,z] of [[-81,38.22],[76.5,34.5],[-60.15,-241.38]]){
    cyl(x,.008,z,.364,.016,'#a3a295');cyl(x,.019,z,.317,.012,'#555853')
    for(let j=-3;j<=3;j++)box(x+j*.067,.026,z,.02,.006,.52-.017*j*j,'#737774',.55)
  }
}
