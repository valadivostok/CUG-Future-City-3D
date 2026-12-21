import * as T from 'three'
import {bar,block,box,canvas,cyl,scene,texture} from './world.js'

// 72430205/f,l,r,d. One broad timber seating course corresponds to two
// smaller treads in each side aisle. Keep the original upper datum.
const left=146,right=164.5,west=148.4,east=162.1,front=-40,landing=-25.6,
  returnTop=-8.8,exit=-.16,H=4.08,rows=16,flights=24,apron=.032
export function theatreSurface(x,z){
  if(x>=134.5&&x<164.47&&z>=-55.4&&z<front)return apron
  if(x<left||x>right||z<front||z>=exit)return 0
  if(z<landing){
    const count=x>=west&&x<east?rows:rows*2
    return apron+(H-apron)*(Math.floor(count*(z-front)/(landing-front))+1)/count
  }
  if(z<returnTop)return H
  return H*(flights-Math.floor((z-returnTop)*flights/(exit-returnTop)))/flights
}
export function theatre(){
  const planks=canvas(1024,512),pos=[],uv=[]
  let seed=437
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  planks.fillStyle='#392a21';planks.fillRect(0,0,1024,512)
  for(let j=0;j<16;j++){
    const c=planks,y=j*32,t=Math.floor(25*random()),u=Math.floor(1000*random()+12)
    c.fillStyle='rgb('+(149+t)+','+(118+t)+','+(88+t)+')';c.fillRect(0,y,1024,30.15)
    const knot=26+random()*968
    for(let k=0;k<49;k++){
      const a=random()*1024,b=1+random()*28
      c.beginPath();c.moveTo(a,y+b)
      for(let i=1;i<=18;i++){
        const x=a+i*17,v=Math.exp(-((x-knot)**2)/1520)
        c.lineTo(x,y+b+(b>14?1:-1)*v*(15-Math.abs(b-14))/4+random()*.83)
      }
      c.lineWidth=.4+random()*.92
      c.strokeStyle=k%3?'#42261843':'#ffecd042';c.stroke()
    }
    c.fillStyle='#524135ad'
    for(const dx of [-6,6])for(const dy of [5,25]){c.beginPath();c.arc(u+dx,y+dy,1.1,0,Math.PI*2);c.fill()}
    c.beginPath();c.ellipse(knot,y+14,13,3,.02,0,2*Math.PI);c.fill()
    c.fillRect(u,y,1.57,31)
  }
  function quad(points){
    for(const i of [0,1,2,0,2,3]){
      const [x,y,z,v]=points[i]
      pos.push(x,y,z);uv.push(x/4.68,v/2.1)
    }
  }
  function board(z0,z1,y,x0,x1){
    quad([[x0,y,z0,z0],[x0,y,z1,z1],[x1,y,z1,z1],[x1,y,z0,z0]])
  }
  board(-55.4,front,apron,134.5,164.47)
  function flight(x0,x1,z0,z1,n,base){
    const dir=Math.sign(z1-z0)
    for(let i=0;i<n;i++){
      const a=z0+i*(z1-z0)/n,b=z0+(i+1)*(z1-z0)/n
      const y0=base+(H-base)*i/n,y1=base+(H-base)*(i+1)/n
      box((x0+x1)/2,(y1-.008)/2,(a+b)/2,x1-x0-.003,y1-.008,Math.abs(a-b)-.003,'#654638')
      board(Math.min(a,b),Math.max(a,b),y1,x0,x1)
      const z=a-dir*.003
      const [l,r]=dir>0?[x0,x1]:[x1,x0]
      quad([[l,y0,z,y0],[l,y1,z,y1],[r,y1,z,y1],[r,y0,z,y0]])
      box((x0+x1)/2,y1-.018,a+dir*.018,x1-x0,.029,.046,'#b79974')
    }
  }
  flight(left,west,front,landing,rows*2,apron)
  flight(west,east,front,landing,rows,apron)
  flight(east,right,front,landing,rows*2,apron)
  // The actual reverse flight cannot be counted in t39.8/t42.9. Retain
  // the previous 24 risers and connect the upper deck to the paved foot.
  flight(left,right,exit,returnTop,flights,0)
  box((left+right)/2,(H-.008)/2,(landing+returnTop)/2,right-left,H-.008,returnTop-landing,'#765440')
  board(landing,returnTop,H,left,right)
  const deck=new T.BufferGeometry()
  deck.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  deck.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  deck.computeVertexNormals()
  const walkway=new T.Mesh(deck,new T.MeshLambertMaterial({map:texture(planks)}))
  walkway.name='露天剧场 · 木坐阶、双侧步梯与前坪'
  walkway.receiveShadow=true;scene.add(walkway)
  const glass=[]
  for(const x of [146.24,164.26]){
    block(x,(front+exit)/2,.1,exit-front)
    for(const [a,b,h0,h1,n] of [[front,landing,apron,H,12],[landing,returnTop,H,H,14],[returnTop,exit,H,0,8]]){
      const point=(t,dy)=>[x,h0+(h1-h0)*t+dy,a+(b-a)*t]
      const wall=a===front&&x>160
      const pane=a===front&&!wall
      bar(point(0,.97),point(1,.97),.039,'#986235',true)
      if(!pane&&!wall)bar(point(0,.58),point(1,.58),.042,'#8c9694')
      for(let j=0;j<=n;j++){
        const t=j/n
        if(wall){
          const v=point(t,.93)
          bar(v,[164.5,v[1],v[2]],.023,'#727672')
          continue
        }
        bar(point(t,0),point(t,.97),.045,'#899593')
        if(pane){
          for(const h of [.34,.77])box(x,h0+(h1-h0)*t+h,a+(b-a)*t,.112,.031,.1,'#b1bab1')
          if(j<n){
            const A=t+.008,B=(j+1)/n-.008
            glass.push(...point(A,.145),...point(B,.145),...point(B,1.108),...point(A,.145),...point(B,1.108),...point(A,1.108))
          }
        }
      }
    }
  }
  const glassGeo=new T.BufferGeometry()
  glassGeo.setAttribute('position',new T.Float32BufferAttribute(glass,3))
  glassGeo.computeVertexNormals()
  const rail=new T.Mesh(glassGeo,new T.MeshLambertMaterial({color:'#90b6b2',transparent:true,opacity:.37,depthWrite:false,side:T.DoubleSide}))
  rail.name='露天剧场 · 西侧玻璃扶栏'
  const group=new T.Group();group.name='露天剧场 · 护栏';group.add(rail);scene.add(group)
  const c=canvas(192,768)
  c.fillStyle='#24272c';c.fillRect(0,0,192,768)
  c.fillStyle='#eeeeec';c.font='bold 56px Microsoft YaHei, sans-serif';c.textAlign='center'
  Array.from('露天剧场A').forEach((t,i)=>c.fillText(t,76,120+i*64))
  c.save();c.translate(132,236);c.rotate(Math.PI/2);c.font='bold 20px Arial';c.fillText('OPEN AIR THEATER A',0,0);c.restore()
  c.fillStyle='#1763a5';c.fillRect(0,423,192,89)
  const panel=new T.Mesh(new T.PlaneGeometry(.46,1.84),new T.MeshLambertMaterial({map:texture(c)}))
  panel.position.set(148.54,.962,-40.8);panel.rotation.y=Math.PI;panel.name='露天剧场 · A'
  box(148.54,.962,-40.74,.461,1.84,.112,'#262931')
  box(148.54,.053,-40.74,.61,.042,.462,'#444743')
  block(148.54,-40.74,.53,.27)
  scene.add(panel)
}
