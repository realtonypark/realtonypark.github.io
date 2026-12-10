"""The hilltop Central Group and West Plaza: a community centre, never grand (Robin, pp. 94-95, 153-172).

E-Group: single west pyramid (5.6 m, Chan's tallest) facing a long low east platform with three
small structures. Leader's residence north, vaulted Structure 6 south, larger West Plaza west.
Grows from a cleared ritual plaza (e1) to the full group (e4); stelae and shrine in e5;
a tended shrine fire in e6; grassed mounds and an excavation today (e7).
"""
import bmesh
import numpy as np
from mathutils import Matrix

import common as C
import farmstead
import terrain as T

PX, PY = T.PLAZA
PLAZA_SIZE = 34.0                       # 1,154 m^2 (Robin, p. 153)
WEST_PYR = (PX - 26.0, PY)              # centre of the west pyramid
EAST_PLAT = (PX + 21.5, PY)
RESIDENCE = (PX, PY + 24.5)
STR6 = (PX, PY - 23.5)
WEST_PLAZA = (PX - 59.0, PY + 2.0)      # 48 x 40 m = 1,920 m^2 (Robin, p. 153)
STELA1 = (PX - 13.5, PY - 4.0)          # Central plaza, before the west pyramid
STELA2 = (WEST_PLAZA[0] + 12.0, WEST_PLAZA[1] + 6.0)   # found in the West Plaza (Robin, p. 80)
SHRINE = (PX + 4.0, PY + 1.0)           # 2.6 x 2.0 m, 0.2 m high (Robin, p. 171)
EAST_TOPS = [(EAST_PLAT[0], PY + dy) for dy in (-10.5, 0.0, 10.5)]

PYR_H = {2: 2.4, 3: 4.2, 4: 5.6, 5: 5.6, 6: 5.6}
EAST_H = {2: 0.9, 3: 1.4, 4: 2.0, 5: 2.0, 6: 2.0}


def z0():
    """Plateau ground level. Buildings stand at plaza-floor level (z0 + 0.6) with bases sunk to z0 - 0.3."""
    return T.height(PX, PY)


def _frustum(bm, cx, cy, zb, sx, sy, h, inset):
    """Box whose top is inset (battered walls)."""
    vs = C.box(bm, cx, cy, zb, sx, sy, h)
    for v in vs:
        if v.co.z > zb + h / 2:
            v.co.x = cx + (v.co.x - cx) * (sx - 2 * inset) / sx
            v.co.y = cy + (v.co.y - cy) * (sy - 2 * inset) / sy
    return vs


def _stairs(bm, cx, cy, zb, h, width, run, direction):
    """Straight stair up a face; direction = unit (dx, dy) pointing away from the building."""
    n = max(3, int(round(h / 0.45)))
    dx, dy = direction
    for k in range(n):
        top = h * (k + 1) / n
        depth = run * (n - k) / n
        ox, oy = cx + dx * depth / 2, cy + dy * depth / 2
        sx, sy = (width, depth) if dx == 0 else (depth, width)
        C.box(bm, ox, oy, zb - 0.9, sx, sy, top + 0.9)   # base 0.3 m into the plateau (zb = plaza level)


def _finish(name, bm, coll, mat, bevel=0.12):
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.001)
    ob = C.bm_obj(name, bm, coll, [mat])
    C.add_mod(ob, 'BEVEL', width=bevel, segments=2, limit_method='ANGLE')
    return ob


def _plaza(coll, mats, era):
    z = z0()
    bm = bmesh.new()
    s = PLAZA_SIZE
    _frustum(bm, PX, PY, z - 2.5, s, s, 3.1, 0.2)
    if era >= 4:
        wz = T.height(*WEST_PLAZA)
        _frustum(bm, WEST_PLAZA[0], WEST_PLAZA[1], min(wz, z) - 2.5, 48, 40, z - min(wz, z) + 2.5 + 0.2, 0.2)
    _finish('plaza', bm, coll, mats['floor'], 0.25)


def _west_pyramid(coll, mats, era):
    h = PYR_H[era]
    z = z0() + 0.6
    bm = bmesh.new()
    tiers = 3 if era < 4 else 4
    sx, sy = (12, 11) if era == 2 else (18, 17)
    th = h / tiers
    for k in range(tiers):
        _frustum(bm, WEST_PYR[0] - k * 0.4, WEST_PYR[1], z + k * th - (0.9 if k == 0 else 0),
                 sx - k * 3.4, sy - k * 3.4, th + (0.9 if k == 0 else 0.05), 0.35)
    _stairs(bm, WEST_PYR[0] + (sx - 3.4 * (tiers - 1)) / 2 - 0.4, WEST_PYR[1], z, h, 5.0,
            (sx - (sx - 3.4 * (tiers - 1))) / 2 + 1.2, (1, 0))
    _finish('west_pyramid', bm, coll, mats['plaster'])


