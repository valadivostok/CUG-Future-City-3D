import * as T from 'three'
import {studio} from './cinema.js'
import {pixelRatio} from '../quality.js'
import {locate,caption} from './locations.js'
import {mountControls} from './controls.js'
import {scene,sceneLOD} from '../world.js'
import track from '../../output/fpv/flight_path.json'
import timeline from '../../output/fpv/timeline.json'
const {frames,fps,duration}=track
const cues=locate(frames)
const clamp=T.MathUtils.clamp
const canvas=document.querySelector('#view')
const offline=location.search.includes('render')
const q=new T.Quaternion(),r=q.clone()
function at(t){
 const a=clamp(t*fps,0,frames.length-1),i=Math.floor(a),f=a-i
 const A=frames[i],B=frames[Math.min(i+1,frames.length-1)]
 if(f<.000001)return A
 return {p:A.p.map((x,j)=>x+(B.p[j]-x)*f),q:q.fromArray(A.q).slerp(r.fromArray(B.q),f).toArray(),fov:A.fov+(B.fov-A.fov)*f}
}
// A local free-flight collision index, built lazily. Use exact triangle hits
// for the large meshes, and oriented bounds for individual instanced props.
function createGuard(){
 const grid=new Map(),large=[],m=new T.Matrix4()
 scene.updateMatrixWorld(true)
 function insert(box,item){
   const a=box.min,b=box.max
   if(a.y>85||b.y< -6||a.x>380||b.x< -380||a.z>230||b.z< -420)return
   if((b.x-a.x)*(b.z-a.z)>4500){large.push(item);return}
   for(let x=Math.floor((a.x-2)/10);x<=Math.floor((b.x+2)/10);x++)
    for(let z=Math.floor((a.z-2)/10);z<=Math.floor((b.z+2)/10);z++){
     const k=x*500+z
     if(!grid.has(k))grid.set(k,[])
     grid.get(k).push(item)
    }
 }
 scene.traverse(o=>{
  if(!o.isMesh||o.isReflector||o.material.isShaderMaterial||!o.visible)return
  const g=o.geometry
  if(!g.boundingBox)g.computeBoundingBox()
  for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
    if(o.isInstancedMesh){o.getMatrixAt(i,m);m.premultiply(o.matrixWorld)}else m.copy(o.matrixWorld)
    const box=g.boundingBox.clone().applyMatrix4(m)
    insert(box,{box,o:o.isInstancedMesh?null:o,inv:o.isInstancedMesh?m.clone().invert():null,g})
  }
 })
 const ray=new T.Raycaster(),v=new T.Vector3(),local=v.clone()
 function safe(a,b){
  if(Math.abs(b.x)>342||b.z>180||b.z< -385||b.y>365||b.y< -2.85)return false
  if(b.y>90)return true
  if(b.y<.93&&!(b.x>221&&b.x<307&&b.z< -180&&b.z> -325))return false
  v.subVectors(b,a);ray.far=v.length()+.65;ray.set(a,v.normalize())
  for(const item of large.concat(grid.get(Math.floor(b.x/10)*500+Math.floor(b.z/10))||[])){
    if(item.box.distanceToPoint(b)>.75&&item.box.distanceToPoint(a)>.75)continue
    if(item.inv){
      if(item.box.distanceToPoint(b)<.32||item.g.boundingBox.containsPoint(local.copy(b).applyMatrix4(item.inv)))return false
    }else if(ray.intersectObject(item.o,false).length)return false
  }
  return true
 }
 return safe
}
async function start(){
 const studioView=await studio(canvas,offline)
 const {camera,resize,render,renderer}=studioView
 let profile=studioView.profile
 const fade=t=>1-.91*T.MathUtils.smoothstep(t,duration-1.22,duration+.07)
 function draw(t,hz=60){
   const pose=at(t)
   render(pose,at(t-1/hz),t,fade(t),hz>40?.37:.245,caption(cues,pose,t))
 }
 if(offline){
   const gl=renderer.getContext()
   window.flight={canvas,draw,resize,duration,device:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}
   return
 }
 let safe,heading=0,pitch=0,roll=0,simTime=0,previousT=0,turn=0
 const pos=new T.Vector3(),speed=pos.clone(),wish=pos.clone(),test=pos.clone(),orient=new T.Quaternion()
 function free(dt,keys,dx,dy,reset){
   if(reset){
    if(!safe){
      // Build against full-resolution clusters, not the last view's LOD.
      sceneLOD(camera.position,Infinity)
      safe=createGuard()
    }
    pos.copy(camera.position);speed.set(0,0,0)
    const e=new T.Euler().setFromQuaternion(camera.quaternion,'YXZ')
    heading=e.y;pitch=e.x;roll=e.z;simTime=previousT
    if(pos.z< -385){pos.set(-5,72,-361);heading=Math.PI;pitch=-.35}
   }
   const key=(...a)=>Number(a.some(k=>keys.has(k)))
   dt=Math.min(.08,dt);heading-=dx*.0028;pitch=clamp(pitch-dy*.0025,-1.48,1.48)
   const strafe=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')
   turn=T.MathUtils.damp(turn,clamp(-dx*.008-.18*strafe,-.39,.39),5,dt)
   roll=T.MathUtils.damp(roll,turn,7,dt)
   orient.setFromEuler(new T.Euler(pitch,heading,roll,'YXZ'))
   wish.set(strafe,0,key('KeyS','ArrowDown')-key('KeyW','ArrowUp')).applyQuaternion(orient)
   wish.y+=key('KeyE')-key('KeyQ')
   wish.normalize().multiplyScalar(key('ShiftLeft','ShiftRight')?31:11)
   speed.lerp(wish,1-Math.exp(-6*dt))
   const N=Math.ceil(speed.length()*dt/.35)
   for(let i=0;i<N;i++){
    test.copy(pos).addScaledVector(speed,dt/N)
    if(!safe(pos,test)){speed.setScalar(0);break}
    pos.copy(test)
   }
   simTime+=dt
   const pose={p:pos.toArray(),q:orient.toArray(),fov:66+speed.length()*.19}
   render(pose,pose,simTime)
 }
 function fit(){
   const w=innerWidth,h=innerHeight,k=pixelRatio(profile,w,h)
   resize(Math.round(w*k),Math.round(h*k))
 }
 fit();window.addEventListener('resize',fit)
 draw(0)
 document.querySelector('#loading')?.remove()
 const audio=new Audio('data:audio/mpeg;base64,'+window.musicData)
 mountControls({canvas,audio,duration,chapters:timeline.chapters,draw:t=>{previousT=t;draw(t)},free,homeURL:'index.html',exportURL:'../output/fpv/CUG_Future_City_FPV_4K.mp4',
   profile:profile.name,setQuality:name=>{profile=studioView.quality(name);fit()}})
}
start().catch(e=>{console.error(e);window.launchError=String(e);document.querySelector('#loading').textContent='启动失败 · '+e.message})
