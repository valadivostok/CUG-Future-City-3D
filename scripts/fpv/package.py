"""Collect offline FPV source, camera checks and model manifests."""
from pathlib import Path
import os,json,hashlib,zipfile,shutil
import numpy as np
from scipy.spatial.transform import Rotation
root=Path(__file__).resolve().parents[2]
os.chdir(root)
out=Path('output/fpv')
def read(path):return json.loads(path.read_text(encoding='utf-8-sig'))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def manifest(folder,files):
 (folder/'SHA256SUMS.txt').write_text(''.join(sha(p)+'  '+p.relative_to(folder).as_posix()+'\n' for p in files),encoding='utf8')
for fname in ['clearance.json','ui-check.json','movement.json','southwest.jpg']:
 shutil.copyfile(Path('work/fpv')/fname,out/fname)
path=read(out/'flight_path.json')
frames=path['frames']
xyz=np.array([f['p'] for f in frames])
rot=Rotation.from_quat([f['q'] for f in frames])
degrees=np.rad2deg((rot[1:]*rot[:-1].inv()).magnitude())
distance=np.linalg.norm(np.diff(xyz,axis=0),axis=1)
assert np.max(degrees)<1.1 and distance.min()>0
assert read(out/'clearance.json')['contactSegments']==0
assert read(out/'gallery.json')['passed']
song=read(out/'music_analysis.json')
assert sha(Path(song['source']))==song['sha256']
labels=read(out/'locations.json')['cues']
shown=[n for c in labels for n in [c['name'],c.get('also')] if n]
assert set('北大门 明德广场 公共教学楼 崇义楼 主运动场 体育馆 至礼苑 南门 汇萃园 至德苑 镜湖 图书馆'.split()).issubset(shown)
assert len(shown)==len(set(shown))
report=dict(metres=round(distance.sum(),2),maxStepDegrees=round(degrees.max(),5),maxStepMetres=round(distance.max(),5),samples=len(frames),labels=shown,modelSha256=sha(Path('dist/CUG-Future-City.glb')),musicSha256=song['sha256'])
(out/'flight_check.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
print(report)
archive=out/'FPV_source.zip'
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=7) as z:
 for folder in ['src','scripts','photos']:
  for f in sorted(Path(folder).rglob('*')):
   if f.is_file() and '__pycache__' not in f.parts:z.write(f)
 for f in ['package.json','package-lock.json','THIRD-PARTY.txt','output/fpv/README.md','output/fpv/music_analysis.json','output/fpv/flight_path.json','output/fpv/timeline.json','output/fpv/locations.json']:z.write(f)
with zipfile.ZipFile(archive) as z:assert not z.testzip()
manifest(Path('dist'),sorted(p for p in Path('dist').glob('*') if p.is_file() and p.name!='SHA256SUMS.txt'))
manifest(out,sorted(p for p in out.rglob('*') if p.is_file() and p.name!='SHA256SUMS.txt'))