def _east_platform(coll, mats, era):
    h = EAST_H[era]
    z = z0() + 0.6
    bm = bmesh.new()
    _frustum(bm, EAST_PLAT[0], EAST_PLAT[1], z - 0.9, 9, 32 if era >= 3 else 20, h + 0.9, 0.3)
    _stairs(bm, EAST_PLAT[0] - 4.5, EAST_PLAT[1], z, h, 6.0, 2.2, (-1, 0))
    tops = EAST_TOPS if era >= 3 else EAST_TOPS[1:2]
    for (x, y) in tops:
        _frustum(bm, x, y, z + h - 0.05, 5.5, 6.0, 1.0, 0.2)
    _finish('east_platform', bm, coll, mats['plaster'])
    if era <= 5:  # perishable shrines on the three small structures
        for k, (x, y) in enumerate(tops):
            xf = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(np.pi / 2, 4, 'Z')
            farmstead.house(coll, mats, f'east_shrine_{k}', xf, z + h + 0.95, 4.2, 3.2, 'kitchen')
    # Altar 3: a single round stone before the central structure
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=0.9, radius2=0.9, depth=0.5,
                          matrix=Matrix.Translation((EAST_PLAT[0] - 6.0, EAST_PLAT[1], z + 0.25)))
    _finish('altar3', bm, coll, mats['stela'], 0.08)


def _residence(coll, mats, era):
    z = z0() + 0.6
    h = 1.0 if era == 3 else 1.6
    bm = bmesh.new()
    _frustum(bm, RESIDENCE[0], RESIDENCE[1], z - 0.9, 26, 12, h + 0.9, 0.3)
    _stairs(bm, RESIDENCE[0], RESIDENCE[1] - 6, z, h, 7.0, 2.4, (0, -1))
    _finish('residence', bm, coll, mats['plaster'])
    if era <= 5:
        houses = [(-6.0, 1.0, 8.0, 4.4)] + ([(7.0, 1.5, 6.5, 4.0)] if era >= 4 else [])
        for k, (dx, dy, bl, bw) in enumerate(houses):
            xf = Matrix.Translation((RESIDENCE[0] + dx, RESIDENCE[1] + dy, 0))
            farmstead.house(coll, mats, f'residence_{k}', xf, z + h, bl, bw, 'house')


def _structure6(coll, mats, era):
    """Chan's only vaulted masonry building: walls, medial moulding, sloping vault mass, 3 doors north."""
    z = z0() + 0.6
    cx, cy = STR6
    bm = bmesh.new()
    _frustum(bm, cx, cy, z - 0.9, 18, 10, 1.8, 0.25)
    zb = z + 0.9
    C.box(bm, cx, cy, zb, 14, 5.6, 2.6)
    C.box(bm, cx, cy, zb + 2.6, 14.5, 6.1, 0.3)
    _frustum(bm, cx, cy, zb + 2.9, 14.2, 5.8, 1.5, 1.0)
    C.box(bm, cx, cy, zb + 4.4, 12.0, 3.6, 0.2)
    _stairs(bm, cx, cy + 5, z, 0.9, 5.0, 1.4, (0, 1))
    ob = _finish('structure6', bm, coll, mats['plaster'], 0.08)
    bm = bmesh.new()
    for dx in (-4.2, 0.0, 4.2):
        C.box(bm, cx + dx, cy + 2.72, zb, 1.3, 0.25, 2.0)
    doors = C.bm_obj('structure6_doors', bm, coll, [mats['void']])
    if era >= 6:  # slumping: 8% lower, about its own floor (the mesh is in world z), doors with it
        C.stretch_z([ob, doors], z, 0.92)


def _stelae(coll, mats, era):
    """Two plain, uncarved limestone stelae (Robin, pp. 79-80, 171-172). Broken and fallen today."""
    for k, (x, y) in enumerate((STELA1, STELA2)):
        zb = T.height(x, y) + (0.6 if k == 0 else 0.3)
        bm = bmesh.new()
        if era < 7:
            C.box(bm, x, y, zb - 0.4, 1.1, 0.5, 2.8)
            _finish(f'stela{k + 1}', bm, coll, mats['stela'], 0.15)
        else:
            for j in range(3):
                C.box(bm, x + j * 1.1 - 1.0, y + 0.3 * j, zb - 0.1, 1.0, 0.5, 0.45, rot=0.3 * j)
            _finish(f'stela{k + 1}_fragments', bm, coll, mats['stela'], 0.1)


