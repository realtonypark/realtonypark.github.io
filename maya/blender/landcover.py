"""Land use per era: milpa, fallow, swept house lots, paths, clearings and forest regrowth.

Owns the rule for what covers each patch of ground in an era. Fields cluster around occupied
farmsteads; reserve patches of mature canopy are never cleared (Robin, pp. 85, 174).
Outputs two mask images for the ground material and rasters vegetation uses to place trees.
"""
import bpy
import numpy as np

import common as C
import eras
import terrain as T

RES = 0.5
NX, NY = int(2 * C.HALF_X / RES), int(2 * C.HALF_Y / RES)
XS = -C.HALF_X + (np.arange(NX) + 0.5) * RES
YS = -C.HALF_Y + (np.arange(NY) + 0.5) * RES
CELL = 32.0
RADIUS = {1: 60, 2: 80, 3: 105, 4: 150, 5: 125, 6: 70}
INTENSITY = {1: 0.55, 2: 0.66, 3: 0.76, 4: 0.9, 5: 0.7, 6: 0.55}
CENTRAL_MARGIN = {1: 8, 2: 34, 3: 40, 4: 46, 5: 46}
NEVER = 99


def _cells():
    r = C.rng('cells')
    gx, gy = int(np.ceil(2 * C.HALF_X / CELL)) + 2, int(np.ceil(2 * C.HALF_Y / CELL)) + 2
    jit = r.uniform(0.1, 0.9, (gy, gx, 2))
    sx = -C.HALF_X - CELL + (np.arange(gx)[None, :] + jit[..., 0]) * CELL
    sy = -C.HALF_Y - CELL + (np.arange(gy)[:, None] + jit[..., 1]) * CELL
    X, Y = np.meshgrid(XS, YS)
    wx = X + 7 * np.sin(Y / 17.0) + 4 * np.sin(X / 11.0 + Y / 23.0)
    wy = Y + 7 * np.sin(X / 19.0) + 4 * np.sin(Y / 13.0 - X / 29.0)
    ci = np.floor((wx + C.HALF_X + CELL) / CELL).astype(int)
    cj = np.floor((wy + C.HALF_Y + CELL) / CELL).astype(int)
    best = np.full(X.shape, np.inf)
    cid = np.zeros(X.shape, int)
    for dj in (-1, 0, 1):
        for di in (-1, 0, 1):
            i = np.clip(ci + di, 0, gx - 1)
            j = np.clip(cj + dj, 0, gy - 1)
            d = (wx - sx[j, i]) ** 2 + (wy - sy[j, i]) ** 2
            m = d < best
            best[m] = d[m]
            cid[m] = (j * gx + i)[m]
    n = gx * gy
    seeds = np.column_stack([sx.ravel(), sy.ravel()])
    gxs, gys = T.slope(seeds[:, 0], seeds[:, 1], 4.0)
    theta = np.arctan2(gys, gxs) + np.pi / 2 + r.normal(0, 0.2, n)
    return dict(id=cid, seeds=seeds, theta=theta, slope=np.hypot(gxs, gys),
                rres=r.uniform(0, 1, n), rint=r.uniform(0, 1, n), rnd=r.uniform(0, 1, n),
                hash=r.uniform(0, 1, (n, 8)), X=X, Y=Y)


def _reserve(cells):
    s = cells['seeds']
    x, y = s[:, 0], s[:, 1]
    keep = cells['rres'] < 0.13
    keep |= cells['slope'] > 0.42
    keep |= T.stream_dist(x, y) < 24
    keep |= (y > 230) & (cells['rres'] < 0.65)
    keep |= (np.hypot((x + 60) / 120, (y - 150) / 60) < 1) & (cells['rres'] < 0.7)   # wood behind the hill
    return keep


def _status(cells, sites, era, reserve):
    """Per cell: 0 wild, 1 field, 2 fallow."""
    s = cells['seeds']
    n = len(s)
    st = np.zeros(n, int)
    if era in (0, eras.TODAY):
        return st
    occ = [k for k in sites if eras.state(k, era) == 'occupied']
    if not occ:
        return st
    sxy = np.array([(k['x'], k['y']) for k in occ])
    d = np.linalg.norm(s[:, None] - sxy[None], axis=2).min(axis=1)
    plateau = np.hypot((s[:, 0] - T.PLATEAU[0]) / (T.PLATEAU[2] + 20), (s[:, 1] - T.PLATEAU[1]) / (T.PLATEAU[3] + 20)) < 1
    farmed = (d < RADIUS[era]) & (cells['rint'] < INTENSITY[era]) & ~reserve & ~plateau
    st[farmed] = 1
    st[farmed & (cells['hash'][:, era] < 0.17)] = 2
    return st


def _ellipse(X, Y, margin):
    cx, cy, rx, ry = T.PLATEAU
    return np.hypot((X - cx) / (rx + margin), (Y - cy) / (ry + margin))


def _lots(sites, era, X, Y):
    """House-lot clearing (bool) and swept-yard bareness for occupied farmsteads."""
    clear = np.zeros(X.shape, bool)
    bare = np.zeros(X.shape)
    for s in sites:
        if eras.state(s, era) != 'occupied':
            continue
        r = max(s['w'], s['d']) * 0.9 + 9
        i0, i1 = np.searchsorted(XS, [s['x'] - r, s['x'] + r])
        j0, j1 = np.searchsorted(YS, [s['y'] - r, s['y'] + r])
        d = np.hypot(X[j0:j1, i0:i1] - s['x'], Y[j0:j1, i0:i1] - s['y'])
        clear[j0:j1, i0:i1] |= d < r
        bare[j0:j1, i0:i1] = np.maximum(bare[j0:j1, i0:i1], 0.75 * C.smoothstep(r, r * 0.55, d))
    return clear, bare


