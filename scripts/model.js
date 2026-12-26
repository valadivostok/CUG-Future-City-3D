// This entry point runs only during export. The tour keeps its faster instanced meshes.
import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {scene,flush} from '../src/world.js'
import {landscape,sports,finishGround,lake} from '../src/ground.js'
import {makeBuildings} from '../src/buildings.js'
import {library} from '../src/library.js'
import {makeGate} from '../src/gate.js'

// Bake matrices and linear colours so importers do not need instancing extensions.
function bake(batch){
  const src=batch.geometry,coord=src.attributes.position,norm=src.attributes.normal
  const n=coord.count,N=n*batch.count,stride=src.index?.count||n
  const uv=batch.material.map?new Float32Array(N*2):null
  const pos=new Float32Array(N*3),normal=new Float32Array(N*3),colors=new Uint8Array(N*3)
  const idx=src.index?new (N>65535?Uint32Array:Uint16Array)(stride*batch.count):null
  const rotation=new T.Matrix3(),matrix=new T.Matrix4(),v=new T.Vector3(),tone=new T.Color()
  for(let k=0;k<batch.count;k++){
    if(uv)uv.set(src.attributes.uv.array,k*n*2)
    batch.getMatrixAt(k,matrix)
    // A batch may share one material colour rather than per-instance colours.
    if(batch.instanceColor)batch.getColorAt(k,tone)
    else tone.setRGB(1,1,1)
    if(batch.material.color)tone.multiply(batch.material.color)
    rotation.getNormalMatrix(matrix)
    const repeat=batch.material.userData.sheetWidth
    if(uv&&repeat){
      const dim=new T.Vector3().setFromMatrixScale(matrix),offset=T.MathUtils.euclideanModulo(matrix.elements[13]*.79,1)
      for(let i=0;i<n;i++){
        const j=2*(k*n+i)
        uv[j]=offset+uv[j]*(Math.abs(norm.getX(i))>.5?dim.z:dim.x)/repeat
        if(Math.abs(norm.getY(i))>.5)uv[j+1]*=Math.max(1,Math.floor(dim.z/.67))
      }
    }
    const rgb=tone.toArray()
    for(let i=0;i<n;i++){
      const j=(k*n+i)*3
      v.fromBufferAttribute(coord,i).applyMatrix4(matrix).toArray(pos,j)
      v.fromBufferAttribute(norm,i).applyNormalMatrix(rotation).toArray(normal,j)
      for(let c=0;c<3;c++){
        const shade=src.attributes.color?.array[i*3+c]??1
        colors[j+c]=Math.round(255*T.MathUtils.clamp(rgb[c]*shade,0,1))
      }
    }
    if(idx)for(let i=0;i<stride;i++)idx[k*stride+i]=src.index.array[i]+k*n
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.BufferAttribute(pos,3))
  geom.setAttribute('normal',new T.BufferAttribute(normal,3))
  geom.setAttribute('color',new T.BufferAttribute(colors,3,true))
  if(uv)geom.setAttribute('uv',new T.BufferAttribute(uv,2))
  if(idx)geom.setIndex(new T.BufferAttribute(idx,1))
  const m=batch.material
  return new T.Mesh(geom,new T.MeshStandardMaterial({vertexColors:true,roughness:m.roughness??.85,metalness:m.metalness??0,map:m.map,side:m.side,alphaTest:m.alphaTest}))
}

window.exportCampus=async()=>{
  const campus=new T.Group()
  campus.name='中国地质大学（武汉）未来城校区'
  async function group(name,build){
    await build();flush()
    const g=new T.Group()
    g.name=name
    for(const m of [...scene.children]){
      scene.remove(m)
      if(m.isInstancedMesh){
        g.add(bake(m))
      }else if(m.isGroup){
        g.add(m)
      }else{
        const mat=m.material
        if(!mat.transparent&&mat.map?.image.width>1500)mat.map.userData.mimeType='image/jpeg'
        if(!mat.isMeshStandardMaterial)m.material=new T.MeshStandardMaterial({color:mat.color,map:mat.map,vertexColors:!!mat.vertexColors,transparent:mat.transparent,opacity:mat.opacity,side:mat.side,roughness:.86,alphaTest:mat.alphaTest||(mat.transparent?.15:0)})
        g.add(m)
      }
    }
    campus.add(g)
  }
  await group('校园景观与运动场',()=>{landscape();sports()})
  await group('教学科研、生活及体育建筑',makeBuildings)
  await group('图书馆、至善桥与湖岸',library)
  await group('北大门与明德广场',makeGate)
  await group('地面与植被',()=>finishGround(false))
  const water=new T.Mesh(new T.ShapeGeometry(new T.Shape(lake.map(([x,z])=>new T.Vector2(x,-z)))),new T.MeshStandardMaterial({color:'#4d7867',roughness:.21}))
  water.name='镜湖';water.rotation.x=-Math.PI/2;water.position.y=.065
  campus.add(water)
  const bytes=await new GLTFExporter().parseAsync(campus,{binary:true,trs:false})
  const {scene:check}=await new GLTFLoader().parseAsync(bytes,'')
  const size=new T.Box3().setFromObject(check).getSize(new T.Vector3()).toArray()
  let triangles=0,meshes=0
  check.traverse(o=>{if(o.isMesh){triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;meshes++}})
  if(!size.every(Number.isFinite)||size[0]>900||size[1]<49||size[2]<500||triangles<300000)throw Error('Unexpected model dimensions '+size)
  window.saveData=new Uint8Array(bytes)
  return {size,triangles,meshes,length:bytes.byteLength}
}
window.chunk=(offset,count)=>{
  const data=window.saveData.subarray(offset,offset+count)
  let s=''
  for(let i=0;i<data.length;i+=16384)s+=String.fromCharCode(...data.subarray(i,i+16384))
  return btoa(s)
}
