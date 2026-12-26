// 71590160/r. Two bicycle slopes run under the dormitory entrance landing.
// Only the outside mouths are accessible. Elevations are visual estimates.
import {PI,box,cyl,sphere,bar,block,sign,bush,tree} from './world.js'
import {residentialFronts,diningFronts} from './living-court.js'

const axis=-92, stairTop=51, stairStart=46.68, deckEnd=61, tail=73
const rise=1.8, mid=2.4, edge=6.04, side=9.44
const metal='#526471', curb='#c1bdb2', trim='#e3e3da', asphalt='#797f81'
const X=(s,u)=>axis+s*u
const sideExtent=s=>s<0?12.6:10.54
export const bikeXs=[-1,1].flatMap(s=>[edge-.04,edge+.04,side-.04,side+.04].map(u=>X(s,u))).sort((a,b)=>a-b)
export const bikeZs=[44,54,55.6,55.72]
export function bikeBed(x,z){
  const u=Math.abs(x-axis)
  if(z>=44&&z<=55.6&&u>edge&&u<side)return -.16*Math.min(10,z-44)
}
export function livingFloor(x,z){
  if(x>=-26&&x<=-16.44&&z>=92.1&&z<=94.04)return Math.min(.81,.81*(x+26)/8.8)
  const u=Math.abs(x-axis)
  if(z<43||z>tail||u>sideExtent(Math.sign(x-axis)))return
  if(z<stairTop){
    if(u<mid)return (z-43)*rise/13
    if(u<edge)return .15*Math.max(0,Math.min(12,Math.ceil((z-stairStart)/.36)))
    return bikeBed(x,z)
  }
  if(u<mid&&z<56)return (z-43)*rise/13
  if(z<=deckEnd)return rise
  if(u<=edge)return rise*(tail-z)/(tail-deckEnd)
}

function guard(x,z,y,X,Z,Y){
  const n=Math.ceil(Math.hypot(X-x,Z-z)/1.33)
  const p=(t,h)=>[x+(X-x)*t,y+(Y-y)*t+h,z+(Z-z)*t]
  for(let j=0;j<=n;j++)bar(p(j/n,-.05),p(j/n,.94),.045,metal)
  for(const h of [.24,.46,.68,.94])bar(p(0,h),p(1,h),h===.94?.064:.026,metal)
  block((x+X)/2,(z+Z)/2,Math.hypot(X-x,Z-z),.08,Math.atan2(Z-z,X-x))
}

