// TJAD 40, 41, 48 and 50. Fit the conference entrance and both
// reading terraces to the existing tower and the footpath at X = 69.
// These are reconstructed dimensions rather than surveyed coordinates.
export const hallBack=40, hallX=51, hallZ=-2, hallWidth=18.4, eastToe=67
export const hallNorth=hallZ-hallWidth/2, hallSouth=hallZ+hallWidth/2
export const southFlare=.195
export const southEdge=x=>hallSouth+(x-hallX)*southFlare
export const eastSteps=[
  [-29,-17.75,'grass'],[-17.75,-15,'stair'],[-15,-12.35,'seat'],
  [11.68,15,'seat'],[15,17.75,'stair'],[17.75,21,'grass']
]
export const lobbyDepth=1.26, lobbyWidth=5.06
// Short stone benches branch off the two outer stair flights.
export const terraces=eastSteps.filter(([, ,kind])=>kind==='grass').flatMap(([lo,hi])=>{
  const north=hi<0,depth=north?6.05:2.18
  const z=north?hi-depth/2+.04:lo+depth/2-.04
  return [1,3,5].map(i=>{
    const t=i/6
    return {x:hallX+t*(eastToe-hallX),z,depth,t}
  })
})

export function eastLevel(x,z,deck){
  if(x<hallX)return deck
  if(z>hallNorth&&z<southEdge(x))return .05
  for(const p of terraces)if(Math.abs(z-p.z)<=p.depth/2&&Math.abs(x-p.x)<=.62)
    return deck*(1-p.t)+.27
  const t=Math.max(0,(eastToe-x)/(eastToe-hallX))
  for(const [a,b,kind] of eastSteps)if(z>=a&&z<=b&&kind!=='grass'){
    const count=kind==='stair'?30:10
    return deck*Math.ceil(count*t)/count
  }
  return t*deck
}
