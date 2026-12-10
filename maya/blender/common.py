"""Shared Blender helpers: deterministic RNG, node building, meshes, instancing.

Units: 1 Blender unit = 1 m of real ground. +x = east, +y = north, +z = up.
The block spans x in [-450, 450], y in [-300, 300].
"""
import zlib

import bmesh
import bpy
import numpy as np
from mathutils import Matrix

SEED = 1839  # fixed: every era shares the same geometry
HALF_X, HALF_Y = 450.0, 300.0


def rng(name):
    """Independent, stable random stream per named purpose."""
    return np.random.default_rng(zlib.crc32(name.encode()) ^ SEED)


# ---------------------------------------------------------------- colour

def srgb(hexstr, a=1.0):
    """'#rrggbb' (sRGB) -> linear RGBA tuple for shader sockets."""
    h = hexstr.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return (*lin, a)


# ---------------------------------------------------------------- nodes

def _sock(socks, key):
    if isinstance(key, int):
        return socks[key]
    for s in socks:
        if s.identifier == key:
            return s
    for s in socks:
        if s.name == key and s.enabled:
            return s
    raise KeyError(key)


def N(nt, kind, inputs=None, **props):
    """Create node `kind` in tree `nt`; `inputs` maps socket -> value or socket."""
    node = nt.nodes.new(kind)
    for k, v in props.items():
        setattr(node, k, v)
    for k, v in (inputs or {}).items():
        s = _sock(node.inputs, k)
        if isinstance(v, bpy.types.NodeSocket):
            nt.links.new(v, s)
        else:
            s.default_value = v
    return node


def out(node, key=0):
    return _sock(node.outputs, key)


def link(nt, a, b):
    nt.links.new(a, b)


def math(nt, op, a, b=0.0, clamp=False):
    return out(N(nt, 'ShaderNodeMath', {0: a, 1: b}, operation=op, use_clamp=clamp))


def mix(nt, fac, a, b, blend='MIX', clamp=True):
    return out(N(nt, 'ShaderNodeMix', {'Factor_Float': fac, 'A_Color': a, 'B_Color': b},
                 data_type='RGBA', blend_type=blend, clamp_result=clamp), 'Result_Color')


def ramp(nt, fac, stops, interp='LINEAR'):
    """stops: [(pos, rgba), ...]"""
    n = N(nt, 'ShaderNodeValToRGB', {'Fac': fac})
    cr = n.color_ramp
    cr.interpolation = interp
    while len(cr.elements) < len(stops):
        cr.elements.new(0.5)
    for el, (p, c) in zip(cr.elements, stops):
        el.position, el.color = p, c
    return out(n, 'Color')


def maprange(nt, v, a, b, c=0.0, d=1.0, clamp=True, interp='LINEAR'):
    return out(N(nt, 'ShaderNodeMapRange', {'Value': v, 1: a, 2: b, 3: c, 4: d},
                 clamp=clamp, interpolation_type=interp))


def noise(nt, vec=None, scale=1.0, detail=4.0, rough=0.55, distort=0.0, dims='3D'):
    ins = {'Scale': scale, 'Detail': detail, 'Roughness': rough, 'Distortion': distort}
    if vec is not None:
        ins['Vector'] = vec
    return N(nt, 'ShaderNodeTexNoise', ins, noise_dimensions=dims)


def voronoi(nt, vec=None, scale=1.0, rand=1.0, feature='F1', metric='EUCLIDEAN'):
    ins = {'Scale': scale, 'Randomness': rand}
    if vec is not None:
        ins['Vector'] = vec
    return N(nt, 'ShaderNodeTexVoronoi', ins, feature=feature, distance=metric)


def coords(nt, kind='Object'):
    return out(N(nt, 'ShaderNodeTexCoord'), kind)


def vscale(nt, vec, s):
    return out(N(nt, 'ShaderNodeVectorMath', {0: vec, 1: s}, operation='MULTIPLY'))


def sepxyz(nt, vec):
    n = N(nt, 'ShaderNodeSeparateXYZ', {'Vector': vec})
    return out(n, 'X'), out(n, 'Y'), out(n, 'Z')


def material(name, build):
    """Create a node material; build(nt, bsdf) wires the Principled BSDF."""
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    nt = m.node_tree
    bsdf = nt.nodes.get('Principled BSDF')
    build(nt, bsdf)
    return m


GALLERY = '#6c665e'   # warm grey of the gallery: the foot of the backdrop and anything else behind the case
HAZE = '#b9b2a6'      # the backdrop at the horizon; far surfaces fade into it


