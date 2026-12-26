// Low planting only. Local survey references 71590157, 72430208, 71472798,
// 71472801, 71590153, 72430211 and aerial/lake/t38_3. They support the
// arrangement of planting, not exact species or individual ground plants.
import {grade} from './terrain.js'
import {groundTuft,leafPatch,trees,solids,intersects,inside} from './world.js'
import {shoreReserve} from './shore.js'

const tau=Math.PI*2
function toSegment(x,z,[a,b],[c,d]){
  const dx=c-a,dz=d-b
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)))
  return Math.hypot(x-a-dx*t,z-b-dz*t)
}
export function plantLayers({land,onWater,boundary,roads,lake}){
  let seed=329741
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const rows=roads.flatMap(r=>r.slice(1).map((q,i)=>[r[i],q]))
  const stats={shrubs:0,tufts:0,areas:{}}
  const counts=stats.areas
  const used=new Set()
  const dry=['#63843e','#6d8c41','#789846','#819448']
  const moisture=['#708d3d','#547d40','#617e43','#869649']
  const clipped=['#496c35','#638443','#547034','#597a43']
  const pick=list=>list[Math.floor(random()*list.length)]
  function free(x,z,r){
    if(Math.hypot(x+128,z+12)<16.84+r)return false
    if(!inside(x,z,boundary)||!land(x,z)||onWater(x,z)||shoreReserve(x,z))return false
    // Retain the complete bowl, tennis and basketball grounds, ramps,
    // water gardens and the library's existing stepped planters.
    if(x>166&&z< -223||x>204&&z< -165||x>198&&z>45||
       Math.abs(x)<58&&z>-49&&z<19||x>-165&&x< -112&&z> -119&&z< -79||
       x>-19&&x<14&&z>88&&z<101)return false
    if(intersects(x,z,solids,r+.32))return false
    const y=grade(x,z)
    for(let i=0;i<8;i++){
      const a=tau*i/8,u=x+Math.cos(a)*r,v=z+Math.sin(a)*r
      if(!land(u,v)||onWater(u,v)||Math.abs(grade(u,v)-y)>.092)return false
    }
    for(const [u,v] of rows)if(toSegment(x,z,u,v)<5.62+r)return false
    return true
  }
  function group(area,x,z,size,shrub=false,red=false){
    const k=Math.round(x*1.65)+','+Math.round(z*1.65)
    const span=size*(shrub?1.12:.94)
    if(used.has(k)||!free(x,z,span))return
    used.add(k)
    const y=grade(x,z),a=random()*tau,wet=area==='shore'
    if(shrub){
      const height=size*(.46+.17*random())
      leafPatch(x,y+height*.70,z,size,height,size*.77,red?'#83524a':pick(clipped),a,.09,.06)
      stats.shrubs++
    }else{
      // Irregular groups rather than repeating a single horizontal patch.
      for(let i=0;i<3;i++){
        const angle=a+2.4*i,r=i?size*.41:0
        const u=x+r*Math.cos(angle),v=z+r*Math.sin(angle)
        groundTuft(u,grade(u,v),v,size*(.34+random()*.21),
          size*((wet?.53:.29)+random()*.24),pick(wet?moisture:dry),angle)
        stats.tufts++
      }
    }
    counts[area]=(counts[area]||0)+1
  }
  // The large central lawns remain open. Place loose understorey groups by
  // existing trunks only. Do not change tree centres, radii, or collision.
  for(const {x,z,r} of trees){
    const area=z>40?'living':x<-151&&z> -104?'grove':x>187?'sport':
      x>96&&z< -190?'chongyi':z<-232?'north':z< -89?'teaching':'shore'
    if(r<1.05||x>300||z< -311)continue
    const chance={living:.58,grove:.78,sport:.26,chongyi:.59,north:.31,teaching:.44,shore:.66}[area]
    if(random()>chance)continue
    const start=random()*tau,n=area==='grove'?6:4
    for(let i=0;i<n;i++){
      const a=start+i*.47+random()*.29,d=.67+r*(.17+.32*random())
      const woody=i===1||area==='grove'&&i===2
      group(area,x+Math.sin(a)*d,z+Math.cos(a)*d,.42+.27*random(),woody)
    }
  }
  // Existing pond polygon is the setback reference. Exclude the south
  // terraces, timber decks, bridges and wetland filter beds.
  for(let i=0;i<lake.length;i+=3){
    const [x,z]=lake[i],[u,v]=lake[(i+1)%lake.length]
    const a=Math.atan2(v-z,u-x)
    if(Math.abs(x)<16||z> -12||shoreReserve(x,z))continue
    for(let j=-1;j<=1;j++){
      const d=2.11+.45*random()
      group('shore',x+Math.sin(a)*d+j*.62*Math.cos(a),z-Math.cos(a)*d+j*.62*Math.sin(a),.39+.16*random(),j===0)
    }
  }
  // Planting strips next to existing beds and street trees; dimensions
  // clipped by the canvas land mask, navigation solids, and road envelope.
  const strips=[
    ['living',-77,45.21,-39,45.21],['living',40,45.21,75,45.21],
    ['living',-20,51,-20,83],['living',20,51,20,83],
    ['chongyi',132,-259.61,159,-259.61],
    ['teaching',-4.42,-201,-4.42,-179],['teaching',4.42,-201,4.42,-179],
    ['teaching',-4.43,-140,-4.43,-118],['teaching',4.43,-140,4.43,-118],
    ['grove',-225,-64,-198,-50],['grove',-206,-31,-170,-23],
    ['north',-85,-253,-32,-253],['north',31,-253,78,-253]
  ]
  for(const [area,x,z,u,v] of strips){
    const count=Math.ceil(Math.hypot(u-x,v-z)/.81)
    for(let i=0;i<=count;i++){
      const t=i/count,red=area==='living'&&i%13<4
      const px=x+t*(u-x)+random()*.18,pz=z+t*(v-z)+random()*.2
      const low=area==='teaching',edge=area==='living'&&z===45.21
      group(area,px,pz,edge?.41:low?.48:.58+.12*random(),!low&&i%6!==1,red)
    }
  }
  // The six lawns beside the library's north staircase are raised meshes
  // (library.js). Their top is 0.11 m. Stay inside the grass box behind the
  // existing hedge, leaving the ends of the return paths clear.
  for(const side of [-1,1])for(let k=0;k<3;k++){
    const cx=side*(17+7.7*k)
    for(let j=0;j<11;j++){
      const x=cx+(j-5)*.56,z=-41.97+.23*random()
      if(intersects(x,z,solids,.4)||onWater(x,z))continue
      groundTuft(x,.11,z,.23+.1*random(),.24+.18*random(),pick(dry),random()*tau)
      stats.tufts++
      counts.library=(counts.library||0)+1
    }
  }
  return stats
}
