import {overlook} from './library-banks.js'
import {keepApproaches} from './east-footbridge.js'
import * as T from 'three'
import {scene,canvas,texture,box,block,bar,inside,pt,cyl,sign,sphere,bush,tree,trees,glow} from './world.js'
import {onWater} from './ground.js'

// Public panoramas 71472799/l, 71590139/f,r,d and 71472801/l.
// All offsets are local estimates relative to the existing library and lake.
const edge=[[-121,-3.6],[-115,-3.6],[-108,1.6],[-96,1.6],[-89,.1],[-82,-2],[-77,-6],[-77,-13],[-69,-13],[-69,-21],[-62,-21],[-62,-28]]
const floors=[],slopes=[]
export function shoreReserve(x,z){
  return keepApproaches(x,z)||bridgeFootprint(x,z,1.35)||Math.hypot(x-181.24,z+169.28)<5.9||
    (x>=-122&&x<=-55&&z>=-29&&z<=13)||
    (x>149&&x<184&&z>-153&&z< -111)||
    (x>-113&&x< -95&&z>-71&&z<-46)
}
export function shoreLevel(x,z){
  if(!(x>=8.25&&x<=15.16&&z>=-83.85&&z<=-77.39)&&!shoreReserve(x,z)&&!(x>=-104.2&&x<=-99.8&&z>=13&&z<=14.25)&&
      !(x>=153&&x<=190&&z>=-118&&z< -108))return 0
  if(bridgeFootprint(x,z,0))return bridgeHeight((x+z+44)*Math.SQRT1_2)
  let h=0
  for(const {ring,y,x0,z0,x1,z1} of floors)if(h<y&&x>=x0&&x<=x1&&z>=z0&&z<=z1&&inside(x,z,ring))h=y
  if(x>=-122&&x<=-67&&z>=-6){
    for(const {x0,z0,x1,z1,y0,dy,nx,nz,ring} of slopes){
      if(x>=x0&&x<=x1&&z>=z0&&z<=z1&&inside(x,z,ring)){
        const delta=(x-ring[0][0])*nx+(z-ring[0][1])*nz
        h=Math.max(h,y0+delta*dy)
      }
    }
  }
  return h
}

// Shared generated planks and stone. The long axis follows each turn and
// joint lines are mitered at the corners, avoiding coplanar overlay quads.
function paving(wood,random){
  const c=canvas(512)
  const rows=wood?20:8, cols=wood?2:6
  c.fillStyle=wood?'#665345':'#a6a39b';c.fillRect(0,0,512,512)
  for(let i=0;i<rows;i++)for(let j=-1;j<cols;j++){
    const u=(j+(i%2)*.5)*512/cols,v=i*512/rows,b=512/cols,h=512/rows
    const t=Math.round(random()*15)
    c.fillStyle=wood?'rgb('+(159+t)+','+(132+t)+','+(102+t)+')':'rgb('+(196+t)+','+(194+t)+','+(187+t)+')'
    c.fillRect(u+1,v+1,b-1.4,h-1.4)
    if(wood)for(let k=0;k<10;k++){
      c.fillStyle='rgba(64,44,23,'+(.04+random()*.16)+')'
      c.fillRect(u,v+1.9+k*2.4,b,.93)
    }
  }
  const pixels=c.getImageData(0,0,512,512)
  for(let i=0;i<pixels.data.length;i+=4){
    const n=(random()-.5)*16
    for(let j=0;j<3;j++)pixels.data[i+j]+=n
  }
  c.putImageData(pixels,0,0)
  return new T.MeshStandardMaterial({map:texture(c),roughness:wood?.74:.88,side:T.DoubleSide})
}
function strip(group,path,start,end,y,mat,first=0,last=path.length-1,endY=y){
  const dirs=path.slice(1).map(([x,z],i)=>{
    const a=Math.atan2(z-path[i][1],x-path[i][0])
    return [-Math.sin(a),Math.cos(a)]
  })
  const verts=[],uv=[],idx=[],ring=[]
  let length=0
  path.forEach(([x,z],i)=>{
    if(i<first||i>last)return
    const [a,b]=dirs[i-1]||dirs[0],[c,d]=dirs[i]||dirs[i-1]
    const den=1+a*c+b*d
    const offset=k=>[x+(a+c)*k/den,z+(b+d)*k/den]
    const p=offset(start),q=offset(end)
    ring.splice(i-first,0,p,q)
    if(i>first)length+=Math.hypot(x-path[i-1][0],z-path[i-1][1])
    for(const [u,v,w,h] of [[...p,start,y],[...q,end,endY],[...p,start-y,-.03],[...q,end+endY,-.03]]){
      verts.push(u,h,v)
      uv.push(length/4.8,w/3.2)
    }
    if(i>first){
      const j=4*(i-first)
      for(const [l,r] of [[0,1],[2,0],[1,3]])idx.push(j+l-4,j+r-4,j+l,j+l,j+r-4,j+r)
    }
  })
  for(const i of [0,4*(last-first)])idx.push(i,i+1,i+2,i+2,i+1,i+3)
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geom.setIndex(idx)
  const mesh=new T.Mesh(geom.toNonIndexed(),mat)
  mesh.geometry.computeVertexNormals()
  geom.dispose();mesh.receiveShadow=true;mesh.castShadow=true;group.add(mesh)
  mesh.name='镜湖 · 铺地'
  if(y===endY){
    const xx=ring.map(p=>p[0]),zz=ring.map(p=>p[1])
    floors.push({ring,y,x0:Math.min(...xx),x1:Math.max(...xx),z0:Math.min(...zz),z1:Math.max(...zz)})
  }
  else for(let i=0;i<last-first;i++){
    // The distance along the segment normal is linear on each mitered face.
    // Walk height therefore agrees with both triangles, including the bends.
    const [nx,nz]=dirs[i+first],a=ring[i],b=ring[i+1],c=ring[ring.length-2-i],d=ring[ring.length-1-i]
    const xx=[a[0],b[0],c[0],d[0]],zz=[a[1],b[1],c[1],d[1]]
    slopes.push({x0:Math.min(...xx),x1:Math.max(...xx),z0:Math.min(...zz),z1:Math.max(...zz),
      y0:y,dy:(endY-y)/(end-start),nx,nz,ring:[a,b,c,d]})
  }
  return ring
}

