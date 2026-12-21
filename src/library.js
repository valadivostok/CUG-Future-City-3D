import {limestone,windowBox,paving,turfBox} from './library-finish.js'
import * as T from 'three'
import {scene,inside,canvas,texture,box,cyl,bar,block,tree,bush,lamp,pt,PI,clamp,sphere,TAU} from './world.js'
const pale='#e8dac3', trim='#f8eed9', dark='#273944', tile='#dcd7c9', frame='#243846'
const stone=['#e3d4be','#dfcfb7','#e8d9c1','#eadac0','#e6d7be']
const deck=4.92, soffit=10.2, pitch=4.95, course=pitch/8
const windows=['#315977','#325974','#38617c','#355972','#446586']

function facade(x,z,a){
  return (u,y,v,w,h,d,col,build=box)=>{
    const [px,pz]=pt(x,z,a,u,v)
    build(px,y,pz,w,h,d,col,a)
  }
}
function curtain(x,z,a,w,y0,y1,cols,rows){
  const put=facade(x,z,a),h=(y1-y0)/rows,d=w/cols
  const tall=y1-y0>28
  const panes=tall?['#294455','#325771','#446e88','#487ca0','#5988a6','#6596b7']:windows
  put(0,(y0+y1)*.5,-.15,w,y1-y0,.25,dark)
  for(let i=0;i<cols;i++){
    const u=(i+.5)*d-w*.5
    for(let j=0;j<rows;j++){
      const index=tall?Math.floor((j+.5+.46*Math.sin(i+j*.5))*panes.length/rows):(i*3+j)%5
      put(u,y0+h*(j+.5),0,d-.05,h-.053,.1,panes[index],windowBox)
    }
    put(u-d*.5,y0+h*rows*.5,.09,.087,y1-y0,tall?.4:.23,frame)
  }
  put(w*.5,(y0+y1)*.5,.09,.087,y1-y0,.23,frame)
  for(let i=0;i<=rows;i++)put(0,y0+i*h,.085,w,.065,.088,frame)
}

// Openings traced in 19 horizontal modules from the north panorama (71472798).
// Each array lists pairs of opening edges, from the sill upwards.
const bands=[
  [[6,11],[0,18],[3,7,11,16],[1,9,14,18],[3,5,7,12]],
  [[4,6,11,15],[0,18],[2,5,7,14],[1,5,12,13],[3,6,10,18]],
  [[3,6,9,14],[0,18],[2,10,12,14],[1,4,9,16],[3,7,13,18]],
  [[7,10],[0,9,12,18],[3,10,11,17],[2,5,11,13],[5,10,14,18]]
]
// Local +U runs from the interior edge towards the corner. A return at a
// balcony or a slot is recessed to the inner glazed envelope.
function masonry(put,dir,w,pattern,notches=[],blank=false){
  const front=(u,y,v,width,h,d,c,build)=>put(dir*(u-w/2),y,v,width,h,d,c,build)
  for(let row=0;row<64;row++){
    const f=Math.floor(row/8),j=row%8,y=soffit+(row+.5)*course
    let spans=[[0,w]]
    const openings=f<7&&j>=2&&j<=6&&!blank?bands[(f%2+pattern)%4][j-2]:[]
    for(let [from,to,lo,hi] of notches){
      if(row<lo||row>=hi)continue
      spans=spans.flatMap(([a,b])=>[[a,Math.min(b,from)],[Math.max(a,to),b]]).filter(([a,b])=>b-a>.01)
    }
    for(let [a,b] of spans){
      const d=b-a
      const panel=(l,r)=>{
        if(r-l<.01)return
        const offset=[.18,.21,.235][row%3]
        front((l+r)*.5,y,offset-.38,r-l,course-.054,.76,stone[(row+pattern)%5],limestone)
      }
      if(!openings.length){
        panel(a,b)
        front((a+b)/2,y,-.34,d,course,.19,'#766b5b')
        continue
      }
      front((a+b)/2,y,-.32,d,course,.12,frame)
      let last=a
      for(let n=0;n<openings.length;n+=2){
        const left=Math.max(a,openings[n]*w/19),right=Math.min(b,openings[n+1]*w/19)
        if(right<=left)continue
        panel(last,left)
        front((left+right)/2,y,-.22,right-left,course-.07,.1,windows[(row+n+pattern)%5],windowBox)
        front((left+right)/2,y+.26,.01,right-left,.063,.53,'#243748')
        // Narrow vertical transoms behind the projecting horizontal louvres.
        const module=w/19
        for(let u=module*Math.ceil((left+.01)/module);u<right-.01;u+=module){
          front(u,y,-.152,.039,course-.072,.052,'#182f40')
        }
        last=right
      }
      panel(last,b)
    }
  }
}

// Tinted laminated glass. Bake only the optical gradient into the alpha
// channel so the suspended galleries behind it remain visible in the GLB.
function atrium(){
  const ctx=canvas(448,1024),grad=ctx.createLinearGradient(0,0,0,1024)
  grad.addColorStop(0,'rgba(96,151,194,.88)')
  grad.addColorStop(.48,'rgba(71,131,172,.78)')
  grad.addColorStop(1,'rgba(32,67,84,.71)')
  ctx.fillStyle=grad;ctx.fillRect(0,0,448,1024)
  for(let col=0;col<14;col++){
    ctx.fillStyle=col%3===2?'#ffffff0b':'#19385710'
    ctx.fillRect(col*32,0,32,1024)
  }
  const mat=new T.MeshBasicMaterial({map:texture(ctx),transparent:true,depthWrite:false})
  for(const s of [-1,1]){
    const height=42.4-deck
    const wall=new T.Mesh(new T.PlaneGeometry(15.5,height),mat)
    wall.rotation.y=s<0?PI:0;wall.position.set(0,deck+height/2,s*19.95)
    scene.add(wall)
    for(let i=-7;i<=7;i++)box(i*15.5/14,deck+height/2,s*20,.082,height,.36,frame)
    for(let j=0;j<=16;j++)box(0,deck+j*height/16,s*20,15.55,.064,.11,frame)
    box(s*5.5,26,0,.23,42,36,'#838b90')
    for(let z of [-15,0,15])cyl(s*5.21,23.55,z,.19,37.4,'#d4d5d4')
  }
  for(let j=0;j<7;j++){
    const y=soffit+pitch*j,z=j%2?11:-11
    box(0,y,z,11.2,.79,4,'#e7e2d9')
    box(0,y,0,11.2,.75,4,'#dfdcd6')
    for(let t of [-1,1]){
      box(0,y+1.5,z+t*1.94,11.13,.084,.095,'#7f6656')
      box(t*4.53,y,t*6,1.63,.61,25,'#e4dfd3')
    }
    if(j<6)box(3*Math.sign(z),y+pitch*.5,z/2,2.3,.54,12,'#d6d4cf',0,Math.atan(pitch/z))
  }
  box(0,4.94,0,11.15,.04,39.6,'#626f79')
}

