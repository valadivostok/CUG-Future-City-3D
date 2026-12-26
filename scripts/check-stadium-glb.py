"""Independent check of the exported triangles using NumPy, in model metres."""
import json,struct,numpy as np
from pathlib import Path
p=Path('dist/CUG-Future-City.glb')
with p.open('rb') as f:
 magic,version,size,n,tag=struct.unpack('<4sIIII',f.read(20))
 assert magic==b'glTF' and size==p.stat().st_size and version==2
 g=json.loads(f.read(n));m,tag=struct.unpack('<II',f.read(8));blob=f.read(m)
assert not any('uri' in k for k in g['buffers']+g['images'])
def read(i):
 a=g['accessors'][i];v=g['bufferViews'][a['bufferView']]
 t={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']]
 n={'SCALAR':1,'VEC3':3}[a['type']]
 return np.ndarray((a['count'],n),t,blob,v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',n*np.dtype(t).itemsize),np.dtype(t).itemsize))
parts=[]
def visit(i,parent):
 n=g['nodes'][i];a=parent@np.array(n.get('matrix',np.eye(4))).reshape(4,4).T
 if 'mesh' in n:
  for prim in g['meshes'][n['mesh']]['primitives']:
   xyz=read(prim['attributes']['POSITION'])@a[:3,:3].T+a[:3,3]
   assert np.isfinite(xyz).all()
   if xyz[:,0].max()<199 or xyz[:,2].min()>-159:continue
   idx=read(prim['indices']).reshape(-1,3) if 'indices' in prim else np.arange(len(xyz)).reshape(-1,3)
   tri=xyz[idx]
   parts.append(tri[(tri[:,:,0].max(1)>199)&(tri[:,:,2].min(1)<-159)&(tri[:,:,1].min(1)<.35)])
 for kid in n.get('children',[]):visit(kid,a)
for i in g['scenes'][g.get('scene',0)]['nodes']:visit(i,np.eye(4))
tri=np.concatenate(parts)
lo=tri.min(1);hi=tri.max(1)
def highest(x,z,underNet=False):
 subset=tri[(lo[:,0]<=x)&(hi[:,0]>=x)&(lo[:,2]<=z)&(hi[:,2]>=z)]
 best=-100.
 for a,b,c in subset:
  u,v=b-a,c-a
  d=u[0]*v[2]-v[0]*u[2]
  if abs(d)<1e-9:continue
  t=((x-a[0])*v[2]-(z-a[2])*v[0])/d
  r=((z-a[2])*u[0]-(x-a[0])*u[2])/d
  if min(t,r,1-t-r)<-1e-7:continue
  y=a[1]+t*u[1]+r*v[1]
  if underNet and y> -3.59:
   # Verify the true height of the sloping net rather than assuming it is grass.
   expected=-3.6+1.2425-(abs(z+252)-43.5-1.215)*2.395/.93
   assert abs(y-expected)<.001
   continue
  if y<=.35:best=max(best,y)
 return float(best)
samples=[]
def test(name,x,z,expected):
 net=abs(x-263.5)<3.66 and 44.25<abs(z+252)<45.18
 y=highest(x,z,net)
 samples.append(dict(part=name,x=x,z=z,expected=expected,actual=y,difference=abs(y-expected)))
for z in [-299.6,-277.8,-263.4,-240.6,-226.2,-204.4]:
 for i in range(24):test('west',213.4+.3*(i+.5),z,-i*.15)
for x in [237,289]:
 for i in range(18):test('south',x,-174.2-.26*(i+.5),-i*.20)
for z in [-304,-275,-258,-235,-209]:
 test('west cap',213.65,z,0);test('west lane',208,z,0)
for x in [226,244,251,272,293]:
 test('south cap',x,-174.6,0);test('gym lane',x,-169,0)
for x in [214,216,218,219]:test('podium',x,-253.6,0)
for x in np.arange(223,305,3.47):
 for z in np.arange(-321,-182,3.47):test('field',float(x),float(z),-3.60)
bad=[k for k in samples if k['difference']>.002]
result={'count':len(samples),'errors':bad,'maxError':max(k['difference'] for k in samples),'embeddedImages':len(g['images'])}
print(result['count'],len(bad),result['maxError'],bad[:5])
out=Path('work/reviews/combined');out.mkdir(exist_ok=True,parents=True)
(out/'glb-levels.json').write_text(json.dumps(result,indent=2))
assert not bad
