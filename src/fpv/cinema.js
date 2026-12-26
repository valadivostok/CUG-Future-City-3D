import * as T from 'three'
import {horizon} from './horizon.js'
import {scene,flush,sceneLOD} from '../world.js'
import {preference,remember,lighting,aoCode,optics,depthBuffer,configure} from '../quality.js'
import {landscape,sports,finishGround} from '../ground.js'
import {library} from '../library.js'
import {makeBuildings} from '../buildings.js'
import {makeGate} from '../gate.js'
import {makeSky} from '../sky.js'
import {makeWater} from '../lake.js'
import {entryReflection} from '../entry-reflection.js'
import {readingLights} from '../library-finish.js'

// One depth-aware motion pass. Only samples at a comparable depth contribute,
// so railings, poles and the edge of a roof stay separate from the horizon.
function finishingPass(){
 const target=depthBuffer()
 const quad=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const mat=new T.ShaderMaterial({uniforms:{
   rgb:{value:target.texture},zbuf:{value:target.depthTexture},reproject:{value:new T.Matrix4()},
   dims:{value:new T.Vector2()},shutter:{value:0},fade:{value:1},optics:{value:new T.Vector4()},taps:{value:0}},
   depthTest:false,depthWrite:false,toneMapped:false,
   vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`
   varying vec2 st;
   uniform sampler2D rgb,zbuf;
   uniform mat4 reproject;
   uniform vec2 dims;
   uniform float shutter,fade;
   ${aoCode}
   void main(){
     vec3 c=texture2D(rgb,st).rgb;
     float z=texture2D(zbuf,st).r;
     vec4 old=reproject*vec4(st*2.-1.,z*2.-1.,1.);
     vec2 delta=(st-(.5*old.xy/max(.01,old.w)+.5))*shutter;
     float n=length(delta*dims);
     delta*=min(1.,.0058*dims.x/max(n,.001));
     if(n>.55){
       vec3 sum=2.*c;float weight=2.;
       for(int i=-3;i<=3;i++){
        if(i==0)continue;
        float f=float(i)/6.;
        vec2 p=st+delta*f;
        float skip=abs(texture2D(zbuf,p).r-z)/max(.00001,1.-z);
        float w=(1.-.58*abs(f))*(1.-smoothstep(.09,.39,skip));
        sum+=w*texture2D(rgb,p).rgb;weight+=w;
       }
       c=sum/weight;
     }
     c*=contact(st,z);
     // Gentle shoulder and warm highlights. Preserve mauve in shaded stone.
     vec2 edge=st-.5;
     float y=dot(c,vec3(.2126,.7152,.0722));
     c=mix(vec3(y),c,1.075);
     c*=mix(vec3(.95,.994,1.047),vec3(1.06,1.013,.97),smoothstep(.025,.58,y));
     c=pow(max(c,vec3(.0)),vec3(1.064))*1.125+vec3(.004,.005,.008);
     c=c/(1.+.14*c);
     c*=1.-.185*smoothstep(.055,.525,dot(edge,edge));
     gl_FragColor=vec4(c*fade,1.);
     #include <colorspace_fragment>
   }`})
 quad.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
 return {target,dispose(){target.dispose();mat.dispose();quad.children[0].geometry.dispose()},finish(renderer,camera,prev,fade,shutter,profile){
  optics(mat.uniforms,camera,profile)
  mat.uniforms.dims.value.set(target.width,target.height)
  mat.uniforms.fade.value=fade;mat.uniforms.shutter.value=shutter
  mat.uniforms.reproject.value.copy(prev.projectionMatrix).multiply(prev.matrixWorldInverse).multiply(camera.matrixWorld).multiply(camera.projectionMatrixInverse)
  renderer.setRenderTarget(null);renderer.render(quad,lens)
 }}
}
// Projected last: letters are independent of the lens, motion blur and exposure.
function placeNames(renderer,offline){
 const layer=new T.Scene(),lens=new T.OrthographicCamera(0,1,1,0,0,2)
 const ink=new T.MeshBasicMaterial({depthTest:false,depthWrite:false,transparent:true,toneMapped:false})
 const card=new T.Mesh(new T.PlaneGeometry(1,1),ink)
 const cache=new Map()
 layer.add(card)
 function lettering({name,alias,hero,also}){
   const cv=document.createElement('canvas'),g=cv.getContext('2d')
   const font=(hero?'600':'500')+' 112px "Microsoft YaHei UI","PingFang SC",sans-serif'
   const secondary='400 78px "Microsoft YaHei UI","PingFang SC",sans-serif'
   const sub=also?alias+'　·　'+also+'（宿舍四组团）':alias&&alias.length<12&&!alias.endsWith(name)?alias:''
   g.font=font
   const titleW=g.measureText(name).width
   g.font=secondary
   cv.width=Math.ceil(titleW)+132+(sub?Math.ceil(g.measureText(sub).width)+88:0);cv.height=184
   g.font=font;g.textAlign='center';g.textBaseline='alphabetic'
   g.fillStyle='rgba(12,24,33,.53)'
   g.beginPath();g.roundRect(2,2,cv.width-4,180,23);g.fill()
   g.fillStyle='#fff'
   const m=g.measureText(name)
   g.fillText(name,66+titleW/2,92+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)
   if(sub){
    g.fillStyle='rgba(255,255,255,.55)';g.fillRect(108+titleW,56,3,75)
    g.font=secondary;g.textAlign='left';g.fillStyle='#fbfbf7'
    const a=g.measureText(sub)
    g.fillText(sub,154+titleW,94+(a.actualBoundingBoxAscent-a.actualBoundingBoxDescent)/2)
   }
   const texture=new T.CanvasTexture(cv)
   texture.colorSpace=T.SRGBColorSpace
   cache.set(name+(also||''),texture)
   return texture
 }
 return (label,aspect)=>{
   if(!label||label.alpha<=0)return
   ink.map=cache.get(label.name+(label.also||''))||lettering(label)
   ink.opacity=label.alpha
   const {width,height}=ink.map.image
   const h=Math.min(label.hero?.064:.056,.87*aspect*height/width,.102*aspect),w=h*width/height/aspect
   const footer=!offline&&document.querySelector('#fpv:not(.fpv-hidden) footer')
   const base=footer?Math.max(.075,1-footer.getBoundingClientRect().top/innerHeight+.022):.075
   card.scale.set(w,h,1)
   card.position.set(.046+w/2,base+h/2,-1)
   const clear=renderer.autoClear
   renderer.autoClear=false;renderer.render(layer,lens);renderer.autoClear=clear
 }
}
export async function studio(canvas,offline){
 const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false,antialias:false,preserveDrawingBuffer:false})
 const camera=new T.PerspectiveCamera(60,16/9,.12,2000),previous=camera.clone()
 const compact=!offline&&innerWidth<900
 const fill=new T.HemisphereLight(0xd2cef8,0xebb79f,1.39)
 const sun=new T.DirectionalLight(0xffb062,1.69)
 sun.position.set(-435,156,-152);sun.target.position.set(0,0,-86)
 sun.castShadow=true
 scene.fog=new T.FogExp2('#e2b79e',.00195)
 scene.add(fill,sun,sun.target)
 landscape();sports();await makeBuildings();library();makeGate();finishGround();flush()
 const setEvening=makeSky(),water=makeWater(compact),entrance=entryReflection(compact)
 setEvening(1);readingLights(1)
 horizon(scene)
 const rig=lighting(renderer,scene,fill,sun,setEvening.sky,water,entrance)
 let profile=rig.update(preference(offline),1)
 const {target,finish,dispose}=finishingPass()
 addEventListener('pagehide',e=>{
   if(!e.persisted){dispose();rig.dispose();renderer.dispose()}
 })
 const drawName=placeNames(renderer,offline)
 function resize(w,h){
  renderer.setSize(w,h,false)
  configure(target,w,h,profile.samples)
  camera.aspect=previous.aspect=w/h
 }
 function set(c,pose){
   c.position.fromArray(pose.p);c.quaternion.fromArray(pose.q).normalize()
   c.fov=pose.fov
   c.near=T.MathUtils.clamp((pose.p[1]-14)*.022,.16,5.5)
   c.updateProjectionMatrix();c.updateMatrixWorld()
 }
 function render(pose,prev,time,fade=1,shutter=.32,label=null){
   if(renderer.getContext().isContextLost())throw new Error('WebGL context lost')
   set(camera,pose);set(previous,prev)
   scene.fog.density=.00203/(1+T.MathUtils.smoothstep(pose.p[1],22,310)*1.53)
   // Offline output keeps every original instance for the entire flight.
   if(!offline)sceneLOD(camera.position,profile.lod)
   water(time,true,1);entrance(camera)
   renderer.setRenderTarget(target);renderer.render(scene,camera)
   finish(renderer,camera,previous,fade,profile.ao?shutter:0,profile)
   drawName(label,camera.aspect)
 }
 return {render,resize,camera,renderer,profile,quality(name){
   profile=rig.update(name,1);remember(name)
   return profile
 }}
}
