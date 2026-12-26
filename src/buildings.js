import {hall,sw,westDorms,angle as swAngle} from './southwest.js'
import {residenceEntry,diningRamp} from './living.js'
import {theatre} from './theatre.js'
import {academicCourts} from './academic-courts.js'
import {chongzhiAnnex} from './north-link.js'
import {teachingCourt,teachingHalf} from './teaching-plan.js'
import {wallMask,facadeMaterial} from './surfaces.js'
import axisAsset from './models/axis.glb'
import axisPlan from './models/axis.json'
import northAsset from './models/north.glb'
import northPlan from './models/north.json'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import chongshan from './models/chongshan.glb'
import csPlan from './models/chongshan.json'
import * as T from 'three'
import { PI, scene, pt, bar, cyl, sphere, rock, block, overpass, box, sign, canvas, texture, tree, bush } from './world.js'
import { fill } from './ground.js'

const white='#ebe9df', stone='#d1d0c8', slate='#666a6c', basalt='#574f48'
const clay='#a84730', ochre='#bc572c', brick='#85372b', roof='#b6bab7', glass='#446475'
const S=0, N=PI, E=-PI/2, W=PI/2

// A tile spans eight bays and six storeys. Small variations in blinds, panes and
// reflections keep neighbouring windows distinct without one mesh per pane.
function cladding(style,mask) {
  const ctx=canvas(1024,768)
  let seed=31245
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  function pane(x,y,w,h,n){
    mask.pane(ctx,x,y,w,h)
    rect(x-2,y-2,w+4,h+4,'#263842')
    const bw=w/n
    for(let i=0;i<n;i++){
      const k=x+i*bw
      const gl=ctx.createLinearGradient(0,y,0,y+h)
      const tint=random()
      gl.addColorStop(0,tint>.74?'#a8c7d4':'#83aaba')
      gl.addColorStop(.3,tint>.8?'#72919e':'#5b7f90')
      gl.addColorStop(.72,tint>.63?'#526874':'#324855')
      gl.addColorStop(1,'#637b81')
      rect(k,y,bw-1.4,h,gl)
      if(random()>.73&&style!=='entry'){
        const height=h*(.13+.8*random())
        rect(k,y,bw-1.5,height,'#bea98d83')
        rect(k,y+height,bw-1.5,1.5,'#e7d0ab')
      }
      rect(k,y,1.2,h,'#9bb0b3')
    }
    rect(x,y,w,h*.08,'#101f2a58')
    rect(x,y+h*.3,w,2.3,'#263842')
  }
  // Cut limestone and orange rainscreen panels share a world-scale UV grid.
  if(style==='ashlar'||style==='terracotta'){
    const orange=style==='terracotta'
    const w=128,h=orange?32:48
    rect(0,0,1024,768,orange?'#87381c':'#b4b4ad')
    for(let j=0;j<768/h;j++)for(let i=-1;i*w<1024;i++){
      const x=w*(i+(orange?0:(j%2)*.5)),y=j*h
      rect(x,y,w-1,h-1,orange?'#bc4f26':'#dfddd7')
      rect(x,y,w-1,h-1,random()>.53?(orange?'#fffbef08':'#fffbef10'):'#442d280a')
      rect(x,y,w,1,orange?'#8f331d':'#aeaaa6')
      rect(x,y+1,w,.8,orange?'#e07a48':'#f2efea')
    }
    for(let j=0;j<38000;j++)rect(random()*1024,random()*768,1.8,.8,'#402b1710')
    return texture(ctx)
  }
  const dorm=style==='dorm'||style==='balcony',dark=style==='dark'
  for(let j=0;j<6;j++)for(let i=0;i<8;i++){
    ctx.save();ctx.translate(128*i,128*j)
    const base=dorm?'#b5aba0':dark?'#665f57':style==='brick'?clay:'#e4e3dc'
    rect(0,0,128,128,base)
    for(let a=0;a<3;a++)for(let b=0;b<6;b++){
      rect(a*43,b*21.5,42,20.6,random()>.5?'#ffffff28':'#34332209')
    }
    if(style==='glass'||style==='entry'){
      pane(1,1,126,126,3)
      rect(0,119,128,9,'#30404b99')
      rect(0,125,128,3,'#829ea4')
    }else if(dorm){
      rect(6,11,116,105,'#544d49')
      pane(16,16,93,91,3)
      rect(6,10,116,16,'#191b2066')
      if(style==='dorm'){
        rect(9,75,110,39,'#35454b90')
      for(let k=9;k<120;k+=6)rect(k,74,1.6,39,'#adb1ac')
        rect(8,73,112,3,'#e3d7c4')
      }
      rect(2,111,124,11,'#d5cabe')
      rect(2,121,124,5,'#4f444989')
      if(random()>.35){
        rect(98,44,26,20,'#d7d4c9')
        rect(101,47,14,13,'#8c908e')
      }
    }else if(style==='slim'||dark){
      pane(34,24,60,82,2)
      if(!dark){
        rect(33,7,62,17,clay);rect(33,105,62,18,clay)
      }
    }else if(style==='brick'){
      if((i+j)%2===0)pane(51,29,26,61,1)
    }else{
      pane(13,17,102,84,3)
      if(style==='red')rect(12,99,104,20,clay)
      if(style==='bay'){
        rect(11,17,17,86,'#a3472b')
        rect(16,17,5,86,'#c46739')
        rect(24,84,92,18,'#1a313e99')
      }
      rect(9,15,110,8,'#1e2a3259')
      rect(10,102,108,2,'#fff4e362')
    }
    ctx.restore()
  }
  return texture(ctx)
}

// Faces with the same cladding share a draw call. Coordinates are given along
// each wall from left to right when standing outside and facing the building.
const surfaces=new Map()
function wall(x,z,a,w,y,h,style,rows=1,bays=Math.round(w/3.6)){
  if(!surfaces.has(style))surfaces.set(style,{p:[],uv:[],idx:[]})
  const {p,uv,idx}=surfaces.get(style),i=p.length/3
  const [x0,z0]=pt(x,z,a,-w/2,0),[x1,z1]=pt(x,z,a,w/2,0)
  p.push(x0,y,z0,x1,y,z1,x1,y+h,z1,x0,y+h,z0)
  if(style==='ashlar'||style==='terracotta'){
    const U=(x0+z0)/9.6,V=y/7.2,du=w/9.6,dv=h/7.2
    uv.push(U,V,U+du,V,U+du,V+dv,U,V+dv)
    idx.push(i,i+1,i+2,i+2,i+3,i)
    return
  }
  const u=(i/4%8)/8,v=(Math.floor(i/8)%6)/6,u2=u+Math.max(1,bays)/8,v2=v+rows/6
  uv.push(u,v,u2,v,u2,v2,u,v2)
  idx.push(i,i+1,i+2,i+2,i+3,i)
}
function finishWalls(){
  for(const [style,{p,uv,idx}] of surfaces){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx);g.computeVertexNormals()
    const mask=wallMask(),map=cladding(style,mask)
    const material=facadeMaterial(map,mask.map,style)
    const mesh=new T.Mesh(g,material)
    mesh.receiveShadow=true
    scene.add(mesh)
  }
  surfaces.clear()
}

function local(cx,cz,a=0){
  const at=(u,v)=>pt(cx,cz,a,u,v)
  return {
    at,
    box(u,y,v,w,h,d,c,tilt=0){
      const [x,z]=at(u,v)
      box(x,y+h/2,z,w,h,d,c,a,tilt)
    },
    face(u,y,v,w,h,style,rows,bays){
      const [x,z]=at(u,v)
      wall(x,z,a,w,y,h,style,rows,bays)
    },
    label(u,y,v,w,h,text,color='#fff8dc'){
      const [x,z]=at(u,v)
      sign(text,x,y,z,w,h,a,color,'Microsoft YaHei')
    }
  }
}
function side(building,direction){
  const [x,z,w,d,a]=building
  const [u,v]=pt(x,z,a+direction,0,(direction===N||direction===S?d:w)/2)
  return local(u,v,a+direction)
}

function rooftop(x,z,w,d,y,a,kind){
  const b=local(x,z,a)
  b.box(0,y,0,w-.32,.12,d-.32,roof)
  for(const s of [-1,1]){
    b.box(0,y,s*(d/2-.12),w,.58,.24,white)
    b.box(s*(w/2-.12),y,0,.24,.58,d-.48,white)
  }
  if(kind==='plain')return
  if(kind==='solar'){
    // South-facing sloped collectors typical of the dormitory roofs.
    for(let i=0;i<2;i++){
      const v=i===0?-2.6:2.6
      b.box(0,y+.4,v,w-8,.17,4.37,'#828d91',.18)
      const n=Math.floor((w-8)/2.55),k=(w-8)/n
      for(let j=0;j<n;j++){
        const u=(j+.5-n/2)*k
        b.box(u,y+.58,v,k-.08,.06,4.21,'#344d64',.18)
      }
      b.box(0,y+.62,v,w-8,.05,.055,'#9eacbd')
    }
    for(let s of [-1,1])b.box(s*(w/2-2.1),y,0,2.82,1.15,5.7,stone)
  }else{
    const u=-w*.3,v=.18*d
    b.box(u,y,v,Math.min(7,w*.3),2.2,Math.min(5,d*.43),stone)
    b.box(u,y+2.2,v,Math.min(7,w*.3)+.3,.19,Math.min(5,d*.43)+.4,'#f4f3ed')
    for(let k=0;k<Math.min(6,Math.floor(w/6));k++){
      b.box(k*2.6-w*.08,y+.12,-v,2.27,.95,2.45,'#c9cbc9')
      b.box(k*2.6-w*.08,y+1.07,-v,1.76,.09,1.82,'#81898c')
    }
  }
}

// One wing can have a different elevation, cladding and window proportions
// from the rest of its courtyard. Elevated links leave pedestrian space below.
function wing(x,z,w,d,n,style='school',options={}){
  const {a=0,y=0,h=n*4.15,top='plant',ends='slit',collide=y<2.3,detail=true}=options
  const dorm=style==='dorm', fullGlass=style==='glass'
  const col=dorm?'#c2b8ac':style==='dark'?basalt:style==='brick'?clay:fullGlass?glass:white
  if(collide)block(x,z,w,d,a,true,h+y)
  const out=[x,z,w,d,a]
  box(x,y+h/2,z,w,h,d,col,a)
  for(const dir of [S,N,W,E]){
    const end=dir===W||dir===E,length=end?d:w,b=side(out,dir)
    if(end&&ends==='slit'&&!fullGlass){
      const u=length*.15
      b.face(u,y+.6,.057,Math.min(2.4,length*.3),h-1.1,'glass',n,1)
      b.box(u,y+h-.7,.12,2.72,.41,.25,dorm?brick:clay)
      if(dorm){
        b.box(-length*.27,y+.06,.16,length*.32,h-.12,.42,brick)
        for(let i=-1;i<=1;i++)b.box(-length*.27+i*.9,y+.08,.41,.13,h-.19,.13,clay)
      }
      continue
    }
    const len=length-(fullGlass?.1:1.14)
    const cols=Math.max(1,Math.round(len/(style==='slim'||style==='dark'?2:3.74)))
    const margin=fullGlass?0:.39
    b.face(0,y+margin,.055,len,h-2*margin,style,n,cols)
    if(detail&&!fullGlass){
      // Sills and deep vertical reveals add real relief to the nearer walls.
      for(let i=1;i<n;i++)b.box(0,y+margin+i*(h-2*margin)/n-.13,.11,length-.1,dorm?.22:.13,dorm?.51:.27,col)
      const step=style==='slim'?2:1
      if(!dorm)for(let i=step;i<cols;i+=step)b.box(len*(i/cols-.5),y+margin,.096,style==='dark'?.22:.19,h-2*margin,.33,col)
    }
  }
  if(top)rooftop(x,z,w,d,y+h,a,top)
  return out
}
function entrance(building,dir,u,width,name,height=5.4){
  const b=side(building,dir)
  b.box(u,0,.21,width,height,.32,glass)
  b.face(u,.14,.41,width-.24,height-.29,'glass',2,Math.ceil(width/3))
  for(let i of [-1,1]){
    b.box(u+i*(width/2-.31),0,.52,.62,height,.84,stone)
    b.box(u+i*1.18,.04,.47,2.3,3.12,.1,'#486477')
    b.face(u+i*1.18,.1,.55,2.19,3,'glass',1,1)
    b.box(u+i*.18,1,.65,.055,1.05,.085,white)
  }
  b.box(u,height-.78,1.35,width+.25,.3,3,slate)
  b.box(u,height-.49,.51,width+.25,.77,.8,name?brick:stone)
  if(name){
    b.box(u,height-.67,2.83,width+.25,.91,.25,brick)
    b.label(u,height-.21,2.99,Math.min(name.length*.86,width-1),.69,name)
  }
  for(let i=0;i<3;i++)b.box(u,.1*i,1.58-.25*i,width+.65-i*.25,.1,2.92-.5*i,stone)
}

