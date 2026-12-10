"""The king's city on the horizon: a forced-perspective hill behind the block with a royal
temple-pyramid in the manner of Xunantunich's El Castillo (43 m; Robin, pp. 112-114).

Built at real size, then scaled by FP (diorama forced perspective). Absent e0-e2, an earlier
smaller version in e3, full and freshly plastered in e4, neglected e5, overgrown e6, a forested
mound with its top showing today.
"""
import bmesh
import numpy as np
from mathutils import Matrix

import common as C
import terrain as T

FP = 0.7                      # forced-perspective scale of everything on the back hill
FPZ = FP * T.EXAG             # ... and vertically, with the model's building exaggeration
Y0, Y1 = C.HALF_Y, C.HALF_Y + 235   # the backdrop cuts through its back corners
CAP = (150.0, 405.0)          # temple position on the back hill
TIERS = [(64, 56, 4.0), (56, 48, 5.0), (48, 41, 5.0), (40, 34, 5.0), (32, 27, 4.5), (25, 21, 4.5), (19, 15, 4.0)]
# The city stands on a levelled hilltop: local x0, x1, y0, y1 (before FP) around the temple and city.
# Its sides are graded down to the natural slope over GRADE m, which ends just short of the block's back edge.
ACROPOLIS = (-130.0, 85.0, -90.0, 45.0)
GRADE = 42.0


def _slope_z(x, y):
    """The natural back hill: starts just under the block's back edge and rises to a ridge."""
    x, y = np.asarray(x, float), np.asarray(y, float)
    edge = T.height(np.clip(x, -C.HALF_X, C.HALF_X), np.full_like(x, C.HALF_Y)) - 0.05
    crest = 70 + 42 * np.exp(-((x - CAP[0]) / 170) ** 2) + 8 * np.sin(x / 47.0) + 5 * np.sin(x / 19.0 + 1.0)
    t = np.clip((y - Y0) / (Y1 - Y0), 0, 1)
    rise = C.smoothstep(0.0, 0.7, t)
    return edge * (1 - rise) + crest * rise - 8 * C.smoothstep(0.75, 1.0, t)


ZC = float(_slope_z(np.array([CAP[0]]), np.array([CAP[1]]))[0])   # temple base level (sets the summit)


def _shelf(x, y):
    """Levelling weight: 1 on the acropolis, easing to 0 on the natural slope over GRADE m."""
    lx, ly = (np.asarray(x, float) - CAP[0]) / FP, (np.asarray(y, float) - CAP[1]) / FP
    x0, x1, y0, y1 = ACROPOLIS
    d = FP * np.hypot(np.maximum(0, np.maximum(x0 - lx, lx - x1)), np.maximum(0, np.maximum(y0 - ly, ly - y1)))
    return C.smoothstep(GRADE, 0.0, d)


def ridge_z(x, y, era):
    """Back-hill surface: the natural slope, levelled to the city's ground (ZC - 0.7) under the acropolis
    from e3, when the city is built; before that the hilltop is untouched."""
    w = _shelf(x, y) if era >= 3 else 0.0
    return _slope_z(x, y) * (1 - w) + (ZC - 0.7) * w


def _hill(coll, mats, era):
    """The back hill continues the block (same width, same cut sides) up toward the backdrop."""
    xs = np.arange(-C.HALF_X, C.HALF_X + 0.1, 4.0)
    ys = np.arange(Y0 - 1.0, Y1 + 0.1, 4.0)
    X, Y = np.meshgrid(xs, ys)
    Z = ridge_z(X, Y, era)
    ny, nx = Z.shape
    i = np.arange(ny - 1)[:, None] * nx + np.arange(nx - 1)[None, :]
    faces = np.stack([i, i + 1, i + 1 + nx, i + nx], -1).reshape(-1, 4)
    hill = C.mesh_obj('back_hill', np.column_stack([X.ravel(), Y.ravel(), Z.ravel()]), faces, coll,
                      [mats['far_ground']], smooth=True)
    sides = [T.section_strip(np.column_stack([np.full_like(ys, C.HALF_X), ys]), (1, 0), Z[:, -1], 80, False),
             T.section_strip(np.column_stack([np.full_like(ys, -C.HALF_X), ys[::-1]]), (-1, 0), Z[::-1, 0], 80, False)]
    T.faces_object('back_hill_sides', sides, coll, mats['strata'])
    return hill