def principled(nt, bsdf, color, rough=0.85, bump=None, bump_strength=0.3, bump_dist=0.1, haze=True, **extra):
    """Wire a Principled BSDF. Surfaces north of the block fade into the backdrop (aerial perspective)."""
    if haze:
        if not isinstance(color, bpy.types.NodeSocket):
            rgb = N(nt, 'ShaderNodeRGB')
            rgb.outputs[0].default_value = color
            color = rgb.outputs[0]
        y = out(N(nt, 'ShaderNodeSeparateXYZ', {'Vector': out(N(nt, 'ShaderNodeNewGeometry'), 'Position')}), 'Y')
        f = math(nt, 'MULTIPLY', math(nt, 'DIVIDE', math(nt, 'SUBTRACT', y, HALF_Y + 10), 380.0, True), 0.75, True)
        color = mix(nt, f, color, srgb(HAZE))
        if 'Emission Color' not in extra:
            extra['Emission Color'] = srgb(HAZE)
            extra['Emission Strength'] = math(nt, 'MULTIPLY', f, 0.35)
    link(nt, color, bsdf.inputs['Base Color']) if isinstance(color, bpy.types.NodeSocket) \
        else setattr(bsdf.inputs['Base Color'], 'default_value', color)
    if isinstance(rough, bpy.types.NodeSocket):
        link(nt, rough, bsdf.inputs['Roughness'])
    else:
        bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Specular IOR Level'].default_value = extra.pop('spec', 0.35)
    for k, v in extra.items():
        if isinstance(v, bpy.types.NodeSocket):
            link(nt, v, bsdf.inputs[k])
        else:
            bsdf.inputs[k].default_value = v
    if bump is not None:
        b = N(nt, 'ShaderNodeBump', {'Height': bump, 'Strength': bump_strength, 'Distance': bump_dist})
        link(nt, out(b), bsdf.inputs['Normal'])


# ---------------------------------------------------------------- scene objects

def collection(name, parent=None):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    p = parent or bpy.context.scene.collection
    if c.name not in p.children:
        p.children.link(c)
    return c


def assets(name):
    """A collection NOT linked to the scene: holds instance source objects."""
    return bpy.data.collections.get(name) or bpy.data.collections.new(name)


def mesh_obj(name, verts, faces, coll, mats=(), smooth=False, attrs=None, mat_idx=None):
    me = bpy.data.meshes.new(name)
    v = np.asarray(verts, dtype=np.float64)
    me.from_pydata(v.tolist(), [], [list(f) for f in faces])
    for m in mats:
        me.materials.append(m)
    if mat_idx is not None:
        me.polygons.foreach_set('material_index', np.asarray(mat_idx, dtype=np.int32))
    if smooth:
        me.shade_smooth()
    for k, arr in (attrs or {}).items():
        a = me.attributes.new(k, 'FLOAT', 'POINT')
        a.data.foreach_set('value', np.asarray(arr, dtype=np.float32).ravel())
    me.update()
    ob = bpy.data.objects.new(name, me)
    coll.objects.link(ob)
    return ob


def bm_obj(name, bm, coll, mats=(), smooth=False):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    if smooth:
        me.shade_smooth()
    ob = bpy.data.objects.new(name, me)
    coll.objects.link(ob)
    return ob


def place(ob, loc=(0, 0, 0), rot_z=0.0, scale=1.0):
    ob.location = loc
    ob.rotation_euler = (0, 0, rot_z)
    ob.scale = (scale,) * 3 if np.isscalar(scale) else scale
    return ob


def stretch_z(obs, z0, k):
    """Draw objects k times taller above ground level z0 (world space)."""
    s = Matrix.Translation((0, 0, z0)) @ Matrix.Diagonal((1, 1, k, 1)) @ Matrix.Translation((0, 0, -z0))
    for ob in obs:
        ob.matrix_world = s @ ob.matrix_world


def linked_copy(src, name, coll, loc, rot_z=0.0, scale=1.0):
    ob = bpy.data.objects.new(name, src.data)
    coll.objects.link(ob)
    return place(ob, loc, rot_z, scale)


def box(bm, cx, cy, z0, sx, sy, h, rot=0.0):
    """Add an axis box (rotated about z) to bmesh; returns its verts."""
    m = (Matrix.Translation((cx, cy, z0 + h / 2)) @ Matrix.Rotation(rot, 4, 'Z')
         @ Matrix.Diagonal((sx, sy, h, 1)))
    return bmesh.ops.create_cube(bm, size=1.0, matrix=m)['verts']


def add_mod(ob, kind, **props):
    m = ob.modifiers.new(kind.lower(), kind)
    for k, v in props.items():
        setattr(m, k, v)
    return m


