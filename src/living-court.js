// Close-range geometry for the residential streets and dining courts.
// The axes, existing stairs, landings and their walking heights stay in
// living.js, southwest.js, buildings.js and motion.js. Local dimensions
// below are proportions from the panoramas, not as-built measurements.
import {bar,block,box,cyl,pt,sphere} from './world.js'
import {angle,hall,sw,westDorms} from './southwest.js'

const steel='#596971',dark='#32434c',silver='#b9c2c2',granite='#bcb9b0',white='#ebe8dc'
function local(x,z,a){
  return (u,y,v,w,h,d,c)=>{
    const [px,pz]=pt(x,z,a,u,v)
    box(px,y,pz,w,h,d,c,a)
  }
}
// Two short sections of grating rather than a painted black patch.
function grate(b,u,y,v,w,d){
  b(u,y+.004,v,w,.012,d,dark)
  const n=Math.ceil(w/.12)
  for(let i=0;i<n;i++)b(u+w*((i+.5)/n-.5),y+.015,v,.043,.011,d,steel)
  for(const s of [-1,1])b(u,y+.017,v+s*d*.5,w,.016,.03,'#818782')
}
// Paired disposal bins with a recess below the projecting lid, as seen
// from the dining plaza and beside the garage retaining wall.
function bins(x,z,a){
  const b=local(x,z,a)
  b(0,.055,0,1.02,.11,.49,dark)
  b(0,.544,0,.97,.87,.365,'#253137')
  for(const u of [-.467,0,.467])b(u,.55,0,.046,.913,.456,steel)
  for(const s of [-1,1]){
    b(.232*s,.45,0,.41,.68,.434,'#beb4a0')
    b(.232*s,.798,0,.419,.042,.453,s>0?'#597a87':'#807a6b')
    b(.232*s,.99,0,.458,.033,.5,'#707d80')
  }
  b(0,1.04,0,1.08,.067,.57,dark)
  block(x,z,1.03,.5,a)
}
// 71590157/f and 71590160/r. Paired hose inlets on white risers.
function inlets(x,z,n){
  block(x,z,n*.38,.31)
  for(let i=0;i<n;i++){
    const u=x+.38*(i-(n-1)/2)
    cyl(u,.34,z,.091,.68,'#d6d3c1')
    cyl(u,.077,z,.119,.154,granite)
    cyl(u,.66,z,.123,.106,white)
    cyl(u,.75,z,.065,.135,'#93443e')
    for(const d of [-1,1]){
      const p=[u+.127*d,.76,z-.089]
      bar([u,.722,z],p,.058,'#b24237',true)
      bar(p,[p[0]+.02*d,.766,z-.123],.072,'#9f392d',true)
    }
  }
}

// 71590160/f,r. Keep the existing garage fascia and its lettering.
// The small bicycle symbol fits in the clear space at the left as seen
// from the street. Its edge sits a centimetre in front of the fascia.
function garage(x){
  const ink='#d4c450'
  const line=(u,h,U,H)=>bar([x+1.352+u,1.46+h,50.828],[x+1.352+U,1.46+H,50.828],.016,ink)
  for(const u of [-.144,.144]){
    const p=a=>[u+.071*Math.cos(a),-.041+.071*Math.sin(a)]
    for(let j=0;j<12;j++)line(...p(j*Math.PI/6),...p((j+1)*Math.PI/6))
  }
  const frame=[[-.144,-.041],[-.084,.061],[.009,-.041],[.061,.064],[-.084,.061],[-.071,.107],[-.116,.107]]
  for(let j=1;j<frame.length;j++)line(...frame[j-1],...frame[j])
  line(.144,-.041,.009,-.041);line(.144,-.041,.061,.064);line(.021,.076,.099,.076)
  for(const s of [-1,1])bar([x-1.346+s*.088,1.475,50.829],[x-1.346,1.403,50.829],.022,silver)
  bar([x-1.346,1.411,50.829],[x-1.346,1.59,50.829],.022,silver)
  // A continuous coping and horizontal masonry courses on the inside
  // of each retaining wall. Keep them off the sloped walking surface.
  const dir=Math.sign(x+92)
  for(let j=0;j<7;j++){
    const y=1.63-j*.286
    box(x+1.579*dir,y,47.62,.012,.014,6.68,'#5b5e59')
  }
  box(x+1.7*dir,1.942,47.53,.31,.066,7.07,'#bdbbb3')
}

