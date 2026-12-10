"""Trees, palms, shrubs and fruit trees: modelled once as clumped crowns, instanced everywhere.

Model-maker trees: visible trunks, irregular clustered crowns (no lollipops), varied greens.
Candidate positions are fixed; an era only decides which stand and how grown they are,
so persisting forest is identical across eras.
"""
import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

import common as C
import eras
import landcover as LC
import terrain as T

# name, height, crown width, clumps, crown shape, leaf material. Keep names in sorted order:
# instances pick a child of the asset collection by its index in name order.
KINDS = [
    ('t0_broadleaf', 15.0, 12.0, 9, 'dome', 'leaf_forest'),
    ('t1_tall', 21.0, 11.0, 10, 'tall', 'leaf_forest'),
    ('t2_ceiba', 29.0, 22.0, 13, 'umbrella', 'leaf_ceiba'),
    ('t3_palm', 13.0, 9.0, 13, 'palm', 'leaf_palm'),
    ('t4_cecropia', 16.0, 8.0, 6, 'sparse', 'leaf_light'),
    ('t5_small', 8.0, 7.0, 6, 'dome', 'leaf_forest'),
    ('t6_shrub', 3.2, 4.0, 4, 'shrub', 'leaf_shrub'),
    ('t7_scrub', 2.0, 3.0, 3, 'shrub', 'leaf_shrub'),
    ('t8_fruit', 7.0, 7.5, 8, 'round', 'leaf_fruit'),
    ('t9a_broad', 17.0, 15.0, 12, 'dome', 'leaf_forest'),        # wide, flat-topped canopy tree
    ('t9b_slim', 23.0, 9.0, 9, 'tall', 'leaf_dark'),             # narrow, dark-leaved
    ('t9c_emergent', 37.0, 21.0, 12, 'umbrella', 'leaf_emergent'),   # mahogany-like, above the canopy
]
assert [k[0] for k in KINDS] == sorted(k[0] for k in KINDS)
IDX = {k[0]: i for i, k in enumerate(KINDS)}


def _noise3(p, seed):
    r = np.random.default_rng(seed)
    out = np.zeros(len(p))
    for f, a in ((0.6, 1.0), (1.3, 0.5), (2.9, 0.25)):
        d = r.normal(size=(4, 3))
        ph = r.uniform(0, 6.28, 4)
        out += a * np.sin(p @ d.T * f + ph).mean(axis=1)
    return out


def _clump(bm, center, radii, seed, clump_layer, val, subdiv=3):
    ret = bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=1.0)
    vs = ret['verts']
    P = np.array([v.co[:] for v in vs])
    n = _noise3(P * 1.7, seed)
    P = P * (1 + 0.22 * n)[:, None]
    P[:, 2] = np.where(P[:, 2] < -0.3, -0.3 + (P[:, 2] + 0.3) * 0.4, P[:, 2])  # flatter undersides
    P = P * np.asarray(radii)[None] + np.asarray(center)[None]
    for v, co in zip(vs, P):
        v.co = co
    for f in {f for v in vs for f in v.link_faces}:
        f[clump_layer] = val
    return vs


def _cyl(bm, cl, a, b, r0, r1, seg=7):
    """Trunk or branch; tagged clump = -1 so it takes the bark material."""
    a, b = Vector(a), Vector(b)
    d = b - a
    rot = d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    m = Matrix.Translation(a) @ rot
    vs = bmesh.ops.create_cone(bm, cap_ends=False, segments=seg, radius1=r0, radius2=r1, depth=d.length,
                               matrix=m @ Matrix.Translation((0, 0, d.length / 2)))['verts']
    for f in {f for v in vs for f in v.link_faces}:
        f[cl] = -1.0


