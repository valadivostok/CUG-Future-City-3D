const glyphs={
  back:'M20 12H4m7-7-7 7 7 7',
  drone:'m4 18 8-15 8 15-8-3-8 3Zm8-3v6',
  auto:'M3 16h2m4-6 4 4 8-8M3 4h4m-2-2v4M3 20h10a5 5 0 0 0 5-5',
  play:'M7 4.5 20 12 7 19.5Z', pause:'M6 5h4v14H6zM14 5h4v14h-4z',
  replay:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
  sound:'M3 9v6h4l5 4V5L7 9H3Zm13 0a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12',
  mute:'M3 9v6h4l5 4V5L7 9H3Zm13 1 5 5m0-5-5 5',
  chapters:'M4 5h2v2H4zm6 1h10M4 11h2v2H4zm6 1h10M4 17h2v2H4zm6 1h10',
  down:'m7 10 5 5 5-5',up:'m7 14 5-5 5 5',

  full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  normal:'M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5',
  hide:'m3 3 18 18M6 6c-2 1.6-3 3.4-4 6 2 4.5 5 7 10 7 2 0 3.4-.4 5-1M10 5a11 11 0 0 1 12 7l-2 3M10 10a3 3 0 0 0 4 4',
  export:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  close:'M6 6l12 12M6 18 18 6'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(['play','pause'].includes(k)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyphs[k]+'"/></svg>'
const two=n=>String(n).padStart(2,'0')
const time=s=>two(Math.floor(s/60))+':'+two(Math.floor(s%60))

export function mountControls({canvas,audio,duration,chapters,draw,free,exportURL,homeURL,profile,setQuality}){
  const hud=document.createElement('div')
  hud.id='fpv'
  const b=(id,label,glyph,text='')=>'<button type="button" data-id="'+id+'" aria-label="'+label+'" title="'+label+'">'+(glyph?icon(glyph):'')+text+'</button>'
  hud.innerHTML=`
    <header>
      <a data-id="home" title="返回主页" aria-label="返回主页">${icon('back')}</a>
      <div class="fpv-title"><span>未来城校区</span><small>中国地质大学（武汉）</small></div>
      <nav aria-label="飞行模式">
        ${b('auto','自动巡航','auto','自动巡航')}${b('free','自由飞行','drone','自由飞行')}
      </nav>
      ${b('export','导出影片','export','<span>导出</span>')}
      ${b('fullscreen','全屏 · F','full')}
    </header>
    ${b('start','播放影片','play')}
    <footer>
      <div class="fpv-auto">
        <div class="fpv-caption">
          <button data-id="chapters" type="button" title="选择章节" aria-label="选择章节">${icon('chapters')}<span data-id="number"></span><strong data-id="name"></strong>${icon('up')}</button>
          <output data-id="elapsed"></output><span class="fpv-total"> / ${time(duration)}</span>
        </div>
        <div class="fpv-rail"><div data-id="ticks"></div><input data-id="seek" type="range" min="0" max="${duration}" value="0" step="any" aria-label="播放进度"></div>
      </div>
      <div class="fpv-row">
        <div class="fpv-auto">${b('play','播放 · 空格','play')}${b('replay','从头重播 · R','replay')}${b('sound','静音 · M','sound')}</div>
        <div class="fpv-free">
          <span class="fpv-keys"><kbd>WASD</kbd> 移动　<kbd>Q</kbd> 下降　<kbd>E</kbd> 上升　<kbd>Shift</kbd> 加速　拖动转向</span>
          <span class="fpv-touch">左侧移动 · 拖动画面转向</span>
        </div>
        <div class="fpv-space"></div>
        <select data-id="quality" aria-label="飞行画质" title="飞行画质">
          <option value="performance">性能</option><option value="balanced">均衡</option><option value="high">高质量</option>
        </select>
        <div class="fpv-auto">${b('rate','播放速度',null,'1×')}</div>
        ${b('hide','隐藏界面 · H，轻触画面恢复','hide')}
      </div>
    </footer>
    <div class="fpv-free fpv-touch" data-id="stick"><i></i></div>
    <div class="fpv-free fpv-touch" data-id="lift">
      ${b('ascend','上升','up')}${b('descend','下降','down')}${b('fast','长按加速',null,'加速')}
    </div>
    <section hidden data-id="chaptersMenu" class="fpv-panel"><h2>航线章节</h2><div></div></section>
    <section hidden data-id="rateMenu" class="fpv-panel"><h2>播放速度</h2></section>
    <section hidden data-id="exportMenu" class="fpv-panel">
      <h2>导出影片</h2>${b('close','关闭','close')}
      <a data-id="download" download>${icon('export')} 下载已有 MP4</a>
      <p>已有影片保留导出时的场景。要使用当前模型，请在工程根目录运行以下命令重新渲染。</p>
      <code>node scripts/fpv/render.mjs final</code>
    </section>
    <div data-id="notice" hidden role="status"></div>`
  const el=Object.fromEntries([...hud.querySelectorAll('[data-id]')].map(e=>[e.dataset.id,e]))
  document.body.append(hud)
  el.home.href=homeURL||'index.html'
  if(exportURL)el.download.href=exportURL
  else el.download.hidden=true
  const abort=new AbortController()
  const on=(o,k,f)=>o.addEventListener(k,f,{signal:abort.signal})
  const click=(id,f)=>on(el[id],'click',f)
  let fly=false,playing=false,resume=false,dragging=false,restore=false,locked=false
  let t=0,rate=1,last=performance.now(),stale=true,reset=false,frame,hideTimer,msgTimer
  let panel=null,owner=null,current=-1,elapsed='',soundReady=false,playId=0,base=0,epoch=0
  const keys=new Set(),touchKeys=new Set(),held=new Set()
  el.quality.hidden=!setQuality
  el.quality.value=profile||'balanced'
  on(el.quality,'change',()=>{setQuality(el.quality.value);stale=true;reveal();canvas.focus({preventScroll:true})})
  const mobile=matchMedia('(pointer: coarse), (max-width: 730px)')
  const label=(elem,title,glyph)=>{
    elem.title=title
    elem.setAttribute('aria-label',title)
    if(glyph)elem.innerHTML=icon(glyph)
  }
  const announce=text=>{
    el.notice.textContent=text;el.notice.hidden=false;clearTimeout(msgTimer)
    msgTimer=setTimeout(()=>el.notice.hidden=true,3200)
  }
  function closeMenu(focus=false){
    if(!panel)return
    panel.hidden=true
    owner.setAttribute('aria-expanded','false')
    if(focus)owner.focus({preventScroll:true})
    panel=owner=null
  }
  function reveal(){
    if(locked)return
    hud.classList.remove('fpv-hidden')
    clearTimeout(hideTimer)
    if((playing||fly&&!mobile.matches)&&!panel&&!dragging)
      hideTimer=setTimeout(()=>hud.classList.add('fpv-hidden'),3200)
  }
  function hide(){
    clearTimeout(hideTimer);closeMenu();clear()
    locked=true
    hud.classList.add('fpv-hidden')
    document.activeElement?.blur()
  }
  function menu(id){
    const section=el[id+'Menu']
    section.id='fpv-'+id
    el[id].setAttribute('aria-controls',section.id)
    el[id].setAttribute('aria-expanded','false')
    click(id,()=>{
      const open=section!==panel
      closeMenu()
      if(open){
        panel=section;owner=el[id];panel.hidden=false
        owner.setAttribute('aria-expanded','true')
        section.querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'})
      }
      reveal()
    })
  }
  menu('chapters');menu('rate');menu('export')
  click('close',()=>{closeMenu(true);reveal()})
  on(document,'pointerdown',e=>{
    if(panel&&!panel.contains(e.target)&&!owner.contains(e.target)){closeMenu();reveal()}
  })
  function update(){
    const action=playing?'暂停':t>=duration?'重播':'播放'
    label(el.play,action+' · 空格',playing?'pause':t>=duration?'replay':'play')
    label(el.start,action+'影片',t>=duration?'replay':'play')
    el.start.hidden=playing||fly||dragging||t>0&&t<duration
    label(el.sound,(audio.muted?'开启音乐':'静音')+' · M',audio.muted?'mute':'sound')
    el.free.setAttribute('aria-pressed',String(fly))
    el.auto.setAttribute('aria-pressed',String(!fly))
    hud.classList.toggle('fpv-flying',fly)
    reveal()
  }
  function syncTimeline(){
    el.seek.value=String(t)
    el.seek.parentElement.style.setProperty('--at',100*t/duration+'%')
    const s=time(t)
    if(elapsed!==s){
      elapsed=s;el.elapsed.value=s
      el.seek.setAttribute('aria-valuetext',s+' / '+time(duration))
    }
    let i=chapters.length-1
    while(i>0&&t<chapters[i].start)i--
    if(i!==current){
      buttons[current]?.removeAttribute('aria-current')
      current=i
      buttons[i]?.setAttribute('aria-current','true')
      el.number.textContent=two(i+1)
      el.name.textContent=chapters[i]?.name||'全程'
    }
  }
  const buttons=chapters.map((c,i)=>{
    const button=document.createElement('button')
    button.innerHTML='<small>'+two(i+1)+'</small><span></span><time>'+time(c.start)+'</time>'
    button.querySelector('span').textContent=c.name
    el.chaptersMenu.lastElementChild.append(button)
    on(button,'click',()=>{closeMenu(true);seek(c.start);play()})
    if(i){
      const mark=document.createElement('i')
      mark.style.left=100*c.start/duration+'%'
      el.ticks.append(mark)
    }
    return button
  })
  const cut=()=>{playId++;soundReady=false;audio.pause()}
  const clock=()=>{base=t;epoch=performance.now()}
  const reposition=()=>{
    try{audio.currentTime=t}catch{}
    clock()
  }
  function music(){
    const id=++playId
    reposition()
    audio.playbackRate=rate
    // Use the audio hardware clock as the playhead once playback starts.
    // If the local soundtrack is unavailable the monotonic clock takes over.
    soundReady=false
    Promise.resolve(audio.play()).then(()=>{
      if(id!==playId||!playing||fly)return
      if(Math.abs(audio.currentTime-t)>.075)audio.currentTime=t
      soundReady=true
    }).catch(()=>{
      if(id!==playId)return
      audio.muted=true;update();clock()
      announce('音乐未能播放，点击音量按钮重试')
    })
  }
  function play(){
    if(fly||playing)return
    if(t>=duration)t=0
    playing=true;music();update()
  }
  function pause(){
    playing=false;cut();update()
  }
  function seek(value){
    t=Math.min(duration,Math.max(0,value));reposition();stale=true
    if(t>=duration)pause()
    else if(playing&&audio.paused)music()
    update();syncTimeline()
  }
  const toggle=()=>playing?pause():play()
  const sound=()=>{
    audio.muted=!audio.muted
    if(!audio.muted&&playing&&audio.paused)music()
    update()
  }
  const replay=()=>{seek(0);play()}
  for(const value of [.5,.75,1,1.25,1.5,2]){
    const item=document.createElement('button')
    item.textContent=value+'×'
    if(value===1)item.setAttribute('aria-current','true')
    el.rateMenu.append(item)
    on(item,'click',()=>{
      el.rateMenu.querySelector('[aria-current]')?.removeAttribute('aria-current')
      item.setAttribute('aria-current','true')
      rate=value;clock();audio.playbackRate=rate
      el.rate.textContent=item.textContent;closeMenu(true);reveal()
    })
  }
  click('play',toggle);click('start',toggle);click('replay',replay);click('sound',sound);click('hide',hide)
  on(el.seek,'pointerdown',e=>{
    restore=playing;dragging=true;el.seek.setPointerCapture(e.pointerId);pause()
  })
  on(el.seek,'input',()=>seek(+el.seek.value))
  on(el.seek,'lostpointercapture',()=>{
    if(!dragging)return
    dragging=false
    if(restore&&t<duration)play()
    else update()
  })
  const fullscreen=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{announce('浏览器暂不支持全屏，按 H 可隐藏界面')}
    reveal()
  }
  click('fullscreen',fullscreen)
  on(document,'fullscreenchange',()=>{
    const active=!!document.fullscreenElement
    label(el.fullscreen,(active?'退出全屏':'全屏')+' · F',active?'normal':'full')
    if(!active)locked=false
    stale=true;reveal()
  })
  let drag=null,dx=0,dy=0,stick=null
  const clear=()=>{
    held.clear();touchKeys.clear();keys.clear();drag=stick=null;dx=dy=0
    el.stick.firstElementChild.style.transform=''
    el.lift.querySelectorAll('button').forEach(b=>b.classList.remove('active'))
  }
  function switchMode(value){
    if(value===fly){if(!fly)play();return}
    closeMenu();clear()
    if(value){resume=playing;pause();fly=reset=true}
    else {fly=false;stale=true;if(resume)play()}
    last=performance.now()
    update()
  }
  click('free',()=>switchMode(true))
  click('auto',()=>switchMode(false))
  on(canvas,'pointerdown',e=>{
    if(drag||e.button!==0)return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,movement:0,menu:!!panel,hidden:hud.classList.contains('fpv-hidden')}
    canvas.setPointerCapture(e.pointerId)
  })
  on(canvas,'pointermove',e=>{
    if(e.pointerId!==drag?.id)return
    const u=e.clientX-drag.x,v=e.clientY-drag.y
    drag.x=e.clientX;drag.y=e.clientY;drag.movement+=Math.hypot(u,v)
    if(fly){dx+=u;dy+=v}
  })
  on(canvas,'pointerup',e=>{
    if(e.pointerId!==drag?.id)return
    if(drag.movement<6){
      if(locked||drag.hidden){locked=false;reveal()}
      else if(!fly&&!drag.menu&&!panel)toggle()
    }
    drag=null
  })
  on(canvas,'lostpointercapture',()=>drag=null)
  const joystick=e=>{
    if(stick!==e.pointerId)return
    const rect=el.stick.getBoundingClientRect()
    const x=(e.clientX-rect.left)/rect.width-.5,y=(e.clientY-rect.top)/rect.height-.5
    const k=rect.width*Math.min(1,.31/Math.max(.01,Math.hypot(x,y)))
    el.stick.firstElementChild.style.transform='translate('+x*k+'px,'+y*k+'px)'
    for(const [key,v] of [['KeyA',-x],['KeyD',x],['KeyW',-y],['KeyS',y]])
      if(v>.103)touchKeys.add(key)
      else touchKeys.delete(key)
  }
  on(el.stick,'pointerdown',e=>{
    if(stick!==null)return
    stick=e.pointerId;el.stick.setPointerCapture(stick);joystick(e)
  })
  on(el.stick,'pointermove',joystick)
  on(el.stick,'lostpointercapture',()=>{
    stick=null;el.stick.firstElementChild.style.transform=''
    for(const key of ['KeyW','KeyA','KeyS','KeyD'])touchKeys.delete(key)
  })
  for(const [id,key] of [['ascend','KeyE'],['descend','KeyQ'],['fast','ShiftLeft']]){
    on(el[id],'pointerdown',e=>{
      el[id].setPointerCapture(e.pointerId);el[id].classList.add('active');touchKeys.add(key)
    })
    on(el[id],'lostpointercapture',()=>{
      el[id].classList.remove('active');touchKeys.delete(key)
    })
  }
  on(window,'keydown',e=>{
    if(e.target===el.quality)return
    if(e.ctrlKey||e.metaKey||e.altKey)return
    const code=e.code
    if(code==='Escape'||code==='Tab'){
      if(code==='Escape')closeMenu(true)
      locked=false;reveal();return
    }
    if(fly&&['KeyW','KeyS','KeyA','KeyD','KeyE','KeyQ','ArrowUp','ArrowRight','ArrowLeft','ArrowDown','ShiftLeft','ShiftRight'].includes(code)){
      held.add(code);e.preventDefault();return
    }
    const actions={KeyH:()=>{if(locked){locked=false;reveal()}else hide()},KeyF:fullscreen}
    if(!fly)Object.assign(actions,{Space:toggle,KeyR:replay,KeyM:sound,ArrowRight:()=>seek(t+5),ArrowLeft:()=>seek(t-5),Home:()=>seek(0),End:()=>seek(duration)})
    if(!actions[code]||code==='Space'&&e.target.matches('button:focus-visible'))return
    e.preventDefault()
    if(!e.repeat||code.startsWith('Arrow'))actions[code]()
  })
  on(window,'keyup',e=>held.delete(e.code))
  on(window,'blur',clear)
  on(window,'pointermove',e=>{if(e.pointerType==='mouse'&&!drag)reveal()})
  on(window,'resize',()=>{stale=true;reveal()})
  on(document,'visibilitychange',()=>{
    clear();stale=true;last=performance.now()
    if(document.hidden&&playing)pause()
  })
  function tick(now){
    const dt=Math.max(0,Math.min(.09,(now-last)/1000));last=now
    if(fly){
      keys.clear()
      held.forEach(k=>keys.add(k));touchKeys.forEach(k=>keys.add(k))
      free(dt,keys,dx,dy,reset);reset=false;dx=dy=0
    }else if(playing||stale){
      if(playing){
        const position=base+Math.max(0,now-epoch)*rate/1000
        if(soundReady){
          t=audio.currentTime
          if(audio.ended||audio.paused){soundReady=false;clock()}
        }else t=position
        if(t>=duration){t=duration;pause()}
      }
      syncTimeline();draw(t);stale=false
    }
    frame=requestAnimationFrame(tick)
  }
  update();syncTimeline();frame=requestAnimationFrame(tick)
  return ()=>{cancelAnimationFrame(frame);clearTimeout(hideTimer);clearTimeout(msgTimer);cut();abort.abort();hud.remove()}
}

