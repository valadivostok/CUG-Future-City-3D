// Axes follow the inner road and the angled frontage along 科技五路.
// u = along the dormitory façades, v = out of campus towards the south gate.
// Relative layout from the detailed portal. Distances are model metres.
export const angle=.45
export const sw=(u,v)=>[-173+u*Math.cos(angle)-v*Math.sin(angle),11+u*Math.sin(angle)+v*Math.cos(angle)]
export const hall=sw(-26,42),southGate=sw(0,80)
export const westDorms=[[...sw(-77,22),54,angle],[...sw(-69,55),39,angle]]
export function livingPaths(path,fill){
 const paving='#d6cdbd'
 const walk=(uv,w=3.15)=>path(uv.map(p=>sw(...p)),paving,w)
 walk([[0,14],[-45,14],[-45,68],[-4,68]],4.5)
 walk([[-45,14],[-106,14],[-106,34],[-92,42],[-92,66],[-45,66]])
 walk([[-103,33],[-45,33]])
 walk([[-93,45],[-45,45]])
 walk([[-74,33],[-68,45]],2.5)
 walk([[-61,33],[-68,45]],2.5)
 walk([[-68,45],[-53,45],[-44,36]],2.4)
 walk([[-26,14],[-26,0]],4.6)
 walk([[-45,14],[-45,1]],3.5)
 walk([[-12,16],[-8,19],[-8,61],[-12,68]],3.4)
 walk([[-26,66],[-26,69]])
 for(const side of [-1,1])walk([[side*7,67],[side*8,72],[side*20,79],[side*24,83]],3.4)
 fill(...sw(0,80),12,23,'#d8d3c8',angle)
}
