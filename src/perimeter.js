import * as T from 'three'
import {scene,box,block,materialBox,canvas,texture} from './world.js'
import {perimeterSegments} from './perimeter-plan.js'

// Based on 71590156/l,r, 71464667/f and 71590130/l,b. Architectural details
// are drawn here. The granite pier, framed lantern and vertical pickets are
// solid instances, independently of the higher mesh around the courts.
function finishes(){
  const c=canvas(192,768)
  c.fillStyle='#d8d3c7';c.fillRect(0,0,192,768)
  for(let i=0;i<17560;i++){
    c.fillStyle=i%3?'#756c5b34':'#ffffee8c'
    c.fillRect(i*37%192,Math.floor(384+383*Math.sin(i*1.277)),1,1)
  }
  for(const y of [58,165,494,620,738]){
    c.fillStyle='#908e87';c.fillRect(0,y,192,3)
    c.fillStyle='#f9f7e9';c.fillRect(0,y+3,192,2)
  }
  const l=canvas(128,64)
  l.fillStyle='#38444a';l.fillRect(0,0,128,64)
  l.fillStyle='#f3e2b4'
  for(const y of [5,34])for(const x of [5,66])l.fillRect(x,y,57,25)
  const g=canvas(192);g.fillStyle='#c0c2ba';g.fillRect(0,0,192,192)
  // Simplified globe motif, no imported crest or lettering.
  g.translate(96,96);g.strokeStyle='#edf5f2';g.lineWidth=5
  g.beginPath();g.arc(0,0,78,0,Math.PI*2);g.fillStyle='#1b5579';g.fill();g.stroke()
  for(const [w,h] of [[35,77],[77,27],[2,77]]){
    g.beginPath();g.ellipse(0,0,w,h,0,0,Math.PI*2);g.stroke()
  }
  return {
    pier:new T.MeshStandardMaterial({map:texture(c),roughness:.86}),
    lamp:new T.MeshStandardMaterial({map:texture(l),roughness:.53,emissiveMap:texture(l),emissive:0x56534a}),
    badge:new T.MeshStandardMaterial({map:texture(g),roughness:.6}),
    steel:new T.MeshStandardMaterial({metalness:.49,roughness:.435})}
}
export function campusFence(level){
  const {pier,lamp,badge,steel}=finishes()
  const white='#ffffff',stone='#c2beaf',iron='#465760'
  const counts={metres:0,bays:0,pillars:0,bars:0}
  const planted=new Set()
  function post(x,z,a){
    const key=x+' '+z
    if(planted.has(key))return
    planted.add(key)
    const y=level(x,z)
    materialBox(pier,x,y+1.29,z,.69,2.64,.64,white,a)
    box(x,y+.154,z,.742,.35,.691,stone,a)
    for(const h of [1.942,2.452])box(x,y+h,z,.729,.051,.673,'#969890',a)
    box(x,y+2.615,z,.755,.091,.715,'#aca89c',a)
    materialBox(lamp,x,y+2.806,z,.547,.296,.506,white,a)
    materialBox(steel,x,y+2.981,z,.64,.065,.602,'#38444a',a)
    for(const s of [-1,1]){
      const k=s*.332
      materialBox(badge,x-k*Math.sin(a),y+2.186,z+k*Math.cos(a),.35,.35,.028,white,a)
    }
    block(x,z,.73,.664,a);counts.pillars++
  }
  const hits=[]
  for(const [i,{x,z,u,v,a,length,run}] of perimeterSegments.entries()){
    const n=Math.max(1,Math.round(length/8.15))
    const w=length/n,c=Math.cos(a),s=Math.sin(a)
    const at=d=>[x+d*c,z+d*s]
    counts.metres+=length
    block((x+u)/2,(z+v)/2,length,.32,a)
    hits.push({x,z,u,v,n,run})
    // The terminals at 西北门 use the original gate piers. At 南门 the
    // last plinths meet the outside faces of the two curved masonry wings.
    const existingHead=run===0&&perimeterSegments[i-1]?.run!==run
    for(let j=0;j<n;j++){
      if(j||!existingHead)post(...at(j*w),a)
      const [px,pz]=at((j+.5)*w),y=level(px,pz)
      box(px,y+.142,pz,w+.008,.36,.32,stone,a)
      box(px,y+.355,pz,w+.009,.087,.391,'#d6d4ca',a)
      for(const h of [.459,.613,2.18,2.35])
        materialBox(steel,px,y+h,pz,w,.044,.054,iron,a)
      // The upper and lower reveal have a secondary short upright. Keep
      // actual open air between all slats, including in the exported GLB.
      const clear=w-.67,pickets=Math.round(clear/.21)
      for(let b=1;b<pickets;b++){
        const [tx,tz]=at(j*w+.335+clear*b/pickets)
        const heavy=b%5===0
        materialBox(steel,tx,y+1.449,tz,heavy?.046:.031,heavy?2.111:2.018,heavy?.05:.036,iron,a)
        counts.bars++
      }
      counts.bays++
    }
    if(perimeterSegments[i+1]?.run!==run&&run!==3)post(u,v,a)
  }
  scene.userData.perimeter={...counts,segments:hits}
}
