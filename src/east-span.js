import {span,paths} from './east-footbridge.js'
import {bar,block,box,cyl,leafPatch} from './world.js'
import {paving,limestone} from './library-finish.js'

export function approachPaving(path){
  for(const points of paths)path(points,'#b3afa4',3.88,false,'butt')
  for(const points of paths)path(points,'#d3cfc4',3.55,false,'butt')
}
export function eastSpan(){
  const {x,north:n,south:s,half,rail,top:h,lead}=span
  const mid=(n+s)/2,L=s-n,w=half*2,slate='#93928d',steel='#80898a'
  box(x,h-.244,mid,w-.08,.39,L,'#b7b3ab')
  paving(x,h-.03,mid,w,.06,L,'#c9c5bb')
  for(const sign of [-1,1]){
    const end=sign<0?n:s
    const a=sign*Math.atan2(h,lead),d=.19
    // Both sloping surfaces meet the path at y=0, with no step.
    paving(x,h/2-d/2*Math.cos(a),end+sign*lead/2-d/2*Math.sin(a),w,d,Math.hypot(h,lead),'#c9c5bb',0,a)
    limestone(x,h/2-.16,end-sign*.49,w-.035,h+.32,1.04,'#b2aca1')
    const pier=mid+sign*3.03
    for(const side of [-1,1])cyl(x+side*1.14,-.128,pier,.215,.62,'#a5a49f')
    box(x,.158,pier,w-.34,.15,.59,'#a29e92')
    const u=x+sign*rail
    block(u,mid,.104,L)
    box(u,h+.049,mid,.194,.099,L,'#d7d6ce')
    box(u+sign*.097,h-.104,mid,.045,.117,L,'#ece7da')
    for(const [y,r] of [[.187,.037],[.914,.031],[1.058,.062]])
      bar([u,h+y,n],[u,h+y,s],r,steel)
    for(let i=0;i<=12;i++){
      const z=n+i*L/12
      box(u,h+.552,z,.063,1.042,.074,steel)
      box(u,h+.132,z,.132,.073,.148,'#596971')
      if(i<12)for(let k=1;k<8;k++)box(u,h+.55,z+k*L/96,.023,.73,.023,'#b7c5ca')
    }
  }
  // Broken stone line and shallow marginal planting, visible east of the
  // deck in the overhead picture. This is kept separate from the walkway.
  for(let i=0;i<13;i++){
    const k=i/12
    const u=73.29+1.14*k+.08*Math.sin(3*i),z=-75.28+k*7.36
    box(u,.039,z,.49+.1*Math.cos(i),.27+.085*Math.cos(i*2),.55,i%3?'#b7ac97':'#9c9483',.23*Math.sin(i))
  }
  for(const [u,v] of [[63,-54.7],[73.81,-63.43],[76,-64],[80,-59.9],[74.49,-80.95],[62.8,-80.5]]){
    for(let j=0;j<5;j++)leafPatch(u+Math.sin(j),.266,v+.66*Math.cos(j),.64,.34+.08*Math.cos(j),.61,j%2?'#778c45':'#628044',.43*j)
  }
}
