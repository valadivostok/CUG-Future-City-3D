import {grade} from './terrain.js'
import * as T from 'three'
import {places} from './places.js'

export const scene=new T.Scene(), solids=[], buildings=[], trees=[]
export const PI=Math.PI, TAU=PI*2, clamp=T.MathUtils.clamp, mix=T.MathUtils.lerp
let seed=73254
// Give the campus planting pass an independent starting point. Changes to
// local materials or planters must not move trees on the other side of campus.
export function seedPlanting(){seed=58312691}
export function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
export const pick=a=>a[Math.floor(rand()*a.length)]
export const pt=(x,z,a,u,v)=>[x+u*Math.cos(a)-v*Math.sin(a),z+u*Math.sin(a)+v*Math.cos(a)]
export function inside(x,z,polygon){
  let b=false
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const [u,v]=polygon[i], [p,q]=polygon[j]
    if((v>z)!=(q>z)&&x<(p-u)*(z-v)/(q-v)+u)b=!b
  }
  return b
}
export function intersects(x,z,list=solids,pad=.45){
  return list.some(({cx,cz,c,s,w,d})=>{
    const dx=x-cx,dz=z-cz
    return Math.abs(dx*c+dz*s)<w/2+pad && Math.abs(dz*c-dx*s)<d/2+pad
  })
}
// Elevated volumes can obscure a label while leaving the ground walkable.
export const sightBlocks=[]
export function overpass(cx,cz,w,d,base,height){
  sightBlocks.push({cx,cz,w,d,c:1,s:0,base,height})
}
export function block(cx,cz,w,d,a=0,house=false,height=18){
  const body={cx,cz,w,d,a,c:Math.cos(a),s:Math.sin(a),height}
  solids.push(body)
  if(house){buildings.push(body);sightBlocks.push(body)}
}
const matt=new T.MeshLambertMaterial(), light=new T.MeshBasicMaterial(), cube=new T.BoxGeometry(), cylinder=new T.CylinderGeometry(1,1,1,10), ball=new T.SphereGeometry(1,12,9), stone=new T.DodecahedronGeometry(1,0)
const batches=new Map(), obj=new T.Object3D()
const up=new T.Vector3(0,1,0)
function instance(shape,material,x,y,z,w,h,d,color,a=0,b=0,r=0,casts=true){
  const cell=160
  const key=shape.id+'-'+material.id+'-'+casts+'-'+Math.floor((x+45)/cell)+'-'+Math.floor((z+25)/cell)
  if(!batches.has(key))batches.set(key,{shape,material,casts,data:[]})
  obj.position.set(x,y,z)
  obj.scale.set(w,h,d)
  if(a?.isQuaternion)obj.quaternion.copy(a)
  else obj.rotation.set(b,-a,r,'YXZ')
  obj.updateMatrix()
  // Sort very thin trim to the tail of the existing batch, so distant
  // views can omit it by reducing instance count without reallocating a buffer.
  const small=(w<.24?1:0)+(h<.24?1:0)+(d<.24?1:0)
  const trim=shape===cube&&material===matt&&small>=2&&Math.max(w,h,d)<15
  const twig=shape===stem&&w<.097
  batches.get(key).data.push([obj.matrix.clone(),new T.Color(color),trim||twig])
}
export function box(x,y,z,w,h,d,color,a,b,r){instance(cube,matt,x,y,z,w,h,d,color,a,b,r)}
export function materialBox(material,x,y,z,w,h,d,color,a,b,r){
  instance(cube,material,x,y,z,w,h,d,color,a,b,r)
}
export function glow(x,y,z,w,h,d,color,a){instance(cube,light,x,y,z,w,h,d,color,a,0,0,false)}
export function cyl(x,y,z,r,h,col){instance(cylinder,matt,x,y,z,r,h,r,col)}
export function sphere(x,y,z,w,h,d,col){instance(ball,matt,x,y,z,w,h,d,col)}
export function rock(x,y,z,w,h,d,col){instance(stone,matt,x,y,z,w,h,d,col,rand()*PI,.15,.1)}
export function bar(p,q,width,col,round=false,height=width){
  const dir=new T.Vector3(...q).sub(new T.Vector3(...p))
  const len=dir.length()
  const quat=new T.Quaternion().setFromUnitVectors(up,dir.normalize())
  instance(round?cylinder:cube,matt,(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,width,len,height,col,quat)
}
const detailBatches=[]
export function flush(){
  for(const {shape,material,data,casts} of batches.values()){
    const detail=data.reduce((n,item)=>n+Number(item[2]),0)
    if(detail>24)data.sort((a,b)=>a[2]-b[2])
    const mesh=new T.InstancedMesh(shape,material,data.length)
    for(let i=0;i<data.length;i++){
      mesh.setMatrixAt(i,data[i][0])
      mesh.setColorAt(i,data[i][1])
    }
    mesh.castShadow=casts;mesh.receiveShadow=true
    scene.add(mesh)
    if(shape===leaf)detailLayer(mesh)
    if(detail>24){
      mesh.computeBoundingSphere()
      detailBatches.push({mesh,full:data.length,far:data.length-detail,near:true})
    }
  }
  batches.clear()
}
export function canvas(w,h=w){
  let element=document.createElement('canvas')
  element.width=w;element.height=h
  return element.getContext('2d',{willReadFrequently:true})
}
export function texture(ctx){
  const map=new T.CanvasTexture(ctx.canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}
export function sign(text,x,y,z,w,h,a=0,col='#851c18',font='KaiTi'){
  const ctx=canvas(1024,192)
  ctx.fillStyle=col;ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='bold 158px '+font+',STKaiti,serif'
  Array.from(text).forEach((t,i)=>ctx.fillText(t,1024*(i+.5)/text.length,103,985/text.length))
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture(ctx),transparent:true,depthWrite:false}))
  mesh.rotation.y=-a;mesh.position.set(x,y,z);scene.add(mesh)
}

