import {bar,block,box,cyl,bush,tree,bench,PI,overpass} from './world.js'
import {bowl,aisles,endAisles} from './bowl-plan.js'
const {west:W,east:E,north:N,south:S,z:Z,depth:D,floor:F}=bowl
const ivory='#edf1ee',metal='#b9c6cc',tile='#a5b6c1',edge='#e2e3db',brick='#b26958',slate='#476374'
function rail(x,y,z,d,a=0){
  const n=Math.ceil(d/1.7),c=Math.cos(a),s=Math.sin(a)
  for(const h of [.2,.58,.96])box(x,y+h,z,d,.043,.046,slate,a)
  for(let j=0;j<=n;j++){
    const u=(j/n-.5)*d
    box(x+u*c,y+.49,z+u*s,.052,.98,.052,slate)
  }
  block(x,z,d,.05,a)
}
function podium(){
  // 71472800/f,r. The roof of the field service rooms is a continuation
  // of the plaza behind it, with stair openings at either end.
  const x=W+D
  box(W+D/2,F/2,Z,D,-F,20.8,'#aebcc5')
  box(W+D/2,-.111,Z,D+.03,.222,20.84,'#d2d0c7')
  // The roof itself is unobstructed. Only its rails are barriers.
  // Keep the deck walkable, but prevent falling over the edge.
  rail(x-.12,0,Z,20.75,PI/2)
  for(const s of [-1,1]){
    rail(W+D*.5,0,Z+s*10.32,D,0)
    bench(W+3.8,Z+s*5,PI/2)
    block(W+3.8,Z+s*5,.62,2.61)
  }
  for(let i=0;i<6;i++)box(x+.006,F+.56*(i+1),Z,.016,.019,20.75,'#8596a3')
  for(let j=-9;j<=9;j++)box(x+.007,F/2,Z+j*1.1,.018,3.58,.017,'#8b9da7')
  for(const s of [-1,1]){
    const door=Z+s*5.01
    box(x+.025,F+1.28,door,.075,2.57,3.49,'#708695')
    for(let k=-1;k<2;k++){
      box(x+.083,F+1.16,door+k*1.05,.08,2.32,1.027,'#adbcc5')
      box(x+.131,F+1.49,door+k*1.05,.019,.55,.25,'#253945')
      box(x+.149,F+1.03,door+k*1.05+.38,.027,.28,.04,ivory)
    }
    for(const [u,h,w,b] of [[1.52,1.48,2.32,.92],[8.9,1.41,1.05,1.25],[8.68,2.85,2.68,.54]]){
      box(x+.046,F+h,Z+s*u,.092,b+.11,w+.1,slate)
      box(x+.098,F+h,Z+s*u,.03,b,w,'#223844')
      box(x+.12,F+h,Z+s*u,.044,b,.043,metal)
    }
  }
}
function west(){
  // Stone terraces, with dedicated fine steps through each bank.
  const h=-F/bowl.rows
  for(const s of [-1,1]){
    const lanes=aisles.filter(([v])=>s*(v-Z)>0).map(([v,w])=>[Math.abs(v-Z),w]).sort((a,b)=>a[0]-b[0])
    let start=10.4
    for(const [v,w] of [...lanes,[58,0]]){
      const end=v-w/2,len=end-start
      if(len>0){
        const center=Z+s*(start+end)/2
        block(W+(D+.9)*.5,center,D-.9,len)
        for(let i=0;i<bowl.rows;i++){
          const x=W+D-(i+.5)*.9,H=(i+1)*h
          box(x,F+H/2,center,.901,H,len,i%2?'#93a9b9':tile)
          box(x,F+H-.042,center,.94,.084,len,edge)
          box(x+.451,F+H-.143,center,.008,.067,len,'#728e9e')
        }
      }
      if(w>0){
        for(let i=0;i<24;i++){
          const H=(i+1)*.15,x=W+D-(i+.5)*.3
          box(x,F+H/2,Z+s*v,.301,H,w,brick)
          box(x+.123,F+H-.017,Z+s*v,.059,.034,w,'#dcc6a9')
        }
      }
      start=v+w/2
    }
    const z=Z+s*12.38
    bar([W,.92,z],[W+D,F+.92,z],.034,slate,true)
    for(let i=0;i<=8;i++)cyl(W+.9*i,.46-i*h,z,.034,.92,slate)
    // End returns and the planting at the two corners.
    for(let i=0;i<5;i++){
      const v=s<0?N+3.1:S-4.68,d=Math.abs(Z+s*58-v),H=(i+1)*.45
      box(W+4.5-i*.84,F+H/2,(Z+s*58+v)/2,.842,H,d,tile)
      box(W+4.5-i*.84,F+H-.043,(Z+s*58+v)/2,.87,.086,d,edge)
    }
    const v=s<0?N+3.1:S-4.68,d=Math.abs(Z+s*58-v)
    block(W+2.48,(Z+s*58+v)/2,4.98,d)
    rail(W-.17,0,(Z+s*58+v)/2,d,PI/2)
  }
}
function shade(){
  // Nine separate canopy bays, four corner stays per mast, rear supports at grade.
  for(let i=-4;i<=4;i++){
    const v=Z+i*8
    cyl(W-.33,2.96,v,.185,5.92,ivory)
    block(W-.33,v,.37,.37)
    box(W+2.82,5.83,v,13.31,.158,7.86,ivory,0,0,.031)
    box(W+2.82,5.59,v,13.29,.34,.19,metal,0,0,.031)
    const peak=[W+2.71,9.27,v]
    cyl(W+2.71,7.53,v,.19,3.49,ivory)
    for(const s of [-1,1]){
      bar(peak,[W+9.42,6.07,v+s*3.83],.073,ivory,true)
      bar(peak,[W-3.8,5.73,v+s*3.83],.079,ivory,true)
      box(W+2.82,5.75,v+s*3.89,13.3,.24,.12,metal,0,0,.031)
      box(W+2.82+s*6.58,5.84+s*.202,v,.174,.36,7.85,ivory)
      bar([W-.33,5.18,v],[W+2.77,5.6,v+2.76*s],.087,metal,true)
    }
  }
  overpass(W+2.82,Z,13.31,71.94,5.43,6.11)
}
function ends(){
  for(const [x,w] of [[W,.21],[E,.65]]){
    box(x,F/2,(S+N)/2,w,-F,S-N,tile)
    if(x===E){
      block(x,(S+N)/2,w,S-N)
      for(let i=0;i<4;i++)box(x-.33,F+.85*(i+1),(S+N)/2,.058,.075,S-N,metal)
    }
  }
  // The low north seats and the tall south return are asymmetric in /b and /l.
  box((W+E)/2,F/2,N,E-W,-F,.32,tile)
  for(let i=0;i<4;i++){
    const H=(4-i)*.45
    box((W+E)/2,F+H/2,N+(i+.5)*.77,E-W,H,.77,tile)
    box((W+E)/2,F+H-.035,N+(i+.5)*.77,E-W,.07,.82,edge)
  }
  block((W+E)/2,N+1.54,E-W,3.1)
  // Cut two continuous flights into the end terrace rather than laying
  // steps on top of the seat mesh. The central wall is set behind the flag plinth.
  for(const [a,b] of [[W,235.75],[238.25,256.6],[269.4,287.75],[290.25,E]]){
    const x=(a+b)/2
    block(x,S-2.73,b-a,3.9)
    for(let i=0;i<6;i++){
      const H=(i+1)*.60,z=S-4.68+(i+.5)*.78
      box(x,F+H/2,z,b-a,H,.78,tile)
      box(x,F+H-.048,z,b-a,.096,.835,edge)
      box(x,F+H-.155,z-.391,b-a,.076,.013,'#8496a2')
    }
  }
  for(const x of endAisles){
    for(let i=0;i<18;i++){
      const H=(i+1)*.20,z=S-4.68+(i+.5)*.26
      box(x,F+H/2,z,2.5,H,.261,brick)
      box(x,F+H-.018,z-.107,2.5,.036,.042,'#e7c3ac')
    }
  }
  box(263,F/2,S-.14,12.8,-F,.31,'#bfc6c8')
  rail(263,0,S+.15,12.82)
  box(263,F+.36,S-1.7,6.98,.72,2.74,'#a55442')
  block(263,S-1.65,12.8,3.4)
  for(const t of [-1,1])for(let i=0;i<4;i++){
    const H=.18*(i+1)
    box(263+t*(4.54-i*.3),F+H/2,S-1.7,.3,H,2.74,brick)
  }
  cyl(263,F+5.84,S-1.7,.074,10.26,ivory)
  rail(263,F+.72,S-.41,6.99)
}
export function grandstand(){
  podium();west();shade();ends()
}
