// Local links, not additional through roads. t39_8/t42_9 show the planted
// strips in the courts, the parallel housing wings and their covered crossings.
// Align landings to the existing stairs/doorways, not to an image pixel grid.
import {box,cyl,tree,trees,leafPatch,intersects,solids} from './world.js'

export function courtLinks({fill,path}){
  const edge='#c4c0b6',paving='#d6d0c3',granite='#b7b6b3',drive='#777c7c'
  function link(x,z,w,d){
    fill(x,z,w+.33,d,granite);fill(x,z,w,d,paving)
    for(let j=1;j<=Math.floor(d/1.43);j++)
      box(x,.006,z-d*.5+j*1.43,w,.012,.035,'#a7a49b')
  }
  // The western stairs end at |x|=59, the eastern pair at 67. Join each
  // landing at grade, outside the triangular side walls and their collision.
  fill(-61,-.32,3.66,31.6,paving)
  fill(-63.12,13,5.1,5.26,paving)
  path([[-61,-14.8],[-60,-22],[-57.9,-28.5],[-54.2,-30.8]],paving,3)
  fill(65.57,19.23,10.13,3.4,paving)
  // The south ring and the two central cross paths are at z=73, 113.
  // Close the remaining turf gap between the apron and each cross path.
  for(const [x,z,w] of [[59.5,95,44],[59.5,135,44],[117,136,51]]){
    const lane=z===95?73:113,front=z-8.86
    link(x,(front+lane+1.85)/2,7.59,front-lane-1.85)
    for(const s of [-1,1]){
      box(x+s*3.895,.034,(front+lane+2)/2,.134,.068,front-lane-2,edge)
      for(const r of [-1,1]){
        // Leave the covered arcade at the end of the wing unobstructed.
        const a=x+s*(w*.23+1.48),b=r<0?lane+4.83:front-2.42
        const len=w*.235
        fill(a,b,len+1.25,2.22,edge)
        fill(a,b,len+1.04,2.02,'#819a4d')
        for(const t of [-1,1])box(a,.055,b+t*1.06,len+1.2,.11,.106,edge)
        for(let i=0;i<=Math.floor(len/.72);i++){
          const u=a-len*.49+i*.72
          leafPatch(u,.316,b-.66*r,.6,.33+.077*Math.sin(i*2+a),.415,i%11===2?'#784943':'#607b39',.24*Math.sin(i))
        }
        // At the central south wing the FPV line hugs the crosswalk.
        // Keep its near-side hedge low and use the second bed for the crowns.
        if(r===(z===135?1:-1))for(const i of [-1,1]){
          const u=a+i*len*.31
          if(!intersects(u,b,solids,1.12)&&!trees.some(p=>Math.hypot(p.x-u,p.z-b)<3.5))
            tree(u,b,4.46+.42*Math.cos(u),i<0?'green':'gold')
        }
      }
    }
  }
  // Keep the internal crosswalk aligned with the entrance of the second
  // group. The western and eastern hedges stop at the path to the door.
  for(const z of [73,113]){
    const a=z===73?81.6:83.57
    fill((44+a)/2,z,a-44,4.6,granite)
    fill((44+a)/2,z,a-44,4.18,paving)
    for(const i of [-1,1])for(const x of [49.48,70.25])
      box(x,.035,z+i*2.2,10.89,.07,.13,edge)
  }
  // North-south service strip in the gap between 81.5 and 91.5. Stop at
  // the terminal building walks. It does not continue across the perimeter.
  for(const [w,c] of [[8.58,paving],[5.57,'#e1ded0'],[5.09,drive]])fill(86.5,113.94,w,56.25,c)
  for(const side of [-1,1]){
    const x=86.5+2.67*side
    for(const [a,b] of [[89.15,110.47],[115.58,139.22]])box(x,.061,(a+b)*.5,.17,.122,b-a,edge)
  }
  fill(86.5,113,5.83,4.02,drive)
  // Five and three: existing glazed doorways, campus street and the
  // covered crossings. 71590158 and 71649360 show paving and planted verges.
  // Carry the pedestrian path through the gap between the two skew wings
  // to the existing zebra approach. No vehicle through-route is assumed.
  const returnPath=[[197.8,51.5],[198.1,42.25],[197.6,39.4],[171.85,13.41]]
  path(returnPath,granite,3.86)
  path(returnPath,paving,3.52)
  for(const [x,z] of [[173,42],[201,15]]){
    const u=x-7.7,v=z-7.78
    path([[u,v],[x-12.27,z-12.43]],paving,5.08)
  }
  for(const [x,z,a,b] of [[235,34,234,257.1],[235,67,234,257.1],[286,34,266.9,288],[177,67,176,198]]){
    const v=z-15.5
    path([[a+1.2,v],[b-1.2,v]],paving,3.95)
    link(x,z-12.26,7.57,6.74)
    for(const s of [-1,1]){
      const u=x+s*9.55,t=z-10.66
      if([-4.6,0,4.6].some(d=>intersects(u+d,t,solids,1.4)))continue
      fill(u,t,9.1,2.43,'#82984c')
      box(u,.073,t-1.15,9.2,.146,.152,edge)
      for(let k=0;k<11;k++)leafPatch(u-4+.8*k,.35,t-.55,.63,.38,.55,k%3?'#536e34':'#7c813d',.13*k)
      if(!intersects(u,t,solids,1.8)&&!trees.some(p=>Math.hypot(p.x-u,p.z-t)<2.9))
        tree(u,t,5.23+.36*Math.cos(x+t))
    }
  }
  // 71649360/d, transverse drain and a pair of round bollards protect
  // the pedestrian return. Keep an unobstructed centre line.
  for(const z of [18.5,51.5]){
    for(const s of [-1,1])cyl(255.44,.264,z+s*1.67,.225,.53,'#aaa9a2')
    box(255.8,.008,z,.35,.016,2.89,'#515951')
    for(let i=-11;i<=11;i++)box(255.8,.021,z+i*.124,.33,.011,.039,'#a09f99')
  }
}