// Leaf clusters share a deterministic cutout. This PRNG must stay independent
// of campus layout. Small branches have a shaded centre and lighter terminal
// leaves, including gaps between shoots visible against the sky.
function foliageMap(){
  let seed=10313
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const c=canvas(512)
  c.lineCap='round'
  const leaves=[]
  function spray(x,y,a,length,depth,light){
    const u=x+Math.sin(a)*length,v=y-Math.cos(a)*length
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v)
    c.lineWidth=.95+depth*.48
    c.strokeStyle='#837664';c.stroke()
    if(depth){
      for(let i=-1;i<=1;i++)
        spray(u,v,a+i*(.55+random()*.45)+random()*.42-.21,
          length*(.52+.22*random()),depth-1,light+random()*16)
    }else{
      leaves.push({u,v,light})
    }
  }
  function tips({u,v,light}){
    const count=8+random()*11
    for(let i=0;i<count;i++){
      const r=24*Math.sqrt(random()),t=random()*TAU
      const px=u+r*Math.cos(t),py=v+r*Math.sin(t)
      const L=4.3+random()*7.2,W=L*(.31+.32*random())
      const tone=Math.round(Math.min(255,light+random()*91))
      const angle=t+random()*.87
      c.fillStyle='rgb('+tone+','+tone+','+(tone-10)+')'
      c.beginPath();c.ellipse(px,py,L,W,angle,0,TAU);c.fill()
      if(i%2){
        c.fillStyle='rgba(255,255,229,.20)'
        c.beginPath();c.ellipse(px,py,L*.85,W*.58,angle,Math.PI,TAU);c.fill()
      }
    }
  }
  // Offset the shoots and draw all of the twigs first. A single radial
  // origin would read as a dark star, repeated on every spray.
  for(let j=0;j<55;j++){
    const a=j*2.399963,length=(j<21?13:27)+random()*(j<21?22:34)
    const u=(random()-.5)*68,v=(random()-.5)*68
    spray(256+u,256+v,a,length,2,113+random()*56)
  }
  leaves.forEach(tips)
  const map=texture(c)
  map.wrapS=map.wrapT=T.ClampToEdgeWrapping
  map.anisotropy=2
  return map
}

