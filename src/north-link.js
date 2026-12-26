// User views looking NE at Chongyi and west at Chongzhi, 72430212/l,
// 71507207/r and the north campus aerial. Dimensions are model estimates.
// Keep the parking entrance local to the annex. Only the lane next to
// Chongyi reaches the street along the north boundary.
import {box,bar,cyl,block,overpass,tree,trees,leafPatch,sign,glow} from './world.js'
import {northX,northHalf} from './road-plan.js'
import {mainEast,annexEast as face,annexSouth as south,annexNorth as rear,garageZ as z,garageHalf as half,rampTop,rampFloor} from './zhi-plan.js'

const stone='#d6d5cc',cap='#bfc1bc',frame='#334149',metal='#bfc5bf'
const back=mainEast+.36
const edgeL=northX-northHalf,edgeR=northX+northHalf

export function chongzhiAnnex(wall){
  const height=8.32,mid=(rear+south)/2,depth=south-rear
  const x=(mainEast+face)/2,width=face-mainEast,span=half*2
  // The through street runs along +X side. Split only this wall for
  // the portal, retaining the complete south return at the ring road.
  function solid(a,b){
    box(x,height/2,(a+b)/2,width,height,b-a,stone)
    block(x,(a+b)/2,width,b-a,0,true,height)
  }
  solid(rear,z-half)
  solid(z+half,south)
  box(x,6.1,z,width,4.44,span,stone)
  overpass(x,z,width,span,3.88,height)
  // Opaque end of the modelled entrance, deep enough to hide the original
  // wall of the main building behind the downward sloping pavement.
  box(back,.85,z,.1,6.28,span,'#1c2227')
  block(back,z,.1,span)
  for(const s of [-1,1]){
    const v=z+s*half
    box(x,.81,v,width,6.19,.062,'#484a4b')
    box(x,rampFloor(x,z)+1.05,v-s*.038,width,.109,.032,'#d1b473',0,0,.1194)
    // Return the stone cheeks to the level landing before the crosswalk.
    const length=rampTop-face
    const floor=rampFloor(face,z)-.08
    box(face+length/2,(floor+.566)/2,v+s*.106,length,.566-floor,.212,cap)
    box(face+length/2,.589,v+s*.106,length+.014,.054,.242,stone)
    block(face+length/2,v+s*.106,length,.212)
    for(let i=1;i<8;i++){
      const u=face+i*length/8,bottom=rampFloor(u,z)
      box(u,(bottom+.563)/2,v-s*.004,.019,.563-bottom,.012,'#939791')
      box(u,.618,v+s*.106,.021,.005,.226,'#969995')
    }
  }
  box(x,3.87,z,width,.04,span,'#5b5c58')
  for(const u of [face-1.31,face-4.28,face-6.85])glow(u,3.834,z,.124,.023,2.72,'#fff2d6')
  // East-facing red-brown louvres and dark vertical mullions.
  box(face+.048,5.61,z,.108,3.23,span+.12,'#633d32')
  for(let i=0;i<27;i++)box(face+.129,4.12+i*.115,z,.143,.076,span,'#a45c3f',0,0,-.25)
  for(let j=-2;j<=2;j++)box(face+.2,5.61,z+j*half/2,.066,3.18,.066,'#5b4035')
  box(face+.121,3.954,z,.31,.147,span+.26,frame)
  const east=-Math.PI/2
  for(let i=0;i<3;i++){
    const v=z-half-1.51-i*.58
    wall(face+.026,v,east,.47,1,6.17,'glass',2,1)
    box(face+.079,4.083,v-.247,.113,6.21,.052,frame)
  }
  for(let j=1;j<=12;j++)for(const s of [-1,1])
    box(face+.008,j*.62,z+s*(half+.56),.016,.021,1.08,'#a7aba6')
  wall(face+.035,z-.32,east,12.46,7.62,.52,'glass',1,10)
  for(const [y,h] of [[.99,2.52],[4.94,2.58]]){
    const a=rear+.8,b=z-7.13,len=b-a
    wall(face+.014,(a+b)/2,east,len,y,h,'glass',1,12)
    for(let i=0;i<=12;i++)box(face+.087,y+h/2,a+len*i/12,.19,h+.1,i%4===0?.57:.39,stone)
    box(face+.114,y-.07,(a+b)/2,.26,.145,len+.32,cap)
    wall(x,south+.038,0,width-1.02,y,h,'glass',1,3)
    for(let i=-1;i<=1;i++)box(x+(width-1.02)*i/3,y+h/2,south+.104,.35,h+.09,.236,stone)
  }
  box(x,4.18,south+.287,width,.53,.62,stone)
  box(x,8.343,mid,width,.12,depth,'#8b9498')
  for(const s of [-1,1]){
    box(x,8.52,mid+s*(depth/2-.12),width,.49,.24,stone)
    box(x+s*(width/2-.12),8.52,mid,.24,.49,depth-.48,stone)
  }
}