function tower(){
  // TJAD plans 42 and 44. Each side is slit into three reading bays.
  for(const s of [-1,1]){
    box(s*18.85,27.4,0,26.5,34.4,38.2,'#586168')
    box(s*18.85,10.3,0,26.4,.2,38.2,pale)
    const a=-s*PI/2
    curtain(s*32.2,0,a,37.8,soffit,45,28,14)
    for(const end of [-1,1]){
      const low=s===end
      const cut=(low?1:5)*8+3
      const lower=soffit+cut*course
      const face=end===1?0:PI
      const slots=[[14.5,25,cut,cut+3]]
      if(low)slots.push([11.7,13.4,43,64])
      masonry(facade(s*22.5,end*22.4,face),s*end,25,s>0?0:2,slots)
      // Recessed horizontal terrace, back glazing and exposed soffit.
      curtain(s*20.45,end*19.24,face,24,soffit,45,18,14)
      for(const dy of [-.12,course*3+.12]){
        box(s*29.4,lower+dy,end*18.7,10.9,.24,7,pale)
        box(s*33.1,lower+dy,end*13.9,3.3,.24,9.4,pale)
      }
      box(s*24.56,lower+.92,end*20.72,.17,1.9,3.28,pale)
      box(s*33.3,lower+.92,end*(low?9.2:14.5),3.3,1.9,.18,pale)
      // Horizontal slot: pale waist wall, thin coping and timber floor (TJAD 12).
      limestone(s*29.68,lower+.355,end*22.07,10.55,.69,.48,pale)
      limestone(s*34.63,lower+.355,end*(low?15.6:18.2),.51,.69,low?13.11:8.04,pale)
      box(s*29.66,lower+.728,end*22.06,10.65,.069,.51,trim)
      for(let i=0;i<15;i++)box(s*29.49,lower+.036,end*(19.37+i*.158),9.51,.068,.15,i%2?'#ad8868':'#b49274')
      if(low){
        for(let i of [21.7,23.4])box(s*i,43.3,end*20.6,.18,13,3.55,pale)
        box(s*22.55,38,end*20.5,1.85,.18,3.5,pale)
      }
      // Chamfered inner cheeks flank the atrium. The glass is inset 2.5 m.
      const angle=Math.atan2(s,end)
      masonry(facade(s*7.75,end*20.15,angle),1,6.36,1,[],true)
      box(s*8.3,29.7,end*19.6,6.45,39,1,pale,angle)
      box(s*5.62,29.8,end*15.9,.4,39.6,4.7,pale)
    }
    for(let k=-1;k<=1;k++){
      const gap=k===s?1:5
      const w=k?13.3:13.8,center=15.75*k
      const cut=gap*8+3
      masonry(facade(s*34.93,center,a),k?-s*k:1,w,1+k,k?[[gap===1?0:5.4,w,cut,cut+3]]:[])
      for(let edge of [-1,1]){
        if(edge===k)continue
        const z=center+edge*(w/2-.1)
        const base=Math.sign(z)===s?soffit+(8+6)*course:soffit
        box(s*33.47,(49.8+base)/2,z,3.05,49.8-base,.23,pale)
      }
    }
    box(33.58*s,14.45,8*s,2.55,8.5,2.55,pale)
    masonry(facade(34.94*s,8*s,a),1,2.2,0,[[0,2.2,11,64]],true)
    const face=s===1?0:PI

    box(0,42.4,19*s,15.6,.18,2.6,frame)
    curtain(0,17*s,face,11.2,42,46.25,9,2)
    for(let t of [-1,1])curtain(t*19.67,19.68*s,face,23.85,deck,soffit,22,2)
    curtain(31.56*s,0,a,39.4,deck,soffit,36,2)
  }
  atrium()
  for(let s of [-1,1])box(18.5*s,7.55,0,25.8,5.28,39.15,dark)
  for(let j=0;j<8;j++){
    const x=(j-3.5)*1.1,hand=j%2?-1:1
    windowBox(x,6.35,-20.32,1.05,2.84,.11,'#375d72')
    box(x-.54,6.35,-20.4,.065,2.84,.11,frame)
    box(x,5.22,-20.4,1.05,.55,.08,frame)
    box(x,6.52,-20.4,1.05,.19,.06,'#468ca6')
    box(x+hand*.36,6.23,-20.48,.046,.68,.09,'#dee1dc')
  }
  box(0,7.78,-20.4,8.87,.115,.12,frame)
  box(0,8.5,-20.6,9.75,.38,1.65,frame)
  for(let s of [-1,1])box(s*4.71,6.7,-20.6,.33,3.55,1.65,frame)
  rooftop()
}