def _tree(kind, coll, mats):
    name, h, w, n, shape, leaf = kind
    r = C.rng(name)
    bm = bmesh.new()
    cl = bm.faces.layers.float.new('clump')
    trunk_top = h * (0.55 if shape in ('dome', 'round') else 0.62 if shape == 'tall' else 0.82)
    if shape == 'shrub':
        trunk_top = 0.3
    if shape != 'shrub':
        lean = r.normal(0, 0.04, 2) * h
        _cyl(bm, cl, (0, 0, -0.5), (lean[0], lean[1], trunk_top), h * 0.028 + 0.12, h * 0.012 + 0.05)
    if shape == 'palm':
        _fronds(bm, (lean[0], lean[1], trunk_top), w / 2, r, cl)
    else:
        for k in range(n):
            if shape == 'umbrella':
                a, rr = r.uniform(0, 6.28), w / 2 * np.sqrt(r.uniform(0.0, 1.0))
                c = (np.cos(a) * rr, np.sin(a) * rr, trunk_top + r.uniform(-0.5, 2.0))
                rad = np.array([1.0, 1.0, 0.55]) * r.uniform(3.2, 4.6)
            elif shape == 'tall':
                a = r.uniform(0, 6.28)
                rr = w / 2 * r.uniform(0.1, 0.65)
                c = (np.cos(a) * rr, np.sin(a) * rr, trunk_top + r.uniform(-1.5, h - trunk_top - 2.5))
                rad = np.array([1.0, 1.0, 0.8]) * r.uniform(2.6, 3.8)
            elif shape == 'sparse':
                a = r.uniform(0, 6.28)
                rr = w / 2 * r.uniform(0.3, 0.8)
                c = (np.cos(a) * rr, np.sin(a) * rr, trunk_top + r.uniform(-2.5, h - trunk_top - 1.5))
                rad = np.array([1.0, 1.0, 0.45]) * r.uniform(1.8, 2.6)
            elif shape == 'shrub':
                a = r.uniform(0, 6.28)
                rr = w / 2 * r.uniform(0.0, 0.55)
                c = (np.cos(a) * rr, np.sin(a) * rr, h * r.uniform(0.35, 0.6))
                rad = np.array([1.0, 1.0, 0.75]) * w * r.uniform(0.28, 0.38)
            else:  # dome / round
                a = r.uniform(0, 6.28)
                el = r.uniform(0.0, 1.0)
                rr = w / 2 * 0.6 * np.sqrt(1 - el * el)
                c = (np.cos(a) * rr, np.sin(a) * rr, trunk_top + (h - trunk_top) * (0.35 + 0.45 * el))
                rad = np.array([1.0, 1.0, 0.8]) * w * (0.27 if shape == 'dome' else 0.33) * r.uniform(0.8, 1.15)
            if shape not in ('shrub',):
                _cyl(bm, cl, (0, 0, trunk_top - 0.5), (c[0] * 0.8, c[1] * 0.8, c[2] - rad[2] * 0.5), 0.12 * h / 15, 0.05)
            _clump(bm, c, rad, int(r.integers(1 << 20)), cl, float(r.uniform(0, 1)) * 0.7 + 0.3 * (c[2] / h),
                   subdiv=2 if shape in ('shrub', 'sparse') else 3)
    for f in bm.faces:
        f.material_index = 0 if f[cl] < 0 else 1
        f.smooth = True
    return C.bm_obj(name, bm, coll, [mats['bark'], mats[leaf]])  # 'clump' becomes a face attribute


def _fronds(bm, top, length, r, cl):
    for k in range(13):
        a = k / 13 * 6.28 + r.normal(0, 0.15)
        droop = r.uniform(0.6, 1.2)
        pts = []
        for t in np.linspace(0, 1, 7):
            rr = length * t
            z = top[2] + 2.2 * t - droop * 4.0 * t * t
            pts.append((top[0] + np.cos(a) * rr, top[1] + np.sin(a) * rr, z))
        side = np.array([-np.sin(a), np.cos(a), 0.0])
        verts = []
        for i, p in enumerate(pts):
            wdt = 0.9 * np.sin(np.pi * min(1, (i + 0.5) / 6.5)) + 0.1
            verts.append(bm.verts.new(np.array(p) + side * wdt))
            verts.append(bm.verts.new(np.array(p) - side * wdt + np.array([0, 0, -0.25 * wdt])))
            verts.append(bm.verts.new(np.array(p) + np.array([0, 0, 0.18 * wdt])))
        for i in range(len(pts) - 1):
            a0, b0 = 3 * i, 3 * (i + 1)
            for u, v in ((0, 2), (2, 1)):
                f = bm.faces.new([verts[a0 + u], verts[b0 + u], verts[b0 + v], verts[a0 + v]])
                f[cl] = float(r.uniform(0.3, 1.0))
    # crown shaft
    ret = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.7,
                                     matrix=Matrix.Translation(top) @ Matrix.Diagonal((1, 1, 1.4, 1)))
    for f in {f for v in ret['verts'] for f in v.link_faces}:
        f[cl] = 0.2