function teaching(){
  // The east wings have hipped zinc roofs inside a parapet. The north and
  // south laboratory courts instead carry dense service runs (71507207, t60.6).
  function hip(x,z,w,d,y,a=0){
    const point=(u,h,v)=>{const [px,pz]=pt(x,z,a,u,v);return [px,h,pz]}
    const r=d/2,L=w/2,H=r*.31
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute([
      -L,0,-r,L,0,-r,L,0,r,-L,0,r,-L+r,H,0,L-r,H,0],3))
    g.setIndex([0,4,5,0,5,1,1,5,2,2,5,4,2,4,3,3,4,0])
    const geom=g.toNonIndexed();geom.computeVertexNormals();g.dispose()
    const roofMesh=new T.Mesh(geom,new T.MeshLambertMaterial({color:'#87929d'}))
    roofMesh.rotation.y=-a;roofMesh.position.set(x,y,z);roofMesh.receiveShadow=roofMesh.castShadow=true;scene.add(roofMesh)
    for(const s of [-1,1])for(const t of [-1,1])
      bar(point(s*(L-r),y+H,0),point(s*L,y,t*r),.17,'#d9d9d4')
    box(x,y+H,z,w-d+.28,.17,.21,'#dcdfdb',a)
    for(let i=-Math.floor(L/1.86);i<=Math.floor(L/1.86);i++){
      const u=i*1.86,run=Math.min(r,L-Math.abs(u))
      for(const t of [-1,1])bar(point(u,y+.05,t*r),point(u,y+run*.31+.05,t*(r-run)),.048,'#a5b0b9')
    }
  }
  function lab(x,z,y){
    for(let s of [-1,1]){
      const v=z+s*2.8
      box(x,y+.64,v,39,.72,1.05,'#7a898f')
      for(const t of [-1,1])box(x,y+1.13,v+t*.32,39,.19,.23,'#d3d9d6')
      for(let i=-5;i<=5;i++){
        const u=x+i*3.74
        if((i+s+6)%3===0)continue
        box(u,y+.83,v+s*2.2,2.65,1.45,2.68,'#c6c9c9')
        for(let k of [-1,1])cyl(u+k*.62,y+1.6,v+s*2.1,.46,.14,'#495663')
        box(u,y+1.1,v+s*.89,.71,.56,1.65,'#9fa4a3')
      }
    }
    for(let i=-1;i<=1;i++)box(x+i*14,y+.38,z,1.42,.6,6.5,'#a2b1b8')
  }
  // 71507207 / 72430208. The east ends are independent Blender meshes.
  for(const k of [-1,1]){
    const x=-59.195,z=-160+40*k
    for(const j of [-1,1]){
      const cz=z+j*18.5
      const t=wing(x,cz,42.61,16.5,5,'school',{h:23.45,top:'plain'})
      const outer=side(t,j<0?N:S)
      if(k!==j){
        const u=j<0?-18:18
        outer.box(u,0,.31,6.34,23.54,.44,slate)
        outer.face(u,.24,.55,6.22,22.93,'entry',8,2)
        for(let i=-2;i<=2;i++)outer.box(u+1.18*i,.15,.59,.062,23.23,.09,slate)
        if(j===1){
          outer.box(-3.3,.26,.21,35.6,22.99,.23,white)
          outer.face(-3.34,.35,.36,34.97,22.83,'glass',5,12)
          for(let i=0;i<=5;i++)outer.box(-3.35,Math.max(0,i*4.605-.46),.53,35.54,1.03,.42,white)
          for(let i=0;i<=12;i++)outer.box(-20.84+i*2.91,.22,.49,.31,22.94,.33,white)
        }
      }
      if(k<0&&j<0)hip(x,cz,39.51,13.35,23.59)
      else if(k<0){
        box(x,24.69,cz,31.2,2.08,4.7,'#929ea4')
        box(x,25.78,cz,31.65,.15,5,'#bdc3c5')
        for(const a of [-1,1])for(let i=0;i<2;i++)
          box(x,24.11,cz+a*(3.43+i*.56),39.9,.42,.38,'#dde3e0')
        for(let i=-3;i<=3;i++)for(const a of [-1,1]){
          box(x+i*5,24.2,cz+a*4.07,.45,.48,3.96,'#d0d6d8')
          cyl(x+i*5,24.62,cz+a*5.89,.34,2.1,slate)
        }
      }else lab(x,cz,23.45)
    }
    if(k<0)wing(-74.65,z,11.7,20.5,2,'school',{top:'plain',h:9.36})
    fill(-55,z,27,18,'#8eaf55')
    fill(-55,z,2.68,21,'#d2cfc2')
    fill(k>0?-61:-53,z,k>0?46:30,3.8,'#ccc7ba')
    for(const side of [-1,1])tree(x+side*6,z+side*4,7,k===1?'pink':'green')
  }
  for(const z of [-188.3,-200.3]){
    bush(-21.46,2.1,z,1.06,.72,.97,'#466735')
    bush(-19.52,1.32,z,.98,.66,.96,'#537634')
  }
  for(const [i,ch] of [...'1号门'].entries())sign(ch,-22.413,3.07-i*.29,-118.2,.255,.28,E,'#313434','Microsoft YaHei')

  // 72430208 / 71472797. The two courts share a roof profile, with the
  // curtain walls at the ends closest to the elevated gallery.
  const chalk='#e2e1da',clinker='#aa4729',steel='#34474e',joint='#91918c'
  function stonePanel(b,u,y,v,w,h,d,color=chalk){
    b.box(u,y,v,w,h,d,color)
    b.face(u,y,v+d/2+.008,w,h,'ashlar')
  }
  for(const k of [-1,1]){
    const x=52,{z,mid,depth,gate,street}=teachingCourt(k)
    for(const j of [-1,1]){
      const cz=z+j*18.5,t=[x,cz,57,16.5,0]
      block(x,cz,57,16.5,0,true,21.35)
      box(x,10.375,cz,57,20.75,16.5,chalk)
      rooftop(x,cz,57,16.5,20.75,0,'plain')
      hip(x,cz,51.7,13.35,20.89)
      // Narrow glazing and slit windows on the blind, pond-facing return.
      const end=side(t,E)
      end.face(0,.03,.025,16.5,21.3,'ashlar')
      if(j===-1&&k===1){
        // The view from 71590151/b resolves four narrow slots per floor.
        for(let i=0;i<4;i++)for(let h=0;h<5;h++){
          const u=2.4+i*1.15,y=h*3.98+.77
          end.face(u,y,.071,.58,2.97,'glass',1,1)
          end.box(u-.32,y,.103,.139,2.96,.148,h%2===0?clinker:chalk)
        }
      }else end.face(-j*1.14,.16,.055,1.35,20.08,'glass',12,1)
      for(let h=0;h<5;h++){
        end.face(j===-1&&k===1?-3.6:-j*3.6,h*3.97+.96,.06,.78,2.55,'glass',1,1)
        end.box(j===-1&&k===1?-3.6:-j*3.6,h*3.97+.91,.09,.94,.083,.29,stone)
      }
      for(let sideId of [S,N]){
        const f=side(t,sideId),flip=sideId===S?1:-1
        const inner=j===-k&&flip===-k
        // t60.6. Twelve paired classroom windows between the stair bays,
        // cut deep into a five-storey grid with rust-coloured mullions.
        const span=41.4,bays=12,pitch=span/bays
        f.face(0,0,.022,57,21.28,'ashlar')
        f.face(0,.33,.055,span,19.88,'glass',5,bays)
        for(let i=0;i<=bays;i++){
          const u=i*pitch-span/2
          stonePanel(f,u,.08,.24,.64,20.45,.52)
          if(i!==bays&&!inner)f.box(u+pitch*.53,.3,.17,.56,19.86,.28,clinker)
        }
        for(let i=0;i<=5;i++){
          f.box(0,i*3.97,.32,span,i===5?1.46:.84,.72,chalk)
          if(i<5)f.box(0,i*3.97+.82,.43,span,.072,.73,'#c2c2bd')
        }
        if(inner){
          f.face(-flip*22.92,.12,.09,3.86,19.6,'glass',9,2)
          for(let h=0;h<14;h++)f.box(-flip*22.92,.56+h*1.43,.14,3.92,.092,.27,steel)
          for(let h=0;h<5;h++)f.face(-flip*26.64,1.42+h*3.92,.09,.81,1.02,'glass',1,1)
          // Tall detached vertical fins frame the gallery at both ends.
          for(let i=0;i<9;i++)f.box(-flip*(27.27+i*.13),.21,.36,.068,18.19,.72,steel)
        }else{
          const outer=j===k&&flip===k
          for(const s of [-1,1]){
            const u=s*flip*24.26
            if((k<0&&s>0&&outer)||(k>0&&s<0&&outer)){
              for(let h=0;h<5;h++)for(let i=0;i<4;i++){
                f.face(u-1.65+i*1.1,h*3.97+.91,.082,.6,2.76,'glass',1,1)
                if(h%2===0)f.box(u-1.86+i*1.1,h*3.97+.91,.155,.3,2.76,.24,clinker)
              }
            }else{
              f.face(u,.31,.074,3.21,19.91,'glass',5,1)
              for(let i=0;i<=5;i++)f.box(u,i*3.97,.17,3.42,.72,.39,chalk)
            }
          }
        }
      }
    }
    // A continuous stone portal, with 12 deep window bays beside a projecting
    // glass screen. The two stair towers are not a pair of identical blank walls.
    box(30.65,10.38,z,14.3,20.76,20.52,chalk)
    block(30.65,z,14.3,20.5,0,true,21.3)
    rooftop(30.65,z,14.3,20.5,20.76,0,'plain')
    hip(30.65,z,17.24,12.48,20.9,PI/2)
    const west=local(23.5,z,W),court=local(37.8,z,E)
    court.face(0,.2,.038,20.49,19.92,'bay',5,6)
    const panel=(u,y,v,w,h,d)=>stonePanel(west,u*k,y,v,w,h,d)
    west.face(0,.04,.023,53.5,21.26,'ashlar')
    panel(-24.51,.02,.49,4.48,18.6,1.08)
    panel(22.44,.02,.49,8.58,19.56,1.08)
    panel(0,19.54,.48,53.5,1.77,1.09)
    // Row of small return lights above the reveal and four vertical joints.
    for(let j=0;j<4;j++){
      west.face((-25.67+j*.98)*k,18.68,.06,.63,.81,'glass',1,1)
      if(k<0)west.box((20.5+j*1.11)*k,.3,1.05,.39,18.15,.1,'#a49487')
    }
    const pitch=30/12,screenX=-17.06*k
    west.face(3.12*k,.15,.056,30,19.4,'glass',5,12)
    for(let j=0;j<13;j++){
      const u=-11.88+j*pitch
      panel(u,.03,.51,.79,16.24,1.15)
      panel(u,16.23,.23,.57,3.36,.56)
      if(j===12)continue
      west.box(k*(u+1.25),16.35,.3,1.89,.13,.64,stone)
      if(k>0)west.box(k*(u+1.25),16.37,.23,.55,3.17,.36,clinker)
      for(let h=0;h<4;h++){
        west.box(k*(u+1.25),h*3.95+(h%2===1?.5:3.05),.225,1.87,.82,.38,clinker)
        west.box(k*(u+1.25),h*3.95+.53,.4,1.84,.072,.76,stone)
      }
    }
    for(let j=0;j<5;j++)panel(3.12,j*3.95,.52,30.25,.58,1.16)
    // Blue-grey glass projects beyond the black door bank. Shared camera
    // reflection lies behind the metal stiles and their open vent panels.
    west.face(screenX,.08,.085,10.18,19.45,'glass',8,3)
    for(let i=0;i<=9;i++){
      const u=screenX+(i-4.5)*1.13
      west.box(u,.05,.155,.068,19.55,.17,steel)
      if(i>0&&i<9)west.box(u,1.04,.22,.039,.76,.095,'#bec3bd')
    }
    for(let j=0;j<=12;j++)west.box(screenX,3.24+j*1.35,.164,10.23,.071,.179,steel)
    for(const [col,row] of [[1,4],[4,6],[7,2],[2,10],[8,8],[6,11]]){
      const u=screenX+(col-4)*1.13
      west.box(u,3.46+row*1.35,.34,1.07,1.01,.053,steel,-.34)
      west.box(u,3.5+row*1.35,.38,.99,.91,.055,'#57818c',-.34)
    }
    west.box(screenX,1.5,.196,10.13,.075,.036,'#3b91ac')
    // Red projection on the pond side, attached at one end only. Keep
    // the passage beside it clear all the way up, including the parapet.
    const wing=[73.7,mid,12.6,depth,0]
    block(...wing,true,12.52)
    box(73.7,1.98,mid,12.6,3.96,depth,steel)
    box(73.7,7.95,mid,12.6,7.98,depth,brick)
    rooftop(73.7,mid,12.6,depth,11.94,0,'plain')
    box(73.7,12.08,mid,12.14,.08,depth-.46,'#927569')
    for(const dir of [E,W,k<0?N:S]){
      const b=side(wing,dir),w=dir===W||dir===E?depth:12.6
      b.face(0,.18,.045,w-.06,3.74,'glass',1,6)
      b.box(0,3.79,.065,w,.18,.18,steel)
      b.face(0,3.97,.044,w-.02,7.96,'terracotta')
      for(let i=-2;i<=2;i++){
        const u=i*w/6
        b.face(u,5.63,.083,.79,4.64,'glass',2,1)
        b.box(u-.48,5.55,.138,.18,4.84,.31,brick)
      }
      for(let i=-3;i<=3;i++)b.box(i*(w-.22)/6,0,.079,.21,3.81,.22,stone)
    }
    fill(52,z,22,14,'#8daf56')
    fill(52,z,3.4,18,'#d3cfc3')
    // Extend the cross path to the dropped kerb without paving over the lane.
    const end=street-teachingHalf, start=x-1.7
    fill((start+end)/2,gate,end-start,4.04,'#b4b2a8')
    fill((start+end)/2,gate,end-start,3.66,'#d5cfc2')
    for(let u=start+2;u<end;u+=2)fill(u,gate,.1,3.66,'#bdb9af')
    for(const v of [-1,1])tree(52+v*7,z+v*3,6,k===1?'pink':'green')
    fill(18.8,z,6.87,54,'#c2bfba')
    fill(17.51,z-17.06*k,9.21,8.56,'#cec1a9')
  }
  // Gallery. The west face is a folded ceramic screen, only its lower half
  // flares. Eight slit windows on the opposite side face the pond.
  const bridge=[30.71,-160,13.78,26.44,0],rise=4.91
  overpass(30.71,-160,13.78,26.44,rise,13.98)
  overpass(30.71,-160,14.14,25.21,15.68,16.24)
  box(30.71,9.06,-160,13.78,8.3,26.44,'#5d4940')
  box(30.71,4.91,-160,13.72,.18,26.4,'#b5b2a9')
  for(const x of [26.7,35.6])for(const z of [-168.92,-151.08]){
    cyl(x,rise/2,z,.73,rise,'#dedbd1');block(x,z,1.46,1.46)
    cyl(x,14.58,z,.145,2.77,steel)
    for(let i=1;i<6;i++)cyl(x,i*.84,z,.738,.014,'#aaa59a')
  }
  const west=side(bridge,W),east=side(bridge,E)
  west.face(0,4.88,.026,26.48,8.31,'terracotta')
  for(let j=0;j<6;j++){
    const y=5.39+j*.54,v=.34-j*.038
    west.box(0,y,v,26.43,.54,.13,'#bf5129',-.31)
    west.box(0,y-.014,v+.032,26.47,.063,.258,'#a23d21')
    west.box(0,y+.054,v+.114,26.46,.025,.074,'#d26e44')
  }
  west.box(0,4.87,.23,26.47,.53,.45,clinker)
  for(let i=-11;i<=11;i++)west.box(i*1.14,5.42,.39, .012,3.13,.016,'#974425',-.087)
  east.face(0,4.97,.038,26.42,8.23,'terracotta')
  for(let h=0;h<2;h++){
    for(let i=0;i<8;i++){
      east.face((i-3.5)*2,5.54+h*3.62,.064,.84,2.48,'glass',1,1)
    }
    for(const i of [-1,1])east.face(i*10.66,5.5+h*3.62,.066,4.92,2.5,'glass',1,2)
  }
  box(30.71,13.25,-160,13.55,.1,26.41,'#c7a98b')
  for(const x of [23.99,37.4])box(x,13.58,-160,.32,.74,26.48,clinker)
  box(30.71,16.11,-160,14.14,.26,25.21,'#a2a7a4')
  for(let j=0;j<9;j++){
    const z=-172+j*3
    box(30.71,15.91,z,14,.15,.14,slate)
    // Nine rafters span eight bays. A ninth diagonal used to jut past
    // the end of both the lower chord and roof into the southern wing.
    if(j===8)break
    for(const x of [24.66,36.76]){
      bar([x,15.34,z],[x,15.91,z+1.5],.062,slate)
      bar([x,15.91,z+1.5],[x,15.34,z+3],.062,slate)
    }
  }
  for(const x of [24.66,36.76])box(x,15.34,-160,.12,.117,24.11,steel)
  fill(42,-160,73,20.57,'#919494')
  for(let j of [-1,1])fill(42,-160+j*6.36,73,6.22,'#c3a98c')
  for(let j of [-1,1])for(let i=0;i<10;i++){
    fill(32+i*4.57,-160+j*10.67,4.5,1.19,'#7e974c')
    bush(32+i*4.57,.47,-160+j*10.67,2.21,.432,.556,i%3?'#5b793d':'#708440')
  }
}

async function asset(data,name){
  const bytes=data[0]===0x1f
    ?await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    :data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)
  const {scene:model}=await new GLTFLoader().parseAsync(bytes,'')
  model.name=name
  model.traverse(o=>{
    if(!o.isMesh)return
    o.castShadow=o.receiveShadow=true
    if(o.material.map)o.material.map.anisotropy=4
    if(o.material.name.startsWith('Low E glazing'))skyGlass(o.material)
  })
  scene.add(model)
  return model
}
function skyGlass(material){
  // View-dependent sky term for low-E panes without an extra reflection pass.
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      vec3 sky=mix(vec3(.033,.065,.058),vec3(.28,.49,.69),smoothstep(-.24,.55,reflected.y));
      outgoingLight=mix(outgoingLight,sky,.19+.38*edge);
      #include <opaque_fragment>`)
  }
}
// Chongzhi Hall. 71590147 f/l, 71507207 r and the north gate panorama.
function zhi(){
  const shell='#e6e5df', stile='#23333a', cap='#bec1bc'
  const west=local(35,-285,W)
  // The two end blocks stop at the edge of a real four-storey recess.
  function body(x0,x1,z0,z1,y0=0,y1=20.75,col=shell){
    box((x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,col)
    if(!y0)block((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,0,true,y1)
  }
  body(35.39,47,-310,-285)
  body(38.5,47,-285,-274)
  body(35,38.5,-285,-274,16.25)
  body(35,47,-274,-270)
  body(35.34,47,-270,-260)
  body(47,64,-310,-298)
  body(47,64,-272,-260)
  body(64,76,-310,-260)
  fill(55.5,-285,17,26,'#aaa99d')
  fill(55.5,-285,12,20,'#8ca364')
  tree(55.5,-285,6.5)
  // Glazed court, outer return and north elevation.
  for(const [x,z,a,len,n] of [[47,-285,E,26,9],[64,-285,W,26,9],
    [55.5,-298,S,17,6],[55.5,-272,N,17,6],[76,-285,E,49,15],[55.5,-310,N,40,12]]){
    const f=local(x,z,a)
    f.face(0,.36,.046,len,19.95,'school',5,n)
    for(let i=1;i<n;i++)f.box(len*(i/n-.5),.35,.067,.18,20,.29,shell)
  }
  // Return the pale square grid around the south corner, with a recessed
  // upper window band and the long horizontal ledge above the ground floor.
  const south=local(55.5,-260,S)
  south.face(0,.27,.045,39.7,20,'glass',5,12)
  for(let i=0;i<=12;i++)south.box(39.7*(i/12-.5),.12,.14,i===3?.85:.55,20.33,.59,shell)
  for(let i=0;i<=5;i++)south.box(0,Math.max(0,4.04*i-.33),.14,40.9,.79,.64,shell)
  south.box(4.96,4.14,.45,30.2,.57,.83,stone)
  for(let i=0;i<3;i++)south.box(-13.24,4.24+i*4.04,.09,.92,3.48,.27,'#394753')
  // A continuous shallow roof with a rectangular ridge loop. The glazed
  // central court stays open to the sky all the way to the paving.
  const roofLoop=(a,b,c,d,h)=>[[a,h,c],[b,h,c],[b,h,d],[a,h,d]]
  const outer=roofLoop(35.35,75.65,-309.65,-260.35,20.86)
  const ridge=roofLoop(41,70,-304,-266,22.03)
  const inner=roofLoop(46.66,64.34,-298.34,-271.66,20.86)
  const coords=[]
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    for(const [u,v] of [[outer,ridge],[ridge,inner]])
      coords.push(...u[i],...v[i],...u[j],...u[j],...v[i],...v[j])
    bar(ridge[i],ridge[j],.14,cap)
    bar(outer[i],ridge[i],.088,cap)
    bar(ridge[i],inner[i],.088,cap)
    for(const e of [outer,inner]){
      const a=e[i],b=e[j]
      box((a[0]+b[0])/2,21,(a[2]+b[2])/2,Math.abs(a[0]-b[0])+.34,.5,Math.abs(a[2]-b[2])+.34,shell)
    }
  }
  const roofGeo=new T.BufferGeometry()
  roofGeo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  roofGeo.computeVertexNormals()
  const roofMesh=new T.Mesh(roofGeo,new T.MeshLambertMaterial({color:'#818f9e'}))
  roofMesh.castShadow=roofMesh.receiveShadow=true;scene.add(roofMesh)

  // North portion of west frontage. Horizontal sun blades in front of
  // dark ribbon glass, a taller end pane and the solid overhanging pier.
  west.face(-12.5,.06,-.35,24.97,3.54,'glass',1,8)
  west.box(-12.5,3.58,-.2,25,.57,.44,shell)
  west.box(-3.22,4.15,-.2,6.44,12.1,.44,shell)
  west.face(-15.82,4.1,-.35,18.3,9.28,'glass',3,6)
  for(let i=0;i<10;i++)west.box(-15.75,4.18+i*.77,.078,18.46,.42,.88,shell)
  for(const u of [-24.8,-6.58])west.box(u,4,-.16,.44,9.56,.48,shell)
  west.face(-7.93,16.25,-.34,15.8,3.89,'school',1,4)
  west.face(-11.12,13.39,-.34,9.37,2.86,'school',1,3)
  west.box(-22.60,13.28,-.18,4.8,7.19,.48,shell)
  west.box(-12.5,20,-.2,25,.75,.46,shell)
  west.face(-18.04,13.39,-.1,4.32,6.69,'glass',2,1)
  west.box(-18.04,20,.19,5.32,.33,.68,shell)
  west.face(5.5,16.43,.045,10.92,3.83,'school',1,3)
  // The lower lobby turns the corner under a suspended stone wall.
  wall(36.95,-284.95,S,3.02,.08,3.46,'glass',1,1)
  // Three tall stacks of dark paired windows with inset vents to the south.
  west.box(24.78,0,-.17,.44,20.75,.39,shell)
  for(let i=0;i<=3;i++)west.box(15+i*3.2,0,-.18,.54,20.75,.44,shell)
  for(let j=0;j<=5;j++)west.box(19.98,Math.max(0,j*4.08-.43),-.18,10,.78,.45,shell)
  for(let i=0;i<3;i++)for(let j=0;j<5;j++){
    const u=16.6+3.2*i,y=.42+j*4.08
    west.box(u,y,-.31,2.85,3.25,.12,['#425d6e','#526c78','#405765','#314a54'][(i+2*j)%4])
    west.box(u,y,-.22,.079,3.28,.085,stile)
    west.box(u,y+2.22,-.22,2.81,.084,.093,stile)
    west.box(u-.71,y+2.29,-.23,1.3,.93,.075,'#313d3e')
    if(j<3)for(let t=0;t<5;t++)west.box(u-.71,y+2.34+t*.17,-.179,1.3,.045,.055,'#697274')
    if((i===1&&j===1)||(i===2&&j===2))west.box(u+.73,y+2.26,-.081,1.31,.94,.088,'#657d8c',-.28)
  }
  // Recessed atrium. Continuous glazing with a dark reflected base and
  // subtle differences between the ten curtain-wall bays.
  const ctx=canvas(512,768),sky=ctx.createLinearGradient(0,0,0,768)
  for(const [t,c] of [[0,'#52606a'],[.22,'#8fb4db'],[.60,'#78a4be'],[.82,'#627e89'],[1,'#26383f']])sky.addColorStop(t,c)
  ctx.fillStyle=sky;ctx.fillRect(0,0,512,768)
  // The lower panes reflect the pale frame and terracotta reveals of
  // Zhengxin across the plaza. Keep this faint under the sky reflection.
  ctx.fillStyle='#dbd6bc46';ctx.fillRect(0,488,512,204)
  for(let j=0;j<4;j++)for(let i=0;i<11;i++){
    ctx.fillStyle='#233b4869';ctx.fillRect(50*i-8,504+j*47,34,32)
    ctx.fillStyle='#a460433c';ctx.fillRect(50*i+18,504+j*47,8,32)
  }
  for(let i=0;i<24;i++){
    ctx.beginPath();ctx.arc(i*23,704+19*Math.sin(i*.58),12+12*Math.abs(Math.cos(i)),0,2*PI)
    ctx.fillStyle='#24382d5c';ctx.fill()
  }
  for(let i=0;i<10;i++){
    ctx.fillStyle=i%3===0?'#d5e9ed1b':'#172a3615'
    ctx.fillRect(i*51.2,0,51.2,768)
    for(let j=0;j<9;j++){
      ctx.fillStyle='#15263535';ctx.fillRect(i*51.2,j*85.3,51.2,5)
    }
  }
  const pane=new T.MeshStandardMaterial({map:texture(ctx),metalness:.18,roughness:.28})
  skyGlass(pane)
  const atrium=new T.Mesh(new T.PlaneGeometry(11,15.95),pane)
  atrium.position.set(38.46,8.275,-279.5);atrium.rotation.y=-W;atrium.receiveShadow=true
  scene.add(atrium)
  for(let i=0;i<=10;i++)west.box(i*1.1,.3,-3.414,.067,15.95,.105,stile)
  for(let j=0;j<=9;j++)west.box(5.5,3.11+j*1.45,-3.413,11,.058,.11,stile)
  for(const [i,j] of [[3,4],[5,4],[7,4],[5,7]]){
    west.box((i+.5)*1.1,3.19+(j-1)*1.45,-3.35,1.01,1.33,.081,'#465c6d',-.13)
  }
  for(let i=3;i<=7;i++){
    west.box(i*1.1,.31,-3.31,.102,2.83,.13,'#17252c')
    if(i!==5)west.box(i*1.1+.13,1.24,-3.19,.046,.78,.061,cap)
  }
  west.box(5.5,3.14,-3.3,4.52,.18,.14,stile)
  for(let i=0;i<11;i++)west.box(i*1.1,16.227,-1.75,.02,.032,3.5,'#757a79')
  for(let i=1;i<4;i++)west.box(5.5,16.225,-i*.88,11,.032,.028,'#757a79')
  // Limestone courses on the two otherwise unbroken walls of the portal.
  const blocks=canvas(512,256)
  blocks.fillStyle='#c9c9c3';blocks.fillRect(0,0,512,256)
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    blocks.fillStyle=['#e4e4dd','#e7e6df','#e8e7e1','#e6e5df'][(i+j*3+i*j)%4]
    blocks.fillRect(i*128+1,j*64+1,127,63)
  }
  const linen=texture(blocks),stoneMat=new T.MeshLambertMaterial({map:linen})
  for(const [x,z,w,bottom] of [[34.963,-288.22,6.44,3.58],[34.99,-272,4,.3]]){
    const g=new T.PlaneGeometry(w,16.25-bottom)
    for(let i=0;i<4;i++){
      const uv=g.attributes.uv
      uv.setXY(i,uv.getX(i)*w/4.8,uv.getY(i)*(16.25-bottom)/2.4)
    }
    const m=new T.Mesh(g,stoneMat)
    m.rotation.y=-W;m.position.set(x,(16.25+bottom)/2,z);m.receiveShadow=true;scene.add(m)
  }
  // A two-riser landing and the short side ramp running south.
  west.box(7.5,.005,.9,15,.145,.6,stone)
  west.box(7.5,.005,.3,15,.295,.6,shell)
  west.box(5.5,.005,-1.75,11,.295,3.5,stone)
  box(34.4,.115,-268.2,1.2,.067,3.62,stone,0,Math.atan(.3/3.6))
  for(const x of [33.84,34.95]){
    bar([x,1.13,-270],[x,.83,-266.4],.029,'#9ea4a3',true)
    for(let k=0;k<=6;k++)cyl(x,.715-k*.05,-270+k*.6,.022,.83,'#9da5a3')
    block(x,-268.2,.062,3.58)
  }
  // Lettering on the red plinth, right of the doors, visible in 71590147.
  west.box(12.8,.3,.34,3.66,.13,.44,'#8c1c32')
  const legend=canvas(896,192)
  legend.textBaseline='middle';legend.fillStyle='#efefeb'
  legend.font='bold 157px Arial';legend.fillText('CSer',8,111,368)
  legend.fillStyle='#ac1630';legend.font='bold 184px "Segoe UI Symbol"';legend.fillText('♥',382,108,181)
  legend.fillStyle='#f4f4ed';legend.font='bold 160px KaiTi,serif';legend.fillText('地大',565,115,312)
  const letters=new T.Mesh(new T.PlaneGeometry(3.52,.75),new T.MeshBasicMaterial({map:texture(legend),transparent:true,depthWrite:false}))
  letters.rotation.y=-W;letters.position.set(34.49,.709,-272.2);scene.add(letters)
  block(34.66,-272.2,.44,3.67)
  west.box(14.71,1.72,.05,.29,1.71,.093,'#91836a')
  for(const [i,ch] of [...'崇智楼'].entries())west.label(14.71,2.9-i*.38,.11,1.18,.3,ch,'#282c31')
}