// A single two-sided mesh carries reed blades and floating leaves. Separate
// seed so refining the bed never moves the existing trees around the campus.
function reeds(group,rng){
  const verts=[],colors=[],idx=[]
  const vertex=(x,y,z,tone,shade)=>{
    verts.push(x,y,z)
    colors.push(tone.r*shade,tone.g*shade,tone.b*shade)
  }
  function clump(x,z,h,pale){
    for(let i=0;i<6;i++){
      const a=rng()*6.283,u=Math.cos(a),v=Math.sin(a)
      const col=new T.Color().setHSL((pale?.226:.244)+rng()*.046,.39+rng()*.22,(pale?.47:.28)+rng()*.18)
      const top=h*(.57+rng()*.54),w=.018+rng()*.02,k=.12+rng()*.43,j=verts.length/3
      for(const s of [-w,w])vertex(x+v*s,.055,z-u*s,col,.38)
      for(const s of [-w,w])vertex(x+v*s+u*k*.39,top*.74,z-u*s+v*k*.39,col,.85)
      vertex(x+u*k,top,z+v*k,col,1.22)
      idx.push(j,j+1,j+2,j+1,j+3,j+2,j+2,j+3,j+4)
    }
  }
  for(const [x,z,w,d,n,h] of [[-93,-2.9,8,3.5,400,1.23],[-84,-4.7,6,3.5,290,1.1],[-73,-15,3,1.4,65,.66],[-105,-60,2.8,8,145,1.22]]){
    for(let i=0;i<n;i++){
      const a=rng()*6.283,r=Math.sqrt(rng()),u=x+w*r*Math.cos(a),v=z+d*r*Math.sin(a)
      if(!shoreLevel(u,v)&&onWater(u,v))clump(u,v,h*(1.28-.54*r),r>.9)
    }
  }
  for(const [cx,cz,w,d,n] of [[-97,-8,7,4,330],[-85,-10,4,3,105],[-78,-16,4,5,98],[-102,-65,2.3,5,69]]){
    for(let i=0;i<n;i++){
      const a=rng()*6.283,r=Math.sqrt(rng()),x=cx+w*r*Math.cos(a),z=cz+d*r*Math.sin(a)
      if(!onWater(x,z)||shoreLevel(x,z))continue
      const j=verts.length/3,R=.072+rng()*.21,y=.084+rng()*.069
      const col=new T.Color().setHSL(.20+rng()*.07,.39+rng()*.24,.37+rng()*.19)
      vertex(x,y,z,col,.74)
      for(let k=0;k<=8;k++){
        const t=a+k*.74
        vertex(x+Math.cos(t)*R,y+.026+Math.sin(t)*R*.1,z+Math.sin(t)*R,col,.86+.29*rng())
        if(k)idx.push(j,j+k+1,j+k)
      }
    }
  }
  // Low, uneven planted verge between the shelter and the rope boundary.
  for(let i=0;i<184;i++){
    const u=-10.6+rng()*21,v=4.13+rng()*.57
    const [x,z]=pt(162,-133,1.39,u,v)
    if(!onWater(x,z)&&!shoreLevel(x,z))clump(x,z,.24+.14*rng(),true)
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  geom.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geom.setIndex(idx);geom.computeVertexNormals()
  const plants=new T.Mesh(geom,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
  plants.name='镜湖 · 挺水草丛及浮叶'
  plants.receiveShadow=true;group.add(plants)
}

function shelter(group,x,z,a,n,wood,stone){
  const w=(n-1)*3.07
  const p=(u,v)=>pt(x,z,a,u,v)
  const path=[p(-w/2-2.5,0),p(w/2+2.5,0)]
  strip(group,path,-3.8,3.8,.125,stone)
  strip(group,[p(-w/2-1.2,0),p(w/2+1.2,0)],-1.88,1.88,.159,wood)
  function slab(u,y,v,width,height,depth,c,solid=false){
    const [px,pz]=p(u,v)
    box(px,y,pz,width,height,depth,c,a)
    if(solid)block(px,pz,width,depth,a)
  }
  // Light stone retaining wall on the road side of the long shelter.
  if(n===7){
    slab(0,.57,-3.56,w+3.62,.9,.31,'#d1cbbf',true)
    slab(0,1.05,-3.56,w+3.7,.105,.39,'#e0dad0')
    for(let i=0;i<10;i++)slab((i-4.5)*2,.56,-3.4,.017,.82,.019,'#a39d95')
  }
  const c='#4c606d'
  for(let i=0;i<n;i++){
    const u=i*3.07-w/2
    for(const s of [-1,1]){
      const [x1,z1]=p(u,s*1.4),[x2,z2]=p(u,s*1.4-.64)
      bar([x1,.15,z1],[x2,3.34,z2],.19,c)
      block((x1+x2)*.5,(z1+z2)*.5,.24,.85,a)
    }
    slab(u,3.32,-.65,.15,.15,3.71,c)
    if(i){
      const seat=u-1.535
      slab(seat,.319,0,2.97,.32,.57,'#89634d',true)
      for(let j=-2;j<=2;j++)
        slab(seat,.502,.128*j,3.025,.064,.119,j%2?'#ab866a':'#b38e72')
    }
  }
  slab(0,3.44,-.65,w+2.2,.13,3.85,'#87989e')
  for(let i=0;i<n-1;i++)slab(i*3.07-w*.5+1.535,3.513,-.65,.034,.017,3.76,'#637882')
  for(const s of [-1,1])slab(0,3.48,s*1.94-.65,w+2.23,.16,.078,'#657882')
  for(let i=0;i<9;i++)slab(0,3.36,-2.36+i*.42,w+2.09,.072,.13,'#adb9be')
}

// 71590151/f,b,l,d and 71472801/f. The pedestrian bridge by the library
// remains independent. This diagonal crossing joins the teaching court to the
// park at the southwest inlet of the third basin.
const bridgeAngle=Math.PI/4,bridgeLength=18.2,bridgeWidth=8.5,deckHeight=.86
const half=bridgeLength/2,run=11.7
const guanPoint=(u,v)=>pt(102.5,-146.5,bridgeAngle,u,v)
function bridgeHeight(u){
  return deckHeight*Math.max(0,1-Math.max(0,Math.abs(u)-half)/run)
}
function bridgeFootprint(x,z,pad){
  const s=Math.abs(x+z+44)*Math.SQRT1_2
  const t=Math.abs(z-x+249)*Math.SQRT1_2
  return s<=half+run+pad&&t<=bridgeWidth/2+pad
}

// The middle of the deck is a warm granite running bond. Each edge carries a
// grey longitudinal band, the narrow dark joint and the raised stone curb.
function guanPaving(rng){
  const c=canvas(1024,512)
  c.fillStyle='#89837a';c.fillRect(0,0,1024,512)
  function band(start,height,across,rows,r,g,b){
    const w=1024/across,h=height/rows
    for(let j=0;j<rows;j++)for(let i=-1;i<across;i++){
      const x=(i+(j%2)*.5)*w,y=start+j*h
      const t=Math.floor((rng()-.5)*21)
      c.fillStyle='rgb('+(r+t)+','+(g+t)+','+(b+t)+')'
      c.fillRect(x+.46,y+.44,w-.92,h-.88)
    }
  }
  for(const y of [0,410])band(y,102,33,6,157,159,157)
  for(const y of [102,397])band(y,13,36,1,112,113,114)
  // Long sides of the central pavers are transverse to the walking direction.
  const w=1024/59,h=282/9
  c.save();c.beginPath();c.rect(0,115,1024,282);c.clip()
  for(let i=0;i<59;i++)for(let j=-1;j<9;j++){
    const x=i*w,y=115+(j+(i%2)*.5)*h,t=Math.floor((rng()-.5)*23)
    c.fillStyle='rgb('+(205+t)+','+(187+t)+','+(162+t)+')'
    c.fillRect(x+.42,y+.48,w-.84,h-.96)
  }
  c.restore()
  const pic=c.getImageData(0,0,1024,512)
  for(let i=0;i<pic.data.length;i+=4){
    const grain=(rng()-.5)*31
    for(let j=0;j<3;j++)pic.data[i+j]+=grain
  }
  c.putImageData(pic,0,0)
  return new T.MeshStandardMaterial({map:texture(c),roughness:.83})
}

function guanBridge(group,rng){
  const rail='#405a62',cap='#d1bfa0',stone='#c2b79e',trim='#afa48f'
  const slab=(u,y,v,w,h,d,c,tilt=0)=>{
    const [x,z]=guanPoint(u,v)
    box(x,y,z,w,h,d,c,bridgeAngle,0,tilt)
  }
  const p=(u,y,v)=>{
    const [x,z]=guanPoint(u,v)
    return [x,y,z]
  }
  // Preserve an actual opening under the flat span, with two short abutments.
  const deck=new T.Mesh(new T.PlaneGeometry(bridgeLength,bridgeWidth),guanPaving(rng))
  deck.name='观水桥 · 花岗石铺装'
  deck.rotation.set(-Math.PI/2,-bridgeAngle,0,'YXZ')
  deck.position.set(...p(0,deckHeight,0))
  deck.receiveShadow=true;group.add(deck)
  slab(0,deckHeight-.286,0,bridgeLength,.558,bridgeWidth,'#a99f8b')
  for(const side of [-1,1]){
    slab(side*7.36,.115,0,3.47,.62,bridgeWidth-.15,'#8d877d')
    slab(side*5.92,.243,0,.89,.24,bridgeWidth-.12,'#b1a795')
    // Both approaches meet existing paths. The surface and the rendered top
    // plane have the same incline, including the offset from the slab centre.
    const a=-side*Math.atan2(deckHeight,run),u=side*(half+run/2)
    const len=Math.hypot(run,deckHeight),D=.17
    slab(u+D*Math.sin(a)/2,deckHeight/2-D*Math.cos(a)/2,0,len,D,bridgeWidth,'#707374',a)
    for(const s of [-1,1]){
      const v=s*(bridgeWidth/2-.11)
      slab(u,deckHeight/2-.003,v,len,.097,.22,'#d1c9bb',a)
      // Sloped retaining cheek, terminating below the deck instead of floating.
      const polygon=new T.Shape()
      polygon.moveTo(half,-.08);polygon.lineTo(half,deckHeight-.06)
      polygon.lineTo(half+run,-.06);polygon.closePath()
      const g=new T.ExtrudeGeometry(polygon,{depth:.18,bevelEnabled:false})
      const m=new T.Mesh(g,new T.MeshLambertMaterial({color:'#b2a898'}))
      m.rotation.y=-bridgeAngle+(side<0?Math.PI:0)
      m.position.set(...p(0,0,v-side*.09))
      m.receiveShadow=m.castShadow=true;group.add(m)
    }
    const v=side*3.95
    const [x,z]=guanPoint(0,v)
    block(x,z,bridgeLength,.57,bridgeAngle)
    slab(0,deckHeight+.045,v,bridgeLength,.094,.53,stone)
    slab(0,deckHeight-.078,side*4.23,bridgeLength,.12,.13,cap)
    for(const u of [-8.73,-2.91,2.91,8.73]){
      // The inset shading sits behind the separately batched relief panels.
      slab(u,deckHeight+.119,v,.79,.115,.72,trim)
      slab(u,deckHeight+.196,v,.718,.072,.654,cap)
      slab(u,deckHeight+.713,v,.658,.968,.61,stone)
      slab(u,deckHeight+.713,v-side*.31,.419,.805,.022,'#756f67')
      slab(u,deckHeight+.713,v-side*.324,.38,.763,.017,'#918c83')
      slab(u,deckHeight+1.199,v,.73,.068,.687,trim)
      slab(u,deckHeight+1.285,v,.803,.122,.765,cap)
      if(Math.abs(u)>8){
        // Three lanterns stand on each end post, no intermediate poles.
        const foot=deckHeight+1.344
        const [px,pz]=guanPoint(u,v)
        cyl(px,foot+.092,pz,.135,.184,'#364346')
        cyl(px,foot+1.002,pz,.054,1.898,'#364346')
        for(const d of [-1,0,1]){
          const y=foot+2.14-.1*Math.abs(d),w=v+d*.361
          if(d)bar(p(u,foot+1.71,v),p(u,y-.185,w),.032,'#374449',true)
          const [lx,lz]=guanPoint(u,w)
          cyl(lx,y-.193,lz,.09,.058,'#384647')
          sphere(lx,y,lz,.137,.196,.137,'#f1e3bd')
          cyl(lx,y+.151,lz,.15,.057,'#354546')
          cyl(lx,y+.218,lz,.056,.082,'#354546')
        }
      }
    }
    for(const u of [-5.82,0,5.82]){
      const span=5.18,w=span/8
      slab(u,deckHeight+1.055,v,span,.092,.117,cap)
      for(const y of [.189,.916])slab(u,deckHeight+y,v,span,.032,.039,rail)
      for(let i=0;i<=8;i++){
        const t=u+(i-4)*w
        for(const s of [-1,1])slab(t+s*.03,deckHeight+.549,v,.017,.926,.046,rail)
        if(i===8)break
        const mid=t+w/2,y=deckHeight+.55
        for(const s of [-1,1]){
          slab(mid+s*.169,y,v,.018,.53,.025,rail)
          slab(mid+s*.232,y,v,.138,.019,.025,rail)
          slab(mid,y+s*.351,v,.019,.173,.026,rail)
          slab(mid,y+s*.265,v,.346,.019,.027,rail)
          for(const k of [-1,1])
            bar(p(mid+s*.172,y,v),p(mid,y+k*.27,v),.023,rail)
        }
      }
    }
  }
  // Only the lake-facing inscription can be read from the aerial photograph.
  slab(0,deckHeight-.339,-4.278,2.22,.405,.094,'#d5c9af')
  const [x,z]=guanPoint(0,-4.332)
  sign('观水桥',x,deckHeight-.34,z,1.73,.356,bridgeAngle+Math.PI,'#72372d')
}

// 71472801/f and /b, 71590151/l: a low chain of fieldstones marks the
// channel mouth. The opposite bank has a recessed concrete outlet. These are
// static edge details only, not a simulated hydraulic connection.
function pondEdges(rng){
  const pebbles=[]
  function line(a,b,num,radius){
    for(let i=0;i<num;i++){
      const t=(i+rng()*.36)/num,r=radius*(.7+rng()*.65)
      const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t
      pebbles.push([x+(rng()-.5)*r,.065+rng()*.06,z+(rng()-.5)*r,r])
    }
  }
  const q=(u,v)=>guanPoint(u,v)
  line(q(-2.7,-9.6),q(-1,-10.5),5,.32)
  line(q(-1,-10.5),q(3.35,-10.2),12,.27)
  line(q(3.35,-10.2),q(6.9,-9.9),9,.32)
  const a=.935,out=(u,v)=>pt(181.24,-169.28,a,u,v)
  const slab=(u,v,y,w,d,h,col)=>{
    const [x,z]=out(u,v)
    box(x,y,z,w,h,d,col,a)
  }
  slab(0,-.3,.095,2.5,1.2,.22,'#a39e90')
  slab(0,-.32,.47,2.55,1,.64,'#969588')
  slab(0,.195,.42,2.19,.038,.495,'#263233')
  slab(0,-.3,.82,2.64,1.12,.115,'#cbc6ba')
  for(let i=-10;i<=10;i++)slab(i*.103,.224,.429,.034,.049,.47,'#666e6a')
  for(const s of [-1,1]){
    slab(s*1.18,.26,.459,.19,.49,.678,'#c6bead')
    line(out(s*1.36,.4),out(s*5.5,.83),9,.31)
  }
  const [px,pz]=out(0,-.23)
  block(px,pz,2.6,1.43,a)
  const batch=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),
    new T.MeshLambertMaterial(),pebbles.length)
  const object=new T.Object3D(),palette=['#c2b6a3','#9d917f','#aca089','#d2c7b0','#958e7c']
  pebbles.forEach(([x,y,z,r],i)=>{
    object.position.set(x,y,z)
    object.rotation.set(.11,rng()*Math.PI,.19)
    object.scale.set(r*1.16,r*.54,r*.92);object.updateMatrix()
    batch.setMatrixAt(i,object.matrix)
    batch.setColorAt(i,new T.Color(palette[Math.floor(rng()*palette.length)]))
  })
  batch.name='三级池 · 浅滩叠石'
  batch.receiveShadow=batch.castShadow=true;scene.add(batch)
}

