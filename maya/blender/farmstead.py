"""Farmsteads: site layout (45 house groups) and their models in each condition.

Low stone platforms 0.3-0.8 m, pole-and-thatch houses with hip roofs (Robin, pp. 102, 119-120).
Conditions per era come from eras.state(): occupied, collapsing, ruin, mound.
"""
import bmesh
import numpy as np
from mathutils import Matrix

import common as C
import eras
import terrain as T

# neighbourhoods: centre, count, spread (m)
HOODS = [
    ((250, -30), 8, 95),     # along the stream, facing it (Chan Noohol-like)
    ((185, 195), 7, 80),     # north-east group with a head family
    ((-5, -175), 7, 95),     # south slopes, toward the viewer
    ((-170, -70), 7, 80),    # west slopes above the drainage
    ((-360, 205), 5, 70),    # far north-west
    ((-370, -185), 4, 60),   # south-west rise
    ((-55, 205), 4, 70),     # north flank of the hill
]
LEADS = [(18.0, 62.0), (24.0, 14.0)]   # C-002 / C-003, just east of the Central Group
EDGE_SITE = (96.0, -294.0)             # its platform is cut by the front face (section)
MIN_GAP = 52.0


def _ok(x, y, placed, gap=MIN_GAP):
    if abs(x) > C.HALF_X - 28 or abs(y) > C.HALF_Y - 26:
        return False
    if T.stream_dist(x, y) < 26 or T.channel_dist(x, y) < 22:
        return False
    if np.hypot((x - T.PLATEAU[0]) / (T.PLATEAU[2] + 30), (y - T.PLATEAU[1]) / (T.PLATEAU[3] + 30)) < 1:
        return False
    gx, gy = T.slope(x, y, 4.0)
    if np.hypot(gx, gy) > 0.32:
        return False
    return all(np.hypot(x - p[0], y - p[1]) >= gap for p in placed)


def sites():
    """Deterministic list of 45 site dicts (same in every era)."""
    r = C.rng('farmsteads')
    placed = [EDGE_SITE] + LEADS
    meta = [dict(edge=True), dict(lead=True), dict(lead=True)]
    for (cx, cy), n, spread in HOODS:
        got, tries = 0, 0
        while got < n:
            tries += 1
            s = spread * (1 + tries / 400)
            x, y = cx + r.normal(0, s * 0.6), cy + r.normal(0, s * 0.6)
            if _ok(x, y, placed, MIN_GAP - min(tries / 60, 8)):
                placed.append((x, y))
                meta.append(dict(head=(got == 0 and cy > 150 and cx > 0)))
                got += 1
    out = []
    for (x, y), m in zip(placed, meta):
        gx, gy = T.slope(x, y, 4.0)
        downhill = np.arctan2(-gy, -gx)
        big = m.get('lead') or m.get('head')
        s = dict(x=float(x), y=float(y), jit=float(r.uniform(0, 70)), lead=bool(m.get('lead')),
                 head=bool(m.get('head')), edge=bool(m.get('edge')))
        s['rot'] = 0.0 if s['edge'] else float(downhill + np.pi / 2 + r.normal(0, 0.35))
        s['w'] = float(r.uniform(19, 23) if big else r.uniform(11, 14.5))
        s['d'] = float(r.uniform(14, 17) if big else r.uniform(8, 10.5))
        s['h'] = float(r.uniform(1.1, 1.5) if big else r.choice([0.35, 0.45, 0.55, 0.6, 0.7, 0.8]))
        if s['edge']:
            s['w'], s['d'] = 14.0, 17.0
        s['kitchen'] = bool(big or r.random() < 0.6)
        s['second'] = bool(big or r.random() < 0.25)
        s['seed'] = int(r.integers(1 << 30))
        out.append(s)
    eras.assign(out, T.PLAZA)
    for s in out:
        _footprint(s)
    return out


