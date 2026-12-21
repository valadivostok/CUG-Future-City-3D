import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {scene,block,PI,box,bar,cyl,sphere,glow,canvas,texture,sign} from './world.js'

// Keep the engraving and the granite grain together on one surface.
function granite(w,h,color,amount){
  const c=canvas(w,h)
  c.fillStyle=color
  c.fillRect(0,0,w,h)
  const data=c.getImageData(0,0,w,h)
  let seed=1291
  for(let i=0;i<data.data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const grain=amount*(seed/4294967296-.5)
    for(let j=0;j<3;j++)data.data[i+j]+=grain
  }
  c.putImageData(data,0,0)
  return c
}

function plaque(z,w,h,d,base,stone,lines,ink,cap=''){
  box(0,base+h/2,z,w,h,d,stone)
  const width=1536, height=Math.round(width*h/w)
  const c=granite(width,height,stone,61)
  c.textAlign='center';c.textBaseline='middle'
  const row=height/lines.length, size=Math.floor(Math.min(width*.85/lines[0].length,row*.72))
  c.font='bold '+size+'px STXingkai,华文行楷,KaiTi,STKaiti,serif'
  for(let i=0;i<lines.length;i++){
    const advance=width*(cap ? .83 : .71)/lines[i].length
    Array.from(lines[i]).forEach((char,j)=>{
      const x=width/2+(j-(lines[i].length-1)/2)*advance
      const y=row*(i+(cap ? .47 : .52))
      c.fillStyle='#fff7ddbb';c.fillText(char,x-2,y-2)
      c.fillStyle='#411e20';c.fillText(char,x+3,y+4)
      c.fillStyle=ink;c.fillText(char,x,y)
    })
  }
  if(cap){
    c.font='bold 39px Georgia,serif'
    c.fillText(cap,width/2,height*.796,width*.8)
  }
  const face=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map:texture(c)}))
  face.position.set(0,base+h/2,z-d/2-.009)
  face.rotation.y=PI
  face.receiveShadow=true
  scene.add(face)
}

// A shared limestone tile material covers both gate portals, including reveals.
function portals(){
  const tile=granite(512,256,'#e6e2da',13)
  tile.strokeStyle='#a6a099';tile.lineWidth=5;tile.strokeRect(0,0,512,256)
  tile.strokeStyle='#fff7eb';tile.lineWidth=1;tile.strokeRect(2,2,508,252)
  const panels=[]
  function stone(x,y,z,w,h,d){
    const g=new T.BoxGeometry(w,h,d)
    const uv=g.getAttribute('uv')
    for(let i=0;i<uv.count;i++){
      const side=Math.floor(i/4)
      uv.setXY(i,uv.getX(i)*Math.round((side<2?d:w)/1.2),uv.getY(i)*Math.round((side===2||side===3?d:h)/.6))
    }
    panels.push(g.translate(x,y,z))
  }
  for(const s of [-1,1]){
    const z=-318
    for(const u of [11.4,25.8]){
      stone(s*u,2.4,z,4.8,4.8,4.8)
      box(s*u,.14,z,4.87,.28,4.87,'#b8b6ae')
      block(s*u,z,4.85,4.85)
      const edge=(u===11.4?13.81:23.39)*s
      box(edge,2.5,z, .06,4.12,3.2,'#455c65')
      for(let k of [-1,0,1])box(edge,2.5,z+k*1.52,.11,4.2,.065,'#374854')
    }
    stone(s*18.6,5.7,z,19.2,1.8,4.8)
    box(s*18.6,6.59,z,19.28,.08,4.88,'#ccc9c0')
    // 71464667/f: a narrow window sits in the inner pier. The outside
    // return has alternating short stone uprights and a two-tone hedge.
    box(s*10.32,3.16,z-2.425,1.14,4.82,.1,'#354950')
    for(let j=0;j<5;j++){
      box(s*10.32,1.26+j*.94,z-2.496,.988,.844,.052,j%2?'#546a6b':'#5d7372')
      box(s*10.32,1.26+j*.94,z-2.54,.052,.845,.049,'#394b50')
    }
    for(let j=0;j<4;j++){
      const u=s*(29.52+j*2.47)
      stone(u,1.92,z,1.24,3.84,1.98)
      block(u,z,1.24,1.98)
    }
    box(30*s,.12,z-2.04,13,.24,2.02,'#c1b8a1')
    block(30*s,z-2.04,12.97,1.97)
    for(let j=0;j<17;j++){
      const u=s*(24+j*.752)
      sphere(u,.47,z-2.58,.54,.34,.463,j%3?'#a2ae44':'#86983c')
      sphere(u,.63,z-1.85,.65,.45,.46,j%2?'#883834':'#9e493c')
    }
    // Folded bronze friezes inside each frame.
    for(let i=0;i<4;i++){
      const x=s*(15+i*2.4), angle=(i%2?-1:1)*s*.57
      const p=(u,y,v)=>[x+u*Math.cos(angle)-v*Math.sin(angle),y,z+u*Math.sin(angle)+v*Math.cos(angle)]
      box(x,2.4,z,2.84,4.76,.18,'#724538',angle)
      box(...p(0,2.47,-.107),2.68,4.4,.05,'#865740',angle)
      for(let j of [-1,1]){
        box(...p(1.37*j,2.4,-.12),.044,4.66,.13,'#bd8c59',angle)
        box(...p(0,2.45+j*2.11,-.14),2.73,.04,.08,'#c19a6d',angle)
      }
      // Relief lines follow the opposed ridges across the panel folds.
      for(let k=0;k<10;k++){
        let prev
        for(let j=0;j<=6;j++){
          const u=(j-3)*.44,t=i*6+(s>0?j:6-j)
          const y=.6+k*.237+(.25+k*.067)*(.69+.45*Math.sin(t*.37)+.36*Math.sin(t*1.1)+.47*Math.cos(t*.55-.23*k))
          const next=p(u,y,-.155)
          if(prev)bar(prev,next,.032,k%3===1?'#ae8153':'#986845',false,.04)
          prev=next
        }
      }
    }
    block(s*18.6,z,9.6,1.85)

    // Pedestrian shelters and retractable gates, with clear vehicle lanes.
    for(const v of [-317.6,-313.5,-309.4]){
      const x=s*7.89
      for(const side of [-1,1]){
        const ridge=v+side*.935
        box(x,3.069,ridge,1.87,.091,1.947,'#4677a1',side*.265)
        box(x,2.781,v+side*1.87,1.87,.15,.072,'#275781')
      }
      box(x,3.318,v,1.91,.071,.092,'#79a0be')
      for(let b of [-1,1])for(let a of [-1,1])
        cyl(x+a*.76,1.4,v+b*1.85,.038,2.8,'#586f7c')
    }
    for(let j=0;j<5;j++){
      const x=s*(6.85-j*.2)
      box(x,.75,-319,.066,1.42,.32,'#42484c')
      sphere(x,.055,-319,.076,.076,.076,'#222a2e')
    }
    box(s*6,.79,-319,.37,1.5,.45,'#576570')
    glow(s*6,1.45,-319.232,.27,.067,.028,'#9effa6')
    block(s*6.45,-319,1.4,.45)
    for(let v of [-316.4,-312.3,-308.25]){
      box(s*7.11,.58,v,.22,1.17,1.2,'#69777b')
      box(s*7.11,1.2,v,.27,.09,1.26,'#c1cccb')
      block(s*7.11,v,.24,1.24)
    }
  }
  const portal=new T.Mesh(mergeGeometries(panels),new T.MeshLambertMaterial({map:texture(tile)}))
  portal.castShadow=portal.receiveShadow=true
  scene.add(portal)
}

