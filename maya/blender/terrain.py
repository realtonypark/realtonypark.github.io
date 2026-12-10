"""The cut block of land: height field, top surface, stratigraphic cut faces, stream water.

Owns the landform. Everything else asks `height(x, y)` / `slope(x, y)` for placement.
Everything vertical is drawn 1.5x (EXAG): relief, terrace walls and buildings (so they read at
page scale); trees are not.
"""
import numpy as np

import common as C

EXAG = 1.5
ZBOT = -46.0          # base of the block (top of plinth)
STEP = 2.0            # surface grid spacing, m
PLAZA = (-70.0, 40.0)  # Central Group plaza centre
PLATEAU = (-92.0, 42.0, 82.0, 52.0)  # cx, cy, rx, ry of the levelled hilltop

STREAM = C.smooth_path([(352, 322), (318, 190), (346, 40), (302, -120), (334, -322)], 120)
CHANNEL = C.smooth_path([(-246, 322), (-222, 175), (-262, 35), (-214, -125), (-244, -322)], 120)
STREAM_BED = (4.2, 0.4)   # real m at north / south end
CHANNEL_BED = (9.0, 1.6)

_r = C.rng('terrain')
_BUMPS = np.column_stack([_r.uniform(-500, 500, 46), _r.uniform(-340, 340, 46),
                          _r.uniform(-2.2, 2.2, 46), _r.uniform(30, 85, 46)])


def _g(x, y, cx, cy, sx, sy):
    return np.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2))


def _smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


def _natural(x, y):
    h = 6.0 + 0.010 * y
    h = h + 30 * _g(x, y, -70, 40, 175, 140)
    h = h + 15 * _g(x, y, 215, 205, 120, 95)
    h = h + 12 * _g(x, y, -350, 225, 110, 100)
    h = h + 8 * _g(x, y, 120, -175, 95, 80)
    h = h + 6 * _g(x, y, -345, -170, 100, 90)
    for bx, by, a, s in _BUMPS:
        h = h + a * _g(x, y, bx, by, s, s * 0.8)
    h = h + 0.5 * np.sin(x / 23.0 + np.sin(y / 31.0)) * np.cos(y / 19.0 + 0.3 * np.sin(x / 41.0))
    return h


def _valley(h, x, y, path, bed, depth_k, inc):
    d, s = C.polyline_dist(x, y, path)
    total = C.polyline_dist(np.array([path[-1, 0]]), np.array([path[-1, 1]]), path)[1][0]
    zbed = bed[0] + (bed[1] - bed[0]) * s / total
    prof = zbed + inc * C.smoothstep(1.5, 6.5, d) + (d / depth_k) ** 2 * 6.0
    return _smin(h, prof, 2.5), d


def height_real(x, y):
    """Analytic surface in real metres (slow: use height() for queries)."""
    x, y = np.asarray(x, float), np.asarray(y, float)
    h = _natural(x, y)
    h, _ = _valley(h, x, y, STREAM, STREAM_BED, 42.0, 1.1)
    h, _ = _valley(h, x, y, CHANNEL, CHANNEL_BED, 36.0, 0.5)
    cx, cy, rx, ry = PLATEAU
    w = C.smoothstep(1.0, 0.62, np.hypot((x - cx) / rx, (y - cy) / ry))
    top = float(_natural(np.array(PLAZA[0]), np.array(PLAZA[1]))) - 0.6
    return h * (1 - w) + top * w


# Cached 1 m fields (height, distance to stream, distance to channel), sampled bilinearly.
RES, PAD = 1.0, 40.0
_X0, _Y0 = -C.HALF_X - PAD, -C.HALF_Y - PAD
_F = {}


def _fields():
    if not _F:
        xs = np.arange(_X0, -_X0 + 0.01, RES)
        ys = np.arange(_Y0, -_Y0 + 0.01, RES)
        X, Y = np.meshgrid(xs, ys)
        _F['h'] = EXAG * height_real(X, Y)
        _F['ds'] = C.polyline_dist(X, Y, STREAM)[0]
        _F['dc'] = C.polyline_dist(X, Y, CHANNEL)[0]
    return _F


def _sample(name, x, y):
    a = _fields()[name]
    ny, nx = a.shape
    if np.ndim(x) == 0 and np.ndim(y) == 0:
        fx = min(max((float(x) - _X0) / RES, 0.0), nx - 1.001)
        fy = min(max((float(y) - _Y0) / RES, 0.0), ny - 1.001)
        i, j = int(fx), int(fy)
        tx, ty = fx - i, fy - j
        r0 = a[j, i] * (1 - tx) + a[j, i + 1] * tx
        r1 = a[j + 1, i] * (1 - tx) + a[j + 1, i + 1] * tx
        return float(r0 * (1 - ty) + r1 * ty)
    fx = np.clip((np.asarray(x, float) - _X0) / RES, 0, nx - 1.001)
    fy = np.clip((np.asarray(y, float) - _Y0) / RES, 0, ny - 1.001)
    i, j = fx.astype(int), fy.astype(int)
    tx, ty = fx - i, fy - j
    r0 = a[j, i] * (1 - tx) + a[j, i + 1] * tx
    r1 = a[j + 1, i] * (1 - tx) + a[j + 1, i + 1] * tx
    return r0 * (1 - ty) + r1 * ty


def height(x, y):
    """Surface z in Blender units (exaggerated)."""
    return _sample('h', x, y)


def slope(x, y, e=1.0):
    """Gradient (dz/dx, dz/dy) of the exaggerated surface."""
    return ((height(x + e, y) - height(x - e, y)) / (2 * e),
            (height(x, y + e) - height(x, y - e)) / (2 * e))


def stream_dist(x, y):
    return _sample('ds', x, y)