def assets(mats):
    coll = C.assets('tree_assets')
    if len(coll.objects):
        return coll
    for k in KINDS:
        _tree(k, coll, mats)
    return coll


def _candidates():
    """Fixed tree and shrub candidates over the whole block."""
    r = C.rng('trees')
    out = {}
    for name, sp in (('tree', 6.4), ('shrub', 4.2)):
        gx = np.arange(-C.HALF_X + sp / 2, C.HALF_X, sp)
        gy = np.arange(-C.HALF_Y + sp / 2, C.HALF_Y, sp)
        X, Y = np.meshgrid(gx, gy)
        X = X.ravel() + r.uniform(-0.45, 0.45, X.size) * sp
        Y = Y.ravel() + r.uniform(-0.45, 0.45, Y.size) * sp
        n = len(X)
        out[name] = dict(x=X, y=Y, rot=r.uniform(0, 6.28, n), s=r.uniform(0.75, 1.2, n),
                         u=r.uniform(0, 1, n), u2=r.uniform(0, 1, n), tilt=r.normal(0, 0.04, (n, 2)))
    return out


def _forest_kind(c):
    """Species mix: two broadleaf and two tall forms, cecropia and small trees, cohune palms in low
    wet ground, and emergents (ceiba, mahogany-like) standing above the canopy."""
    ds = T.stream_dist(c['x'], c['y'])
    low = np.clip(1 - ds / 90, 0, 1)
    u = c['u2']
    kind = np.select([u < 0.22, u < 0.40, u < 0.56, u < 0.70, u < 0.80],
                     [IDX['t0_broadleaf'], IDX['t9a_broad'], IDX['t1_tall'], IDX['t9b_slim'], IDX['t4_cecropia']],
                     IDX['t5_small'])
    kind = np.where(c['u'] < 0.08 + 0.25 * low, IDX['t3_palm'], kind)
    kind = np.where((c['u'] > 0.955) & (c['u'] <= 0.975), IDX['t9c_emergent'], kind)
    kind = np.where(c['u'] > 0.975, IDX['t2_ceiba'], kind)
    return kind


def _shape(c, kind):
    """Per-tree size: stands of taller and lower canopy, and crowns that vary in height and spread."""
    r = C.rng('tree_shape')
    n = len(c['x'])
    stand = 1.0 + 0.16 * np.clip(_noise3(np.column_stack([c['x'], c['y'], np.zeros(n)]) / 55.0, 7), -1.2, 1.2)
    tall = r.uniform(0.85, 1.2, n)
    wide = r.uniform(0.85, 1.15, n)
    big = np.isin(kind, [IDX['t2_ceiba'], IDX['t9c_emergent']])
    stand = np.where(big, r.uniform(1.0, 1.2, n), stand)   # emergents clear the canopy wherever they stand
    return np.column_stack([wide * stand, wide * stand, tall * stand])