function nameStones(){
  const z=-319
  box(0,.075,z,6.45,.15,2.12,'#d1ccbd')
  box(0,.17,z,6.22,.15,1.97,'#90af3f')
  box(0,.26,z,5.97,.19,1,'#977365')
  plaque(z,5.92,1.44,.78,.34,'#b49683',['中国地质大学'],'#881b1d','CHINA UNIVERSITY OF GEOSCIENCES')
  block(0,z,6.45,2.12)
  for(let i=-12;i<=12;i++){
    sphere(i*.241,.29,z-.72,.175,.103,.165,i%3?'#9abb35':'#819e28')
  }
  for(let i of [-1,1]){
    box(i*3.31,.027,z-1.55,.09,.04,1.5,'#ecc74f')
    box(i*3.31,.023,z+2.35,.09,.04,6.5,'#ecc74f')
    box(i*1.67,.024,z-2.31,3.4,.04,.09,'#ecc74f')
  }
  const mottoZ=-216
  box(0,.09,mottoZ,6.6,.18,4.5,'#cfcab8')
  box(0,.19,mottoZ,6.4,.078,4.32,'#7da13d')
  box(0,.32,mottoZ,4.86,.24,1.74,'#464946')
  plaque(mottoZ,4.1,2.07,.86,.44,'#696466',['艰苦朴素','求真务实'],'#f54236')
  block(0,mottoZ,4.86,1.74)
  for(let i of [-1,0,1]){
    box(2.46*i,.31,mottoZ-1.88,.36,.16,.28,'#545654',0,-.46)
    glow(i*2.46,.389,mottoZ-1.84,.31,.034,.19,'#fff1a6')
  }
}

