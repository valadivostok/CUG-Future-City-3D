// Dimensions below are local estimates from the campus panoramas. The
// original surveyed entrances and the walking step profiles stay in place.
import {box,bar,cyl,sphere,block,trees,leafPatch,sign} from './world.js'
import {fill} from './ground.js'
import {grade} from './terrain.js'

const steel='#80898a',frame='#354349',silver='#bfc5bf',stone='#c6c3b9'
function cap(x,z,w,d,y){
  box(x,y-.027,z,w,.054,d,'#908d81')
  box(x,y+.008,z,w+.023,.024,d+.023,'#aaa89f')
}
function treeBraces(x,z,y,r){
  if(!trees.some(t=>t.x===x&&t.z===z))return
  for(let i=0;i<3;i++){
    const a=i*2*Math.PI/3+.25
    const point=(d,h)=>[x+Math.cos(a)*d,y+h,z+Math.sin(a)*d]
    bar(point(r,-.01),point(.11,1.77),.034,'#88735b',true)
    bar(point(.15,1.63),point(.17,1.52),.041,'#554738',true)
  }
}
function cover(x,z){
  const y=grade(x,z)
  cyl(x,y+.009,z,.361,.022,'#aeaa97')
  cyl(x,y+.021,z,.323,.014,'#655d52')
  cyl(x,y+.029,z,.284,.009,'#8f7964')
  for(let i=-2;i<=2;i++)box(x,y+.035,z+.087*i,.49-.026*i*i,.006,.014,'#706659')
}

// The two recessed portals in 71590134/f and 71590149/f have glazed
// door leaves in front of the taller curtain wall. x is the existing pane.
function doors(x,z,y,w,pairs,dir){
  const dx=x+dir*.049,pitch=w/pairs
  for(const h of [.063,2.36,2.714])box(dx,y+h,z,.079,.076,w,frame)
  for(let i=0;i<=pairs*2;i++){
    const u=z+i*pitch*.5-w*.5
    box(dx,y+1.373,u,.085,2.699,i%2?.044:.087,frame)
    if(i%2)for(const s of [-1,1]){
      const v=u+.113*s
      cyl(x+.16*dir,y+1.25,v,.023,1.14,silver)
      for(const h of [.76,1.74])box(x+.09*dir,y+h,v,.147,.038,.036,silver)
    }
  }
}
function west(){
  doors(-144.71,-195.4,.70,4.8,2,-1)
  doors(-226.47,-211.04,.39,6.52,3,1)
  // A narrow reveal at every riser. No slab extends onto the approach.
  for(let i=0;i<5;i++)box(-150.352+.37*i,.14*(i+1)-.027,-195.4,.042,.034,12.39,'#a29f98')
  for(let i=0;i<3;i++)box(-222.679-.39*i,.13*(i+1)-.028,-210.64,.043,.032,19.36,'#989790')
  // 71590134/l. The edge rail stops before the stairs, on the north
  // side of the existing island. The west end looks out to the street.
  box(-161.75,.072,-195.22,.146,.15,9.25,stone)
  box(-151.64,.072,-195.22,.146,.15,9.25,stone)
  const z=-199.92
  for(let i=0;i<=56;i++)box(-161.46+i*.167,.59,z,i%8?.016:.044,.85,i%8?.016:.044,silver)
  for(const h of [.27,1.014])bar([-161.53,h,z],[-152.04,h,z],h>.5?.035:.019,silver,true)
  block(-156.79,z,9.45,.09)
  cover(-160.17,-195.7);cover(-160.12,-198.57)
  for(let i=0;i<9;i++)leafPatch(-154.22,.277,-198.71+i*.876,.53,.295,.57,i%3?'#764c41':'#66863c',.38*i)
  // 71590134/r. Short line of stone spheres by the curved annex.
  for(let j=0;j<4;j++){
    const x=-162.11,v=-189.86+j*1.62
    cyl(x,.047,v,.151,.097,'#888b89')
    sphere(x,.235,v,.186,.184,.186,'#b0b1aa')
    block(x,v,.33,.33)
  }
  // At the other end of this link the old paving stopped 4 m short,
  // leaving a tongue of lawn between the lowered kerb and the footpath.
  fill(-209.1,-196.9,4.53,4.21,'#c6c0b2')
  for(const s of [-1,1]){
    fill(-201.16,-196.9+s*1.986,20.23,.23,'#e1dcd0')
    const x=-209.37,v=-196.9+2.52*s,h=grade(x,v)
    box(x,h+.31,v,.236,.62,.223,'#505758')
    box(x,h+.333,v,.249,.405,.231,'#c9cec8')
    box(x,h+.638,v,.26,.051,.25,frame)
    block(x,v,.24,.24)
  }
  for(const v of [-233,-225,-201,-193,-185])treeBraces(-209,v,grade(-209,v),.93)
  // Light and dark strips bound the stone apron on the building side.
  for(const s of [-1,1])fill(-220.67,-210.64+s*9.65,3.95,.28,'#a9a599')
  fill(-220.68,-210.64,3.91,19.03,'#b2b1aa')
}