export function shore(){
  let seed=48130
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const group=new T.Group()
  group.name='镜湖 · 亲水平台与生态滤床'
  floors.length=slopes.length=0
  const stone=paving(false,rng),wood=paving(true,rng)
  // The wood strip only runs in front of the wetland. The stepped return
  // toward the library and the plaza landing are pale granite.
  strip(group,edge,0,1.78,.316,wood,0,6)
  // A change of material across the right-angle return on the library side.
  strip(group,edge,0,1.78,.313,stone,6)
  strip(group,edge,1.78,4.47,.311,stone)
  // Intermediate stone tread at the junction with the west bank return.
  strip(group,[[-62.04,-28.462],[-58.03,-28.462]],0,.463,.212,stone)
  // A low plinth continues below the stepped walk, hiding the old curved
  // waterfront at the inside corners without moving the navigable channel.
  strip(group,edge,3.4,6.15,.145,stone,1,7)
  shelter(group,162,-133,1.39,7,wood,stone)
  strip(group,[[156,-121.5],[171,-116],[182,-113]],-4.8,4.3,.103,stone)
  shelter(group,175,-118,.15,4,wood,stone)
  // The rope barrier follows the peninsula tip in 71472801/l.
  let last
  for(const [x,z] of [[154.3,-134],[154.9,-137.2],[155.5,-140.4],[156.3,-143.5],[157.8,-146.3],[160.6,-147.7],[163.3,-146.6],[166.1,-145],[168.7,-143.5],[171.3,-141.9]]){
    box(x,.34,z,.062,.68,.062,'#343e41')
    if(last){
      const [px,pz]=last
      for(const h of [.367,.62]){
        const curve=t=>[px+t*(x-px),h-.64*t*(1-t),pz+t*(z-pz)]
        for(let j=0;j<5;j++)bar(curve(j*.2),curve((j+1)*.2),.023,'#343e41')
      }
      block((px+x)/2,(pz+z)/2,Math.hypot(px-x,pz-z),.08,Math.atan2(pz-z,px-x))
    }
    last=[x,z]
  }
  reeds(group,rng)
  guanBridge(group,rng)
  pondEdges(rng)
  bridgeGarden(group,rng)
  pierInlays(group)
  wetlandReturn(group,stone)
  pondReturn(group,stone)
  overlook((path,a,b,h)=>strip(group,path,a,b,h,wood))
  joinPaving(group)
  scene.add(group)
}

