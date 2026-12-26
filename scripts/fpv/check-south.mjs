import {chromium} from 'playwright-core'
import {writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {sw} from '../../src/southwest.js'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',headless:true})
try{
 const p=await browser.newPage({viewport:{width:1200,height:750},offline:true})
 p.on('pageerror',e=>console.error(e))
 await p.goto(pathToFileURL(resolve('dist/index.html')).href+'?check')
 await p.waitForFunction(()=>window.inspectCampus!==undefined)
 const result=await p.evaluate(points=>({invalid:campusCheck().invalid,blocked:groundSamples(points).filter(p=>!p.passable),stops:campusStops()}),Array.from({length:192},(_,i)=>sw(0,i*.5+2)))
 const {invalid,blocked,stops}=result
 console.log({invalid,blocked:blocked.slice(0,5),n:stops.length})
 const capture=async (path,eye,at)=>{
  const data=await p.evaluate(([a,b])=>inspectCampus(a,b).jpeg,[eye,at])
  await writeFile(path,Buffer.from(data.split(',')[1],'base64'))
 }
 await capture('work/fpv/southwest.jpg',[-208,81,173],[-229,5,45])
 await capture('work/fpv/entry.jpg',[-227,8,118],[-205,4,76])
 if(process.argv.includes('--thumbnails')){
  await p.setViewportSize({width:360,height:240})
  await p.waitForFunction(()=>innerWidth===360)
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
  for(const [name,key] of Object.entries({'汇萃园':'second','至德苑':'de','至仁苑':'ren','至礼苑':'li2','至诚苑':'cheng','至真苑':'zhen','南门':'south'})){
    const {eye,at}=stops.find(x=>x.name===name)
    await capture('photos/model-'+key+'.jpg',eye,at)
  }
 }
 assert.deepEqual(invalid,[]);assert.deepEqual(blocked,[])
 await p.keyboard.press('m')
 for(const [q,name] of [['地理与信息工程学院','崇义楼'],['计算机与智能学院','崇智楼'],['环境学院','崇善楼'],['学生二食堂','汇萃园'],['荟萃苑','汇萃园'],['四组团','至德苑'],['南门','南门']]){
   await p.locator('#searchPlace').fill(q)
   assert((await p.locator('#results').innerText()).includes(name),q)
 }
 console.log('Search and gate verified')
}finally{await browser.close()}
