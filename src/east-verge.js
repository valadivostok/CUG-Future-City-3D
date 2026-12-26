import * as T from 'three'
import {relief} from './surfaces.js'
import {scene,canvas,texture,box,cyl,bar,block,trees,tree,leafPatch} from './world.js'

// The west entrance of the sports centre, 71590153 f/l/r/d. Knee-high
// planted separator on the carriageway side, red cycle path, bond paving.
// The red lane has a break at the public entrance. Tie the ends into the
// existing upper concourse, never cross the stairs to the track.
export function eastVerge({fill,path}){
  const top='#ddd8c9',dark='#85847f'
  const ctx=canvas(512)
  ctx.fillStyle='#858686';ctx.fillRect(0,0,512,512)
  let seed=528
  function hash(){return ((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>0)/4294967296}
  const colors=['#a8a69e','#9d9c92','#acada4','#a7a7a0','#d1caba','#bdbcb4','#a4a5a3','#b2afa4']
  // Herringbone: choose the head of each 2x1 brick by diagonal parity.
  for(let i=-2;i<16;i++)for(let j=-2;j<16;j++){
    const type=(i-j+32)%4
    if(type===1||type===2)continue
    const w=type===0?64:32,h=96-w
    const x=i*32,y=j*32
    ctx.fillStyle=colors[Math.floor(hash()*colors.length)]
    ctx.fillRect(x+1,y+1,w-1.8,h-1.8)
    ctx.fillStyle='#ffffff24';ctx.fillRect(x+1,y+1,w-2,1.5)
    ctx.fillStyle='#00000018';ctx.fillRect(x+1,y+h-2,w-2,1)
  }
  const map=texture(ctx)
  const material=new T.MeshStandardMaterial({map,roughness:.78,normalMap:relief(ctx.canvas)})
  function paving(x,z,w,d){
    const g=new T.PlaneGeometry(w,d)
    const uv=g.attributes.uv
    for(let i=0;i<4;i++){
      const u=w*(uv.getX(i)-.5)+x,v=d*(uv.getY(i)-.5)-z
      uv.setXY(i,(u-v)/4.12,(u+v)/4.12)
    }
    const m=new T.Mesh(g,material);m.name='体育馆 · 入口拼砖步道'
    m.receiveShadow=true;m.rotation.x=-Math.PI/2;m.position.set(x,.013,z);scene.add(m)
  }
  fill(210.09,-125.3,1.92,76.2,'#c1bfae')
  paving(210.1,-125.3,1.76,76.2)
  paving(216.28,-130,10.6,16.88)
  for(const s of [-1,1])
    box(207+s*2.134,.012,-130.09,.111,.021,20.44,'#f2e9df')
  for(const z of [-158,-149.3,-143,-117,-109,-100.4,-90])
    tree(203.01,z,5.35+.54*Math.sin(z),'green')
  const stake=(x,z,r)=>{
    cyl(x,1.42,z,.127,.11,'#56483c')
    for(let i=0;i<3;i++){
      const a=i*2*Math.PI/3
      bar([x+r*Math.cos(a),.016,z+r*Math.sin(a)],[x+.085*Math.cos(a),1.59,z+.085*Math.sin(a)],.036,'#92734b',true)
    }
  }
  for(const [a,b] of [[-161.2,-140.32],[-119.86,-86.16]]){
    fill(203.01,(a+b)/2,1.51,b-a,'#88a052')
    for(const s of [-1,1]){
      box(203.01+s*.79,.061,(a+b)/2,.13,.122,b-a,top)
      box(203.01,.061,s<0?a:b,1.56,.122,.135,dark)
    }
    for(let i=0;i<Math.floor((b-a)/.68);i++){
      const z=a+.57+.68*i
      if(trees.some(t=>Math.abs(t.x-203)<1.1&&Math.abs(t.z-z)<.86))continue
      leafPatch(203,.295,z,.67,.31+.102*hash(),.64,i%6<2?'#864c3e':'#567739',.24*hash())
    }
    for(const s of [-1,1])box(207+s*2.134,.012,(a+b)/2,.111,.021,b-a,'#f2e9df')
  }
  for(const {x,z} of trees){
    if(x>202.54&&x<203.56&&z> -162&&z< -27)stake(x,z,.601)
    if((z< -259.7&&z> -260.5&&x>133&&x<162)||Math.hypot(x-112.75,z+263.09)<.1)stake(x,z,.796)
  }
  // Chongyi apron, 72430212. Keep the yellow hatching on asphalt, and
  // terminate the kerbs before the inclined rail and the court turn.
  path([[130,-249],[137,-255],[150,-251.4],[139,-245.45],[132,-244]],'#77797b')
  for(const z of [-258.94,-262.12])box(147.92,.075,z,29.73,.15,.147,'#bdbdb5')
  for(const x of [133.08,162.74])box(x,.075,-260.53,.148,.15,3.08,'#bdbdb5')
  for(const s of [-1,1]){
    box(111.98,.081,-263.14+s*3.42,7.74,.162,.165,top)
    box(111.98+s*3.87,.081,-263.14,.158,.162,6.92,top)
  }
  // Joints on the two treads and the narrow return of the ramp.
  for(let i=-5;i<=5;i++)for(let j=0;j<2;j++)
    box(124.55+i*.989,.15*(j+1)+.003,-262.195-j*.39,.012,.006,.376,'#938f83')
  for(const x of [117.3,119.02]){
    bar([x,.045,-262],[x,.345,-266.29],.083,top)
    bar([x,.38,-262],[x,.68,-266.29],.021,'#999f9d',true)
  }
  for(const [a,b] of [[-161.2,-140.32],[-119.86,-86.16]])block(203.01,(a+b)/2,1.46,b-a)
}
