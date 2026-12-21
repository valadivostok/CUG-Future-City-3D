import {buildings,canvas,clamp,TAU} from './world.js'
import {boundary,lake,roads} from './ground.js'
import {referencePicker} from './sights.js'
import {places} from './places.js'
const ext=[-356,-360,712,555]
const [left,top,width,height]=ext
const mapXY=(x,z)=>[(x-left)/width,(z-top)/height]
export function makeMap(go,position,current){
  const chooseScene=referencePicker()
  const mini=document.querySelector('#mini canvas'),chart=document.querySelector('#chart'),large=chart.querySelector('canvas')
  const ctx=canvas(1440,1122)
  ctx.scale(1440/width,1122/height);ctx.translate(-left,-top)
  const poly=(points,fill,stroke,w=3)=>{
    ctx.beginPath()
    for(let p of points)ctx.lineTo(...p)
    if(fill){ctx.fillStyle=fill;ctx.closePath();ctx.fill()}
    if(stroke){ctx.lineWidth=w;ctx.strokeStyle=stroke;ctx.stroke()}
  }
  const rect=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x-w/2,y-h/2,w,h)}
  rect(0,-80,900,800,'#e1e9dc')
  poly(boundary,'#bfdaaf')
  ctx.lineJoin='round';ctx.lineCap='round'
  for(let p of roads)poly(p,null,'#fdfcf6',13)
  rect(0,-185,38,193,'#fffef9')
  rect(0,-160,236,14,'#f8f9eb')
  for(let f of [-131,-192])rect(0,f,11,28,'#b1d393')
  rect(0,68,25,82,'#fffef9')
  poly([[-121,-79],[-83,-90],[55,-86],[78,-88],[84,-91],[84,-112]],null,'#fcfbf2',8)
  poly(lake,'#77c7df','#f9f6e8',5)
  rect(0,-58,14,70,'#fff')
  rect(0,-25,62,27,'#e1dfcb')
  rect(91,-80,36,6,'#fff')
  poly([[86,-177],[84,-165],[87.79,-161.21],[117.21,-131.79],[123,-124],[123,-119],[112,-92]],null,'#fff',8.5)
  poly([[263.5,-283.75],[263.5,-220.25]],null,'#cf836e',80.1)
  poly([[263.5,-283.75],[263.5,-220.25]],null,'#92c682',61.22)
  rect(217,-252,7.2,116,'#94acbd')
  for(let i=0;i<2;i++)for(let j=0;j<2;j++)rect(179.4+i*15.6,-273.3+32.3*j,14.3,29,'#80a898')
  for(let i=0;i<3;i++)rect(176.8+i*10.4,-302.1,9,20,'#80a898')
  rect(176,119,44,68,'#88bd7e')
  for(let i=0;i<6;i++)rect(210+i*17,119,14,65,'#8abca5')
  for(const {cx,cz,w,d,a} of buildings){
    ctx.save();ctx.translate(cx,cz);ctx.rotate(a)
    rect(.3,2,w+2.5,d+2.5,'#a2b2a8');rect(0,0,w,d,'#fcfaf2')
    rect(0,0,w-2,d-2,'#d9d5c7');ctx.restore()
  }
  for(let s of [-1,1])rect(s*20,-317,22,6,'#b7a697')
  function draw(canvas,x,z,yaw,big){
    const c=canvas.getContext('2d')
    c.drawImage(ctx.canvas,0,0,canvas.width,canvas.height)
    let [u,v]=mapXY(x,z)
    c.save()
    c.translate(clamp(u,.04,.96)*canvas.width,clamp(v,.04,.96)*canvas.height)
    c.rotate(yaw)
    const r=canvas.width*(big?.009:.023),L=r*7
    const glow=c.createRadialGradient(0,0,0,0,0,L)
    glow.addColorStop(0,'#1270f595');glow.addColorStop(1,'#2584ff05')
    c.fillStyle=glow;c.beginPath();c.moveTo(0,0);c.arc(0,0,L,-2.22,-.92);c.closePath();c.fill()
    c.shadowColor='#05265050';c.shadowBlur=10
    c.beginPath();c.arc(0,0,r*1.37,0,TAU);c.fillStyle='white';c.fill()
    c.fillStyle='#2678ed';c.beginPath();c.arc(0,0,r,0,TAU);c.fill()
    c.restore()
  }
  const search=document.querySelector('#searchPlace'),results=document.querySelector('#results')
  const dialog=chart.closest('dialog'),count=document.querySelector('#resultCount')
  const synonyms={
    '正心楼':'教学服务中心 行政 办公','综合服务大厅':'正心楼 4号门 未来厅 一站式 事务 服务中心',
    '能源中心':'西北门','崇义楼':'地理与信息工程学院 地信','崇理楼':'材料与化学学院 材化学院',
    '崇宇楼':'科教楼六','崇信楼':'经济管理学院 经管学院','崇善楼':'环境学院 环院',
    '公共教学楼':'致知楼 宗道楼 教室','镜湖栈道':'湿地 木栈道 一级池 滤床','三级池':'镜湖 亲水 廊架',
    '崇智楼':'科教一 科教楼一 科教1 科教楼1 计算机学院 CSer','崇实楼':'科教二 科教楼二 科教2 科教楼2','崇慧楼':'科教三 科教楼三 科教3 科教楼3','汇萃园':'二食堂 学生二食堂 芦萃园 荟萃苑 汇萃苑','至德苑':'学生四组团 学生宿舍四组团',
    '集锦园':'教工食堂 餐厅','学生食堂':'聚英苑 一食堂','体育馆':'未来体育中心','主运动场':'操场 体育场 跑道','弘雅堂':'礼堂 报告厅',
    '志行活动中心':'学生活动中心 志行楼','露天剧场':'木阶梯 弘雅堂北侧','观水桥':'三级池 栈桥'
  }
  const labels=[]
  const normalise=value=>value.normalize('NFKC').toLowerCase().replace(/\s+/g,'')
  const matches=(item,q)=>!q||normalise(item.full+' '+(synonyms[item.name]||'')).includes(normalise(q))
  function filter(resetScene=true){
    results.replaceChildren()
    const q=search.value.trim(),listed=labels.filter(x=>matches(x.item,q))
    if(resetScene)chooseScene(q&&listed.length?listed[0].item.name:current())
    count.textContent=listed.length?listed.length+' 个地点':'未找到地点'
    const bounds=large.getBoundingClientRect(),occupied=[]
    // Keep the selected stop visible even in dense clusters on small maps.
    const selected=current()
    const order=q?labels:labels.slice().sort((a,b)=>Number(b.item.name===selected)-Number(a.item.name===selected))
    for(const {item,el} of order){
      el.classList.toggle('here',item.name===selected)
      const show=matches(item,q)
      el.hidden=!show
      if(!show)continue
      if(q){
        const button=document.createElement('button')
        button.textContent=item.full
        button.onfocus=()=>chooseScene(item.name)
        button.onclick=el.onclick
        results.append(button)
      }
      const rect=el.getBoundingClientRect()
      // Hide overlapping pins on narrow maps. Every match is still a clickable search result.
      if(rect.left<bounds.left||rect.right>bounds.right||occupied.some(b=>rect.left<b.right+2&&b.left<rect.right+2&&rect.top<b.bottom+2&&b.top<rect.bottom+2))el.hidden=true
      else occupied.push(rect)
    }
  }
  new ResizeObserver(()=>{if(dialog.open)filter(false)}).observe(large)
  search.oninput=filter
  results.onkeydown=e=>{
    if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return
    e.preventDefault()
    const next=e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling
    ;(next||search).focus()
  }
  search.onkeydown=e=>{
    if(e.key==='ArrowDown'&&!e.isComposing&&results.firstElementChild){e.preventDefault();results.firstElementChild.focus()}
    if(e.key==='Enter'&&!e.isComposing){e.preventDefault();results.firstElementChild?.click()}
  }
  dialog.addEventListener('close',()=>{search.value='';results.replaceChildren()})
  for(let p of places.slice(1)){
    const [x,,z]=p.anchor,[u,v]=mapXY(x,z)
    const el=document.createElement('button')
    el.style.left=u*100+'%';el.style.top=v*100+'%'
    el.textContent=p.name
    el.title=p.full
    el.onclick=()=>{chart.closest('dialog').close();go(p.id)}
    chart.append(el);labels.push({item:p,el})
  }
  large.onclick=e=>{
    const r=large.getBoundingClientRect()
    const x=left+width*(e.clientX-r.left)/r.width,z=top+height*(e.clientY-r.top)/r.height
    chart.closest('dialog').close();position(x,z)
  }
  return (x,z,yaw)=>{
    draw(mini,x,z,yaw,false)
    if(chart.closest('dialog').open)draw(large,x,z,yaw,true)
  }
}
