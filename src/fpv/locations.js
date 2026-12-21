import {aliases} from '../names.js'
// x, y, z in this scene's metre grid. Envelopes include adjacent public
// approach paths. The targets are points on the subject, never video times.
// Areas such as the lake or a stadium can also surround the camera.
const catalog=[
 ['北大门',[-21,0,-365],[21,22,-294],10,[[0,1,-318]],true],
 ['正心楼',[-86,0,-317],[4,24,-244],5,[[-24,10,-280],[-54,13,-286]]],
 ['综合服务大厅',[-84,0,-269],[-29,14,-237],8,[[-68,6,-260]]],
 ['能源中心',[-306,0,-335],[-244,32,-260],5,[[-283,9,-306]]],
 ['崇理楼',[-158,0,-230],[-88,32,-162],6,[[-124,12,-197]]],
 ['崇实楼',[-94,0,-245],[1,28,-166],6,[[-27,12,-199],[-28,10,-178]]],
 ['崇慧楼',[-94,0,-164],[1,29,-86],6,[[-29,10,-120]]],
 ['崇信楼',[-288,0,-244],[-210,31,-173],6,[[-247,13,-210]]],
 ['崇宇楼',[-292,0,-181],[-214,30,-101],6,[[-253,12,-151]]],
 ['崇善楼',[-224,0,-153],[-113,47,50],7,[[-166,15,-110],[-150,18,-83]]],
 ['崇智楼',[19,0,-319],[97,44,-225],6,[[54,12,-285],[44,12,-261],[74,13,-269]]],
 ['崇义楼',[94,0,-346],[193,58,-222],10,[[126,9,-267],[136,15,-287],[158,14,-285],[135,13,-310]]],
 ['明德广场',[-20,0,-191],[16,16,-126],10,[[0,4,-159]],true],
 ['公共教学楼',[15,0,-240],[88,45,-92],9,[[31,8,-160],[61,11,-177],[60,9,-140],[63,12,-208]],true],
 ['观水桥',[88,-1,-156],[114,15,-136],6,[[101,1,-148]]],
 ['三级池',[122,-1,-180],[183,16,-124],5,[[152,0,-158]],true],
 ['体育馆',[196,0,-177],[330,73,-76],9,[[222,12,-130],[264,13,-130],[270,13,-103],[301,12,-127]]],
 ['主运动场',[202,-5,-331],[312,56,-172],10,[[265,0,-253],[260,0,-192],[234,0,-298]],true],
 ['篮球场',[166,0,-293],[210,35,-226],7,[[185,0,-254]],true],
 ['集锦园',[193,0,-80],[264,37,-21],5,[[229,12,-50]]],
 ['志行活动中心',[146,0,-80],[196,40,-25],6,[[172,10,-49]]],
 ['弘雅堂',[96,0,-48],[179,42,30],6,[[134,13,-15]]],
 ['露天剧场',[128,0,-50],[173,22,2],7,[[154,2,-25]]],
 ['至真苑',[262,0,-18],[312,42,64],7,[[286,14,34],[286,14,-4]]],
 ['至诚苑',[154,0,-21],[261,71,81],7,[[177,12,67],[203,13,16],[235,12,34],[235,13,67]]],
 ['至礼苑',[23,0,39],[164,50,151],9,[[59,12,95],[59,12,135],[117,12,96],[117,12,136]],true],
 ['学生食堂',[-33,0,76],[30,39,149],6,[[0,9,123]]],
 ['至仁苑',[-167,0,38],[-21,54,145],8,[[-64,13,125],[-60,13,90],[-124,13,51],[-140,13,96]]],
 ['南门',[-229,0,98],[-122,55,114],9,[[-213,4,80],[-200,4,87]]],
 ['汇萃园',[-238,0,50],[-151,53,101],9,[[-215,8,37],[-219,8,59],[-211,14,19]]],
 ['至德苑',[-293,0,-28],[-150,53,114],8,[[-252,17,-3],[-259,17,29]]],
 ['静思广场',[-149,0,-39],[-99,30,18],5,[[-128,1,-12]]],
 ['镜湖栈道',[-105,0,-11],[-67,9,14],6,[[-87,.4,1]]],
 ['镜湖',[-124,-1,-83],[-33,22,1],10,[[-83,0,-35]],true],
 ['至善桥',[-12,0,-95],[12,17,-48],7,[[0,1,-63]]],
 ['图书馆',[-82,0,-59],[82,70,81],10,[[0,21,-4],[0,17,-20],[29,24,0],[-27,17,0],[0,24,18]]],
 ['海棠园',[-207,0,-75],[-133,25,8],5,[[-172,1,-36]]]
]
export const zones=catalog.map(([name,min,max,priority,targets,area=false])=>({name,alias:aliases[name]||'',min,max,priority,targets,area}))
function contains({min,max,targets,area},{p,q,fov}){
 if(!p.every((v,i)=>v>=min[i]&&v<=max[i]))return false
 if(area)return true
 const [x,y,z,w]=q
 const scale=Math.tan(fov*Math.PI/360)
 // Inverse quaternion to lens coordinates. Reject subjects behind the lens
 // or outside the interior of the composed 16:9 image.
 return targets.some(([u,v,s])=>{
   const a=u-p[0],b=v-p[1],c=s-p[2]
   const X=2*(z*b-y*c),Y=2*(x*c-z*a),Z=2*(y*a-x*b)
   const d=-(c+w*Z-x*Y+y*X)
   return d>.1&&Math.abs(a+w*X-y*Z+z*Y)<d*scale*1.64&&Math.abs(b+w*Y-z*X+x*Z)<d*scale*.96
 })
}

export function region(pose){
 let best
 for(const z of zones)if((!best||z.priority>best.priority)&&contains(z,pose))best=z
 return best
}
// The long and short west residences share one name. Only let that
// secondary subject appear when it projects above the dining hall roof.
const west=zones.find(z=>z.name==='至德苑')
function westInView(f){
 return f.p[1]>32&&contains(west,f)
}
// Predict exits from actual successive positions. No manually timed subtitles.
// Resolve once per route so arbitrary seeks, slow playback and segmented
// exports have identical, deterministic fades without a history of visits.
export function locate(frames){
 const runs=[]
 let current
 for(const f of frames){
  const name=region(f)?.name
  if(!name){current=null;continue}
  if(current?.name!==name){
   current={name,enter:f.t,exit:f.t}
   runs.push(current)
  }
  current.exit=f.t
 }
 const seen=new Set(),cues=[]
 for(const run of runs){
  if(seen.has(run.name))continue
  const start=Math.max(run.enter,(cues.at(-1)?.end??-1)+.23)
  const end=Math.min(run.exit,start+2.75)
  if(end-start<1)continue
  const fade=Math.min(.36,(end-start)*.19)
  const cue={...run,start,end,fade}
  if(run.name==='汇萃园'&&frames.filter(f=>f.t>=start&&f.t<=end).every(westInView))
    cue.also=west.name
  cues.push(cue)
  seen.add(run.name)
 }
 return cues
}
const ease=x=>x*x*(3-2*x)
export function caption(cues,pose,t){
 const zone=region(pose)
 if(!zone)return null
 const cue=cues.find(c=>c.name===zone.name&&t>=c.start&&t<=c.end)
 if(!cue)return null
 return {name:cue.name,also:cue.also&&westInView(pose)?cue.also:null,alias:zone.alias,hero:zone.priority>=9,alpha:ease(Math.min(1,(t-cue.start)/cue.fade,(cue.end-t)/cue.fade))}
}
