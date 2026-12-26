import {CatmullRomCurve3,Vector3} from 'three'
import {sw} from './southwest.js'

// 校方总平面图学一食堂南侧灰线，结合 t39.8、t42.9 与用户圈出的航拍。
// 控制点以现有建筑外墙、南门门翼和校界为约束，非测量坐标。
// Keep separate from main drives: the default 9.9 m cross-section would
// remove the verge at the tight west bend and cover the dining hall skirt.
export const laneWidth=3.56
const via=[sw(0,62.3),sw(8.6,62.3),sw(12.4,63.3),sw(15.6,66.4),
  sw(17.8,73.35),sw(21.52,76.43),[-179,93.35],[-168,98.45],
  [-145,108.13],[-119.6,118.28],[-103.6,124.65],[-98.7,126.68],
  [-96,128.57],[-94.47,132.64],[-92.54,134.8],[-89.3,135.73],
  [-69,138.43],[-49.5,141.58],[-31,144.19],[-20.5,145.68],
  [0,147.61],[21,149.02],[31,149.36],[49,149.54],[73,149.54],
  // t62_5 shows the built east extension past the planned T.
  [81.4,149.54],[86.5,149.54],[92,149.54],[116,149.47],[141.3,149.47],
  [144.2,148.93],[146.55,147.41],[147.92,145.19],[148.4,142.65],
  [148.4,131],[148.4,106],[148.4,86],[148.4,81]]
function smooth(xz){
  const c=new CatmullRomCurve3(xz.map(([x,z])=>new Vector3(x,0,z)),false,'centripetal')
  c.arcLengthDivisions=1600
  return c.getSpacedPoints(Math.ceil(c.getLength()/.54)).map(p=>[p.x,p.z])
}
export const rearLane=smooth(via)
// Two dining service entrances and the narrow link between the angled
// first-group wing and the west end of its southern neighbour.
export const returns=[
  smooth([[-31,91],[-31,113],[-31,136.8],[-31,144.19]]),
  smooth([[31,91],[31,113],[31,143.6],[31,149.36]]),
  smooth([[-93,113],[-93.2,121.45],[-94.46,124.11],[-96.21,125.42],[-99.14,126.52]]),
  smooth([[86.5,139.3],[86.5,144.57],[86.5,149.54]])]
export const innerLanes=[rearLane,...returns]
// Keep the existing 科技五路 axes and gate junction. Round only the kinks
// beside the dormitories so the tree belt follows a continuous tangent.
function frontage(){
  const turns=[[112,174],[30,174],[-60,164],[-151,139],[-224,103]]
  const q=[turns[0]]
  for(let i=1;i<turns.length-1;i++){
    const [x,z]=turns[i]
    const end=([a,b])=>{
      const k=33/Math.hypot(a-x,b-z)
      return [(a-x)*k,(b-z)*k]
    }
    const [a,b]=end(turns[i-1]),[u,v]=end(turns[i+1])
    for(let j=0;j<=12;j++){
      const t=j/12,h=(1-t)**2
      q.push([x+h*a+t*t*u,z+h*b+t*t*v])
    }
  }
  return [...q,turns.at(-1)]
}
export const southFrontage=frontage()
export function offset(line,i,side){
  const [a,b]=line[Math.max(0,i-1)],[x,z]=line[i],[u,v]=line[Math.min(i+1,line.length-1)]
  const k=side/Math.hypot(u-a,v-b)
  return [x-(v-b)*k,z+(u-a)*k]
}
