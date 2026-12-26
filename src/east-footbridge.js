// 71507207/d, 72430209/l, aerial/lake/t35_5. The span by the SE
// corner of the classrooms runs nearly parallel to 至善桥. Units: model m.
// The short straight section of the southern fork is shared by both paths.
export const span={x:69,north:-78.5,south:-63.5,half:1.82,rail:1.708,top:.56,lead:4.72}
const {x,north,south,half,top,lead}=span
export const inlet=[[45,-74.77],[59,-75.6],[66,-75.46],[73,-75.58],[80.82,-77.91],[86.5,-82.2],[89.53,-92],[89.81,-104]]
export const spit=[[91,-80],[86,-73.85],[80,-70.94],[73,-67.59],[66.28,-65.25],[62.48,-56.1],[56,-50.4]]
export const straight=[[x,-87.25],[x,north],[x,south],[x,south+lead],[x,-53],[68.34,-45.54],[66.9,-40.35],[65.42,-37.65],[63.94,-36.18]]
export const fork=[[x,south+lead],[70.12,-56.87],[71.69,-55.31],[73.42,-54.18],[75.86,-53.45],
  [78.48,-53.21],[81,-53.52],[83.41,-54.57],[85.49,-56.5],[87.3,-59.42],
  [89.2,-64.4],[90.43,-67.24],[92.43,-69.77],[94.85,-71.15],[100,-71.55],[105,-71.55]]
export const paths=[straight,fork]
// Clear both the outer classroom corner and the raised diagonal approach
// of Guanshui Bridge. The latter can only be joined at the foot of its ramp.
export const campusBank=[[-121,-79],[-106,-86],[-83,-90],[-13,-88],[55,-86],[74.1,-86.8],
  [77.42,-86.98],[80.25,-87.95],[82.36,-89.47],[83.99,-91.55],[84.85,-94.09],
  [85.07,-97.02],[85,-106],[85.05,-116],[85.05,-147.1],[84.6,-149.18],
  [83.24,-151.45],[82.07,-153.33],[81.46,-155.39],[81.46,-158.9],[81.82,-160.67],
  [83.19,-162.48],[85.6,-164.6]]
export const bankStrip=[[10.6,-87.61],...campusBank.slice(4).filter(([,z])=>z>=-155.4)]
export function keepApproaches(x0,z){
  if(x0>79.6&&x0<89.22&&z< -89.3&&z> -157)return true
  if(x0<60||x0>104||z< -91||z> -32)return false
  for(const p of paths)for(let i=1;i<p.length;i++){
    const [u,v]=p[i-1],dx=p[i][0]-u,dz=p[i][1]-v
    const t=Math.max(0,Math.min(1,((x0-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)))
    if(Math.hypot(x0-u-t*dx,z-v-t*dz)<3.06)return true
  }
  return false
}
export function deckY(u,z){
  if(Math.abs(u-x)>half||z<north-lead||z>south+lead)return 0
  return top*Math.max(0,1-Math.max(0,north-z,z-south)/lead)
}
