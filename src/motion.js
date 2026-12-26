import {hall,angle as swAngle} from './southwest.js'
import {livingFloor} from './living.js'
import {theatreSurface} from './theatre.js'
import {inBowl,stadiumSurface} from './bowl-plan.js'
import * as T from 'three'
import {clamp,mix,PI,TAU,inside,intersects,trees,buildings} from './world.js'
import {onWater,boundary} from './ground.js'
import {surface as bridgeSurface} from './library.js'
import {grade} from './terrain.js'
import {csFloor} from './chongshan-site.js'
import {rampFloor} from './zhi-plan.js'
export function surface(x,z,current=0){
  const ramp=rampFloor(x,z)
  if(ramp!==undefined)return ramp
  const cs=csFloor(x,z)
  if(cs!==undefined)return cs
  if(inBowl(x,z))return stadiumSurface(x,z)
  if(x>=254.51&&x<=267.49&&z>=-101&&z<=-96.7)return Math.min(.42,.14*(1+Math.floor((-96.7-z)/.35)))
  if(x>3.3&&x<12.4&&z>89&&z<98.5)return -.16*Math.min(15,Math.ceil((z-89)/.36))
  if(x>-230&&x<-175&&z>-8&&z<34){
    const dx=x-hall[0],dz=z-hall[1],u=cos(swAngle)*dx+sin(swAngle)*dz,v=sin(swAngle)*dx-cos(swAngle)*dz
    if(u>-14.9&&u<16&&v>18&&v<24)return Math.min(.6,.15*Math.ceil((24-v)/.4))
  }
  if(x>-26.62&&x< -18.65&&Math.abs(z+194.3)<4.85)return .15*Math.min(11,Math.ceil((-18.65-x)/.35))
  if(x>-26.62&&x< -19.35&&Math.abs(z+125.7)<7.1)return .15*Math.min(9,Math.ceil((-19.35-x)/.35))
  if(x>33.8&&x<38.6&&z>=-285&&z<=-270)return Math.min(.3,.15*Math.ceil((x-33.8)/.6))
  if(x>=33.8&&x<=35&&z>-270&&z< -266.4)return .3*(-266.4-z)/3.6
  if(current>4&&x>=213&&x<215.6&&z>=-58.42&&z<-42.01)return 4.86
  if(x>212.86&&x<216.3&&z>=-67.6&&z< -58.42)return .18*Math.min(27,1+Math.floor((z+67.6)/.34))
  if(z>=43&&z<=95&&x>=-105&&x<=-16){
    const h=livingFloor(x,z)
    if(h!==undefined)return h
  }
  if(z>-201.6&&z<-189.2&&x>=-150.355&&x<-144.24)return .14*Math.min(5,Math.ceil((150.355+x)/.37))
  if(z>=-220.32&&z<=-200.98&&x>-226.85&&x<-222.67)return Math.min(.39,.13*Math.ceil((-222.67-x)/.39))
  // The recessed southern lobby and the eastern atrium of Zhengxin share a 60 cm landing.
  if(x>=-71.36&&x<=-64.2&&z>-261.55&&z<-256.75)return Math.min(.6,.12*Math.ceil((-256.75-z)/.30))
  if(x>-64.13&&x<-62.25&&z>=-258.25&&z<-251.45)return .6*(-251.45-z)/6.8
  if(z>=-290.02&&z<=-274.36&&x>=-45.4&&x<-37.64)return Math.min(.6,.15*Math.ceil((-37.64-x)/.34))
  if(x>=119.1&&x<=130&&z>=-272.4&&z< -262)return .15*Math.min(2,Math.ceil((-262-z)/.39))
  if(x>117.25&&x<119.1&&z>=-266.3&&z< -262)return .3*(-262-z)/4.3
  if(x>117.25&&x<119.1&&z>=-267.6&&z< -266.3)return .3
  if(x>=134.5&&x<=164.5&&z>=-55.4&&z<-.16)return theatreSurface(x,z)
  if(x>=116&&x<=146&&z>8.5&&z<13.4)return .15*Math.min(3,Math.ceil((13.4-z)/.4))
  if(x>-16.45&&x<2.98&&z>90.25&&z<98.5)
    return Math.min(.81,.162*Math.ceil((z-90.25)/.37))
  return Math.max(bridgeSurface(x,z),grade(x,z))
}
import {places} from './places.js'