// The centreline of the TOP of each sloping slab, rather than its centroid,
// is specified by the endpoints. The same profile is used by walking.
function slope(x,a,h,b,k,w,t,col){
  const angle=Math.atan2(h-k,b-a)
  box(x,(h+k-t*Math.cos(angle))/2,(a+b-t*Math.sin(angle))/2,w,t,Math.hypot(b-a,h-k),col,0,angle)
}
function ball(x,z){
  cyl(x,.046,z,.269,.092,'#aaa99f')
  sphere(x,.318,z,.258,.258,.258,'#bdbdb7')
  block(x,z,.52,.52)
}
export function residenceEntry(fill,panels){
  residentialFronts(fill)
  fill(axis,51.05,26.4,20.1,'#cac7ba')
  fill(axis,67,12.28,12,'#c2bdb0')
  fill(axis,42,4.83,2.15,asphalt)
  // Two crossings bound the opening. The middle gap lets walkers enter.
  for(const s of [-1,1]){
    const x=X(s,7.88)
    fill(x,36,4.68,9.94,asphalt)
    for(let j=-5;j<=5;j++)fill(x,36+j*.89,4.45,.43,trim)
  }
  // Dark concrete side ramps terminate behind the retaining walls.
  for(const s of [-1,1]){
    fill(X(s,7.74),49.82,3.43,11.71,'#858687')
    for(let j=0;j<8;j++)fill(X(s,7.74),45.2+j*.97,3.41,.085,'#676969')
  }
  // Centre bollard follows the left offset visible on site, keeping a
  // passable corridor on the established x=-92 route.
  for(const u of [-2.15,-.74,2.15])ball(axis+u,42.5)
  slope(axis,43,0,56,rise,2*mid,.2,asphalt)
  box(axis,.9,58.5,2*mid,rise,5,asphalt)
  slope(axis,61,rise,73,0,2*edge,.17,'#bcbab1')
  slope(axis,61.002,1.806,73,.006,2*mid,.06,asphalt)
  fill(axis,73,4.85,.58,asphalt)
  for(const s of [-1,1]){
    const a=X(s,mid),b=X(s,edge),c=X(s,side),e=X(s,sideExtent(s))
    const stair=(a+b)/2,w=edge-mid,x=(b+c)/2
    // Road edge and seat-height lateral retaining wall. The wall is
    // tapered at the street so there is no floating triangular gap.
    slope(X(s,2.12),43,.013,56,1.813,.093,.012,trim)
    box(X(s,2.12),1.81,58.5,.09,.02,5,trim)
    slope(X(s,2.12),61,1.818,73,.018,.09,.01,trim)
    const A=[b,0,61],B=[b,rise,61],C=[b,0,tail]
    panels.push(...A,...B,...C)
    guard(b,61,rise,b,72.4,.09)
    for(let i=0;i<12;i++){
      const h=(i+1)*.15,v=stairStart+i*.36
      box(stair,h/2,v+.18,w,h,.36,'#afa99c')
      box(stair,h-.023,v+.021,w-.06,.036,.053,'#797975')
    }
    box(stair,.9,56,w,rise,10,'#c8c4b8')
    for(let j=0;j<9;j++)box(stair,1.803,52+j,w,.009,.018,'#939389')
    for(const q of [a,b]){
      slope(q,stairStart,.129,stairTop,1.929,.18,.24,'#9d978b')
      guard(q,stairStart,.15,q,stairTop,1.95)
    }
    box(a,.926,53.52,.149,1.852,5.05,'#958a78')
    guard(a,stairTop,1.86,a,56,1.86)
    // Front of the sunken cycle garage. Retaining walls continue under
    // the slabs so the opening reads as a recess in oblique views.
    const dark='#797771'
    box(b,-.66,49.88,.19,1.57,11.76,dark)
    box(c,.11,49.81,.23,3.58,11.62,dark)
    box((c+e)/2,.9,48.51,Math.abs(c-e),1.8,5.02,dark)
    box(c,1.914,47.5,.28,.075,7.01,curb)
    for(let i=0;i<16;i++)box(c-.122*s,.99,44.29+i*.426,.026,1.77,.032,'#8e8c82')
    box(c-.153*s,.42,44.75,.088,.69,.66,'#394248')
    for(let i=0;i<8;i++)box(c-.201*s,.14+i*.08,44.75,.02,.017,.62,'#697377')
    // Door and walls behind the lip are outside the walkable area.
    box(x,-.08,55.45,side-edge,3.14,.34,'#1e2c32')
    for(let j=0;j<8;j++){
      const v=51.3+.52*j
      for(const d of [-1,1])box(x+d*1.57,-.09,v,.084,2.68,.101,'#555753')
    }
    box(x,1.652,53.44,side-edge,.296,4.88,'#aea99e')
    box(x,.89,58.42,side-edge,1.82,5.16,'#c8c4b8')
    for(const d of [-1,1])slope(x+d*1.35,44,.018,54,-1.582,.08,.014,'#dedcbc')
    box(x,1.473,50.94,side-edge,.431,.19,'#243740')
    sign('非机动车车库',x,1.478,50.831,2.11,.343,PI,'#ededda','Microsoft YaHei')
    for(const z of [44.17,44.28,44.39])box(x,.01-.16*(z-44),z,3.12,.029,.045,'#4f5050')
    guard(b,51.03,1.8,c,51.03,1.8)
    block(b,47.44,.19,7.11)
    block(c,49.49,.23,10.98)
    block((c+e)/2,48.5,Math.abs(c-e),5.14)
    box((c+e)/2,.89,56,Math.abs(c-e),1.82,10,'#c2bdb3')
    guard(b,60.94,rise,e,60.94,rise)
    guard(c,51.03,rise,e,51.03,rise)
    // Keep the parapet clear of the public pedestrian path.
    for(let j=0;j<6;j++)bush(X(s,7.55),.54,63+j*1.43,1.07,.62,.97,j%2?'#689744':'#729b47')
  }
  // Pale shallow arch in the background, 71590160/r. Its supports sit
  // beside the crossing walk, clear of the return slope and the doors.
  const centre=-99.86
  fill(centre,78.6,5.9,5.83,'#c4c1b4')
  function arch(t){return [centre+2.76*t,3.52-.74*t*t]}
  for(let j=-5;j<5;j++){
    const [x,h]=arch(j/5),[u,H]=arch((j+1)/5)
    box((x+u)/2,(h+H)/2,78.6,Math.hypot(u-x,H-h),.082,5.3,'#d7dfd7',0,0,Math.atan2(H-h,u-x))
    for(const z of [76.04,78.6,81.16])bar([x,h-.11,z],[u,H-.11,z],.115,trim)
  }
  for(const z of [76.04,81.16])for(const d of [-1,1]){
    const x=centre+2.48*d
    bar([x,0,z],[x,2.87,z],.125,trim)
    bar([x,1.19,z],[centre+d*1.24,3.18,z],.104,trim)
    block(x,z,.135,.135)
  }
  for(const z of [68.42,78.57])tree(-83.59,z,5.33)
  for(const s of [-1,1]){
    const x=X(s,11.13)
    for(let j=0;j<7;j++)bush(x+s*1.13*j,.58,45.15,1.12,.74,.93,j%2?'#568137':'#72964c')
  }
}

