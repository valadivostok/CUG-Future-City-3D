// Local model metres. Door position and ramp fall are estimates from the
// east-facing portal in 72430212/l, the aerial and the user's marked corner.
export const mainEast=76, annexEast=86, garageZ=-267, garageHalf=3.12
export const annexSouth=-260.35,annexNorth=-306.2
export const rampTop=96.25
// Flat crossing, entry transition, main descent and a short easing inside.
// Side changes in level are hidden within the jambs and retaining walls.
const toe=78.25,shoulder=94.25
export const rampXs=[mainEast-.08,mainEast,toe,annexEast,shoulder,rampTop]
export const rampZs=[garageZ-garageHalf-.08,garageZ-garageHalf,garageZ+garageHalf,garageZ+garageHalf+.08]
export function rampFloor(x,z){
  if(x<mainEast||x>rampTop||Math.abs(z-garageZ)>garageHalf+1e-6)return
  if(x>=shoulder)return -.12*(rampTop-x)/(rampTop-shoulder)
  if(x>=toe)return -.12-1.92*(shoulder-x)/(shoulder-toe)
  return -2.04-.15*(toe-x)/(toe-mainEast)
}
