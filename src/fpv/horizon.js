// A distant, non-surveyed tree belt for the high oblique shots only.
// The original architecture, sky, light, on-campus vegetation and terrain are kept.
import * as T from 'three'
export function horizon(scene){
 let state=732199
 const r=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 // The web tour fades its surrounding ridges to sky colour at orbit altitude.
 // Retain the profile but match its haze to the terrain behind the campus.
 for(const m of scene.children){
  if(m.material?.vertexShader?.includes('varying vec3 hue')){
   m.geometry.computeVertexNormals()
   m.material=new T.MeshLambertMaterial({color:0x526344,side:T.DoubleSide})
  }
 }
 const noise=Array.from({length:65536},r)
 const n=(x,z)=>{
  const a=Math.floor(x),b=Math.floor(z),u=x-a,v=z-b
  const k=(i,j)=>noise[(i&255)+((j&255)<<8)]
  return (1-v)*((1-u)*k(a,b)+u*k(a+1,b))+v*((1-u)*k(a,b+1)+u*k(a+1,b+1))
 }
 const geo=new T.PlaneGeometry(3200,3200,300,300)
 geo.rotateX(-Math.PI/2);geo.translate(0,0,-72)
 const pos=geo.attributes.position,C=[]
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i),d=Math.hypot(x,z+72)
  const grain=n(x/96,z/96)*.6+n(z/38,x/38)*.22+n(x/17,z/17)*.18
  const falloff=T.MathUtils.smoothstep(d,685,1120)
  const h=-.67+falloff*(11+72*grain)-4.27*(1-T.MathUtils.smoothstep(Math.max(Math.abs(x)-318,Math.abs(z+90)-246),0,37))
  pos.setY(i,h)
  const shade=.52+grain*.84
  C.push(.132*shade,.205*shade,.094*shade)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(C,3))
 geo.computeVertexNormals()
 const ground=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true}))
 ground.receiveShadow=true;scene.add(ground)
 const count=8200,forest=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshLambertMaterial(),count)
 const ob=new T.Object3D(),col=new T.Color()
 for(let i=0;i<count;i++){
  let x,z,d
  do{
   x=r()*1550-775;z=r()*1350-775;d=Math.hypot(x,z+72)
  }while((Math.abs(x)<367&&z> -378&&z<211)||d>750||n(x*.012,z*.012)<.28)
  const s=3.7+6.2*r()
  ob.position.set(x,s*.35-.75,z);ob.scale.set(s*1.16,s*.85,s)
  ob.rotation.set(.43*r(),6*r(),.25*r());ob.updateMatrix()
  forest.setMatrixAt(i,ob.matrix);forest.setColorAt(i,col.setHSL(.18+.13*r(),.17+.16*r(),.156+.144*r()))
 }
 scene.add(forest)
}