function bollard(u,v){
  cyl(u,.274,v,.135,.548,'#a5a6a0')
  cyl(u,.56,v,.136,.024,'#c7c7bb')
  for(const h of [.395,.455])cyl(u,h,v,.139,.022,'#d9dbd1')
  block(u,v,.245,.245)
}
function streetLight(u,v,dir,dual=false){
  cyl(u,.19,v,.154,.38,cap)
  cyl(u,3.48,v,.081,6.96,metal)
  const arm=(s,h)=>{
    bar([u,h-.53,v],[u+s*.22,h-.14,v],.058,metal,true)
    bar([u+s*.22,h-.14,v],[u+s*1.65,h+.27,v],.047,metal,true)
    box(u+s*1.7,h+.285,v,.78,.108,.321,'#788183',0,0,.23*s)
    glow(u+s*1.69,h+.225,v,.63,.023,.235,'#fff0cc',0)
  }
  arm(dir,6.88)
  if(dual)arm(-dir,4.86)
  block(u,v,.23,.23)
}
function supportedTree(u,v,h){
  const n=trees.length
  tree(u,v,h)
  if(trees.length===n)return
  for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3+.6
    const p=(r,y)=>[u+r*Math.cos(a),y,v+r*Math.sin(a)]
    bar(p(.76,.016),p(.066,1.75),.038,'#8b7455',true)
    bar(p(.16,1.56),p(.08,1.74),.043,'#52463e',true)
  }
}
export function northFrontage({fill,path}){
  const paver='#c9c1b3',grass='#8fab56'
  // Continuous south footway and planted setback. No driveway or break
  // in the kerb at the former, erroneous south-facing entrance.
  fill(80.16,-253.97,29.72,12.12,paver)
  path([[85.89,-248],[edgeL-2.15,-248],[edgeL-.1,-250.2],
    [edgeL-.1,-253.38],[94.72,-253.38],[88.61,-253.99],[85.89,-256]],paver)
  path([[edgeR+.1,-250.2],[edgeR+2.15,-248],[116.75,-248],[116.75,-253.42],
    [109,-253.42],[edgeR+.1,-255.49]],paver)
  fill(81.36,-255.67,26.61,6.21,grass)
  fill(111.54,-256.65,10.24,6.47,grass)
  for(let i=0;i<27;i++){
    const v=-253.35-.13*Math.cos(i)
    leafPatch(68.71+i*.959,.286,v,.729,.361,.663,i%2?'#608140':'#56783f',.863*i)
  }
  for(let i=0;i<6;i++)leafPatch(110.09+i*1.08,.314,-258.66,.741,.392,.734,'#628044',i*.72)
  for(const u of [72.6,74.18,75.76,77.33,79.1,80.97,82.84,84.71,86.58,88.45,94.68,96.38,109.7,111.37,113.04])
    bollard(u,-248.76)
  for(const u of [98.12,106.86])bollard(u,-252.73)
  streetLight(96.73,-249.97,1,true)
  streetLight(110.54,-249.98,1)
  supportedTree(84.14,-256.34,5.56)
  // Keep the existing lawn and both staggered rows beside Chongzhi.
  // Only the cross-drive and the swept turns interrupt this planting.
  const start=face-.14,end=edgeL-.17
  fill((start+end)/2,-284.47,end-start,61.06,grass)
  fill((edgeR+110.55)/2,-287.27,110.55-edgeR-.38,57.89,grass)
  for(let j=0;j<8;j++){
    const v=-264.98-6.53*j
    supportedTree(108.04,v,5.32+.72*Math.sin(j*2.2))
    if(j>1){
      supportedTree(96.57,v+1.22,5.36+.46*Math.cos(j))
      supportedTree(89.24,v+.68,6.77+.43*Math.sin(j))
    }
    for(let k=0;k<5;k++){
      const t=v-1.18*k
      if(t<-312)continue
      leafPatch(109.32,.365,t,.82,.443+.065*Math.cos(t),.894,k===1?'#749446':'#5e803c',t)
      if(t<z-half-2.74&&k!==3)
        leafPatch(94.32,.398,t,1.12,.502,1.03,j%3===0?'#789448':'#607d42',t)
    }
  }
  supportedTree(96.57,-257.82,5.18)
  supportedTree(88.58,-260.46,5.35)
  for(const v of [-281,-297,-311])streetLight(97.95,v,1)

  // Vehicles turn west from the only north-south lane. The curved edges
  // are tangent to both the west kerb and the two garage retaining walls.
  const radius=edgeL-rampTop
  fill((back+edgeL)/2,z,edgeL-back+.16,half*2,'#787c7d')
  fill((back+face)/2,z,face-back,half*2,'#4c4f51')
  for(const s of [-1,1]){
    const v=z+s*half
    const arc=Array.from({length:13},(_,i)=>{
      const a=i*Math.PI/24
      return [rampTop+radius*Math.sin(a),v+s*radius*(1-Math.cos(a))]
    })
    path([[edgeL+.08,v-s*.09],...arc],'#757b7d')
    path(arc,'#e0ded4',.146)
    for(let i=0;i<arc.length-1;i++){
      const [u,t]=arc[i],[p,q]=arc[i+1]
      const a=Math.atan2(q-t,p-u)
      box((u+p)/2-.083*s*Math.sin(a),.048,(t+q)/2+.083*s*Math.cos(a),
        Math.hypot(p-u,q-t)-.005,.096,.155,cap,a)
    }
    for(let i=0;i<10;i++)leafPatch(face+.64+i*.934,.33,v+s*.94,.68,.426,.621,'#5b783a',i*.83)
  }
  box(rampTop+.13,.007,z,.23,.014,6.12,'#41484a')
  for(let j=-27;j<=27;j++)box(rampTop+.13,.018,z+j*.11,.219,.011,.034,'#a5a7a1')
  // Pylon faces the approach. Keep sightlines to the lintel and louvres.
  const u=96.89,v=z+half+1.56
  box(u,1.49,v,.35,2.98,.787,frame)
  box(u+.19,2.522,v,.032,.617,.63,'#1e6089')
  const east=-Math.PI/2
  // sign() uses a 1024 x 192 atlas. Centre individual characters so a
  // letter on a square panel keeps its natural aspect ratio.
  sign('P',u+.215,2.523,v,2.78,.52,east,'#f5fbfc','Arial')
  for(const [text,h] of [['停车场',1.91],['出入口',1.60]])
    for(const [i,ch] of [...text].entries())
      sign(ch,u+.191,h,v+(1-i)*.229,1.145,.215,east,'#fafafa','Microsoft YaHei')
  box(u,2.522,v+.397,.333,.58,.023,'#1e6089')
  sign('P',u,2.53,v+.412,1.893,.355,0,'#f5fbfc','Arial')
  block(u,v,.35,.78)
  for(const [a,b] of [[96.47,z-half-1.55],[95.34,-251.11]]){
    cyl(a,2.18,b,.069,4.36,'#d4d6d3')
    box(a,3.21,b,.32,.54,.31,'#b2bbc0')
    bar([a,4.03,b],[a-.97,4.03,b],.046,metal,true)
    for(const d of [-.96,0]){
      box(a+d,4.22,b,.162,.155,.379,'#d8d9cd',.39,.22)
      box(a+d-.078,4.174,b+.18,.125,.12,.043,frame,.39,.22)
    }
    block(a,b,.17,.17)
  }
}
