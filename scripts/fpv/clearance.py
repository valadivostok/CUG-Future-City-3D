"""Continuous camera clearance against the exported campus GLB, in metres.

python scripts/fpv/clearance.py [work/fpv/poses.json] --radius 1.25
Use --output - for stdout. 't' is inherited from poses (normally seconds).
Indices are zero based. The final pose is included. Alpha-cut geometry,
including crowns and nets, is conservatively treated as two-sided surfaces.
This tests surface contacts, not whether an entire route starts inside a solid.
"""
from pathlib import Path
import argparse
import json
import struct
import time
import numpy as np
from scipy.spatial import cKDTree

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_MODEL = ROOT / 'dist/CUG-Future-City.glb'
DEFAULT_POSES = ROOT / 'work/fpv/poses.json'
DEFAULT_OUT = ROOT / 'work/fpv/clearance.json'


def primitives(path):
    """Read binary GLTF 2.0 without modifying or simplifying any triangles."""
    data = memoryview(Path(path).read_bytes())
    magic, version, length = struct.unpack_from('<4sII', data)
    if (magic, version, length) != (b'glTF', 2, len(data)):
        raise ValueError('Invalid GLB or version')
    chunks = {}
    offset = 12
    while offset < length:
        size, kind = struct.unpack_from('<I4s', data, offset)
        offset += 8
        chunks[kind] = data[offset:offset + size]
        offset += size
    doc = json.loads(bytes(chunks[b'JSON']))
    buf = chunks[b'BIN\x00']

    def accessor(index):
        a = doc['accessors'][index]
        v = doc['bufferViews'][a['bufferView']]
        if a.get('normalized') or 'sparse' in a or v.get('buffer', 0):
            raise ValueError('Unsupported position or index encoding')
        dtype = np.dtype({5121:'u1', 5123:'<u2', 5125:'<u4', 5126:'<f4'}[a['componentType']])
        n = {'VEC3':3, 'SCALAR':1}[a['type']]
        return np.ndarray((a['count'], n), dtype=dtype, buffer=buf,
                          offset=v.get('byteOffset', 0) + a.get('byteOffset', 0),
                          strides=(v.get('byteStride', n*dtype.itemsize), dtype.itemsize))

    def visit(i, parent, label):
        node = doc['nodes'][i]
        if 'matrix' in node:
            local = np.asarray(node['matrix'], float).reshape(4, 4).T
        else:
            x,y,z,w = node.get('rotation', (0,0,0,1))
            local = np.eye(4)
            local[:3,:3] = np.array([
                [1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],
                [2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],
                [2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])*node.get('scale',(1,1,1))
            local[:3,3] = node.get('translation', (0,0,0))
        matrix = parent @ local
        label = node.get('name') or label
        if 'mesh' in node:
            if 'skin' in node or 'EXT_mesh_gpu_instancing' in node.get('extensions',{}):
                raise ValueError('Expected static GLB with baked instances')
            mesh = doc['meshes'][node['mesh']]
            for j, prim in enumerate(mesh['primitives']):
                if prim.get('mode',4) != 4 or prim.get('targets'):
                    raise ValueError('Expected static triangles')
                xyz = accessor(prim['attributes']['POSITION']) @ matrix[:3,:3].T + matrix[:3,3]
                indices = accessor(prim['indices']).reshape(-1) if 'indices' in prim else np.arange(len(xyz))
                if not np.isfinite(xyz).all():
                    raise ValueError('Non-finite vertex coordinate')
                yield xyz[indices.reshape(-1,3)], dict(node=i, mesh=node['mesh'], primitive=j,
                    label=node.get('name') or mesh.get('name') or label,
                    material=prim.get('material'))
        for child in node.get('children', []):
            yield from visit(child, matrix, label)
    for i in doc['scenes'][doc.get('scene',0)]['nodes']:
        yield from visit(i, np.eye(4), '')


def dot(a,b):
    return np.einsum('ij,ij->i', a, b)


def ratio(a,b):
    return np.divide(a,b,out=np.zeros_like(a),where=b>1e-25)


def nearest(p,q,tri):
    """Exact constrained minimum over segment vs face, edges and vertices."""
    p,q,tri = (np.asarray(t, dtype=np.float64) for t in (p,q,tri))
    a,b,c = tri[:,0],tri[:,1],tri[:,2]
    d = q-p
    dd = dot(d,d)
    n = np.cross(b-a,c-a)
    nn = dot(n,n)
    best = np.full(len(p), np.inf)
    times = np.zeros(len(p))
    witness = np.zeros_like(p)

    def test(t, point, valid=True):
        delta = p + d*t[:,None] - point
        sq = dot(delta,delta)
        take = valid & (sq<best)
        if np.any(take):
            best[take],times[take],witness[take] = sq[take],t[take],point[take]

    # Closest point to the supporting plane. If the projection falls outside,
    # a boundary edge is at least as close. Parallel contacts are covered too.
    d0 = dot(p-a,n)
    dn = dot(d,n)
    t = np.clip(np.divide(-d0,dn,out=np.zeros_like(d0),where=dn!=0),0,1)
    face = p + d*t[:,None] - n*ratio(d0+t*dn,nn)[:,None]
    v = face-a
    ab,ac = b-a,c-a
    u = dot(np.cross(v,ac),n)
    w = dot(np.cross(ab,v),n)
    test(t,face,(nn>1e-25)&(u>=0)&(w>=0)&(u+w<=nn))

    # For each edge, minimize a convex quadratic over the unit square.
    # Eliminate the flight parameter first. Clip the edge parameter, then
    # recompute the flight parameter. Also test both flight endpoints.
    for x,y in ((a,b),(b,c),(c,a)):
        e = y-x
        r = p-x
        ee,de,er,dr = dot(e,e),dot(d,e),dot(e,r),dot(d,r)
        cross = np.cross(d,e)
        det = dot(cross,cross)
        f = np.clip(ratio(dd*er-de*dr,det),0,1)
        t = np.clip(ratio(de*f-dr,dd),0,1)
        test(t,x+e*f[:,None])
        # Parallel segments may have either edge endpoint inside the flight.
        parallel = det <= 1e-20 * np.maximum(1,dd*ee)
        if np.any(parallel):
            test(np.clip(ratio(de-dr,dd),0,1),y,parallel)
        for value in (0.,1.):
            f = np.clip(ratio(er+value*de,ee),0,1)
            test(np.full(len(p),value),x+e*f[:,None])
    return np.sqrt(best),times,witness


def check(poses, model=DEFAULT_MODEL, radius=1.25):
    if not poses or radius<=0 or not np.isfinite(radius):
        raise ValueError('Expected nonempty poses and a finite positive radius')
    xyz = np.asarray([s['p'] for s in poses],float)
    clock = np.asarray([s['t'] for s in poses],float)
    if (xyz.shape!=(len(poses),3) or not np.isfinite(xyz).all() or
            not np.isfinite(clock).all() or np.any(np.diff(clock)<0)):
        raise ValueError('Invalid positions or times')
    if len(xyz)==1:
        xyz,clock = np.repeat(xyz,2,axis=0),np.repeat(clock,2)
    p,q = xyz[:-1],xyz[1:]
    lo,hi = np.minimum(p,q)-radius,np.maximum(p,q)+radius
    center = (p+q)*.5
    half = np.linalg.norm(q-p,axis=1)*.5
    tree = cKDTree(center)
    global_lo,global_hi = lo.min(0),hi.max(0)
    dist = np.full(len(p),np.inf)
    alpha = np.zeros(len(p))
    witness = np.zeros_like(p)
    src = np.zeros(len(p),dtype=int)
    ids = np.zeros(len(p),dtype=int)
    meshes = []
    total = pairs = 0
    for tri,meta in primitives(model):
        total += len(tri)
        meshes.append(meta)
        lower = np.minimum(np.minimum(tri[:,0],tri[:,1]),tri[:,2])
        upper = np.maximum(np.maximum(tri[:,0],tri[:,1]),tri[:,2])
        ok = np.flatnonzero(((lower<=global_hi)&(upper>=global_lo)).all(1))
        if not len(ok):
            continue
        # A sphere around each triangle's bounding box and each segment
        # midpoint guarantees no missed pair, for long edges and fast turns.
        step = max(32,min(16384,2000000//len(p)))
        for start in range(0,len(ok),step):
            idx = ok[start:start+step]
            mid = (lower[idx]+upper[idx])*.5
            pad = np.linalg.norm(upper[idx]-mid,axis=1) + radius + half.max() + 1e-8
            hits = tree.query_ball_point(mid,pad,return_sorted=False)
            counts = np.fromiter(map(len,hits),int,len(idx))
            if not counts.any():
                continue
            ti = np.repeat(idx,counts)
            si = np.concatenate(hits[counts>0]).astype(np.intp,copy=False)
            good = ((lower[ti]<=hi[si])&(upper[ti]>=lo[si])).all(1)
            si,ti = si[good],ti[good]
            pairs += len(si)
            for k in range(0,len(si),40000):
                i,j = si[k:k+40000],ti[k:k+40000]
                gap,t,pt = nearest(p[i],q[i],tri[j])
                keep = np.flatnonzero((gap<=radius)&(gap<dist[i]))
                if not len(keep):
                    continue
                by_gap = keep[np.argsort(gap[keep])]
                best = by_gap[np.unique(i[by_gap],return_index=True)[1]]
                sel = i[best]
                dist[sel],alpha[sel],witness[sel] = gap[best],t[best],pt[best]
                src[sel],ids[sel] = len(meshes)-1,j[best]

    def detail(i):
        t = alpha[i]
        return dict(frame=int(i), fraction=round(float(t),6),
                    time=round(float(clock[i]+(clock[i+1]-clock[i])*t),6),
                    distance=round(float(dist[i]),7),
                    camera=np.round(p[i]+(q[i]-p[i])*t,5).tolist(),
                    obstacle=np.round(witness[i],5).tolist(),
                    triangle=int(ids[i]),**meshes[src[i]])

    def runs(mask):
        edges = np.flatnonzero(np.diff(np.r_[False,mask,False]))
        out = []
        for a,b in edges.reshape(-1,2):
            i = a+np.argmin(dist[a:b])
            out.append(dict(startFrame=int(a),endFrame=min(int(b),len(poses)-1),
                            start=float(clock[a]),end=float(clock[b]),closest=detail(i)))
        return out

    close = np.isfinite(dist)
    contact = dist<=1e-7
    return dict(radius=radius, poses=len(poses), model=str(model), triangles=total,
                primitives=len(meshes),candidatePairs=pairs,
                nearSegments=int(close.sum()),contactSegments=int(contact.sum()),
                closest=detail(dist.argmin()) if close.any() else None,
                intervals=runs(close),contacts=runs(contact))


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('poses',nargs='?',type=Path,default=DEFAULT_POSES)
    parser.add_argument('--model',type=Path,default=DEFAULT_MODEL)
    parser.add_argument('--radius','-r',type=float,default=1.25)
    parser.add_argument('--output','-o',default=str(DEFAULT_OUT))
    args=parser.parse_args()
    started=time.perf_counter()
    result=check(json.loads(args.poses.read_text(encoding='utf-8-sig')),args.model,args.radius)
    result['seconds']=round(time.perf_counter()-started,3)
    report=json.dumps(result,ensure_ascii=False,indent=2,allow_nan=False)
    if args.output=='-':
        print(report)
    else:
        path=Path(args.output)
        path.parent.mkdir(parents=True,exist_ok=True)
        path.write_text(report+'\n',encoding='utf-8')
        print('triangles={triangles} poses={poses} nearSegments={nearSegments} contacts={contactSegments} time={seconds}s'.format(**result))
        for item in result['intervals'][:20]:
            d=item['closest']
            print(f"{item['start']:.3f}-{item['end']:.3f}s min={d['distance']:.4f}m at t={d['time']:.4f} node={d['node']} p={d['camera']} obstacle={d['obstacle']}")
        print(path)

