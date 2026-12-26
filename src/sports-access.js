import * as T from 'three'
import {scene,canvas,texture,PI,box,bar,cyl,block,bush,tree,bench,trees} from './world.js'
import {bowl,promenades} from './bowl-plan.js'
const pale='#ede8dd',green='#235949',navy='#344f75'
const {north:N,east:E,south:S,west:W}=bowl

// Wire mesh is cut out, so the view through the courts stays open in GLB too.
export function meshPanels(){
  const wire=canvas(32)
  wire.fillStyle='#466b5e';wire.fillRect(0,0,2,32);wire.fillRect(0,0,32,2)
  const material=new T.MeshLambertMaterial({map:texture(wire),alphaTest:.22,side:T.DoubleSide})
  const coords=[],uv=[],idx=[]
  function panel(x,z,u,v,y,h,spacing=.10){
    const k=coords.length/3,d=Math.hypot(u-x,v-z)
    coords.push(x,y,z,u,y,v,u,y+h,v,x,y+h,z)
    uv.push(0,0,d/spacing,0,d/spacing,h/spacing,0,h/spacing)
    idx.push(k,k+1,k+2,k,k+2,k+3)
  }
  function fence(x,z,u,v,h=4.25){
    const a=Math.atan2(v-z,u-x),len=Math.hypot(v-z,u-x),n=Math.ceil(len/3.2)
    for(let i=0;i<=n;i++)cyl(x+(u-x)*i/n,h/2,z+(v-z)*i/n,.047,h,green)
    for(const y of [.1,h])box((x+u)/2,y,(z+v)/2,len,.067,.063,green,a)
    block((x+u)/2,(z+v)/2,len,.07,a)
    panel(x,z,u,v,.095,h-.095)
  }
  function finish(){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals()
    const m=new T.Mesh(geo,material);m.name='场地围网和球网';scene.add(m)
  }
  return {fence,panel,finish}
}
export function courtLamp(x,z){
  for(const t of [-1,1]){
    cyl(x+t*.115,4.39,z,.062,8.78,'#dadedd')
    cyl(x+t*.115,1.02,z,.085,2.04,navy)
    for(let i=0;i<3;i++){
      box(x+t*.32,8.1+i*.32,z,.59,.25,.31,'#445e6d')
      box(x+t*.612,8.1+i*.32,z,.034,.215,.264,'#f7f2d7')
    }
  }
  block(x,z,.31,.16)
}
export function volleyball(x,z,w,d,net,fill){
  fill(x,z,w,d,'#bd514e')
  fill(x,z,8.95,18,pale);fill(x,z,8.73,17.78,'#578b78')
  for(const dz of [-3,0,3])fill(x,z+dz,8.9,.14,pale)
  for(const t of [-1,1]){
    const u=x+t*4.92
    cyl(u,1.28,z,.062,2.56,navy);block(u,z,.13,.13)
  }
  net.panel(x-4.92,z,x+4.92,z,1.34,1.05,.125)
  box(x,2.39,z,9.84,.067,.045,pale)
}
function northCourts(fill){
  const net=meshPanels()
  for(const x of [171.6,202.8]){
    for(const [z,v] of [[-315.7,-307],[-304.85,-261.72],[-259.2,-226.5]])net.fence(x,z,x,v)
    for(const z of [-307.68,-285,-265,-247,-229])courtLamp(x,z)
    for(const z of [-294,-275,-235])bench(x+(x>190?-.59:.59),z,PI/2)
  }
  for(const z of [-315.7,-289.45,-226.5])net.fence(171.6,z,202.8,z)
  for(let i=0;i<3;i++)volleyball(176.8+10.4*i,-302.65,10.4,25.6,net,fill)
  for(const z of [-283.7,-258,-234])courtLamp(187.2,z)
  for(const x of [181.98,192.49])courtLamp(x,-299.82)
  net.finish()
}
export function sportsAccess({path,fill,plaza,crossing}){
  // 71590131/b: pale, continuous upper concourse. It is distinct from the
  // asphalt beside Chongyi and connects directly to the north gym frontage.
  path(promenades[0],pale,8.82)
  path(promenades[0],'#a5a6a0',7.82)
  path(promenades[1],'#c2c1b9',10.34)
  plaza(208.28,-244.41,10.29,142.65)
  path([[197,-169],[208.28,-169],[208.28,-182]],'#d7d5ca',8.6)
  fill(260,-169,97.5,7.82,'#aaaba5')
  for(let i=0;i<58;i++)fill(213.94+1.59*i,-169,.062,7.65,'#979b98')
  for(const z of [-172.55,-165.45])fill(259,z,90,.21,'#ece9dc')
  for(const x of [237,289]){
    fill(x,-173.47,2.7,1.8,'#ccc7bc')
    for(let i=-3;i<=3;i++)fill(x+i*.445,-169,.244,6.4,pale)
  }
  // Complete the service road supplying the west edge of the basketball courts.
  const service=[[166.87,-258],[166.87,-231],[171.5,-218.1],[181.27,-204.1]]
  path(service,'#d4d4c7',7.05);path(service,'#737779',6.58)
  path([[168,-228],[175,-221],[193,-221],[201,-214],[205.4,-209]],'#91988d',3.13)
  for(const t of [-1,1])fill(166.87+3*t,-274.3,.14,83.35,pale)
  // Planted strip on the bench rim, interrupted at each stair and flag bases.
  for(const [a,b] of [[W+.7,235.52],[238.48,256.5],[269.5,287.52],[290.48,307.3]]){
    fill((a+b)/2,-173.21,b-a,1.02,'#6b9048')
    for(let x=a+.6;x<b-.3;x+=1.1)bush(x,.41,-173.21,.78,.56,.54,'#6a863c')
    for(const dz of [-.51,.51])box((a+b)/2,.086,-173.21+dz,b-a,.172,.126,'#b2b4ad')
    block((a+b)/2,-173.21,b-a,1.14)
  }
  for(const x of [219,229,245,254,272,281,298])tree(x,-173.21,4.2+Math.sin(x)*.51)
  for(let i=0;i<16;i++){
    const x=221+i*5.2
    if(Math.abs(x-237)<3||Math.abs(x-289)<3)continue
    fill(x,-163.24,.155,3.64,pale)
  }
  for(let j=0;j<49;j++){
    const z=N+1.62+3.12*j
    if(z<S-1)tree(E+1.14,z,3.33+.52*Math.sin(j*1.33),'pine',0,false)
  }
  for(let j=0;j<32;j++){
    const x=W+1.5+j*2.9
    if(!trees.some(t=>Math.hypot(t.x-x,t.z-N+.83)<1.25))
      tree(x,N-.83,3.91+.51*Math.cos(j*1.23),'pine',0,false)
  }
  for(const z of [-250,-241,-233,-285,-279,-270,-301,-296]){
    fill(203.8,z,1.54,4.7,'#7d954b')
    tree(203.8,z,3.23+.3*Math.sin(z))
    for(const s of [-1,1])bush(203.8,.51,z+s*.92,.71,.65,.73,'#668a40')
  }
  // Separate the planting from the two converging approaches. Keep the
  // paving between the basketball gate and the gallery free of shrubs.
  for(const [x,z] of [[185,-216],[191,-215],[195,-210],[191.5,-209],[200,-204],[201,-199],[202,-194],[202,-189]]){
    fill(x,z,3.74,3.91,'#7d9649')
    tree(x,z,5.5+.83*Math.sin(z));bush(x,.56,z,1.46,.86,1.38)
    for(let i=-1;i<=1;i++)bush(x+1.18,.43,z+1.05*i,.69,.53,.68,i===0?'#87473d':'#678d46')
  }
  northCourts(fill)
}