def _shrine(coll, mats, era):
    z = z0() + 0.6
    bm = bmesh.new()
    C.box(bm, SHRINE[0], SHRINE[1], z - 0.1, 2.6, 2.0, 0.3)
    _finish('shrine', bm, coll, mats['stone'], 0.05)
    if era == 6:  # still tended: a small fire and offerings
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.35,
                                   matrix=Matrix.Translation((SHRINE[0], SHRINE[1], z + 0.3)))
        C.bm_obj('shrine_fire', bm, coll, [mats['fire']])
        bm = bmesh.new()
        for a in (0.4, 2.3, 4.1):
            bmesh.ops.create_cone(bm, cap_ends=True, segments=10, radius1=0.25, radius2=0.18, depth=0.35,
                                  matrix=Matrix.Translation((SHRINE[0] + 0.85 * np.cos(a),
                                                             SHRINE[1] + 0.65 * np.sin(a), z + 0.37)))
        C.bm_obj('shrine_offerings', bm, coll, [mats['sherd']])


def _ritual_platform(coll, mats):
    """e1: a cleared ritual plaza with one small low platform."""
    z = z0()
    bm = bmesh.new()
    _frustum(bm, PX + 8, PY, z - 0.4, 8, 8, 0.9, 0.4)
    _finish('ritual_platform', bm, coll, mats['platform'], 0.2)


def _mounds(coll, mats):
    """Today: every building is a grassed mound; the plaza a mown clearing."""
    z = z0()
    specs = [(WEST_PYR, 20, 19, 4.8), (EAST_PLAT, 11, 33, 2.2), (RESIDENCE, 27, 13, 1.7),
             (STR6, 18, 10, 2.8), (WEST_PLAZA, 50, 42, 0.5), ((PX, PY), 35, 35, 0.5)]
    mounds = []
    for k, ((x, y), sx, sy, h) in enumerate(specs):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=12, radius=0.5)
        r = C.rng(f'mound{k}')
        for v in bm.verts:
            vx, vy, vz = v.co
            sq = np.sign(vx) * abs(2 * vx) ** 0.6 / 2, np.sign(vy) * abs(2 * vy) ** 0.6 / 2
            top = max(vz, 0.0) * 2
            v.co = (x + sq[0] * sx, y + sq[1] * sy, z - 0.5 + (top ** 0.5) * h + r.normal(0, 0.06))
        ob = C.bm_obj(f'mound_{k}', bm, coll, [mats['mound']], smooth=True)
        C.add_mod(ob, 'SUBSURF', levels=1, render_levels=1)
        mounds.append(ob)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=0.9, radius2=0.9, depth=0.5,
                          matrix=Matrix.Translation((EAST_PLAT[0] - 6.0, EAST_PLAT[1], z + 0.4)))
    _finish('altar3', bm, coll, mats['stela'], 0.08)  # left exposed by the team (Robin, p. 80)
    return mounds[-1]  # the plaza mound (the excavation cuts into it)


def build(coll, mats, era):
    """The group for `era`, built at real height about plaza level, then stretched by EXAG."""
    before = set(coll.objects)
    plaza = _build(coll, mats, era)
    C.stretch_z(set(coll.objects) - before, z0(), T.EXAG)
    return plaza


def _build(coll, mats, era):
    if era == 0:
        return
    if era == 1:
        _ritual_platform(coll, mats)
        return
    if era == 7:
        plaza = _mounds(coll, mats)
        _stelae(coll, mats, era)
        return plaza
    _plaza(coll, mats, era)
    _west_pyramid(coll, mats, era)
    _east_platform(coll, mats, era)
    if era >= 3:
        _residence(coll, mats, era)
    if era >= 4:
        _structure6(coll, mats, era)
    if era >= 5:
        _stelae(coll, mats, era)
        _shrine(coll, mats, era)


def footprint(x, y, era):
    """True where architecture stands (no trees grow there)."""
    if era in (0, 7):
        return np.zeros(np.shape(x), bool)  # today trees grow on the mounds too
    x, y = np.asarray(x), np.asarray(y)
    if era == 6:  # the shrine plaza is kept; trees take the West Plaza and the yards
        m = np.hypot(x - PX, y - PY) < 19
        for (bx, by), (sx, sy) in ((WEST_PYR, (19, 18)), (EAST_PLAT, (11, 34)), (RESIDENCE, (28, 14)),
                                   (STR6, (20, 12))):
            m |= (np.abs(x - bx) < sx / 2) & (np.abs(y - by) < sy / 2)
        return m
    cx, cy, rx, ry = T.PLATEAU
    return np.hypot((np.asarray(x) - cx) / (rx * 0.95), (np.asarray(y) - cy) / (ry * 0.95)) < 1


def anchors(era=4):
    z = z0() + 0.6
    real = {
        'centralGroup': (PX, PY, z),
        'eGroupWest': (WEST_PYR[0], WEST_PYR[1], z + PYR_H.get(era, 5.6)),
        'structure6': (STR6[0], STR6[1], z + 5.5),
        'stelae': (STELA1[0], STELA1[1], T.height(*STELA1) + 3.0),
        'stela2': (STELA2[0], STELA2[1], T.height(*STELA2) + 2.6),
    }
    return {k: (x, y, z0() + (h - z0()) * T.EXAG) for k, (x, y, h) in real.items()}
