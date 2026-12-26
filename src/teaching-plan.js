// Registration against the school plan and aerials t09_6, t60_6.
// k = -1 (north), +1 (south). The short wing meets the inner classroom
// bar. The opposite end opens to the sky. Dimensions in model metres.
const gap=6.65, courtDepth=20.5
export const teachingX=86.2, teachingHalf=3.4
export function teachingCourt(k){
  const z=-160+40*k
  return {z,mid:z-k*gap/2,depth:courtDepth-gap,
    gate:z+k*(courtDepth-gap)/2,street:k<0?teachingX:85.05}
}
// The last two points are shared with the lakeside lane and the bridge ramp.
export const teachingDrive=[[teachingX,-243],[teachingX,-177.3],[85.53,-174.1],
  [85.13,-171.8],[85.35,-167.7],[85.6,-164.6],[87.79,-161.21]]