// Figure local +X is the viewer's right when entering from the north.
function prospector(){
  const z=-159
  block(0,z,3.52,3.52)
  box(0,.075,z,4.32,.15,4.32,'#eee9dd')
  box(0,.37,z,3.58,.46,3.58,'#696a66')
  box(0,.7,z,3.21,.23,3.21,'#737674')
  box(0,1.46,z,2.65,1.32,2.65,'#949691')
  box(0,1.48,z-1.327,1.6,.72,.046,'#71716d')
  box(0,1.48,z-1.355,1.56,.68,.02,'#a9a7a0')
  sign('勘探员',0,1.48,z-1.372,1.03,.45,PI,'#702f22','STXingkai')
  box(0,2.15,z,2.8,.14,2.8,'#626662')
  box(0,2.29,z,2.31,.17,2.31,'#3c4944')
  const patina='#37514c',dark='#233933',edge='#597062'
  const xyz=(x,y,d)=>[-x,2.37+y,z+d]
  const oval=(x,y,d,a,b,c,color=patina)=>sphere(...xyz(x,y,d),a,b,c,color)
  const part=(p,q,r,color=patina)=>bar(xyz(...p),xyz(...q),r,color,true)
  const slab=(x,y,d,w,h,l,color=patina,angle=0)=>box(...xyz(x,y,d),w,h,l,color,0,0,angle)
  for(const s of [-1,1]){
    const dz=s*.16
    // Boots, pleated trousers, rucksack and shoulder straps.
    oval(.255*s,.108,dz-.112,.171,.107,.347,dark)
    oval(.255*s,.228,dz,.159,.216,.205)
    part([s*.25,.28,dz],[s*.224,1.04,dz*.5],.178)
    oval(s*.224,1.05,dz*.5,.19,.187,.205)
    part([s*.224,1.04,dz*.5],[s*.193,1.84,0],.204)
    for(let i=0;i<3;i++)oval(s*.245,.43+i*.062,dz*.85,.193,.066,.184,i%2?edge:patina)
    oval(s*.326,2.46,.35,.156,.366,.16,dark)
    part([s*.355,3.02,.18],[s*.321,2.69,-.238],.072,edge)
    part([s*.321,2.69,-.238],[s*.3,2.11,-.176],.065,dark)
    slab(s*.163,2.594,-.253,.2,.22,.08)
    slab(s*.163,2.67,-.295,.21,.065,.033,edge)
    oval(s*.162,2.634,-.317,.021,.024,.016,dark)
  }
  oval(0,2.489,.335,.4,.594,.255,dark)
  oval(0,2.92,.347,.414,.202,.27)
  oval(0,1.865,.018,.424,.329,.25)
  oval(0,2.4,0,.425,.684,.287)
  oval(0,2.81,.02,.554,.257,.269)
  oval(0,1.977,0,.426,.135,.278,dark)
  slab(0,1.974,-.264,.17,.123,.037,edge)
  for(let i=0;i<4;i++)oval(0,2.191+.147*i,-.283,.026,.027,.023,edge)
  for(const s of [-1,1])part([s*.205,3.02,-.124],[0,2.8,-.255],.061,edge)
  // Lowered right hand with the geological hammer.
  part([-.48,2.835,0],[-.585,2.277,.016],.158)
  oval(-.583,2.249,.018,.164,.165,.156)
  part([-.59,2.242,.01],[-.495,1.785,-.263],.121)
  oval(-.495,1.737,-.29,.122,.159,.113)
  part([-.407,1.852,-.411],[-.783,1.194,.175],.04,dark)
  part([-.968,1.299,.175],[-.602,1.09,.175],.062,edge)
  slab(-.927,1.281,.175,.12,.17,.147,dark,.52)
  // Raised left hand inspecting a specimen.
  part([.47,2.835,0],[.806,2.668,-.316],.159)
  oval(.804,2.666,-.326,.16,.166,.167)
  part([.805,2.688,-.319],[.622,3.266,-.497],.123)
  oval(.608,3.328,-.498,.118,.15,.11)
  for(let i=0;i<4;i++)part([.59+i*.027,3.304,-.567],[.54+i*.035,3.482,-.562],.029,edge)
  const sample=new T.Mesh(new T.DodecahedronGeometry(.142),new T.MeshLambertMaterial({color:dark}))
  sample.position.set(...xyz(.558,3.51,-.461));sample.scale.set(.99,1.33,.82)
  sample.castShadow=true;scene.add(sample)
  // Head turned towards the sample.
  oval(0,3.085,0,.129,.211,.151)
  oval(.035,3.337,-.038,.213,.282,.229)
  oval(.093,3.219,-.134,.151,.136,.149)
  oval(.015,3.486,-.015,.223,.151,.221,dark)
  oval(-.141,3.375,.053,.092,.164,.138,dark)
  oval(-.16,3.306,-.106,.043,.072,.051,edge)
  oval(.173,3.327,-.239,.049,.068,.052,edge)
  part([.016,3.388,-.255],[.153,3.401,-.217],.026,edge)
  part([.191,3.395,-.19],[.214,3.385,-.104],.023,edge)
  part([.09,3.225,-.275],[.196,3.239,-.214],.013,dark)
}

export function makeGate(){
  portals()
  nameStones()
  prospector()
}
