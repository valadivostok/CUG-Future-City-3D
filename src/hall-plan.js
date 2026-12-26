// Ground directions inferred from 71507207 b/d. The theatre underpass,
// north end of Zhixing and east face of the library are independent anchors.
// East is +X, south is +Z. Position and width are local estimates in metres.
export const halfLane=3.5
export const eastLink=[[108.5,-78],[192.12,-78]]
export const hallDrive=[
  [117.21,-131.79],[119.89,-129.11],[121.46,-127.24],[122.46,-125.22],
  [122.99,-122.91],[122.96,-120.8],[122.44,-118.83],[121.55,-116.83],
  [118,-111],[113.1,-95.9],[111.35,-90.19],[110.07,-87.2],[109.06,-85.41],
  [108.5,-83.1],[108.5,-78],[108.5,-46.18],[108.06,-44.02],[106.83,-42.15],
  [99.17,-34.05],[97.94,-32.18],[97.5,-30.02],[97.5,31.14]
]
export const libraryWalk=[[66.44,-33.71],[68.32,-31.74],[68.96,-30],[68.96,-23],[68.96,19.25],[68.96,28],[69.44,31.06]]
export const gardenWalk=[
 [68.96,-13.4],[72.4,-12.31],[76.7,-11.64],[80.75,-11.46],
 [84.62,-11.9],[88.6,-12.92],[94.18,-15.09]
]
export const pondWalk=[[116.3,-105.87],[119.88,-104.81],[126.91,-105.29],
 [133.82,-106.94],[141.16,-110.55],[145.11,-112.1],[150.55,-113.29],
 [154.38,-115.62],[157.14,-117.61],[159.25,-119.11],[160.6,-119.8]]
// Offset the centre line at its angle bisectors. Using the same sections
// for the red strip, edging and asphalt keeps their joints coincident.
export function parallel(points,distance){
 const normal=points.slice(1).map(([u,v],i)=>{
   const [x,z]=points[i],d=Math.hypot(u-x,v-z)
   return [(z-v)/d,(u-x)/d]
 })
 return points.map(([x,z],i)=>{
   const [a,b]=normal[Math.max(0,i-1)],[c,d]=normal[Math.min(normal.length-1,i)]
   const r=distance/(1+a*c+b*d)
   return [x+(a+c)*r,z+(b+d)*r]
 })
}
export function section(points,lo,hi){
 return [...parallel(points,lo),...parallel(points,hi).reverse()]
}
export function distanceTo(points,x,z){
 let nearest=Infinity
 for(let i=1;i<points.length;i++){
   const [u,v]=points[i-1],dx=points[i][0]-u,dz=points[i][1]-v
   const t=Math.min(1,Math.max(0,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)))
   nearest=Math.min(nearest,Math.hypot(x-u-dx*t,z-v-dz*t))
 }
 return nearest
}
