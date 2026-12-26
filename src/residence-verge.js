import {box,tree,trees,leafPatch,intersects,solids,inside} from './world.js'
import {rearLane,returns,innerLanes,offset,laneWidth} from './residence-path.js'
import {sw,angle} from './southwest.js'
import {outer as main} from './road-plan.js'

// Low cut-stone edging. At the two dining-side T junctions the inside
// edge peels back to both entrances. No centre stripe on this small lane.
export function residenceVerge({path,fill,boundary}){
  const asphalt='#686f73',curb='#cbc9be',r=laneWidth/2
  const openings=[...returns.map(p=>p.at(-1)),[-108,122.9],[-166,99.25]]
  const apron=[sw(0,62.3),[148.4,81]]
  // Open ends where the side streets meet a wider paved surface. Rounded
  // stroke caps otherwise leave a pale crescent across the driving line.
  for(const p of innerLanes)path(p,curb,laneWidth+.51,false,'butt')
  for(const p of innerLanes)path(p,asphalt,laneWidth,false,'butt')
  // Flare the two ends and remove round line caps from the main street.
  fill(...sw(0,62.3),9.91,5.37,'#757b7d',angle)
  fill(148.4,81,5.45,9.91,'#757b7d')
  for(const s of [-1,1]){
    const mouth=[]
    for(let i=0;i<=12;i++){
      const a=i*Math.PI/24
      mouth.push([4.93+2.32*(1-Math.cos(a)),s*(r+2.32*(1-Math.sin(a)))])
    }
    for(const transform of [(u,v)=>sw(u,62.3+v),(u,v)=>[148.4+v,81+u]]){
      const q=mouth.map(([u,v])=>transform(u,v))
      path([transform(4.88,0),...q,transform(7.28,0)],'#74797d')
      path(q,curb,.141)
    }
  }
  // The building-end service drive is wider than the rear lane. Hold
  // that width all the way to the two curved returns in t39_8/t42_9.
  fill(86.5,144.5,5.09,10.46,asphalt)
  for(const s of [-1,1])box(86.5+2.67*s,.04,141.89,.17,.08,5.34,curb)
  // Short broken edge band on the straight beside the training field.
  for(let i=0;i<17;i++)fill(149.92,88.2+i*3.24,.122,1.68,'#dbdcd3')
  // The planting and side kerbs are cut at the existing pedestrian links.
  for(const s of [-1,1])for(const [j,line] of innerLanes.entries()){
    const open=(x,z)=>{
      if(!j){
        if(apron.some(([a,b])=>Math.hypot(x-a,z-b)<7.39))return true
        if(x>145&&Math.abs(z-113)<2.8)return true
        if(s<0&&openings.some(([a,b])=>Math.hypot(a-x,b-z)<(a===86.5?5.8:3.59)))return true
      }else{
        if(z<94||Math.abs(z-113)<2.55||j===1&&z<100||j===2&&z<98||j===4)return true
        const [a,b]=line.at(-1)
        if(Math.hypot(a-x,b-z)<3.14)return true
      }
      return intersects(x,z,solids,.15)
    }
    for(let i=0;i<line.length-1;i+=2){
      const [x,z]=offset(line,i,s*(r+.102)),[u,v]=offset(line,Math.min(i+2,line.length-1),s*(r+.102))
      if(open(x,z)||open(u,v))continue
      const len=Math.hypot(u-x,v-z),a=Math.atan2(v-z,u-x)
      box((x+u)/2,.039,(z+v)/2,len-.012,.086,.163,i%6?'#c3c3bb':'#b3b4ad',a)
    }
  }
  // Real corner returns instead of laying a sharp rectangle across the lane.
  for(const x of [-31,31,86.5]){
    const z=x<0?144.19:x===31?149.36:149.54,skew=x<0?.136:x===31?.018:0
    const wide=x===86.5,half=wide?2.545:r,bend=wide?3.2:1.74
    for(const s of [-1,1]){
      const arc=[]
      for(let i=0;i<=10;i++){
        const a=i*Math.PI/20
        const dx=s*(half+bend*(1-Math.cos(a)))
        arc.push([x+dx,z-r-bend*(1-Math.sin(a))+skew*dx])
      }
      const dx=(half+bend)*s
      path([[x,z-r-bend],...arc,[x+dx,z+skew*dx],[x,z]],asphalt)
      path(arc,curb,.15)
      // Broken stone runs stop at each mouth instead of crossing the T.
      for(let j=1;j<arc.length;j++){
        const [a,b]=arc[j-1],[u,v]=arc[j],yaw=Math.atan2(v-b,u-a)
        box((a+u)/2+.088*s*Math.sin(yaw),.038,(b+v)/2-.088*s*Math.cos(yaw),
          Math.hypot(u-a,v-b)-.007,.081,.144,curb,yaw)
      }
    }
  }
  // South-facing planted strips beside the aprons in t62_5.
  for(const [x0,x1,z] of [[39.6,79.3,145.21],[94.4,139.6,146.09],[-75.4,-40.8,135.33]]){
    for(let j=0;j<3;j++){
      const a=x0+(x1-x0)*j/3,b=x0+(x1-x0)*(j+1)/3-1.65
      fill((a+b)/2,z,b-a,1.19,'#748d46')
      for(let x=a+.3;x<b;x+=.78){
        leafPatch(x,.286+.036*Math.cos(x),z+.05*Math.sin(x),.65,.29+.084*Math.sin(x*2),.524,
          Math.sin(x*.52)>.85?'#6d773d':'#57733a',.133*Math.cos(x))
      }
    }
  }
  // A single line of young trees is visible between the lane and 科技五路.
  // Use the complete pavement width to keep trunks off both surfaces.
  function offStreet(x,z){
    for(let j=1;j<main.length;j++){
      const [a,b]=main[j-1],[c,d]=main[j],p=c-a,q=d-b
      const t=Math.max(0,Math.min(1,((x-a)*p+(z-b)*q)/(p*p+q*q)))
      if(Math.hypot(x-a-t*p,z-b-t*q)<11.86)return false
    }
    return true
  }
  for(let i=58;i<rearLane.length-29;i+=14){
    const [x,z]=offset(rearLane,i,4.52+.22*Math.cos(i))
    if(x>144||x>130&&z<148)continue
    if(!offStreet(x,z)||intersects(x,z,solids,2)||trees.some(t=>Math.hypot(t.x-x,t.z-z)<3.2))continue
    if(!inside(x,z-2,boundary)&&!inside(x,z-4,boundary))continue
    const d=trees.length
    tree(x,z,5.58+.91*Math.sin(i*.71)+.41*Math.sin(i*.225),i%13===0?'gold':'green')
    if(d===trees.length)continue
    fill(x,z,1.04,1.04,'#746648')
    for(let k=-6;k<=6;k+=2){
      if(k===0||Math.sin(i*.71+k)>.86)continue
      const [a,b]=offset(rearLane,i+k,4.36+.29*Math.cos(i+k))
      if(!offStreet(a,b))continue
      leafPatch(a,.29,b,.72,.39+.091*Math.sin(k+i),.57,k===2?'#64813e':'#557639',i*.13)
    }
  }
  // Green pockets at either side of the canteen, separated by the
  // rear apron and the two service drives visible in the aerial.
  for(const [x,z] of [[-26.36,140.25],[22.46,144.13],[26.25,142.5],[-36.46,139.42]]){
    if(intersects(x,z,solids,1.92)||trees.some(t=>Math.hypot(t.x-x,t.z-z)<3.36))continue
    tree(x,z,6.22+.61*Math.cos(z),'green')
    for(const m of [-1,1])leafPatch(x+.77*m,.38,z,.88,.43,.67,'#597639',m)
  }
}