async function north(){
  await asset(axisAsset,'崇实楼和崇慧楼东立面')
  for(const shape of axisPlan)block(...shape)
  await asset(northAsset,'正心楼、综合服务大厅与能源中心')
  for(const shape of northPlan)block(...shape)
  sign('4',-71.59,2.48,-258.19,.21,.29,0,'#323739','Arial')
  for(const [i,ch] of [...'号门'].entries())sign(ch,-71.59,2.17-i*.28,-258.19,.23,.26,0,'#323739','Microsoft YaHei')
  fill(-60,-285,14,24,'#95af64')
  tree(-60,-285,6.5)
  zhi()
  chongzhiAnnex(wall)

  // Chongyi Hall, 72430212/f+r. The south loggia is set behind a lower
  // louvred bay. The east side steps out towards the courts (71590131).
  {
    const shell='#e5e3d9',clayRed='#bf5d37',frame='#283337',blade='#e6dfca'
    const h=24.6,apron='#737779',front=local(0,-267.6)
    function mass(x1,x2,z1,z2,y1=0,y2=h,col=shell){
      const x=(x1+x2)*.5,z=(z1+z2)*.5
      box(x,(y1+y2)*.5,z,x2-x1,y2-y1,z2-z1,col)
      if(!y1)block(x,z,x2-x1,z2-z1,0,true,y2)
    }
    mass(110.5,161.5,-311,-299)
    mass(110.5,122.5,-299,-280)
    mass(149.5,161.5,-299,-280)
    mass(110.5,161.5,-280,-272.3)
    mass(110.5,119.1,-272.3,-267.6)
    mass(158.4,161.5,-272.3,-267.6)
    mass(119.1,158.4,-272.3,-267.6,16.25)
    fill(136,-289.5,27,19,'#b3ada0')
    // Six-storey ring. Narrow lights alternate with paired sashes in a
    // staggered pattern. The broad classroom windows have a red spandrel.
    const sheet=canvas(1024,1024)
    function rect(x,y,w,d,c){sheet.fillStyle=c;sheet.fillRect(x,y,w,d)}
    for(let j=0;j<4;j++)for(let i=0;i<8;i++){
      sheet.save();sheet.translate(128*i,256*j)
      rect(0,0,128,256,'#c7c7bf')
      for(let k=0;k<8;k++)for(let t=0;t<2;t++)
        rect(t*64,k*32,63.3,31.15,(k+2*i+t)%4?'#e5e3da':'#e1e0d9')
      const narrow=j<2&&(j===0?[4,5,6].includes(i):[2,3,6,7].includes(i))
      const w=narrow?40:j===2?103:84,x=(128-w)/2
      rect(x-3,22,w+6,218,'#aea89b')
      rect(x,24,w,212,frame)
      const pane=sheet.createLinearGradient(0,28,0,196)
      pane.addColorStop(0,'#475c69')
      pane.addColorStop(.35,['#89a5b6','#879ba8','#6e8d9f','#91a5ab'][(i+j)%4])
      pane.addColorStop(1,j===3?'#313f3b':'#4a606b')
      rect(x+3,29,w-6,164,pane)
      if((i+3*j)%7===2)rect(x+4,30,w-8,77,'#c9bdab9a')
      rect(x,62,w,5,frame);if(!narrow)rect(62,64,4,134,frame)
      rect(x,196,w,40,(i+j)%3?'#b76143':'#a05337')
      rect(x,196,w,3,'#834632')
      sheet.restore()
    }
    const coords=[],uv=[],idx=[]
    function elevation(x,z,a,w,y,rows,n,mode=0,detail=false){
      const b=local(x,z,a),pitch=w/n
      for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
        const k=coords.length/3,u=i*pitch-w*.5,v=y+4.05*j
        const [x0,z0]=b.at(u,.046),[x1,z1]=b.at(u+pitch,.046)
        coords.push(x0,v,z0,x1,v,z1,x1,v+4.05,z1,x0,v+4.05,z0)
        const s=(i%8)/8,t=1-(mode===2?2:mode===3&&j===0?3:(j+mode)%2)/4
        uv.push(s,t-.25,s+.125,t-.25,s+.125,t,s,t)
        idx.push(k,k+1,k+2,k,k+2,k+3)
        if(detail&&(i+5*j)%7===1){
          const [px,pz]=b.at(u+.57*pitch,.165)
          box(px,v+2.02,pz,.43,1.95,.064,'#4b646c',a+.55)
        }
      }
      if(detail){
        for(let i=0;i<=n;i++)b.box(i*pitch-w*.5,y,.078,.19,rows*4.05,.27,shell)
        for(let j=1;j<=rows;j++)b.box(0,y+j*4.05-.06,.08,w,.12,.24,shell)
      }
    }
    elevation(136,-267.6,S,49.3,16.25,2,24,0,true)
    elevation(114.85,-267.6,S,7.75,.05,4,4,3,true)
    elevation(110.5,-289.5,W,42,.05,6,14,2)
    elevation(136,-311,N,46,.05,6,18,2)
    elevation(161.5,-289.5,E,36.2,16.25,2,19,1)
    elevation(136,-280,N,26.9,.05,6,12)
    elevation(136,-299,S,26.9,.05,6,12)
    elevation(122.5,-289.5,E,18.95,.05,6,8)
    elevation(149.5,-289.5,W,18.95,.05,6,8)
    const panels=new T.BufferGeometry()
    panels.setAttribute('position',new T.Float32BufferAttribute(coords,3))
    panels.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    panels.setIndex(idx);panels.computeVertexNormals()
    const glazing=texture(sheet),skin=new T.Mesh(panels,new T.MeshStandardMaterial({map:glazing,roughness:.28,metalness:.055,emissiveMap:glazing,emissive:0x232c34}))
    skin.receiveShadow=true;scene.add(skin)
    // 71590131/f: lower panel wall projects under a continuous glazed storey.
    mass(161.5,162.69,-305.5,-267.3,0,12.64)
    {
      const east=local(162.69,-286.4,E)
      east.face(0,.08,.045,37.4,12.14,'red',3,12)
      for(let i=0;i<13;i++)east.box(i*3.11-18.66,0,.075,.24,12.4,.31,shell)
      wall(161.56,-287.65,E,37.6,12.65,3.57,'glass',1,11)
      wall(161.555,-306.52,E,1.98,.12,12.55,'glass',3,1)
      east.box(0,12.39,-.54,38.58,.33,1.48,stone)
    }
    // The low roof sits inside two separate upstands around the light well.
    for(const [x,z,w,d] of [[136,-305,51,12],[136,-273.8,51,12.4],[116.5,-289.5,12,19],[155.5,-289.5,12,19]]){
      box(x,h+.055,z,w,.11,d,'#939ca4')
    }
    for(const [w,d] of [[51,43.4],[27,19]]){
      for(const s of [-1,1]){
        const mid=w===51?-289.3:-289.5
        box(136,h+.34,mid+s*(d/2-.11),w,.68,.22,shell)
        box(136+s*(w/2-.11),h+.34,mid,.22,.68,d-.45,shell)
      }
    }
    for(const s of [-1,1])for(let i=0;i<4;i++){
      const x=136+s*(21.6-i*1.05)
      bar([x,h+.65,-273],[x,h+.65,-267.33],.19,'#b6bbb9',true)
      bar([x,h+.65,-267.33],[x,24.26,-267.33],.19,'#b6bbb9',true)
      bar([x,h+.65,-273],[x,h+.1,-273],.19,'#b6bbb9',true)
    }
    for(let i=0;i<4;i++)box(110.76+i*.77,12.54,-267.25,.26,25.08,.66,shell)
    // Deep orange sidewalls and a metal-panel soffit, with two glazed bays.
    for(const s of [-1,1]){
      const x=s<0?119.1:158.4
      const a=s<0?E:W
      const cheek=local(x,-269.95,a)
      cheek.box(0,.05,.065,4.7,16.18,.14,clayRed)
      for(let j=1;j<8;j++)cheek.box(0,.05+j*2.02,.143,4.68,.02,.02,'#cf835f')
      for(let j=-2;j<=2;j++)cheek.box(j*.91,.05,.146,.017,16.15,.019,'#cb7956')
    }
    for(let i=0;i<=28;i++)front.box(119.14+i*1.4,16.22,-2.35,.022,.04,4.65,'#716e64')
    for(let j=1;j<5;j++)front.box(138.75,16.218,-.94*j,39.22,.042,.021,'#716e64')
    wall(153.12,-272.24,S,10.21,.23,15.94,'glass',4,3)
    for(let j=0;j<7;j++)front.box(148.62+j*1.47,.19,-4.5,.13,15.99,.24,frame)
    const c=canvas(384,768),grad=c.createLinearGradient(0,0,0,768)
    for(const [t,col] of [[0,'#506266'],[.13,'#afbecf'],[.61,'#9eb7c8'],[.81,'#c0d1d8'],[.86,'#677c6a'],[1,'#25383d']])grad.addColorStop(t,col)
    c.fillStyle=grad;c.fillRect(0,0,384,768)
    for(let i=0;i<18;i++){
      c.fillStyle='#23442b58';c.beginPath();c.arc(i*23,663+Math.sin(i*4.2)*16,17+5*Math.cos(i),0,2*PI);c.fill()
    }
    c.fillStyle='#3b4c56';for(let i=0;i<=27;i++)c.fillRect(0,i*768/27,384,1.5)
    const glassMat=new T.MeshStandardMaterial({map:texture(c),metalness:.08,roughness:.25})
    skyGlass(glassMat)
    const foyer=new T.Mesh(new T.PlaneGeometry(9.88,15.92),glassMat)
    foyer.position.set(124.16,8.26,-272.245);foyer.receiveShadow=true;scene.add(foyer)
    const entry=local(125.2,-272.3)
    // Diagonal returns in the distinctive mullion pattern, visible above
    // the canopy. The aluminium lines are separate from the glass shader.
    for(let u of [-5.92,-5.0,-4.74,-4.48,-4.23,-2.87,-2.59,-1.31,-1.08,-.85,.14,.38,1.48,2.01,2.56,3.56])
      entry.box(u,3.24,.145,.071,12.96,.125,frame)
    for(let j=0;j<3;j++){
      const u=j*.165
      bar([122.61,13.47-u*1.5,-272.11],[123.87,15.38-u*1.5,-272.11],.091,frame)
      bar([124.38,13.81-u*1.5,-272.11],[125.57,11.65-u*1.5,-272.11],.091,frame)
      bar([120.92+u,5.72,-272.1],[122.38+u,3.24,-272.1],.091,frame)
    }
    for(let i=0;i<4;i++)entry.box((i-1.5)*1.03,.3,.128,1.01,2.9,.071,i===0?'#16242a':'#3d515b')
    for(let i=0;i<=4;i++)entry.box(i*1.03-2.06,.3,.207,.082,2.97,.089,frame)
    entry.box(0,3.23,.2,4.3,.1,.13,frame)
    for(const x of [-1.89,-.13,.13,1.88])entry.box(x,1.14,.315,.036,1.02,.077,'#bec8c8')
    for(const x of [-2.49,2.49]){
      entry.box(x,.3,.54,.43,1.44,.4,frame)
      entry.box(x,1.38,.75,.18,.24,.032,'#b9c1be')
    }
    entry.box(0,4.73,1.63,6.7,.088,3.22,'#9bb8b3')
    for(let i=-3;i<=3;i++)entry.box(i*1.073,4.59,1.67,.099,.145,3.25,'#596968')
    for(let j=0;j<4;j++)entry.box(0,4.58,.13+j*1.047,6.68,.12,.099,'#839493')
    for(let u of [-3.02,3.02])bar([125.2+u,5.57,-272.15],[125.2+u,4.78,-269.2],.048,'#70818a',true)
    // Two engraved upright plaques, rather than lettering across the glass.
    const plaque=canvas(256,512)
    plaque.fillStyle='#cabc8c';plaque.fillRect(0,0,256,512)
    plaque.fillStyle='#244770';plaque.beginPath();plaque.arc(128,46,25,0,PI*2);plaque.fill()
    plaque.fillStyle='#382e26';plaque.font='bold 41px Microsoft YaHei';plaque.textAlign='center'
    for(const [i,ch] of [...'地理与信息工程学院'].entries())plaque.fillText(ch,128,123+44*i,104)
    const tag=new T.Mesh(new T.PlaneGeometry(.43,2.28),new T.MeshLambertMaterial({map:texture(plaque)}))
    tag.rotation.y=PI/2;tag.position.set(119.319,3.29,-271.14);tag.receiveShadow=true;scene.add(tag)
    for(const z of [-271.14,-270.42])box(119.25,3.29,z,.069,2.29,.45,'#c1b98f')
    // Two five-course banks of limestone blades, wrapping the west return
    // and the 45-degree corner. The ground floor stays clear behind them.
    const outline=[[128.95,-272.3],[128.95,-265.43],[131.08,-263.3],[148.25,-263.3],[148.25,-272.3]]
    const shape=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)))
    const low=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:13.03,bevelEnabled:false}),new T.MeshLambertMaterial({color:'#39494c'}))
    low.rotation.x=-PI/2;low.position.y=.3;low.castShadow=low.receiveShadow=true;scene.add(low)
    block(139.53,-267.8,17.4,9,0,true,13.33)
    block(129.89,-268.91,1.88,6.78,0,true,13.33)
    block(130.1,-264.6,3.02,.79,PI/4)
    for(let i=0;i<outline.length-1;i++){
      const [x,z]=outline[i],[u,v]=outline[i+1],a=Math.atan2(v-z,u-x),w=Math.hypot(v-z,u-x)
      const b=local((x+u)/2,(z+v)/2,a),count=[2,1,5,2][i]
      b.face(0,.27,.048,w-.19,3.85,'glass',1,count)
      for(let j=0;j<=count;j++)b.box((j/count-.5)*w,.04,.068,(j===0||j===count) ? .42 : .69,4.18,.39,shell)
      for(let j=0;j<2*count;j++)b.box(w*((j+.5)/(2*count)-.5),4.11,.109,.21,8.26,.29,stone)
      for(const [bottom,height] of [[4.02,.8],[7.8,.93],[11.75,1.56]])b.box(0,bottom,.194,w+.39,height,.47,blade)
      for(const base of [4.86,8.79])for(let k=0;k<5;k++){
        const y=base+k*.636
        b.box(0,y,.22,w+.42,.34,.65,blade)
        b.box(0,y-.033,.231,w+.43,.062,.629,'#a89b80')
      }
      b.box(0,13.26,.113,w+.25,.089,.58,'#c0bcac')
      b.box(0,13.33,.076,w+.15,.38,.19,stone)
      b.box(0,13.71,.082,w+.15,.058,.229,shell)
    }
    box(138.66,13.418,-265.62,18.6,.157,4.02,'#859849')
    for(const s of [-1,1])box(138.69,13.54,-265.64+s*1.69,18.28,.15,.32,'#7d9344')
    // Landing, two shallow risers, and the inclined handrail to the west.
    box(124.55,.15,-267.54,10.9,.3,9.52,stone)
    for(let j=0;j<2;j++)box(124.55,.075*(j+1),-262.195-j*.39,10.9,.15*(j+1),.39,shell)
    box(118.175,.114,-264.15,1.85,.07,4.31,stone,0,Math.atan(.3/4.3))
    box(118.175,.15,-266.95,1.85,.3,1.30,stone)
    for(let x of [117.3,119.02]){
      bar([x,1.14,-266.29],[x,.84,-262],.028,'#9d9d91',true)
      for(let k=0;k<=12;k++)cyl(x,.42+k*.025,-262-k*4.29/12,.019,.84,'#a7aba5')
      block(x,-264.15,.07,4.29)
    }
    // Fire appliance hardstanding and access to the sports courts.
    fill(135.5,-260.45,55.7,16.2,'#d6d1bf')
    fill(141.34,-255.1,52.88,7.54,apron)
    fill(125,-253.18,16.5,20.46,apron)
    fill(166.87,-287.52,6.62,72.21,apron)
    fill(131.49,-246.54,9.7,15.2,apron,-.68)
    fill(112.52,-263.08,8.67,7.05,'#8aa058')
    fill(148.02,-260.51,30.05,3.18,'#789d4f')
    for(let i=0;i<15;i++)bush(133.24+1.85*i,.49,-261.12,1.19,.62,.91,'#6f913f')
    for(const x of [135.4,144.1,153.6,159.3])tree(x,-260.21,5.56)
    tree(112.75,-263.09,5.9)
    rock(111.4,.43,-260.33,.95,.65,.68,'#888171')
    rock(113.2,.35,-260.8,.89,.54,.71,'#a59d90')
    for(const s of [-1,1])box(141.4,.024,-255.1+s*2.79,49.95,.031,.15,'#f5cb75')
    box(116.47,.024,-255.1,.15,.034,5.66,'#f5cb75')
    box(150.94,.024,-255.11,30.89,.03,.16,'#f5cb75')
    for(let j=0;j<5;j++){
      const x=135.06+j*1.42,z=-248.68-j*.93
      bar([x-1.31,.031,z-1.95],[x,.031,z],.12,'#eeeae0')
      bar([x,.031,z],[x+2.46,.031,z+.37],.12,'#eeeae0')
    }
    const ink=canvas(1024,128)
    ink.font='bold 105px Microsoft YaHei';ink.textBaseline='middle';ink.textAlign='center'
    ink.fillStyle='#f1c763';ink.fillText('消防登高作业面',512,66,980)
    const marking=new T.Mesh(new T.PlaneGeometry(13.6,1.82),new T.MeshLambertMaterial({map:texture(ink),transparent:true,depthWrite:false}))
    marking.rotation.x=-PI/2;marking.position.set(125.6,.057,-255.13);marking.receiveShadow=true;scene.add(marking)
  }

  // Auxiliary plant at the edge of the academic district.
  wing(-116,-298,18,26,2,'dark',{top:'plant'})
  northwestGate()
}