// Six sawtooth skylights, recessed service roof, four plant enclosures,
// and grouped supply ducts. Approximate extents from aerial t58_5.
function rooftop(){
  box(0,42.52,0,11.2,.24,38,'#a78167')
  for(let i=0;i<6;i++){
    const z=-6.5+i*2.6
    box(0,43.12,z,9.7,.18,2.85,'#dcd4c4',0,-.45)
    box(0,43.18,z+1.27,9.6,1.24,.12,'#486272')
  }
  for(const s of [-1,1]){
    box(s*18.8,44.89,0,26.55,.18,38.3,'#8b8b86')
    for(const side of [-1,1]){
      // Link the roof edge to the inset wall, including the corner bays.
      box(s*21.04,44.8,side*20.55,21.98,.22,2.96,'#898780')
      for(let z of [side*15.75,side*3.38]){
        box(s*33.37,44.76,z,2.59,.2,Math.abs(z)>9?13.18:6.76,'#878781')
      }
      box(s*33.31,44.74,side*20.52,2.78,.24,3.24,'#848483')
      for(let t of [-1,1]){
        box(s*17.62,46.11,side*9.06+t*1.35,4.42,.9,1.03,'#8f9d9f')
        box(s*16.85,46.11,side*14.9+t*1.1,5.16,1.06,1.39,'#bd7b4b')
      }
      const z=side*9.1, x=s*11.05
      box(x,47.15,z,9.7,4.5,8.4,pale)
      box(x,49.42,z,9.23,.06,8,'#898785')
      for(const t of [-1,1]){
        box(x+t*4.74,49.55,z,.24,.5,8.4,trim)
        box(x,49.55,z+t*4.09,9.7,.5,.24,trim)
        box(x+t*2.14,49.6,z,2.51,.33,4.45,'#b4c1c1')
        for(let i=-1;i<=1;i++)box(x+t*2.14,49.78,z+1.35*i,2.36,.04,.12,'#51575a')
      }
    }
    for(const z of [-15,-6,5,15]){
      for(let k=0;k<3;k++){
        const x=(24+k*3)*s
        box(x,45.74,z,2.65,1.56,4.32,'#abab9f')
        for(let i of [-1,1]){
          box(x,46.57,z+i,2.43,.13,1.85,'#809699')
          cyl(x,46.65,z+i,.73,.08,'#45555c')
        }
      }
      box(s*25,46.12,z-2.7,11.3,1.04,1.14,'#b57949')
    }
    box(s*19.95,46.12,0,1.51,1.2,37.4,'#a76944')
    for(let z=-17;z<18;z+=4)box(s*19.95,45.28,z,1.3,.64,.3,'#71706b')
    for(let i=-9;i<=9;i++)box(s*19.95,46.79,i*2,1.6,.13,.12,'#c0bbad')
  }
}

// The bridge lands on a low forecourt. The entire ascent to level 2 is
// on the planted stairs, not on the vehicular bridge deck.
const landing=.12, stairBase=-44, stairTop=-29
function stairProfile(){
  const sections=[]
  let z=stairBase
  for(let i=0;i<32;i++){
    const run=i===10||i===21?1.5:.4
    const y=landing+(deck-landing)*(i+1)/32
    sections.push({start:z,stop:z+run,y})
    z+=run
  }
  return sections
}
const flights=stairProfile()
function stairHalf(z){return 7+(stairTop-z)*.25}
const curveBanks=[]
function entry(){
  curveBanks.length=0
  // Protect the edge of the forecourt at the waterline.
  for(let s of [-1,1]){
    box(s*23,-.18,-46.5,32,.6,5,'#b5aa95')
    for(let i=0;i<7;i++){
      const x=(10+i*4)*s
      box(x,.25,-48.68,4,.34,.73,'#cfbf9f')
      box(x,.52,-48.68,4,.35,.61,'#789437')
      for(let k of [-1.55,-.51,.51,1.55])bush(x+k,.72,-48.68,.47,.32,.46,'#799833')
    }
    block(s*23,-48.68,32,.73)
    paving(s*27,.02,-36.55,24,.11,15.08,'#d2ccbf')
    box(s*36.4,.015,-41.3,5.15,.15,6,'#d3ccba')
    // Single curved bank to connect the north paving to the existing lake path.
    const bank=new T.Shape()
    bank.moveTo(s*38.9,49)
    if(s<0){
      bank.bezierCurveTo(-59,49,-64,45,-63,28)
      bank.lineTo(-58,28)
      bank.bezierCurveTo(-59,42,-56,44,-38.9,44)
    }else{
      bank.bezierCurveTo(51,47,65,50,69,30)
      bank.lineTo(64,29)
      bank.bezierCurveTo(61,45,52,42,38.9,44)
    }
    bank.closePath()
    curveBanks.push(bank.getPoints().map(v=>[v.x,-v.y]))
    const walk=new T.Mesh(new T.ExtrudeGeometry(bank,{bevelEnabled:false,depth:.54}),new T.MeshLambertMaterial({color:'#d2ccbf'}))
    walk.rotation.x=-PI/2;walk.position.y=-.43;walk.receiveShadow=true
    scene.add(walk)
  }
  box(0,.035,-46.5,14,.17,5,'#d5cec0')
  for(let i=-15;i<=15;i++)box(i*2.4,.126,-46.5,.46,.018,5,'#aba8a1')
  for(let {start,stop,y} of flights){
    const z=(start+stop)/2,w=stairHalf(z)
    paving(0,y*.5,z,w*2,y,stop-start+.002,'#dfdcd5')
    box(0,y-.1,start-.005,w*2,.073,.02,'#a09d99')
    for(let side of [-1,1]){
      box((w+1.1)*side,y*.5+.2,z,2.3,y+.4,stop-start+.01,pale)

      const cx=side*(w+1.15),col=y>2.6?'#769141':'#758142'
      bush(cx,y+.53,z,.76,.27,.44,col)
      if(stop-start>1){
        bush(cx,y+.55,start+.25,.85,.33,.84,'#6a8d40')
        bush(cx,y+.55,stop-.25,.85,.33,.84,'#74873d')
      }
    }
  }
  for(let side of [-1,1]){
    for(const [a,b,h,k] of [[-44,-40,0,11],[-40,-38.5,11,11],[-38.5,-34.5,11,22],[-34.5,-33,22,22],[-33,-29,22,32]]){
      for(let dx of [.08,2.2])bar([side*(stairHalf(a)+dx),.84+h*.15,a],[side*(stairHalf(b)+dx),.84+k*.15,b],.28,trim)
    }
    for(let i of [2,10,15,21,28]){
      const {start:z,y}=flights[i],x=side*(stairHalf(z)+1.2)
      box(x,y+1.33,z,.13,1.85,.13,'#596776')
      box(x,y+2.29,z,.14,.64,.14,'#f3f0d9')
    }
    const a=Math.atan2(-side*.25,1)
    block(side*10,-36.5,2.06,15.5,-a)
    // Low planting is behind the two return paths, not on the terrace.
    for(let k=0;k<3;k++){
      const x=(17+7.7*k)*side
      box(x,.07,-36.5,7.85,.08,14.9,'#8da84c')
      for(let n=0;n<4;n++)bush(x+side*(n-1.5)*1.82,.37,-42.8,1,.45,1,'#718d38')
      tree(x,-38.6,4.3+k*.71,'green',.09)
    }
    for(let n=0;n<4;n++){
      const x=side*(9.1+n*8.55)
      box(x,5.25,-26,1.87,.67,1.37,'#926d4a')
      for(let j=-3;j<=3;j++)box(x+j*.25,5.25,-26.7,.046,.69,.047,'#b78452')
      bush(x,5.76,-26,.78,.5,.81,'#72973e')
      block(x,-26,1.87,1.4)
    }
  }
}
// TJAD 01. The upper concourse bridges a deep ground-floor entrance facing
// the southern street. Keep its inner glazing away from the terrace above.
function southHall(){
  const reveal='#77756f',metal='#8f9696'
  box(0,4.54,18.98,24,.76,5.16,pale)
  paving(0,.016,24.05,25.16,.073,15.07,'#d6d3cb')
  for(let i=-3;i<=3;i++)box(3.24*i,.057,26.18,.44,.009,10.46,'#918d86')
  for(const s of [-1,1]){
    curtain(24.45*s,20.71,0,24.9,.09,4.29,19,2)
    box(24.5*s,2.36,18.58,25,4.72,3.95,'#958f87')
    block(24.5*s,18.87,25,4.43)
    box(10.54*s,2.08,18.83,.57,4.16,4.5,reveal)
    block(10.54*s,18.83,.57,4.5)
    for(let j=0;j<3;j++){
      const x=s*(7.43+j*.84)
      bar([x,.064,19.5],[x,.064,24.24],.048,metal)
      bar([x,.74,19.5],[x,.74,24.24],.048,metal)
      for(let z of [19.5,21.87,24.24])cyl(x,.41,z,.045,.73,metal)
      block(x,21.87,.065,4.74)
    }
    for(let j=0;j<3;j++)box(s*5.15,4.117,17.5+j*1.43,7.5,.044,.079,'#dad8bb')
    for(let j=0;j<4;j++){
      const x=s*(1.82+j*2.36)
      sphere(x,.37,28,.33,.332,.33,'#a5a6a1')
      block(x,28,.6,.6)
    }
  }
  for(let j=-11;j<=11;j++)box(j*.9,4.141,19.02,.043,.044,4.93,'#676762')
  curtain(0,16.77,0,23.98,.08,4.1,20,2)
  box(0,2.91,16.96,5.32,.16,.31,'#aba58f')
  for(let j=-2;j<2;j++){
    const u=(j+.5)*1.18
    windowBox(u,1.47,17.01,1.13,2.72,.13,'#2c4550')
    box(u+.586,1.46,17.06,.089,2.84,.19,metal)
    box(u+(j%2?.42:-.42),1.38,17.21,.036,.95,.065,'#c4c7c1')
    box(u,1.62,17.13,1.15,.072,.045,'#81928f')
  }
  box(-2.36,1.46,17.06,.089,2.84,.19,metal)
  block(0,16.96,21,.26)
}

