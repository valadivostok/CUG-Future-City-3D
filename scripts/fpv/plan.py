"""Generate a continuous, twice-differentiable position track and a banked camera rig.
Run from project root after music.py. Coordinates match the live Three.js scene.
"""
from pathlib import Path
import numpy as np,json
from scipy.interpolate import CubicSpline,PchipInterpolator
from scipy.ndimage import gaussian_filter1d
from scipy.spatial.transform import Rotation
out=Path('output/fpv')
work=Path('work/fpv');work.mkdir(exist_ok=True,parents=True)
song=json.loads((out/'music_analysis.json').read_text(encoding='utf8'))
duration=song['duration'];dt=song['beat_interval'];origin=song['first_beat']
def time(b):return min(duration,max(0,origin+b*dt))
# Positions keyed on musical beats, not sampling ticks.
# Beat, world x/y/z, heading from north, pitch. Look across each arc.
keys=[
[0,-159,285,-528,158,-36],[8,-110,250,-502,164,-36],[16,-39,154,-462,172,-35],[22,-4,54,-403,178,-28],[26,1,9,-351,181,-7],[28,0,3.9,-319,180,2],
[32,-3,4,-253,184,3],[35,-5,8,-208,178,1],[38,-9,8,-176,146,1],[40,-12,5,-159,91,-3],[42,-10,7,-147,46,-15],[44,0,6,-146,43,-12],[46,12,3,-156,75,1],[48,23,2.32,-160,90,6],[50,37,2.32,-160,90,4],[52,55,4,-160,90,3],
[54,79,11,-159,78,-5],[56,101,24,-168,28,-15],[59,107,36,-201,310,-24],[62,85,39,-233,230,-28],[64,63,37,-242,185,-26],[66,54,34,-235,126,-16],[68,64,30,-226,80,-9],
[71,100,14,-238,51,4],[74,137,7.5,-246,19,11],[76,162,10,-255,325,8],[79,179,25,-284,275,-12],[82,170,42,-319,221,-31],[85,133,49,-333,174,-36],[88,111,45,-306,115,-42],[91,144,42,-277,64,-33],[94,194,32,-267,70,-24],
[97,234,17,-288,60,-14],[100,262,5,-309,98,-4],[102,285,1,-299,148,1],[105,300,-1,-259,196,4],[108,298,1,-215,228,1],[111,273,13,-185,292,-16],[114,230,39,-189,351,-33],[117,204,49,-164,49,-36],
[120,205,28,-123,91,-12],[123,226,13,-91,50,2],[126,271,16,-83,357,-7],[129,316,32,-102,302,-22],[132,322,56,-139,267,-34],[135,291,72,-127,223,-46],[138,253,74,-70,199,-35],
[142,191,60,17,208,-30],[145,162,34,80,194,-19],[147,148,19,109,244,-6],[150,115,12,111,270,5],[153,74,6,115,275,7],[156,35,9,114,283,0],[159,-6,34,106,285,-23],[162,-60,50,107,270,-31],[165,-115,53,109,279,-25],[168,-159,50,101,289,-32],[170,-176,46,76,309,-33],[172,-165,39,37,364,-26],
[175,-121,18,-9,53,-16],[178,-88,3.9,-24,54,1],[181,-65,3.2,-48,52,4],[183,-50,6,-62,86,1],[185,-27,11,-65,141,6],[188,0,15,-45,177,10],[191,28,28,-40,215,-3],[194,57,51,-19,253,-24],[197,64,62,24,292,-31],[200,31,55,64,334,-25],[203,-18,44,75,375,-13],[206,-58,32,43,412,-7],[208,-74,45,6,444,-14],[212,-106,111,-26,445,-37],[216,-190,216,-17,431,-47],[220,-291,291,25,428,-46],[224,-345,312,45,429,-45]]
path=[k[:4] for k in keys]
azimuth=np.rad2deg(np.unwrap(np.deg2rad([k[4] for k in keys])))
aim=[[k[0],az,k[5],1.] for k,az in zip(keys,azimuth)]
chapters=[
 (0,'暮色 · 未来城','俯瞰校园'),(20,'北大门','迎着校名石俯冲入校'),(34,'明德广场','从西侧绕向雕像南侧'),(45,'公共教学楼','穿越连廊下方开放柱廊，环飞教学楼群'),(68,'崇义楼','正面进近，沿东翼爬升，回望学院'),(94,'主运动场','沿弯道转入直道，抬升回望看台'),(118,'体育馆','近掠南立面，环绕东侧'),(140,'学生宿舍','楼间穿行，高空回望生活区'),(165,'南门与汇萃园','转向西南生活区，俯看二食堂与门楼'),(174,'镜湖','沿西岸贴水飞行'),(185,'图书馆','正面进近，绕过东翼和南面'),(208,'尾声 · 暮色升空','拉远回望校园')]

