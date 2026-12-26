import {sw} from './southwest.js'

// Clockwise, starting just outside the stone piers of the northwest gate.
// Axes match the as-modelled gate wings and the tree belt behind the dorms.
// Coordinates are visual estimates in metres, not a cadastral boundary.
export const runs=[
  [[-255.2,-329],[-246.8,-328.04],[-26.2,-328.04]],
  [[26.2,-328.04],[201,-328.04],[211.2,-329.95],[306,-329.95],
    [311.06,-329.86],[313.15,-324.5],[314.18,-271],[315.8,-150],[316.85,35],[317.34,148.7],
    [316.4,153.26],[312.8,156.56],[308.53,157.48],[148,157.48],[41,157.18],
    [21,156.31],[0,154.83],[-22,152.55],[-53,147.8],[-80,143.72],[-92.1,141.86],
    [-97.5,139.1],[-101.6,135.67],[-120,127.14],[-146,115.78],[-169,105.84],[-180.8,100.45],
    sw(24.3,86.95)],
  [sw(-24.3,86.95),[-245,69.77],[-273,52.85],[-290,41.58],[-295,36],[-297.54,28],
    [-300.2,-94],[-304.95,-194],[-306.43,-250.95]],
  [[-306.76,-265.05],[-307.55,-319.65],[-306.37,-324.55],[-302.82,-328.1],[-297,-329],[-272.8,-329]]
]
export const perimeterSegments=runs.flatMap((line,run)=>line.slice(1).map(([u,v],i)=>{
  const [x,z]=line[i]
  return {x,z,u,v,run,a:Math.atan2(v-z,u-x),length:Math.hypot(u-x,v-z)}
}))