def build(sites, era, land, coll, mats, excl):
    """Scatter vegetation for `era`. excl(x, y) -> bool array of no-grow spots (architecture)."""
    src = assets(mats)
    cand = _candidates()
    c = cand['tree']
    age = LC.sample(land['age'], c['x'], c['y'])
    bare = LC.sample(land['bare'], c['x'], c['y'])
    field = LC.sample(land['field'], c['x'], c['y'])
    ds = T.stream_dist(c['x'], c['y'])
    kind = _forest_kind(c)
    kind = np.where((age < 3) & (kind == IDX['t9c_emergent']), IDX['t1_tall'], kind)  # emergents need old forest
    grow = np.select([age >= 3, age == 2, age == 1], [1.0, 0.62, 0.36], 0.0) * c['s']
    keep = (grow > 0) & (c['u'] < np.select([age == 1, age == 2], [0.4, 0.75], 1.0))
    # milpa farmers leave a few useful trees standing in the fields
    kept_in_field = (field > 0.5) & (c['u'] > 0.965) & (kind != IDX['t2_ceiba'])
    grow = np.where(kept_in_field, c['s'], grow)
    keep |= kept_in_field
    keep &= (bare < 0.3) & (ds > 6.5) & ~excl(c['x'], c['y'])
    pts = [np.column_stack([c['x'], c['y'], T.height(c['x'], c['y']) - 0.3])[keep]]
    shape = _shape(c, kind) * grow[:, None]
    idx, scl, rot, tilt = [kind[keep]], [shape[keep]], [c['rot'][keep]], [c['tilt'][keep]]

    sh = cand['shrub']
    a2 = LC.sample(land['age'], sh['x'], sh['y'])
    b2 = LC.sample(land['bare'], sh['x'], sh['y'])
    f2 = LC.sample(land['field'], sh['x'], sh['y'])
    dens = np.select([a2 == 0, a2 == 1, a2 == 2, a2 >= 3], [0.07 * (f2 < 0.5), 0.8, 0.45, 0.22], 0.0)
    k2 = (sh['u'] < dens) & (b2 < 0.3) & (T.stream_dist(sh['x'], sh['y']) > 5) & ~excl(sh['x'], sh['y'])
    pts.append(np.column_stack([sh['x'], sh['y'], T.height(sh['x'], sh['y']) - 0.15])[k2])
    idx.append(np.where(sh['u2'][k2] < 0.5, IDX['t6_shrub'], IDX['t7_scrub']))
    scl.append(np.repeat((sh['s'][k2] * np.where(a2[k2] == 1, 0.8, 1.1))[:, None], 3, 1))
    rot.append(sh['rot'][k2])
    tilt.append(sh['tilt'][k2])

    # fruit trees around occupied houses (and outliving them a while)
    r = C.rng('orchard')
    for s in sites:
        st = eras.state(s, era)
        for k, (ox, oy) in enumerate(s['orchard']):
            if st == 'occupied' or (st in ('collapsing', 'ruin') and k % 2 == 0):
                z = T.height(ox, oy)
                pts.append(np.array([[ox, oy, z - 0.2]]))
                idx.append(np.array([IDX['t8_fruit'] if k % 3 else IDX['t3_palm']]))
                scl.append(np.full((1, 3), r.uniform(0.8, 1.1) * (0.85 if st == 'ruin' else 1.0)))
                rot.append(np.array([r.uniform(0, 6.28)]))
                tilt.append(np.zeros((1, 2)))
    P = np.vstack(pts)
    ob = C.scatter('vegetation', coll, src, P, np.concatenate(idx), np.concatenate(rot),
                   np.vstack(scl), np.vstack(tilt))
    return ob, len(P)


def build_back(coll, mats, x, y, z, scale):
    """Forced-perspective forest on the back hill (same tree models, smaller)."""
    src = assets(mats)
    r = C.rng('backtrees')
    n = len(x)
    u = r.uniform(0, 1, n)
    kind = np.select([u < 0.25, u < 0.45, u < 0.65, u < 0.88], [IDX['t0_broadleaf'], IDX['t9a_broad'],
                     IDX['t1_tall'], IDX['t9b_slim']], IDX['t3_palm'])
    kind = np.where(u > 0.95, IDX['t9c_emergent'], kind)
    kind = np.where(u > 0.975, IDX['t2_ceiba'], kind)
    return C.scatter('back_trees', coll, src, np.column_stack([x, y, z - 0.3 * scale]), kind,
                     r.uniform(0, 6.28, n), scale * r.uniform(0.8, 1.2, n), r.normal(0, 0.04, (n, 2)))


# ---------------------------------------------------------------- milpa

MAIZE = [('m0_green', 'maize', True), ('m1_tassel', 'maize', True), ('m2_dry', 'maize_dry', True),
         ('m3_young', 'maize', False)]