def _paths(sites, era, bare):
    occ = [s for s in sites if eras.state(s, era) == 'occupied']
    if era < 2 or era > 5 or not occ:
        return bare
    r = C.rng('paths')
    cx, cy, rx, ry = T.PLATEAU
    for s in occ:
        a = np.array([s['x'], s['y']])
        ang = np.arctan2((a[1] - cy) / ry, (a[0] - cx) / rx)
        hub = np.array([cx + (rx + 30) * np.cos(ang), cy + (ry + 30) * np.sin(ang)])
        others = [np.array([o['x'], o['y']]) for o in occ if o is not s
                  and np.linalg.norm([o['x'] - hub[0], o['y'] - hub[1]]) < np.linalg.norm(a - hub)]
        b = min(others, key=lambda q: np.linalg.norm(q - a)) if others and np.linalg.norm(a - hub) > 220 else hub
        mid = (a + b) / 2 + np.array([-(b - a)[1], (b - a)[0]]) / (np.linalg.norm(b - a) + 1e-6) * r.normal(0, 12)
        for p, q in ((a, mid), (mid, b)):
            lo, hi = np.minimum(p, q) - 3, np.maximum(p, q) + 3
            i0, i1 = np.searchsorted(XS, [lo[0], hi[0]])
            j0, j1 = np.searchsorted(YS, [lo[1], hi[1]])
            if i1 <= i0 or j1 <= j0:
                continue
            X, Y = np.meshgrid(XS[i0:i1], YS[j0:j1])
            d = C.polyline_dist(X, Y, [p, q])[0]
            bare[j0:j1, i0:i1] = np.maximum(bare[j0:j1, i0:i1], 0.38 * C.smoothstep(1.4, 0.4, d))
    return bare


def _blur(a, k=1):
    for _ in range(k):
        a = (a + np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 5
    return a


def _image(name, rgba):
    img = bpy.data.images.get(name) or bpy.data.images.new(name, NX, NY, alpha=True)
    img.colorspace_settings.name = 'Non-Color'
    img.pixels.foreach_set(np.clip(rgba, 0, 1).astype(np.float32).ravel())
    img.pack()
    return img


def compute(sites, era):
    """Land cover for `era`: images + rasters (age, bare, field) for vegetation."""
    cells = _cells()
    X, Y, cid = cells['X'], cells['Y'], cells['id']
    reserve = _reserve(cells)
    last = np.full(X.shape, -NEVER)
    field = stage = bare = None
    for e in range(0, era + 1):
        if era == eras.TODAY and e < era:
            continue  # a millennium of regrowth: only today's clearing counts
        st = _status(cells, sites, e, reserve)[cid]
        clear_lot, bare_e = _lots(sites, e, X, Y)
        central = np.zeros(X.shape, bool)
        if 1 <= e <= 5:
            central = _ellipse(X, Y, CENTRAL_MARGIN[e]) < 1
        if e == 6:  # only the shrine's surroundings are still kept clear
            central = np.hypot(X - T.PLAZA[0], Y - T.PLAZA[1]) < 24
        if e == eras.TODAY:
            # the dig's clearing runs downhill toward the viewer so no canopy hides the unit
            central = np.hypot((X - T.PLAZA[0] - 4) / 46, (Y - T.PLAZA[1] + 16) / 62) < 1
        cleared = (st == 1) | clear_lot | central
        last[cleared] = e
        # fallow is part of the milpa cycle: cropped within the last era and now regrowing, never old forest
        fallow = st == 2
        last[fallow] = np.maximum(last[fallow], e - 1)
        if e == era:
            field = (st == 1).astype(float)
            stage = np.choose(np.searchsorted([0.14, 0.62, 0.82], cells['hash'][:, (era + 3) % 8])[cid],
                              [0.02, 0.33, 0.62, 0.95])
            bare = bare_e
            if e == 1:
                bare = np.maximum(bare, 0.9 * C.smoothstep(1.0, 0.8, np.hypot((X - T.PLAZA[0]) / 26, (Y - T.PLAZA[1]) / 22)))
            if e == eras.TODAY:
                bare = np.maximum(bare, 0.5 * C.smoothstep(14, 6, np.hypot(X - T.PLAZA[0] - 22, Y - T.PLAZA[1] + 2)))
            bare = _paths(sites, e, bare)
    age = np.where(last < 0, NEVER, era - last)
    forest = np.select([age >= 3, age == 2, age == 1], [1.0, 0.75, 0.15], 0.0)
    lc = np.stack([_blur(field), stage, _blur(bare), _blur(forest, 2)], -1)

    th = cells['theta'][cid]
    rows = 0.5 + 0.5 * np.cos(2 * np.pi * (X * np.cos(th) + Y * np.sin(th)) / 2.4)
    ds, dc = T.stream_dist(X, Y), T.channel_dist(X, Y)
    static = np.stack([C.smoothstep(0.25, 0.75, rows), C.smoothstep(5.5, 3.0, dc) * (dc < 9),
                       C.smoothstep(9, 4, ds), cells['rnd'][cid]], -1)
    return dict(lc=_image(f'landcover_{era}', lc), static=_image('landstatic', static),
                age=age, bare=bare, field=field, stage=stage)


def sample(raster, x, y):
    """Nearest-pixel lookup of a raster at world x, y arrays."""
    i = np.clip(((np.asarray(x) + C.HALF_X) / RES).astype(int), 0, NX - 1)
    j = np.clip(((np.asarray(y) + C.HALF_Y) / RES).astype(int), 0, NY - 1)
    return raster[j, i]
