import {csGround} from './chongshan-site.js'
// The environmental studies site falls four metres west to east (TJAD).
// Only the two levels are documented. Blend to the previous datum at adjacent roads.
function ease(lo,hi,v){
  const t=Math.min(1,Math.max(0,(v-lo)/(hi-lo)))
  return t*t*(3-2*t)
}
// Garden opposite the third basin, 71472801/r. Only the order of the
// terraces is legible in the photograph. The rise is a model estimate.
export function gardenPoint(a,r){
  return [119+Math.cos(a)*r*1.13, -201+Math.sin(a)*r*.9]
}
export function grade(x,z){
  if(x>89&&x<149&&z>-225&&z<-177){
    const r=Math.hypot((x-119)/1.13,(z+201)/.9)
    return .53*ease(25.7,21,r)+.86*ease(18.6,13.8,r)+.49*ease(10.7,7.3,r)
  }
  return csGround(x,z)
}
