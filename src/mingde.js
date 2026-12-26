import * as T from 'three'
import {relief} from './surfaces.js'
import {scene,box,cyl,block,glow,canvas,texture,leafPatch} from './world.js'

// 71464669 and 72430208. Keep the original bronze, its footing, and the
// east-west passage on axis. The ratio between the square lawn and plinth
// comes from the overhead view. Paver modules and kerb heights are estimates.
export function mingde(fill){
  const Z=-159
  const joints=canvas(512)
  let state=951
  const sample=()=>((state=Math.imul(state,1664525)+1013904223>>>0)>>>0)/4294967296
  joints.fillStyle='#a8a6a4';joints.fillRect(0,0,512,512)
  for(let j=0;j<16;j++)for(let i=-1;i<8;i++){
    const x=i*64+(j%2)*32,y=j*32,l=220+sample()*20
    joints.fillStyle='rgb('+l+','+l+','+l+')';joints.fillRect(x+1,y+1,63,31)
    joints.fillStyle='#ffffff77';joints.fillRect(x+1,y+1,63,1)
    for(let k=0;k<110;k++){
      joints.fillStyle=sample()>.5?'#55555523':'#fffee634'
      joints.fillRect(x+sample()*64,y+sample()*32,1.2,1.3)
    }
  }
  const pos=[],uv=[],idx=[],rgb=[]
  function panel(x,z,w,d,col,rotate=false){
    const k=pos.length/3,tint=new T.Color(col)
    for(const [s,t] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
      const a=x+s*w*.5,b=z+t*d*.5
      pos.push(a,.016,b+Z);rgb.push(tint.r,tint.g,tint.b)
      uv.push((rotate?b:a)/5.12,(rotate?-a:b)/5.12)
    }
    idx.push(k,k+1,k+2,k,k+2,k+3)
  }
  const ochre='#eed3ac',grey='#d6d9db',dark='#8a8d90'
  // Do not layer coplanar quads. Each ribbon ends at the adjoining stone.
  for(const s of [-1,1]){
    panel(0,s*6.06,12.48,.36,dark)
    panel(s*6.06,0,.36,11.76,dark)
    panel(0,s*7.12,12.48,1.76,grey)
    panel(s*7.12,0,1.76,16,grey,true)
    panel(0,s*8.21,16.84,.42,dark)
    panel(s*8.21,0,.42,16,dark)
    for(const j of [-1,1]){
      panel(4.21*j,s*11.96,8.42,7.08,j===s?ochre:grey,true)
      panel(14.21*s,4.21*j,11.58,8.42,j===s?grey:ochre)
      panel(12.21*s,11.96*j,7.58,7.08,grey,true)
    }
    for(let i=-2;i<=2;i++){
      cyl(s*8.21,.022,Z+3.65*i,.093,.015,'#676b6b')
      cyl(s*8.21,.033,Z+3.65*i,.064,.009,'#e7dfce')
    }
  }
  const geo=new T.BufferGeometry()
  for(const [key,values,n] of [['position',pos,3],['uv',uv,2],['color',rgb,3]])geo.setAttribute(key,new T.Float32BufferAttribute(values,n))
  geo.setIndex(idx);geo.computeVertexNormals()
  const paving=new T.Mesh(geo,new T.MeshStandardMaterial({map:texture(joints),normalMap:relief(joints.canvas),roughness:.74,vertexColors:true}))
  paving.receiveShadow=true;paving.name='明德广场 · 对缝石材及双色嵌带';scene.add(paving)
  fill(0,Z,11.89,11.89,'#819e45')
  for(const s of [-1,1]){
    box(0,.027,Z+5.81*s,11.76,.072,.14,'#858783')
    box(s*5.81,.027,Z,.14,.072,11.48,'#858783')
    for(const t of [-1,1]){
      const x=s*5.64,z=Z+t*5.62
      box(x,.084,z,.39,.168,.39,'#666861')
      box(x,1.61,z,.212,3.12,.212,'#34413e')
      box(x,3.19,z,.246,.05,.246,'#222f31')
      for(const side of [-1,1]){
        glow(x+side*.107,2.52,z,.012,.95,.074,'#ffde98')
        glow(x,2.52,z+side*.107,.074,.95,.012,'#ffde98')
      }
      block(x,z,.25,.25)
      cyl(s*3.79,.035,Z+t*3.79,.172,.076,'#3d4741')
      cyl(s*3.79,.08,Z+t*3.79,.117,.022,'#beb59a')
    }
  }
  // Close the ends of the two parterres. Raised edge and inset shrubs
  // stop short of the two lecture entrances and seating.
  for(const z of [-190,-129]){
    for(const s of [-1,1]){
      box(0,.092,z+s*13.42,11.26,.192,.16,'#bab3a5')
      for(let k=-7;k<=7;k++){
        const v=z+k*1.76
        box(s*5.5,.096,v,.27,.192,1.747,'#bbb6ad')
        box(s*5.5,.202,v,.289,.037,1.752,'#d5cbbc')
        leafPatch(s*(5.01+.06*sample()),.182,v,.42,.19+sample()*.09,1.18,k%2?'#607d37':'#6e883d',.09*sample())
      }
      for(const offset of [-13.65,-4.55,4.55,13.65]){
        const v=(z===-190?-198:-124)+offset
        if(s>0&&Math.abs(v-(z===-190?-182.94:-137.06))<5.4)continue
        if(s<0&&Math.abs(v-(z===-190?-194.3:-125.7))<7.7)continue
        box(14*s,.07,v,2.67,.15,5.57,'#b8ae98')
        box(14*s,.16,v,2.46,.057,5.32,'#5f5c43')
        for(let j=-2;j<=2;j++)for(const t of [-1,1])
          leafPatch(14*s+t*.54,.455+.043*sample(),v+j*1.02,.69,.35+.083*sample(),.91,j%2?'#576f32':'#5e7838',.27*sample())
        block(14*s,v,2.62,5.5)
      }
    }
  }
}