import {chongshanApron} from './chongshan-apron.js'
async function west(){
  const model=await asset(chongshan,'崇善楼 · 环境学院')
  model.traverse(o=>{if(o.isMesh)o.material=new T.MeshLambertMaterial({vertexColors:true})})
  for(const shape of csPlan.solids)block(...shape)
  for(const [x,z,y] of csPlan.plants)bush(x,y+.48,z,1.38,.79,1.2,'#678c47')
  // Keep spontaneous vegetation out of the planted roof and internal lightwell.
  fill(-167,-114,71,43,'#cccac0',.26)
  fill(-177,-114,14,10,'#93ad62',.51)
  fill(-187,-89,14,11,'#cfcbbf',.508)
  chongshanApron(local)
  fill(-126,-100,21,20,'#d5d1c6',.508)
  fill(-143,-114,27,22,'#d4cfc3')
  const [x,z]=pt(-209.35,-103.958,.508,38,1)
  fill(x,z,11,13,'#d3cfc5',.508)

  for(const [u,v] of [[6,4],[13,4],[22,4],[29,4],[46,4],[52,4],[61,4],[70,4]]){
    const [x,z]=pt(-209.35,-103.958,.508,u,v)
    tree(x,z,5.3+u%4*.36)
  }
  research()
}

// Teaching & research blocks 5–7. Footprints follow the planning grid, with
// the court orientation, projecting volumes and recesses taken from 71507207/f.
function research(){
  function services(x,z,w,d,y,a=0){
    const b=local(x,z,a),cols=Math.floor((w-2)/6)
    b.box(0,y+.24,0,w-2,.49,1.32,'#8f989e')
    for(const s of [-1,1]){
      b.box(0,y+.81,s*.44,w-2,.19,.24,'#dae0df')
      for(let i=0;i<cols;i++){
        if((s+i+cols)%5===1)continue
        const u=(i-(cols-1)*.5)*5.77,v=s*d*.228
        b.box(u,y+.18,v,2.66,1.27,2.37,'#c8cecc')
        b.box(u,y+.61,v*.5,.86,.57,Math.abs(v),'#bdc3c5')
        for(const t of [-1,1]){
          const [X,Z]=b.at(u+t*.625,v)
          cyl(X,y+1.48,Z,.475,.12,'#586670')
        }
        if(i%2===0){
          b.box(u+1.97,y,v,.67,2.34,.82,'#e3e4e0')
          b.box(u+1.51,y+2.16,v,1.58,.64,.82,'#cfd4d5')
          b.box(u+.92,y+1.39,v,.47,.99,.82,'#b6bdbe')
        }
      }
    }
  }
  // Chongli. The tall square court rises above a dark two-storey skirt.
  // The back view of 71590134 looks at Chongxin's east lobby. The inscribed
  // boulder and the low returning wing therefore belong on the west forecourt.
  for(const z of [-216.5,-179.5]){
    wing(-124,z,47,14,4,'red',{y:8.2,h:16.8,ends:'grid',top:'plain'})
    wing(-124,z,47,14,2,'dark',{h:8.2,top:null,ends:'grid',detail:false})
    services(-124,z,47,14,25)
  }
  for(const u of [-141,-107]){
    wing(u,-198,13,23,4,'red',{y:8.2,h:16.8,ends:'grid',top:'plain'})
    if(u===-107)wing(u,-198,13,23,2,'dark',{h:8.2,ends:'grid',detail:false,top:null})
    services(u,-198,23,13,25,PI/2)
  }
  const front=local(-147.5,-198,W)
  front.box(0,0,-8.11,23,8.2,9.78,basalt)
  block(-139.39,-198,9.78,23,0,true,25)
  for(const [u,w] of [[-7.55,7.9],[10.15,2.7]]){
    front.box(u,0,-1.61,w,8.2,3.22,basalt)
    block(-145.89,-198+u,3.22,w,0,true,25)
  }
  for(const [u,w] of [[-14.55,21.9],[16.78,15.96]]){
    front.box(u,0,.09,w,8.2,.31,basalt)
    front.face(u,.18,.29,w-.54,7.84,'glass',2,Math.ceil(w/1.7))
    for(let j=-Math.floor(w/3.3);j<=Math.floor(w/3.3);j++)
      front.box(u+1.58*j,.08,.41,.61,8.12,.59,'#5d544e')
  }
  front.face(2.6,.11,-3.04,12.35,8.05,'entry',3,6)
  for(let j=-4;j<=4;j++)front.box(2.6+j*1.36,.11,-2.91,.09,8.02,.14,'#23313c')
  front.face(2.6,.68,-2.79,4.8,3.22,'entry',1,3)
  front.box(2.6,0,-1.09,12.42,.7,4.21,stone)
  for(let j=0;j<5;j++)front.box(2.6,0,1.19+j*.37,12.45,.14*(5-j),.379,'#c8c6c1')
  front.box(2.6,8.12,-1,12.42,.22,2.96,stone)
  for(const v of [-172.5,-223.5])for(let i=-6;i<=6;i++){
    const q=local(-124,v,v===-172.5?S:N)
    q.box(i*3.56,8.2,.181,.41,16.8,.38,white)
    q.box(i*3.56+.55,8.72,.21,.35,15.36,.22,'#4b6674')
  }
  const east=local(-100.5,-198,E)
  east.box(0,.01,.23,51,8.05,.53,basalt)
  east.face(0,.25,.54,50.45,7.66,'dark',2,26)
  east.face(0,.11,.62,6.71,8.02,'glass',2,3)
  for(const q of [east,front]){
    q.box(0,8.2,.28,51,16.82,.55,white)
    q.face(0,8.62,.59,46.95,15.72,'red',4,13)
    for(let j=-6;j<=6;j++){
      q.box(j*3.61-1.58,8.58,.71,.46,15.91,.26,white)
      q.box(j*3.61-1.08,8.72,.72,.35,15.36,.25,glass)
    }
  }
  // Rounded northwest corner of the annex. The axial walls share the arc endpoints.
  const cx=-154.94,cz=-180.2,R=7.48
  const hull=new T.Shape()
  hull.moveTo(cx,-cz+R);hull.absarc(cx,-cz,R,PI*.5,PI,false)
  hull.lineTo(cx-R,-cz-R);hull.lineTo(cx+R,-cz-R);hull.lineTo(cx+R,-cz+R);hull.closePath()
  const annex=new T.Mesh(new T.ExtrudeGeometry(hull,{depth:15.48,curveSegments:12,bevelEnabled:false}),new T.MeshStandardMaterial({color:'#655d55',roughness:.8}))
  annex.rotation.x=-PI/2;annex.receiveShadow=annex.castShadow=true
  annex.name='崇理楼 · 弧形裙楼';scene.add(annex)
  function darkBay(x,z,a,w,n){
    const t=local(x,z,a)
    t.face(0,.29,.085,w-.04,14.98,'glass',4,n)
    for(let j=0;j<=n;j++)t.box(w*(j/n-.5),.09,.127,.33,15.4,.24,basalt)
    for(let j=0;j<=4;j++)t.box(0,.08+3.76*j,.178,w+.06,.43,.19,'#686058')
  }
  for(let i=0;i<8;i++){
    const a=(i+.5)*PI/16
    darkBay(cx-R*Math.cos(a),cz-R*Math.sin(a),W+a,1.47,1)
  }
  darkBay(cx,cz+R,S,R*2,8);darkBay(cx-R,cz+R*.5,W,R,4)
  darkBay(cx+R*.5,cz-R,N,R,4)
  block(cx,cz+R*.5,R*2,R,0,true,15.5)
  block(cx+R*.5,cz-R*.5,R,R,0,true,15.5)
  for(let i=0;i<6;i++){
    const width=R*Math.sqrt(1-((i+.28)/6)**2)
    block(cx-width*.5,cz-R*(i+.5)/6,width,R/6)
  }
  fill(-155,-201,16,26,'#cecac2')
  fill(-156.7,-195.22,10.22,9.41,'#87a750')
  for(const s of [-1,1])box(-156.7,.085,-195.22+s*4.7,10.24,.17,.14,stone)
  for(let j=0;j<6;j++)bush(-152.9,.45,-198.9+j*1.53,1.16,.59,.94,j%2?'#577541':'#748533')
  tree(-153,-199.2,5.7)
  const outline=[[-1.17,0],[-1.21,.58],[-.81,1.03],[-.32,1.56],[.12,1.42],[.98,.95],[1.17,.55],[1.13,0]]
  const granite=new T.ExtrudeGeometry(new T.Shape(outline.map(p=>new T.Vector2(...p))),{depth:1.03,bevelSegments:2,bevelThickness:.14,bevelSize:.12})
  const grain=canvas(384)
  let r=86532
  const rnd=()=>((r=Math.imul(1664525,r)+1013904223>>>0)/4294967296)
  const data=grain.createImageData(384,384)
  for(let j=0;j<384;j++)for(let i=0;i<384;i++){
    const k=4*(j*384+i),u=i*.0491,v=j*.0491
    const fade=Math.sin(u+Math.sin(3*v+.7*Math.sin(u*5)))+Math.cos(3*u-v)
    const tint=14*fade+6*Math.sin(6*u+5*v+3*fade)+54*(rnd()-.5)+16*Math.sin(14*v+5*fade)
    data.data.set([177+tint,157+tint,147+tint,255],k)
  }
  grain.putImageData(data,0,0)
  const boulder=new T.Mesh(granite,new T.MeshStandardMaterial({map:texture(grain),roughness:.95}))
  boulder.name='材化学院 · 院石';boulder.rotation.y=-W;boulder.position.set(-157.2,.03,-194.2)
  boulder.castShadow=boulder.receiveShadow=true;scene.add(boulder)
  sign('材化学院',-158.403,.76,-194.2,1.46,.33,W,'#872c36')
  block(-157.72,-194.2,1.37,2.57)

  // Chongxin. Deep eastern lobby below the slit-windowed beam. The upper
  // side wings project beyond the recessed intermediate storey.
  for(const z of [-233,-189]){
    const north=z<-210
    wing(-254,z,60,14,3,'slim',{h:12.55,ends:'grid',top:null})
    wing(-253.8,z,56.9,11.2,1,'glass',{y:12.55,h:3.46,top:null})
    const high=wing(-256.7,z,54.6,14.4,2,'glass',{y:16.01,h:8.27,top:'plain'})
    const f=side(high,north?N:S)
    for(let j=-10;j<=10;j++)f.box(j*2.54,16.04,.18,.53,8.16,.53,'#93422d')
    for(let j=0;j<3;j++)f.box(0,16.01+j*3.67,.22,54.97,.94,.67,white)
    f.box(0,24.11,.22,55.01,.88,.76,white)
    for(const j of [-1,1])f.box(j*26.96,16.04,.34,.95,8.53,.49,white)
    if(!north){
      const lower=local(-254,-182)
      for(let i=-2;i<=2;i++){
        lower.face(i*10,.28,.69,9.43,7.48,'glass',2,4)
        lower.box(i*10,.17,.8,10.11,.53,1.06,clay)
        lower.box(i*10,7.76,.8,10.11,.51,1.06,clay)
        lower.box(i*10+4.78,.17,.8,.53,7.8,1.07,clay)
      }
    }
  }
  wing(-277.5,-211,13,30,6,'bay',{h:24.28,top:'plain'})
  wing(-238.2,-211,11.3,30,5,'glass',{h:23.96,top:'plain'})
  for(const z of [-232,-190])box(-251,25.64,z,5.46,2.68,4.82,'#888c8e')
  const e=local(-224,-211,E)
  // Glazed seam between the white return wall and the cantilevered upper bands.
  e.box(-5.62,13.25,-5.51,19.56,10.91,6.21,white)
  for(let j=0;j<2;j++){
    e.face(-5.62,14.25+j*4.06,-2.36,19.18,3.27,'glass',1,8)
    for(let i=-4;i<=4;i++)e.box(-5.62+i*2.14,14.25+j*4.06,-2.15,.48,3.27,.44,clay)
  }
  e.box(0,8.4,-4.22,33,4.55,8.82,white)
  e.box(-12.8,0,-4.22,5.8,8.4,8.54,white)
  e.box(12.52,0,-4.22,6.85,8.4,8.54,basalt)
  e.box(13.46,12.95,-4.3,6.61,11.28,8.59,white)
  for(const i of [10.94,13.54])for(let j=0;j<2;j++)
    e.face(i,14.31+j*4.19,.074,.5,2.64,'glass',1,1)
  for(let i=-6;i<7;i++)e.face(i*2.39,9.52,.253,.48,2.02,'glass',1,1)
  e.box(-.41,0,-5.76,19.01,8.41,5.88,glass)
  e.face(-.41,.11,-2.75,18.95,8.23,'entry',3,9)
  for(let i=-8;i<=8;i++)e.box(i*1.1-.41,.1,-2.61,.098,8.24,.23,'#233742')
  e.face(.04,.09,-2.47,6.52,3.14,'entry',1,4)
  for(let i=0;i<3;i++)e.box(-.36,0,.93-i*.39,19.4,.13*(i+1),.79,'#bcb9b1')
  e.box(-.36,0,-1.63,19.4,.39,2.83,stone)
  block(-228.22,-198.2,8.54,5.8,0,true,13)
  block(-228.22,-223.52,8.54,6.85,0,true,24.23)
  block(-229.76,-210.59,5.88,19.01,0,true,13)
  fill(-221.8,-211,5,50,'#d6d3ca')
  fill(-254,-211,24,27,'#8eab5c')
  fill(-124,-198,19,23,'#b4b0a7')
  for(const [x,z] of [[-254,-211],[-123,-198],[-214,-193],[-218,-230]])tree(x,z,6.5)
  // Chongyu: two courtyards are separated by a long elevated diagonal link, t34_5.
  function bands(x,z,w,d,y,h,n,a=0,collide=true){
    const body=wing(x,z,w,d,n,'bay',{y,h,a,ends:'grid',top:'plain',detail:false,collide})
    for(const dir of [S,N,E,W]){
      const b=side(body,dir),length=dir===S||dir===N?w:d
      for(let j=0;j<=n;j++)b.box(0,y+(h-1.31)*j/n,.14,length+.34,1.32,.38,white)
    }
    return body
  }
  bands(-257,-154,55,13,0,20.55,5)
  services(-257,-154,55,13,20.55)
  cyl(-234,21.16,-154,1.85,1.22,stone)
  sphere(-234,22.57,-154,1.93,1.96,1.93,'#eeeee6')
  bands(-264,-125.55,38,5.9,0,12.42,3)
  bands(-264,-112.65,38,5.9,4.14,8.28,2,0,false)
  wing(-264,-113.87,33,3.02,1,'glass',{h:4.14,top:null})
  for(let j=-4;j<=4;j++){
    box(-264+4.38*j,2.07,-110.24,.55,4.14,.55,j===4?clay:stone)
    block(-264+4.38*j,-110.24,.55,.55)
  }
  bands(-277.6,-119.1,10.8,7,0,12.42,3)
  bands(-251.82,-119.1,13.64,7,0,12.42,3)
  fill(-265,-119,43,25,'#c6c3bd')
  services(-266,-125.5,29,6,12.42)
  const x=-240.13,z=-133.58,len=Math.hypot(17.2,31.73),a=Math.atan2(-31.73,17.2)
  const link=local(x,z,a)
  link.box(0,4.21,0,len,8.37,6.96,glass)
  link.box(0,4.21,0,len,.58,7.54,white)
  for(const s of [-1,1]){
    const t=local(...pt(x,z,a,0,3.48*s),a+(s<0?PI:0))
    t.face(0,4.65,.06,len-.58,7.55,'glass',2,16)
    for(let j=0;j<3;j++)t.box(0,4.28+3.55*j,.28,len,1.31,.61,white)
    for(let i=-2;i<=2;i++){
      const [px,pz]=link.at(i*6.36,s*2.51)
      cyl(px,2.14,pz,.32,4.28,stone)
      block(px,pz,.65,.65)
    }
  }
  link.box(0,12.57,0,len,.14,6.96,roof)
  fill(x,z,32,6.7,'#c6c1b6',a)
  fill(-262,-101,39,5.9,'#cecabd')

}

