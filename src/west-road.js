// 71590132/d,f,b and 71590143/d show the paired through walks, grey/buff
// stretcher bond, two stone seats on a timber pad, and the track behind
// the verge. The full S bend is visible in aerial/west/t31_5 and t33_1.
// Local metres follow the south face of Chongshan. Dimensions estimated.
import * as T from 'three'
import {csAngle} from './chongshan-site.js'
import {grade} from './terrain.js'
import {bar,block,box,canvas,cyl,glow,leafPatch,pt,scene,texture,trees} from './world.js'

const at=(u,v)=>pt(-209.35,-103.958,csAngle,u,v)
const walk=[[-12.4,25.3],[-9.1,31.3],[-2.4,36.5],[9.3,40.9],[23.8,43.1],
 [34,44.2],[43,45.5],[51,48.35],[56.9,52.4],[62.6,58.3],[68,63.3],[73.5,65.4],[80.8,65.7]]
const sweep=new T.CatmullRomCurve3(walk.map(([u,v])=>new T.Vector3(u,v,0)))
export const haitangDeck=[at(32,53.9),at(50.35,53.9),at(50.35,69.25),at(40.22,69.25),at(40.22,65.5),at(32,65.5)]
export const haitangWalks=[
 sweep.getSpacedPoints(94).map(p=>at(p.x,p.y)),
 ...[32.95,41.18].map(u=>[at(u,24.94),at(u,54)]),
 ...[41.18,49.4].map(u=>[at(u,69.2),at(u,74.16-.0297*u)])]
const pavement=[at(-3.43,69.65),at(.71,72.93),at(4.46,73.95),at(10,73.78),
 at(69,72.03),at(75.09,71.85),at(78.11,71.1),at(79.73,69.8),at(80.24,68.81)]
