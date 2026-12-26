import * as T from 'three'

// Pixel budgets apply to interactive canvases only. Offline film frames
// always keep the requested dimensions, independently of display density.
const profiles={
  performance:{title:'性能',scale:.78,cap:1.0,pixels:1350000,shadow:1536,samples:0,ao:0,reflection:448,lod:.65},
  balanced:{title:'均衡',scale:1,cap:1.35,pixels:2450000,shadow:3072,samples:2,ao:4,reflection:768,lod:1},
  high:{title:'高质量',scale:1,cap:2,pixels:4608000,shadow:4096,samples:4,ao:10,reflection:1280,lod:1.25}
}
const key='cug.visual.quality'
export function preference(offline=false){
  const query=new URLSearchParams(location.search).get('quality')
  if(Object.hasOwn(profiles,query))return query
  if(offline)return 'high'
  try{
    const value=localStorage.getItem(key)
    if(Object.hasOwn(profiles,value))return value
  }catch{}
  return 'balanced'
}
export function remember(name){
  try{localStorage.setItem(key,name)}catch{}
}
export function pixelRatio(profile,w,h){
  return Math.min(devicePixelRatio*profile.scale,profile.cap,Math.sqrt(profile.pixels/(w*h)))
}

// Render the very same procedural sky, in *linear* half-float HDR, to a
// filtered environment. The analytic sun supplies the direct-light term.
// Material highlights follow the visible sky and change with the clock.
export function lighting(renderer,scene,fill,sun,sky,water,entrance){
  const dome=new T.Scene(),backdrop=sky.clone()
  backdrop.material=sky.material.clone()
  backdrop.material.uniforms.cloud.value=sky.material.uniforms.cloud.value
  backdrop.material.uniforms.evening=sky.material.uniforms.evening
  backdrop.material.defines={ENV_CAPTURE:1}
  dome.add(backdrop)
  let env=null,previous=-1,prevSize=0
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  const shadow=sun.shadow,cam=shadow.camera
  function update(name,warm){
    const p=profiles[name],size=Math.min(p.shadow,renderer.capabilities.maxTextureSize)
    if(shadow.mapSize.x!==size){
      shadow.map?.dispose();shadow.map=null
      shadow.mapSize.setScalar(size)
    }
    Object.assign(cam,warm?{left:-342,right:342,top:242,bottom:-217,near:15,far:945}
                          :{left:-431,right:431,top:355,bottom:-338,near:16,far:950})
    cam.updateProjectionMatrix()
    shadow.bias=warm?-.000076:-.000091
    shadow.normalBias=(warm?.084:.091)*Math.min(1.85,4096/size)
    renderer.shadowMap.needsUpdate=true
    const resolution=name==='high'?256:128
    if(warm!==previous||resolution!==prevSize){
      const generator=new T.PMREMGenerator(renderer)
      try{
        const next=generator.fromScene(dome,.006,.1,10,{size:resolution})
        next.texture.name=warm?'未来城 · 黄昏 HDR':'未来城 · 白昼 HDR'
        scene.environment=next.texture
        env?.dispose();env=next
        previous=warm;prevSize=resolution
      }finally{generator.dispose()}
    }
    scene.environmentIntensity=warm?.34:.36
    fill.color.set(warm?0xc9cbf2:0xe2f0ff)
    fill.groundColor.set(warm?0xe4b19c:0xe6dacb)
    fill.intensity=warm?1.01:1.32
    sun.color.set(warm?0xffb46d:0xfff4e2)
    sun.position.set(...(warm?[-435,156,-152]:[-204,395,144]))
    sun.intensity=warm?1.64:2.20
    water.resolution(p.reflection)
    entrance.resolution(Math.floor(p.reflection*.75))
    return {...p,name,samples:Math.min(p.samples,renderer.capabilities.maxSamples),shadow:size}
  }
  function dispose(){
    scene.environment=null;env?.dispose();backdrop.material.dispose()
    water.dispose();entrance.dispose();shadow.dispose()
  }
  return {update,dispose}
}

