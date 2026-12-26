"""Vertical rays against the baked triangles at the new span and old waterway."""
import json
import numpy as np
from fpv.clearance import ROOT, DEFAULT_MODEL, primitives

geo = []
for tri, _ in primitives(DEFAULT_MODEL):
    lo, hi = tri.min(1), tri.max(1)
    cut = (hi[:,0]>=65)&(lo[:,0]<=91)&(hi[:,2]>=-85)&(lo[:,2]<=-56)&(lo[:,1]<2)
    if cut.any():
        geo.append(tri[cut])
tri = np.concatenate(geo)
lo, hi = tri.min(1), tri.max(1)

def height(x, z):
    top = -100.
    for a, b, c in tri[(lo[:,0]<=x)&(hi[:,0]>=x)&(lo[:,2]<=z)&(hi[:,2]>=z)]:
        u, v = b-a, c-a
        k = u[0]*v[2]-u[2]*v[0]
        if abs(k) < 1e-10:
            continue
        f = ((x-a[0])*v[2]-(z-a[2])*v[0])/k
        g = ((z-a[2])*u[0]-(x-a[0])*u[2])/k
        if min(f,g,1-f-g)>=-1e-7:
            top = max(top, float(a[1]+f*u[1]+g*v[1]))
    return top

samples = []
def probe(x,z,expected):
    y = height(x,z)
    samples.append(dict(x=x,z=z,y=y,expected=expected,delta=abs(y-expected)))

for z in np.linspace(-83.5,-58.5,251):
    y = .56*max(0,1-max(0,-78.5-z,z+63.5)/4.72)
    for x in [67.65,68.3,69,69.7,70.35]:
        probe(x,z,y)
for x in (65,72):
    probe(x,-71,.065)
for x in (89,90):
    probe(x,-80,.065)
for x in (67.292,70.708):
    for z in np.linspace(-78.45,-63.55,150):
        probe(x,z,.56+1.058+.031)
errors = [p for p in samples if p['delta']>.002]
result = dict(samples=len(samples),maxError=max(p['delta'] for p in samples),errors=errors)
print(len(samples),result['maxError'],len(errors),errors[:3])
(ROOT/'output/upgrade/bridge-glb.json').write_text(json.dumps(result,indent=2))
assert not errors
