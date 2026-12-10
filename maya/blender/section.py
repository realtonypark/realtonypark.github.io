"""Archaeology in the cut faces: cobbles, potsherds, and a house platform's buried floors and wall.

The section is drawn the way model makers draw it: exaggerated so it reads. Natural cobbles are
always there; sherds and the buried construction appear once people live here.
"""
import bmesh
import numpy as np

import common as C
import terrain as T

FACES = {'S': (0.0, -1.0), 'E': (1.0, 0.0)}


def _on_face(face, t, depth, out=0.0):
    """Point on the south (t = x) or east (t = y) face, `depth` m below the surface."""
    if face == 'S':
        x, y = t, -C.HALF_Y - out
        n = (0.0, -1.0)
    else:
        x, y = C.HALF_X + out, t
        n = (1.0, 0.0)
    return np.array([x, y, T.height(np.clip(x, -C.HALF_X, C.HALF_X), np.clip(y, -C.HALF_Y, C.HALF_Y)) - depth]), n


def _blob(bm, center, radii, seed, sub=2):
    r = np.random.default_rng(seed)
    vs = bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1.0)['verts']
    d = r.normal(size=(3, 3))
    for v in vs:
        p = np.array(v.co[:])
        k = 1 + 0.18 * np.sin(p @ d.T * 2.3).sum() / 3
        v.co = center + p * radii * k


def _sherd(bm, center, normal, size, seed):
    """Curved pot fragment, convex face toward the viewer, slightly proud of the face."""
    r = np.random.default_rng(seed)
    g = bmesh.ops.create_grid(bm, x_segments=5, y_segments=4, size=0.5)['verts']
    nx, ny = normal
    rot = r.uniform(-0.6, 0.6)
    for v in g:
        u, w = v.co.x * size * r.uniform(0.9, 1.1), v.co.y * size * 0.7
        u, w = u * np.cos(rot) - w * np.sin(rot), u * np.sin(rot) + w * np.cos(rot)
        bulge = 0.35 * size * (0.25 - (v.co.x ** 2 + v.co.y ** 2))
        if nx == 0:
            v.co = (center[0] + u, center[1] + ny * bulge, center[2] + w)
        else:
            v.co = (center[0] + nx * bulge, center[1] + u, center[2] + w)


def build(coll, mats, era, edge_site):
    r = C.rng('section')
    bm_st = bmesh.new()
    for face, n, span in (('S', 52, (-440, 440)), ('E', 34, (-290, 290))):
        for k in range(n):
            t = r.uniform(*span)
            rad = r.uniform(0.6, 1.7)
            p, _ = _on_face(face, t, r.uniform(3.0, 15.0), -rad * 0.65)
            _blob(bm_st, p, np.array([rad, rad, rad * r.uniform(0.6, 0.9)]), int(r.integers(1 << 30)))
    C.bm_obj('section_cobbles', bm_st, coll, [mats['stone_round']], smooth=True)
    if era == 0:
        return

    # potsherds accumulate with time; densest in the house's midden at the edge site
    count = {1: 8, 2: 14, 3: 20}.get(era, 28)
    bm_sh = bmesh.new()
    bm_dk = bmesh.new()
    ex = edge_site['x']
    for k in range(count):
        if k < count // 2:
            face, t = 'S', ex + r.uniform(8, 24) * r.choice([-1, 1])
        else:
            face = r.choice(['S', 'E'])
            t = r.uniform(-430, 430) if face == 'S' else r.uniform(-280, 280)
        p, nrm = _on_face(face, t, r.uniform(0.9, 4.5), 0.05)
        _sherd(bm_sh if r.random() < 0.7 else bm_dk, p, nrm, r.uniform(1.2, 2.2), int(r.integers(1 << 30)))
    for bm, m in ((bm_sh, 'sherd'), (bm_dk, 'sherd_dark')):
        ob = C.bm_obj(f'section_{m}', bm, coll, [mats[m]], smooth=True)
        C.add_mod(ob, 'SOLIDIFY', thickness=0.22)

    if era < edge_site['from']:
        return
    # the edge farmstead in section: two earlier plaster floors and a buried wall below its platform
    zf = T.height(ex, -C.HALF_Y)
    bm_fl = bmesh.new()
    for x0, x1, dz in ((ex - 9.5, ex + 8.0, 1.9), (ex - 6.0, ex + 11.5, 4.7)):
        C.box(bm_fl, (x0 + x1) / 2, -C.HALF_Y + 0.15, zf - dz, x1 - x0, 0.6, 0.38)
    C.bm_obj('section_floors', bm_fl, coll, [mats['plaster']])
    bm_w = bmesh.new()
    for k in range(4):
        for j, w in enumerate((1.6, 1.3)):
            C.box(bm_w, ex - 8.4 + j * 1.55 + (k % 2) * 0.35, -C.HALF_Y + 0.2, zf - 1.9 - 0.95 * (k + 1),
                  w - 0.12, 0.7, 0.85)
    for k in range(7):
        rad = r.uniform(0.35, 0.65)
        p = np.array([ex + r.uniform(-6, 10), -C.HALF_Y - rad * 0.5, zf - r.uniform(2.4, 4.3)])
        _blob(bm_w, p, np.array([rad, rad, rad * 0.8]), int(r.integers(1 << 30)), sub=1)
    ob = C.bm_obj('section_wall', bm_w, coll, [mats['stone']])
    C.add_mod(ob, 'BEVEL', width=0.1, segments=2, limit_method='ANGLE')
