"""Check both open-ended classroom courts directly in the exported GLB (metres)."""
import json
import numpy as np
from fpv.clearance import DEFAULT_MODEL, ROOT, primitives

X, Y = (64., 81.), (.16, 25.)
CENTRES = (-200., -120.)
HALF, STEP = 9., .2


def clip(poly, axis, limit, sign):
    """Half-plane clipping works on vertical walls and edge-on triangles too."""
    out = []
    for a, b in zip(poly, poly[1:] + poly[:1]):
        da, db = sign*(a[axis]-limit), sign*(b[axis]-limit)
        if da >= 0:
            out.append(a)
        if (da >= 0) != (db >= 0):
            out.append(a+(b-a)*(da/(da-db)))
    return out


def spans(triangles, start, end, base):
    # Exact z interval of every triangle clipped to the x/y inspection window.
    # Merge before sampling so even a wall thinner than STEP splits an opening.
    cuts = []
    for face in triangles:
        p = list(face)
        for axis, low, high in ((0, *X), (1, base, Y[1])):
            p = clip(clip(p, axis, low, 1), axis, high, -1)
        if p:
            z = [float(v[2]) for v in p]
            a, b = max(start, min(z)), min(end, max(z))
            if a <= b:
                cuts.append((a, b))
    merged = []
    for a, b in sorted(cuts):
        if merged and a <= merged[-1][1]+1e-6:
            merged[-1][1] = max(merged[-1][1], b)
        else:
            merged.append([a, b])
    return merged


def inspect(triangles, centre):
    start, end = centre-HALF, centre+HALF
    blocked = spans(triangles, start, end, Y[0])
    # Test upper storeys separately, so kerbs or low plantings alone cannot
    # stand in for the retained projection. The two openings face opposite ends.
    upper = spans(triangles, start, end, 4.)
    edges = [[start, start], *blocked, [end, end]]
    openings = [(u[1], v[0]) for u, v in zip(edges, edges[1:]) if v[0] > u[1]]
    stations = np.linspace(start, end, round(2*HALF/STEP)+1)
    clear = np.ones(len(stations), dtype=bool)
    for a, b in blocked:
        clear &= (stations < a) | (stations > b)

    def describe(ranges):
        return [dict(start=round(a, 5), end=round(b, 5), width=round(b-a, 5))
                for a, b in ranges]

    gate = centre + (-6.925 if centre < -160 else 6.925)
    width = max((b-a for a, b in openings if a <= gate-1.55 and b >= gate+1.55), default=0.)
    retained = max((b-a for a, b in upper), default=0.)
    return dict(centre=centre, gate=gate, samples=len(stations), clearSamples=int(clear.sum()),
                clearZ=stations[clear].round(2).tolist(), openings=describe(openings),
                upperProjection=describe(upper), widestOpening=round(width, 5),
                widestProjection=round(retained, 5), ok=width >= 4 and retained >= 3)


def check():
    parts = {c: [] for c in CENTRES}
    for triangles, _ in primitives(DEFAULT_MODEL):
        lo, hi = triangles.min(1), triangles.max(1)
        near = (hi[:, 0] >= X[0]) & (lo[:, 0] <= X[1]) & (hi[:, 1] >= Y[0]) & (lo[:, 1] <= Y[1])
        for c in CENTRES:
            keep = near & (hi[:, 2] >= c-HALF) & (lo[:, 2] <= c+HALF)
            if keep.any():
                parts[c].extend(triangles[keep])
    courts = [inspect(parts[c], c) for c in CENTRES]
    return dict(x=X, y=Y, step=STEP, minOpening=4, minProjection=3, projectionBase=4,
                courts=courts, ok=all(c['ok'] for c in courts))


if __name__ == '__main__':
    result = check()
    path = ROOT/'output/teaching-east/openings-glb.json'
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(result, indent=2, allow_nan=False)+'\n', encoding='utf-8')
    for c in result['courts']:
        print(c['centre'], 'opening', c['widestOpening'], 'projection', c['widestProjection'], c['ok'])
    raise SystemExit(0 if result['ok'] else 1)