// 72430208/f. Keep the four existing column centres, the deck soffit at
// 4.82 m and the full central grey lane. Do not model event crowd barriers.
function gallery(){
  for(const x of [24.66,36.76]){
    box(x,15.91,-160,.095,.147,24.13,steel)
    for(const z of [-168.92,-151.08]){
      const p=x<30?26.7:35.6
      bar([p,14.24,z],[x,15.34,z],.109,steel)
      box(x,15.625,z,.1,.57,.104,steel)
      cyl(p,15.81,z,.225,.08,steel)
    }
  }
  for(let i=-5;i<=5;i++)box(30.71+i*1.19,16.255,-160,.048,.041,25.176,'#8b9293')
  for(const s of [-1,1]){
    // The window ledge projects 0.795 m from the 13.25 m wall line.
    // Leave both side paths open, including the pedestrian body radius.
    const z=-160+s*10.67
    fill(26.91,z,5.83,1.19,'#708149')
    for(let i=0;i<5;i++)leafPatch(24.71+i*1.1,.46,z,.845,.411,.553,i%2?'#627f43':'#596e38',.17*i)
    for(const t of [-1,1]){
      box(49.62,.086,z+t*.594,51.14,.172,.118,stone)
      box(49.62,.18,z+t*.594,51.14,.033,.148,'#aaa595')
    }
    for(const x of [24.12,75.12])box(x,.09,z,.14,.179,1.061,stone)
    block(49.62,z,51.14,1.336)
    block(52,-160+s*12.86,41.4,.78)
    for(let j=0;j<19;j++)box(24.8+j*2.74,.007,-160+s*11.894,.032,.016,1.084,'#969185')
    // Light flanking bands meeting the axis, with a narrow edge course.
    fill(47.72,-160+s*9.763,55.39,.36,'#a99782')
  }
}
function bed(x,z,w,d){
  const m=.216
  fill(x,z,w,d,'#66613f')
  for(const s of [-1,1]){
    const X=x+s*(w-m)/2,Z=z+s*(d-m)/2
    box(X,.13,z,m,.26,d,stone);cap(X,z,m+.043,d,.289)
    box(x,.13,Z,w-2*m,.26,m,stone);cap(x,Z,w-2*m-.044,m+.043,.289)
  }
  block(x,z,w,d)
  for(let i=-3;i<=3;i++)for(const s of [-1,1]){
    const shade=Math.abs(i)<2?'#774a41':i%2?'#798847':'#58743d'
    leafPatch(x+i*1.73,.381,z+s*(d*.5-1.06),1.17,.483,.896,shade,.18*Math.sin(i))
  }
  const n=Math.ceil((d-3)/1.6)
  for(let j=0;j<n;j++)for(const s of [-1,1])
    leafPatch(x+s*(w*.5-1.03),.39,z+(j-(n-1)/2)*1.6,.881,.5,1.13,j%2?'#65783a':'#597039',.12*j)
  const rows=Math.ceil((d-3.8)/2.34)
  for(let i=-2;i<=2;i++)for(let j=0;j<rows;j++){
    const v=z+(d-3.8)*((j+.5)/rows-.5)
    leafPatch(x+i*1.96,.352,v,1.46,.48+.064*Math.cos(i-j),1.54,Math.abs(i)<2?'#7e4942':'#71863c',.18*i)
  }
}
function north(){
  // 71590136/r,l and 71590147/r,l. The grey and ochre stone bands run
  // parallel to the facades. Preserve a clear route between both lobbies.
  for(const s of [-1,1]){
    const edge=s<0?37.55:33.72,inner=8.62,n=s<0?11:10,width=(edge-inner)/n
    for(let i=0;i<n;i++){
      const x=s*(inner+(i+.5)*width)
      fill(x,-285,width+.02,51,i%2?'#a6aaad':'#dbc4a4')
      fill(x-s*(width/2-.08),-285,.16,51,i%2?'#8b8c8d':'#c6b093')
    }
    // The former middle mulch patch covered both walkthrough spawn points.
    for(const [z,d] of [[-303,15],[-289.2,6.6],[-267,15]])bed(s*16,z,13,d)
    for(const z of [-303,-285,-267]){
      const x=s*27
      if(!trees.some(t=>t.x===x&&t.z===z))continue
      treeBraces(x,z,0,.91)
      box(x,.15,z,2.93,.30,2.93,'#a5957b')
      for(let i=0;i<4;i++)box(x,.047+i*.065,z,2.951,.037,2.951,i%2?'#c7af83':'#ae8253')
      box(x,.324,z,3.02,.069,3.02,'#615f55')
      box(x,.351,z,2.63,.032,2.63,'#6c533c')
      for(let j=0;j<8;j++)leafPatch(x+.92*Math.cos(j*Math.PI/4),.595,z+.92*Math.sin(j*Math.PI/4),.469,.36,.484,j%3?'#52723a':'#768649',j)
      block(x,z,2.93,2.93)
    }
  }
  // The service hall's 4号门 ramp abuts a stone-backed planted strip.
  // Its photographed sign is on the garden side, outside both railings.
  const x=-59.56,z=-255.36
  box(x,.208,z,5.03,.416,5.02,stone);cap(x,z,5.13,5.09,.445)
  box(x,.464,z,4.78,.035,4.76,'#756750')
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)
    leafPatch(x+.88*i,.692,z+.88*j,.653,.368,.664,(i+j)%2?'#758c39':'#5c7d37',i*.61+j)
  block(x,z,5.03,5.02)
  box(-59.78,1.59,-253.19,.83,2.23,.37,'#91384a')
  box(-59.78,1.76,-252.98,.64,1.97,.09,'#e5e6df')
  for(const [i,ch] of [...'中国银行'].entries())sign(ch,-59.78,2.337-i*.384,-252.928,1.62,.337,0,'#272c33')
}
function laboratorySteps(){
  // 71590138/f,r and 71590152/f,l. The existing marble nosings,
  // landing height, cantilevered glass roof and visible door banks are kept.
  for(const [z,front] of [[-194.3,-18.65],[-125.7,-19.35]]){
    fill((front-8.3)/2,z,-8.3-front,15.51,'#afb3b2')
    for(const s of [-1,1])fill((front-8.3)/2,z+s*7.57,-8.3-front,.341,'#d6cec0')
    for(const u of [-5.18,0,5.18]){
      cyl(-23.16,9.811,z+u,.103,.027,steel)
      cyl(-23.16,9.797,z+u,.077,.013,'#e2ded0')
    }
    cover(-17.86,z+5.31)
  }
}
export function academicCourts(){
  west()
  gallery()
  north()
  laboratorySteps()
}