// Slender hanging shoots on both banks, from the side views of 71590151.
// The texture contains separate sprays. Each one is draped over a curved
// ribbon in the crown instead of billboarding the entire tree.
function bridgeGarden(group,rng){
  const ctx=canvas(256,512)
  ctx.lineCap='round'
  for(let i=0;i<15;i++){
    let x=128+(rng()-.5)*72,y=1
    const len=240+rng()*263,wind=(rng()-.5)*4
    while(y<len){
      const u=x+wind+(rng()-.5)*7,v=y+8+rng()*6
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v)
      ctx.strokeStyle='#829259';ctx.lineWidth=1.67;ctx.stroke()
      for(const s of [-1,1]){
        const tone=Math.round(103+rng()*97)
        ctx.fillStyle='rgb('+(tone-26)+','+tone+','+(tone*.49)+')'
        ctx.beginPath();ctx.ellipse(x+s*3.5,y+6,2.15,8.7+rng()*6.3,-s*(.28+rng()*.46),0,2*Math.PI);ctx.fill()
      }
      x=u;y=v
    }
  }
  const pos=[],uv=[],idx=[],colors=[]
  function willow(x,z,h){
    if(onWater(x,z)||bridgeFootprint(x,z,2.6))return
    block(x,z,.32,.32)
    const fork=[x+.14,h*.32,z-.09]
    bar([x,0,z],fork,.267,'#746955',true)
    for(let i=0;i<8;i++){
      const a=i*2.399963,b=a+.49*rng(),r=h*(.19+rng()*.18)
      const top=[x+r*Math.cos(a)*.66,h*(.59+.2*rng()),z+r*Math.sin(a)*.66]
      bar(fork,top,.083,'#796a55',true)
      bush(top[0],top[1],top[2],1.16,1.38,1.27,i%2?'#77a143':'#659444')
      for(let j=0;j<7;j++){
        const t=b+(j-3)*.15,reach=r*(.84+.37*rng())
        const end=[x+reach*Math.cos(t),top[1]+rng()*.77,z+reach*Math.sin(t)]
        bar(top,end,.023,'#74684b')
        const L=h*(.31+rng()*.29),w=.59+.46*rng(),base=pos.length/3
        const tone=.73+rng()*.42
        for(let k=0;k<=5;k++){
          const s=k/5,bend=.35*Math.sin(s*2.28)+.22*s
          for(let m of [-1,1]){
            pos.push(end[0]+bend*Math.cos(t)-m*w*Math.sin(t+s*.39),end[1]+.13-s*L,end[2]+bend*Math.sin(t)+m*w*Math.cos(t+s*.39))
            uv.push((m+1)/2,1-s)
            colors.push(tone,tone,tone)
          }
          if(k){
            const j=base+k*2
            idx.push(j-2,j-1,j,j-1,j+1,j)
          }
        }
      }
    }
  }
  for(const [x,z,h] of [[114.7,-144.6,7.84],[92.35,-138.63,6.87],[141.93,-177.02,7.2],[90.25,-148.78,6.18],[100,-161.54,7.1]])willow(x,z,h)
  const g=new T.BufferGeometry()
  for(const [n,a,c] of [['position',pos,3],['color',colors,3],['uv',uv,2]])g.setAttribute(n,new T.Float32BufferAttribute(a,c))
  g.setIndex(idx);g.computeVertexNormals()
  const m=new T.Mesh(g,new T.MeshLambertMaterial({map:texture(ctx),alphaTest:.33,side:T.DoubleSide,vertexColors:true}))
  m.name='观水桥 · 垂柳';m.receiveShadow=true;group.add(m)
  for(const [u,v,h] of [[13,6.35,6.25],[19,7.25,8.2],[18,-6.96,6.7],[24,-7.68,7.23],[-16,-6.42,6.13],[-13.8,5.91,6.7],[-24,-8.47,7.11]]){
    const [x,z]=guanPoint(u,v)
    if(onWater(x,z))continue
    tree(x,z,h)
    for(let i=0;i<3;i++){
      const [a,b]=guanPoint(u+1.53*(i-1),v*.91)
      if(!onWater(a,b))bush(a,.44,b,1.06,.56,.89,i%2?'#768e4a':'#658543')
    }
  }
  for(let j=0;j<10;j++){
    const [x,z]=guanPoint(15+j*.86,5.06)
    if(onWater(x,z))continue
    bush(x,.28,z,.61,.31,.59,'#798d50')
    for(let i=0;i<5;i++)sphere(x+rng()*.7-.35,.52+rng()*.12,z+rng()*.5-.25,.057,.045,.053,i%2?'#f3d6ee':'#e4aebb')
  }
}

