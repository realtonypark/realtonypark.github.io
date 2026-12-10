"""The museum case: dark plinth with a brass reveal, and the curved painted backdrop."""
import numpy as np

import common as C
import terrain as T

MARGIN = 22.0
PLINTH_H = 120.0
BACKDROP = dict(cx=0.0, cy=-170.0, radius=720.0, a0=-100.0, a1=100.0, z0=-700.0, z1=900.0)


def _plinth(coll, mats):
    hx, hy, y1 = C.HALF_X + MARGIN, C.HALF_Y + MARGIN, C.HALF_Y + 260   # back runs under the back hill
    z1 = T.ZBOT
    v = [(-hx, -hy, z1 - PLINTH_H), (hx, -hy, z1 - PLINTH_H), (hx, y1, z1 - PLINTH_H), (-hx, y1, z1 - PLINTH_H),
         (-hx, -hy, z1), (hx, -hy, z1), (hx, y1, z1), (-hx, y1, z1)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    ob = C.mesh_obj('plinth', v, f, coll, [mats['plinth']])
    C.add_mod(ob, 'BEVEL', width=1.5, segments=3)
    # brass reveal under the block
    b = 1.2
    v = [(-hx - b, -hy - b, z1 - 5), (hx + b, -hy - b, z1 - 5), (hx + b, y1, z1 - 5), (-hx - b, y1, z1 - 5),
         (-hx - b, -hy - b, z1 - 2), (hx + b, -hy - b, z1 - 2), (hx + b, y1, z1 - 2), (-hx - b, y1, z1 - 2)]
    ob = C.mesh_obj('plinth_reveal', v, f, coll, [mats['brass']])
    C.add_mod(ob, 'BEVEL', width=0.5, segments=2)


def _backdrop(coll, mats):
    b = BACKDROP
    a = np.radians(np.linspace(b['a0'], b['a1'], 96))
    verts, uvs = [], []
    for k, ang in enumerate(a):
        x, y = b['cx'] + b['radius'] * np.sin(ang), b['cy'] + b['radius'] * np.cos(ang)
        for j, z in enumerate((b['z0'], b['z1'])):
            verts.append((x, y, z))
            uvs.append((k / (len(a) - 1), j))
    faces = [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(len(a) - 1)]
    ob = C.mesh_obj('backdrop', verts, faces, coll, [mats['backdrop']], smooth=True)
    ob.visible_shadow = False   # a wall this size would shade the west of the board from a low sun
    uv = ob.data.uv_layers.new(name='UVMap')
    for loop in ob.data.loops:
        uv.data[loop.index].uv = uvs[loop.vertex_index]
    return ob


def build(coll, mats):
    _plinth(coll, mats)
    _backdrop(coll, mats)