// Jijin Garden, staff restaurant. West forecourt and splayed stair return
// from 71590148/r. A low landing combines the two unequal wings.
function staffDining(){
  const limestone='#dedbd0',stone='#bcb6aa',frame='#3a474e'
  fill(230.5,-50,48,42,'#d5d0c5')
  wing(233,-63,32,12,1,'dark',{h:5.2,top:null})
  const crown=wing(232.93,-63,32.14,12.8,1,'glass',{y:5.2,h:5.4,top:'plain'})
  for(const dir of [S,N,W,E]){
    const t=side(crown,dir),w=dir===S||dir===N?32.14:12.8
    for(const h of [5.2,9.54])t.box(0,h,.15,w+.46,1.04,.34,limestone)
    for(const i of [-1,1])t.box(i*(w/2-.46),5.21,.18,1.02,5.37,.31,limestone)
    const n=Math.round(w/1.17)
    for(let i=1;i<n;i++)t.box((i/n-.5)*w,6.26,.14,.059,3.32,.13,frame)
    t.box(0,7.77,.14,w-.5,.058,.13,frame)
  }
  box(217.31,5.21,-63,.92,.32,12.76,stone)
  // Exterior staircase tucked in front of the perforated screen, left of the doors.
  const t=local(214.6,-50,W)
  for(let i=-6;i<=6;i++)t.box(-12.98+i*.78,.04,-2.28,.24,5.25,.5,'#8a8171')
  for(let k=0;k<27;k++)t.box(-17.6+(k+.5)*.34,0,0,.34,(k+1)*.18,3.42,stone)
  for(const s of [-1,1]){
    for(let i=0;i<6;i++)t.box(-17.45+i*1.785,0,s*1.82,.19,1.15+i*.936,.18,limestone)
    const [x,z]=t.at(-13.01,s*1.82)
    box(x,2.98,z,10.75,1.17,.26,limestone,W,0,Math.atan2(4.86,9.18))
    block(x,z,.29,9.56)
  }
  // Raised terrace has a small overlook above the lobby roof.
  t.box(-.2,0,-5.74,16.3,4.77,9.1,'#7f7e77')
  t.box(-.2,4.54,-3.4,16.6,.32,10.88,stone)
  t.box(-.2,4.82,.18,16.6,.04,3.48,limestone)

  t.box(-.2,4.56,1.87,16.64,1.32,.34,limestone)
  t.box(0,4.86,-3.4,15.99,.08,9.99,'#c8bcb0')
  for(let i=0;i<=18;i++)t.box(i*.85-7.86,5.86,1.8,.05,.28,.051,'#8c8f8d')
  block(220.34,-50.2,9.1,16.3,0,true,5.86)
  for(const u of [-3.87,3.87]){
    t.face(u,.04,-1.07,7.37,4.22,'glass',2,4)
    for(let j=-3;j<=3;j++)t.box(u+j*1.04,.07,-.92,.091,4.2,.128,frame)
    t.box(u,3.05,-.94,7.48,.16,.19,frame)
    t.box(u,.03,-.92,7.43,.1,.16,'#a8a79d')
    for(const s of [-1,1])t.box(u+s*.16,.8,-.75,.041,1.27,.045,stone)
  }
  for(const u of [-7.8,0,7.8])t.box(u,0,-.99,.45,4.66,.61,'#71716d')
  // Darker south wing with the horizontal terracotta screen.
  const south=wing(231.4,-36.6,35,12.3,3,'dark',{h:12.86,top:'plain'})
  const front=side(south,W)
  front.box(0,3.94,.24,12.49,8.93,.62,limestone)
  front.box(3.27,4.83,.59,5.22,7.18,.11,'#492f29')
  for(let j=0;j<29;j++)front.box(3.27,4.91+j*.239,.76,5.31,.112,.33,'#98482f')
  for(let j=0;j<6;j++)for(let k=0;k<2;k++)
    front.face(-5.31+j*.905,5+k*3.69,.62,.43,2.74,'glass',1,1)
  const view=side(south,S)
  view.box(-3.11,4,.24,28.3,8.89,.51,limestone)
  view.face(-.84,8.07,.55,23.75,3.61,'glass',1,9)
  for(let j=0;j<26;j++)view.box(-12.4+j*.921,8.07,.66,.16,3.64,.28,frame)
  wing(244.6,-50,9,14.6,2,'red',{h:9.1,top:'plain',detail:false})
  fill(232.25,-50,14.9,13.5,'#959f65')
  tree(232.22,-49,5.86)
  for(let u of [-11.8,11.91]){
    t.box(u,0,3.01,6.83,.39,2.76,stone)
    for(let j=-2;j<=2;j++){
      const [x,z]=t.at(u+j*1.22,3.02)
      bush(x,.78,z,.74,.65,1.06,'#677941')
    }
  }
}


