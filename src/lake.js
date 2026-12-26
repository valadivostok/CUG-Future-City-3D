import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {scene,canvas} from './world.js'
import {lake} from './ground.js'

// Bake a shoreline distance proxy from the same polygon used by navigation.
// Uses one 512 x 320 channel and costs one texture lookup per visible pixel.
function littoral(){
  const c=canvas(512,320)
  c.setTransform(1.5,0,0,1.5,210,294)
  c.lineJoin='round'
  c.beginPath()
  for(const [x,z] of lake)c.lineTo(x,z)
  c.closePath()
  for(let i=24;i>0;i--){
    const t=Math.floor(255*(1-i/25)**2)
    c.lineWidth=i
    c.strokeStyle='rgb('+t+',0,0)'
    c.stroke()
  }
  const data=c.getImageData(0,0,512,320).data
  const bytes=new Uint8Array(512*320)
  for(let i=0;i<bytes.length;i++)bytes[i]=data[4*i]
  const tex=new T.DataTexture(bytes,512,320,T.RedFormat)
  tex.magFilter=tex.minFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}
export function makeWater(compact){
  const shape=new T.Shape(lake.map(([x,z])=>new T.Vector2(x,-z)))
  const water=new Reflector(new T.ShapeGeometry(shape),{
    textureWidth:compact?512:1024,textureHeight:compact?320:640,multisample:0,clipBias:0.00015,
    shader:{
      name:'MirrorLake',
      uniforms:{...Reflector.ReflectorShader.uniforms,clock:{value:0},evening:{value:0},bank:{value:littoral()}},
      vertexShader:`
      uniform mat4 textureMatrix;
      varying vec4 coords;
      varying vec3 wp;
      void main(){
        wp=(modelMatrix*vec4(position,1.)).xyz;
        coords=textureMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader:`
      uniform sampler2D tDiffuse,bank;
      uniform float clock,evening;
      varying vec4 coords;
      varying vec3 wp;
      float hash(vec2 p){vec3 k=fract(p.xyx*vec3(.103,.109,.098));k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);}
      float noise(vec2 p){
        vec2 t=fract(p),i=floor(p);t=t*t*(3.-2.*t);
        return mix(mix(hash(i),hash(i+vec2(1,0)),t.x),mix(hash(i+vec2(0,1)),hash(i+1.),t.x),t.y);
      }
      void main(){
        vec3 viewDir=normalize(cameraPosition-wp);
        vec2 p=wp.xz;
        float t=clock*.21;
        float a=noise(p*vec2(.75,3.7)+vec2(t,t*.71));
        float b=noise(p.yx*vec2(5.,1.04)-t);
        float c=noise(p*vec2(.4,1.4)+t*.6);
        vec2 range=vec2(a*.5+c*.5-.5,b*.59+a*.41-.5);
        float ripple=(1.-.73*smoothstep(40.,175.,length(cameraPosition-wp)));
        vec2 uv=coords.xy/coords.w+range*vec2(.007,.015)*ripple;
        vec3 ref=texture2D(tDiffuse,clamp(uv,.002,.998)).rgb;
        float f=pow(1.-abs(viewDir.y),2.);
        float shallow=texture2D(bank,(wp.xz*1.5+vec2(210.,294.))/vec2(512.,320.)).r;
        float east=smoothstep(83.,134.,wp.x);
        vec3 tint=mix(vec3(.035,.11,.092),vec3(.070,.168,.094),east);
        float variation=noise(.15*p+range*.25);
        vec3 shoal=mix(vec3(.095,.116,.056),vec3(.186,.144,.068),variation);
        vec3 base=mix(tint,shoal,shallow)*(.85+variation*.26);
        base=mix(base,base*vec3(1.16,.82,.77),evening);
        float fresnel=(.15+.59*f)*(1.-shallow*.51);
        vec3 col=mix(base,ref*vec3(.81,.92,.87),fresnel);
        col+=vec3(.014,.022,.019)*(a+b+c-1.5)*ripple;
        col+=vec3(.16,.18,.14)*smoothstep(1.7,1.97,b+a)*(.16+c);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
    }
  })
  water.rotation.x=-Math.PI/2;water.position.y=.065
  scene.add(water)
  // Cache the planar reflection while the camera rests. Only the ripples move.
  const reflect=water.onBeforeRender
  let last=-1,updated=false,source=null
  water.onBeforeRender=function(...args){
    // A review camera can be rendered between two live frames. Never reuse
    // the previous camera projection or reflection in a different view.
    const rt=args[0].getRenderTarget()
    if(rt&&!rt.userData?.campus||updated&&source===args[2])return
    source=args[2]
    reflect.apply(this,args)
    updated=true
  }
  const update=(time,change,warm)=>{
    const uni=water.material.uniforms
    uni.clock.value=time;uni.evening.value=warm
    if(change||last!==warm)updated=false
    last=warm
  }
  update.resolution=w=>{water.getRenderTarget().setSize(w,Math.round(w*.625));updated=false}
  update.dispose=()=>{water.material.uniforms.bank.value.dispose();water.dispose()}
  return update
}