// Ambient obscurance from the resolved perspective depth. Distances and
// bias are expressed in metres. Discard remote/sky samples and fade to zero
// in aerial views. A stable spiral avoids temporal grain during flight.
export const aoCode=`
  uniform vec4 optics;
  uniform int taps;
  float eyeDepth(float d){
    return optics.x*optics.y/(optics.y-d*(optics.y-optics.x));
  }
  vec3 positionAt(vec2 uv,float d){
    return vec3((2.*uv-1.)*optics.zw,-1.)*eyeDepth(d);
  }
  float contact(vec2 uv,float d){
    vec3 p=positionAt(uv,d);
    vec3 v=cross(dFdx(p),dFdy(p));
    if(taps==0||d>=.999999||p.z< -95.||dot(v,v)<1.e-15)return 1.;
    vec3 n=normalize(v);
    float rad=clamp(.46-.020*p.z,.48,1.55);
    vec2 reach=clamp(-rad/(p.z*2.*optics.zw),vec2(1.)/dims,vec2(35.)/dims);
    vec2 a=vec2(.851,.526);
    float occlusion=0.;
    for(int i=0;i<10;++i){
      if(i>=taps)break;
      vec2 q=uv+reach*a*(float(i)+.76)/float(taps);
      float z=texture2D(zbuf,q).x;
      vec3 r=positionAt(q,z)-p;
      float len=length(r);
      float w=1.-smoothstep(.18*rad,rad,len);
      occlusion+=w*max(0.,dot(n,r)/max(.001,len)-.135-.016/max(.001,len));
      a=mat2(-.73737,.67549,-.67549,-.73737)*a;
    }
    return 1.-min(.29,1.31*occlusion/float(taps))*(1.-smoothstep(45.,95.,-p.z));
  }`
export function optics(uniforms,camera,p){
  const m=camera.projectionMatrix.elements
  uniforms.optics.value.set(camera.near,camera.far,1/m[0],1/m[5])
  uniforms.taps.value=p.ao
}
export function depthBuffer(){
  const rt=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
  rt.texture.colorSpace=T.SRGBColorSpace
  rt.userData={campus:true}
  return rt
}
export function configure(rt,width,height,samples){
  if(rt.samples!==samples){
    rt.dispose()
    rt.samples=samples
  }
  rt.setSize(width,height)
}
export function tourPass(renderer,scene){
  const rt=depthBuffer(),quad=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const uniforms={rgb:{value:rt.texture},zbuf:{value:rt.depthTexture},dims:{value:new T.Vector2()},optics:{value:new T.Vector4()},taps:{value:0}}
  const material=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,toneMapped:false,
    vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 st;
      uniform sampler2D rgb,zbuf;
      uniform vec2 dims;
      ${aoCode}
      void main(){
        float depth=texture2D(zbuf,st).r;
        gl_FragColor=vec4(texture2D(rgb,st).rgb*contact(st,depth),1.);
        #include <colorspace_fragment>
      }`})
  const surface=new T.Mesh(new T.PlaneGeometry(2,2),material)
  quad.add(surface)
  const stats={triangles:0,calls:0}
  function draw(camera,profile){
    const post=profile.ao>0
    if(post){
      const dims=renderer.getDrawingBufferSize(uniforms.dims.value)
      configure(rt,dims.x,dims.y,profile.samples)
      optics(uniforms,camera,profile)
      renderer.setRenderTarget(rt)
    }else if(rt.width>1)configure(rt,1,1,0)
    renderer.render(scene,camera)
    stats.triangles=renderer.info.render.triangles
    stats.calls=renderer.info.render.calls
    if(post){
      renderer.setRenderTarget(null)
      renderer.render(quad,lens)
    }
  }
  return {stats,draw,dispose(){rt.dispose();material.dispose();surface.geometry.dispose()}}
}
