import * as T from 'three'
import {scene,canvas,texture,PI,TAU,box,bar,cyl,pt,block} from './world.js'
import {bowl} from './bowl-plan.js'

const {west:W,east:E,north:N,south:S,x,z,floor:F}=bowl
const chalk='#fcf9ea',pole='#e2ebf1'
// Independent surface for the recessed portion. No second turf or campus
// plane at road elevation. Source photos show eight lanes and two run-outs.
export function athletics(){
  const w=E-W,d=S-N,ctx=canvas(2048,3072)
  ctx.setTransform(2048/w,0,0,3072/d,(x-W)*2048/w,(z-N)*3072/d)
  const fill=(u,v,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(u-w/2,v-h/2,w,h)}
  function stroke(width=.087,col=chalk){
    ctx.lineWidth=width;ctx.strokeStyle=col;ctx.stroke()
  }
  function line(u,v,a,b,width=.087,col){
    ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(a,b);stroke(width,col)
  }
  function circle(u,v,r,a=0,b=TAU,width=.087,col=chalk){
    ctx.beginPath();ctx.arc(u,v,r,a,b);stroke(width,col)
  }
  fill(0,0,128,180,'#479982')
  const half=31.75,outer=40.05,lane=1.18,inner=outer-8*lane
  const oval=r=>{
    ctx.beginPath();ctx.arc(0,-half,r,PI,TAU);ctx.arc(0,half,r,0,PI);ctx.closePath()
  }
  const red='#bf5049'
  oval(outer);ctx.fillStyle=red;ctx.fill()
  oval(inner);ctx.fillStyle='#529780';ctx.fill()
  fill(-outer+4*lane,half+7,8*lane,14,red)
  fill(outer-4*lane,-half-6.5,8*lane,13,red)
  for(let i=0;i<=8;i++){
    const r=outer-i*lane
    oval(r);stroke(i===0||i===8?.115:.064,'#efd8c8')
    for(const s of [-1,1]){
      line(s*r,-s*half,s*r,-s*(half+12.98),.061,'#efd8c8')
      if(i===8)continue
      const a=(7-i)*lane*PI/(r-lane*.5)
      line(s*r*Math.cos(a),s*(half+r*Math.sin(a)),s*(r-lane)*Math.cos(a),s*(half+(r-lane)*Math.sin(a)),.071)
      for(let k=1;k<=3;k++){
        const t=PI*k/4
        line(s*r*Math.cos(t),s*(half+r*Math.sin(t)),s*(r-.31)*Math.cos(t),s*(half+(r-.31)*Math.sin(t)),.08,'#ede0a7')
      }
    }
  }
  for(const s of [-1,1]){
    const u=s*(inner+lane*4),v=s*(half-2.1)
    line(s*inner,v,s*outer,v,.105)
    line(s*inner,v-s*1.66,s*outer,v-s*1.66,.08)
    ctx.save();ctx.translate(u,v-.83*s);if(s<0)ctx.rotate(PI)
    ctx.font='bold 1.05px Arial';ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.fillStyle=chalk
    for(let i=0;i<8;i++)ctx.fillText(i+1,(i-3.5)*lane,0)
    ctx.restore()
    // Dark throwing sectors at the north end and the red eastern run-up.
    ctx.beginPath()
    ctx.moveTo(s*6,-47);ctx.lineTo(s*23.7,-47);ctx.quadraticCurveTo(s*20,-53,s*14.85,-57.5)
    ctx.closePath();ctx.fillStyle='#2b7355';ctx.fill();stroke(.08)
    circle(s*14.85,-57.55,1,0,TAU,.2,'#ccccac')
    fill(42,-1,1.24,74,'#bc5246')
    for(const off of [-.62,.62])line(42+off,-38,42+off,36,.08)
    fill(42,-1+s*41,2.8,7.6,'#baa678')
    fill(42,-1+s*41,2.43,7.2,'#cdbd92')
    fill(42,-1+s*35,1.22,.2,chalk)
  }
  // The alternating panels run across, not along the pitch.
  const width=55.6,length=87,v=length/2,u=width/2
  for(let i=0;i<18;i++)fill(0,-v+(i+.5)*length/18,width,length/18+.08,i%2?'#297448':'#79a93e')
  ctx.beginPath();ctx.rect(-u,-v,width,length);stroke(.135)
  circle(0,0,7.48,0,TAU,.116);circle(0,0,.12,0,TAU,.19)
  line(-u,0,u,0,.113)
  for(const s of [-1,1]){
    const edge=s*v
    for(const [a,b] of [[16.4,13.5],[7.48,4.53]]){
      ctx.beginPath();ctx.moveTo(-a,edge);ctx.lineTo(-a,edge-s*b);ctx.lineTo(a,edge-s*b);ctx.lineTo(a,edge);stroke(.12)
    }
    circle(0,s*(v-9),.1,0,TAU,.16)
    const angle=Math.acos(4.5/7.48)
    circle(0,s*(v-9),7.48,-s*PI/2-angle,-s*PI/2+angle,.12)
    for(const t of [-1,1]){
      const a=Math.atan2(-s,-t)
      circle(t*u,edge,.86,a-PI/4,a+PI/4,.1)
    }
  }
  // Contact shading, pitch grain and scuff wear. Keep it deterministic so
  // re-export cannot change the rest of the campus planting.
  const data=ctx.getImageData(0,0,2048,3072),buf=data.data
  let seed=7187
  for(let j=0;j<3072;j++){
    const v=j*d/3072
    for(let i=0;i<2048;i++){
      const u=i*w/2048,k=(j*2048+i)*4
      seed=(Math.imul(1664525,seed)+1013904223)>>>0
      const shade=Math.min(w-u,v,d-v,u)
      const grain=((seed>>>24)-127)*.108+(i%3===0?1:-.5)
      const a=1-.35*Math.max(0,1-shade/1.25)**2
      for(let t=0;t<3;t++)buf[k+t]=a*buf[k+t]+grain
    }
  }
  ctx.putImageData(data,0,0)
  const map=texture(ctx)
  map.wrapS=map.wrapT=T.ClampToEdgeWrapping
  const field=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshStandardMaterial({map,roughness:.94}))
  field.rotation.x=-PI/2;field.position.set((W+E)/2,F,(S+N)/2)
  field.name='主运动场 · 跑道与草坪';field.receiveShadow=true;scene.add(field)
  goals(x,z,v,F)
  // Poles are rooted in planted terraces, above the track.
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const u=sx===-1?222.9:304.4,b=sz===-1?-326.97:-174.05
    // From the north wall the second ledge is F + 3 × 0.45. The broad
    // plinth bears on the lower ledge, with its inner edge keyed into the first.
    const bottom=sz<0?F+4*.45:0
    if(sz<0)box(u,F+.9,b,1.36,1.8,1.48,'#a9b6bb')
    cyl(u,bottom+10.4,b,.224,20.8,pole);cyl(u,bottom+.78,b,.377,1.56,'#8f999a')
    block(u,b,.68,.68)
    const a=Math.atan2(u-x,z-b)
    box(u,bottom+20.5,b,5.1,3.63,.28,'#6c777e',a)
    for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++){
      const [px,pz]=pt(u,b,a,i*.71,.21)
      box(px,bottom+20.5+j*.705,pz,.577,.56,.19,'#f2eeda',a)
    }
  }
}