// 71590161/f and r: the western terrace connects back to the plaza by
// a railed ramp parallel to the facade, behind the broad stone stair.
export function diningRamp(fill){
  fill(-21.22,93.07,9.57,2.4,'#cac6bc')
  const a=Math.atan(.81/8.8)
  box(-21.6+.08*Math.sin(a),.405-.08*Math.cos(a),93.07,Math.hypot(8.8,.81),.16,1.94,'#b4ab9c',0,0,a)
  box(-16.82,.405,93.07,.76,.81,1.94,'#bdb5a5')
  for(const z of [92.105,94.035]){
    guard(-26,z,0,-17.2,z,.81)
    guard(-17.2,z,.81,-16.44,z,.81)
  }
  guard(-16.48,94.04,.81,-16.48,97.42,.81)
  // Ribbed surfacing and edge gutters.
  for(let j=0;j<19;j++)box(-25.69+j*.45,.008+(.31+j*.45)*.81/8.8,93.07,.022,.011,1.79,'#9f9587',0,0,a)
  for(const x of [-23.25,-19.02])box(x,.011,90.25,2.84,.019,.17,'#737477')
}

// 71590157/f,r, 71590160/b and t42_9: the thin access lane runs along
// the end wall and turns into the transverse street. Keep paving on both
// sides of the north crossing distinct from the marked cycle strip.
export function residentialLane(fill,path,circle,crossing){
  // Square ends avoid the pale cap of a wide, round stroke crossing
  // the road at each T junction. A tangent returns into the east lane.
  for(const [w,c] of [[9.64,'#ccc8ba'],[6.71,curb],[6.23,trim],[5.86,asphalt]])
    fill(86.5,58.43,w,35.1,c)
  fill(86.5,75.9,5.86,4.81,asphalt)
  path([[89.4,73.47],[89.53,74.41],[90.24,75.39],[91.3,75.96],[92.08,76.06],[92.08,78.33],[89.35,78.33]],asphalt)
  path([[89.47,73.47],[89.67,74.41],[90.24,75.39],[91.3,75.96],[92.08,76.06]],trim,.16)
  for(const s of [-1,1]){
    const bend=Array.from({length:11},(_,i)=>{
      const a=i*PI/20
      return [86.5+s*(5.9-3*Math.cos(a)),43.92-3*Math.sin(a)]
    })
    path([...bend,[86.5+s*2.85,40.86]],asphalt)
    path(bend,trim,.16)
    crossing(s<0?79.05:105,36)
    for(const z of [42.2,43.4,44.6]){
      const x=86.5+s*4.61
      cyl(x,.304,z,.167,.608,'#9d9f9a')
      cyl(x,.46,z,.169,.038,'#e1dfd4')
      block(x,z,.33,.33)
    }
    // White tangents, a transverse drain and contrasting asphalt.
    fill(86.5+s*3,s>0?58.75:60.8,.16,s>0?29.55:33.65,trim)
  }
  for(let j=0;j<24;j++)fill(83.63+.25*j,46.42,.15,.42,'#41494c')
  for(const [start,end] of [[-79,-9],[9,77.3]]){
    const x=(start+end)*.5
    fill(x,43.01,end-start,2.56,'#e9e5d7')
    fill(x,43.01,end-start-.3,2.27,'#995f5c')
    for(const u of [start+3.42,end-3.42]){
      const c='#f5f2dc',z=43.01
      for(const d of [-.75,.75])circle(u+d,z,.337,c,.073)
      path([[u-.75,z],[u-.22,z-.32],[u+.12,z+.32],[u+.38,z-.29],[u-.22,z-.32],[u+.12,z+.32],[u+.75,z],[u+.38,z-.29],[u+.19,z-.52],[u+.51,z-.52]],c,.071)
      path([[u-.51,z-.51],[u-.09,z-.51]],c,.071)
    }
  }
}

