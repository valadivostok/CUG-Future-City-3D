"""Decode the whole deliverable, compare muxed samples to source and inspect frame cadence."""
from pathlib import Path
import os,json,subprocess,sys,re,shutil
import numpy as np
from scipy import signal
root=Path(__file__).resolve().parents[2]
os.chdir(root)
out=root/'output/fpv'
meta=json.loads((out/'music_analysis.json').read_text(encoding='utf8'))
label=sys.argv[1] if len(sys.argv)>1 else 'Preview'
fps=30 if label=='Preview' else 60
video=out/('CUG_Future_City_FPV_'+label+'.mp4')
ff=os.environ.get('FFMPEG') or shutil.which('ffmpeg') or str(Path.home()/'Documents/Codex/2026-12-19/new-chat/work/aerial-ffmpeg/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe')
def audio(src):
 cmd=[ff,'-v','error','-xerror','-i',str(src),'-vn','-ac','1','-ar','12000','-f','f32le','-']
 return np.frombuffer(subprocess.check_output(cmd),'<f4')
a=audio(meta['source']);m=audio(video)
lag=[];corr=[]
for t in [0,35,69,100,113]:
 i=t*12000;x=a[i:i+60000];y=m[i:i+60000]
 v=signal.correlate(y,x,mode='full',method='fft');k=int(v.argmax())
 lag.append((k+1-len(x))/12);corr.append(round(float(v[k]/np.linalg.norm(x)/np.linalg.norm(y)),6))
cmd=[ff,'-hide_banner','-xerror','-i',str(video),'-an','-vf','scale=160:90:flags=fast_bilinear,format=gray','-fps_mode','passthrough','-f','rawvideo','-']
proc=subprocess.Popen(cmd,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
buf,log=proc.communicate()
if proc.returncode:raise RuntimeError(log.decode('utf8',errors='replace')[-900:])
info=log.decode('utf8',errors='replace')
streams=[s.strip() for s in info.splitlines() if 'Stream #' in s and 'Input' not in s and '->' not in s][:2]
frames=np.frombuffer(buf,dtype=np.uint8).reshape((-1,90*160))
luma=frames.mean(axis=1)
delta=np.array([np.abs(b.astype('int16')-a).mean() for a,b in zip(frames[:-1],frames[1:])])
report={'file':video.name,'streams':streams,'fps':fps,'nFrames':len(frames),'expected':round(fps*meta['duration']),'duration_s':len(frames)/fps,'music_s':meta['duration'],'audioSamplesDuration_s':len(m)/12000,'audioLag_ms':lag,'musicCorrelation':corr,'minMaxMeanLuma':[luma.min(),luma.max()],'black':int((luma<5).sum()),'flat':int((frames.std(axis=1)<1.3).sum()),'identicalFramePairs':int((delta==0).sum()),'meanAbsoluteFrameDifference':np.percentile(delta,[0,5,50,95,100]).tolist(),'largestChangeTime':float(np.argmax(delta)/fps)}
print(json.dumps(report,ensure_ascii=False,indent=1))
(out/('verify_'+label+'.json')).write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8')
assert len(frames)==report['expected'] and not report['black'] and not report['flat']
assert all(abs(t)<4 for t in lag) and min(corr)>.97
assert 'h264' in streams[0] and 'aac' in streams[1] and '48000' in streams[1]
assert {30:'1280x720',60:'3840x2160' if label=='4K' else '1920x1080'}[fps] in streams[0]
