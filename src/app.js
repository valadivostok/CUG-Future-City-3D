import {entryReflection} from './entry-reflection.js'
import {preference,remember,pixelRatio,lighting,tourPass} from './quality.js'
import * as T from 'three'
import {createElement,Orbit,Footprints,MapPin,MapPinned,Map,Sun,Sunset,CircleHelp,Maximize,Minimize,Home,Plus,Minus,Expand,ChevronLeft,ChevronRight,X,BookOpen,Waves,Landmark,Flag,School,Building2,Dumbbell,Utensils,Castle} from 'lucide'
import {scene,flush,sceneLOD,clamp,PI,trees,buildings,sightBlocks,solids} from './world.js'
import {landscape,sports,finishGround,roads,inspectPaving} from './ground.js'
import {northX,roadRadius} from './road-plan.js'
import {teachingCourt,teachingX} from './teaching-plan.js'
import {hallX,hallZ} from './library-east-plan.js'
import {garageZ,annexEast} from './zhi-plan.js'
import {readingLights} from './library-finish.js'
import {library} from './library.js'
import {makeBuildings} from './buildings.js'
import {makeGate} from './gate.js'
import {makeSky} from './sky.js'
import {makeWater} from './lake.js'
import {controls,canStand,surface} from './motion.js'
import {makeMap} from './map.js'
import {places} from './places.js'
import {span} from './east-footbridge.js'