// Procedural approximations of 71590151/l,r. No source photograph textures.
function pierInlays(group){
  const c=canvas(1536,768)
  c.fillStyle='#878b83';c.fillRect(0,0,384,768)
  for(let j=0;j<3;j++){
    c.save();c.translate(j===0?6:j===1?-4:0,j===0?7:j===1?-4:0)
    c.fillStyle=c.strokeStyle=['#585e59','#b3b9ac','#858b83'][j];c.lineWidth=14
    c.beginPath();c.moveTo(350,751);c.bezierCurveTo(89,543,303,365,146,39);c.stroke()
    for(let i=0;i<8;i++){
      const x=i<3?186+i*17:220,y=92+i*72,s=i%2?1:-1
      c.beginPath();c.moveTo(x,y+88);c.quadraticCurveTo(x+23*s,y-14,x+141*s,y-46)
      c.quadraticCurveTo(x+111*s,y+39,x,y+88);c.fill()
      c.beginPath();c.moveTo(x,y+68);c.lineTo(x+92*s,y-7);c.stroke()
    }
    c.restore()
  }
  const pos=[],uv=[],idx=[]
  for(let i=1;i<4;i++)relief(c,i)
  for(const s of [-1,1])for(const u of [-8.73,-2.91,2.91,8.73]){
    // 71590151/l shows two figures with a map, then a standard bearer.
    // The opposite view shows a third, multi-figure panel. The end reliefs
    // and the faint remaining one keep the prior plant motifs.
    const imageId=Math.abs(u)>8?0:s<0?(u<0?1:2):(u>0?3:0)
    const k=pos.length/3
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
      const [x,z]=guanPoint(u+(a-.5)*.378,s*3.61)
      pos.push(x,deckHeight+.331+b*.763,z)
      uv.push((imageId+(s<0?a:1-a))/4,b)
    }
    idx.push(k,k+1,k+2,k,k+2,k+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({map:texture(c),side:T.DoubleSide}))
  mesh.receiveShadow=true;mesh.name='观水桥 · 石柱浅浮雕';group.add(mesh)
}


