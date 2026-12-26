"""Cross-check the east stair profiles, landing, sloping roof and doors in the baked campus."""
import json
import numpy as np
from fpv.clearance import DEFAULT_MODEL, ROOT, primitives


def triangles():
    for tri, _ in primitives(DEFAULT_MODEL):
        keep = ((tri.min(1) <= [69, 12, 21]) & (tri.max(1) >= [37, 0, -29])).all(1)
        if keep.any():
            yield tri[keep]


def sampler(tri):
    # Intersect a line at fixed (u,v) with the triangle soup. Swapping
    # the first two coordinates lets the same code test the east facade.
    a, b, c = tri.transpose(1, 0, 2)
    p, q = b-a, c-a
    det = p[:, 0]*q[:, 2]-p[:, 2]*q[:, 0]
    active = abs(det) > 1e-9
    det[~active] = 1
    def sample(u, v):
        x, z = u-a[:, 0], v-a[:, 2]
        s = (x*q[:, 2]-z*q[:, 0])/det
        t = (z*p[:, 0]-x*p[:, 2])/det
        pick = active & (s >= -1e-7) & (t >= -1e-7) & (s+t <= 1+1e-7)
        return (a[:, 1]+s*p[:, 1]+t*q[:, 1])[pick]
    return sample


def check():
    tri = np.concatenate(list(triangles()))
    vertical = sampler(tri)
    horizontal = sampler(tri[:, :, [1, 0, 2]])
    errors = []
    totals = {}

    def probe(group, hits, low, high):
        totals[group] = totals.get(group, 0)+1
        if not len(hits) or not low <= hits.max() <= high:
            errors.append(dict(group=group, point=totals[group], actual=hits.tolist(),
                               expected=[low, high]))

    for direction in [-1, 1]:
        for offset in [15.5, 16.2, 17.1]:
            z = direction*offset
            for i in range(30):
                x = 67-(i+.5)*16/30
                y = (i+1)*4.92/30
                probe('steps', vertical(x, z), y-.002, y+.002)
            for x in np.linspace(37.2, 50.9, 36):
                probe('terrace', vertical(x, z), 4.91, 4.93)
    for x in np.linspace(53.1, 68.94, 86):
        for z in np.linspace(-10.4, 6.27+.195*(min(x, 67)-51), 12):
            probe('piazza', vertical(x, z), .049, .081)
    for i in range(13):
        z = -11.2+(i+.5)*18.4/13
        for y in [3.56, 5.27, 7.81]:
            probe('glazing', horizontal(y, z), 51.04, 51.08)
    for z in [-3.71, -2.57, -1.43, -.29]:
        probe('door', horizontal(1.93, z), 52.28, 52.4)
    # The north roof margin must rise towards the east, independent
    # of the horizontal stone strips in the middle.
    for x in np.linspace(40.25, 51.35, 32):
        h = 4.92+.74+(8.94-4.92)*(x-40)/11
        probe('slopingCoping', vertical(x, -11.03), h-.01, h+.01)
    return dict(ok=not errors, counts=totals, samples=sum(totals.values()), failures=len(errors), errors=errors[:15])


if __name__ == '__main__':
    report = check()
    path = ROOT/'output/teaching-east/library-glb.json'
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(report, indent=2, allow_nan=False)+'\n', encoding='utf-8')
    print(report['counts'], report['failures'], report['errors'][:2])
    raise SystemExit(0 if report['ok'] else 1)
