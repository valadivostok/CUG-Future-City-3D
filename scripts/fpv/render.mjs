// Usage: node scripts/fpv/render.mjs preview | final | hd | scout
// Fixed simulation ticks. Chrome's AVC encoder is used as a file encoder, never a screen capture.
import {chromium} from 'playwright-core'
import {meta,hash} from './build.mjs'
import {resolve,join} from 'node:path'
import {mkdir,readFile,writeFile,rename,stat,copyFile} from 'node:fs/promises'
import {existsSync,createWriteStream,createReadStream} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'
import {homedir} from 'node:os'
const mode=process.argv[2]||'preview'
if(!['scout','preview','final','hd','still'].includes(mode))throw Error('Invalid render profile')
const preview=mode==='preview'||mode==='scout',fps=preview?30:60,width=preview?1280:mode==='hd'?1920:3840,height=width*9/16
const output='output/fpv',work='work/fpv'
const ff=process.env.FFMPEG||'ffmpeg'
const runFF=(args)=>{const p=spawnSync(existsSync(ff)?ff:'ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{stdio:'inherit'});if(p.status!==0)throw Error('FFmpeg failed: '+p.status)}
const N=Math.round(meta.duration*fps),step=fps*3
const folder=work+'/'+hash+'-'+mode
const label=preview?'Preview':mode==='hd'?'1080p':'4K'
const base='CUG_Future_City_FPV_'+label+'.mp4'
const snap=mode==='scout'?work+'/scout':output+'/screenshots'
await mkdir(snap,{recursive:true});await mkdir(folder,{recursive:true})
const start=Date.now()
const files=[]
let browser,page,errs=[]
async function launch(){
 browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--autoplay-policy=no-user-gesture-required','--disable-gpu-watchdog']})
 page=await browser.newPage({viewport:{width:1280,height:720},offline:true})
 page.on('pageerror',e=>{console.error(e);errs.push(e.message)})
 page.on('console',m=>{if(['error','warning'].includes(m.type()))console.warn(m.text().slice(0,400))})
 await page.goto(pathToFileURL(resolve('dist/fpv.html')).href+'?render')
 await page.waitForFunction(()=>window.flight||window.launchError,null,{timeout:100000})
 console.log(await page.evaluate(({width,height})=>{
  if(window.launchError)throw Error(window.launchError)
  window.flight.resize(width,height)
  return window.flight.device
 },{width,height}))
}
async function snapshots(){
 const times=process.env.FPV_STILLS?process.env.FPV_STILLS.split(',').map(Number):mode==='scout'?Array.from({length:60},(_,i)=>i*2):[2,14.54,21,25.75,32,39,44,55,62,66,79,86,89,90.5,95,99.8,107,116]
 for(const t of times){
   const pic=await page.evaluate(({t,fps,preview})=>{
    const {canvas,draw}=window.flight
    draw(t,fps)
    return canvas.toDataURL(preview?'image/jpeg':'image/png',.94).split(',')[1]
   },{t,fps,preview})
   await writeFile(snap+'/'+String(Math.round(t*100)).padStart(5,'0')+(preview?'.jpg':'.png'),Buffer.from(pic,'base64'))
 }
 console.log('Screenshots',times.length)
}
// Recreate encoder on every closed GOP segment so that a new process may
// resume exactly on the first missing frame. No timestamps from wall time.
async function encode({first,end,width,height,fps,hardwareAcceleration}){
 const {canvas,draw}=window.flight
 const w=width
 const config={codec:w===3840?'avc1.640034':'avc1.64002a',width,height,bitrate:w===3840?99000000:w===1920?36000000:13000000,framerate:fps,latencyMode:'quality',avc:{format:'annexb'},hardwareAcceleration}
 const chunks=[],stamps=[]
 let error=null
 const enc=new VideoEncoder({output:c=>{const part=new Uint8Array(c.byteLength);c.copyTo(part);chunks.push(part);stamps.push(c.timestamp)},error:e=>{error=e}})
 enc.configure(config)
 const tick=i=>Math.round(i*1000000/fps)
 for(let i=first;i<end;i++){
   draw(i/fps,fps)
   const frame=new VideoFrame(canvas,{timestamp:tick(i),duration:tick(i+1)-tick(i)})
   enc.encode(frame,{keyFrame:i===first});frame.close()
   if(enc.encodeQueueSize>5)await new Promise(done=>{enc.ondequeue=done;setTimeout(done,32)})
   if(error)throw error
 }
 await enc.flush();enc.close()
 if(error)throw error
 if(chunks.length!==end-first||stamps.some((s,i)=>s!==tick(i+first)))throw Error('AVC frame count or order mismatch '+JSON.stringify(stamps.slice(0,12))+' '+chunks.length)
 const url=await new Promise((ok,fail)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=fail;r.readAsDataURL(new Blob(chunks))})
 return url.split(',')[1]
}
try{
 await launch()
 if(['scout','still'].includes(mode)){await snapshots()}else{
 let pref=process.env.FPV_CODEC||'prefer-hardware'
 for(let first=0;first<N;first+=step){
   const end=Math.min(first+step,N),file=folder+'/'+String(first).padStart(5,'0')+'.h264'
   files.push(file)
   if(existsSync(file)&&(await stat(file)).size>4096)continue
   const before=Date.now()
   let data
   for(let attempt=0;attempt<2;attempt++){
    try{
     data=await page.evaluate(encode,{first,end,width,height,fps,hardwareAcceleration:pref})
     break
    }catch(e){
     console.log('Encoder',pref,e.message.slice(0,260))
     if(attempt)throw e
     pref='prefer-software'
    }
   }
   if(errs.length)throw Error(JSON.stringify(errs))
   const bytes=Buffer.from(data,'base64')
   if(bytes.readUInt32BE(0)!==1)throw Error('Invalid Annex B segment')
   await writeFile(file+'.part',bytes);await rename(file+'.part',file)
   const progress={hash,mode,width,height,fps,through:end,N,encoder:pref,segmentFPS:+((end-first)*1000/(Date.now()-before)).toFixed(2),elapsed:+((Date.now()-start)/1000).toFixed(1)}
   console.log(JSON.stringify(progress));await writeFile(work+'/progress-'+mode+'.json',JSON.stringify(progress))
 }
 }
}finally{await browser?.close()}
if(files.length){
 const raw=folder+'/complete.264'
 const dst=createWriteStream(raw)
 for(const f of files)await new Promise((ok,fail)=>createReadStream(f).on('end',ok).on('error',fail).pipe(dst,{end:false}))
 await new Promise(ok=>dst.end(ok))
 runFF(['-r',String(fps),'-f','h264','-i',raw,...(existsSync(meta.source)?['-i',meta.source,'-map','0:v:0','-map','1:a:0','-t',String(N/fps)]:['-map','0:v:0']),'-c:v','copy','-video_track_timescale','60000','-c:a','aac','-filter:a','volume=-1.5dB','-ar','48000','-b:a','320k','-metadata','title=暮色飞行 · 中国地质大学（武汉）未来城校区','-metadata','comment=Three.js FPV','-movflags','+faststart',folder+'/'+base])
 await copyFile(folder+'/'+base,output+'/'+base)
 console.log('Completed',base,(await stat(output+'/'+base)).size)
}