function entrance(x,z,w,a=0,screens=false){
  const b=local(x,z,a)
  // The existing glazed plane is 7.57 m north of the wing centre.
  // Recessed transom and two paired swing doors under the slab.
  for(let i=-2;i<=2;i++)b(i*1.194,1.56,-7.603,i%2?.046:.082,3.11,.068,dark)
  for(const y of [.113,2.366,3.055])b(0,y,-7.604,4.825,.074,.085,dark)
  for(const s of [-1,1]){
    for(const k of [-1,1])b(s*1.194+k*.123,1.19,-7.673,.041,.86,.055,silver)
    b(s*2.528,1.559,-7.58,.207,3.12,.218,steel)
    b(s*2.721,3.117,-7.938,.12,.114,2.792,steel)
  }
  b(0,3.173,-9.313,5.74,.121,.067,'#8d918e')
  b(0,.022,-7.78,5.154,.045,.43,granite)
  grate(b,0,0,-8.224,4.78,.32)
  if(!screens)return
  // 71590157/r, 71590160/f and 71472802/r show a red-brown
  // louvred opening at alternate party walls, set behind the rails.
  const bays=Math.round((w-1.14)/3.74),pitch=(w-1.14)/bays
  for(let j=2;j<bays;j+=2){
    const u=(bays/2-j)*pitch-.603
    for(let level=1;level<=5;level++){
      const y=level*3.42+1.555
      b(u,y,-7.13,.803,2.945,.16,'#793e34')
      for(let k=-5;k<=5;k++)b(u,y+.252*k,-7.237,.779,.098,.095,'#a65f4c')
    }
  }
}

export function residentialFronts(fill){
  for(const x of [-59.5,59.5]){
    entrance(x,55,44,0,true)
    const sign=Math.sign(x)
    entrance(x,sign<0?90:95,44)
    entrance(sign<0?-64:x,sign<0?125:135,sign<0?53:44)
  }
  for(const spec of westDorms)entrance(...spec,true)
  for(const z of [96,136])entrance(117,z,51)
  for(const x of [-99.74,-84.26])garage(x)
  inlets(-105.42,44.27,3)
  inlets(97.34,46.88,2)
  inlets(92.33,47.54,1)
  bins(-80.085,43.685,0)
  // Threshold of the existing east stair tower, away from the street.
  // 71590157/f shows metal mullions and a short projecting canopy.
  fill(82.56,57.95,1.93,4.64,'#bdbab1')
  const side=local(81.5,57.95,Math.PI/2)
  for(const u of [-1.753,0,1.753])side(u,1.536,-.499,.071,2.902,.081,dark)
  for(const u of [-.116,.116])side(u,1.15,-.585,.041,.82,.045,silver)
  side(0,3.122,-1.39,4.05,.068,1.51,'#7896a0')
  for(let j=-2;j<=2;j++)side(j*.91,3.036,-1.38,.076,.134,1.518,steel)
}