def dump(p,data,pretty=False):p.write_text(json.dumps(data,ensure_ascii=False,allow_nan=False,indent=2 if pretty else None,separators=None if pretty else (',',':')),encoding='utf8')
timeline=[dict(beat=b,start=round(time(b) if b else 0,6),end=round(time(chapters[i+1][0]) if i+1<len(chapters) else duration,6),name=n,movement=m) for i,(b,n,m) in enumerate(chapters)]
dump(out/'timeline.json',dict(duration=duration,bpm=song['bpm'],lighting='黄昏',chapters=timeline),True)
fps=60;t=np.arange(round(duration*fps)+1)/fps;b=(t-origin)/dt
def smooth(x,s):return gaussian_filter1d(x,s*fps,axis=0,mode='nearest')
def derivative(x):return np.gradient(x,axis=0)*fps
K=np.array(path)
curve=CubicSpline(K[:,0],K[:,1:],bc_type=((1,[2.4,-1.95,2.1]),(1,[-.2,.04,0.])))
p=curve(b);v=derivative(p);a=derivative(v)
speed=np.linalg.norm(v,axis=1);vh=np.hypot(v[:,0],v[:,2])
# Anticipate bends and attenuate vertical acceleration so the world stays in view.
fwd=curve(b+.97)-curve(b-.23)
yaw=np.unwrap(np.arctan2(fwd[:,0],-fwd[:,2]))
pitch=np.arctan2(fwd[:,1],np.hypot(fwd[:,0],fwd[:,2]))*.54+.045
A=np.array(aim);az,el,w=PchipInterpolator(A[:,0],A[:,1:])(b).T
angle=lambda r:np.arctan2(np.sin(r),np.cos(r))
yaw=smooth(np.unwrap(yaw+w*angle(np.deg2rad(az)-yaw)),.43)
pitch=smooth((1-w)*pitch+w*np.deg2rad(el),.26)
acc=(-v[:,2]*a[:,0]+v[:,0]*a[:,2])/np.maximum(vh,1)
bank=smooth(-.44*np.tanh(smooth(acc,.27)/13.)*(1-.42*w),.25)
bank+=np.deg2rad(.45)*np.sin(t*1.3)*np.minimum(speed/13,1)
wide=PchipInterpolator([0,8,20,88,94,100,108,116,124,195,208,216,224],[64,59,47,49,56,62,61,59,48,49,62,68,73])(b)
fov=smooth(np.maximum(wide,51+np.clip((speed-7)*.74,0,14)+np.clip((14-p[:,1])*.42,0,6.3)-4*w),.81)
q=Rotation.from_euler('YXZ',np.stack([-yaw,pitch,bank],axis=1)).as_quat()
poses=[dict(t=round(float(t[i]),6),p=p[i].round(6).tolist(),q=q[i].round(8).tolist(),fov=round(fov[i],5)) for i in range(len(t))]
dump(work/'poses.json',poses)
dump(out/'flight_path.json',dict(units='meters',axes='Y up, -Z north, camera forward -Z',orientation='quaternion xyzw',fps=fps,duration=duration,knots=path,aim=aim,frames=poses))
stats={}
for k,x in [('m/s',speed),('m/s²',np.linalg.norm(a,axis=1)),('heading/s',np.rad2deg(derivative(yaw))),('pitch',np.rad2deg(pitch)),('roll',np.rad2deg(bank)),('roll/s',np.rad2deg(derivative(bank))),('vfov',fov)]:
 stats[k]=[round(z,3) for z in [x.min(),x.max(),t[np.argmax(abs(x))]]]
print(stats)
dump(work/'movement.json',stats,True)
np.savetxt(work/'orientation.csv',np.column_stack([t,b,p,speed,np.rad2deg(yaw)%360,np.rad2deg(pitch),np.rad2deg(bank),fov])[::15],delimiter=',',fmt='%.2f',header='time,beat,x,y,z,speed,yaw,pitch,bank,vfov')