def _castillo(era, weather):
    """Return a bmesh of the temple at real size, stair facing -y (toward Chan)."""
    bm = bmesh.new()
    tiers = TIERS if era >= 4 else TIERS[:5]
    hs = 1.0 if era >= 4 else 0.78
    z = 0.0
    for k, (sx, sy, h) in enumerate(tiers):
        h *= hs
        vs = C.box(bm, 0, 0, z - (2.0 if k == 0 else 0.1), sx, sy, h + (2.0 if k == 0 else 0.1))
        for v in vs:
            if v.co.z > z + h / 2:
                v.co.x *= (sx - 2.2) / sx
                v.co.y *= (sy - 2.2) / sy
        z += h
    top = z
    # grand central stair up the front to the fifth tier
    stair_top = sum(t[2] for t in tiers[:5]) * hs
    n = 28
    for k in range(n):
        zz = stair_top * (k + 1) / n
        depth = 30 * (n - k) / n
        C.box(bm, 0, -TIERS[0][1] / 2 + 14 - depth / 2 + 0.5, -2.0, 13, depth, zz + 2.0)
    red = []
    if era >= 4:
        # upper temple with the stucco frieze band, then the summit building
        C.box(bm, 0, 0, top, 17, 8, 2.0)
        fr = C.box(bm, 0, 0, top + 2.0, 17.6, 8.6, 2.2)
        red += fr
        for k in range(9):  # frieze relief panels
            red += C.box(bm, -7.2 + k * 1.8, -4.45, top + 2.3, 1.1, 0.5, 1.6)
        C.box(bm, 0, 0, top + 4.2, 17.2, 8.2, 0.6)
        C.box(bm, 0, 0.6, top + 4.8, 8.5, 4.2, 4.2)
        red += C.box(bm, 0, 0.6, top + 9.0, 6.0, 1.6, 2.0)   # roof comb
    return bm, {v.index for v in red}


def _pyramid(bm, x, y, base, h, steps, red_top):
    """Secondary temple: stepped body plus a small summit temple (painted red when fresh)."""
    reds = []
    for k in range(steps):
        sx = base - k * base * 0.5 / steps
        vs = C.box(bm, x, y, k * h / steps - 0.3, sx, sx * 0.9, h / steps + 0.3)
        for v in vs:
            if v.co.z > k * h / steps:
                v.co.x = x + (v.co.x - x) * 0.93
                v.co.y = y + (v.co.y - y) * 0.93
    C.box(bm, x, y - base * 0.45, -0.3, base * 0.28, base * 0.5, h * 0.92)   # stair block
    reds += C.box(bm, x, y, h, base * 0.35, base * 0.28, h * 0.28)
    return reds


def _city(coll, mats, era, xf):
    """Plazas, secondary temples, a ballcourt and palace ranges before the great temple, all on the
    acropolis (ground at local z ~ -0.2): the plaza stands 0.7 m proud and the temple rises from it."""
    if era < 3 or era > 6:
        return
    bm = bmesh.new()
    reds = []
    C.box(bm, 0, -18, -2.5, 150, 80, 3.0)            # main plaza
    C.box(bm, -95, 10, -2.5, 50, 60, 2.4)            # west court
    reds += _pyramid(bm, -50, -28, 22, 13.0, 3, True)
    if era >= 4:
        reds += _pyramid(bm, 52, -26, 20, 11.0, 3, True)
        for dx in (-7.5, 7.5):                        # ballcourt
            vs = C.box(bm, 28 + dx, -70, -0.3, 7, 26, 4.3)
            for v in vs:
                if v.co.z > 2 and (v.co.x - 28) * dx < 0:
                    v.co.x -= np.sign(dx) * -2.0
        C.box(bm, -10, -72, -0.3, 46, 11, 6.5)        # palace range on the south side
        C.box(bm, -10, -72, 6.2, 43, 8, 1.6)
        C.box(bm, -98, 15, -0.3, 30, 9, 6.0)          # west palace
        C.box(bm, -98, 15, 5.7, 27, 6, 1.4)
    for f in bm.faces:
        f.material_index = 1 if all(v in reds for v in f.verts) else 0
    main = mats['cap_plaster'] if era <= 4 else mats['cap_plaster_old'] if era == 5 else mats['cap_ruin']
    accent = mats['cap_red'] if era <= 4 else mats['cap_red_old'] if era == 5 else mats['cap_ruin']
    ob = C.bm_obj('capital_city', bm, coll, [main, accent])
    C.add_mod(ob, 'BEVEL', width=0.3, segments=1, limit_method='ANGLE')
    ob.matrix_world = xf