function firstHall(){
  const b=local(0,0,0)
  // 71590161/f. Wall tops sit at different levels on the two sides.
  // The angled luminaires stand on the parapets, outside the lower run.
  for(const [x,h,s] of [[3.26,1.13,1],[12.44,.5,-1]]){
    b(x,h+.027,93.75,.376,.066,9.506,'#d6cbb5')
    for(let i=0;i<10;i++){
      b(x,h+.332,89.47+i*.94,.035,.566,.033,steel)
      const z=89.24+i*.92
      const bottom=-.16*Math.min(15,Math.ceil((z-89)/.36))
      b(x+s*.163,(bottom+h)/2,z,.01,h-bottom,.018,'#978c78')
      b(x-s*.163,h*.5,z,.01,h,.018,'#978c78')
    }
    for(let j=1;j<=11;j++){
      const y=h-j*.292
      if(y< -2.37)break
      const start=89+Math.max(0,-y)*.36/.16
      b(x+s*.163,y,(start+98.5)/2,.011,.014,98.5-start,'#968b7a')
      if(y>0)b(x-s*.163,y,93.75,.011,.014,9.5,'#968b7a')
    }
    const z=91.82
    b(x,h+.123,z,.239,.184,.273,steel)
    b(x,h+1.377,z,.109,2.656,.127,'#46555b')
    bar([x,h+2.65,z],[x+s*.983,h+3.079,z],.109,steel)
    b(x+s*.999,h+3.075,z,.45,.137,.351,'#46555b')
    b(x+s*.999,h+2.997,z,.361,.03,.301,'#ece3c6')
  }
  // Thresholds, grating below the stair and the lintel of the lower lobby.
  for(const x of [5.7,10])grate(b,x,-2.4,94.79,4.259,.237)
  for(const y of [-2.33,-.436])b(7.85,y,98.219,5.911,.075,.071,dark)
  for(let i=-1.5;i<=1.5;i++)b(7.85+i*1.957,-1.219,98.222,.077,2.264,.094,dark)
  for(const x of [-3.13,-1.235,.655,2.55])b(x,2.278,97.015,.076,2.914,.103,dark)
  b(-.29,3.064,97.018,5.702,.076,.096,dark)
  for(const x of [-1.727,1.146])grate(b,x,.81,96.529,2.85,.301)
}

function secondHall(fill){
  const b=local(...hall,angle)
  // 72430207/f and 71472802/l. Three double doors share a transom
  // behind the existing colonnade. The blades sit on the actual glass.
  for(let i=-3;i<=3;i++)b(-2.95+i*1.095,2.401,-18.177,.067,3.534,.089,dark)
  for(const y of [.725,3.307,4.107])b(-2.95,y,-18.179,6.622,.095,.091,dark)
  for(const u of [-4.594,-1.306])grate(b,u,.6,-18.742,3.213,.47)
  for(let i=0;i<7;i++){
    const u=-13.84+i*3.51
    b(u,.736,-20.75,.558,.27,.63,'#8a8982')
    b(u,4.286,-20.75,.539,.125,.642,'#a6a399')
  }
  // Recessed, dark kick plates. Keep the lateral window frames in
  // the reveal, clear of the brick colonnade and existing white fins.
  for(let i=0;i<6;i++){
    const v=-10.11+i*4.78
    b(13.608,.197,v,.106,.387,4.722,steel)
    b(13.624,3.313,v,.131,.079,4.722,dark)
    for(const k of [-1,0,1])b(13.613,2.212,v+1.589*k,.113,4.034,.067,dark)
  }
  // Real joints on the four broad treads. Keep the landing at +0.60.
  for(let i=0;i<4;i++){
    const v=-23.8+i*.4,y=.15*(i+1)
    for(let j=-9;j<=9;j++)b(.55+1.55*j,y-.074,v-.213,.012,.145,.022,'#948f83')
    b(.55,y+.004,v-.116,30.859,.009,.037,'#9e988c')
  }
  // 72430207/f. The flush ribbed strip leads from the transverse path
  // to the column bay left of the central post. It stops at the nosing.
  fill(...sw(-27.67,14.821),.496,5.9,'#aa9d80',angle)
  for(let j=-2;j<=2;j++)b(-1.67+j*.088,.009,-27.18,.038,.018,5.75,'#c6b595')
  b(-1.67,.009,-24.358,.54,.018,.423,'#b0a188')
  for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++)
    cyl(...point(sw(-27.67+i*.092,17.641+j*.104),.026),.032,.019,'#cbbb99')
}
function point([x,z],y){return [x,y,z]}