const red=[at(-5.73,71.46),at(-.63,75.98),at(3.11,77.18),at(77.75,74.96),at(81.12,73.53)]
const opposite=[[at(.83,93.36),at(37.75,92.26)],[at(48.14,91.95),at(69.82,91.3)]]
// Interpolate the actual two-metre terrain triangles on the western slope.
// The concrete and brick ribbons rise no more than a few cm over the lawn.
function height(x,z){
  if(x>=-150||z>=-42)return 0
  const X=Math.floor(x/2)*2,Z=Math.floor(z/2)*2,a=(x-X)*.5,b=(z-Z)*.5
  const side=a*grade(X+2,Z)+b*grade(X,Z+2)
  return a+b<=1?side+(1-a-b)*grade(X,Z):
    (a+b-1)*grade(X+2,Z+2)+(1-b)*grade(X+2,Z)+(1-a)*grade(X,Z+2)
}
function bricks(){
  const tile=canvas(512),tints=['#b1aa9c','#aca69b','#989994','#a4a19c','#c3b8a4','#bbb3a6','#a19e96']
  tile.fillStyle='#817f78';tile.fillRect(0,0,512,512)
  for(let i=0;i<16;i++)for(let j=-1;j<8;j++){
    const h=Math.abs(Math.sin(13.92*i+93.21*((j+8)%8))*18477.6)
    tile.fillStyle=tints[Math.floor((h%1)*tints.length)]
    tile.fillRect(32*i+1,64*j+32*(i%2)+1,30,62)
  }
  return texture(tile)
}
function pavePaths(path){
  const vertices=[],uv=[],indices=[]
  function strip(line,width,lift){
    path(line,'#deded3',width+.39,false,'butt')
    path(line,'#aaa99e',width,false,'butt')
    let prev=null,len=0
    const curve=new T.CatmullRomCurve3(line.map(([x,z])=>new T.Vector3(x,0,z)))
    const n=Math.ceil(curve.getLength()/.64),count=6
    for(let i=0;i<=n;i++){
      const p=curve.getPointAt(i/n),t=curve.getTangentAt(i/n)
      if(prev)len+=p.distanceTo(prev)
      for(let j=0;j<=count;j++){
        const s=width*(j/count-.5),x=p.x-s*t.z,z=p.z+s*t.x,k=vertices.length/3
        vertices.push(x,height(x,z)+lift,z);uv.push(s/2.88,len/2.88)
        if(i&&j)indices.push(k-count-2,k-count-1,k,k-count-2,k,k-1)
      }
      prev=p
    }
  }
  // On the pitched western end keep the pavers close to the terrain. The
  // transverse walks come to the kerb and leave the vehicle asphalt clear.
  for(const p of haitangWalks.slice(1))strip(p,1.52,.017)
  strip(haitangWalks[0],1.98,.032)
  strip(pavement,3.2,.043)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices);geo.computeVertexNormals()
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({map:bricks(),roughness:.9}))
  m.name='海棠园 · 双色错缝砖路';m.receiveShadow=true;scene.add(m)
}
function terrace(path,fill){
  path(haitangDeck,'#d2cfc4')
  const pad=(u,v,y,w,d,h,col)=>{const [x,z]=at(u,v);box(x,y,z,w,h,d,col,csAngle)}
  fill(...at(41.18,59.74),15.4,8.3,'#6e574a',csAngle)
  for(let i=0;i<65;i++){
    const v=55.63+i*.128
    pad(41.18,v,.005,15.41,.119,.043,['#937264','#9a7866','#a17c67','#997760','#93725f'][i%5])
  }
  for(const u of [37.08,45.29]){
    pad(u,59.74,.187,2.83,3.67,.347,'#a79e8d')
    pad(u,59.74,.39,2.16,2.9,.075,u<40?'#685344':'#748646')
    for(const s of [-1,1]){
      pad(u+s*1.31,59.74,.426,.57,3.89,.131,'#d0c8ba')
      pad(u,59.74+s*1.695,.425,2.04,.48,.128,'#d4cdbc')
      for(let j=0;j<4;j++)pad(u+s*1.31,58.37+.912*j,.504,.525,.9,.039,'#977665')
    }
    block(...at(u,59.74),3.19,3.89,csAngle)
    if(u<40)for(let i=0;i<5;i++){
      const [x,z]=at(u+.38*Math.sin(1.8*i),58.84+.46*i)
      leafPatch(x,.57,z,.58,.34,.65,i%2?'#734d43':'#765345',1.23*i)
    }
  }
  // Slender dark rectangular garden lights at the corners (71590143/l,r).
  for(const [u,v] of [[30.98,60.35],[51.44,57.72],[39.04,68.33]]){
    const [x,z]=at(u,v)
    box(x,1.715,z,.165,3.43,.195,'#435059',csAngle)
    glow(x,3.16,z,.174,.36,.207,'#fff3dc',csAngle)
    block(x,z,.17,.21,csAngle)
  }
}
function cycleTrack(path){
  for(const lane of [red,...opposite]){
    path(lane,'#eceae2',2.96,false,'butt')
    path(lane,'#985f5e',2.63,false,'butt')
  }
  // White cycle pictograms seen from behind the student residence, 71590132/b.
  const angle=csAngle-.0297
  for(const u of [10.6,57.17]){
    const centre=at(u,77.27-u*.0297)
    const p=(a,b)=>{const [x,z]=pt(...centre,angle,a,b);return [x,.021,z]}
    const mark=(a,b)=>bar(p(...a),p(...b),.052,'#f1ece0',false,.022)
    for(const c of [-.71,.71]){
      const point=t=>[c+.344*Math.cos(t),.124+.344*Math.sin(t)]
      for(let i=0;i<16;i++)mark(point(i*Math.PI/8),point((i+1)*Math.PI/8))
    }
    const line=[[-.71,.124],[-.39,-.295],[0,.124],[-.71,.124],[-.24,.124],[.375,-.244],[-.39,-.295]]
    for(let i=1;i<line.length;i++)mark(line[i-1],line[i])
    mark([.71,.124],[.312,-.433]);mark([.312,-.433],[.574,-.433]);mark([-.57,-.33],[-.229,-.33])
  }
}
export function westRoad({path,fill,tree}){
  // Stagger the breaks at the north face of the residence and the café.
  // Keep both the stone marker and the mouth of the side lane exposed.
  for(const [u,end] of [[.83,37.75],[48.14,69.82]]){
    path([at(u,95.24-u*.0297),at(end,95.24-end*.0297)],'#c4c1b6',7.39,false,'butt')
  }
  pavePaths(path)
  terrace(path,fill)
  cycleTrack(path)
  // Keep the pedestrian openings, the dorm entrance crossing and the
  // parallel cycle track unplanted. Segmented low beds follow the road.
  for(const [lo,hi] of [[5,18.7],[25,34],[48,57.5],[60.9,73.2]]){
    for(let u=lo;u<=hi;u+=.79){
      const [x,z]=at(u,79.51-u*.0297)
      leafPatch(x,.29,z,.68,.36,.602,Math.sin(u*2)>.68?'#79564a':'#637c3a',u)
    }
  }
  function sapling(u,v,h){
    const [x,z]=at(u,v)
    if(trees.some(t=>Math.hypot(t.x-x,t.z-z)<2.65))return
    const y=height(x,z)
    tree(x,z,h,'green',y)
    if(!trees.some(t=>t.x===x&&t.z===z))return
    for(let i=0;i<3;i++){
      const a=2.094*i+.41,xx=x+.812*Math.cos(a),zz=z+.812*Math.sin(a)
      bar([xx,height(xx,zz),zz],[x,y+1.56,z],.04,'#8b785c',true)
    }
    cyl(x,y+1.332,z,.115,.553,'#477c74')
  }
  for(const u of [6.4,12.75,18.42,25.7,33.5,49.8,55.95,62.38,69.36])
    sapling(u,79.51-u*.0297,5.42+.41*Math.sin(u))
  for(const u of [4.2,10.8,17.4,24,30.6,36.5,49.5,56.1,62.7,69.3])
    sapling(u,91.03-u*.0297,5.51+.52*Math.cos(u))
  for(const u of [1,8.9,16.8,24.7,48.4,56.3,64.2,72.1])sapling(u,28.24+.015*u,6.16+.6*Math.sin(u))
  for(const v of [32,39,46,53,60])sapling(77.39,v,5.49+.4*Math.sin(v))
  for(const u of [3.6,11.6,19.6,27.6,53.8,61.8])sapling(u,69.86-u*.0297,3.18+.11*Math.cos(u))
  // Curved foliage masses on opposite sides of the main walk.
  for(const [u,v,r,s,tilt] of [[13.6,32.7,11.4,4.36,.12],[58.5,39.1,9.1,5.34,.41],[19.8,56.1,6.64,3.46,-.7]]){
    const shape=(a,d)=>pt(u,v,tilt,d*r*Math.cos(a),d*s*Math.sin(a))
    for(let i=0;i<69;i++){
      const a=2*Math.PI*i/69,j=i%3,weight=(j===2?.73:1)+.135*Math.cos(3*a+v)+.063*Math.cos(7*a)
      const [x,z]=at(...shape(a,weight))
      if(Math.cos(3*a+u)>.89&&j===2)continue
      const h=.38+.18*Math.cos(a*4)+.099*j
      leafPatch(x,height(x,z)+h*.71,z,1.04,h,.839,Math.cos(a*2+u)>.72?'#714747':j?'#668239':'#769446',a)
    }
    for(let i=0;i<6;i++)sapling(...shape(i*1.17,.6),5.53+.84*Math.cos(i+u))
  }
}
