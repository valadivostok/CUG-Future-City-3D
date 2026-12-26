import * as T from 'three'
import {scene,block,bar,box,glow,bush} from './world.js'
import {limestone,lobbyPane,paving,pavingStone} from './library-finish.js'
import {hallBack,hallX,hallZ,hallWidth,hallNorth,hallSouth,southEdge,eastToe,
  lobbyDepth,lobbyWidth,southFlare} from './library-east-plan.js'

const stone='#e4daca',cap='#f2ecdf',metal='#26353d',dark='#162530'
const glassTop=8.94
// The short black vestibule stands proud of the 13-bay curtain wall.
// Its projecting jambs and head keep the doors dark even when the reading
// lights are on, as in the northeast dusk view (TJAD 33, elevation 48).
function vestibule(){
  const x=hallX+lobbyDepth,w=lobbyWidth,z=hallZ
  block(x-lobbyDepth/2,z,lobbyDepth,w,0,false,2.93)
  box(x-lobbyDepth/2,1.47,z,lobbyDepth,2.86,w,dark)
  box(x-.59,2.88,z,1.64,.25,w+.22,metal)
  box(x+.16,2.77,z,.095,.078,w+.17,'#61717a')
  const pitch=(w-.48)/4
  for(let i=0;i<4;i++){
    const u=z+(i-1.5)*pitch
    box(x+.04,1.37,u,.067,2.49,pitch-.062,'#203b42')
    for(const s of [-1,1])box(x+.09,1.37,u+s*(pitch-.05)/2,.081,2.54,.052,metal)
    box(x+.11,1.28,u,.035,.084,pitch-.044,'#779797')
    const grip=u+(i%2?-1:1)*(pitch/2-.17)
    box(x+.18,1.29,grip,.042,.89,.038,'#c4cacc')
    for(const h of [.91,1.67])box(x+.14,h,grip,.1,.035,.035,metal)
  }
  for(const s of [-1,1]){
    box(x+.04,1.4,z+s*(w/2-.115),.33,2.71,.27,metal)
    box(x-.5,1.46,z+s*w/2,.82,2.18,.04,'#2d4952')
  }
  box(x+.93,.061,z,1.49,.019,w-.28,'#636665')
}

