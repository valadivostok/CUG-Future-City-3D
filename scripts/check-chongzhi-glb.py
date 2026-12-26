"""Inspect Chongzhi's east ramp and the shared through lane in the baked GLB."""
import json
import numpy as np
from fpv.clearance import DEFAULT_MODEL, ROOT, primitives


def geometry():
    parts = []
    for t, _ in primitives(DEFAULT_MODEL):
        lo, hi = t.min(1), t.max(1)
        keep = ((lo <= [106, 10, -243]) & (hi >= [76, -2.3, -322])).all(1)
        if keep.any():
            parts.append(t[keep])
    return np.concatenate(parts)


def hits(tri, x, z):
    """All vertical intersections, including surfaces between the ramp and roof."""
    a, b, c = tri.transpose(1, 0, 2)
    u, v = b-a, c-a
    det = u[:, 0]*v[:, 2]-u[:, 2]*v[:, 0]
    valid = abs(det) > 1e-10
    det[~valid] = 1
    dx, dz = x-a[:, 0], z-a[:, 2]
    f = (dx*v[:, 2]-dz*v[:, 0])/det
    g = (dz*u[:, 0]-dx*u[:, 2])/det
    valid &= (f >= -1e-7) & (g >= -1e-7) & (f+g <= 1+1e-7)
    return (a[:, 1]+f*u[:, 1]+g*v[:, 1])[valid]


def check(tri):
    # Independent design levels, in model metres. The blind end wall is
    # at x=76.36. At x=76 only check the terrain endpoint behind that wall.
    knots = [76, 78.25, 86, 94.25, 96.25, 102.5]
    levels = [-2.19, -2.04, -1.11, -.12, 0, 0]
    xs = np.unique(np.r_[knots, np.linspace(76.5, 102.5, 261)])
    ramp = [(x, z, y) for x, y in zip(xs, np.interp(xs, knots, levels))
            for z in np.linspace(-269.8, -264.2, 7)]
    lane = [(x, z, 0.) for z in np.linspace(-322, -243, 791)
            for x in np.linspace(99.55, 105.45, 7)]
    lo, hi = tri.min(1), tri.max(1)
    result = dict(samples=len(ramp)+len(lane), maxError=0., errors=[])
    for name, points in [('garage', ramp), ('through', lane)]:
        stats = dict(samples=len(points), maxError=0., minClearance=None, blocked=0, wrongHeight=0)
        for x, z, y in points:
            mask = (lo[:, 0] <= x) & (hi[:, 0] >= x) & (lo[:, 2] <= z) & (hi[:, 2] >= z)
            ys = hits(tri[mask], x, z)
            delta = float(min(abs(ys-y))) if len(ys) else None
            if delta is not None:
                stats['maxError'] = max(stats['maxError'], delta)
            # Allow painted stripes and the 24 mm drain grate on the flat
            # landing only. A second flat surface over the slope must fail.
            above = ys[ys > y+(.025 if y == 0 else .002)]
            clearance = float(min(above)-y) if x > 76 and len(above) else None
            if clearance is not None and (stats['minClearance'] is None or clearance < stats['minClearance']):
                stats.update(minClearance=clearance, closest=[x, z])
            bad = delta is None or delta > .002
            blocked = clearance is not None and clearance < 2.2
            stats['wrongHeight'] += int(bad)
            stats['blocked'] += int(blocked)
            if (bad or blocked) and len(result['errors']) < 20:
                result['errors'].append(dict(route=name, x=x, z=z, expected=y, hits=np.round(ys, 5).tolist()))
        result[name] = stats
        result['maxError'] = max(result['maxError'], stats['maxError'])
    result['ok'] = not result['errors']
    return result


if __name__ == '__main__':
    report = check(geometry())
    out = ROOT/'output/north-link/garage-glb.json'
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(report, indent=2, allow_nan=False)+'\n', encoding='utf-8')
    print(report['samples'], report['garage'], report['through'], report['errors'][:2])
    raise SystemExit(0 if report['ok'] else 1)
