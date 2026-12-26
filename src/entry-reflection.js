import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {scene} from './world.js'
import {hallX,hallZ,hallWidth} from './library-east-plan.js'

// A single reflection target follows the nearest visible entrance. The glass
// is set behind the physical mullions and door handles, above the base glazing.
// x, y, z, outward yaw, width, height, maximum distance, opacity
const faces=[
  [-197.8571,7.31,-124.2042,-2.07889317,20.43,4.51,44,.59],
  [-172.6364,3.3,-91.267,-.50809684,5.99,3.59,35,.41],
  [223.745,2.14,-130,-Math.PI/2,5.72,4.04,34,.66],
  [124.16,8.27,-272.217,0,9.31,15.83,46,.31],
  [23.395,9.96,-182.94,-Math.PI/2,10.14,13.4,53,.54],
  [23.395,9.96,-137.06,-Math.PI/2,10.14,13.4,53,.54],
  [131,2.43,10.125,0,8.18,3.8,42,.63],
  [155.25,9.44,-31.82,Math.PI,18.31,4.24,39,.32],
  [0,2.05,16.859,0,20.41,3.95,33,.41],
  [hallX+.095,4.52,hallZ,Math.PI/2,hallWidth-.12,8.72,41,.41],
  [38.425,8.275,-279.5,-Math.PI/2,10.98,15.91,56,.62],
  [-.29,2.32,97.026,Math.PI,5.58,2.88,24,.36],
  [-26.448,5.75,-194.3,Math.PI/2,14.14,8.19,52,.74],
  [-26.448,5.6,-125.7,Math.PI/2,14.14,8.49,52,.72],
  [7.85,-1.205,98.246,Math.PI,5.91,2.29,16,.47],
  [-67.78,4.29,-261.338,0,7.04,7.23,44,.48],
  [-45.077,6.33,-282.175,Math.PI/2,15.59,11.41,48,.53],
  [-150.47,4.28,-195.4,-Math.PI/2,12.21,7.61,45,.39],
  [-226.68,4.27,-210.59,Math.PI/2,18.9,7.95,53,.36],
  [0,23.66,-19.974,Math.PI,15.41,37.4,134,.32],
  [0,23.66,19.974,0,15.41,37.4,111,.29]
].map(([x,y,z,a,w,h,range,alpha])=>({point:new T.Vector3(x,y,z),normal:new T.Vector3(Math.sin(a),0,Math.cos(a)),a,w,h,range,alpha}))
export function entryReflection(compact){
  const frame=new Reflector(new T.PlaneGeometry(1,1),{
    textureWidth:compact?384:768,textureHeight:compact?320:512,multisample:0,clipBias:.00015,
    shader:{
      ...Reflector.ReflectorShader,name:'Entrance reflection',
      uniforms:{...Reflector.ReflectorShader.uniforms,strength:{value:0}},
      fragmentShader:`
        uniform float strength;
        uniform sampler2D tDiffuse;
        varying vec4 vUv;
        void main(){
          vec3 light=texture2DProj(tDiffuse,vUv).rgb;
          gl_FragColor=vec4(light*vec3(.69,.90,1.02),strength);
          #include <colorspace_fragment>
        }`
    }
  })
  frame.material.depthWrite=false;frame.material.transparent=true;frame.renderOrder=3
  frame.visible=false
  const render=frame.onBeforeRender
  let pending=false
  // Ignore the lake's reflected camera. Only the current main view may
  // refresh this target. Idle camera frames reuse the completed projection.
  frame.onBeforeRender=function(...args){
    const rt=args[0].getRenderTarget()
    if(rt&&!rt.userData?.campus||!pending)return
    pending=false
    render.apply(this,args)
  }
  scene.add(frame)
  const v=new T.Vector3(),forward=new T.Vector3()
  const update=camera=>{
    camera.getWorldDirection(forward)
    let best=Infinity,face=null
    for(const item of faces){
      v.subVectors(camera.position,item.point)
      const r=v.length(),dot=v.dot(item.normal)
      if(r>item.range||r>=best||dot<.35||dot<.14*r||forward.dot(v)>-.23*r)continue
      best=r;face=item
    }
    frame.visible=!!face
    if(!face)return
    frame.position.copy(face.point);frame.rotation.y=face.a;frame.scale.set(face.w,face.h,1)
    frame.material.uniforms.strength.value=face.alpha*(1-T.MathUtils.smoothstep(best,face.range*.58,face.range))
    pending=true
  }
  update.resolution=w=>{frame.getRenderTarget().setSize(w,Math.round(w*2/3));pending=true}
  update.dispose=()=>frame.dispose()
  return update
}