// Horizontal sections of the podium traced on TJAD 40/41. The lower
// piazza fans out to the south. A mesh follows the splay without steps
// in the retaining wall or triangular holes at the base of either lawn.
export function conferenceHall(deck,curtain){
  const a=hallBack,b=hallX,n=hallNorth,s=hallSouth,end=eastToe
  const pos=[],colors=[]
  function quad(p,q,r,t,tone){
    const col=new T.Color(tone)
    for(const point of [p,q,r,p,r,t]){
      pos.push(...point);colors.push(col.r,col.g,col.b)
    }
  }
  const along=(x0,x1,z0,z1,y0,y1,width,col)=>{
    const dx=x1-x0,dz=z1-z0
    box((x0+x1)/2,(y0+y1)/2,(z0+z1)/2,Math.hypot(dx,dz),y1-y0,width,col,Math.atan2(dz,dx))
  }
  // Extend the upper terrace up to the head of the two short flights.
  const dx=b-37
  limestone(37+dx/2,deck/2-.085,-4,dx,deck-.17,49.88,stone)
  paving(37+dx/2,deck-.1,-4,dx,.2,50,'#dbd7cc')
  for(const z of [-28.95,20.95]){
    box(37+dx/2,deck+.15,z,dx,.32,.26,stone)
    box(37+dx/2,deck+.331,z,dx,.055,.29,cap)
    for(let j=0;j<7;j++)box(38+j*2,2.33,z,1.93,3.8,.055,'#48595f')
    box(44,4.48,z,14,.68,.21,stone)
  }
  // Low planters along the east terrace, clear of the stair landings.
  for(const z of [-20,-10.4,-.8,8.8,18.4]){
    box(36.1,deck+.27,z,1.24,.54,1.72,'#8d785d')
    for(let j=-2;j<=2;j++)bush(36.1,deck+.76,z+j*.272,.53,.41,.43,'#5e763b')
    block(36.1,z,1.24,1.72,0,false,deck+1.17)
  }
  // Rising gallery. The north return is straight, the south follows the
  // oblique plan. Six shallow transverse roof steps sit inside the coping.
  const high=b+.64,rise=(glassTop-deck)/(b-a),soffit=x=>deck+rise*(x-a)
  const length=Math.hypot(high-a,soffit(high)-deck),angle=Math.atan(rise)
  const north=()=>n
  // Follow the splayed south return so that its terrace stays accessible.
  block((a+b)/2,(n+southEdge(a))/2,b-a,southEdge(a)-n,0,false,glassTop+.84)
  const spread=s-southEdge(a)
  block((a+b)/2,(s+southEdge(a))/2,Math.hypot(b-a,spread),.14,Math.atan2(spread,b-a),false,glassTop+.84)
  block(b,hallZ,.42,hallWidth,0,false,glassTop)
  for(const [edge,sign] of [[north,-1],[southEdge,1]]){
    const point=(x,h,d=0)=>[x,h,edge(x)+d*sign]
    for(let j=0;j<7;j++){
      const u=a+(b-a)*j/7,v=a+(b-a)*(j+1)/7
      quad(point(u,deck),point(v,deck),point(v,soffit(v)),point(u,soffit(u)),j%2?'#314956':'#3f5967')
      bar(point(v,deck,.035),point(v,soffit(v),.035),.084,metal)
    }
    bar(point(a,deck+.04),point(b,deck+.04),.14,metal)
    bar(point(a,deck),point(b,glassTop),.15,metal)
    quad(point(a,deck),point(high,soffit(high)),point(high,soffit(high)+.74),point(a,deck+.74),stone)
    quad(point(a,deck+.74),point(high,soffit(high)+.74),point(high,soffit(high)+.74,-.32),point(a,deck+.74,-.32),cap)
    quad(point(a,deck+.74,-.32),point(high,soffit(high)+.74,-.32),point(high,soffit(high)+.26,-.32),point(a,deck+.26,-.32),'#aea796')
    // Flush roof lawns beside the wedge, edged by a pale stone walk.
    const outer=sign<0?-15:14.86
    quad([a,deck+.046,outer],[b-.28,deck+.046,outer],point(b-.28,deck+.046,.19),point(a,deck+.046,.19),'#849553')
    along(a,b,outer,outer,deck,deck+.14,.19,cap)
    along(a,b,edge(a),edge(b),deck,deck+.14,.19,cap)
  }
  quad([a,deck,n],[a,deck,southEdge(a)],[high,soffit(high),southEdge(high)],[high,soffit(high),n],'#988d7d')
  quad([a,deck+.28,n],[a,deck+.28,southEdge(a)],[high,soffit(high)+.28,southEdge(high)],[high,soffit(high)+.28,n],'#82894d')
  quad([high,soffit(high),n],[high,soffit(high),southEdge(high)],[high,soffit(high)+.74,southEdge(high)],[high,soffit(high)+.74,n],stone)
  box(high-.115,soffit(high)+.74,hallZ,.32,.072,hallWidth+.31,cap)
  box((a+high)/2,(deck+soffit(high))/2+.296,hallZ-.96,length-.65,.08,11.9,'#999488',0,0,angle)
  for(let j=0;j<6;j++){
    const w=(b-a-.8)/6,u=a+.12+(j+.5)*w
    const h=soffit(u)+.69
    paving(u,h-.31,hallZ-.96,w-.01,.64,11.61,'#d4d2c9')
    box(u-w/2,h-.06,hallZ-.96,.045,.143,11.66,cap)
  }
  curtain(b,hallZ,-Math.PI/2,hallWidth,.1,glassTop,13,3,lobbyPane)
  for(let j=0;j<=13;j++)box(b+.16,.5*glassTop,n+hallWidth*j/13,.292,glassTop,.105,metal)
  vestibule()

  // A level, gridded stone apron reaches the north-south path. Match
  // the inner faces of the sloping planters to the paving boundaries.
  const h=x=>deck*(end-x)/(end-b)
  for(const [edge,sign,outer] of [[north,-1,-12.35],[southEdge,1,11.68]]){
    const point=(x,y,d=0)=>[x,y,edge(x)+d*sign]
    quad(point(b,0),point(end,0),point(end,.22),point(b,deck+.22),stone)
    quad(point(b,deck+.22),point(end,.22),point(end,.22,.22),point(b,deck+.22,.22),cap)
    quad(point(b,deck+.22,.22),point(end,.22,.22),point(end,0,.22),point(b,deck,.22),'#afa28d')
    quad(point(b,deck,.21),point(end,0,.21),[end,0,outer],[b,deck,outer],'#82934e')
    bar([b,deck+.07,outer],[end,.07,outer],.15,cap)
    for(let j=1;j<8;j++){
      const x=b+j*2
      bar(point(x,.06,-.012),point(x,h(x)+.19,-.012),.022,'#a69784')
    }
    const dz=edge(end)-edge(b)
    block((end+b)/2,(edge(b)+edge(end))/2,Math.hypot(end-b,dz),.17,Math.atan2(dz,end-b),false,deck+.22)
  }
  const court=new T.BufferGeometry()
  const plan=[[b,n],[b,s],[end,southEdge(end)],[69,southEdge(end)],[69,n]]
  court.setAttribute('position',new T.Float32BufferAttribute(plan.flatMap(([x,z])=>[x,.05,z]),3))
  court.setAttribute('uv',new T.Float32BufferAttribute(plan.flatMap(([x,z])=>[(x-b)/3.42,(z-n)/.67]),2))
  court.setIndex([0,1,2,0,2,3,0,3,4])
  court.computeVertexNormals()
  const plaza=new T.Mesh(court,pavingStone)
  plaza.receiveShadow=true
  scene.add(plaza)
  for(let i=0;i<9;i++){
    const x=b+i*2,z=southEdge(x)
    box(x,.054,(n+z)/2,.057,.012,z-n,'#b0ada5')
  }
  for(const z of [n+.6,s-.6]){
    box(52.18,.48,z,.39,.86,.52,'#3a4a48')
    box(52.18,.91,z,.45,.061,.58,'#a6afaa')
    box(52.39,.52,z,.041,.53,.36,'#839897')
    block(52.18,z,.39,.52,0,false,.95)
  }
  for(let j=1;j<=10;j++){
    const z=n+j*2,from=b+Math.max(0,(z-s)/southFlare)
    box((from+69)/2,.053,z,69-from,.01,.046,'#b3afa7')
  }
  for(const z of [-13.6,13.26])for(const i of [3,6,9]){
    const x=b+(end-b)*i/10
    glow(x+.013,h(x)+.16,z,.025,.055,1.45,'#f2e8c8')
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.73}))
  mesh.name='图书馆东侧会议厅 · 斜屋盖与前庭'
  mesh.castShadow=mesh.receiveShadow=true
  scene.add(mesh)
}