function podium(){
  // Keep the original entry height and the existing campus road setback.
  // The first floor envelope sits below the tower's cantilever.
  box(0,2.38,-5.95,74,4.76,45.2,'#a89c8a')
  paving(0,4.82,-4,74.1,.2,50,tile)
  for(let i=-9;i<=9;i++)box(i*4,4.926,-24,.047,.014,9.8,'#b3ada0')
  for(let i=0;i<3;i++)box(0,4.926,-28.5+i*3.5,73,.014,.055,'#b3ada0')
  southHall()
  curtain(0,-28.7,PI,73.8,.09,4.29,56,2)
  box(0,4.55,20.89,74,.72,1.5,pale)
  box(0,4.55,-28.89,74,.72,1.5,pale)
  for(let side of [-1,1]){
    for(let face of [-1,1]){
      const z=face<0?-28.9:20.9
      for(let i=0;i<4;i++){
        const x=(12+i*7.8)*side,h=4.55
        const p=[x+.98*side,.05,z+.9*face],q=[x-.98*side,h,z+.15*face]
        bar(p,q,1.14,pale)
        for(let j=0;j<9;j++){
          box(x+side*3.3,3.36+j*.11,z+(.8-.057*j)*face,7.82,.062,.43,'#aa9980')
        }
      }
      box(side*22.1,5.98,z,29.4,.071,.072,'#869398')
      box(side*22.1,5.1,z,29.4,.064,.069,'#869398')
      for(let k=0;k<=19;k++)box(side*(7.43+1.55*k),5.45,z,.039,1.08,.058,'#74828c')
      block(side*22.1,z,29.4,.12)
    }
  }
  // West planted terrace. The east pair frames the ground-level conference entrance.
  slope(-1,-29,-5,'grass')
  slope(-1,-5,-2.7,'stair')
  slope(-1,-2.7,2,'seat')
  slope(-1,2,21,'grass')
  for(let [from,to,kind] of [[-29,-17,'grass'],[-17,-14.5,'stair'],[-14.5,-10,'seat'],[-10,-8.2,'grass'],[8.2,10,'grass'],[10,14.5,'seat'],[14.5,17,'stair'],[17,21,'grass']]){
    slope(1,from,to,kind)
  }
  paving(53,.02,0,32,.055,16.44,tile)
  for(let i=0;i<8;i++)box(39+4*i,.055,0,.095,.022,16.4,'#b8b2aa')
  curtain(37.1,0,-PI/2,16.4,.12,8.8,10,3)
  box(34.35,9.15,0,5.8,.7,16.4,pale)
  for(let side of [-1,1]){
    box(34.35,6.95,side*8,5.78,4.24,.38,pale)
    box(37.4,1.65,side*1.5,.2,3.23,.12,trim)
    windowBox(37.48,1.65,side*.74,.14,3.23,1.43,'#253e49')
    box(37.62,1.45,side*.14,.086,.97,.049,'#b1b3aa')
    box(37.59,1.68,side*.75,.045,.12,1.41,'#4f8492')
    for(let i=0;i<3;i++)box(37.29,3.25+i*1.13,side*4.5,.16,.086,6.87,frame)
  }
  block(37,0,.36,16.4)
  for(let z of [-29,21]){
    for(let s of [-1,1])block(s*(37+run(s)/2),z,run(s),.16)
  }
  entry()
}
function run(s){return s>0?30:22}
function slope(s,z0,z1,kind){
  const length=run(s), x=s*(37+length*.5),z=(z0+z1)/2,d=z1-z0
  const a=-s*Math.atan2(deck,length)
  const width=Math.hypot(length,deck)
  if(kind==='grass'){
    turfBox(x,deck/2-.115,z,width,.24,d,a)
    for(const v of [z0+.09,z1-.09]){
      box(x,deck/2+.08,v,width,.35,.19,trim,0,0,a)
    }
    for(let i=0;i<3;i++){
      const dx=length*(i*2+1)/6
      box(s*(37+dx),deck*(1-dx/length)+.1,z,.32,.25,d*.72,tile)
      box(s*(37+dx+.56),deck*(1-dx/length)+.09,z,.85,.43,d*.65,'#719049')
      const count=Math.ceil(d*.65)
      for(let j=0;j<count;j++)bush(s*(37+dx+.55),deck*(1-dx/length)+.26,z+(j-(count-1)*.5)*.96,.53,.29,.51,j%3===1?'#536837':'#68763d')
    }
  }else{
    const steps=kind==='stair'?30:10
    for(let i=0;i<steps;i++){
      const h=deck*(steps-i)/steps
      const u=s*(37+(i+.5)*length/steps)
      paving(u,h*.5,z,length/steps+.002,h,d,kind==='seat'?'#dad8d3':'#d3d2cd')
      box(u+s*(length/steps*.5-.04),h-.015,z,.095,.033,d,'#e2e0d7')
    }
    paving(s*(37+length+1.65),.012,z,3.33,.06,d,'#d7d4cb')
    if(kind==='seat'){
      const sign=z<0&&s>0?-1:1
      const edge=z+(s<0?1:-sign)*(d/2+.13)
      for(let i=0;i<3;i++){
        const dx=length*(i+.67)/3,base=deck*(1-dx/length)
        box(s*(37+dx),base+.34,edge,.19,.64,.19,'#464c4c')
        box(s*(37+dx),base+.42,edge,.2,.34,.2,'#f1ebdb')
      }
    }
  }
  for(const v of [z0,z1]){
    if(![-29,21,-8.2,8.2].includes(v))continue
    // Close the triangular ends of the sloped lawn without floating edges.
    const end=new T.Shape()
    end.moveTo(0,0);end.lineTo(0,deck);end.lineTo(length*s,0);end.closePath()
    const wall=new T.Mesh(new T.ExtrudeGeometry(end,{bevelEnabled:false,depth:.18}),new T.MeshLambertMaterial({color:pale}))
    wall.position.set(s*37,0,v-.09)
    wall.castShadow=wall.receiveShadow=true
    scene.add(wall)
  }
}