// Curved, overlapping leaf sprays follow a Fibonacci sphere. The lifted centre
// breaks the silhouette from edge-on views. Normals approximate the whole
// crown, so crossing a spray plane does not flip its illumination.
function crown(n,radius,offset){
  const pos=[],uv=[],col=[],normal=[],index=[]
  for(let i=0;i<n;i++){
    const a=2.399963*i,y=1-2*(i+.5)/n,h=Math.sqrt(1-y*y)
    const axis=new T.Vector3(h*Math.cos(a),y,h*Math.sin(a))
    const right=new T.Vector3(-Math.sin(a),0,Math.cos(a))
    const up=new T.Vector3().crossVectors(axis,right)
    const turn=i*1.718,cs=Math.cos(turn),sn=Math.sin(turn)
    const size=radius*(1+.16*Math.cos(i*5.5))
    for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1],[0,0]]){
      const peak=s===0
      const p=axis.clone().multiplyScalar(offset+.095*Math.sin(6.72*i)+(peak?.18:-.095))
        .addScaledVector(right,(s*cs-t*sn)*size)
        .addScaledVector(up,(s*sn+t*cs)*size)
      const v=p.clone().normalize()
      const shade=1.09+.41*v.y+(peak?.045:-.07)+.108*Math.cos(i*3.84)
      pos.push(...p.toArray())
      normal.push(v.x*.8,.68+v.y*.56,v.z*.8)
      uv.push((s+1)*.5,(t+1)*.5)
      col.push(shade,shade,shade*.995)
    }
    for(let k=0;k<4;k++)index.push(i*5+k,i*5+(k+1)%4,i*5+4)
  }
  const g=new T.BufferGeometry()
  for(const [key,data] of [['position',pos],['normal',normal],['uv',uv],['color',col]])
    g.setAttribute(key,new T.Float32BufferAttribute(data,key==='uv'?2:3))
  g.setIndex(index);g.normalizeNormals()
  return g
}
const leaf=crown(9,1.09,.515),distantLeaf=crown(4,1.315,.325)
const leafMat=new T.MeshLambertMaterial({
  map:foliageMap(),side:T.DoubleSide,alphaTest:.34,vertexColors:true
})
leafMat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
    '#include <normal_fragment_begin>\n normal*=faceDirection;')
}
const leafCells=[]
function detailLayer(mesh){
  mesh.name='树冠枝叶'
  // One persistent bound covers both LODs. Geometry switches must never
  // discard a visible limb at the frustum edge.
  mesh.computeBoundingSphere()
  mesh.boundingSphere.radius+=3.5
  leafCells.push(mesh)
}
export function sceneLOD(eye){
  // Test distance to the full bounding sphere. Keep the full sphere even
  // when the count has been reduced. A 25 m hysteresis prevents flicker.
  for(const batch of detailBatches){
    const distance=batch.mesh.boundingSphere.distanceToPoint(eye)
    batch.near=distance<(batch.near?165:140)
    batch.mesh.count=batch.near?batch.full:batch.far
  }
  for(const mesh of leafCells){
    const near=mesh.boundingSphere.distanceToPoint(eye)<(mesh.geometry===leaf?142:126)
    mesh.geometry=near?leaf:distantLeaf
  }
}
export function forestBatch(count){
  // The perimeter uses much larger crowns. A finer cluster texture prevents
  // individual leaves appearing several times as large as those on street trees.
  const c=canvas(512)
  const image=leafMat.map.image
  for(let i=0;i<36;i++){
    const a=2.399963*i,r=154*Math.sqrt(i/36)
    const side=178+36*Math.cos(a*.6)
    c.save();c.translate(256+r*Math.cos(a),256+r*Math.sin(a));c.rotate(a)
    c.drawImage(image,-side/2,-side/2,side,side);c.restore()
  }
  const m=leafMat.clone()
  m.map=texture(c);m.map.anisotropy=2
  m.map.wrapS=m.map.wrapT=T.ClampToEdgeWrapping
  m.onBeforeCompile=leafMat.onBeforeCompile
  const forest=new T.InstancedMesh(crown(8,.915,.53),m,count)
  forest.name='外围林带'
  return forest
}
// A shared tapered trunk works for the four forks too. Its ends are
// concealed in the ground or foliage, so the cylinder needs no end caps.
const stem=new T.CylinderGeometry(.49,1.17,1,7,1,true)
function bark(){
  let seed=6025
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const c=canvas(128,256)
  c.fillStyle='#d9d5d3';c.fillRect(0,0,128,256)
  c.lineCap='round'
  for(let j=0;j<1700;j++){
    const x=random()*128,y=random()*256,dx=4*random()-2,dy=4+random()*34
    c.strokeStyle=random()>.5?'rgba(245,242,238,.32)':'rgba(80,70,62,.14)'
    c.lineWidth=.45+random()*2
    for(let k=-256;k<=0;k+=256){
      c.beginPath();c.moveTo(x,y+k)
      c.quadraticCurveTo(x+dx,y+dy*.5+k,x+dx*.3,y+dy+k);c.stroke()
    }
  }
  const m=texture(c);m.anisotropy=2
  return new T.MeshLambertMaterial({map:m})
}
const stemMat=bark()
function branch(x,y,z,dx,dy,dz,r,tint){
  const v=new T.Vector3(dx,dy,dz),length=v.length()
  instance(stem,stemMat,x+dx*.5,y+dy*.5,z+dz*.5,r,length,r,tint,
    new T.Quaternion().setFromUnitVectors(up,v.normalize()))
}
const green=['#78993d','#568044','#81a54c','#467046','#56834b','#89a94a','#487c52','#98af46','#62823d','#7c964c','#40765b']
export function bush(x,y,z,w,h,d,col=pick(green)){instance(leaf,leafMat,x,y,z,w,h,d,col,rand()*PI)}
export function tree(x,z,h=7,kind='green',base=grade(x,z),detail=true){
  const tint=kind==='pink'?pick(['#d29791','#d6b1a9','#e3b6a9']):kind==='gold'?pick(['#b69b3a','#cfb14c','#b68839']):kind==='pine'?pick(['#347858','#326650','#448650']):pick(green)
  const r=h*(kind==='pine'?.16:.27+rand()*.095)
  const y=base+h*.69
  if(detail){
    if(base<1&&Math.hypot(x+128,z+12)<15)return
    for(const {walk:[u,v,lookX,,lookZ]} of base>1?[]:places){
      const dx=lookX-u,dz=lookZ-v,len=Math.hypot(dx,dz)
      const depth=((x-u)*dx+(z-v)*dz)/len
      const offset=Math.abs((x-u)*dz-(z-v)*dx)/len
      if(depth>-2&&depth<Math.min(26,len)&&offset<r+2+depth*.12)return
    }
    trees.push({x,z,r})
    const lean=Math.sin(x*2.72+z*.48)*.11
    branch(x,base,z,lean,h*.687,0,h*.018,'#95816b')
    for(let i=0;i<4;i++){
      const a=i*PI/2+rand(), k=r*(.42+rand()*.23)
      const dx=k*Math.cos(a),dz=k*Math.sin(a)
      const m=.47+rand()*.22
      const start=.29+.056*Math.cos(a*2.7+z)
      branch(x+lean*start/.687,base+h*start,z,dx,h*(.64-start),dz,h*.009,'#907b64')
      bush(x+dx,y+rand()*h*.18-h*.13,z+dz,r*m,h*m*.36,r*m,tint)
    }
  }
  bush(x,detail?y+h*.075:base+.52*h,z,r*(detail?.76:1.25),h*(detail?.29:.54),r*(detail?.74:1.23),tint)
}
export function lamp(x,z,base=grade(x,z),fancy=false){
  const c='#364849',h=fancy?4.9:5.6
  cyl(x,base+.36,z,.17,.72,c);cyl(x,base+h/2,z,.066,h,c)
  if(fancy){
    for(const s of [-1,0,1]){
      const y=base+h-Math.abs(s)*.64
      bar([x,y-.72,z],[x+s*.42,y-.3,z],.036,c,true)
      cyl(x+s*.42,y-.27,z,.15,.1,c)
      glow(x+s*.42,y,z,.25,.44,.25,'#ffedae')
      cyl(x+s*.42,y+.25,z,.20,.09,c)
      cyl(x+s*.42,y+.35,z,.045,.16,c)
    }
  }else{
    box(x+.45,base+h,z,1.1,.1,.21,c)
    glow(x+.71,base+h-.07,z,.56,.055,.2,'#ffe4af')
  }
}
export function bench(x,z,a=0){
  for(let i=0;i<4;i++){
    const [u,v]=pt(x,z,a,0,(i-1.5)*.15)
    box(u,.52,v,2.6,.09,.13,'#b67544',a)
  }
  for(const i of [-1,1]){
    const [u,v]=pt(x,z,a,i*.98,0)
    box(u,.26,v,.16,.53,.6,'#6b7372',a)
  }
}