// 71590139/b,l,d. Four long steps rise from the waterfront to a grass
// terrace. A short line of stepping stones joins the upper stone walk.
// The crest elevation and the inland taper are estimates in this datum.
function wetlandReturn(group,stone){
  const grass=new T.MeshLambertMaterial({color:'#91ad54',side:T.DoubleSide})
  const bank=[...edge.slice(0,3),[-104,1.6],[-100,1.6],...edge.slice(3,7)]
  const band=(a,b,h,mat=stone,start=1,end=7,H=h)=>strip(group,bank,a,b,h,mat,start,end,H)
  // Close the 304 mm jump at the circular plaza with an intermediate
  // concentric tread, meeting the original wood deck below the railing.
  const join=Array.from({length:17},(_,i)=>{
    const a=1.084-.395*i/16
    return [-128+13*Math.cos(a),-12+13*Math.sin(a)]
  })
  strip(group,join,-.064,.49,.468,stone)
  for(let i=0;i<4;i++)band(4.47+i*.36,4.83+i*.36,.436+i*.125)
  const rim=band(5.91,6.06,.815)
  // Retain both exposed ends of the raised turf. Each cap follows the
  // actual miter instead of leaving a vertical face of grass at the side.
  for(const i of [0,6]){
    const [x,z]=bank[i+1],dx=(rim[i][0]-x)/5.91,dz=(rim[i][1]-z)/5.91
    const scale=Math.hypot(dx,dz),angle=Math.atan2(dz,dx)
    function cheek(a,b,h){
      const X=x+dx*(a+b)/2,Z=z+dz*(a+b)/2,len=scale*(b-a)
      box(X,h/2,Z,len,h,.156,'#b3b1a4',angle)
      box(X,h+.022,Z,len+.012,.044,.187,'#d9d6c9',angle)
      for(let j=1;j<4;j++)box(X,h*j/4,Z,len,.016,.162,'#9e9b90',angle)
      block(X,Z,len,.14,angle)
    }
    cheek(5.91,7.08,.87)
    cheek(7.08,8.38,.964)
    cheek(8.38,9.74,1.208)
    for(let j=0;j<6;j++)cheek(9.74+j*1.58/6,9.74+(j+1)*1.58/6,1.18*(1-j/6))
  }
  for(const [a,b] of [[1,3],[4,7]]){
    band(6.06,8.38,.799,grass,a,b,.929)
    band(8.38,8.53,1.157,stone,a,b)
    band(8.53,8.77,1.185,stone,a,b)
  }
  // Crossable gaps stay on the grass plane. The short stones follow
  // its incline and are picked up by the same floor query as the deck.
  band(6.06,8.38,.799,grass,3,4,.929)
  for(let i=0;i<4;i++){
    const a=6.09+i*.58
    band(a,a+.45,.837+.0325*i,stone,3,4)
  }
  band(8.38,8.73,1.065,stone,3,4)
  band(8.73,8.93,1.185,stone,3,4)
  band(8.77,9.74,1.183)
  // Let the raised walk descend behind the wall. Keep the central return
  // in stone and grade the flanks back to the existing pedestrian lane.
  for(const [a,b] of [[1,3],[4,7]])band(9.74,11.32,1.18,grass,a,b,.004)
  for(let i=0;i<7;i++)band(9.74+i*.396,10.136+i*.396,1.035-.148*i,stone,3,4)
  // Side cheeks of the rear flight, with a gap on the crest.
  for(const x of [-104.06,-99.94]){
    for(let i=0;i<7;i++){
      const h=1.145-i*.148
      box(x,h/2,11.538+i*.396,.12,h,.395,'#c5bfb4')
    }
  }
  for(const [x,z] of [[-108.91,7.57],[-99.24,7.82],[-89.22,6.66],[-114.15,4.86]]){
    const base=shoreLevel(x,z)
    box(x,base+.31,z,.234,.62,.198,'#44565c')
    for(const s of [-1,1])glow(x,base+.359,z+s*.101,.16,.353,.013,'#e5e3c9')
    box(x,base+.63,z,.245,.031,.208,'#7a8683')
    block(x,z,.21,.2)
  }
  for(const [x,z,h] of [[-111.81,7.6,4.7],[-106.56,8.95,5.8],[-96.3,9.05,5.07],[-87.72,7.14,5.2],[-83.95,6.21,4.45]]){
    const y=shoreLevel(x,z),n=trees.length
    tree(x,z,h,'green',y)
    if(trees.length===n)continue
    for(let i=0;i<3;i++){
      const a=.29+Math.PI*2*i/3,u=x+.78*Math.cos(a),v=z+.78*Math.sin(a)
      bar([u,shoreLevel(u,v),v],[x,y+1.7,z],.033,'#7f6d56',true)
    }
  }
}