export function library(){
  block(0,-1.62,63.4,36.54,0,true,49.8)
  block(0,-20.67,9.74,.9)
  podium()
  tower()
  bridge()
  lakeside()
  shore()
}
export function bridgeY(z){
  const t=clamp((z+90)/41,0,1)
  return landing*t+1.35*Math.sin(t*PI)
}
import {shore,shoreLevel} from './shore.js'
export function surface(x,z){
  if(z>=16.65&&z<31.58&&Math.abs(x)<12.58)return .05
  if(Math.abs(x)<=7&&z>=-90&&z<=-49)return bridgeY(z)
  if(Math.abs(x)<=39&&z>=-49&&z<=stairBase)return landing
  if(z>=-49&&z<=-28&&Math.abs(x)>39&&Math.abs(x)<70&&curveBanks.some(p=>inside(x,z,p)))return .11
  if(z>stairBase&&z<stairTop&&Math.abs(x)<stairHalf(z)+2.25){
    return flights.find(step=>step.stop>=z)?.y??deck
  }
  if(z>=stairTop&&z<=21&&Math.abs(x)<37+run(Math.sign(x))){
    if(x>=37&&Math.abs(z)<8.2)return .05
    const ratio=clamp(1-(Math.abs(x)-37)/run(x),0,1)
    if(Math.abs(x)>37){
      const rough=x<0?z>-2.7&&z<2:Math.abs(z)>10&&Math.abs(z)<14.5
      const stair=x<0?z>=-5&&z<=-2.7:Math.abs(z)>=14.5&&Math.abs(z)<=17
      if(rough||stair){
        const steps=stair?30:10
        return deck*Math.ceil(ratio*steps)/steps
      }
    }
    return deck*ratio
  }
  if(Math.abs(z+80)<3.1&&x>=73&&x<=108)return crossDeck(x)
  if(Math.hypot(x+128,z+12)<16.8)return Math.max(plazaLevel(x,z),shoreLevel(x,z))
  return shoreLevel(x,z)
}
function crossDeck(x){
  return .95*Math.sin((x-73)*PI/35)+.07
}
function bridge(){
  const profile=new T.Shape()
  profile.moveTo(-90,-.55)
  for(let i=-90;i<=-49;i++)profile.lineTo(i,bridgeY(i)-.19)
  profile.lineTo(-49,-.55);profile.lineTo(-55,-.55)
  profile.absellipse(-66,-.22,11,1.16,0,PI,false,0)
  profile.lineTo(-77,-.55);profile.closePath()
  const arch=new T.Mesh(new T.ExtrudeGeometry(profile,{depth:13.72,curveSegments:36,bevelEnabled:false}),new T.MeshLambertMaterial({color:'#ccbfa9'}))
  arch.rotation.y=-PI/2;arch.position.x=6.86;arch.castShadow=arch.receiveShadow=true;scene.add(arch)
  for(const s of [-1,1]){
    const q=t=>[6.87*s,-.22+1.22*Math.sin(t),-66+11.1*Math.cos(t)]
    for(let i=0;i<42;i++)bar(q(i*PI/42),q((i+1)*PI/42),.17,trim)
  }
  for(let i=0;i<41;i++){
    const z=i-90,h=bridgeY(z),h2=bridgeY(z+1),y=(h+h2)*.5
    box(0,y-.21,z+.5,14,.42,1.017,'#757479',0,-Math.atan(h2-h))
    // A narrow offset keeps the default walking line free of the median.
    if(i>=3&&i<36&&(i<10||i>12)){
      box(1.27,y+.077,z+.5,1.23,.18,1.03,'#b0a894',0,-Math.atan(h2-h))
      bush(1.27,y+.41,z+.5,.65,.34,.81,i%2?'#819b33':'#799532')
    }
    for(let s of [-1,1]){
      const x=s*6.72
      bar([x,h+.19,z],[x,h2+.19,z+1],.34,'#bfb9ad')
      bar([x,h+1.09,z],[x,h2+1.09,z+1],.15,'#264b57')
      bar([x,h+.96,z],[x,h2+.96,z+1],.081,'#365866')
      box(5.85*s,y-.02,z+.5,2.19,.24,1.015,tile,0,-Math.atan(h2-h))
      if(i%4===0){
        box(x,h+.62,z,.56,1.16,.6,pale)
        box(x,h+1.23,z,.65,.14,.69,trim)
        box(x-.29*s,h+.67,z,.035,.7,.41,'#64807e')
      }
      for(let k=0;k<4;k++)box(x,h+.61+(h2-h)*k/4,z+k/4,.052,.72,.052,frame)
      if(i%12===4)lamp(x,z,h,true)
    }
  }
  for(const s of [-1,1])block(6.66*s,-69.5,.48,41)
  block(1.27,-83.5,1.23,7)
  block(1.27,-65.5,1.23,23)
  // Independent pedestrian bridge at t35.5. Align slab tops and both
  // guards to the same walk profile. Rail collisions stop side exits.
  for(const s of [-1,1])block(90.5,-80+s*3,35,.128)
  for(let x=73;x<108;x++){
    const a=crossDeck(x),b=crossDeck(x+1),tilt=Math.atan2(b-a,1)
    const y=(a+b)/2,t=.218
    box(x+.5+t*Math.sin(tilt),y-t*Math.cos(tilt),-80,Math.hypot(1,b-a)+.003,t*2,6.3,tile,0,0,tilt)
    for(const s of [-1,1]){
      const z=-80+s*3
      cyl(x,y+.54+(a-b)*.5,z,.053,1.08,frame)
      if(x===107)cyl(x+1,b+.54,z,.053,1.08,frame)
      for(const h of [.12,.69,1.04])bar([x,a+h,z],[x+1,b+h,z],h===1.04?.098:.048,frame)
      for(const q of [.25,.5,.75])box(x+q,a+(b-a)*q+.41,z,.028,.59,.028,frame)
      bar([x,a+.047,z+s*.025],[x+1,b+.047,z+s*.025],.133,'#b7b7ab')
    }
  }
}
// 71590140 r/b/d + 71472799 l + t16.4. East is the lake, west the raised lawn.
const plazaStart=1.46, plazaRise=.15, plazaStep=.405
function plazaLevel(x,z){
  const a=Math.abs(Math.atan2(z+12,x+128)),r=Math.hypot(x+128,z+12)
  if(r>13&&a<1.1)return 0
  // Radial treads meet two short flights tangential to the shoreline.
  const steps=clamp(Math.min(1+Math.floor((r-8.85)/plazaStep),1+Math.floor((a-1.1)/.04)),0,9)
  const h=r<4.23 ? .5:.62+steps*plazaRise
  return r>13?h*clamp((16.8-r)/3.8,0,1):h
}
function lakeside(){
  const point=(a,r,y)=>[-128+r*Math.cos(a),y,-12+r*Math.sin(a)]
  const group=new T.Group()
  group.name='静思广场 · 地球演化'
  scene.add(group)
  function add(g,mat){
    const m=new T.Mesh(g,mat)
    m.receiveShadow=m.castShadow=true;group.add(m)
    return m
  }
  // Indexed segments share a material. Flat radial facets retain the stone joints.
  const pos=[],col=[],index=[]
  function quad(p,q,s,t,tone){
    const start=pos.length/3,c=new T.Color(tone)
    pos.push(...p,...q,...s,...t)
    for(let i=0;i<4;i++)col.push(c.r,c.g,c.b)
    index.push(start,start+1,start+2,start,start+2,start+3)
  }
  function arc(r,R,lo,hi,a,b,tone,n=64,outer=hi){
    const edge=v=>[point(v,r,lo),point(v,r,hi),point(v,R,outer),point(v,R,lo)]
    let l=edge(a)
    if(b-a<TAU-.001)quad(...l,tone)
    for(let i=1;i<=n;i++){
      const m=edge(a+(b-a)*i/n)
      if(lo!==hi)quad(l[0],m[0],m[1],l[1],tone)
      quad(l[1],m[1],m[2],l[2],tone)
      if(lo>5)quad(l[0],l[3],m[3],m[0],tone)
      if(lo!==outer)quad(l[2],m[2],m[3],l[3],tone)
      l=m
    }
    if(b-a<TAU-.001)quad(...l.reverse(),tone)
  }
  const gray='#b5aea4',rim='#d5cbbb',steel='#536879',silver='#9aa8af'
  // Recessed inlay and raised concentric granite band.
  arc(.001,4.245,0,.49,0,TAU,gray,144)
  arc(4.23,4.43,0,.62,0,TAU,rim,144)
  arc(4.43,5.36,0,.62,0,TAU,'#b8a087',144)
  arc(5.36,13,0,.602,0,TAU,'#c8c2b7',144)
  const pavers=canvas(512)
  pavers.fillStyle='#979289';pavers.fillRect(0,0,512,512)
  for(let i=0;i<12;i++)for(let j=-1;j<6;j++){
    pavers.fillStyle=['#d4cfc4','#cfc9bf','#cac7bf','#d5d2c9','#d7d1c6'][Math.abs(i*17+j*7+i*j)%5]
    pavers.fillRect((j+i%2*.5)*512/6+1,i*512/12+1,84,41.4)
  }
  const pavingMap=texture(pavers)
  pavingMap.repeat.set(7.3,7.3)
  const path=add(new T.RingGeometry(5.36,13,144),new T.MeshStandardMaterial({map:pavingMap,roughness:.89}))
  path.position.set(-128,.62,-12);path.rotation.x=-PI/2;path.castShadow=false
  for(let i=0;i<9;i++){
    const a=1.1+i*.04,r=8.85+i*plazaStep,h=.62+(i+1)*plazaRise
    // Nested steps also form both end returns. Keep end faces separate.
    arc(r,13,h-plazaRise,h,a,TAU-a,i%2?'#c4bdb2':'#d1cabc',90)
    arc(r-.018,r+.064,h-.038,h+.005,a,TAU-a,rim,90)
    for(const s of [-1,1]){
      const b=s*a
      arc(13,16.8,-.02,h,b,b+s*.04,'#829263',2,0)
    }
  }
  arc(13,16.8,-.02,1.97,plazaStart,TAU-plazaStart,'#81935d',84,0)
  // Open central landing and separate louvred roofs, each five steel bays.
  for(const s of [-1,1]){
    const a=s===1?1.47:PI+.31,b=s===1?PI-.31:TAU-1.47
    for(let i=0;i<=5;i++){
      const v=a+(b-a)*i/5,[x,,z]=point(v,11.93,0)
      box(x,3.52,z,.35,3.85,.33,steel,v)
      block(x,z,.35,.33,v,false,5.55)
      bar(point(v,10.02,5.41),point(v,13.06,5.41),.145,steel,false,.23)
    }
    for(const r of [10.15,11.92,12.95]){
      arc(r-.075,r+.075,5.39,5.62,a,b,steel,30)
      arc(r-.09,r+.09,5.62,5.675,a,b,silver,30)
    }
    for(let i=1;i<=54;i++){
      const v=a+(b-a)*i/55
      bar(point(v,10.24,5.61),point(v,12.87,5.61),.071,i%3?'#92704e':'#a17e58',false,.15)
    }
    for(const [v,r] of [[1.29,7.74],[1.002,10.9]]){
      const [x,,z]=point(s*v,r,0)
      cyl(x,.862,z,.935,.48,gray);cyl(x,1.095,z,.977,.085,rim)
      cyl(x,1.139,z,.82,.025,'#674f38')
      block(x,z,1.55,1.55,v*s,false,1.14);tree(x,z,4.7,'green',1.15)
      for(let i=0;i<3;i++){
        const t=i*TAU/3
        bar([x+.67*Math.cos(t),1.15,z+.67*Math.sin(t)],[x,2.98,z],.032,'#66533e',true)
      }
    }
  }
  // Three stepped basins and their dry lakeside walk. Collision follows the arc,
  // leaving a continuous passage around both ends and along the railing.
  arc(5.44,5.91,.62,1.025,-.69,.69,'#b7aa98',36)
  arc(5.41,5.96,1.025,1.09,-.69,.69,'#d1bda6',36)
  for(const [i,r] of [5.9,7.39,8.88].entries()){
    const y=.94-i*.13
    arc(r,r+1.52,.622,y,-.505,.505,i%2?'#496362':'#49686a',38)
    arc(r+1.39,r+1.55,.62,y+.047,-.505,.505,gray,38)
    arc(r+1.37,r+1.57,y+.047,y+.09,-.505,.505,rim,38)
  }
  for(const a of [-.505,.505]){
    const [x,,z]=point(a,8.13,0)
    box(x,.848,z,4.67,.45,.225,'#c7bbaa',a)
    box(x,1.079,z,4.72,.06,.27,rim,a)
  }
  for(let i=-5;i<=5;i++){
    const a=i*.095,[x,,z]=point(a,7.99,0)
    block(x,z,5.05,.97,a,false,1.1)
  }
  // Spray profiles and irregular beads, frozen at the height seen in face b.
  for(let i=0;i<4;i++){
    const a=(i-1.5)*.219,h=i===1||i===2?1.12:.71
    const [x,,z]=point(a,8.07,0)
    cyl(x,.82,z,.138,.08,steel)
    for(let k=0;k<5;k++){
      const t=k*2.4+i
      const dx=.108*Math.cos(t),dz=.108*Math.sin(t),y=.83+h*(1-k*.051)
      bar([x,.82,z],[x+dx,y,z+dz],.061,'#ccdee4',true)
      sphere(x+dx,y-.13,z+dz,.083,.21,.08,'#e0ebee')
      sphere(x+dx*1.73,y-.292,z+dz*1.73,.027,.066,.022,'#b7dae3')
    }
  }
  arc(12.75,12.965,.62,.728,-.682,.682,gray,48)
  for(const h of [.812,1.464,1.662])arc(12.835,12.874,h,h+.036,-.68,.68,silver,48)
  for(let i=0;i<=112;i++){
    const a=-.68+1.36*i/112,[x,,z]=point(a,12.85,0),post=i%8===0
    cyl(x,1.184,z,post ? .034:.012,post ? .96:.64,steel)
    if(post&&i<112){
      const [u,,v]=point(a+.68/14,12.85,0)
      block(u,v,.11,1.26,a+.68/14,false,1.7)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.setIndex(index)
  add(g,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,roughness:.84}))

  // Hand drawn land silhouettes for the paving, no administrative borders.
  const land=[
    [[-168,-66],[-151,-71],[-132,-69],[-117,-70],[-109,-60],[-86,-70],[-78,-61],[-95,-54],[-81,-52],[-69,-59],[-57,-54],[-68,-48],[-66,-44],[-75,-39],[-81,-31],[-81,-25],[-86,-31],[-98,-27],[-95,-18],[-87,-21],[-88,-15],[-82,-9],[-78,-8],[-83,-8],[-92,-16],[-104,-20],[-114,-31],[-111,-24],[-118,-31],[-124,-42],[-122,-49],[-130,-54],[-143,-60],[-161,-55],[-152,-61]],
    [[-81,-9],[-72,-12],[-60,-8],[-51,0],[-35,6],[-41,19],[-49,26],[-59,36],[-66,54],[-75,53],[-73,43],[-70,33],[-71,19],[-82,4]],
    [[-17,-16],[-9,-30],[10,-37],[25,-31],[33,-30],[41,-12],[51,-12],[43,0],[39,10],[31,24],[20,35],[14,29],[9,14],[12,4],[8,-4],[0,-5],[-9,-4]],
    [[-9,-36],[-5,-44],[1,-44],[-4,-48],[9,-55],[12,-57],[6,-61],[17,-70],[28,-71],[29,-61],[39,-67],[45,-65],[58,-70],[69,-69],[78,-74],[103,-77],[110,-72],[128,-72],[141,-70],[158,-71],[175,-66],[161,-60],[156,-50],[151,-58],[143,-59],[135,-54],[140,-46],[129,-41],[126,-34],[122,-40],[119,-32],[123,-29],[118,-23],[106,-20],[109,-11],[104,-8],[100,-15],[103,-2],[98,-7],[96,-16],[89,-22],[81,-15],[77,-7],[71,-19],[66,-25],[57,-26],[49,-30],[57,-20],[46,-13],[36,-30],[35,-36],[26,-36],[24,-41],[23,-36],[18,-42],[12,-45],[17,-39],[15,-37],[9,-44],[4,-42],[3,-37]],
    [[112,23],[122,17],[132,12],[137,17],[142,11],[153,25],[151,35],[140,38],[134,33],[128,31],[115,35]],
    [[-53,-59],[-67,-72],[-54,-81],[-22,-80],[-28,-69]],[[130,-31],[140,-41],[144,-44],[141,-35]],
    [[95,-5],[107,5],[115,8],[103,6]],[[110,1],[116,-7],[119,3],[115,6]],[[134,1],[149,6],[150,10],[139,7]],
    [[-8,-51],[-5,-58],[2,-51]],[[49,12],[48,23],[44,24]],[[166,46],[177,37],[174,42]]
  ]
  function continents(c,fill,edge){
    c.fillStyle=fill;c.strokeStyle=edge;c.lineWidth=.71
    for(const coast of land){
      c.beginPath()
      for(const p of coast)c.lineTo(...p)
      c.closePath();c.fill();c.stroke()
    }
  }
  const c=canvas(1024)
  c.fillStyle='#ac9381';c.fillRect(0,0,1024,1024)
  c.save();c.translate(512,512);c.rotate(PI/2);c.scale(2.74,3.29)
  continents(c,'#758598','#4b5863')
  c.restore()
  c.fillStyle='#4e423c83'
  for(let i=0;i<1024;i+=102.4){c.fillRect(i,0,1.45,1024);c.fillRect(0,i,1024,1.45)}
  const disk=add(new T.CircleGeometry(4.232,144),new T.MeshStandardMaterial({map:texture(c),roughness:.64}))
  disk.rotation.x=-PI/2;disk.position.set(-128,.502,-12);disk.castShadow=false

  // Keep the original era labels. The fine body copy and unobserved faces
  // are omitted. Paleogeography is stylised to the visible fronts only.
  const periods=[
    ['埃迪卡拉纪（635–541Ma）','雪球事件和动物起源'],
    ['寒武纪（541–485Ma）','生命大爆发'],
    ['三叠纪（252–201Ma）','二叠纪–三叠纪之交生物大灭绝'],
    ['古近纪（66–23Ma）','白垩纪–古近纪之交恐龙灭绝']
  ]
  const engrave=canvas(1024,512)
  const globes=canvas(1024,512)
  globes.fillStyle='#c8cccf';globes.fillRect(0,0,1024,512)
  globes.fillStyle='#939ea7';globes.strokeStyle='#76838b';globes.lineWidth=2
  for(const coast of [
    [[12,103],[43,91],[73,147],[64,208],[95,234],[145,242],[168,275],[208,241],[225,266],[221,321],[175,351],[126,337],[91,307],[31,291]],
    [[362,310],[431,252],[448,280],[533,291],[592,349],[544,372],[481,368],[449,420],[402,369]],
    [[688,97],[727,75],[798,103],[816,153],[843,167],[859,233],[907,250],[871,300],[847,282],[823,305],[796,355],[780,307],[735,261],[719,218],[752,180],[701,151]],
    [[928,219],[953,187],[984,200],[974,254],[945,269]]
  ]){
    globes.beginPath()
    for(const p of coast)globes.lineTo(...p)
    globes.closePath();globes.fill();globes.stroke()
  }
  globes.fillStyle='#4c5b65ab'
  for(let i=0;i<24;i++)globes.fillRect(i*1024/24,0,1.48,512)
  for(let i=0;i<12;i++)globes.fillRect(0,i*512/12,1024,i===6?2.4:1.5)
  globes.fillStyle='#475762';globes.font='17px serif'
  for(const x of [257,584])globes.fillText('泛 大 洋',x,196)
  const globeMat=new T.MeshStandardMaterial({map:texture(globes),roughness:.56})
  const globe=new T.SphereGeometry(.46,32,20)
  const labels=new T.BufferGeometry(),coords=[],uv=[],ix=[]
  for(let i=0;i<4;i++){
    const a=(i-1.5)*.392,[x,,z]=point(a,5.14,0)
    box(x,1.014,z,.75,.788,.95,'#a3a3a1',a)
    box(x,1.411,z,.772,.056,.97,'#817f7d',a)
    box(x,1.497,z,.865,.116,1.055,'#b6b6b4',a)
    const ball=add(globe,globeMat)
    ball.position.set(x,1.977,z);ball.rotation.y=-a+[.35,.07,2.52,4.1][i]
    block(x,z,.79,1,a,false,2.44)
    engrave.fillStyle='#842e31';engrave.textAlign='center'
    for(let j=0;j<2;j++){
      engrave.font=(j===0?'bold 26px':'bold 23px')+' "Microsoft YaHei",sans-serif'
      const u=(i%2)*512,v=(i>>1)*256+j*128
      engrave.fillText(periods[i][j],u+256,v+74,450)
      const [cx,,cz]=point(a,j===0?4.704:4.761,0),y=j===0?1.497:1.283
      const k=coords.length/3
      for(const [e,f] of [[0,0],[1,0],[1,1],[0,1]]){
        const [px,pz]=pt(cx,cz,a,0,(e-.5)*.965)
        coords.push(px,y+(f-.5)*.235,pz)
        uv.push((u+512*e)/1024,1-(v+128*(1-f))/512)
      }
      ix.push(k,k+1,k+2,k,k+2,k+3)
    }
  }
  labels.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  labels.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  labels.setIndex(ix)
  const marks=add(labels,new T.MeshBasicMaterial({map:texture(engrave),alphaTest:.23,side:T.DoubleSide}))
  marks.castShadow=false
}