def _footprint(s):
    """Platform top height, building placements and hearth point (local -> world)."""
    c, sn = np.cos(s['rot']), np.sin(s['rot'])
    w, d = s['w'], s['d']
    corners = np.array([(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)])
    wx = s['x'] + corners[:, 0] * c - corners[:, 1] * sn
    wy = s['y'] + corners[:, 0] * sn + corners[:, 1] * c
    zs = T.height(np.clip(wx, -C.HALF_X, C.HALF_X), np.clip(wy, -C.HALF_Y, C.HALF_Y))
    s['z_low'] = float(zs.min()) - 0.6
    s['zg'] = float(T.height(s['x'], s['y']))
    s['z_top'] = s['zg'] + s['h']   # built at real height, then stretched by EXAG (see build)
    r = np.random.default_rng(s['seed'])
    big = s['lead'] or s['head']
    blds = [('house', -w * 0.12, d * 0.12, (7.5 if big else r.uniform(5.8, 7.0)), (4.4 if big else r.uniform(3.6, 4.2)), 0.0)]
    if s['kitchen']:
        blds.append(('kitchen', w * 0.30, -d * 0.18, r.uniform(3.2, 3.8), r.uniform(2.8, 3.2), np.pi / 2))
    if s['second']:
        blds.append(('house', -w * 0.30 if big else w * 0.28, -d * 0.28 if big else d * 0.2,
                     r.uniform(4.8, 5.6), r.uniform(3.2, 3.6), np.pi / 2 if big else 0.0))
    if big:
        blds.append(('house', w * 0.05, -d * 0.36, 6.4, 3.8, 0.0))
    s['blds'] = blds
    # hearth smoke rises through the kitchen thatch (or the house when there is no kitchen)
    kind, lx, ly, bl, bw, br = next((b for b in blds if b[0] == 'kitchen'), blds[0])
    hz = s['z_top'] + _wall_h(kind) + _roof_h(bw)
    s['hearth'] = (s['x'] + lx * c - ly * sn, s['y'] + lx * sn + ly * c, _up(s, hz))
    s['center'] = (s['x'], s['y'], _up(s, s['z_top']))
    s['orchard'] = [(s['x'] + rr * np.cos(a), s['y'] + rr * np.sin(a))
                    for a, rr in zip(r.uniform(0, 2 * np.pi, 5), r.uniform(max(w, d) * 0.8, max(w, d) * 1.6, 5))]


def _up(s, z):
    """Where a real height on site s ends up once the site is stretched by EXAG."""
    return s['zg'] + (z - s['zg']) * T.EXAG


def _wall_h(kind):
    return 1.9 if kind == 'house' else 1.5


def _roof_h(bw, pitch=np.radians(54), over=0.6):
    return (bw / 2 + over) * np.tan(pitch)


# ---------------------------------------------------------------- models

def _platform(s, state):
    """Stone platform; the edge site is clipped flush with the front cut face."""
    w, d = s['w'], s['d']
    ztop = s['z_top'] - (0.25 if state == 'ruin' else 0.0)
    bm = bmesh.new()
    C.box(bm, 0, 0, s['z_low'], w, d, ztop - s['z_low'])
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.35 if state != 'ruin' else 0.8, segments=2, affect='EDGES')
    return bm


def _roof(bl, bw, z0, sag=0.0, rnd=None):
    """Hip roof as a thick, softened thatch shell. sag > 0 collapses it."""
    over = 0.6
    L, W = bl / 2 + over, bw / 2 + over
    hgt = _roof_h(bw)
    ridge = max(L - W, 0.25)
    bm = bmesh.new()
    v = [bm.verts.new(p) for p in [(-L, -W, 0), (L, -W, 0), (L, W, 0), (-L, W, 0),
                                   (-ridge, 0, hgt), (ridge, 0, hgt)]]
    for f in [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)]:
        bm.faces.new([v[i] for i in f])
    bmesh.ops.subdivide_edges(bm, edges=list(bm.edges), cuts=3, use_grid_fill=True)
    for vert in bm.verts:
        x, y, z = vert.co
        z += 0.12 * np.sin(x * 2.1 + y * 1.3)  # uneven thatch
        if sag:
            t = 1 - z / hgt
            z = z * (1 - sag) - sag * 0.8 * (1 - abs(x) / L) * (1 - t)
            if rnd is not None:
                z += rnd.normal(0, 0.25 * sag)
            x *= 1 + 0.08 * sag
        vert.co = (x, y, z + z0)
    return bm


def _walls(bl, bw, z0, hgt):
    bm = bmesh.new()
    C.box(bm, 0, 0, z0 - 0.3, bl, bw, hgt + 0.3)
    bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > 0.1],
                    offset=min(bw, bl) * 0.35, segments=3, affect='EDGES')
    return bm