// 71472801/l. The front corner has a white pole and a low planted verge.
// Leave the open shore path between the benches and the double rope.
function pondReturn(group,stone){
  const x=156.84,z=-145.73
  cyl(x,.14,z,.137,.28,'#d1d1c6')
  cyl(x,1.72,z,.054,3.37,'#d8dfdc')
  box(x-.25,3.37,z,.57,.058,.07,'#dce2e0')
  cyl(x-.5,3.275,z,.119,.158,'#cbd0cc')
  sphere(x-.5,3.175,z,.087,.092,.087,'#33444c')
  box(x+.103,2.76,z,.146,.472,.287,'#ced4d3')
  block(x,z,.19,.19)
  // Supported young trees line the lawn immediately behind the low wall.
  for(const [u,v,h] of [[168.92,-122.3,5.9],[171.1,-126.33,6.46],[177.42,-124.8,5.82],[183.6,-133.8,5.08]]){
    if(onWater(u,v)||shoreLevel(u,v))continue
    const n=trees.length
    tree(u,v,h)
    if(n===trees.length)continue
    for(let i=0;i<3;i++){
      const a=.28+i*2*Math.PI/3
      bar([u+.89*Math.cos(a),0,v+.89*Math.sin(a)],[u,1.92,v],.035,'#6c5948',true)
    }
  }
  // Raised kerb at the eastern edge of the short return. The previous path
  // ended in grass about seven metres short of the ring-road pavement.
  strip(group,[[180.4,-114.45],[185,-114.76],[189.6,-114.76]],-1.34,1.34,.071,stone)
}

