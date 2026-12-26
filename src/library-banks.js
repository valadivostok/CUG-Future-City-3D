import {box,bar,block,cyl,bush} from './world.js'
import {paving,limestone} from './library-finish.js'

// Plan geometry from 71472798/l,r and t44.8/t47.9. Follow the existing
// library walk, keeping the lower tiers entirely on the water-facing side.
// Heights are relative estimates. Keep the two arms open at the bridge.
export function limestoneQuay(curve,side){
  const outward=(a,b)=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)
    return [side*dz/l,-side*dx/l]
  }
  const ends=curve.map((p,i)=>{
    const a=i?outward(curve[i-1],p):outward(p,curve[1])
    const b=i===curve.length-1?a:outward(p,curve[i+1])
    const dot=1+a[0]*b[0]+a[1]*b[1]
    return k=>[p[0]+(a[0]+b[0])*k/dot,p[1]+(a[1]+b[1])*k/dot]
  })
  for(let i=1;i<ends.length;i++){
    // The last three bays are on dry land. Leave both the footbridge
    // landing and the southbound library walk open at the fork.
    if(side>0&&i>=10)continue
    function course(offset,base,top,w,color,solid=false){
      const [x,z]=ends[i-1](offset),[u,v]=ends[i](offset)
      const midX=(x+u)/2,midZ=(z+v)/2,len=Math.hypot(u-x,v-z),a=Math.atan2(v-z,u-x)
      limestone(midX,(top+base)*.5,midZ,len+.025,top-base,w,color,a)
      if(solid)block(midX,midZ,len,w,a)
    }
    course(-.045,-.11,.32,.24,'#b4ab9a',true)
    course(-.045,.32,.38,.285,'#ded5bc')
    if(i<=7){
      course(.458,-.12,.29,.82,'#b2ab9c')
      course(.874,-.12,.325,.159,'#d8d0ba')
      const [x,z]=ends[i-1](.48),[u,v]=ends[i](.48)
      const n=Math.ceil(Math.hypot(u-x,v-z)/.63)
      for(let j=0;j<n;j++){
        const t=(j+.5)/n
        bush(x+t*(u-x),.387+.049*Math.sin(j+i),z+t*(v-z),.48,.235,.479,j%3?'#739245':'#8e9f4f')
      }
    }
    // Geometric joints continue the transverse bands down both return paths.
    const [x,z]=ends[i](-.254),[u,v]=ends[i](-4.14)
    box((x+u)/2,.115,(z+v)/2,Math.hypot(u-x,v-z),.011,.091,'#afa99e',Math.atan2(v-z,u-x))
    // t44.8: the exposed western curve carries a slender dark rail.
    if(side<0&&i>=6){
      const [x,z]=ends[i-1](-.042),[u,v]=ends[i](-.042)
      for(const h of [.533,1.066,1.143])bar([x,h,z],[u,h,v],.04,'#45565a')
      const n=Math.ceil(Math.hypot(u-x,v-z)/.25)
      for(let j=0;j<(i===12?n+1:n);j++){
        const t=j/n
        box(x+(u-x)*t,.741,z+(v-z)*t,j===0?.053:.021,.786,.025,'#4c5b5c')
      }
    }
  }
}

export function lowBank(){
  for(const s of [-1,1]){
    // Stepped planting beds have staggered ends visible in both aerials.
    for(const [l,r,z,h,w] of [[9,39.04,-49.57,.36,1.06],[13.06,37.13,-50.59,.218,.93]]){
      const x=s*(l+r)/2
      limestone(x,(h-.14)/2,z,r-l,h+.14,w,'#aea491')
      limestone(x,h+.028,z-w/2+.05,r-l+.064,.084,.168,'#d6cbb6')
      for(const end of [l,r])limestone(s*end,h+.028,z,.157,.084,w,'#d6cbb6')
      for(let i=0;i<r-l-.3;i+=.58){
        const phase=i*3.3+s*z
        bush(s*(l+i+.29),h+.139+.026*Math.cos(phase),z+.059*Math.sin(phase),.458,.214,.407,
          Math.cos(phase)>.6?'#859d43':'#6c883a')
      }
    }
    // Stone closure at the planted end of the forecourt and the long
    // horizontal reveal under the planter curb.
    limestone(37.52*s,.016,-48.71,3.02,.57,.608,'#b9ae9a')
    limestone(37.52*s,.344,-48.71,3.06,.096,.655,'#ded3be')
    box(23.5*s,.211,-49.054,30.98,.034,.046,'#8e8470')
  }
}

// 71590163/l,r. A low boardwalk, three short risers, a timber planter/seat
// and a staked tree on the classroom bank. Stay clear of the road to the north.
export function overlook(draw){
  const patch=(l,r,a,b,h)=>draw([[l,a],[r,a]],0,b-a,h)
  patch(8.28,15.13,-83.83,-77.41,.118)
  for(let i=0;i<3;i++){
    const h=.238+i*.12
    patch(8.91+i*.32,14.54-i*.32,-83.81,-79.08-i*.35,h)
  }
  for(const [x,z] of [[10.38,-81.96],[13.32,-81.95]]){
    const timber='#856851'
    for(let j=0;j<5;j++)box(x,.523+j*.096,z,1.83,.091,1.81,j%2?timber:'#8b725a')
    for(const s of [-1,1]){
      box(x+s*.857,.956,z,.147,.052,1.845,'#ad9171')
      box(x,.957,z+s*.844,1.57,.052,.154,'#ac906f')
    }
    for(let j=0;j<5;j++)box(x,.832,z+1.01+j*.092,1.84,.082,.086,'#a98a6b')
    for(const u of [-.62,.62])box(x+u,.651,z+1.207,.114,.32,.338,timber)
    block(x,z+.225,1.83,2.25)
    for(let j=0;j<7;j++){
      const a=6.283*j/7
      bush(x+.53*Math.cos(a),1.058,z+.51*Math.sin(a),.4,.22,.4,j%3?'#79964b':'#7b733e')
    }
  }
  const X=10.38,Z=-81.96
  cyl(X,2.245,Z,.111,2.8,'#8f826c')
  cyl(X,1.318,Z,.118,.69,'#d5ceba')
  for(let j=0;j<4;j++){
    const a=.65+j*Math.PI/2,x=X+.836*Math.cos(a),z=Z+.836*Math.sin(a)
    bar([x,.977,z],[X,2.697,Z],.034,'#7e725f',true)
    bar([X,2.871,Z],[x,4.18,z],.054,'#736652',true)
    bush(x,4.67+.27*Math.sin(a),z,1.09,1.314,1.19,j%2?'#63844a':'#73923f')
  }
  bush(X,5.3,Z,1.45,1.36,1.31,'#668445')
}

export function forecourt(){
  // 71472798/f. Infill at the glazed base. Leave an unobstructed return
  // at the foot of each planted flight, including both corner connections.
  for(const s of [-1,1]){
    paving(13.19*s,.035,-35.49,2.86,.094,12.91,'#d6cdbc')
    for(let i=0;i<9;i++){
      const z=-42.37+i*1.48
      box(12.08*s,.088,z,1.46,.009,.048,'#a99f8c')
    }
  }
}