function life(){
  // The southern red portal and the west-side inclined glazing are different
  // elevations. The open theatre faces the library through an east-west passage.
  // 71507207/b, 71590144/f, 72430205/f,l,r, 72430206/f and t42_9.
  {
    const pearl='#eeeee9',chalk='#e1e0db',lead='#49565b',ink='#243842',tile='#66696a'
    const clayRed='#aa5843',oxide='#803429',bronze='#886844',mullion='#293c44'
    const mass=(x,z,w,d,y,h,color)=>{
      box(x,y+h/2,z,w,h,d,color)
      if(!y)block(x,z,w,d,0,true,h)
      return [x,z,w,d,0]
    }
    function ribbon(model,dir,u,w,y,h,n){
      const b=side(model,dir)
      b.box(u,y-.1,.052,w+.21,h+.21,.16,lead)
      b.face(u,y,.15,w,h,'glass',1,n)
      b.box(u,y+h,.19,w+.25,.099,.43,stone)
      for(let i=0;i<=n;i++)b.box(u+w*(i/n-.5),y,.19,.061,h,.11,mullion)
    }
    // Staggered vertical tile courses with alternating projecting panels.
    function relief(b,w,y,H){
      const count=Math.round(w/1.14),pitch=w/count
      for(let j=0;j<count;j++){
        const u=(j+.5-count/2)*pitch,wide=j%2
        const h=(wide?.52:.74)*H
        b.box(u,y,.059,pitch-.018,H,.132,wide?pearl:chalk)
        b.box(u,y+(wide?.31:.09)*H,.16,pitch-.024,h,.12,wide?'#e8e9e5':'#ecece9')
      }
    }
    // Auditorium. Tall rear stage house, lower main roof and a screened
    // service trench at the south edge. Avoid the earlier exposed solar array.
    const drum=mass(131,-11,30,45.6,6.28,13.08,pearl)
    const stage=mass(131,-24.32,30,18.96,19.36,4.64,pearl)
    block(131,-15.75,27.6,48.5,0,true,24.15)
    block(131,-23.79,29.86,20.02)
    box(131,3.14,-23.79,29.8,6.28,20.02,tile)
    for(const dir of [S,W,E,N]){
      const b=side(drum,dir)
      if(dir===S){
        ribbon(drum,S,0,24.76,8.37,1.28,8)
        relief(b,29.97,9.86,9.49)
        for(let j=-12;j<=12;j++)b.box(j*1.12,6.31,.016,.022,2.04,.045,'#c6c7c3')
      }else if(dir!==N)relief(b,45.57,6.42,12.91)
      b.box(0,19.33,.11,dir===E||dir===W?45.65:30.24,.11,.31,'#dadbd7')
    }
    for(const dir of [S,N,W,E])relief(side(stage,dir),dir===W||dir===E?18.91:29.93,19.41,4.61)
    const tiledRoof=(x,z,w,d,h)=>{
      box(x,h+.032,z,w,.064,d,'#e7e6de')
      for(let j=0;j<d/1.45;j++)box(x,h+.069,z-d/2+j*1.45,w,.013,.031,'#bfbfbb')
      for(let j=0;j<w/2.27;j++)box(x-w/2+j*2.27,h+.07,z,.03,.014,d,'#cbcbc7')
    }
    tiledRoof(131,-24.32,30,18.96,24)
    tiledRoof(131,-6.22,30,17.24,19.36)
    box(131,19.47,7.1,29.51,.18,9.2,'#8a8a82')
    for(const z of [2.6,11.63])box(131,20.04,z,30,.99,.29,pearl)
    for(const x of [116.16,145.84])box(x,20.04,7.13,.32,.99,9.23,pearl)
    for(let i=0;i<6;i++){
      const x=119.2+4.68*i
      box(x,20.04,5.5,3.63,.98,2.89,'#a5a7a4')
      for(let s of [-1,1])cyl(x+.85*s,20.57,5.5,.74,.11,'#656d70')
      box(x,19.98,7.71,1.42,.74,1.68,'#979b98')
    }
    box(131,19.95,9.09,26.38,.69,1.12,'#b5b9b6')

    // Mirror-tinted glass panes in the slanting walls, with one shared map.
    // End panels meet at each corner. The middle spans stop at the entrance jambs.
    const glassPts=[],glassUV=[]
    function pane(a,b,c,d,offset=0){
      glassPts.push(...a,...b,...c,...a,...c,...d)
      glassUV.push(offset,0,offset+.125,0,offset+.125,1,offset,0,offset+.125,1,offset,1)
    }
    function curtain(from,to,upFrom,upTo,n){
      const at=(u,v)=>[0,1].map(i=>
        T.MathUtils.lerp(T.MathUtils.lerp(from[i],to[i],u),T.MathUtils.lerp(upFrom[i],upTo[i],u),v))
      const xyz=(u,v)=>{const [x,z]=at(u,v);return [x,.45+5.85*v,z]}
      for(let j=0;j<=n;j++){
        const u=j/n,v=(j+1)/n
        bar(xyz(u,0),xyz(u,1),.099,ink)
        if(j<n)pane(xyz(u,0),xyz(v,0),xyz(v,1),xyz(u,1),j%8/8)
      }
      for(const v of [0,.34,.68,1])bar(xyz(0,v),xyz(1,v),.071,ink)
    }
    curtain([118.37,9.16],[126.27,9.16],[116.36,10.74],[126.27,10.74],11)
    curtain([135.73,9.16],[143.63,9.16],[135.73,10.74],[145.64,10.74],11)
    // Seen broadside across the grove in 71507207/b. A projecting glass
    // bay rises towards the south. It meets the recessed entry at a return.
    const westPane=(u,t)=>[115.86-1.14*t,.45+(8.08+4.53*u)*t,-13.78+22.94*u]
    for(let j=0;j<=20;j++){
      const u=j/20,v=(j+1)/20
      bar(westPane(u,0),westPane(u,1),.071,mullion)
      if(j%4===0){
        const fin=t=>{const [x,y,z]=westPane(u,t);return [x-.12,y,z]}
        bar(fin(0),fin(1),.206,bronze)
      }
      if(j<20)pane(westPane(u,0),westPane(v,0),westPane(v,1),westPane(u,1),j%8/8)
    }
    for(let j=0;j<=5;j++)bar(westPane(0,j/5),westPane(1,j/5),j===5?.165:.069,mullion)
    for(const u of [0,1]){
      const p=westPane(u,1),q=westPane(u,0)
      pane(q,p,[116.04,p[1],p[2]],[116.04,q[1],q[2]])
    }
    box(116.97,3.32,9.12,2.27,5.84,.111,ink)
    box(116.98,.22,-2.31,2.45,.44,23,slate)
    block(116.66,-2.31,1.71,22.94)
    const sill=new T.Mesh(new T.BoxGeometry(1.48,.145,23.39),new T.MeshStandardMaterial({color:pearl}))
    sill.position.set(115.31,10.89,-2.31)
    sill.rotation.x=-Math.atan2(4.53,22.94)
    sill.name='弘雅堂 · 西立面斜窗压顶'
    sill.castShadow=sill.receiveShadow=true;scene.add(sill)
    curtain([143.63,9.16],[143.63,-13.78],[145.64,10.74],[145.64,-13.78],20)
    const c=canvas(512,256)
    for(let i=0;i<8;i++){
      const g=c.createLinearGradient(0,0,0,256)
      g.addColorStop(0,'#23323c');g.addColorStop(.31,'#416376')
      g.addColorStop(.34,i%3?'#4b7f99':'#57889c')
      g.addColorStop(.7,'#30586a');g.addColorStop(1,'#294352')
      c.fillStyle=g;c.fillRect(i*64,0,64,256)
    }
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(glassPts,3))
    geom.setAttribute('uv',new T.Float32BufferAttribute(glassUV,2))
    geom.computeVertexNormals()
    const inclined=new T.Mesh(geom,new T.MeshStandardMaterial({map:texture(c),side:T.DoubleSide,roughness:.26,metalness:.27}))
    inclined.name='弘雅堂 · 转角斜幕墙';inclined.receiveShadow=true;scene.add(inclined)
    box(131,.212,-2.94,27.61,.424,24.32,slate)
    // Three risers and the recessed glass doors visible in 71590144/f.
    box(131,.225,10.22,30,.45,3.97,'#b4b1a7')
    for(let i=0;i<3;i++){
      const h=.15*(i+1)
      box(131,h/2,13.2-i*.4,30,h,.4,'#cfc9bd')
      box(131,h-.012,13.39-i*.4,30,.025,.045,'#e3dfd1')
    }
    const entry=local(131,10.1)
    entry.box(0,.45,-.5,9.45,5.85,1,ink)
    entry.face(0,.48,.008,8.17,3.85,'glass',1,4)
    entry.face(0,5.33,.013,9.4,.96,'glass',1,4)
    entry.box(0,4.34,.07,9.73,1.01,1.07,oxide)
    for(const s of [-1,1])entry.box(4.41*s,.45,-.21,.66,3.9,1.63,oxide)
    for(let i=-4;i<=4;i++)entry.box(i*1.02,.47,.082,.069,3.87,.097,mullion)
    for(let i=-2;i<=1;i++)for(const s of [-1,1])entry.box((i+.5)*2.04+s*.093,1.24,.175,.034,1.12,.07,'#aeb7b6')
    entry.box(0,3.12,.089,8.16,.084,.089,ink)
    for(let j=-22;j<=22;j++)entry.box(j*.212,4.37,.611,.022,.933,.022,'#692f29')
    for(const s of [-1,1])block(131+s*4.41,9.92,.66,1.63)
    block(131,9.36,8.18,1.53)
    for(let j=-6;j<=6;j++)cyl(131+j*2.05,6.261,11.16,.067,.035,'#9e9e97')
    fill(155.3,-20,22.3,51,'#b7aea2')
    fill(131,-13,36,57,'#bbb9b0')
    fill(130.7,20.66,31.46,14.78,'#c7c1b6')
    fill(131,20.8,9.9,14.93,'#ddcba6')
    for(const x of [121.67,140.33]){
      box(x,.115,21,4.23,.23,8.04,'#bbb7aa')
      box(x,.239,21,3.92,.061,7.75,'#6c8150')
      for(const s of [-1,1]){
        tree(x,21+s*2.53,6.33,'green',.25)
        for(let k=-2;k<=2;k++)bush(x+1.18*s,.52,21+k*1.31,.79,.51,.91,k%2?'#728044':'#83533c')
      }
      box(x,.402,24.94,3.96,.086,.46,'#ab8654')
      for(const s of [-1,1])box(x+1.78*s,.236,24.94,.36,.47,.52,stone)
      block(x,21,4.23,8.14)
    }
    for(let j=0;j<5;j++){
      const z=-13.3+j*4.58
      tree(110.97,z,4.85+.55*Math.sin(j*2.1))
    }

    // The short, ochre backstage wing sits against the NORTH wall of the hall.
    // Its blank middle plane and narrow punched windows form the right jamb
    // of the stage opening when looking south from the timber forecourt.
    const backstage=mass(131,-36.91,30,6.18,0,14.46,clayRed)
    box(131,2.21,-36.99,30.13,4.42,6.2,tile)
    box(115.938,9.064,-37.34,.145,8.21,5.18,chalk)
    for(const z of [-39.21,-37.88,-36.55,-35.22]){
      for(const y of [7.82,11.99])box(115.851,y,z,.058,2.01,.298,ink)
    }
    box(115.892,1.31,-34.98,.137,2.62,1.62,ink)
    const back=side(backstage,N)
    back.box(.8,5.23,.085,21.5,7.09,.23,pearl)
    for(const y of [5.27,9.22])for(let j=-4;j<=4;j++){
      back.face(.8+j*2.37,y,.225,.42,3.01,'glass',1,1)
      back.box(.8+j*2.37-.23,y,.26,.059,3.04,.16,slate)
    }
    for(let i=0;i<7;i++)back.face(-12+i*4.07,.63,.13,1.23,2.57,'glass',1,1)
    for(const h of [6.26,10.1])side(backstage,E).face(1.51,h,.051,.67,1.36,'glass',1,1)
    rooftop(131,-36.91,30,6.18,14.46,0,'plain')
    for(let j=-3;j<=3;j++){
      const x=131+j*3.94
      box(x,15.12,-37.4,2.84,1.13,2.19,'#acafac')
      cyl(x,15.72,-37.4,.81,.11,'#697171')
    }
    box(131,15.08,-35.37,27.06,.64,.79,'#9fa6aa')

    // Zhixing Centre: the upper floors turn around the court, with a clear
    // transverse passage below, a low connecting deck and a second, higher
    // enclosed level. The road side is supported on round white columns.
    const northWing=mass(158,-62.8,44,14.4,0,13.21,chalk)
    const eastBase=mass(172.25,-29.6,15.5,27.2,0,8.54,tile)
    const eastTop=mass(172.25,-35.8,15.5,39.6,8.54,4.67,pearl)
    box(158,2.24,-55.74,43.98,4.48,.44,tile)
    box(158,6.49,-55.72,43.98,4.01,.4,clayRed)
    for(let j=0;j<11;j++){
      const x=138.69+3.89*j
      for(const y of [.69,5.68]){
        box(x,y+1.21,-55.481,.97,2.55,.152,ink)
        wall(x,-55.395,0,.82,y,2.37,'glass',1,1)
        box(x,y+1.33,-55.33,.81,.058,.068,lead)
      }
    }
    for(let i=0;i<6;i++)side(eastBase,W).face(-11.88+i*1.92,.78,.075,.83,2.55,'glass',1,1)
    for(const [m,dir,u,w,y,h,n] of [
      [northWing,W,0,12.37,6.14,5.74,7],[northWing,N,0,39.6,8.79,2.54,18],
      [northWing,S,-1.3,39,9.81,2.16,17],[eastTop,E,2.31,32.2,9.86,1.88,16],
      [eastTop,W,2,31.3,9.82,1.96,15],[eastTop,S,0,12.2,9.77,2.02,6]
    ])ribbon(m,dir,u,w,y,h,n)
    const insideCourt=side(eastBase,W)
    insideCourt.box(4.42,4.27,.047,18.18,4.27,.17,pearl)
    insideCourt.face(4.42,5.67,.15,18.14,1.34,'glass',1,8)
    insideCourt.face(9.48,1,.084,7.52,3.22,'glass',1,4)
    const outside=side(eastBase,E)
    for(let i=0;i<6;i++)outside.face(-11.51+i*4.28,.73,.08,1.02,2.68,'glass',1,1)
    const tunnel=side(eastBase,N)
    for(let i=-2;i<=2;i++)tunnel.face(i*2.67,.67,.079,.81,2.36,'glass',1,1)
    tunnel.box(0,4.3,.034,15.41,4.21,.097,chalk)
    tunnel.face(-1.08,5.45,.108,11.2,1.71,'glass',1,6)
    outside.box(1.3,4.31,.077,24,4.21,.18,chalk)
    outside.face(4.22,5.61,.192,14.74,1.69,'glass',1,8)
    const redBand=side(northWing,E)
    redBand.box(-.07,4.52,.084,14.51,4.13,.31,clayRed)
    for(let i=-2;i<=2;i++)redBand.face(-.14+i*2.54,5.72,.28,.86,2,'glass',1,1)
    for(const x of [169.79,179.18]){
      cyl(x,4.27,-54.8,.416,8.54,pearl);block(x,-54.8,.84,.84)
    }
    box(167.41,4.08,-49.4,5.82,1.19,12.4,tile)
    for(const x of [164.62,170.16]){
      box(x,5.64,-49.4,.068,.066,12.39,'#8e978f')
      for(let j=0;j<=8;j++)box(x,5.13,-55.54+j*1.52,.051,1.01,.051,'#7f8d8a')
    }
    for(let j=-2;j<=2;j++)for(const x of [166.9,174.3,177.7]){
      const y=x===166.9?3.466:8.52
      cyl(x,y,-49.2+j*2.04,.113,.038,'#d7d5c7')
    }
    rooftop(158,-62.8,44,14.4,13.21,0,'plain')
    rooftop(172.25,-35.8,15.5,39.6,13.21,0,'plain')
    for(const [x,z,w,d] of [[158,-62.8,41.1,11.65],[172.24,-35.85,12.36,37.1]]){
      box(x,13.41,z,w,.112,d,'#86786a')
      for(let j=-1;j<=1;j++)box(x+(w>d?j*12.2:0),13.49,z+(w>d?0:j*11.4),w>d?10.4:9.34,.11,d>w?9.8:8.93,j?'#859248':'#96a151')
    }
    box(146.38,13.74,-62.37,14.66,.52,3.29,'#747a76')
    for(let j=0;j<5;j++)box(140.64+j*2.79,14.07,-62.37,2.31,.41,2.92,'#b7bbb2')
    box(172.5,13.89,-45.63,3.26,.74,7.82,'#858e8f')
    for(let i=-3;i<=3;i++)box(172.5,14.31,-45.63+i*1.04,3.12,.09,.99,'#526978')

    // Continue the brick return to the bridge abutment instead of exposing
    // the auditorium's white cladding at the landing.
    box(145.63,9.46,-30.76,1.42,10.02,6.13,clayRed)
    for(const h of [5.57,10.07])side([145.63,-30.76,1.42,6.13,0],E).face(-2.17,h,.04,.47,1.31,'glass',1,1)
    // Bonded charcoal slabs on window reveals and passage walls. One repeated
    // tile covers all faces, cut below the existing window planes.
    const stoneMap=canvas(512,256),cladPts=[],cladUV=[]
    stoneMap.fillStyle='#8b8985';stoneMap.fillRect(0,0,512,256)
    for(let row=0;row<4;row++)for(let col=-1;col<4;col++){
      const x=col*128+(row%2)*64
      stoneMap.fillStyle=['#646769','#67696a','#686a69','#616567','#646769'][(col+row*3+5)%5]
      stoneMap.fillRect(x,row*64,126.7,62.9)
      for(let j=1;j<63;j+=3){
        stoneMap.fillStyle=j%2?'#ffffff0d':'#1111151f';stoneMap.fillRect(x,row*64+j,126.5,1)
      }
    }
    function tilePanel(model,dir,v,w,h){
      const b=side(model,dir),[x,z]=b.at(-w/2,v),[u,q]=b.at(w/2,v)
      const A=[x,0,z],B=[u,0,q],C=[u,h,q],D=[x,h,z],a=w/5.12,t=h/2.56
      cladPts.push(...A,...B,...C,...A,...C,...D)
      cladUV.push(0,0,a,0,a,t,0,0,a,t,0,t)
    }
    tilePanel(northWing,S,.1,43.98,4.42)
    tilePanel(northWing,E,.04,14.39,4.52)
    tilePanel(backstage,N,.113,30,4.41)
    for(const dir of [E,W,N])tilePanel(eastBase,dir,.034,dir===N?15.49:27.19,4.26)
    for(const dir of [E,W])tilePanel([131,-23.79,29.8,20.02,0],dir,.031,19.97,6.25)
    const claddingGeom=new T.BufferGeometry()
    claddingGeom.setAttribute('position',new T.Float32BufferAttribute(cladPts,3))
    claddingGeom.setAttribute('uv',new T.Float32BufferAttribute(cladUV,2))
    claddingGeom.computeVertexNormals()
    const stoneMesh=new T.Mesh(claddingGeom,new T.MeshLambertMaterial({map:texture(stoneMap)}))
    stoneMesh.name='志行活动中心 · 错缝基座';stoneMesh.receiveShadow=true;scene.add(stoneMesh)

    // 72430205/f. Twenty bays, three glazing zones, overhead grilles and
    // occasional opening lights. Use a transparent middle register so the
    // opposite side actually reads through in the direction of the sky.
    const span=18.5,cx=155.25
    box(cx,7.14,-30.1,span,.32,3.52,lead)
    box(cx,11.63,-30.1,span,.21,3.52,lead)
    for(let j=0;j<=34;j++)box(146.24+j*.53,6.94,-30.1,.066,.088,3.31,slate)
    const clearGlass=new T.MeshStandardMaterial({color:'#6192aa',roughness:.15,transparent:true,opacity:.43,depthWrite:false,side:T.DoubleSide})
    overpass(cx,-30.1,18.45,3.46,7.13,11.54)
    overpass(172.25,-49.4,15.5,12.32,8.54,13.21)
    const skin=new T.PlaneGeometry(18.45,2.09)
    for(const z of [-31.79,-28.41]){
      const glassMiddle=new T.Mesh(skin,clearGlass)
      glassMiddle.name='露天剧场 · 玻璃天桥'
      glassMiddle.position.set(cx,9.22,z)
      scene.add(glassMiddle)
      box(cx,7.75,z,span,.92,.08,'#44647a')
      box(cx,10.9,z,span,1.28,.08,'#587b8e')
      for(const y of [7.3,8.18,10.26,11.5])box(cx,y,z,span,.078,.134,ink)
      for(let i=0;i<=20;i++)box(146.03+i*.922,9.42,z,.063,4.23,.116,ink)
      for(let i=0;i<4;i++)box(148.33+4.61*i,9.19,z,.931,.079,.12,ink)
    }
    for(const s of [-1,1]){
      box(cx,8.31,-30.1+s*1.31,18.39,.059,.076,lead)
      for(let j=0;j<=12;j++)box(146.22+j*1.5,7.8,-30.1+s*1.31,.043,1.02,.055,lead)
    }

    // Timber apron over a continuous hard base. Avoid a bright green
    // seam under the edge of the 32 mm decking at long viewing distances.
    fill(149.48,-47.7,29.96,15.4,'#876f5d')
    theatre()

    // Surface markings stay between the parking bays and the existing ring road.
    fill(175,-49.4,34,12.38,'#c4c2ba')
    fill(185.72,-43.05,11.82,51.28,'#b6b2a8')
    for(const z of [-36,-28,-21]){
      fill(183.06,z,5.24,6.68,'#71964f')
      tree(182.6,z,6.23)
      for(let i=-2;i<=2;i++)bush(184,.63,z+i*1.27,1.24,.67,1.09,i%2?'#6a913f':'#7b9c52')
    }
    fill(188.87,-43.55,2.62,60.71,'#975857')
    for(const x of [187.55,190.19])fill(x,-43.55,.122,60.74,'#e8e6da')
    fill(183.45,-62.8,5.52,14,'#848789')
    for(let i=0;i<=5;i++)fill(183.45,-69.5+i*2.63,5.44,.109,'#eeeae3')
    for(const z of [-54.8,-43.55]){
      fill(183.07,z,6.08,1.65,'#859b4a')
      for(let i=-2;i<=2;i++)bush(183.07+1.17*i,.44,z,.81,.54,.74,'#62833e')
    }
    for(const z of [-54.73,-53.5,-52.27]){
      sphere(185.6,.255,z,.28,.28,.28,'#c3c2b4')
      block(185.6,z,.52,.52)
    }
    fill(126.94,-60.35,15.84,7.3,'#879853')
    for(const x of [121.55,127.36,132.83])tree(x,-60.39,6.26)
  }

  staffDining()
  wing(285,-52,33,13.4,7,'dorm',{h:24,top:'solar'})

  const food=wing(0,120,42,43,3,'glass',{h:13.5})
  const f=side(food,N),buff='#bcb29a',ash='#9c9281',steel='#667379'
  // 71590161/f: separate the framed screen from the taller projecting fins.
  function lattice(left,right,sill,top){
    const w=right-left,h=top-sill,x=(left+right)/2
    const n=Math.round(w/.355),m=Math.round(h/.264)
    for(let i=0;i<=n;i++)f.box(left+i*w/n,sill,1.43,.062,h,.29,buff)
    for(let j=0;j<=m;j++)f.box(x,sill+j*h/m,1.54,w,.062,.47,'#d1c7af')
    f.box(x,top,1.39,w,.18,.69,stone)
  }
  lattice(-20.1,-12.56,4.73,12.32)
  lattice(-8.7,-4.5,4.48,13.45)
  lattice(-4.5,20.72,6.18,13.45)
  for(const u of [-20.54,-12.14])f.box(u,3.69,1.1,.92,9.95,1.51,buff)
  f.box(-16.32,12.36,1.12,8.77,1.3,1.48,buff)
  for(let i=-1;i<=1;i++)f.box(-10.4+i,3.66,1.29,.52,9.99,2.1,'#c7bca5')
  f.box(-12.65,3.68,1.24,16.72,1.06,1.21,buff)
  f.box(8.12,5.94,1.16,25.52,.26,1.08,buff)
  for(const u of [-20,-15.7,-11.4,-7.1,-3.4,3.6,9.1,14.55,20])f.box(u,0,1.04,.57,u<-4?3.75:5.98,.59,'#c9bba4')
  fill(0,91.6,47,13.9,'#c8c4b9')
  for(const z of [85.8,88.8])fill(0,z,47,.89,'#d6c9ac')
  f.box(6.75,0,3.23,19.7,.81,6.5,'#c6bda9')
  for(let i=0;i<5;i++){
    f.box(6.75,0,8.065-i*.37,19.71,(i+1)*.162,.37,'#d6cfc1')
    f.box(6.75,i*.162+.12,8.24-i*.37,19.72,.043,.045,'#9f9c92')
  }
  // The door is left of the stone coffee shop wall. Glazing continues above.
  for(let j=0;j<3;j++){
    const u=-1.6+j*1.89
    f.face(u,.84,1.43,1.84,2.94,'glass',1,1)
    f.box(u,.83,1.48,.064,2.95,.075,steel)
    for(const s of [-1,1])f.box(u+s*.125,1.57,1.55,.037,.72,.045,'#aeb7ba')
  }
  f.box(.29,3.8,1.46,6.61,.59,.33,buff)
  f.box(.29,4.43,2.16,6.61,.093,2.6,'#7896a0')
  for(let j=-3;j<=3;j++){
    f.box(.29+j,4.25,2.16,.072,.17,2.68,steel)
    const [x,z]=f.at(.29+j,3.41)
    bar([x,4.4,z],[x,5.61,z+1.99],.034,steel)
  }
  f.label(.29,4.05,1.65,2.71,.46,'聚英苑','#403b34')
  block(-.29,97.47,5.74,.89)
  f.box(10.1,3.92,1.34,13.04,.73,1.21,ash)
  for(let i=0;i<9;i++){
    const u=4.42+i*1.36
    f.box(u,.81,1.34,.76,3.15,1.22,ash)
    for(let j=1;j<11;j++)f.box(u,.81+j*.28,1.958,.765,.012,.015,'#b8b09f')
    if(i<8)f.face(u+.68,.84,1.64,.58,3.08,'glass',1,1)
  }
  diningRamp(fill)
  // Three blue parasols, stools and tables on the raised forecourt.
  const shades=[]
  for(const x of [-12.94,-9.7,-6.46]){
    const z=94.61
    cyl(x,1.99,z,.035,2.36,steel)
    cyl(x,1.57,z,.54,.072,'#7b7062')
    cyl(x,.89,z,.26,.16,steel)
    block(x,z,1.59,1.34)
    for(let i=0;i<8;i++){
      const a=i*PI/4,b=a+PI/4
      shades.push(x,3.44,z,x+1.15*Math.cos(b),3.08,z+1.15*Math.sin(b),x+1.15*Math.cos(a),3.08,z+1.15*Math.sin(a))
    }
    for(const s of [-1,1]){
      box(x+.84*s,1.25,z,.44,.066,.42,'#6d5c4f')
      box(x+1.04*s,1.48,z,.044,.5,.42,steel)
      for(const v of [-.15,.15])box(x+.84*s,1.03,z+v,.061,.44,.057,steel)
    }
  }
  const fabric=new T.BufferGeometry()
  fabric.setAttribute('position',new T.Float32BufferAttribute(shades,3))
  fabric.computeVertexNormals()
  const canopies=new T.Mesh(fabric,new T.MeshLambertMaterial({color:'#32587e',side:T.DoubleSide}))
  canopies.name='聚英苑露台遮阳伞';canopies.castShadow=true;scene.add(canopies)
  // Lower entrance. Its retaining walls line the corresponding terrain recess.
  box(7.85,-2.46,93.75,9.12,.12,9.5,'#88847a')
  for(let j=0;j<15;j++){
    const z=89.18+j*.36,h=2.46-(j+1)*.16
    box(7.85,h/2-2.46,z,8.98,h,.36,'#bcb7ac')
    box(7.85,-(j+1)*.16-.016,z+.17,8.98,.036,.028,'#827d75')
  }
  f.box(-7.85,-2.43,.065,9.16,2.51,.29,'#afa68f')
  f.face(-7.85,-2.37,.225,5.93,2.33,'glass',1,3)
  f.box(-7.85,-.12,.87,9.25,.28,1.56,ash)
  for(let i=-1;i<=1;i++){
    f.box(-7.85+i*1.96,-2.38,.27,.068,2.23,.07,'#324550')
    for(const s of [-1,1])f.box(-7.85+i*1.96+s*.115,-1.64,.33,.034,.64,.066,stone)
  }
  for(let i=0;i<6;i++)box(7.85,-2.397,94.55+i*.62,8.78,.009,.016,'#68655f')
  for(let i=0;i<8;i++)box(4.11+i*1.07,-2.397,96.34,.014,.009,3.74,'#68655f')
  for(const x of [3.26,12.44]){
    const h=x<4?1.13:.5
    box(x,(h-2.47)/2,93.75,.32,h+2.47,9.5,buff)
    block(x,93.75,.32,9.51)
    box(x,h+.61,93.75,.067,.078,9.5,steel)
    for(let i=0;i<=10;i++)box(x,h+.31,89+i*.94,.049,.62,.052,steel)
  }
  for(const x of [3.85,7.85,11.85]){
    bar([x,.91,89],[x,-1.49,94.4],.046,steel,true)
    for(let j=0;j<=5;j++)cyl(x,.41-j*.48,89+j*1.08,.041,1,steel)
    block(x,91.7,.096,5.4)
  }
  for(const dir of [W,E,S]){
    const b=side(food,dir)
    for(let i=-6;i<=6;i++)b.box(3*i,3.8,.48,.4,9.6,.85,stone)
    b.box(0,12.4,.39,42,1.1,1.1,white)
    b.box(0,6.1,.53,42,.74,1.1,stone)
  }
  // Recessed equipment screens and the paired roof stacks in t42_9.
  for(const x of [-.83,1.1]){
    box(x,15.1,103,.63,3.21,.77,buff)
    box(x,16.75,103,.74,.12,.89,slate)
  }
  for(let j=0;j<7;j++){
    box(17.5,13.82+j*.29,100.88,6.24,.14,.53,buff)
    box(14.59,13.82+j*.29,104,.46,.14,6.04,buff)
  }
  for(let i=0;i<4;i++){
    box(14.8+i*1.81,14.48,101.1,.13,1.89,.13,ash)
    box(14.7,14.48,101.3+i*1.85,.13,1.89,.13,ash)
  }
  for(let i=0;i<4;i++){
    box(-14+i*4.1,14.32,131,3.16,1.46,3.4,'#bfbdb3')
    for(const s of [-1,1])cyl(-14+i*4.1+.78*s,15.13,131,.69,.16,'#787b78')
  }
  for(const z of [112,118,124,134])box(0,13.97,z,34,.47,.65,'#bebeb7')
  for(const x of [-16.58,7.43,14.5])box(x,13.94,123,.59,.58,23.06,'#c0c0bb')

  // 72430207/f: the fins wrap the SAME north-east corner. Set the glazing
  // back from the colonnade and turn the white frame around the stair tower.
  const food2=wing(...hall,27,36,3,'glass',{a:swAngle,h:13.3,top:'plain'})
  const q=side(food2,N),end=side(food2,E),b2=local(...hall,swAngle)
  function pad(u,v,w,d,color){
    const [x,z]=b2.at(u,v)
    fill(x,z,w,d,color,.45)
  }
  function stop(u,v,w,d){
    const [x,z]=b2.at(u,v)
    block(x,z,w,d,.45)
  }
  pad(.1,-20.8,31.75,10.22,'#c4bbae')
  pad(15.83,-1.4,6.22,37.7,'#c3b8a4')
  pad(15.01,-19.04,7.43,11.65,'#c4bbae')
  b2.box(.55,0,-20.2,30.9,.6,4.4,'#bcb8af')
  for(let i=0;i<4;i++){
    b2.box(.55,0,-23.8+i*.4,30.9,.15*(i+1),.4,'#cdc9bf')
    b2.box(.55,.15*(i+1)-.047,-23.99+i*.4,30.93,.047,.036,'#888a88')
  }
  // Vertical fins, exposed returns and intermediate stair landings.
  b2.box(11.8,.6,-17.5,6.04,16.38,5.1,'#5e3631')
  stop(11.8,-17.5,6.04,5.1)
  for(let i=0;i<28;i++)q.box(-15.28+i*.246,.6,2.4,.078,16.93,.169,'#b55340')
  for(let i=0;i<24;i++)end.box(14.85+i*.241,.6,1.73,.078,16.93,.169,'#a74737')
  for(let j=0;j<=4;j++)b2.box(11.75,.65+j*4.17,-17.56,6.53,.24,5.44,'#985043')
  b2.box(11.73,17.53,-17.63,7.06,.19,5.93,'#a09789')
  b2.box(.85,12.85,-21.01,30.86,1.46,1.05,white)
  b2.box(15.77,12.85,-1.7,1.02,1.46,39.4,white)
  b2.box(7.84,4.32,-20.91,.94,8.53,1.19,white)
  b2.box(15.76,4.32,-11.76,1.04,8.53,.77,white)
  for(let i=0;i<18;i++)end.box(-16.89+i*1.51,4.48,1.6,.49,8.55,1.54,'#e0e1dc')
  for(const y of [5.09,9.16])end.face(-4.04,y,2.04,25.61,3.29,'glass',1,17)
  for(let i=0;i<6;i++)q.box(-6.8+i*1.11,4.48,1.22,.35,8.55,2.29,white)
  for(const y of [4.36,8.47,12.9]){
    q.box(2.85,y,1.63,22.91,.68,3.44,stone)
    end.box(-1.54,y,1.32,33.17,.62,2.95,stone)
  }
  for(let j=0;j<=6;j++){
    const u=-13.84+j*3.51
    b2.box(u,.6,-20.75,.51,3.76,.59,stone)
    stop(u,-20.75,.51,.59)
  }
  for(let j=0;j<7;j++){
    const v=-12.5+j*4.78
    b2.box(15.06,0,v,.76,4.36,.78,ash)
    stop(15.06,v,.76,.78)
    for(let k=0;k<8;k++)b2.box(15.07,.29+k*.51,v,.79,.049,.81,brick)
  }
  q.box(10.26,8.52,3.53,7.48,.62,3.54,white)
  for(const u of [6.76,13.76])q.box(u,9.14,4.87,.54,3.94,.72,white)
  q.box(10.26,12.92,4.25,7.56,.71,2.14,white)
  q.face(10.26,9.07,3.29,6.66,3.88,'glass',1,3)
  q.face(2.95,.65,.15,6.58,3.58,'glass',1,3)
  for(let j=-1;j<=1;j++)for(const s of [-1,1])q.box(2.95+j*2.19+s*.13,1.49,.23,.043,.84,.058,stone)
  q.label(2.88,4.69,3.38,3.29,.52,'汇萃园','#734739')
  b2.box(13.99,0,-16.44,3.91,.6,3.12,'#bcb8af')
  stop(14.86,-16.44,2.41,3.12)
  // South dining bays, including the curved glass corner facing the gate.
  for(let i=0;i<4;i++)b2.box(-9.83+i*4.81,14.05,-6.68,3.57,1.41,3.46,'#a9ada8')
  for(let j=0;j<3;j++)for(let i=0;i<6;i++)
    b2.box(-10+4*i,13.96,4.9+4.78*j,3.87,.16,4.63,'#537e82')
  for(let i=0;i<=15;i++){
    const a=i*PI/30
    const [x,z]=b2.at(4.5+9*Math.sin(a),16+9*Math.cos(a))
    const bay=local(x,z,swAngle-a)
    bay.box(0,0,-4.45,1.04,13.42,9,'#63818a')
    bay.box(0,0,.09,.124,13.58,.3,stone)
    for(const y of [0,4.3,8.69,13])bay.box(0,y,.04,1.1,.72,.68,white)
    bay.box(0,13.46,-4.51,1.01,.26,9.15,'#537e82')
    block(x,z,1.05,.72,swAngle-a)
  }
  b2.box(-4.48,0,21.48,18.06,13.5,7.12,stone)
  b2.face(-4.48,0,25.06,18,13.42,'glass',3,6)
  for(const y of [0,4.3,8.69,13])b2.box(-4.48,y,25.16,18.35,.72,.6,white)
  for(let j=0;j<=6;j++)b2.box(-13.43+j*3,0,25.17,.3,13.47,.51,stone)
  b2.box(-4.48,13.46,21.48,18.08,.26,7.14,'#537e82')
  b2.label(-4.48,4.65,25.48,4.16,.74,'汇萃园','#74332a')
  block(...b2.at(-4.48,21.48),18.06,7.8,swAngle,true,13.72)
  stop(7.28,20.52,5.5,5.2)
  southEntrance()
}

