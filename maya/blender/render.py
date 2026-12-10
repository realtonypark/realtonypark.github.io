"""Cameras, museum-case lighting, Cycles settings, depth pass and screen-space anchors.

Lighting is identical for every era so crossfades are seamless.
"""
import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

import common as C

# az: degrees from south toward east; el: elevation.
# Framing (see _frame_points): the near cut face across x in `span`, with `plinth` m of plinth under it,
# and the capital's summit with `sky` m of label room above it, spread over `fill` (w, h) of the frame,
# centred `nudge` (x, y) off the frame centre. fill w > 1 lets the near corners run out of frame.
CAMERAS = {
    'land': dict(target=(0.0, 30.0, 20.0), az=3.0, el=30.0, dist=1900.0, lens=70.0, res=(2560, 1440),
                 span=(-450.0, 450.0), plinth=12.0, sky=20.0, fill=(1.12, 0.83), nudge=(0.0, 0.05),
                 focus=(-20.0, -60.0, 30.0), fstop=9.0),
    # Portrait leaves out the far-NW survivor F01: framing it needs ~1.5x zoom-out, and from the south it
    # sits behind the NW hill's crest anyway. fill w = the share of width a 390x844 phone shows.
    'port': dict(target=(-20.0, 10.0, 24.0), az=-8.0, el=54.0, dist=1500.0, lens=45.0, res=(1200, 2000),
                 span=(-280.0, 150.0), plinth=8.0, sky=25.0, fill=(0.78, 0.92), nudge=(0.0, 0.06),
                 focus=(-40.0, -40.0, 30.0), fstop=9.0),
}
MINIATURE = 1000.0   # depth of field as if the block were a 0.9 m model (fstop is at model scale)


def _aim(ob, direction):
    ob.rotation_euler = Vector(direction).to_track_quat('-Z', 'Y').to_euler()


def _place(ob, target, c, dist):
    az, el = np.radians(c['az']), np.radians(c['el'])
    off = Vector((np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el))) * dist
    ob.location = Vector(target) + off
    _aim(ob, -off)
    bpy.context.view_layer.update()


def camera(kind):
    """Place camera `kind`; it re-aims and re-distances itself until the diorama fills the frame."""
    c = CAMERAS[kind]
    cam_data = bpy.data.cameras.get(kind) or bpy.data.cameras.new(kind)
    ob = bpy.data.objects.get(f'cam_{kind}') or bpy.data.objects.new(f'cam_{kind}', cam_data)
    if ob.name not in bpy.context.scene.collection.objects:
        bpy.context.scene.collection.objects.link(ob)
    cam_data.lens = c['lens']
    cam_data.sensor_width = 36.0
    cam_data.sensor_fit = 'HORIZONTAL' if c['res'][0] >= c['res'][1] else 'VERTICAL'
    cam_data.clip_start, cam_data.clip_end = 10.0, 6000.0
    sc = bpy.context.scene
    sc.camera = ob
    sc.render.resolution_x, sc.render.resolution_y = c['res']
    target, dist = Vector(c['target']), c['dist']
    pts = _frame_points(c)
    w, h = c['res']
    for _ in range(6):
        _place(ob, target, c, dist)
        uv = np.array(project(ob, pts))
        (x0, y0), (x1, y1) = uv.min(0), uv.max(0)
        fill = max((x1 - x0) / c['fill'][0], (y1 - y0) / c['fill'][1])
        right = ob.matrix_world.to_3x3() @ Vector((1, 0, 0))
        up = ob.matrix_world.to_3x3() @ Vector((0, 1, 0))
        fw = 36.0 / cam_data.lens * dist * (1 if w >= h else w / h)
        fh = fw * h / w
        nx, ny = c.get('nudge', (0.0, 0.0))
        target = target + right * ((x0 + x1) / 2 - 0.5 - nx) * fw - up * ((y0 + y1) / 2 - 0.5 - ny) * fh
        dist *= fill
    _place(ob, target, c, dist)
    cam_data.dof.use_dof = True
    cam_data.dof.focus_distance = (Vector(c['focus']) - ob.location).length
    cam_data.dof.aperture_fstop = c.get('fstop', 3.5) / MINIATURE
    cam_data.dof.aperture_blades = 7
    return ob


def _frame_points(c):
    """What must be in frame: the near cut face across `span` with a sliver of plinth, and the capital."""
    from capital import summit
    import terrain as T
    pts = [(x, -C.HALF_Y, T.ZBOT - c['plinth']) for x in c['span']]
    sx, sy, sz = summit(4)
    pts.append((sx, sy, sz + c['sky']))
    return pts


