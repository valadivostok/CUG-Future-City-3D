// The local axes are the south elevation of scripts/chongshan.py and its
// perpendicular west return. Heights are relative to the lake-side drive.
export const csAngle=Math.atan2(284,510)
const c=Math.cos(csAngle),s=Math.sin(csAngle)
export function csLocal(x,z){
  const dx=x+209.35,dz=z+103.958
  return [c*dx+s*dz,c*dz-s*dx]
}
// Constant pitch in the middle with short, tangent transitions at both ends.
function slope(a,b,x){
  const t=Math.max(0,Math.min(1,(x-a)/(b-a))),k=.15
  return (t<k?t*t/(2*k):t>1-k?1-k-(1-t)**2/(2*k):t-k/2)/(1-k)
}
export function csGround(x,z){
  if(x<=-278||x>=-150||z<=-214||z>=-42)return 0
  const [u,v]=csLocal(x,z)
  // Follow the diagonal street, keeping both ends of the first riser on the
  // same flat apron. Limit the bank before the low arcade across the road.
  return 3.62*slope(-39.2,-32,u)*slope(34,-3,u)
    *slope(-94,-49,v)*slope(64,6,v)
    *slope(-278,-251,x)*slope(-150,-173,x)*slope(-42,-71,z)
}
export function csFloor(x,z){
  if(x< -217||x> -114||z< -151||z> -79)return
  const [u,v]=csLocal(x,z)
  if(u>55)return csEast(x,z,u,v)
  // West stair, northern side ramp and south stair share the generated mesh.
  if(v>=-33.5&&v<=-16.5&&u>=-6.315&&u<=.3)
    return 3.62+.14*Math.min(10,1+Math.floor((6.315+u)/.36))
  if(v>=-46.4&&v< -33.5&&u>=-2.685&&u<=-.595)
    return 3.62+1.4*(v+46.4)/12.9
  if(Math.abs(u-38.25)<=3.2&&v<=.7&&v>=-6.8)
    return .147*Math.min(10,1+Math.floor((.7-v)/.36))
}
// Shared parametrisation of the east garden in scripts/chongshan.py.
// Coordinates of the two end rails differ in length. Interpolate both.
const plan=(u,v)=>[-209.35+c*u-s*v,-103.958+s*u+c*v]
const NW=[-135.99,-117.451],NE=[-115.03,-117.451],SW=plan(58,-30.9),SE=plan(78,-30.9)
export function csSlope(t,v){
  return NW.map((p,i)=>(1-v)*((1-t)*p+t*NE[i])+v*((1-t)*SW[i]+t*SE[i]))
}
function gardenFloor(x,z){
  // Invert the bilinear quadrilateral. The horizontal northern edge makes
  // bisection in t stable even beside the acute south-eastern corner.
  let lo=0,hi=1,t,v
  for(let i=0;i<19;i++){
    t=(lo+hi)/2
    v=(z-NW[1])/((1-t)*SW[1]+t*SE[1]-NW[1])
    if(x>csSlope(t,v)[0])lo=t
    else hi=t
  }
  if(v<-.0001||v>1.0001||Math.abs(x-csSlope(t,v)[0])>.003)return
  const y=7.56-7.46*t,leg=Math.min(5,Math.floor(6*t))
  // Stay on the crown of the paved strip. Resolve the depth of each of the
  // sixteen sloping segments independently, including the two switchbacks.
  let top=y
  for(let i=Math.max(0,leg-1);i<=Math.min(5,leg+1);i++){
    const j0=Math.max(0,Math.floor((6*t-i)*16)-5),j1=Math.min(15,j0+11)
    const at=j=>csSlope((i+j/16)/6,i%2?.94-.87*j/16:.07+.87*j/16)
    for(let j=j0;j<=j1;j++){
      const [a,b]=at(j),[p,q]=at(j+1)
      const A=p-a,B=q-b,w=Math.hypot(A,B)
      const along=((x-a)*A+(z-b)*B)/w
      if(along<-.05||along>w+.05||Math.abs((x-a)*B-(z-b)*A)>.675*w)continue
      top=Math.max(top,7.705-7.46*(i+(j+.5+(along-w*.5)/(w+.1))/16)/6)
    }
  }
  return top
}
function csEast(x,z,u,v){
  if(u>=58.991&&u<=79&&Math.abs(v+28.6)<2.105){
    let distance=79-u
    for(let i=0;i<45;i++){
      distance-=i===14||i===29?1.77:.383
      if(distance<0)return (i+1)*7.63/45
    }
    return 7.63
  }
  if((u>=55.4&&u<=58.991&&v>=-30.88&&v<=-26.32)
    ||(u>=55.15&&u<=58.51&&v>=-46.21&&v<=-30.87))return 7.63
  if(x>=-144&&x<=-115&&z>=-117.46&&z<=-93)return gardenFloor(x,z)
}
