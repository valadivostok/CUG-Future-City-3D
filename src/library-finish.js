import * as T from 'three'
import {canvas,texture,materialBox} from './world.js'

// Warm-grey limestone / granite in the formats visible in TJAD 01, 12 and 18.
// The three joints repeat over 5.25 metres. The same UVs are baked on export.
function honed(granite){
  const c=canvas(768,128),image=c.createImageData(768,128)
  let state=granite?44:386
  const unit=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
  const tint=[.955,.994,.973]
  for(let y=0;y<128;y++)for(let x=0;x<768;x++){
    const j=x%256,i=(y*768+x)*4
    let f=tint[Math.floor(x/256)]+(unit()-.5)*(granite?.14:.064)
    if(granite&&unit()>.95)f-=.21
    f+=.011*Math.sin(.14*y+.63*Math.sin(.061*x))+.009*Math.sin(.49*y+.31*Math.cos(.071*x))
    f-=.026*Math.pow(Math.abs(Math.sin(.15*x+.28*Math.sin(.04*y))),12)
    if(j<2)f*=.67
    if(j===2)f*=1.08
    if(y<5)f*=.76+.04*y
    if(y>124)f*=.89
    image.data.set([f*255,f*254,f*251,255],i)
  }
  c.putImageData(image,0,0)
  const mat=new T.MeshStandardMaterial({map:texture(c),roughness:granite?.73:.82})
  mat.userData.sheetWidth=granite?3.42:5.25
  mat.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vec3 dim=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      float variant=fract(instanceMatrix[3].y*.79);
      vMapUv=vec2(uv.x*(abs(normal.x)>.5?dim.z:dim.x)/${mat.userData.sheetWidth}+variant,
                  abs(normal.y)>.5?uv.y*max(1.,floor(dim.z/.67)):uv.y);`)
  }
  mat.customProgramCacheKey=()=>granite?'plaza-stone':'library-stone'
  return mat
}
const ashlar=honed(false),granite=honed(true)
export const limestone=(...a)=>materialBox(ashlar,...a)
export const paving=(...a)=>materialBox(granite,...a)
// World-aligned UVs for the flared edge of the conference forecourt.
export const pavingStone=new T.MeshStandardMaterial({map:granite.map,roughness:granite.roughness,color:'#dbd7ce'})

// A low-iron curtain has a specular sky term in the daytime. Dusk leaves a
// shallow lit band at the top of the glazing, preserving dark mullions and returns.
const dusk={value:0}
const readingGlass=new T.MeshStandardMaterial({roughness:.19,metalness:.06,envMapIntensity:1.38})
const lobbyGlass=readingGlass.clone()
readingGlass.onBeforeCompile=shader=>{
  shader.uniforms.dusk=dusk
  shader.vertexShader='varying vec2 paneUV; varying float room;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    paneUV=uv;
    room=fract(dot(instanceMatrix[3].xyz,vec3(.183,1.231,-.251)));
  `)
  shader.fragmentShader='uniform float dusk; varying vec2 paneUV; varying float room;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    vec3 daylight=mix(vec3(.031,.059,.063),vec3(.34,.57,.81),smoothstep(-.09,.47,r.y));
    float recess=1.-.62*smoothstep(.7,1.,paneUV.y);
    outgoingLight=mix(outgoingLight,daylight,.19+.4*edge)*recess;
    float lamps=mix(.14,.58+.24*room,step(.12,room));
    float shade=.41+.52*smoothstep(.04,.75,paneUV.y);
    float strip=smoothstep(.58,.71,paneUV.y)*(1.-smoothstep(.78,.83,paneUV.y));
    vec3 evening=vec3(.78,.93,1.0)*(shade+.38*strip)*lamps;
    outgoingLight=mix(outgoingLight,outgoingLight*.32+evening,dusk);
    #include <opaque_fragment>`)
}
// Below the rising roof the hall receives indirect light. Preserve the
// contrast between the dark vestibule, the hall and the reading rooms.
lobbyGlass.onBeforeCompile=shader=>{
  readingGlass.onBeforeCompile(shader)
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight *= mix(vec3(1.),vec3(.48,.49,.41),dusk);
    #include <opaque_fragment>`)
}
export const lobbyPane=(...a)=>materialBox(lobbyGlass,...a)
export const windowBox=(...a)=>materialBox(readingGlass,...a)
export function readingLights(on){dusk.value=Number(on)}


// Tiled mown turf at the two stepped reading terraces. All colour variation
// belongs to the surface, so it stays fixed while the visitor orbits.
function turf(){
  const c=canvas(384),image=c.createImageData(384,384)
  let seed=319528
  const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)
  const layers=[4,12,24,48,96].map(n=>[n,Float32Array.from({length:n*n},()=>random()-.5)])
  const blend=(a,b,t)=>a+(b-a)*t*t*(3-2*t)
  for(let y=0;y<384;y++)for(let x=0;x<384;x++){
    let k=random()*.21-.11
    for(const [n,data] of layers){
      const px=x*n/384,py=y*n/384,i=Math.floor(px),j=Math.floor(py)
      const row=t=>blend(data[t*n+i],data[t*n+(i+1)%n],px-i)
      k+=.149*blend(row(j),row((j+1)%n),py-j)
    }
    image.data.set([129+151*k,152+106*k,83+79*k,255],4*(384*y+x))
  }
  c.putImageData(image,0,0)
  const map=texture(c);map.repeat.set(4,2)
  return new T.MeshStandardMaterial({map,roughness:.97})
}
const lawn=turf()
export function turfBox(x,y,z,w,h,d,angle){materialBox(lawn,x,y,z,w,h,d,'#ffffff',0,0,angle)}

