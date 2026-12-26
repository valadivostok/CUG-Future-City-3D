import * as T from 'three'
import {scene,canvas,texture,TAU,forestBatch} from './world.js'

// Bake a tileable noise field once. The sky, including its reflection, only
// needs a few texture samples per pixel regardless of the number of octaves.
function cloudMap(random){
  const size=512, noise=new Float32Array(size*size)
  const smooth=t=>t*t*(3-2*t)
  for(let n=16,amp=.57;n<=size;n*=2,amp*=.57){
    const grid=Float32Array.from({length:n*n},()=>random()-.5), step=size/n
    for(let y=0;y<size;y++){
      const row=Math.floor(y/step),a=row*n,b=(row+1)%n*n,v=smooth(y%step/step)
      for(let x=0;x<size;x++){
        const i=Math.floor(x/step),j=(i+1)%n,u=smooth(x%step/step)
        const lo=grid[a+i]*(1-u)+grid[a+j]*u,hi=grid[b+i]*(1-u)+grid[b+j]*u
        noise[y*size+x]+=amp*(lo+(hi-lo)*v)
      }
    }
  }
  const bytes=new Uint8Array(size*size)
  for(let i=0;i<bytes.length;i++)bytes[i]=Math.min(255,Math.max(0,128+255*noise[i]))
  const map=new T.DataTexture(bytes,size,size,T.RedFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.generateMipmaps=true; map.needsUpdate=true
  return map
}

function atmosphere(random,evening){
  const sky=new T.Mesh(new T.BoxGeometry(2,2,2),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,toneMapped:false,
    uniforms:{cloud:{value:cloudMap(random)},evening},
    vertexShader:`
      varying vec3 direction;
      void main(){
        direction=position;
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*direction,1.);
        gl_Position=p.xyww;
      }
    `,
    fragmentShader:`
      varying vec3 direction;
      uniform sampler2D cloud;
      uniform float evening;
      void main(){
        vec3 d=normalize(direction);
        float y=max(d.y,0.);
        vec3 sun=normalize(mix(vec3(-204.,395.,230.),vec3(-435.,156.,-66.),evening));
        float dist=distance(d,sun);
        vec3 day=mix(vec3(.827,.91,.953),vec3(.394,.711,.947),1.-exp(-8.5*y));
        day=mix(day,vec3(.18,.40,.79),y*.83);
        vec3 dusk=mix(vec3(1.,.808,.698),vec3(.925,.617,.575),smoothstep(.0,.19,y));
        dusk=mix(dusk,vec3(.245,.34,.67),smoothstep(.04,.78,y));
        vec3 sky=mix(day,dusk,evening);
        sky+=vec3(1.,.82,.5)*exp(-dist*2.5)*(.28+.28*evening);
        vec2 p=.115*d.xz/(y+.287)+vec2(.14,.215);
        float mass=.86*texture2D(cloud,p).r+.14*texture2D(cloud,3.7*p).r;
        float shade=texture2D(cloud,p+.006*sun.xz).r;
        float strength=smoothstep(.506,.681,mass)*smoothstep(.008,.092,y);
        float edge=clamp(.63+(mass-shade)*2.7-(mass-.65)*1.25,0.,1.);
        vec3 cloudColor=mix(mix(vec3(.785,.855,.942),vec3(.68,.48,.56),evening),
                            mix(vec3(1.02),vec3(1.08,.86,.68),evening),edge);
        sky=mix(sky,cloudColor,strength*.92);
        sky+=vec3(1.,.945,.785)*(.63*exp(-dist*19.)+1.-smoothstep(.014,.019,dist));
        gl_FragColor=sRGBTransferEOTF(vec4(sky,1.));
        #ifdef ENV_CAPTURE
          vec3 ground=mix(vec3(.155,.178,.124),vec3(.129,.087,.074),evening);
          gl_FragColor.rgb=mix(ground,gl_FragColor.rgb,smoothstep(-.15,.02,d.y));
          gl_FragColor.rgb+=vec3(7.,5.45,3.74)*exp(-dist*dist*2600.);
        #endif
        #include <colorspace_fragment>
      }
    `
  }))
  sky.renderOrder=999
  sky.frustumCulled=false
  scene.add(sky)
  return sky
}

