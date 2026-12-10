"""Today: a test unit at the Central Group, with string grid, sifting screen, buckets and spoil heap."""
import bmesh
import numpy as np
from mathutils import Matrix

import common as C
import central_group as CG

UNIT = (CG.PX + 9.0, CG.PY - 4.0)   # in the plaza before the eastern E-Group structure
SIZE = (6.0, 4.0)
DEPTH = 1.3


def _open_ground(top, x0, x1, y0, y1):
    """Remove the terrain faces over the unit (its corners sit on the 2 m terrain grid)."""
    bm = bmesh.new()
    bm.from_mesh(top.data)
    gone = [f for f in bm.faces if x0 < f.calc_center_median().x < x1 and y0 < f.calc_center_median().y < y1]
    assert gone, 'unit misses the terrain grid'
    bmesh.ops.delete(bm, geom=gone, context='FACES_ONLY')
    bm.to_mesh(top.data)
    bm.free()


def build(coll, mats, plaza_mound, top):
    x, y = UNIT
    z = CG.z0() + 0.02
    sx, sy = SIZE
    _open_ground(top, x - sx / 2, x + sx / 2, y - sy / 2, y + sy / 2)
    # the pit: walls and floor, faces turned inwards
    v = [(x + i * sx / 2, y + j * sy / 2, z + k) for k in (-DEPTH, 0.05) for j in (-1, 1) for i in (-1, 1)]
    C.mesh_obj('unit_pit', v, [(0, 1, 3, 2), (0, 4, 5, 1), (1, 5, 7, 3), (3, 7, 6, 2), (2, 6, 4, 0)],
               coll, [mats['pit']])
    # cut the unit into the plaza mound with a hidden cutter
    bm = bmesh.new()
    C.box(bm, x, y, z - DEPTH, sx, sy, DEPTH + 3.0)
    cutter = C.bm_obj('unit_cutter', bm, coll, [mats['pit']])
    cutter.hide_render = True
    cutter.display_type = 'WIRE'
    m = plaza_mound.modifiers.new('unit', 'BOOLEAN')
    m.operation, m.solver, m.object, m.material_mode = 'DIFFERENCE', 'EXACT', cutter, 'TRANSFER'

    # string grid: 1 m units, pinned on nails at the corners
    bm = bmesh.new()
    zs = z + 0.12
    for gx in np.arange(-sx / 2, sx / 2 + 0.01, 1.0):
        C.box(bm, x + gx, y, zs, 0.06, sy + 0.4, 0.04)
    for gy in np.arange(-sy / 2, sy / 2 + 0.01, 1.0):
        C.box(bm, x, y + gy, zs, sx + 0.4, 0.06, 0.04)
    for cx in (-sx / 2, sx / 2):
        for cy in (-sy / 2, sy / 2):
            C.box(bm, x + cx, y + cy, z - 0.1, 0.12, 0.12, 0.45)
    C.bm_obj('unit_strings', bm, coll, [mats['string']])

    # sifting screen on legs, tilted: the east legs are 0.25 m longer and the frame rests on all four
    scx, scy = x + sx / 2 + 3.5, y - 1.0
    tilt = Matrix.Rotation(-np.arctan2(0.25, 1.7), 3, 'Y')   # raises +x
    pivot = (scx, scy, z + 1.125)                             # frame underside centre, between the leg tops
    bm = bmesh.new()
    frame = C.box(bm, scx, scy, z + 1.125, 1.9, 1.1, 0.12)
    bmesh.ops.rotate(bm, verts=frame, cent=pivot, matrix=tilt)
    for lx in (-0.85, 0.85):
        for ly in (-0.45, 0.45):
            C.box(bm, scx + lx, scy + ly, z, 0.1, 0.1, 1.06 + (0.25 if lx > 0 else 0))   # tops tuck into the frame
    C.bm_obj('screen_frame', bm, coll, [mats['wood']])
    bm = bmesh.new()
    mesh = C.box(bm, scx, scy, z + 1.225, 1.75, 0.95, 0.03)
    bmesh.ops.rotate(bm, verts=mesh, cent=pivot, matrix=tilt)
    C.bm_obj('screen_mesh', bm, coll, [mats['screen']])

    # a stack of buckets and two more by the unit
    bm = bmesh.new()
    for k, (bx, by, bz) in enumerate([(0, 0, 0), (0, 0, 0.28), (0, 0, 0.56), (1.0, 0.3, 0), (0.9, -0.6, 0)]):
        bmesh.ops.create_cone(bm, cap_ends=True, segments=14, radius1=0.24, radius2=0.3, depth=0.38,
                              matrix=Matrix.Translation((scx + bx - 1.3, scy + by + 1.6, z + bz + 0.19)))
    C.bm_obj('buckets', bm, coll, [mats['bucket']])

    # spoil heap beside the screen
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=10, radius=1.0)
    r = C.rng('spoil')
    for v in bm.verts:
        vx, vy, vz = v.co
        v.co = (scx + 3.2 + vx * 2.6, scy + 0.5 + vy * 2.0, z - 0.2 + max(vz, 0) * 1.3 + r.normal(0, 0.05))
    C.bm_obj('spoil_heap', bm, coll, [mats['spoil']], smooth=True)


def anchor():
    return (UNIT[0], UNIT[1], CG.z0())
