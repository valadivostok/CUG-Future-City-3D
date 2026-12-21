// West entrance 72430211/f,l,r. South entrance env10, corner env6, street
// markings and planting env7. The branch location follows aerial west/t33_1.
import {csAngle} from './chongshan-site.js'
import {grade} from './terrain.js'
import {bar,block,bush,cyl,glow,sign,sphere,tree} from './world.js'
import {fill} from './ground.js'

export function chongshanApron(local){
  const a=csAngle+Math.PI/2
  const w=local(-209.35,-103.958,a),s=local(-209.35,-103.958,csAngle)
  const pave=(u,v,W,D,color)=>fill(...w.at(u,v),W,D,color,a)
  const obstacle=(u,v,W,D)=>block(...w.at(u,v),W,D,a)
  const edge='#e6e5dd',asphalt='#797d7d',tile='#c7c3b7'
  const line=(b,u,v,y,U,V,Y,width,color)=>{
    const [x,z]=b.at(u,v),[X,Z]=b.at(U,V)
    bar([x,y,z],[X,Y,Z],width,color)
  }
  // Leave a break in the cycle track and in the kerbs at the vehicle apron.
  pave(-14.35,13.12,56.4,4.26,tile)
  pave(-24.95,11.01,18,20.16,edge)
  pave(-24.95,11.01,17.53,20.16,asphalt)
  for(const [u,width] of [[-4.6,22.1],[-37.72,7.4]]){
    pave(u,16.26,width,2.47,edge)
    pave(u,16.26,width,2.12,'#995c55')
  }
  for(const end of [-33.86,-16.04]){
    w.box(end,3.57,12.9,.18,.16,13.62,edge)
    for(let i=0;i<2;i++){
      const [x,z]=w.at(end+(end< -25?-1.1:1.1),13.15+i*1.53)
      const y=grade(x,z)
      cyl(x,y+.194,z,.145,.388,'#d6d5cb')
      cyl(x,y+.284,z,.151,.029,'#a4a89f')
      block(x,z,.28,.28)
    }
  }
  // North spur, aligned with the secondary walk behind the laboratories.
  pave(-46.57,8.67,9.72,23.86,tile)
  pave(-46.57,8.72,6.72,23.76,edge)
  pave(-46.57,8.75,6.21,23.71,asphalt)
  pave(-47.25,1.59,2.23,2.48,tile)
  for(let i=-4;i<=4;i++)pave(-46.57,15.72+i*.75,5.98,.34,'#f5f5eb')
  // Shorten the sharp ends of the old branch at the SW crossing.
  for(let i=-5;i<=5;i++){
    const [x,z]=s.at(-13.52,18.65+.893*i)
    fill(x,z,4.83,.403,'#f6f4ee',csAngle)
  }
  for(let i=-5;i<=5;i++)pave(7.56,25.22+.88*i,4.6,.4,'#f6f4ee')
  for(const u of [-40.1,-10.47,1.5]){
    const [x,z]=w.at(u,19.03),y=grade(x,z)
    cyl(x,y+3.71,z,.088,7.42,'#8f999c')
    cyl(x,y+.52,z,.14,1.04,'#828e92')
    line(w,u,19.03,y+6.65,u,19.5,y+7.04,.093,'#94a1a2')
    line(w,u,19.5,y+7.04,u,21.28,y+7.44,.089,'#94a1a2')
    w.box(u,y+7.42,21.4,.39,.104,.86,'#6b7472')
    const [px,pz]=w.at(u,21.43)
    glow(px,y+7.41,pz,.34,.027,.64,'#fff3cb',a)
  }
  // Narrow-sided raised wing walls prevent cutting diagonally through the
  // stair edge. The right rail turns back across the top landing.
  for(const u of [-33.58,-16.42])obstacle(u,4.515,.191,3.6)
  obstacle(-16.42,1.55,.19,2.67)
  for(const v of [.573,2.708])obstacle(-39.95,v,12.9,.113)
  obstacle(-35.72,.26,4.22,.77)
  const silver='#b9c0ba',u=-16.42
  line(w,u,.66,6,u,2.715,6,.054,silver)
  line(w,u,2.715,6,u,6.393,4.57,.054,silver)
  for(let i=0;i<=43;i++){
    const v=.68+.129*i,top=6-Math.max(0,v-2.715)*1.4/3.6
    w.box(u,top-.934,v,i%9?.019:.049,.935,i%9?.019:.049,silver)
  }
  // Door jamb inscription and the student-made display at the opposite end.
  w.box(-14.48,5.84,.763,.39,1.81,.077,'#b6ab8a')
  for(const [i,t] of Array.from('环境学院').entries())
    w.label(-14.48,7.16-i*.349,.806,.231,.258,t,'#3d3831')
  w.box(-34.78,5.018,.916,3.48,.28,.338,'#deded8')
  w.box(-34.78,5.292,.911,3.28,.768,.115,'#5b534d')
  w.label(-35.99,5.666,.977,.421,.671,'I','#faf9f0')
  w.label(-35.312,5.622,.977,.719,.71,'♥','#d62221')
  w.label(-33.988,5.656,.977,1.72,.649,'SES','#faf9f0')
  obstacle(-34.78,.917,3.51,.386)
  // The north side ramp must stay open at its head. Position the display
  // against the back of the landing and give the plinth its own narrow footing.
  w.box(-34.78,3.6,.917,3.48,1.42,.386,'#cdc9bf')
  // Rectangular garden lamps, staked trees, hedges next to the side wall.
  for(const t of [-14.73,-35.24]){
    const [x,z]=w.at(t,6.35)
    const y=grade(x,z)
    w.box(t,y,6.35,.18,3.24,.18,'#424f54')
    w.box(t,y+2.28,6.45,.068,.84,.028,'#dfebdf')
    block(x,z,.18,.18)
  }
  for(const [t,v] of [[-13.61,4.42],[-9.25,6.31],[-4.65,6.23],[.2,5.65],[-36.62,6],[-40.03,6.48]]){
    const [x,z]=w.at(t,v),y=grade(x,z)
    tree(x,z,5.2+Math.sin(t)*.61,'green',y)
    for(let j=0;j<3;j++)
      line(w,t,v,y+1.64,t+Math.cos(2.094*j),v+Math.sin(2.094*j),y,.048,'#85725a')
    cyl(x,y+1.02,z,.117,.89,'#366962')
  }
  for(const [start,n,v] of [[-14,15,2.17],[-41,7,4.02],[-13.6,11,18.41]]){
    for(let j=0;j<n;j++){
      const [x,z]=w.at(start+j*.88,v)
      bush(x,grade(x,z)+.33,z,.9,.58,.66,j%3?'#618244':'#708e45')
    }
  }
  // South forecourt: taper back to the existing access road. Keep the
  // central path between stone spheres and end at each distinct stair.
  for(const h of [-2,-1,0,1,2]){
    const [x,z]=s.at(37.08+2.34*h,13.23),y=grade(x,z)
    sphere(x,y+.312,z,.327,.32,.327,'#bdbeb8')
    cyl(x,y+.044,z,.283,.087,'#a7a89e')
    block(x,z,.56,.56)
  }
  for(let i=0;i<3;i++){
    for(const side of [-1,1]){
      const [x,z]=s.at(38.25+side*3.99,-1-2*i)
      bush(x,.85+.47*i,z,.73,.35,.72,'#72924a')
    }
  }
}
