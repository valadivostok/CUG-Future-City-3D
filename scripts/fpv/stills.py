"""Generate delivery-quality stills directly from the locked 4K master."""
from pathlib import Path
import subprocess, os, shutil
root=Path(__file__).resolve().parents[2]
output=root/'output/fpv'
ff=os.getenv('FFMPEG') or shutil.which('ffmpeg') or str(Path.home()/'Documents/Codex/2026-12-19/new-chat/work/aerial-ffmpeg/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe')
times=[2,14.45,21.4,25.72,26.23,31.74,39.15,44.2,54.7,61.75,65.25,69,79.65,85.9,89.0,90.42,91.9,95.6,99.74,107.55,116]
out=output/'screenshots'
out.mkdir(parents=True,exist_ok=True)
for i,t in enumerate(times,1):
    path=out/f'{i:02d}_{t:06.2f}s.jpg'
    subprocess.run([ff,'-nostdin','-loglevel','error','-y','-ss',str(t),'-i',str(output/'CUG_Future_City_FPV_4K.mp4'),'-frames:v','1','-q:v','2',str(path)],check=True)
    assert path.stat().st_size>50000
print(len(times),'4K stills')