def _maize_hill(name, leaf, tassel, coll, mats, r):
    """One planting hill: three stalks with arching leaves (a dry hill droops)."""
    bm = bmesh.new()
    cl = bm.faces.layers.float.new('clump')
    dry = name == 'm2_dry'
    hgt = 0.9 if name == 'm3_young' else 2.4
    for k in range(3):
        a = k * 2.1 + r.uniform(-0.3, 0.3)
        base = np.array([0.28 * np.cos(a), 0.28 * np.sin(a), 0.0])
        lean = r.normal(0, 0.06, 2) + (np.array([0.25, 0.0]) if dry else 0)
        top = base + np.array([lean[0] * hgt, lean[1] * hgt, hgt])
        _cyl(bm, cl, base, top, 0.045, 0.025, 5)
        for j in range(7 if hgt > 1 else 4):
            t = 0.18 + 0.7 * j / 6
            p0 = base + (top - base) * t
            ang = r.uniform(0, 6.28)
            d = np.array([np.cos(ang), np.sin(ang), 0.0])
            side = np.array([-d[1], d[0], 0.0])
            L = (0.75 if hgt > 1 else 0.35) * r.uniform(0.8, 1.15)
            pts = [p0 + d * L * s + np.array([0, 0, (0.35 * s - (0.75 if dry else 0.55) * s * s) * L])
                   for s in np.linspace(0, 1, 4)]
            vs = []
            for i, p in enumerate(pts):
                wdt = 0.07 * (1 - i / 4) + 0.02
                vs.append((bm.verts.new(p + side * wdt), bm.verts.new(p - side * wdt)))
            for i in range(3):
                f = bm.faces.new([vs[i][0], vs[i + 1][0], vs[i + 1][1], vs[i][1]])
                f[cl] = float(r.uniform(0.2, 1.0))
        if tassel and hgt > 1:
            vs = bmesh.ops.create_cone(bm, cap_ends=True, segments=5, radius1=0.08, radius2=0.0, depth=0.3,
                                       matrix=Matrix.Translation(top + np.array([0, 0, 0.12])))['verts']
            for f in {f for v in vs for f in v.link_faces}:
                f[cl] = -2.0
    for f in bm.faces:
        f.material_index = 0 if f[cl] == -1 else (2 if f[cl] == -2 else 1)
        f.smooth = True
    return C.bm_obj(name, bm, coll, [mats[leaf], mats[leaf], mats['tassel']])


def maize_assets(mats):
    coll = C.assets('maize_assets')
    if not len(coll.objects):
        r = C.rng('maize_model')
        for name, leaf, tassel in MAIZE:
            _maize_hill(name, leaf, name == 'm1_tassel' or name == 'm2_dry', coll, mats, r)
    return coll


def build_maize(land, coll, mats, terraces_ob):
    """Milpa planted in hills on a rough grid; plants sit on terrace treads where there are walls."""
    from mathutils.bvhtree import BVHTree
    src = maize_assets(mats)
    r = C.rng('maize')
    sp = 2.05
    gx = np.arange(-C.HALF_X + 1, C.HALF_X - 1, sp)
    gy = np.arange(-C.HALF_Y + 1, C.HALF_Y - 1, sp)
    X, Y = np.meshgrid(gx, gy)
    n = X.size
    x = X.ravel() + r.uniform(-0.3, 0.3, n)
    y = Y.ravel() + r.uniform(-0.3, 0.3, n)
    rot, scl, u = r.uniform(0, 6.28, n), r.uniform(0.85, 1.15, n), r.uniform(0, 1, n)
    keep = (LC.sample(land['field'], x, y) > 0.5) & (u > 0.06)
    x, y, rot, scl = x[keep], y[keep], rot[keep], scl[keep]
    st = LC.sample(land['stage'], x, y)
    idx = np.select([st < 0.15, st < 0.5, st < 0.75], [3, 0, 1], 2)
    z = T.height(x, y)
    if terraces_ob is not None:
        dg = bpy.context.evaluated_depsgraph_get()
        bvh = BVHTree.FromObject(terraces_ob, dg)
        down = Vector((0, 0, -1))
        for i in range(len(x)):
            hit = bvh.ray_cast(Vector((x[i], y[i], z[i] + 8.0)), down, 12.0)[0]
            if hit is not None and hit.z > z[i]:
                z[i] = hit.z
    print(f'[maize] {len(x)} hills')
    if not len(x):
        return None
    return C.scatter('milpa', coll, src, np.column_stack([x, y, z - 0.05]), idx, rot, scl)