// The freestanding I ♥ CUG at the gable of 至德苑 is seen from the
// opposite sides of this junction in 71472802/f and 72430207/r.
// Use the jambs and nearby stone balls for its approximate scale.
function letters(){
  const [x,z]=sw(-49.23,9.12),a=angle-Math.PI/2
  const b=local(x,z,a),p=(u,v,y)=>point(pt(x,z,a,u,v),y)
  const c='#edece6',red='#ac2f26'
  b(0,.117,0,5.575,.231,.626,granite)
  b(0,.267,0,5.671,.089,.682,white)
  block(x,z,5.67,.68,a)
  b(-2.445,.879,0,.255,1.15,.27,c)
  // The heart has two round lobes on a rotated square.
  box(...p(-1.521,0,.827),.734,.734,.263,red,a,0,Math.PI/4)
  for(const s of [-1,1]){
    const u=-1.521+s*.26
    bar(p(u,-.134,1.086),p(u,.134,1.086),.367,red,true)
  }
  // Round extruded capitals face the dining hall, with open counters
  // when seen in profile from the crossing. All use the existing batches.
  function arc(u,y,r,start,end,n){
    const step=(end-start)/n
    for(let i=0;i<n;i++){
      const t=start+(i+.5)*step
      box(...p(u+r*Math.cos(t),0,y+r*Math.sin(t)),.189,.012+2*(r+.095)*Math.tan(step/2),i%2?.28:.277,c,a,0,t)
    }
  }
  for(const u of [-.236,2.104])arc(u,.882,.48,.209*Math.PI,1.791*Math.PI,17)
  arc(.934,.711,.309,Math.PI,2*Math.PI,11)
  for(const s of [-1,1])b(.934+s*.309,1.075,0,.19,.754,.28,c)
  b(2.476,.729,0,.184,.356,.28,c)
  b(2.324,.839,0,.468,.174,.285,c)
}

// 71472802/f,r. The through view is along a narrow, white-edged asphalt
// lane, with a pair of stone balls and a zebra at the ring-road mouth.
// Existing inner footpaths continue across the carriageway at grade.
function westLane(fill){
  const b=local(...sw(-45,0),angle)
  const paint=(u,v,w,d,c)=>fill(...sw(-45+u,v),w,d,c,angle)
  paint(0,34.81,8.06,61.98,'#cfcabf')
  paint(0,34.36,5.72,62.88,'#797f81')
  for(const s of [-1,1]){
    paint(2.61*s,34.93,.151,61.45,'#efeddf')
    // Return the kerbs into the existing break in the campus ring.
    const r=1.787,centre=3.57+r+s*.107
    for(let i=0;i<10;i++){
      const t=(i+.5)*Math.PI/20,d=r*(1-Math.cos(t)),v=centre-r*Math.sin(t)
      paint((2.73+d*.5)*s,v,.29+d,.324,'#797f81')
      const [u,w]=sw(-45+(2.94+d)*s,v)
      box(u,.051,w,.187,.102,.294,'#b9b9b3',angle+s*t)
    }
    for(const [lo,hi] of [[centre,11.62],[16.54,31.01],[34.95,42.96],[47.09,63.61]]){
      const n=Math.ceil((hi-lo)/1.42)
      for(let i=0;i<n;i++){
        const z=lo+(hi-lo)*(i+.5)/n
        b(s*2.94,.051,z,.194,.103,(hi-lo)/n-.014,i%2?'#b4b4ad':'#bbbcb6')
      }
    }
    const [x,z]=sw(-45+1.42*s,9.02)
    cyl(x,.044,z,.268,.088,granite)
    sphere(x,.312,z,.248,.248,.248,'#b9b9b3')
    block(x,z,.522,.522)
  }
  // Direction of the oblique ring-road segment from (-248,-28) to
  // (-140,28), different by about 1.6 degrees from the dormitory axis.
  const a=Math.atan2(56,108),[x,z]=sw(-45,-1.375)
  fill(x,z,4.71,9.84,'#757b7d',a)
  for(let j=-5;j<=5;j++)fill(...pt(x,z,a,0,j*.866),4.47,.435,white,a)
}

export function diningFronts(fill){
  firstHall()
  secondHall(fill)
  westLane(fill)
  letters()
  bins(9.014,79.84,Math.PI/2)
  // Low border under the dark hedge, clear of the two centre walks.
  for(const x of [-18,18])for(const z of [56,75]){
    for(const s of [-1,1]){
      box(x,.041,z+s*6.227,16.922,.082,.143,granite)
      box(x+s*8.458,.041,z,.141,.082,12.348,granite)
    }
  }
}