function southEntrance(){
  // Two quarter-arc canopies turn outwards, leaving an open central throat.
  for(const s of [-1,1]){
    for(let j=0;j<20;j++){
      const a=(j+.5)*1.36/20
      const [x,z]=sw(s*(6.7+15.5*Math.sin(a)),77+15.5*(1-Math.cos(a)))
      const rot=swAngle+s*a,b=local(x,z,rot)
      b.box(0,5.08,0,1.33,.53,5.12,stone)
      b.box(0,5.61,0,1.32,.24,5.29,white)
      for(const v of [-2.52,2.52]){
        b.box(0,4.58,v,1.27,.97,.24,'#f4f1e8')
        b.box(0,5.43,v,1.27,.065,.29,'#988f80')
      }
      if(j<3||j>16){
        b.box(0,0,0,1.28,5.1,5.08,white)
        b.box(0,.05,2.56,1.27,.45,.1,slate)
        block(x,z,1.25,5.12,rot,true,5.85)
      }else if(j%3===0){
        b.box(0,0,-.35,.74,5.12,2.96,'#8b4938')
        b.box(0,0,-.35,.87,.34,3.03,slate)
        block(x,z,.77,3,rot)
      }
    }
    const entry=local(...sw(s*7.9,77.1),swAngle+s*.09)
    entry.box(0,1.04,2.7,1.48,2.47,.16,basalt)
    entry.label(0,2.23,2.81,1.12,.63,'南门')
    entry.box(0,4.62,2.73,3.12,.93,.14,white)
  }
}

function dormitories(){
  const level=3.42,cream='#dcd4c4',iron='#46535a',screen='#953d31'
  const gables=[],railPos=[],railUV=[]
  // Balcony guards share one perforated material, including projected end balconies.
  function guard(b,u,v,y,w){
    const [x,z]=b.at(u-w/2,v),[xx,zz]=b.at(u+w/2,v)
    const A=[x,y,z],B=[xx,y,zz],C=[xx,y+1,zz],D=[x,y+1,z],r=Math.round(w/1.1)
    railPos.push(...A,...B,...C,...A,...C,...D)
    railUV.push(0,0,r,0,r,1,0,0,r,1,0,1)
    b.box(u,y+.98,v,w,.061,.071,iron)
  }
  // t54_8, t64_9 and t66_1 show a continuous equipment well, with higher
  // south-facing collector panels and a much darker north-facing roof pitch.
  function pitched(x,z,a,w,h){
    const b=local(x,z,a)
    b.box(0,h,0,w,.14,14.96,'#636465')
    for(const s of [-1,1]){
      const inner=s<0?2.45:.38,depth=7.55-inner
      const rise=s<0?1.16:2.02,pitch=s*Math.atan2(rise,depth)
      const v=s*(inner+7.55)/2,length=Math.hypot(depth,rise)
      b.box(0,h+rise/2+.15,v,w+.27,.2,length+.28,s>0?'#a7a8a2':'#51565b',pitch)
      b.box(0,h+.14,s*inner,w,rise,.16,'#6b6965')
      b.box(0,h+.06,s*7.55,w+.28,.23,.18,cream)
      for(const sign of [-1,1]){
        const u=sign*(w/2-.05)
        const p=b.at(u,s*inner),q=b.at(u,s*7.55)
        const A=[p[0],h+.13,p[1]],B=[p[0],h+rise+.2,p[1]],C=[q[0],h+.13,q[1]]
        if(sign===s)gables.push(...A,...B,...C)
        else gables.push(...A,...C,...B)
      }
      if(s<0)continue
      const cols=Math.round(w/5.7),cell=(w-.74)/cols
      for(let i=0;i<cols;i++){
        const u=(i+.5-cols/2)*cell
        b.box(u,h+rise/2+.37,v,cell-.12,.058,length-.47,i%3===0?'#455a72':'#405369',pitch)
      }
      for(let j=-1;j<=1;j++){
        const dz=j*depth*.23
        b.box(0,h+rise/2+.427-dz*rise/depth,v+dz,w-.74,.036,.062,'#9da5aa',pitch)
      }
    }
    b.box(0,h+.31,-1.05,w-.3,.14,.16,'#b9bbb9')
    for(let i=-2;i<=2;i++){
      const u=i*w*.151
      b.box(u,h+.16,-1.01,1.73,.99,1.63,'#b1afaa')
      b.box(u,h+1.15,-1.01,1.37,.05,1.32,'#686e72')
      b.box(u,h+.98,-1.01,1.87,.21,1.76,'#dbd9d1')
    }
  }
  function dorm(x,z,w=44,a=0,n=6){
    const body=[x,z,w,13,a],h=n*level
    const central=Math.abs(x)<155,corner=x>155&&x<225,flat=x>264
    const limestone=central?cream:flat?'#c5c4bb':x<0?'#afa295':'#aca298'
    fill(x,z,w+2,17.7,'#cec9ba',a)
    block(x,z,w,14.98,a,true,h)
    box(x,h/2,z,w,h,13,limestone,a)
    if(flat)rooftop(x,z,w,13,h,a,'plant')
    else pitched(x,z,a,w,h)
    for(const dir of [S,N]){
      const f=side(body,dir),bays=Math.round((w-1.14)/3.74),pitch=(w-1.14)/bays
      const vent=(dir===N?-1:1)*(w*.5-1.57)
      // Street-level glazing below the five inset accommodation storeys.
      f.face(0,.28,.05,w-1.14,level-.45,'glass',1,bays)
      f.face(0,level,.05,w-1.14,h-level,'balcony',n-1,bays)
      for(let j=0;j<=bays;j++){
        const u=(j-bays/2)*pitch
        f.box(u,0,.465,j%3===0?.35:.19,h,1.08,limestone)
        if(!(j%2)&&!central&&!flat&&j!==bays)
          f.box(u+.53,level,.18,.73,h-level,.34,'#914636')
      }
      for(let floor=1;floor<=n;floor++){
        const y=floor*level
        f.box(0,y-(floor===1?.46:.22),.52,w-.1,floor===1?.46:.22,1.22,limestone)
        if(floor<n)guard(f,0,.94,y,w-1.06)
      }
      f.box(vent,.24,1.03,2.45,h-.52,.12,'#34454e')
      for(let k=0;k<n*8;k++)f.box(vent,.44+k*.419,1.16,2.43,.107,.21,'#637175')
    }
    for(const dir of [E,W]){
      const end=side(body,dir),s=dir===E?1:-1
      const tint=central?'#dfd8c9':flat?'#b7b7af':'#837a73'
      end.box(0,.02,.07,14.98,h-.01,.44,tint)
      end.box(0,0,.34,15,.68,.18,slate)
      if(central){
        // 71590161/r,l: the stair end facing the dining plaza rises into
        // a square, recessed lattice panel above the four narrow windows.
        const crest=Math.abs(x)<85&&(x>0?dir===W:dir===E)&&z>65
        const windowTop=crest?h-2.63:h-.71
        // Four north-side slits; the stair grille wraps the opposite half.
        for(let i=0;i<4;i++){
          const u=s*(1.16+i*1.23)
          end.face(u,3.73,.35,.68,windowTop-3.73,'glass',n-1,1)
          for(let j=0;j<3;j++)end.face(u,.91+j*.86,.323,.62,.39,'glass',1,1)
        }
        if(crest){
          const mid=s*3.005,cy=h-.34
          end.box(mid,.68,.2,6.03,h+1.52,.24,'#cec6b5')
          end.box(mid,cy-1.56,.371,3.12,3.12,.096,'#f5f0d9')
          for(const d of [-1,1]){
            end.box(mid+d*1.52,cy-1.56,.444,.102,3.12,.078,basalt)
            end.box(mid,cy+d*1.52-.05,.444,3.12,.101,.078,basalt)
          }
          const cross=(u,y,U,Y)=>{
            const p=end.at(mid+u,.456),q=end.at(mid+U,.456)
            bar([p[0],cy+y,p[1]],[q[0],cy+Y,q[1]],.062,basalt)
          }
          for(const d of [-1,1])for(const k of [-1,1]){
            if(d===1)cross(d*.81,k*.81,-d*.81,k*.81)
            if(k===1)cross(d*.81,k*.81,d*.81,-k*.81)
            cross(d*1.5,0,0,1.5*k)
            cross(d*1.5,.72*k,.72*d,1.5*k)
            cross(d*1.5,1.48*k,.81*d,.81*k)
          }
        }
        const u=-s*2.95
        const raised=(x===-126&&dir===E)||(x===-59.5&&z===55&&dir===W)
        const floor=raised?1.8:0
        end.box(u,3.12+floor,.54,4.65,h-2.68-floor,.48,'#702f28')
        for(let i=-11;i<=11;i++)end.box(u+i*.202,3.12+floor,.92,.083,h-2.66-floor,.32,screen)
        end.face(u,.12+floor,.46,3.58,2.99,'glass',1,2)
        end.box(u,3+floor,.67,4.65,.15,1.02,cream)
        if(raised){
          end.box(u,floor,.51,.1,2.97,.1,iron)
          for(const k of [-1,1])end.box(u+k*.14,2.54,.58,.039,.82,.043,'#b9c3c5')
          end.box(u,1.8,.74,3.69,.058,.74,slate)
          end.box(u-2.12*s,0,.74,.43,4.86,.44,cream)
        }
      }else if(corner&&dir===W){
        for(let i=0;i<3;i++)end.face(-4.9+1.32*i,.82,.33,.69,h-1.49,'glass',n,1)
        end.face(2.08,.82,.32,3.74,h-1.63,'glass',n,1)
        for(let j=1;j<n;j++){
          const y=j*level
          end.box(2,y-.24,1.22,4.05,.24,2.19,stone)
          guard(end,2,2.21,y,3.98)
          for(const k of [-1,1])end.box(2+1.947*k,y,1.25,.096,.99,1.96,iron)
        }
        end.box(3.51,0,2.28,.35,h,.35,stone)
        const [px,pz]=end.at(3.51,2.28)
        block(px,pz,.35,.35,a)
      }else if(x>221&&x<264){
        end.face(-3.8,.7,.33,1.2,h-1.39,'glass',n,1)
        for(let j=0;j<n;j++)end.box(0,j*level,.31,14.96,.18,.07,'#736a65')
        end.box(4.01,.76,.39,1.72,h-.87,.35,brick)
      }else{
        end.face(2.15,.78,.33,1.72,h-1.43,'glass',n,1)
        if(flat)for(let j=0;j<4;j++)for(let i=0;i<4;i++)
          end.face(-5.1+i*1.26,1.52+j*1.06,.34,.68,.53,'glass',1,1)
        else{
          end.box(-2.93,.61,.44,4,h-.62,.48,brick)
          for(let j=-6;j<=6;j++)end.box(-2.93+.29*j,.62,.74,.088,h-.66,.19,clay)
        }
      }
    }
    if(!a&&central){
      const direction=Math.sign(x)
      fill(x+direction*(w/2+1.59),z,3.3,15.3,'#c3bcad')
      fill(x-direction*(w/2+1.59),z,3.3,15.3,'#c3bcad')

    }
    // Reserve the approach before random tree placement. Terminate short of the carriageway.
    const run=(x===117&&z===96)||z===-4?3.38:z===55?6.8:9.4
    const [px,pz]=pt(x,z,a,0,-6.5-run/2)
    fill(px,pz,7.65,run,'#ccc6b9',a)
    const b=side(body,N)
    b.box(0,0,.49,5.25,level,1.12,iron)
    b.face(0,.03,1.07,4.81,3.12,'glass',1,2)
    b.box(0,3.13,1.39,5.73,.29,2.85,stone)
  }
  // The western group steps back towards the angled boundary. Its east
  // ends remain aligned on the covered path next to the dining hall.
  dorm(-59.5,55);dorm(-59.5,90);dorm(-64,125,53)
  for(let j=0;j<3;j++)dorm(59.5,55+40*j)
  dorm(117,96,51);dorm(117,136,51)
  dorm(-126,51.4,45,.23);dorm(-141,96,51,.38)
  for(const spec of westDorms)dorm(...spec)
  for(let z of [-4,34,67])dorm(235,z,38)
  for(let z of [-4,34])dorm(286,z,32,0,7)
  dorm(177,67,43)
  dorm(201,15,30,-.78);dorm(173,42,30,-.78)
  // Low covered walks are visible between wings in t39_8 and t42_9.
  // Stop each span at the wing instead of covering the dormitory windows.
  function walk(x,z0,z1){
    const d=z1-z0,z=(z0+z1)/2,bays=Math.ceil(d/4.6)
    fill(x,z,5.8,d,'#cac6bb')
    box(x,3.28,z,4.78,.22,d,'#ccccc6')
    for(const s of [-1,1]){
      box(x+2.24*s,3.39,z,.13,.29,d,'#e4e1d9')
      box(x+1.93*s,3.08,z,.23,.28,d,'#958e81')
    }
    for(let i=0;i<=bays;i++){
      const v=z0+.52+(d-1.04)*i/bays
      box(x,3.43,v,4.48,.086,.092,'#aaa99f')
      for(const s of [-1,1]){
        const u=x+1.93*s
        box(u,1.48,v,.25,2.96,.25,'#a69c8b')
        block(u,v,.25,.25)
      }
    }
  }
  for(const s of [-1,1]){
    const stride=s<0?35:40
    for(let j=0;j<2;j++)walk(s*40.91,62.62+j*stride,47.38+(j+1)*stride)
  }
  walk(138.75,103.62,128.38)
  walk(250.6,3.62,26.38);walk(250.6,41.62,59.38)
  residenceEntry(fill,gables)
  for(const z of [92.1,94.04])gables.push(-26,0,z,-17.2,.81,z,-17.2,0,z)
  // Bake all roof closures and the open metal railings in two draw calls.
  function shell(coords,material,name,uv){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(coords,3))
    if(uv)geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geometry.computeVertexNormals()
    const mesh=new T.Mesh(geometry,material)
    mesh.name=name;mesh.receiveShadow=true;scene.add(mesh)
  }
  shell(gables,new T.MeshLambertMaterial({color:cream,side:T.DoubleSide}),'宿舍山墙与坡道侧壁')
  const guardMap=canvas(128,128)
  guardMap.fillStyle=iron
  for(let i=0;i<8;i++)guardMap.fillRect(16*i,0,i===0?5:2,128)
  guardMap.fillRect(0,113,128,4)
  guardMap.fillRect(0,0,128,6)
  shell(railPos,new T.MeshLambertMaterial({map:texture(guardMap),alphaTest:.22,transparent:true,side:T.DoubleSide}),'宿舍阳台栏杆',railUV)
}