def build(coll, mats, era):
    hill = _hill(coll, mats, era)
    xf = Matrix.Translation((CAP[0], CAP[1], ZC - 0.5)) @ Matrix.Diagonal((FP, FP, FPZ, 1))
    if era < 3:
        return hill, None
    if era == 7:
        bm = bmesh.new()  # a forested mound; the summit temple stones still show
        bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=0.5)
        for v in bm.verts:
            x, y, z = v.co
            v.co = (x * 66, y * 58, max(z, 0) * 2 * 33 - 1.0)
        ob = C.bm_obj('capital_mound', bm, coll, [mats['far_ground']], smooth=True)
        ob.matrix_world = xf
        bm = bmesh.new()
        C.box(bm, 0, 0.6, 30.0, 9, 5, 6.5)
        C.box(bm, 0, 0.6, 36.5, 6, 1.6, 2.0)
        ob = C.bm_obj('capital_top', bm, coll, [mats['cap_ruin']])
        C.add_mod(ob, 'BEVEL', width=0.4, segments=2, limit_method='ANGLE')
        ob.matrix_world = xf
        return hill, xf
    weather = {3: 0.0, 4: 0.0, 5: 0.45, 6: 0.85}[era]
    bm, red = _castillo(era, weather)
    for f in bm.faces:
        f.material_index = 1 if all(v.index in red for v in f.verts) else 0
    main = mats['cap_plaster'] if era <= 4 else mats['cap_plaster_old'] if era == 5 else mats['cap_ruin']
    accent = mats['cap_red'] if era <= 4 else mats['cap_red_old'] if era == 5 else mats['cap_ruin']
    ob = C.bm_obj('capital_temple', bm, coll, [main, accent])
    C.add_mod(ob, 'BEVEL', width=0.35, segments=2, limit_method='ANGLE')
    ob.matrix_world = xf
    _city(coll, mats, era, xf)
    return hill, xf


def summit(era):
    """World position of the temple top (for anchors)."""
    h = 43.0 if era >= 4 else sum(t[2] for t in TIERS[:5]) * 0.78
    if era == 7:
        h = 38.5
    return (CAP[0], CAP[1], ZC - 0.5 + h * FPZ)


def _temple_z(lx, ly, era):
    """Height of the temple (real metres) over local point; trees root on tier tops."""
    if era == 7:
        return 66 * np.sqrt(np.maximum(0, 0.25 - (lx / 66) ** 2 - (ly / 58) ** 2)) - 1.0
    z = np.zeros_like(lx)
    acc = 0.0
    for sx, sy, h in TIERS:
        acc += h
        inside = (np.abs(lx) < sx / 2 - 1.2) & (np.abs(ly) < sy / 2 - 1.2)
        z = np.where(inside, acc, z)
    return z


def tree_sites(era):
    """Forest on the back hill (x, y, z): cleared around the city while it stands,
    taking the temple tiers once it is abandoned."""
    r = C.rng('backhill')
    sp = 7.0
    gx = np.arange(-C.HALF_X + 3, C.HALF_X - 2, sp)
    gy = np.arange(Y0 + 3, Y1 - 8, sp)
    X, Y = np.meshgrid(gx, gy)
    X = X.ravel() + r.uniform(-3, 3, X.size)
    Y = Y.ravel() + r.uniform(-3, 3, Y.size)
    u = r.uniform(0, 1, len(X))
    if era >= 6:  # regrown acropolis: trees spaced for the natural slope leave ground showing on its top and
        r = C.rng('backhill_shelf')  # steep graded front, so fill in three offset grids, short of the temple
        g = [np.meshgrid(gx + ox, gy + oy) for ox, oy in ((sp / 2, 0), (0, sp / 2), (sp / 2, sp / 2))]
        ex, ey = (np.concatenate([m[k].ravel() for m in g]) for k in (0, 1))
        ex, ey = ex + r.uniform(-3, 3, ex.size), ey + r.uniform(-3, 3, ey.size)
        on = (_shelf(ex, ey) > 0) & (np.hypot((ex - CAP[0]) / FP, (ey - CAP[1]) / FP) > 60)
        X, Y, u = np.r_[X, ex[on]], np.r_[Y, ey[on]], np.r_[u, r.uniform(0, 1, on.sum())]
    lx, ly = (X - CAP[0]) / FP, (Y - CAP[1]) / FP
    d = np.hypot(lx, ly)
    Z = ridge_z(X, Y, era)
    keep = np.ones(len(X), bool)
    if 3 <= era <= 5:  # the city's plazas and the cleared ground around them
        wob = 10 * np.sin(lx / 17.0) + 8 * np.sin(ly / 13.0)
        keep &= ~((np.abs(lx + 15) < (135 if era >= 4 else 90) + wob) & (ly > -175 + wob) & (ly < 60 + wob))
    if era >= 6:
        on = (np.abs(lx) < 33) & (np.abs(ly) < 30)
        Z = np.where(on, ZC - 0.5 + FPZ * _temple_z(lx, ly, era), Z)
        top = (np.abs(lx) < 10) & (np.abs(ly) < 8)
        keep &= ~top & (~on | (u < (0.5 if era == 6 else 0.9)))
        if era == 6:
            keep &= (d > 60) | on | (u < 0.5)
    return X[keep], Y[keep], Z[keep]