export function goals(cx,cz,half,base=0){
  const cord=canvas(32)
  cord.fillStyle='#e9f3ea';cord.fillRect(0,0,3,32);cord.fillRect(0,0,32,3)
  const map=texture(cord)
  map.repeat.set(62,21)
  const net=new T.MeshLambertMaterial({map,alphaTest:.26,side:T.DoubleSide})
  for(const s of [-1,1]){
    const end=cz+s*half
    for(const t of [-1,1]){
      const px=cx+t*3.66
      cyl(px,base+1.22,end,.061,2.44,chalk)
      bar([px,base+2.44,end],[px,base+2.44,end+s*.75],.041,pole,true)
      bar([px,base+2.44,end+s*.75],[px,base+.045,end+s*1.68],.044,pole,true)
      box(px,base+.046,end+s*.84,.076,.092,1.68,pole)
      block(px,end+s*.84,.1,1.68)
      const side=new T.BufferGeometry()
      side.setAttribute('position',new T.Float32BufferAttribute([
        px,base+.045,end, px,base+.045,end+s*1.68,
        px,base+2.44,end+s*.75, px,base+2.44,end
      ],3))
      side.setAttribute('uv',new T.Float32BufferAttribute([0,0,1.68/7.32,0,.75/7.32,1,0,1],2))
      side.setIndex([0,1,2,0,2,3]);side.computeVertexNormals()
      const panel=new T.Mesh(side,net)
      panel.name='球门侧网';scene.add(panel)
    }
    bar([cx-3.66,base+2.44,end],[cx+3.66,base+2.44,end],.064,chalk,true)
    box(cx,base+.05,end+s*1.68,7.37,.09,.09,pole)
    block(cx,end+s*1.68,7.32,.1)
    const roof=new T.PlaneGeometry(7.32,.75)
    const uv=roof.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*.75/2.395)
    const cap=new T.Mesh(roof,net)
    cap.rotation.x=-PI/2;cap.position.set(cx,base+2.44,end+s*.375)
    cap.name='球门顶网';scene.add(cap)
    const mesh=new T.Mesh(new T.PlaneGeometry(7.32,Math.hypot(.93,2.395)),net)
    mesh.rotation.x=-s*Math.atan2(.93,2.395);mesh.position.set(cx,base+1.2425,end+s*1.215)
    mesh.name='球门网';scene.add(mesh)
  }
}
