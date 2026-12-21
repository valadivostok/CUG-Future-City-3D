import './build.mjs'
import {createServer} from 'node:http'
import {createReadStream,existsSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
const port=Number(process.env.PORT)||5186
createServer(async (req,res)=>{
  const path=req.url.split('?')[0]
  if(path==='/output/fpv/CUG_Future_City_FPV_4K.mp4'&&existsSync('.'+path)){
    res.writeHead(200,{'Content-Type':'video/mp4','Content-Disposition':'attachment; filename="CUG_Future_City_FPV_4K.mp4"'})
    return createReadStream('.'+path).pipe(res)
  }
  if(!['/','/index.html','/fpv.html'].includes(path))return res.writeHead(404).end()
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
  res.end(await readFile(path==='/fpv.html'?'dist/fpv.html':'dist/index.html'))
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'))
