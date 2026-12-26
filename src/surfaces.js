import * as T from 'three'

// All relief is synthesized from this project's own cladding layouts.
// Tangent textures use linear data. No photographs are sampled.
function linearTile(canvas){
  const tex=new T.CanvasTexture(canvas)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.anisotropy=4
  tex.colorSpace=T.NoColorSpace
  return tex
}
function tile(w,h){
  const el=document.createElement('canvas')
  el.width=w;el.height=h
  return el.getContext('2d',{willReadFrequently:true})
}
// The same pixel contains occlusion in R and roughness in G. A pane and
// its neighbouring stone can thus share a draw call without sharing a BRDF.
export function wallMask(){
  const m=tile(512,384)
  m.fillStyle='#ffd400';m.fillRect(0,0,512,384)
  return {map:linearTile(m.canvas),pane(ctx,x,y,w,h){
    const mt=ctx.getTransform()
    m.setTransform(.5,0,0,.5,.5*mt.e,.5*mt.f)
    m.fillStyle='#bd8600';m.fillRect(x-2,y-2,w+4,h+4)
    m.fillStyle='#f03500';m.fillRect(x,y,w-1,h)
    m.fillStyle='#cc4500';m.fillRect(x,y,w,h*.074)
    m.fillStyle='#cc7100';m.fillRect(x,y+h*.30,w,2.3)
  }}
}
export function relief(source,power=.61){
  const w=Math.min(512,source.width),h=Math.round(w*source.height/source.width)
  const ctx=tile(w,h)
  ctx.drawImage(source,0,0,w,h)
  const raw=ctx.getImageData(0,0,w,h).data,out=ctx.createImageData(w,h)
  const height=(x,y)=>raw[4*((y+h)%h*w+(x+w)%w)+1]/255
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const dx=power*(height(x-1,y)-height(x+1,y))
    const dy=power*(height(x,y+1)-height(x,y-1))
    const k=127/Math.hypot(dx,dy,1),j=(y*w+x)*4
    out.data[j]=128+dx*k;out.data[j+1]=128+dy*k;out.data[j+2]=128+k;out.data[j+3]=255
  }
  ctx.putImageData(out,0,0)
  return linearTile(ctx.canvas)
}
export function facadeMaterial(map,mask,style){
  const clad=style==='ashlar'||style==='terracotta',glass=style==='glass'||style==='entry'
  const mat=new T.MeshStandardMaterial({
    map,roughness:clad?(style==='ashlar'?.86:.69):1,
    normalMap:clad?relief(map.image,1.4):null,
    aoMap:clad?null:mask,roughnessMap:clad?null:mask,
    aoMapIntensity:.76,metalness:glass?.063:0,envMapIntensity:glass?1.33:.83,
    emissiveMap:map,emissive:glass?0x414c51:0x1e2227
  })
  if(clad)mask.dispose()
  mat.name='外墙 · '+style
  return mat
}
// Shared tile of aggregate and short fibres. No screen-space noise. Mip
// filtering removes the high frequencies before they can shimmer in flight.
export function groundSurface(map){
  const c=tile(256,256),img=c.createImageData(256,256)
  let n=37
  const sample=()=>((n=Math.imul(1664525,n)+1013904223>>>0)>>>0)/4294967296
  for(let i=0;i<img.data.length;i+=4){
    const x=sample()-.5,y=sample()-.5
    img.data[i]=128+58*x;img.data[i+1]=128+58*y
    img.data[i+2]=255-12*(x*x+y*y);img.data[i+3]=255
  }
  c.putImageData(img,0,0)
  const detail=linearTile(c.canvas)
  detail.repeat.set(200,150)
  const m=new T.MeshStandardMaterial({map,roughness:.91,normalMap:detail,normalScale:new T.Vector2(.41,.41)})
  m.name='校园地表 · 沥青、步道与草地'
  return m
}