# ---------------------------------------------------------------- instancing

def _scatter_group():
    ng = bpy.data.node_groups.get('Scatter')
    if ng:
        return ng
    ng = bpy.data.node_groups.new('Scatter', 'GeometryNodeTree')
    ng.interface.new_socket('Geometry', in_out='INPUT', socket_type='NodeSocketGeometry')
    ng.interface.new_socket('Collection', in_out='INPUT', socket_type='NodeSocketCollection')
    ng.interface.new_socket('Geometry', in_out='OUTPUT', socket_type='NodeSocketGeometry')
    gi = ng.nodes.new('NodeGroupInput')
    go = ng.nodes.new('NodeGroupOutput')
    ci = N(ng, 'GeometryNodeCollectionInfo', {'Separate Children': True, 'Reset Children': True},
           transform_space='ORIGINAL')
    link(ng, gi.outputs['Collection'], ci.inputs['Collection'])

    def attr(name, dt):
        return out(N(ng, 'GeometryNodeInputNamedAttribute', {'Name': name}, data_type=dt), 'Attribute')

    rot = N(ng, 'FunctionNodeEulerToRotation', {'Euler': attr('rot', 'FLOAT_VECTOR')})
    iop = N(ng, 'GeometryNodeInstanceOnPoints', {
        'Pick Instance': True, 'Instance Index': attr('idx', 'INT'),
        'Rotation': out(rot), 'Scale': attr('scl', 'FLOAT_VECTOR')})
    link(ng, gi.outputs['Geometry'], iop.inputs['Points'])
    link(ng, out(ci), iop.inputs['Instance'])
    link(ng, out(iop), go.inputs['Geometry'])
    return ng


def scatter(name, coll, src_coll, pts, idx, rot_z=None, scale=None, tilt=None):
    """Instance children of `src_coll` (sorted by name) at pts (N,3).

    idx: child index per point; rot_z: radians; scale: (N,) or (N,3); tilt: (N,2) x/y radians.
    """
    pts = np.asarray(pts, dtype=np.float32).reshape(-1, 3)
    n = len(pts)
    me = bpy.data.meshes.new(name)
    me.vertices.add(n)
    me.vertices.foreach_set('co', pts.ravel())
    rot = np.zeros((n, 3), np.float32)
    if rot_z is not None:
        rot[:, 2] = rot_z
    if tilt is not None:
        rot[:, :2] = tilt
    s = np.ones((n, 3), np.float32) if scale is None else np.asarray(scale, np.float32)
    if s.ndim == 1:
        s = np.repeat(s[:, None], 3, 1)
    for k, dt, arr, field in (('rot', 'FLOAT_VECTOR', rot, 'vector'), ('scl', 'FLOAT_VECTOR', s, 'vector'),
                              ('idx', 'INT', np.asarray(idx, np.int32), 'value')):
        a = me.attributes.new(k, dt, 'POINT')
        a.data.foreach_set(field, arr.ravel())
    ob = bpy.data.objects.new(name, me)
    coll.objects.link(ob)
    mod = ob.modifiers.new('scatter', 'NODES')
    ng = _scatter_group()
    mod.node_group = ng
    getattr(mod.properties.inputs, ng.interface.items_tree['Collection'].identifier).value = src_coll  # 5.x API
    return ob


# ---------------------------------------------------------------- small numeric helpers

def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def polyline_dist(px, py, line):
    """Distance from points to a polyline and the arclength param of the closest point."""
    line = np.asarray(line, float)
    best = np.full(px.shape, np.inf)
    along = np.zeros(px.shape)
    acc = 0.0
    for (ax, ay), (bx, by) in zip(line[:-1], line[1:]):
        dx, dy = bx - ax, by - ay
        L2 = dx * dx + dy * dy
        t = np.clip(((px - ax) * dx + (py - ay) * dy) / L2, 0, 1)
        d = np.hypot(px - (ax + t * dx), py - (ay + t * dy))
        m = d < best
        best = np.where(m, d, best)
        along = np.where(m, acc + t * np.sqrt(L2), along)
        acc += np.sqrt(L2)
    return best, along


def smooth_path(ctrl, n=200):
    """Catmull-Rom through control points -> (n,2) array."""
    p = np.asarray(ctrl, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out_pts = []
    segs = len(p) - 3
    for i in range(segs):
        p0, p1, p2, p3 = p[i:i + 4]
        for t in np.linspace(0, 1, n // segs, endpoint=False):
            t2, t3 = t * t, t * t * t
            out_pts.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2
                                  + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    out_pts.append(p[-2])
    return np.array(out_pts)
