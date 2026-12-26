// Local metres. The 71472800 panorama documents relative levels, not survey heights.
// Preserve the campus datum on both promenades. 8 bench courses × 3 short rises.
export const bowl={
  west:213.4,east:308.6,north:-328.4,south:-174.2,x:263.5,z:-252,
  floor:-3.60,rows:8,tread:.90,steps:24,depth:7.2,
  southDepth:4.68,endSteps:18
}
const {west:W,east:E,north:N,south:S,z:Z,depth:D,floor:F}=bowl
export const aisles=[-47.6,-25.8,-11.4,11.4,25.8,47.6].map(offset=>[Z+offset,Math.abs(offset)<12?1.72:2.04])
export const endAisles=[237,289]
export const stadiumXs=[W,E],stadiumZs=[N,S]
export const promenades=[
  [[197,-169],[208.3,-169],[303.8,-169],[305.6,-165.5],[305.6,-81.5],[302,-78]],
  [[204,-322],[208.3,-317.7],[208.3,-169]]
]
export const onFloor=(x,z)=>x>=W&&x<=E&&z>=N&&z<=S
export const inBowl=(x,z)=>x>W&&x<E&&z>N&&z<S
// For step k from the bottom, the top of the outermost step is zero.
// Half-open intervals assign each riser to the higher tread.
const stair=(run,len,n,rise)=>F+Math.min(n,1+Math.floor(Math.max(0,len-run)*n/len+1e-8))*rise
export function stadiumSurface(x,z){
  if(!inBowl(x,z))return 0
  const along=Math.abs(z-Z)
  if(x<=W+D&&along<58){
    if(along<=10.4)return 0
    if(aisles.some(([c,d])=>Math.abs(z-c)<=d/2))return stair(x-W,D,24,.15)
    return stair(x-W,D,8,.45)
  }
  if(z>=S-bowl.southDepth&&endAisles.some(c=>Math.abs(x-c)<1.25)){
    return stair(S-z,bowl.southDepth,18,.20)
  }
  // Match the six solid courses flanking the two south stairways.
  if(z>=S-bowl.southDepth&&(x<256.6||x>269.4))
    return stair(S-z,bowl.southDepth,6,-F/6)
  if(z<N+3.08)return stair(z-N,3.08,4,.45)
  return F
}