// From the lower dining plaza the planted islands have dark outer hedges
// and clipped green returns. Avoid planting inside the sunken stair basin.
export function diningGarden(fill){
  for(const z of [48.19,64.13,67.27,82.95]){
    fill(0,z,62,.97,'#dcc9a4')
    for(const d of [-.56,.56])fill(0,z+d,62,.09,'#a69c87')
  }
  for(const s of [-1,1]){
    fill(6.8*s,66,1.05,39,'#decca9')
    for(const z of [56,75]){
      const n=z===56?-1:1
      for(const [k,c] of [[.24,'#9b9883'],[.055,'#c1bfac'],[0,'#81a34e']])fill(18*s,z,16.78+k*2,12.3+k*2,c)
      for(let i=0;i<=12;i++){
        const x=s*(10.66+i*1.23)
        for(const d of [-1,1]){
          const v=z+d*5.47
          bush(x,.394,v,.94,.53,.86,d===n?'#58883c':'#824a52')
        }
      }
      for(let j=-3;j<=3;j++)bush(s*(10.33+.047*j*j),.42,z+1.37*j,.91,.56,.94,j%2?'#688e41':'#739443')
      // Three diagonal supports per tree, as seen against the library.
      for(const [x,v] of [[18*s,z],[23*s,z+3.5],[23*s,z-3.5]]){
        for(let i=0;i<3;i++){
          const a=2*i*PI/3
          bar([x+Math.sin(a)*1.13,.01,v+Math.cos(a)*1.13],[x,2.21,v],.054,'#746556',true)
        }
      }
    }
    // Keep the existing shrub count and random stream. The two returns
    // flank the doorway instead of closing the walk from the crossing.
    for(let i=0;i<22;i++){
      const x=59.5+(i<11?-1:1)*(4.19+1.54*(i%11))
      bush(s*x,.52,46.25,1.19,.65,.95,i%2?'#567f45':'#648e42')
    }
  }
  diningFronts(fill)
}
