import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',headless:true})
try{
 const p=await b.newPage({offline:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(pathToFileURL(resolve('dist/fpv.html')).href)
 const ui=id=>p.locator('[data-id="'+id+'"]')
 await ui('start').click()
 await p.waitForFunction(()=>Number(document.querySelector('[data-id=seek]').value)>1)
 await ui('play').click()
 const t=await ui('seek').inputValue()
 await p.waitForTimeout(350)
 assert.equal(await ui('seek').inputValue(),t)
 assert(await ui('sound').isHidden())
 assert.deepEqual(errors,[])
 console.log('Silent playback and pause passed')
}finally{await b.close()}