// Separate softly coloured ridges retain some relief beyond the campus fog.
function ridges(evening){
  const pos=[],idx=[],colors=[],N=384
  for(let l=0;l<3;l++){
    const tint=new T.Color(['#527e60','#466b79','#567892'][l])
    for(let j=0;j<=10;j++){
      const q=j/10
      for(let i=0;i<N;i++){
        const a=TAU*i/N,t=a+l*1.73
        const peak=1+.34*Math.sin(t*6)+.22*Math.sin(t*11)+.105*Math.cos(t*27)+.045*Math.sin(77*t)+.04*Math.cos(t*133)
        const r=639+l*163+215*(q-.5)+14*Math.sin(7*t)
        const h=(13+l*7)*peak*Math.sin(q*Math.PI)**1.5
        const v=.81+.1*Math.sin(38*t+q*5)+.05*Math.sin(t*74-q*7)
        const k=pos.length/3,b=i===N-1?k+1-N:k+1
        pos.push(r*Math.sin(a),h-1,(r-52)*Math.cos(a)-78)
        colors.push(tint.r*v,tint.g*v,tint.b*v)
        if(j<10)idx.push(k,k+N,b,k+N,b+N,b)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(idx)
  scene.add(new T.Mesh(g,new T.ShaderMaterial({
    vertexColors:true,uniforms:{evening},side:T.DoubleSide,toneMapped:false,
    vertexShader:`
      uniform float evening;
      varying vec3 hue;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        vec3 haze=mix(vec3(.652,.807,.896),vec3(1.,.617,.445),evening);
        float trans=exp(-.0000021*dot(p.xyz,p.xyz));
        hue=mix(haze,mix(color,vec3(.15,.113,.165),evening),trans);
        vec3 field=mix(vec3(.255,.352,.178),vec3(.27,.21,.136),evening);
        hue=mix(hue,mix(field,haze,.12),smoothstep(160.,580.,cameraPosition.y));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 hue;
      void main(){
        gl_FragColor=vec4(hue,1.);
        #include <colorspace_fragment>
      }`
  })))
}

function perimeter(random){
  const positions=[],uv=[],colors=[],indices=[]
  function face(x,y,z,dx,dz,h,tint){
    const base=positions.length/3
    positions.push(x,y,z,x+dx,y,z+dz,x+dx,y+h,z+dz,x,y+h,z)
    for(let i=0;i<4;i++)colors.push(tint.r,tint.g,tint.b)
    const cols=Math.max(1,Math.round(Math.hypot(dx,dz)/3.48))/8,rows=Math.ceil(h/3.3)/16
    uv.push(0,0,cols,0,cols,rows,0,rows)
    indices.push(base,base+1,base+2,base+2,base+3,base)
  }
  const roof=new T.BoxGeometry(),tops=[]
  function tower(x,z,w,d,h){
    const tint=new T.Color().setHSL(.58,.05+random()*.18,.54+random()*.41)
    face(x,-.4,z,w,0,h,tint);face(x+w,-.4,z,0,-d,h,tint)
    face(x+w,-.4,z-d,-w,0,h,tint);face(x,-.4,z-d,0,d,h,tint)
    tops.push([x+w/2,h-.4,z-d/2,w+.7,1,d+.7],[x+w/2,h+.9,z-d/2,w*.48,2.7,d*.57])
  }
  // 71464667/b and 71507207/r: a compact group across the road from
  // Chongyi, with lower blocks in front. The immediate western and southern
  // horizons are mostly green. Only silhouettes are estimated beyond campus.
  const northern=[[42,-504,76],[89,-536,87],[129,-510,76],[166,-549,84],
    [205,-523,73],[243,-495,62],[89,-464,66],[145,-473,71]]
  for(const [x,z,h] of northern){
    tower(x,z,23,18,h)
    tower(x+3,z+1.8,6,2,h+1.35)
    tower(x+14,z+1.8,6,2,h+1.35)
  }
  for(let i=0;i<4;i++)for(let j=0;j<2;j++)
    tower(122+i*41+j*4,-404-j*32,31,14,14+random()*7)
  for(const [x,z,count,maxH] of [[-617,-318,4,16],[-658,-51,3,24],[610,-316,3,21],
    [556,94,4,16],[240,455,4,25],[-126,411,3,17],[-415,354,5,16]]){
    const side=Math.abs(x)>470
    for(let i=0;i<count;i++){
      const u=random()*44
      tower(x+(side?u:i*47),z+(side?i*58:u),23+random()*14,16+random()*9,maxH*(.76+random()*.47))
    }
  }
  const ctx=canvas(256,512)
  ctx.fillStyle='#e1e0d8';ctx.fillRect(0,0,256,512)
  for(let i=0;i<8;i++)for(let j=0;j<16;j++){
    const x=i*32,y=j*32
    if(i%4===1){
      ctx.fillStyle='#687886';ctx.fillRect(x,y,32,32)
    }
    ctx.fillStyle=random()>.45?'#536879':'#3d525f'
    ctx.fillRect(x+4,y+2,24,i%4===1?25:19)
    ctx.fillStyle='#afbec3';ctx.fillRect(x+15,y+2,1.5,19)
    ctx.fillStyle='#899493';ctx.fillRect(x,y+29,32,3)
    ctx.fillStyle='#697c86';ctx.fillRect(x,y+8,32,1.5)
    if(i%3===0){ctx.fillStyle='#938776';ctx.fillRect(x,y,4,32)}
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices);geo.computeVertexNormals()
  scene.add(new T.Mesh(geo,new T.MeshLambertMaterial({map:texture(ctx),vertexColors:true})))
  const roofs=new T.InstancedMesh(roof,new T.MeshLambertMaterial({color:'#cbc7bc'}),tops.length)
  tops.forEach(([x,y,z,w,h,d],i)=>roofs.setMatrixAt(i,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z)))
  scene.add(roofs)
}

function shelterbelt(random){
  const count=1860,wood=forestBatch(count)
  for(let i=0;i<count;i++){
    let x,z
    do{
      x=910*random()-455;z=718*random()-441
    }while(x>-343 && x<358 && z>-364 && z<Math.min(197,217+.45*x))
    const size=4.5+random()*5.4
    const h=size*(.65+random()*.6)
    const m=new T.Matrix4().makeRotationY(random()*TAU)
    m.scale(new T.Vector3(size,h,size)).setPosition(x,h*.47,z)
    wood.setMatrixAt(i,m)
    wood.setColorAt(i,new T.Color().setHSL(.237+random()*.105,.31+random()*.16,.076+random()*.136))
  }
  scene.add(wood)
}

export function makeSky(){
  let seed=2219
  const random=()=>((seed=Math.imul(1103515245,seed)+12345>>>0)/4294967296)
  const evening={value:0}
  const sky=atmosphere(random,evening)
  ridges(evening)
  perimeter(random)
  shelterbelt(random)
  const set=warm=>{evening.value=warm}
  set.sky=sky
  return set
}