def _xf(s):
    return Matrix.Translation((s['x'], s['y'], 0)) @ Matrix.Rotation(s['rot'], 4, 'Z')


def build(sites_, era, coll, mats):
    """Add every farmstead in its condition for `era`."""
    for s in sites_:
        before = set(coll.objects)
        _site(s, era, coll, mats)
        C.stretch_z(set(coll.objects) - before, s['zg'], T.EXAG)


def _site(s, era, coll, mats):
    st = eras.state(s, era)
    if st == 'absent':
        return
    name = s['id']
    xf = _xf(s)
    if st == 'mound':
        _mound(s, coll, mats, xf)
        return
    bm = _platform(s, st)
    top_mat = 1 if st in ('occupied', 'collapsing') else 2
    ob = C.bm_obj(f'{name}_platform', bm, coll, [mats['platform'], mats['patio'], mats['ruin_top']])
    for p in ob.data.polygons:
        if p.normal.z > 0.7:
            p.material_index = top_mat
    ob.matrix_world = xf
    if s['edge']:
        _clip_front(ob)
    if st == 'ruin':
        return
    rnd = np.random.default_rng(s['seed'] + era)
    for k, (kind, lx, ly, bl, bw, br) in enumerate(s['blds']):
        bx = Matrix.Translation((lx, ly, 0)) @ Matrix.Rotation(br, 4, 'Z')
        fallen = st == 'collapsing' and k > 0 and rnd.random() < 0.35
        house(coll, mats, f'{name}_{k}', xf @ bx, s['z_top'], bl, bw, kind, st, rnd, roof=not fallen)
    if st == 'occupied':
        _hearth(s, coll, mats, xf)


def house(coll, mats, name, xf, z0, bl, bw, kind='house', st='occupied', rnd=None, roof=True):
    """Walls (daub or poles) and a thatched hip roof; 'collapsing' lowers walls and sags the roof."""
    rnd = rnd or np.random.default_rng(0)
    wall_h = _wall_h(kind) * (0.55 if st == 'collapsing' else 1.0)
    w_ob = C.bm_obj(f'{name}_walls', _walls(bl, bw, z0, wall_h), coll,
                    [mats['daub'] if kind == 'house' else mats['poles']])
    w_ob.matrix_world = xf
    if not roof:
        return
    sag = rnd.uniform(0.35, 0.55) if st == 'collapsing' else 0.0
    r_ob = C.bm_obj(f'{name}_roof', _roof(bl, bw, z0 + wall_h, sag, rnd), coll,
                    [mats['thatch_old'] if sag else mats['thatch']], smooth=True)
    C.add_mod(r_ob, 'SOLIDIFY', thickness=0.32, offset=-1.0)
    C.add_mod(r_ob, 'SUBSURF', levels=1, render_levels=2)
    tilt = Matrix.Rotation(rnd.uniform(-0.12, 0.12), 4, 'X') if sag else Matrix()
    r_ob.matrix_world = xf @ tilt


def _hearth(s, coll, mats, xf):
    lx, ly = s['w'] * 0.05, s['d'] * 0.38 * (1 if s['edge'] else -1)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.45,
                               matrix=Matrix.Translation((lx, ly, s['z_top'] + 0.05)))
    ob = C.bm_obj(f"{s['id']}_hearth", bm, coll, [mats['ember']])
    ob.matrix_world = xf


def _mound(s, coll, mats, xf):
    """Today: a grassed rubble mound where the platform stood."""
    w, d = s['w'] * 1.15, s['d'] * 1.15
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=10, radius=0.5)
    zb = T.height(s['x'], s['y'])
    for v in bm.verts:
        x, y, z = v.co
        v.co = (x * w, y * d, max(z, -0.05) * s['h'] * 2.4 + zb - 0.2)
    ob = C.bm_obj(f"{s['id']}_mound", bm, coll, [mats['mound']], smooth=True)
    ob.matrix_world = xf


def _clip_front(ob):
    """Flatten any vertex beyond the front face onto it (the section cut)."""
    mw = ob.matrix_world
    inv = mw.inverted()
    for v in ob.data.vertices:
        wco = mw @ v.co
        if wco.y < -C.HALF_Y:
            wco.y = -C.HALF_Y
            v.co = inv @ wco
