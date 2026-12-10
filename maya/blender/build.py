"""Entry point. Builds one era of the Chan diorama and renders it.

    blender -b -P build.py -- --state e4 --cam land [--pct 50] [--samples 128] [--out DIR]
    blender -b -P build.py -- --state e4 --cam land --depth      # normalized depth map
    blender -b -P build.py -- --state e4 --anchors               # anchors.json for both cameras

Renders go to --out (default: $TMPDIR/maya-diorama) as PNG; make.py encodes the WebP deliverables.
"""
import argparse
import json
import os
import sys
import tempfile
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True   # keep __pycache__ out of the published site

import bpy  # noqa: E402
import numpy as np  # noqa: E402

import capital  # noqa: E402
import case  # noqa: E402
import central_group  # noqa: E402
import common as C  # noqa: E402
import eras  # noqa: E402
import excavation  # noqa: E402
import farmstead  # noqa: E402
import landcover  # noqa: E402
import materials as M  # noqa: E402
import render  # noqa: E402
import section  # noqa: E402
import terraces  # noqa: E402
import terrain  # noqa: E402
import vegetation  # noqa: E402


def args():
    p = argparse.ArgumentParser()
    p.add_argument('--state', default='e4', choices=eras.ERAS)
    p.add_argument('--cam', default='land', choices=list(render.CAMERAS))
    p.add_argument('--pct', type=int, default=100)
    p.add_argument('--samples', type=int, default=128)
    p.add_argument('--out', default=os.path.join(tempfile.gettempdir(), 'maya-diorama'))
    p.add_argument('--depth', action='store_true')
    p.add_argument('--anchors', action='store_true')
    p.add_argument('--blend', action='store_true', help='also save the .blend next to the render')
    p.add_argument('--region', type=float, nargs=4, help='look-dev crop x0 y0 x1 y1 (0-1, y down)')
    p.add_argument('--tag', default='', help='suffix for look-dev renders')
    return p.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])


def _no_grow(sites, era):
    """Where trees may not stand: architecture in use, platforms, the stream bed."""
    standing = [s for s in sites if eras.state(s, era) in ('occupied', 'collapsing', 'ruin')]
    sxy = np.array([(s['x'], s['y']) for s in standing]) if standing else np.zeros((0, 2))
    rad = np.array([max(s['w'], s['d']) * 0.75 + 2 for s in standing])

    def excl(x, y):
        m = central_group.footprint(x, y, era)
        for (sx, sy), r in zip(sxy, rad):
            m = m | (np.hypot(x - sx, y - sy) < r)
        return m
    return excl


def assemble(era):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    t0 = time.time()
    sites = farmstead.sites()
    ters = terraces.generate(sites)
    land = landcover.compute(sites, era)
    mats = M.palette(era, land)
    col = {n: C.collection(n) for n in ('Terrain', 'Terraces', 'Farmsteads', 'Central', 'Vegetation',
                                        'Capital', 'Section', 'Excavation', 'Case')}
    top, _, _ = terrain.build(col['Terrain'], mats)
    ter_ob = terraces.build(ters, era, col['Terraces'], mats)
    farmstead.build(sites, era, col['Farmsteads'], mats)
    plaza = central_group.build(col['Central'], mats, era)
    _, n_veg = vegetation.build(sites, era, land, col['Vegetation'], mats, _no_grow(sites, era))
    vegetation.build_maize(land, col['Vegetation'], mats, ter_ob)
    capital.build(col['Capital'], mats, era)
    bx, by, bz = capital.tree_sites(era)
    vegetation.build_back(col['Capital'], mats, bx, by, bz, capital.FP)
    edge = next(s for s in sites if s['edge'])
    section.build(col['Section'], mats, era, edge)
    if era == eras.TODAY:
        excavation.build(col['Excavation'], mats, plaza, top)
    case.build(col['Case'], mats)
    render.lights()
    print(f'[build] {eras.ERAS[era]}: {len(sites)} sites, {sum(t["era"] <= era for t in ters)} terraces, '
          f'{n_veg} plants, {time.time() - t0:.1f}s')
    return sites, ters


def anchors(sites, ters, out_path):
    data = {'_notes': {'coords': 'normalised 0-1, x right, y down',
                       'from_until': 'occupied for from <= era < until (until = first era it stands empty; e7 if it never does)',
                       'hearth': 'where hearth smoke leaves the kitchen thatch',
                       'vertical': 'relief, terrace walls and buildings are drawn 1.5x taller than life '
                                   '(trees are not); anchor heights include it',
                       'eras': eras.LABELS}}
    named = dict(central_group.anchors(4))
    named['capital'] = capital.summit(4)
    named['stream'] = (*terrain.STREAM[len(terrain.STREAM) * 3 // 5], 0.0)
    named['stream'] = (named['stream'][0], named['stream'][1], terrain.height(*named['stream'][:2]))
    named['excavation'] = excavation.anchor()
    tmid = [t['mid'] for t in ters if t['era'] <= 4]
    for kind in render.CAMERAS:
        cam = render.camera(kind)
        d = {k: render.project(cam, [v])[0] for k, v in named.items()}
        d['farmsteads'] = []
        for s in sorted(sites, key=lambda s: s['id']):
            (xy, hxy) = render.project(cam, [s['center'], s['hearth']])
            d['farmsteads'].append({'id': s['id'], 'x': xy[0], 'y': xy[1], 'from': eras.ERAS[s['from']],
                                    'until': eras.ERAS[s['until'] + 1], 'hearth': hxy})
        d['terraceSamples'] = render.project(cam, tmid)
        data[kind] = d
    with open(out_path, 'w') as f:
        json.dump(data, f, indent=1)
    print('[anchors]', out_path)


def main():
    a = args()
    era = eras.era_index(a.state)
    os.makedirs(a.out, exist_ok=True)
    sites, ters = assemble(era)
    if a.anchors:
        anchors(sites, ters, os.path.join(a.out, 'anchors.json'))
        return
    cam = render.camera(a.cam)
    render.settings(a.samples, a.pct)
    if a.region:
        render.region(a.region)
    t0 = time.time()
    if a.depth:
        # far = the back hill, so the block spans the grey range and the backdrop reads as black
        near, far = render.depth_range(cam, bpy.data.objects['plinth'], bpy.data.objects['back_hill'])
        bpy.data.objects['backdrop'].hide_render = True   # it wraps forward of `far`; keep it black
        render.depth(os.path.join(a.out, f'{a.cam}-depth.png'), M.depth_override(near, far), near, far)
    else:
        bpy.context.scene.render.filepath = os.path.join(a.out, f'{a.cam}-{a.state}{a.tag}.png')
        bpy.ops.render.render(write_still=True)
    print(f'[render] {a.cam} {a.state} {time.time() - t0:.1f}s')
    if a.blend:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(a.out, f'{a.cam}-{a.state}.blend'))


if __name__ == '__main__':
    main()