# bearing: compass degrees (from north toward east) the sun shines FROM, unlike the cameras' az above.
KEY = dict(bearing=222.0, el=21.0)   # late-afternoon sun, low from the south-west: 45 deg off both cameras


def lights():
    """Warm low raking key from the south-west, cool soft fill from the east-south-east, faint cool ambient.
    The camera sees the gallery's warm grey wherever no model or backdrop is in view."""
    coll = C.collection('Lights')
    key = bpy.data.lights.new('key', 'SUN')
    key.energy = 7.0
    key.angle = np.radians(2.5)
    key.color = (1.0, 0.83, 0.64)
    ko = bpy.data.objects.new('key', key)
    coll.objects.link(ko)
    el, az = np.radians(KEY['el']), np.radians(KEY['bearing'])
    _aim(ko, (-np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), -np.sin(el)))

    fill = bpy.data.lights.new('fill', 'AREA')
    fill.shape, fill.size = 'DISK', 1200.0
    fill.energy = 1.2e7
    fill.color = (0.70, 0.80, 1.0)
    fo = bpy.data.objects.new('fill', fill)
    coll.objects.link(fo)
    fo.location = (1700, -900, 900)
    _aim(fo, -Vector(fo.location) + Vector((0, 0, 40)))

    w = bpy.data.worlds.get('gallery') or bpy.data.worlds.new('gallery')
    nt = w.node_tree
    bg = nt.nodes.get('Background')
    sky = C.N(nt, 'ShaderNodeMix', {'Factor_Float': C.out(C.N(nt, 'ShaderNodeLightPath'), 'Is Camera Ray'),
                                    'A_Color': C.srgb('#3a4250'), 'B_Color': C.srgb(C.GALLERY)},
              data_type='RGBA')
    C.link(nt, C.out(sky, 'Result_Color'), bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 1.0
    bpy.context.scene.world = w


def region(box):
    """Render only a crop (x0, y0, x1, y1 in 0-1, y down) for close inspection."""
    r = bpy.context.scene.render
    r.use_border = r.use_crop_to_border = True
    r.border_min_x, r.border_max_x = box[0], box[2]
    r.border_min_y, r.border_max_y = 1 - box[3], 1 - box[1]


def settings(samples=128, pct=100):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == 'METAL'
    cy = sc.cycles
    cy.device = 'GPU'
    cy.samples = samples
    cy.use_adaptive_sampling = True
    cy.adaptive_threshold = 0.02
    cy.use_denoising = True
    cy.denoiser = 'OPENIMAGEDENOISE'
    cy.denoising_use_gpu = False   # saves ~1.5 GB of unified memory at 2560 px
    cy.max_bounces, cy.diffuse_bounces, cy.glossy_bounces = 5, 2, 2
    cy.transmission_bounces, cy.transparent_max_bounces = 2, 4
    cy.sample_clamp_indirect = 4.0
    cy.filter_width = 1.3
    cy.seed = C.SEED
    sc.render.resolution_percentage = pct
    sc.render.film_transparent = False
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    sc.view_settings.exposure = 0.15
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGB'
    sc.render.image_settings.color_depth = '8'


def depth(path, depth_mat, near, far):
    """Normalized depth (near = white) via an emission override; DOF off, no denoise."""
    sc = bpy.context.scene
    vl = sc.view_layers[0]
    vl.material_override = depth_mat
    sc.camera.data.dof.use_dof = False
    sc.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.0
    sc.cycles.samples = 16
    sc.cycles.use_denoising = False
    sc.cycles.use_adaptive_sampling = False
    sc.view_settings.view_transform = 'Raw'   # linear: no sRGB curve on the distances
    sc.view_settings.look = 'None'
    sc.view_settings.exposure = 0.0
    sc.view_settings.gamma = 1.0
    sc.render.image_settings.color_mode = 'BW'
    sc.render.image_settings.color_depth = '16'
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


def depth_range(cam, near_ob, far_ob):
    """Camera distance to the closest point of near_ob's box and to the farthest corner of far_ob's box."""
    def corners(o):
        return np.array([o.matrix_world @ Vector(c) for c in o.bound_box])
    p = np.array(cam.location)
    b = corners(near_ob)
    near = np.linalg.norm(np.clip(p, b.min(0), b.max(0)) - p)
    far = np.linalg.norm(corners(far_ob) - p, axis=1).max()
    return near * 0.99, far * 1.01


def project(cam, pts):
    """World points -> [x, y] normalised, x right, y down (rounded to 4 dp)."""
    sc = bpy.context.scene
    out = []
    for p in pts:
        v = world_to_camera_view(sc, cam, Vector(p))
        out.append([round(v.x, 4), round(1 - v.y, 4)])
    return out