function gym(){
  // 71590153/f and aerial t28_5. The open court screens extend above the deck.
  const x=261,z=-130,w=78,d=62,deck=15.6,rim=20.4
  const white='#f4f3ed',steel='#b7c5ca',dark='#425866'
  const base=wing(x,z,w-4,d-4,1,'glass',{h:4.5,top:null,collide:false})
  const shell=wing(x,z,w,d,3,'glass',{h:deck-4.5,y:4.5,top:null})
  block(x,z,w-4,d-4,0,true,rim)
  fill(x,z,94,76,'#d3d0c6')
  fill(207,z,4.6,87,'#f3e9d8')
  fill(207,z,4.15,87,'#b2594f')
  fill(211.84,z,5.02,23,'#c9c6b9')
  for(const v of [-173,-87])fill(209,v,11,3.1,'#d6d4ca')
  for(const s of [-1,1]){
    fill(215,z+s*20,8,23,'#91ab59')
    for(let j=0;j<6;j++)bush(217,.55,z+s*(10+j*3.9),1.45,.84,2.15,'#62804a')
  }
  for(const sx of [-1,1])for(const sz of [-1,1]){
    box(x+sx*w/2,2.25,z+sz*d/2,.78,4.5,.78,white)
    box(x+sx*(w/2-1),2.25,z+sz*(d/2-1),2,4.5,2,white)
  }
  // Each relief flares at its narrow waist. Reuse a mesh per bay width.
  for(const [dirs,n,width] of [[[W,E],9,d],[[N,S],12,w]]){
    const pitch=width/n,r=pitch/2,arc=new T.Shape()
    arc.moveTo(-r,0);arc.lineTo(-r+.38,0)
    arc.lineTo(-r+.38,.43)
    arc.bezierCurveTo(-r+.38,5.5,r-.38,5.5,r-.38,.43)
    arc.lineTo(r-.38,0);arc.lineTo(r,0);arc.lineTo(r,rim);arc.lineTo(r-.21,rim)
    arc.bezierCurveTo(r-.21,7.75,r-.52,4.98,0,4.98)
    arc.bezierCurveTo(-r+.52,4.98,-r+.21,7.75,-r+.21,rim)
    arc.lineTo(-r,rim);arc.closePath()
    // Slice the triangles on the fold, otherwise the long faces of an
    // extruded arch span the ridge and lose the faceted pier in grazing light.
    const form=new T.ExtrudeGeometry(arc,{depth:1,bevelEnabled:false,curveSegments:18})
    const source=form.attributes.position,vertices=[],ridge=4.58
    function fold(poly,level){
      if(level===3){
        for(let j=1;j+1<poly.length;j++)for(const p of [poly[0],poly[j],poly[j+1]]){
          const depth=.64+.19*Math.min(p.y/11,1)+Math.max(0,1-Math.abs(p.y-ridge)/(p.y<ridge?ridge:6.42))*(.13+Math.abs(p.x)/r*.86)
          vertices.push(p.x,p.y,p.z>.5?depth:-.045)
        }
        return
      }
      const dist=p=>level===0?p.x:p.y-(level===1?ridge:11)
      const front=[],back=[]
      for(let j=0;j<poly.length;j++){
        const p=poly[j],q=poly[(j+1)%poly.length],a=dist(p),b=dist(q)
        if(a>=0)front.push(p)
        if(a<=0)back.push(p)
        if(a*b<0){
          const k=p.clone().lerp(q,a/(a-b))
          front.push(k);back.push(k)
        }
      }
      if(front.length>=3)fold(front,level+1)
      if(back.length>=3&&poly.some(p=>dist(p)<0))fold(back,level+1)
    }
    for(let j=0;j<source.count;j+=3)fold([0,1,2].map(k=>new T.Vector3().fromBufferAttribute(source,j+k)),0)
    form.dispose()
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    geom.computeVertexNormals()
    const relief=new T.InstancedMesh(geom,new T.MeshLambertMaterial(),n*2)
    const mat=new T.Matrix4(),tone=new T.Color(white)
    let count=0
    for(const dir of dirs){
      const b=side(shell,dir)
      b.box(0,4.38,-.82,width,.31,2.46,steel)
      b.box(0,deck-.26,.27,width,.26,.62,steel)
      for(let i=0;i<n;i++){
        const u=(i+.5)*pitch-width/2,[px,pz]=b.at(u,0)
        relief.setMatrixAt(count,mat.makeRotationY(-dir).setPosition(px,0,pz))
        relief.setColorAt(count++,tone)
        // Keep the recessed threshold walkable between piers.
        const [cx,cz]=b.at(u-r,.1)
        block(cx,cz,.76,2.72,dir)
        b.box(u-r,0,-1,.72,4.47,2,white)
        for(let j=-6;j<=6;j++){
          const f=u+j*pitch/14,heavy=j%2===0
          b.box(f,4.67,.31,heavy?.115:.068,rim-4.67,.33,heavy?'#627885':'#485e6a')
          if(heavy){
            const phase=Math.sin((i*7+j)*.65)
            b.box(f,6.12+phase*.68,.51,.21,2.04,.22,'#96a6a9')
            b.box(f,10.38-phase*.55,.51,.21,2.93,.22,'#a4afb0')
            b.box(f,15.22+phase*.47,.51,.21,1.73,.22,'#818f95')
          }
        }
        for(const y of [7.86,11.56,14.94])b.box(u,y,.145,pitch-.44,.58,.15,'#a9afb0')
        for(const y of [5.91,6.98,9.46,10.61,13.55,17.9,20.21])b.box(u,y,.175,pitch-.42,.072,.145,dark)
      }
    }
    relief.castShadow=relief.receiveShadow=true
    scene.add(relief)
  }
  // 71590153/f: three dark bays, recessed doors in the returns, and a
  // vertical gate number on the right. The south pair is visible in 71590133/f.
  const ink='#273b44',frame='#465962'
  function glazedBay(b,u,p,y,passage){
    const width=p-.85,ht=4.25-y
    b.box(u,y,.135,width,ht,.18,ink)
    b.face(u,y+.045,.239,width-.06,ht-.09,'entry',1,3)
    for(let i=-4;i<=4;i++)b.box(u+i*width/8,y,.273,.061,ht,.089,frame)
    for(const level of [y+.08,y+2.48,3.58])b.box(u,level,.277,width,.072,.083,frame)
    if(passage){
      for(let i=-3;i<=3;i+=2)for(const a of [-1,1]){
        const k=u+i*width/8+a*.083
        b.box(k,y+.62,.421,.032,1.27,.041,'#e0d8bb')
        for(const h of [.73,1.78])b.box(k,y+h,.365,.032,.034,.12,steel)
      }
      b.box(u,y,1.41,width-.47,.037,2.32,'#3e5567')
    }
    for(let i=-9;i<=9;i++)b.box(u+i*.292,4.245,1.1,.107,.12,1.9,'#495b62')
  }
  function number(b,u,y,n){
    const ctx=canvas(128,448)
    ctx.fillStyle='#222b2f';ctx.font='bold 108px Microsoft YaHei';ctx.textAlign='center'
    for(const [j,c] of [...(n+'号门')].entries())ctx.fillText(c,64,118+144*j)
    const [px,pz]=b.at(u,.015),[qx,qz]=b.at(u,1.015)
    const label=new T.Mesh(new T.PlaneGeometry(.191,.64),new T.MeshBasicMaterial({map:texture(ctx),alphaTest:.3}))
    label.rotation.y=Math.atan2(qx-px,qz-pz)
    label.position.set(px,y,pz);scene.add(label)
  }
  const west=side(base,W),south=side(base,S)
  for(const i of [-1,0,1])glazedBay(west,i*d/9,d/9,0,i===0)
  for(const s of [-1,1]){
    const jamb=local(223,z+s*(d/6-.36),s>0?N:S)
    jamb.box(0,0,.012,2,4.33,.027,white)
    jamb.box(0,0,.043,1.37,2.23,.071,'#616e73')
    for(const k of [-1,1]){
      jamb.box(k*.336,0,.086,.655,2.18,.038,'#b4c2c6')
      jamb.box(k*.074,1.03,.123,.1,.036,.051,frame)
    }
    if(s>0)number(local(223,z+d/6-.392,N),.84,1.96,'1')
  }
  for(const u of [-3.25,3.25])glazedBay(south,u,6.5,.42,u>0)
  number(local(267.135,-100,W),.54,2.21,'2')
  // Apron and three risers under the two southern arches.
  for(let i=0;i<3;i++){
    const reach=4.3-i*.35
    box(x,.07+i*.14,-101+reach/2,12.98,.14,reach,i%2?'#aaa9a0':'#c3c3bb')
    box(x,.129+i*.14,-101+reach,12.98,.024,.039,'#e4e4db')
  }
  fill(x,-90.1,18.3,13.7,'#bcbdb7')
  for(let i=-11;i<=11;i++)fill(x+i*.78,-90.1,.037,13.25,'#939795')
  for(const u of [255.2,261,266.8]){
    const v=-84.34
    block(u,v,1.54,.8)
    box(u,.382,v,1.54,.724,.8,'#604333')
    for(let i=-5;i<=5;i++)box(u+i*.135,.369,v,.116,.59,.824,'#995536')
    box(u,.723,v,1.59,.083,.866,'#68412f')
    box(u,.77,v,1.39,.029,.63,'#44362b')
    for(let i=-1;i<=1;i++)bush(u+i*.404,.953,v,.387,.352,.326,i?'#798842':'#8c984d')
  }
  for(const s of [-1,1]){
    fill(x+s*23,-94.9,27.4,4.4,'#829452')
    for(let j=0;j<15;j++)bush(x+s*(10.35+j*1.78),.47,-93.62,1.06,.57,.84,j%3?'#774442':'#70433a')
    box(x+s*23,.095,-92.67,27.4,.19,.14,'#c3c1bb')
  }

  // Three tennis courts. The court north of the trusses runs across the
  // building, while the two to the south sit side by side.
  box(243,deck+.04,z,41.96,.08,61.85,'#83b8a5')
  const cord=canvas(32)
  cord.fillStyle='#2e4349';cord.fillRect(0,0,5,32);cord.fillRect(0,0,32,5)
  const netMap=texture(cord)
  netMap.repeat.set(148,11)
  const net=new T.InstancedMesh(new T.PlaneGeometry(12,.9),new T.MeshLambertMaterial({map:netMap,alphaTest:.24,side:T.DoubleSide}),3)
  let court=0
  function tennis(cx,cz,a){
    const b=local(cx,cz,a),line='#eff1e3',y=deck+.09
    b.box(0,y,0,10.97,.04,23.77,'#599fc0')
    for(const s of [-1,1]){
      for(const u of [4.12,5.48])b.box(s*u,y+.045,0,.09,.04,23.8,line)
      b.box(0,y+.045,s*11.88,11,.04,.09,line)
      b.box(0,y+.045,s*6.4,8.28,.04,.09,line)
      b.box(s*6,y,0,.09,1.12,.09,dark)
    }
    b.box(0,y+.045,0,.09,.04,12.8,line)
    net.setMatrixAt(court++,new T.Matrix4().makeRotationY(-a).setPosition(cx,y+.56,cz))
    b.box(0,y+1,0,12,.05,.06,line)
  }
  tennis(241,-149.1,W)
  for(const cx of [232,250])tennis(cx,-116.9,S)
  scene.add(net)
  // Open web truss with alternating diagonals on both sides and top ties.
  const lo=deck+.15,hi=rim+.35
  for(let i=0;i<10;i++){
    const a=222+i*4.2,b=a+4.2
    for(const v of [-141,-135]){
      if(i===0)for(const h of [lo,hi])box(243,h,v,42.4,.33,.33,steel)
      bar([a,i%2?lo:hi,v],[b,i%2?hi:lo,v],.27,steel)
    }
    bar([a,hi,i%2?-141:-135],[b,hi,i%2?-135:-141],.19,steel)
    if(i%2===0)box(a,hi,-138,.21,.22,6.25,steel)
  }
  for(const v of [-141,-135])for(const u of [222,264])box(u,(lo+hi)/2,v,.34,hi-lo,.34,steel)
  box(264,hi,-138,.21,.22,6.25,steel)
  // Court fence against the service walkway. Keep the openings beside the truss.
  for(const [start,span] of [[-160,17.6],[-133.6,33.6]]){
    for(const h of [deck+.16,deck+2.61])box(259.86,h,start+span/2,.08,.08,span,steel)
    const count=Math.round(span/3.8)
    for(let j=0;j<=count;j++)box(259.86,deck+1.33,start+span*j/count,.087,2.66,.087,steel)
  }
  // Short east barrel roof and service strip. Follow the arc with each purlin.
  box(282,17.94,z,35.9,4.68,61.87,'#8c989d')
  const top=u=>20.48+2.08*(1-((u-282)/18)**2)
  for(let i=0;i<18;i++){
    const a=264+2*i,b=a+2
    const angle=Math.atan((top(b)-top(a))/2)
    box(a+1,(top(a)+top(b))/2,-135,2.05,.34,51.9,'#c9d0d3',0,0,angle)
    const dh=top(a+1)-20.28
    for(const edge of [-160.8,-109.2])box(a+1,20.28+dh/2,edge,2,dh,.21,'#babfc0')
    box(a+1,top(a+1)+.174,-135,.095,.07,51.9,'#929da2')
  }
  // Aerial t28_5: four upper runs, a maintenance gap and two lower
  // runs. Tilt each module south, following the barrel along its width.
  const slope=.35,dy=1.69*Math.sin(slope),dz=1.69*Math.cos(slope)
  for(const v of [-156,-148,-140,-132,-118,-112]){
    for(let i=0;i<16;i++){
      const u=267+i*2,h=top(u)+1.01,angle=Math.atan(-(u-282)*.0128)
      box(u,h,v,1.955,.097,3.67,'#364e6c',0,slope,angle)
      box(u,h+.061,v,1.964,.035,.043,'#a0b2c5',0,slope,angle)
      for(const s of [-1,1]){
        const height=h-s*dy-top(u)-.19
        box(u,top(u)+.19+height/2,v+s*dz,.071,height,.08,steel)
        box(u,h-s*dy-.072,v+s*dz,2.04,.074,.084,steel,0,0,angle)
      }
    }
  }
  for(const s of [-1,1]){
    box(282+s*17.72,20.91,-135,.21,.33,51.95,'#c6cccd')
    box(282,20.56,-104+s*4.79,36,.56,.22,stone)
  }
  // Fan housings are grouped on the southern service slab. Grille and
  // hub details use the common instanced cylinder and metal boxes.
  for(let i=0;i<7;i++)for(const v of [-106,-102]){
    const u=267+4.59*i
    box(u,20.99,v,3.76,1.42,2.82,'#deddd6')
    box(u,21.73,v,3.43,.09,2.17,'#8e989b')
    for(const q of [-.85,.85]){
      cyl(u+q,21.81,v,.748,.092,'#394b53')
      cyl(u+q,21.884,v,.179,.09,steel)
      for(let j=-1;j<=1;j++)box(u+q+j*.354,21.872,v,.039,.026,j?1.21:1.49,steel)
    }
    box(u,21.04,v+1.415,3.39,.87,.034,'#859092')
  }
  for(const v of [-154,-149,-126,-121,-116,-111]){
    box(262,16.35,v,3.6,1.5,3.9,'#adb4b4')
    box(262,17.17,v,3.21,.19,3.33,'#8c694c')
    for(const dz of [-.8,.8]){
      cyl(262,17.304,v+dz,.753,.11,'#68452f')
      cyl(262,17.37,v+dz,.628,.048,'#b67744')
    }
  }
}

export async function makeBuildings(){
  teaching()
  await north()
  await west()
  life()
  dormitories()
  gym()
  academicCourts()
  finishWalls()
}

// Gate posts, retractable fences and the lane island visible in 71590156 and 72430210.
function northwestGate(){
  const x=-264,z=-329
  for(const s of [-1,1]){
    for(const q of [6.17,8.8]){
      const u=x+s*q
      box(u,1.32,z,.74,2.64,.74,stone);box(u,2.8,z,.67,.28,.67,'#e8dfbe')
      box(u,2.98,z,.83,.09,.83,slate)
      block(u,z,.76,.76)
    }
    // The full perimeter continues from the outer pier of the side gate.
    for(const y of [.28,.82,1.64])box(x+s*5.26,y,z+.35,1.54,.06,.07,'#86959a')
    for(let i=0;i<10;i++)box(x+s*(4.58+.151*i),1,z+.35,.046,1.83,.075,'#aebfc5')
    block(x+s*5.26,z+.35,1.54,.14)
    for(const dist of [2,16,22]){
      const u=x+s*(dist===2?.32:4.72),v=z+dist
      for(const h of [.18,.84])box(u,h,v,.054,.045,4.7,'#e0e4db')
      for(let j=-6;j<=6;j++)box(u,.52,v+j*.37,.042,.69,.04,'#d1dad8')
      for(const k of [-1,1])box(u,.06,v+2.32*k,.35,.12,.27,'#d9a747')
      block(u,v,.07,4.7)
    }
  }
  for(const [i,c] of [...'西北门'].entries())sign(c,x-6.17,2.1-i*.35,z-.39,.32,.36,N,'#454846','Microsoft YaHei')
  box(x,.09,z+9,1.74,.18,7.9,'#848783')
  for(let i=0;i<17;i++)for(const s of [-1,1])box(x+s*.87,.1,z+5.29+i*.46,.05,.19,.46,i%2?'#383734':'#dfaa38')
  const a=z+9.2
  for(const [y,h,r,c] of [[.81,1.27,.87,'#98a2a4'],[2,1.17,.85,'#354b57'],[2.76,.35,.91,'#a8b1b0']])cyl(x,y,a,r,h,c)
  for(let i=0;i<8;i++)box(x+.85*Math.cos(i*PI/4),2,a+.85*Math.sin(i*PI/4),.051,1.24,.051,slate)
  box(x,3.64,a,1.94,1.42,.76,'#29323a')
  for(const s of [-1,1])sign('未来城校区',x,3.71,a+s*.39,1.77,.36,s===1?0:N,'#ed6444','Microsoft YaHei')
  block(x,z+9,1.74,7.9)
  fill(-285,-303,30,29,'#c7c6bb')
  for(let i=0;i<8;i++)bush(-272.5,.57,-297-i*1.17,1,.73,.89)
}
