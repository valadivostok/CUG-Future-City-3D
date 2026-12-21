"""Measure the public classroom gallery directly in GLB world space."""
import json
import numpy as np
from clearance import ROOT, DEFAULT_MODEL, primitives, nearest

out = ROOT / 'output/fpv'
frames = json.loads((out/'flight_path.json').read_text(encoding='utf-8-sig'))['frames']
P = np.array([f['p'] for f in frames])
T = np.array([f['t'] for f in frames])
# Select the contiguous approach, including air on both sides of the opening.
ix = np.flatnonzero((P[:,0]>=21)&(P[:,0]<=40)&(abs(P[:,2]+160)<10))
assert len(ix)>2 and np.all(np.diff(ix)==1), 'No single gallery transit'
p,t = P[ix],T[ix]
assert np.all(np.diff(p[:,0])>0) and p[0,0]<23 and p[-1,0]>38, 'Incomplete eastbound pass'
def at(x):
    return np.array([np.interp(x,p[:,0],a) for a in [t,*p.T]])

# No Y restriction. Keep triangles whose bounding boxes touch the corridor.
parts=[]
for tri,_ in primitives(DEFAULT_MODEL):
    lo,hi=tri.min(1),tri.max(1)
    parts.append(tri[(lo[:,0]<=44)&(hi[:,0]>=17)&(lo[:,2]<=-148)&(hi[:,2]>=-172)])
tri=np.concatenate(parts)
lo,hi=tri.min(1),tri.max(1)

def closest(faces):
    """Exact Euclidean minimum on the full piecewise linear track."""
    d0=faces.min(1)
    d1=faces.max(1)
    best=np.inf
    for a,b in zip(p,p[1:]):
        delta=np.maximum(np.maximum(d0-np.maximum(a,b),np.minimum(a,b)-d1),0)
        sub=faces[(delta*delta).sum(1)<=best**2]
        if not len(sub): continue
        x=np.broadcast_to(a,(len(sub),3))
        gap,fraction,w=nearest(x,np.broadcast_to(b,x.shape),sub)
        k=gap.argmin()
        if gap[k]<best:
            best=gap[k]
            hit=a+fraction[k]*(b-a)
            wall=w[k]
    return dict(distance=round(float(best),6),time=round(at(hit[0])[0],6),
                camera=hit.round(6).tolist(),obstacle=wall.round(6).tolist())

# Project every segment onto the XZ triangle footprints. Barycentric weights
# are affine along each segment, so clipping them at zero yields exact spans.
a=tri[(lo[:,2]<=p[:,2].max()) & (hi[:,2]>=p[:,2].min())]
m=np.stack((a[:,:,0],a[:,:,2],np.ones(a.shape[:2])),axis=2)
valid=np.abs(np.linalg.det(m))>1e-10
a,m=a[valid],m[valid]
weights=np.column_stack((p[:,0],p[:,2],np.ones(len(p)))) @ np.linalg.inv(m)
first=weights[:,:-1]
step=np.diff(weights,axis=1)
zero=np.divide(-first,step,out=np.zeros_like(step),where=step!=0)
L=np.maximum(0,np.where(step>0,zero,-np.inf).max(2))
R=np.minimum(1,np.where(step<0,zero,np.inf).min(2))
i,j=np.where((L<=R)&~((step==0)&(first<0)).any(2))
u=np.column_stack((L[i,j],R[i,j]))
q=p[j,None,:]+u[:,:,None]*(p[j+1]-p[j])[:,None,:]
bary=first[i,j,None,:]+u[:,:,None]*step[i,j,None,:]
height=np.einsum('ijk,ik->ij',bary,a[i,:,1])
dy=height-q[:,:,1]
assert not ((dy.min(1)<=0)&(dy.max(1)>=0)).any(), 'Surface contact'
def spans(mask):
    merged=[]
    for x,y in sorted(q[mask,:,0].tolist()):
        if not merged or x>merged[-1][1]+1e-7: merged.append([x,y])
        else: merged[-1][1]=max(y,merged[-1][1])
    return merged
above=dy[:,0]>0
roof=spans(above)
floor=spans(~above)
core=next(([x,y] for x,y in roof if x<=24 and y>=37),None)
assert core and any(x<=core[0] and y>=core[1] for x,y in floor), 'Missing roof or floor'
assert roof[0][0]>p[0,0] and roof[-1][-1]<p[-1,0], 'No exterior interval'
# Identify both pairs of full-height piers by their actual section at eye level.
h=np.median(p[:,1])
pier=tri[(lo[:,1]<=h)&(hi[:,1]>=h)&(lo[:,0]>24)&(hi[:,0]<38)]
stations=[]
for group in (pier[pier[:,:,0].mean(1)<31],pier[pier[:,:,0].mean(1)>31]):
    north=group[group[:,:,2].mean(1)<-160]
    south=group[group[:,:,2].mean(1)>-160]
    x=(group[:,:,0].min()+group[:,:,0].max())/2
    z1,z2=north[:,:,2].max(),south[:,:,2].min()
    center=lambda side:(side[:,:,2].min()+side[:,:,2].max())/2
    tx,_,_,z=at(x)
    assert core[0]<x<core[1] and z1<z<z2
    stations.append(dict(x=x,time=tx,cameraZ=z,centerSpacing=center(south)-center(north),
                         clearWidth=z2-z1,northGap=z-z1,southGap=z2-z))
minimum=closest(tri)
report=dict(units='metres, seconds',frames=[int(ix[0]),int(ix[-1])],
            entryTXYZ=at(core[0]).tolist(),exitTXYZ=at(core[1]).tolist(),
            overheadX=roof,groundX=floor,lowestSoffitY=height[above].min(),
            highestFloorY=height[~above].max(),minUp=dy[above].min(),minDown=-dy[~above].max(),
            columns=stations,nearestColumn=closest(pier),nearestSurface=minimum,
            passed=minimum['distance']>0)
report['clearHeightLowerBound']=report['lowestSoffitY']-report['highestFloorY']
def tidy(x):
    if isinstance(x,dict): return {k:tidy(v) for k,v in x.items()}
    if isinstance(x,list): return list(map(tidy,x))
    return round(float(x),6) if isinstance(x,(float,np.floating)) else x
text=json.dumps(tidy(report),indent=2,allow_nan=False)
(out/'gallery.json').write_text(text+'\n',encoding='utf-8')
print(text)
assert report['passed']