const sin=Math.sin,cos=Math.cos
const eyeLevel=1.72
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
export function canStand(x,z){
  const dx=x+173,dz=z-11
  const southApproach=Math.abs(dx*cos(swAngle)+dz*sin(swAngle))<5.1&&dz>60&&dz*cos(swAngle)-dx*sin(swAngle)<100
  if((!southApproach&&!inside(x,z,boundary))||intersects(x,z))return false
  if(onWater(x,z)&&surface(x,z)<.06)return false
  for(const t of trees)if((x-t.x)**2+(z-t.z)**2<.22)return false
  return true
}
export function nearby(x,z){
  if(canStand(x,z))return [x,z]
  for(let r=.75;r<175;r+=1.3)for(let a=0;a<TAU;a+=.15){
    const u=x+sin(a)*r,v=z-cos(a)*r
    if(canStand(u,v))return [u,v]
  }
  return [0,-88]
}
function compose(eye,target){
  const [x,y,z]=eye,dx=target[0]-x,dz=target[2]-z,dy=y-target[1]
  return {x,y,z,yaw:Math.atan2(dx,-dz),tilt:Math.atan2(dy,Math.hypot(dx,dz)),dist:Math.hypot(dx,dz,dy)}
}
function focus(p){
  let r=p.dist*cos(p.tilt)
  return [p.x+sin(p.yaw)*r,p.y-p.dist*sin(p.tilt),p.z-cos(p.yaw)*r]
}
function orbit(p,[x,y,z]){
  const r=p.dist*cos(p.tilt)
  p.x=x-sin(p.yaw)*r;p.z=z+cos(p.yaw)*r;p.y=y+p.dist*sin(p.tilt)
}
function preset(id,walk){
  const p=places[id]
  if(walk){
    let [x,z,u,h,v]=p.walk
    ;[x,z]=nearby(x,z)
    return compose([x,eyeLevel+surface(x,z),z],[u,h,v])
  }
  return compose(p.eye,p.at)
}
export function controls(view,camera,changed,onSelect){
  const held=new Set(),fingers=new Map(),stick=document.querySelector('#stick')
  let p=preset(0,false),walking=false,tour=null,current=0,moved=false,side=0,forward=0
  function animate(dest,lift=true){
    dest.yaw=p.yaw+Math.atan2(sin(dest.yaw-p.yaw),cos(dest.yaw-p.yaw))
    const d=Math.hypot(dest.x-p.x,dest.z-p.z,dest.y-p.y)
    tour={start:performance.now(),duration:reduce?0:Math.min(1600,650+d*2.1),from:{...p},dest,lift:lift?Math.min(125,d*.39):0}
    changed()
  }
  function go(id,walk=walking){
    walking=walk;current=id;moved=false
    animate(preset(id,walking));onSelect(id,walking)
  }
  function visitWalk(x,z,target,instant=false){
    resetInput()
    current=-1;walking=true;moved=true
    ;[x,z]=nearby(x,z)
    const pose=compose([x,eyeLevel+surface(x,z),z],target)
    if(instant){p=pose;tour=null}
    else animate(pose)
    onSelect(current,true)
  }
  function selectMode(walk){
    if(walking===walk)return
    if(current>=0&&(!moved||tour)){go(current,walk);return}
    if(tour){p=tour.dest;tour=null}
    walking=walk
    if(walking){
      const [u,,v]=focus(p),[x,z]=nearby(u,v)
      animate({...p,x,z,y:surface(x,z)+eyeLevel,tilt:-.04,dist:38})
    }else{
      const dest={...p,tilt:.52,dist:118}
      orbit(dest,[p.x,2,p.z]);animate(dest,false)
    }
    onSelect(-1,walking)
  }
  function stop(){
    if(tour){
      if(walking||p.y<6||tour.from.y<6)p=tour.dest
      tour=null
    }
    moved=true
    changed()
  }
  function markCustom(){
    if(current>=0){current=-1;onSelect(-1,walking)}
  }
  function overview(){
    moved=true;walking=false;current=-1
    onSelect(-1,false)
    const portrait=clamp(1-camera.aspect,0,.65)
    const fov=(47+portrait*46)*PI/180
    const height=Math.max(456,435/camera.aspect)/Math.tan(fov/2)*.88
    const dest=compose([0,height*.9,-96+height*.436],[0,0,-96])
    animate(dest,false)
  }
  function moveTo(x,z){
    markCustom();moved=true
    const dest={...p}
    if(walking){
      ;[x,z]=nearby(x,z);Object.assign(dest,{x,z,y:surface(x,z)+eyeLevel,tilt:0})
    }else{
      dest.tilt=.65;dest.dist=145
      orbit(dest,[clamp(x,-310,310),0,clamp(z,-335,158)])
    }
    animate(dest)
  }
  function rotate(dx,dy){
    stop()
    if(walking){
      p.yaw+=dx*.004;p.tilt=clamp(p.tilt+dy*.0034,-1.39,1.36)
    }else{
      const f=focus(p)
      p.yaw+=dx*.005
      p.tilt=clamp(p.tilt+dy*.004,.075,1.52)
      orbit(p,f)
    }
  }
  function north(){
    stop()
    const dest={...p,yaw:0}
    if(!walking)orbit(dest,focus(p))
    animate(dest,false)
  }
  function translate(dx,dz){
    stop();markCustom()
    const vx=dx*cos(p.yaw)+dz*sin(p.yaw),vz=dx*sin(p.yaw)-dz*cos(p.yaw)
    if(walking){
      const count=Math.ceil(Math.hypot(vx,vz)/.22)
      // Height is part of the state under the restaurant terrace: the same
      // plan position may be reached at pavement level or from the stair.
      let floor=p.y-eyeLevel
      const valid=(u,v)=>canStand(u,v)&&Math.abs(surface(u,v,floor)-floor)<.8
      for(let i=0;i<count;i++){
        const x=p.x+vx/count,z=p.z+vz/count
        if(valid(x,p.z)){p.x=x;floor=surface(p.x,p.z,floor)}
        if(valid(p.x,z)){p.z=z;floor=surface(p.x,p.z,floor)}
      }
      p.y=floor+eyeLevel
    }else{
      const [x,y,z]=focus(p)
      orbit(p,[clamp(x+vx,-320,321),y,clamp(z+vz,-347,169)])
    }
  }
  function zoom(factor){
    if(walking){translate(0,clamp(-Math.log(factor)*10,-3,3));return}
    stop()
    const f=focus(p)
    p.dist=clamp(p.dist*factor,16,Math.max(p.dist,1150))
    p.tilt=clamp(p.tilt,Math.asin(clamp((6-f[1])/p.dist,0,1)),1.52)
    orbit(p,f)
  }
  function resetInput(){held.clear();fingers.clear();resetStick()}
  function resetStick(){side=0;forward=0;stick.firstElementChild.style.transform=''}
  const keys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyQ','KeyE','ShiftLeft','ShiftRight']
  window.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]')||e.altKey||e.ctrlKey||e.metaKey)return
    if(!keys.includes(e.code))return
    e.preventDefault();held.add(e.code)
  })
  window.addEventListener('keyup',e=>held.delete(e.code))
  window.addEventListener('blur',resetInput)
  view.oncontextmenu=e=>e.preventDefault()
  view.addEventListener('wheel',e=>{
    e.preventDefault();zoom(Math.exp(clamp(e.deltaY*.0011,-.35,.35)))
  },{passive:false})
  view.ondblclick=e=>{
    if(walking)return
    const ray=new T.Raycaster()
    ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},camera)
    const target=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3())
    if(target)moveTo(target.x,target.z)
  }
  view.onpointerdown=e=>{
    view.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId,[e.clientX,e.clientY])
  }
  view.onlostpointercapture=view.onpointercancel=view.onpointerup=e=>fingers.delete(e.pointerId)
  view.onpointermove=e=>{
    if(!fingers.has(e.pointerId))return
    const [x,y]=fingers.get(e.pointerId),dx=e.clientX-x,dy=e.clientY-y
    fingers.set(e.pointerId,[e.clientX,e.clientY])
    if(dx===0&&dy===0)return
    if(!walking&&(fingers.size>1||e.buttons===2||e.buttons===4||e.shiftKey)){
      const multi=fingers.size>1
      if(multi){
        const [u,v]=[...fingers].find(([i])=>i!==e.pointerId)[1]
        zoom(clamp(Math.hypot(u-x,v-y)/Math.max(2,Math.hypot(u-e.clientX,v-e.clientY)),.8,1.2))
      }
      const k=p.dist/innerHeight*(multi?.45:.95)
      translate(-dx*k,dy*k)
    }else rotate(dx,dy)
  }
  function joystick(e){
    const b=stick.getBoundingClientRect(),u=e.clientX-b.left-b.width/2,v=e.clientY-b.top-b.height/2
    const cap=b.width*.32,f=Math.max(cap,Math.hypot(u,v))
    side=u/f;forward=-v/f
    stick.firstElementChild.style.transform='translate('+side*cap+'px,'+(-forward*cap)+'px)'
  }
  stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);joystick(e)}
  stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))joystick(e)}
  stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=resetStick
  function tick(now,dt){
    const has=(...codes)=>+codes.some(k=>held.has(k))
    const dx=side+has('KeyD','ArrowRight')-has('KeyA','ArrowLeft')
    const dz=forward+has('KeyW','ArrowUp')-has('KeyS','ArrowDown')
    const turn=has('KeyE')-has('KeyQ')
    if(turn)rotate(turn*dt*335,0)
    if(dx||dz){
      const speed=(walking?5.6:Math.max(18,p.dist*.41))*dt*(has('ShiftLeft','ShiftRight')?2.45:1)/Math.max(1,Math.hypot(dx,dz))
      translate(dx*speed,dz*speed)
    }
    if(tour){
      const {start,duration,from,dest,lift}=tour
      const t=duration?clamp((now-start)/duration,0,1):1,u=t*t*(3-2*t)
      for(const key in dest)p[key]=mix(from[key],dest[key],u)
      p.y+=lift*sin(PI*u)
      if(t===1)tour=null
      changed()
    }
    let elevation=p.y
    if(!walking&&!tour){
      // Keep an orbiting camera above the roofs even at shallow angles.
      for(const b of buildings){
        const x=p.x-b.cx,z=p.z-b.cz
        const dx=Math.abs(x*b.c+z*b.s)-b.w*.5
        const dz=Math.abs(z*b.c-x*b.s)-b.d*.5
        const limit=b.height+4.4-2.25*Math.max(dx,dz,0)
        elevation=Math.max(elevation,limit)
      }
    }
    camera.position.set(p.x,elevation,p.z)
    camera.rotation.set(-p.tilt,-p.yaw,0,'YXZ')
    camera.near=clamp(elevation*.014,.095,9)
    const portrait=clamp(1-camera.aspect,0,.65)
    camera.fov=(walking?68:47)+portrait*(walking?33:46)
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    return {p,walking,current,touring:!!tour}
  }
  return {go,moveTo,visitWalk,selectMode,north,zoom,tick,resetInput,overview}
}