const icons={air:Orbit,walk:Footprints,tags:MapPinned,sun:Sun,warm:Sunset,help:CircleHelp,screen:Maximize,exit:Minimize,home:Home,plus:Plus,minus:Minus,expand:Expand,prev:ChevronLeft,next:ChevronRight,close:X,book:BookOpen,waves:Waves,pin:MapPin,bridge:Landmark,gate:Castle,school:School,dorm:Building2,map:Map,gym:Dumbbell,hall:Landmark,food:Utensils,flag:Flag}
const $=id=>document.getElementById(id)
const view=$('view'),rail=$('places'),mini=$('mini')
const icon=k=>createElement(icons[k])
document.querySelectorAll('i[data-i]').forEach(el=>el.replaceWith(icon(el.dataset.i)))
document.querySelectorAll('button[title]').forEach(b=>b.setAttribute('aria-label',b.title))
function title(button,t){button.title=t;button.setAttribute('aria-label',t)}
for(let i=0;i<40;i++){
  const path=document.createElementNS('http://www.w3.org/2000/svg','path')
  path.setAttribute('d','M0 -30v'+(i%5===0?4:2));path.setAttribute('stroke',i%5===0?'#567070':'#b1bdbd')
  path.setAttribute('transform','rotate('+i*9+')');$('ticks').append(path)
}
let alertId
function hint(message,onHide){
  $('hint').textContent=message;$('hint').classList.add('show')
  clearTimeout(alertId);alertId=setTimeout(()=>{$('hint').classList.remove('show');onHide?.()},3300)
}
async function start(){
  const small=innerWidth<800,renderer=new T.WebGLRenderer({canvas:view,antialias:false,powerPreference:'high-performance',alpha:false})
  const camera=new T.PerspectiveCamera(47,innerWidth/innerHeight,.1,2400)
  const fill=new T.HemisphereLight(0xe4f3ff,0xecdac5,1.73)
  const sun=new T.DirectionalLight(0xfff6e8,2.23)
  sun.position.set(-204,395,144);sun.target.position.set(0,0,-86)
  sun.castShadow=true
  scene.fog=new T.FogExp2('#d3e8f3',.00225)
  scene.add(fill,sun,sun.target)
  landscape();sports();await makeBuildings();library();makeGate();finishGround();flush()
  const setEvening=makeSky(),water=makeWater(small),entrance=entryReflection(small)
  let warm=0,dirty=true,labels=true,walking=false,active=0,last=0,rendered=0
  const rig=lighting(renderer,scene,fill,sun,setEvening.sky,water,entrance)
  const pass=tourPass(renderer,scene)
  let profile=rig.update(preference(),warm)
  const selector=$('quality')
  selector.value=profile.name
  selector.onchange=()=>{
    profile=rig.update(selector.value,warm)
    remember(profile.name);resize()
  }
  addEventListener('pagehide',e=>{
    if(!e.persisted){pass.dispose();rig.dispose();renderer.dispose()}
  })
  const changed=()=>{dirty=true}
  const motion=controls(view,camera,changed,select)
  const laneView=(instant=false)=>motion.visitWalk(95,149.48,[52,2.53,149.54],instant)
  const bridgeView=(instant=false)=>motion.visitWalk(span.x,-83.6,[span.x,2.04,-58],instant)
  const map=makeMap(motion.go,motion.moveTo,()=>places[active]?.name,laneView,bridgeView)
  const cards=[],pins=[]
  const scrollMode=matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'
  for(const item of places){
    const el=document.createElement('button'),photo=new Image(),span=document.createElement('span')
    el.className='photo';photo.alt='';photo.draggable=false;photo.src=item.img
    span.textContent=item.name
    el.title=item.full
    el.append(photo,span);rail.append(el);cards.push(el)
    el.onclick=()=>motion.go(item.id)
    if(item.anchor){
      const button=document.createElement('button')
      button.className='pin';button.append(icon(item.icon),item.name);button.hidden=true
      button.title=item.full
      if(item.alias){
        const line=document.createElement('small')
        line.textContent=item.alias
        const name=document.createElement('span')
        name.append(item.name,line)
        button.lastChild.replaceWith(name)
      }
      button.onclick=()=>motion.go(item.id)
      $('pins').append(button)
      pins.push({item,button,point:new T.Vector3(...item.anchor)})
    }
  }
  function select(index,walk){
    active=index;walking=walk
    if(!walking)$('hint').classList.remove('show')
    $('app').classList.toggle('walking',walk)
    $('walk').setAttribute('aria-pressed',String(walk));$('air').setAttribute('aria-pressed',String(!walk))
    title($('plus'),walk?'向前走':'拉近');title($('minus'),walk?'向后走':'拉远')
    cards.forEach((c,i)=>c.setAttribute('aria-current',String(i===index)))
    if(index>=0)cards[index].scrollIntoView({block:'nearest',inline:'nearest',behavior:scrollMode})
    changed()
  }
  select(0,false)
  function openLink(instant){
    if(location.hash==='#library-east')motion.visitWalk(69,hallZ,[hallX,4.74,hallZ],instant)
    if(location.hash==='#teaching-north'||location.hash==='#teaching-south'){
      const {street,gate}=teachingCourt(location.hash==='#teaching-north'?-1:1)
      motion.visitWalk(street,gate,[52,2.43,gate],instant)
    }
    if(location.hash==='#teaching-road')motion.visitWalk(teachingX,-176.8,[teachingX,2.4,-241],instant)
    if(location.hash==='#north-link')motion.visitWalk(northX,-245,[northX,2.43,-285],instant)
    if(location.hash==='#chongzhi-parking')motion.visitWalk(104.6,garageZ,[annexEast,2.43,garageZ],instant)
    if(location.hash==='#rear-lane')laneView(instant)
    if(location.hash==='#east-bridge')bridgeView(instant)
    if(location.hash==='#hall-road')motion.visitWalk(108.5,-62.8,[99.6,1.66,-25.3],instant)
    if(location.hash==='#library-avenue')motion.visitWalk(97.5,19,[98.6,2.5,-31],instant)
  }
  openLink(true)
  addEventListener('hashchange',()=>openLink(false))
  rail.onscroll=()=>{$('prev').disabled=rail.scrollLeft<2;$('next').disabled=rail.scrollLeft+rail.clientWidth>rail.scrollWidth-3}
  rail.onwheel=e=>{
    if(Math.abs(e.deltaX)<Math.abs(e.deltaY)){
      e.preventDefault()
      rail.scrollBy({left:e.deltaY>0?cards[0].offsetWidth+9:-cards[0].offsetWidth-9,behavior:scrollMode})
    }
  }
  $('prev').onclick=()=>rail.scrollBy({left:-rail.clientWidth,behavior:scrollMode})
  $('next').onclick=()=>rail.scrollBy({left:rail.clientWidth,behavior:scrollMode})
  $('walk').onclick=()=>{
    if(!walking){
      motion.selectMode(true)
      hint($('stick').offsetWidth?'摇杆行走 · 滑动转向':'W A S D 行走  ·  拖动转向  ·  Shift 加速',changed)
    }
  }
  $('air').onclick=()=>motion.selectMode(false)
  $('home').onclick=()=>{motion.go(0,false);rail.scrollTo({left:0,behavior:scrollMode})}
  $('north').onclick=motion.north
  $('plus').onclick=()=>motion.zoom(.775);$('minus').onclick=()=>motion.zoom(1/.775)
  $('labels').onclick=()=>{
    labels=!labels;$('labels').setAttribute('aria-pressed',String(labels))
    title($('labels'),labels?'隐藏地点标注':'显示地点标注');changed()
  }
  $('light').onclick=()=>{
    warm=1-warm;setEvening(warm);readingLights(warm)
    $('light').replaceChildren(icon(warm?'warm':'sun'));title($('light'),warm?'切换到白天':'切换到黄昏')
    profile=rig.update(profile.name,warm)
    scene.fog.color.set(warm?'#d6b3a1':'#d3e8f3')
    renderer.shadowMap.needsUpdate=true;changed()
  }
  if(!document.fullscreenEnabled)$('screen').hidden=true
  $('screen').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
    catch{hint('此窗口不支持全屏，请在浏览器中打开')}
  }
  document.onfullscreenchange=()=>{
    const full=!!document.fullscreenElement
    $('screen').replaceChildren(icon(full?'exit':'screen'));title($('screen'),full?'退出全屏':'全屏浏览')
  }
  function modal(el){motion.resetInput();el.showModal();changed()}
  $('help').onclick=()=>modal($('info'))
  function findPlace(focus=false){
    const atlas=$('atlas')
    modal(atlas)
    atlas.scrollTop=0
    $('searchPlace').dispatchEvent(new Event('input'))
    if(focus)$('searchPlace').focus({preventScroll:true})
  }
  mini.onclick=()=>findPlace()
  $('allCampus').onclick=()=>{$('atlas').close();motion.overview()}
  document.querySelectorAll('dialog').forEach(d=>{
    d.querySelector('.close').onclick=()=>d.close()
    d.onclick=e=>{if(e.target===d&&!d.matches(':hover'))d.close()}
    d.onclose=()=>view.focus({preventScroll:true})
  })
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||document.querySelector('dialog[open]'))return
    if(e.code==='KeyH')$('home').click()
    if(e.code==='KeyM')mini.click()
    if(e.key==='/'&&!e.isComposing){e.preventDefault();findPlace(true)}
    if(e.code==='Equal')$('plus').click()
    if(e.code==='Minus')$('minus').click()
  })
  function resize(){
    camera.aspect=innerWidth/innerHeight
    renderer.setPixelRatio(pixelRatio(profile,innerWidth,innerHeight))
    renderer.setSize(innerWidth,innerHeight,false)
    rail.onscroll();changed()
  }
  window.addEventListener('resize',resize);resize()
  const placed=[],v=new T.Vector3()
  function obscured(target){
    // Intersect the sight line with each oriented building footprint below its roof.
    const eye=camera.position
    return sightBlocks.some(b=>{
      let begin=0,end=.988
      const dx=eye.x-b.cx,dz=eye.z-b.cz,tx=target.x-eye.x,tz=target.z-eye.z
      const base=b.base||0
      for(const [p,q,r] of [[dx*b.c+dz*b.s,tx*b.c+tz*b.s,b.w/2],[dz*b.c-dx*b.s,tz*b.c-tx*b.s,b.d/2],[eye.y-(base+b.height)*.5,target.y-eye.y,(b.height-base)*.5]]){
        if(Math.abs(q)<.00001){if(Math.abs(p)>r)return false;continue}
        const u=(-r-p)/q,v=(r-p)/q
        begin=Math.max(begin,Math.min(u,v));end=Math.min(end,Math.max(u,v))
        if(begin>=end)return false
      }
      return true
    })
  }
  function markers(p){
    const width=innerWidth,height=innerHeight
    const toast=$('hint').classList.contains('show')?$('hint').getBoundingClientRect():null
    placed.length=0
    const chosen=active===0?1:active
    const ordered=pins.slice().sort((a,b)=>+(b.item.id===chosen)- +(a.item.id===chosen))
    for(const {item,button,point} of ordered){
      if(!labels){button.hidden=true;continue}
      v.copy(point).project(camera)
      const x=(v.x+1)*width/2,y=(1-v.y)*height/2
      const r=point.distanceTo(camera.position)
      const feature=item.id===chosen
      const max=walking?115:Math.max(245,p.dist*1.65)
      if(v.z>1||v.z<-1||r>max||x<64||x>width-64||y<(width<=680?195:148)||y>height-(width<=680?114:140)){button.hidden=true;continue}
      if(x>width-145&&(y<235||y>height-190)||x<200&&y>height-195){button.hidden=true;continue}
      if(toast&&x>toast.left-76&&x<toast.right+76&&y>toast.top-6&&y<toast.bottom+62){button.hidden=true;continue}
      if(placed.length>=(width<680?3:6)||placed.some(([u,t])=>Math.abs(x-u)<134&&Math.abs(y-t)<77)){button.hidden=true;continue}
      if(!feature&&walking&&r>64&&item.anchor[1]<15){button.hidden=true;continue}
      if(!feature&&obscured(point)){button.hidden=true;continue}
      placed.push([x,y])
      button.style.transform='translate('+Math.round(x)+'px,'+Math.round(y-22)+'px) translate(-50%,-100%)'
      if(button.hidden)button.hidden=false
      button.classList.toggle('feature',feature)
    }
  }
  function frame(now){
    requestAnimationFrame(frame)
    if(document.hidden)return
    const dt=clamp((now-last)/1000,0,.096)
    last=now
    const {p,touring}=motion.tick(now,dt)
    if(!dirty&&now-rendered<(walking?84:67))return
    if(dirty){
      markers(p);map(p.x,p.z,p.yaw)
      $('needle').setAttribute('transform','rotate('+(-p.yaw*180/PI)+')')
      scene.fog.density=.00185/clamp(Math.max(p.y/130,1),1,9)
    }
    if(dirty){sceneLOD(camera.position,profile.lod);entrance(camera)}
    water(now/1000,dirty,warm)
    pass.draw(camera,profile)
    if(!rendered)$('loading').hidden=true
    rendered=now;dirty=false
  }
  // Small diagnostics for the local regression suite, only enabled with ?check.
  if(new URLSearchParams(location.search).has('check')){
    window.campusLayout=()=>({roads,roadRadii:roads.map(roadRadius),buildings,trees,solids,perimeter:scene.userData.perimeter})
    window.inspectPaving=inspectPaving
    window.groundSamples=points=>{
      let floor=0
      return points.map(([x,z])=>({x,z,passable:canStand(x,z),height:floor=surface(x,z,floor)}))
    }
    window.campusStops=()=>places.map(({name,eye,at,walk})=>({name,eye,at,walk}))
    window.inspectCampus=(eye,look)=>{
      const probe=camera.clone(),fog=scene.fog.density
      probe.position.fromArray(eye);probe.lookAt(...look)
      scene.fog.density=.00185/Math.max(1,eye[1]/130)
      sceneLOD(probe.position,profile.lod);entrance(probe)
      pass.draw(probe,profile)
      const {triangles,calls}=pass.stats
      sceneLOD(camera.position,profile.lod);entrance(camera)
      scene.fog.density=fog;changed()
      return {jpeg:view.toDataURL('image/jpeg',.94),triangles,calls}
    }
    window.campusCheck=()=>({
      position:camera.position.toArray(),rotation:camera.rotation.toArray(),walking,active,warm,labels,
      ...pass.stats,profile,width:view.width,height:view.height,environment:scene.environment?.name,
      memory:{...renderer.info.memory},
      buildings:buildings.length,trees:trees.length,planting:scene.userData.planting,
      invalid:places.filter(p=>!canStand(p.walk[0],p.walk[1])).map(p=>p.name),
      passable:canStand(camera.position.x,camera.position.z)
    })
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(()=>requestAnimationFrame(()=>{
  start().catch(error=>{
    $('loading').innerHTML='<b>三维场景无法启动</b><p>请用支持 WebGL 2 的 Chrome 或 Edge 打开，并启用硬件加速。</p>'
    console.error(error)
  })
}))