// A separate path segment is convenient for setting out the grade. Batch
// the finished non-indexed strips by material to keep the same draw cost.
function joinPaving(group){
  const stock=new Map()
  for(const obj of group.children){
    if(obj.name!=='镜湖 · 铺地')continue
    if(!stock.has(obj.material))stock.set(obj.material,[])
    stock.get(obj.material).push(obj)
  }
  for(const [material,parts] of stock){
    const g=new T.BufferGeometry()
    for(const name of ['position','normal','uv']){
      const array=[]
      for(const obj of parts)array.push(...obj.geometry.attributes[name].array)
      g.setAttribute(name,new T.Float32BufferAttribute(array,name==='uv'?2:3))
    }
    for(const obj of parts){group.remove(obj);obj.geometry.dispose()}
    const mesh=new T.Mesh(g,material)
    mesh.name='镜湖 · 分层岸线与铺地'
    mesh.receiveShadow=mesh.castShadow=true
    group.add(mesh)
  }
}

// Shallow, original figure silhouettes. The reference does not resolve
// portrait details or inscriptions. Shadow and highlight follow the strokes.
function relief(c,i){
  c.save();c.translate(i*384,0)
  c.beginPath();c.rect(0,0,384,768);c.clip()
  c.fillStyle='#717876';c.fillRect(0,0,384,768)
  c.lineCap='round';c.lineJoin='round'
  for(const [dx,dy,tone] of [[5,8,'#424946'],[-4,-5,'#bdc0b7'],[0,0,'#898e86']]){
    c.save();c.translate(dx,dy)
    c.strokeStyle=c.fillStyle=tone
    const path=(d,w)=>{
      const p=new Path2D(d)
      if(w){c.lineWidth=w;c.stroke(p)}else c.fill(p)
    }
    const oval=(x,y,w,h)=>{c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()}
    path('M8 197 L180 49 L249 133 L308 101 L375 153 M99 117 L162 98 L128 173',11)
    if(i===1){
      path('M25 695 L86 657 L143 715 L209 660 L374 722 M190 703 L307 651 L353 671',19)
      path('M20 596 L28 298 Q55 225 148 239 L198 280 L232 242 Q352 186 360 308 L339 648 L242 632 L211 445 L167 641 L44 634 Z')
      oval(114,200,49,62);oval(271,213,43,51)
      path('M20 394 L194 341 L338 397 L202 582 L88 479 Z')
    }else if(i===2){
      path('M78 695 L46 340 L121 239 L260 211 L352 274 L367 661 L292 723 Z')
      oval(222,174,62,74)
      path('M160 108 Q225 57 299 125 L296 150 L127 135 Z')
      path('M79 71 L96 713',25)
      path('M77 21 L91 53 L122 55 L97 78 L105 113 L77 95 L46 115 L56 79 L30 56 L65 53 Z')
      path('M94 93 Q136 68 211 108 L173 126 L96 134 Z')
    }else{
      oval(227,150,52,61)
      path('M85 541 Q73 187 217 208 L327 191 L354 427 L306 589 Z')
      path('M50 704 L28 382 Q47 302 141 325 L242 352 L255 534 L334 700 Z')
      oval(146,286,43,56)
      path('M16 242 L169 127 L220 177 L137 208 L52 309 Z')
    }
    c.restore()
  }
  c.lineCap='round'
  for(const [dy,col] of [[5,'#c3c7bd'],[0,'#565f58']]){
    c.save();c.translate(0,dy);c.strokeStyle=col;c.lineWidth=7
    const d=i===1?'M19 392 L198 348 L333 397 L198 577 L19 392 M45 301 L138 351 M269 354 L327 305 M78 243 L115 293 L155 252 M60 178 L119 153 L174 183 M239 202 L301 176 M93 211 L108 209 M127 211 L138 209 M249 218 L258 215 M277 219 L287 221':
      i===2?'M169 231 L220 309 L282 218 M205 300 L219 576 M119 550 L331 520 M127 576 L338 546 M114 388 L314 258 M62 397 L115 407 L124 465 L56 455 M181 169 L202 164 M235 165 L255 168 M215 204 L238 202 M136 136 L294 149':
      'M46 397 L154 484 L292 392 M79 354 L123 508 L57 667 M101 288 L134 281 M157 282 L174 287 M196 238 L240 301 L288 214 M71 546 L250 574 M84 577 L74 681 M147 593 L137 684 M202 593 L219 687'
    c.stroke(new Path2D(d));c.restore()
  }
  c.restore()
}