def channel_dist(x, y):
    return _sample('dc', x, y)


# ---------------------------------------------------------------- geometry

def _grid():
    xs = np.arange(-C.HALF_X, C.HALF_X + 0.1, STEP)
    ys = np.arange(-C.HALF_Y, C.HALF_Y + 0.1, STEP)
    X, Y = np.meshgrid(xs, ys)
    return xs, ys, X, Y, height(X, Y)


def _surface(coll, mat):
    xs, ys, X, Y, Z = _grid()
    ny, nx = Z.shape
    verts = np.column_stack([X.ravel(), Y.ravel(), Z.ravel()])
    i = np.arange(ny - 1)[:, None] * nx + np.arange(nx - 1)[None, :]
    faces = np.stack([i, i + 1, i + 1 + nx, i + nx], -1).reshape(-1, 4)
    ob = C.mesh_obj('terrain_top', verts, faces, coll, [mat], smooth=True)
    return ob, (xs, ys, Z)


def bed_coord(u, z):
    """Bedrock layer coordinate (beds ~3.7 m thick, gently dipping). Shared by geometry and shader."""
    return (z + 3.0 * np.sin(u / 97.0) + 2.0 * np.sin(u / 41.0)) / 3.7


def _bed_hardness(layer):
    return (np.sin(np.floor(layer) * 12.9898) * 43758.5453) % 1.0


def section_strip(xy, normal, zt, rows=110, taper_ends=True):
    """A cut face along polyline xy (outward `normal`), from surface heights zt down to ZBOT.
    Hard limestone beds stand proud and soft partings recess, so the section has real ledges.
    Returns verts, quads and per-vertex attributes 'surf' (surface z above) and 'bed' (hardness)."""
    nx, ny = normal
    n = len(xy)
    t = (np.arange(rows + 1) / rows)[None, :]
    zz = zt[:, None] - (zt[:, None] - ZBOT) * t
    u = (xy[:, 0] + xy[:, 1])[:, None] * np.ones_like(zz)
    d = zt[:, None] - zz
    layer = bed_coord(u, zz)
    hard = _bed_hardness(layer)
    frac = layer % 1.0
    rock = C.smoothstep(22.0, 26.0, d)
    off = rock * (1.5 * hard - 0.4 - 0.9 * C.smoothstep(0.14, 0.0, frac) - 0.5 * C.smoothstep(0.86, 1.0, frac))
    off += (1 - rock) * C.smoothstep(14.0, 20.0, d) * -0.35             # soft weathered zone recesses
    if taper_ends:
        along = np.minimum(np.arange(n), np.arange(n)[::-1])[:, None] * np.linalg.norm(xy[1] - xy[0])
        off *= C.smoothstep(0.0, 4.0, along)
    off *= C.smoothstep(0.0, 1.5, d)
    X = xy[:, 0:1] + nx * off
    Y = xy[:, 1:2] + ny * off
    verts = np.stack([X, Y, zz], -1).reshape(-1, 3)
    r1 = rows + 1
    i = (np.arange(n - 1)[:, None] * r1 + np.arange(rows)[None, :]).ravel()
    quads = np.stack([i, i + 1, i + 1 + r1, i + r1], -1)
    return verts, quads, np.repeat(zt, r1), hard.ravel()


def faces_object(name, strips, coll, mat):
    """Join section strips into one mesh object with the strata material."""
    verts, faces, surf, bed = [], [], [], []
    for v, q, s, b in strips:
        faces.append(q + sum(len(x) for x in verts))
        verts.append(v)
        surf.append(s)
        bed.append(b)
    return C.mesh_obj(name, np.vstack(verts), np.vstack(faces), coll, [mat],
                      attrs={'surf': np.concatenate(surf), 'bed': np.concatenate(bed)})


def _faces(coll, mat, grid):
    """The block's four cut faces."""
    xs, ys, Z = grid
    edges = [
        (np.column_stack([xs, np.full_like(xs, -C.HALF_Y)]), (0, -1), Z[0, :]),          # south (front)
        (np.column_stack([np.full_like(ys, C.HALF_X), ys]), (1, 0), Z[:, -1]),           # east
        (np.column_stack([xs[::-1], np.full_like(xs, C.HALF_Y)]), (0, 1), Z[-1, ::-1]),  # north
        (np.column_stack([np.full_like(ys, -C.HALF_X), ys[::-1]]), (-1, 0), Z[::-1, 0]),  # west
    ]
    return faces_object('terrain_faces', [section_strip(*e) for e in edges], coll, mat)


def _water(coll, mat):
    """Stream surface ribbon, 0.35 m above the bed, ending flush at the cut faces."""
    p = STREAM
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    t = np.gradient(p, axis=0)
    t /= np.linalg.norm(t, axis=1)[:, None]
    nrm = np.column_stack([-t[:, 1], t[:, 0]])
    width = 2.6 + 0.9 * np.sin(s / 37.0) + 0.6 * np.sin(s / 13.0)
    verts, faces = [], []
    for k in range(len(p)):
        bed = height(p[k, 0], p[k, 1])
        for side in (-1, 1):
            q = p[k] + side * nrm[k] * width[k]
            q[1] = np.clip(q[1], -C.HALF_Y, C.HALF_Y)
            verts.append((q[0], q[1], bed + 0.5))
        if k:
            a = 2 * (k - 1)
            faces.append((a, a + 2, a + 3, a + 1))
    return C.mesh_obj('stream_water', verts, faces, coll, [mat], smooth=True)


def build(coll, mats):
    top, grid = _surface(coll, mats['ground'])
    faces = _faces(coll, mats['strata'], grid)
    water = _water(coll, mats['water'])
    return top, faces, water
