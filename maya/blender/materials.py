"""Procedural materials (no photo textures). Model-maker palette: rich, restrained, matte."""
import bpy

import common as C
from common import N, out, link, math, mix, ramp, maprange, noise, voronoi, coords, srgb, principled

HX, HY = C.HALF_X, C.HALF_Y


def _img(nt, image, uv):
    n = N(nt, 'ShaderNodeTexImage', {'Vector': uv}, interpolation='Linear', extension='EXTEND')
    n.image = image
    return n


def _block_uv(nt):
    """World/object xy -> 0..1 over the block (terrain objects sit at identity)."""
    return out(N(nt, 'ShaderNodeVectorMath', {0: coords(nt), 1: (1 / (2 * HX), 1 / (2 * HY), 0),
                                               2: (0.5, 0.5, 0)}, operation='MULTIPLY_ADD'))


def ground(lc_img, st_img, name='ground'):
    """Top surface + terrace treads. Land cover comes from two mask images (see landcover.py)."""
    def build(nt, bsdf):
        uv = _block_uv(nt)
        lc, st = _img(nt, lc_img, uv), _img(nt, st_img, uv)
        lcs = N(nt, 'ShaderNodeSeparateColor', {'Color': out(lc, 'Color')})
        sts = N(nt, 'ShaderNodeSeparateColor', {'Color': out(st, 'Color')})
        field, stage, bare = out(lcs, 0), out(lcs, 1), out(lcs, 2)
        forest = out(lc, 'Alpha')
        rows, gravel, damp = out(sts, 0), out(sts, 1), out(sts, 2)
        cellrnd = out(st, 'Alpha')
        p = coords(nt)
        broad = out(noise(nt, p, 0.012, 3, 0.5), 'Factor')
        mid = out(noise(nt, p, 0.09, 5, 0.6), 'Factor')
        fine = out(noise(nt, p, 1.6, 6, 0.7), 'Factor')
        var = math(nt, 'ADD', math(nt, 'MULTIPLY', broad, 0.65), math(nt, 'MULTIPLY', mid, 0.35))

        grass = ramp(nt, var, [(0.30, srgb('#45502d')), (0.50, srgb('#5c6738')), (0.68, srgb('#77794c'))])
        grass = mix(nt, math(nt, 'MULTIPLY', fine, 0.35), grass, srgb('#3d4a22'), 'MULTIPLY')
        floor = ramp(nt, mid, [(0.35, srgb('#2e2a1a')), (0.65, srgb('#423d24'))])
        soil = ramp(nt, math(nt, 'ADD', math(nt, 'MULTIPLY', cellrnd, 0.5), math(nt, 'MULTIPLY', fine, 0.5)),
                    [(0.2, srgb('#5e3f28')), (0.8, srgb('#7d5636'))])
        crop = ramp(nt, stage, [(0.0, srgb('#6a8434')), (0.33, srgb('#4a6626')), (0.62, srgb('#7f8038')),
                                (0.85, srgb('#a88c50')), (1.0, srgb('#9c8150'))])
        crop = mix(nt, math(nt, 'MULTIPLY', cellrnd, 0.25), crop, srgb('#d8c070'), 'OVERLAY')
        # young crops leave soil showing between rows; mature ones close the canopy
        cover = maprange(nt, math(nt, 'ADD', math(nt, 'MULTIPLY', rows, 0.35), math(nt, 'MULTIPLY',
                         math(nt, 'SUBTRACT', 1.0, math(nt, 'ABSOLUTE', math(nt, 'SUBTRACT', stage, 0.45))), 0.9)),
                         0.45, 1.25)
        fieldcol = mix(nt, cover, soil, crop)
        earth = ramp(nt, fine, [(0.3, srgb('#7a6248')), (0.7, srgb('#93795a'))])
        gravelcol = ramp(nt, out(voronoi(nt, p, 1.2, 1.0), 'Distance'),
                         [(0.1, srgb('#c4bba4')), (0.5, srgb('#9d927a')), (0.9, srgb('#6e6450'))])

        col = mix(nt, forest, grass, floor)
        col = mix(nt, field, col, fieldcol)
        col = mix(nt, bare, col, earth)
        col = mix(nt, math(nt, 'MULTIPLY', gravel, math(nt, 'SUBTRACT', 1.0, field)), col, gravelcol)
        col = mix(nt, math(nt, 'MULTIPLY', damp, 0.8), col, srgb('#2f3220'))

        h = math(nt, 'ADD', math(nt, 'MULTIPLY', fine, 0.5),
                 math(nt, 'MULTIPLY', math(nt, 'MULTIPLY', rows, field), 0.4))
        h = math(nt, 'ADD', h, math(nt, 'MULTIPLY', gravel, out(voronoi(nt, p, 1.2), 'Distance')))
        principled(nt, bsdf, col, rough=0.92, bump=h, bump_strength=0.35, bump_dist=0.25, spec=0.25)
    return C.material(name, build)


def strata():
    """Cut faces: dark topsoil, red-brown clay, ochre weathered zone, pale bedded limestone.
    Depth below the surface comes from attribute 'surf'; bed hardness from 'bed' (see terrain._faces)."""
    def build(nt, bsdf):
        p = coords(nt)
        x, y, z = C.sepxyz(nt, p)
        u = math(nt, 'ADD', x, y)  # horizontal position along any face
        surf = out(N(nt, 'ShaderNodeAttribute', attribute_name='surf'), 'Factor')
        hard = out(N(nt, 'ShaderNodeAttribute', attribute_name='bed'), 'Factor')
        d = math(nt, 'SUBTRACT', surf, z)
        uv2 = out(N(nt, 'ShaderNodeCombineXYZ', {'X': u, 'Y': z, 'Z': 0.0}))
        warp = out(noise(nt, uv2, 0.05, 3, 0.6), 'Factor')
        warp2 = out(noise(nt, uv2, 0.3, 2, 0.5), 'Factor')
        dw = math(nt, 'ADD', d, math(nt, 'ADD', math(nt, 'MULTIPLY', warp, 4.0), math(nt, 'MULTIPLY', warp2, 1.2)))
        dn = math(nt, 'DIVIDE', math(nt, 'SUBTRACT', dw, 2.6), 100.0)
        soilcol = ramp(nt, dn, [
            (0.000, srgb('#1d1610')), (0.038, srgb('#271d15')), (0.046, srgb('#3f2a1a')),
            (0.056, srgb('#5e341c')), (0.100, srgb('#6e3f22')), (0.128, srgb('#7c4a28')),
            (0.142, srgb('#8f6a3e')), (0.150, srgb('#9b7e4b')), (0.205, srgb('#a99262')),
            (0.222, srgb('#b3a582')), (1.0, srgb('#b3a582'))])
        mott = out(noise(nt, uv2, 0.6, 4, 0.6), 'Factor')
        soilcol = mix(nt, math(nt, 'MULTIPLY', maprange(nt, mott, 0.55, 0.7), 0.35), soilcol, srgb('#a0662f'))
        # bedrock: tone per bed (shared hardness), dark marl partings between beds
        sinsum = math(nt, 'ADD', math(nt, 'MULTIPLY', math(nt, 'SINE', math(nt, 'DIVIDE', u, 97.0)), 3.0),
                      math(nt, 'MULTIPLY', math(nt, 'SINE', math(nt, 'DIVIDE', u, 41.0)), 2.0))
        layer = math(nt, 'DIVIDE', math(nt, 'ADD', z, sinsum), 3.7)
        frac = math(nt, 'FRACT', layer)
        bedcol = ramp(nt, math(nt, 'ADD', hard, math(nt, 'MULTIPLY', warp2, 0.15)),
                      [(0.1, srgb('#7d7563')), (0.4, srgb('#968d77')), (0.7, srgb('#ada38b')), (1.0, srgb('#bbb198'))])
        part = math(nt, 'MAXIMUM', maprange(nt, frac, 0.0, 0.07, 1.0, 0.0), maprange(nt, frac, 0.95, 1.0))
        bedcol = mix(nt, math(nt, 'MULTIPLY', part, 0.85), bedcol, srgb('#5e5544'))
        stretched = out(N(nt, 'ShaderNodeCombineXYZ', {'X': math(nt, 'MULTIPLY', u, 0.045), 'Y': 0.0,
                                                        'Z': math(nt, 'MULTIPLY', layer, 1.0)}))
        joint = maprange(nt, out(voronoi(nt, stretched, 1.0, 0.8, 'DISTANCE_TO_EDGE'), 'Distance'), 0.0, 0.012, 1.0, 0.0)
        joint = math(nt, 'MULTIPLY', joint, maprange(nt, out(noise(nt, uv2, 0.08, 2, 0.5), 'Factor'), 0.45, 0.6))
        bedcol = mix(nt, math(nt, 'MULTIPLY', joint, 0.5), bedcol, srgb('#5a5040'))
        isbed = maprange(nt, dn, 0.215, 0.235)
        col = mix(nt, isbed, soilcol, bedcol)
        # limestone fragments through the clay and weathered zone
        peb = voronoi(nt, p, 0.32, 1.0)
        pebm = math(nt, 'MULTIPLY', maprange(nt, out(peb, 'Distance'), 0.24, 0.17), maprange(nt, dn, 0.07, 0.11))
        pebm = math(nt, 'MULTIPLY', pebm, math(nt, 'SUBTRACT', 1.0, isbed))
        col = mix(nt, math(nt, 'MULTIPLY', pebm, 0.85), col, ramp(nt, out(peb, 'Color'), [(0.0, srgb('#8f8268')), (1.0, srgb('#b9ad90'))]))
        root = maprange(nt, math(nt, 'ABSOLUTE', math(nt, 'SUBTRACT', out(noise(nt, uv2, 0.9, 3, 0.6, 1.5), 'Factor'), 0.5)),
                        0.0, 0.02, 1.0, 0.0)
        root = math(nt, 'MULTIPLY', root, maprange(nt, dn, 0.05, 0.02))
        col = mix(nt, math(nt, 'MULTIPLY', root, 0.6), col, srgb('#6b5038'))
        crumb = out(noise(nt, p, 2.5, 5, 0.7), 'Factor')
        col = mix(nt, math(nt, 'MULTIPLY', crumb, 0.22), col, srgb('#000000'), 'MULTIPLY')
        h = math(nt, 'ADD', math(nt, 'MULTIPLY', crumb, 0.4), math(nt, 'MULTIPLY', pebm, 0.8))
        h = math(nt, 'SUBTRACT', h, math(nt, 'MULTIPLY', joint, 0.6))
        principled(nt, bsdf, col, rough=0.95, bump=h, bump_strength=0.45, bump_dist=0.3, spec=0.2)
    return C.material('strata', build)


def stone(name='stone', base='#cbc2ac', joint='#5c5446', scale=1.5, coord='Object'):
    """Dry-laid limestone: individual stones with dark joints."""
    def build(nt, bsdf):
        p = coords(nt, coord)
        v = voronoi(nt, p, scale, 0.9)
        e = out(voronoi(nt, p, scale, 0.9, 'DISTANCE_TO_EDGE'), 'Distance')
        st = ramp(nt, out(v, 'Color'), [(0.0, srgb('#9d9480')), (0.5, srgb(base)), (1.0, srgb('#ded6c2'))])
        fine = out(noise(nt, p, 6.0, 4, 0.6), 'Factor')
        st = mix(nt, math(nt, 'MULTIPLY', fine, 0.3), st, srgb('#7d7563'), 'MULTIPLY')
        jm = maprange(nt, e, 0.0, 0.06, 1.0, 0.0)
        col = mix(nt, jm, st, srgb(joint))
        h = math(nt, 'SUBTRACT', maprange(nt, e, 0.0, 0.12), math(nt, 'MULTIPLY', fine, 0.2))
        principled(nt, bsdf, col, rough=0.9, bump=h, bump_strength=0.6, bump_dist=0.15, spec=0.25)
    return C.material(name, build)


def plaster(name, base='#e7dfcc', weather=0.0, stain='#8f887a'):
    """Lime plaster. weather 0 = fresh, 1 = mostly lost with stone showing."""
    def build(nt, bsdf):
        p = coords(nt)
        n1 = out(noise(nt, p, 0.25, 5, 0.6), 'Factor')
        n2 = out(noise(nt, p, 3.0, 4, 0.6), 'Factor')
        col = mix(nt, math(nt, 'MULTIPLY', n2, 0.12), srgb(base), srgb('#b8ad98'))
        streak = out(noise(nt, out(N(nt, 'ShaderNodeVectorMath', {0: p, 1: (3.0, 3.0, 0.35)}, operation='MULTIPLY')),
                           1.0, 5, 0.6), 'Factor')
        w = maprange(nt, math(nt, 'ADD', math(nt, 'MULTIPLY', n1, 0.6), math(nt, 'MULTIPLY', streak, 0.4)),
                     0.75 - 0.5 * weather, 0.85 - 0.5 * weather)
        col = mix(nt, math(nt, 'MULTIPLY', w, min(1.0, 0.25 + weather)), col, srgb(stain))
        if weather > 0.5:
            e = out(voronoi(nt, p, 1.5, 0.9, 'DISTANCE_TO_EDGE'), 'Distance')
            stones = mix(nt, maprange(nt, e, 0.0, 0.05, 1.0, 0.0), srgb('#a89f8a'), srgb('#4e483c'))
            lost = maprange(nt, n1, 0.62 - 0.3 * (weather - 0.5), 0.66 - 0.3 * (weather - 0.5))
            col = mix(nt, lost, col, stones)
        h = math(nt, 'ADD', math(nt, 'MULTIPLY', n2, 0.2), math(nt, 'MULTIPLY', w, 0.3))
        principled(nt, bsdf, col, rough=0.8, bump=h, bump_strength=0.25, bump_dist=0.08, spec=0.3)
    return C.material(name, build)


def thatch(name='thatch', age=0.0):
    """Palm/grass thatch, streaked down-slope. age 0 = fresh gold, 1 = grey and rotting."""
    def build(nt, bsdf):
        p = coords(nt)
        sv = out(N(nt, 'ShaderNodeVectorMath', {0: p, 1: (9.0, 9.0, 0.9)}, operation='MULTIPLY'))
        s = out(noise(nt, sv, 1.0, 8, 0.65), 'Factor')
        blot = out(noise(nt, p, 0.6, 3, 0.5), 'Factor')
        fresh = ramp(nt, s, [(0.3, srgb('#6e5230')), (0.5, srgb('#a07c46')), (0.7, srgb('#c19a5c'))])
        old = ramp(nt, s, [(0.3, srgb('#3f3a30')), (0.5, srgb('#6a6352')), (0.7, srgb('#857c68'))])
        col = mix(nt, min(1.0, age), fresh, old)
        col = mix(nt, math(nt, 'MULTIPLY', blot, 0.35), col, srgb('#4a4030'), 'MULTIPLY')
        principled(nt, bsdf, col, rough=0.95, bump=s, bump_strength=0.8, bump_dist=0.12, spec=0.2,
                   **{'Sheen Weight': 0.3, 'Sheen Tint': srgb('#e8d6a8')})
    return C.material(name, build)


def daub(name='daub'):
    def build(nt, bsdf):
        p = coords(nt)
        n = out(noise(nt, p, 1.2, 5, 0.6), 'Factor')
        col = ramp(nt, n, [(0.35, srgb('#9c8463')), (0.6, srgb('#c2aa84')), (0.8, srgb('#d2bf9c'))])
        principled(nt, bsdf, col, rough=0.9, bump=n, bump_strength=0.3, bump_dist=0.05)
    return C.material(name, build)


def flat(name, hexcol, rough=0.8, **extra):
    def build(nt, bsdf):
        p = coords(nt)
        n = out(noise(nt, p, 2.0, 4, 0.6), 'Factor')
        col = mix(nt, math(nt, 'MULTIPLY', n, 0.25), srgb(hexcol), srgb('#000000'), 'MULTIPLY')
        principled(nt, bsdf, col, rough=rough, bump=n, bump_strength=0.15, bump_dist=0.05, **extra)
    return C.material(name, build)


def foliage(name, dark, mid, light, hue_jitter=0.06):
    """Clumped canopy. Per-instance hue and value shift, stands of slightly different greens (from the
    instance location), per-clump attribute 'clump', leaf-cluster bump."""
    def build(nt, bsdf):
        p = coords(nt)
        oi = N(nt, 'ShaderNodeObjectInfo')
        rnd = out(oi, 'Random')
        clump = out(N(nt, 'ShaderNodeAttribute', attribute_name='clump'), 'Factor')
        leaf = voronoi(nt, p, 1.4, 1.0)
        ld = out(leaf, 'Distance')
        fine = out(noise(nt, p, 4.0, 4, 0.6), 'Factor')
        stand = maprange(nt, out(noise(nt, out(oi, 'Location'), 0.012, 2, 0.5), 'Factor'), 0.3, 0.7, -0.15, 0.15)
        t = math(nt, 'ADD', math(nt, 'MULTIPLY', clump, 0.45), math(nt, 'MULTIPLY', rnd, 0.35))
        t = math(nt, 'ADD', math(nt, 'ADD', t, math(nt, 'MULTIPLY', fine, 0.25)), stand)
        col = ramp(nt, t, [(0.15, srgb(dark)), (0.5, srgb(mid)), (0.85, srgb(light))])
        dim = math(nt, 'MULTIPLY', math(nt, 'FRACT', math(nt, 'MULTIPLY', rnd, 7.31)), 0.45)   # value per tree
        col = mix(nt, dim, col, srgb('#3a4a30'), 'MULTIPLY')
        geo = N(nt, 'ShaderNodeNewGeometry')
        cav = maprange(nt, out(geo, 'Pointiness'), 0.44, 0.56, 0.0, 1.0)
        shade = maprange(nt, ld, 0.25, 0.75, 1.0, 0.0)
        col = mix(nt, math(nt, 'MULTIPLY', math(nt, 'ADD', math(nt, 'MULTIPLY', cav, 0.5),
                                                  math(nt, 'MULTIPLY', shade, 0.35)), 0.8),
                  col, srgb('#1a2412'), 'MULTIPLY')
        hs = N(nt, 'ShaderNodeHueSaturation', {'Hue': math(nt, 'ADD', 0.5 - hue_jitter,
                                                           math(nt, 'MULTIPLY', out(oi, 'Random'), 2 * hue_jitter)),
                                                'Color': col})
        h = math(nt, 'ADD', math(nt, 'SUBTRACT', 1.0, ld), math(nt, 'MULTIPLY', fine, 0.4))
        principled(nt, bsdf, out(hs), rough=0.75, bump=h, bump_strength=0.7, bump_dist=0.6, spec=0.3,
                   **{'Sheen Weight': 0.25, 'Sheen Tint': srgb('#d9e6b0')})
    return C.material(name, build)


def water():
    def build(nt, bsdf):
        p = coords(nt)
        n = out(noise(nt, out(N(nt, 'ShaderNodeVectorMath', {0: p, 1: (0.6, 1.5, 1.0)}, operation='MULTIPLY')),
                      1.2, 4, 0.5), 'Factor')
        principled(nt, bsdf, srgb('#1e2c25'), rough=0.07, bump=n, bump_strength=0.15, bump_dist=0.2, spec=0.6,
                   IOR=1.33)
    return C.material('water', build)


def plinth():
    def build(nt, bsdf):
        p = coords(nt)
        g = out(N(nt, 'ShaderNodeTexWave', {'Vector': p, 'Scale': 0.02, 'Distortion': 6.0, 'Detail': 3.0},
                  wave_type='BANDS', bands_direction='X'), 'Factor')
        col = mix(nt, math(nt, 'MULTIPLY', g, 0.35), srgb('#1b1714'), srgb('#0c0a09'))
        principled(nt, bsdf, col, rough=0.42, spec=0.5, **{'Coat Weight': 0.15, 'Coat Roughness': 0.3})
    return C.material('plinth', build)


def brass():
    def build(nt, bsdf):
        n = out(noise(nt, coords(nt), 0.5, 3, 0.5), 'Factor')
        principled(nt, bsdf, srgb('#8a6a3a'), rough=maprange(nt, n, 0, 1, 0.28, 0.45), Metallic=1.0)
    return C.material('brass', build)


def emission(name, hexcol, strength):
    def build(nt, bsdf):
        bsdf.inputs['Base Color'].default_value = srgb('#000000')
        bsdf.inputs['Emission Color'].default_value = srgb(hexcol)
        bsdf.inputs['Emission Strength'].default_value = strength
    return C.material(name, build)


def backdrop():
    """Curved case backdrop: a calm warm-grey gradient, palest at the back hill's horizon.
    Self-lit only (black base), so the key light can't streak it or cast a hard band on it."""
    def build(nt, bsdf):
        u, _, _ = C.sepxyz(nt, coords(nt, 'UV'))
        _, _, z = C.sepxyz(nt, coords(nt))
        brush = out(noise(nt, out(N(nt, 'ShaderNodeCombineXYZ', {'X': math(nt, 'MULTIPLY', u, 8.0),
                                                                   'Y': math(nt, 'MULTIPLY', z, 0.004)})),
                          1.0, 3, 0.5), 'Factor')
        v = math(nt, 'ADD', z, math(nt, 'MULTIPLY', brush, 40.0))
        col = ramp(nt, maprange(nt, v, -300.0, 900.0), [
            (0.0, srgb(C.GALLERY)), (0.25, srgb('#968f84')), (0.33, srgb(C.HAZE)), (1.0, srgb('#9d978e'))],
            'EASE')
        principled(nt, bsdf, srgb('#000000'), rough=1.0, spec=0.0, haze=False,
                   **{'Emission Color': col, 'Emission Strength': 1.0})
    return C.material('backdrop', build)


def depth_override(near, far):
    """Emission = 1 at `near` camera distance, 0 at `far` (for the parallax depth map)."""
    m = bpy.data.materials.new('depth')
    nt = m.node_tree
    nt.nodes.clear()
    cam = N(nt, 'ShaderNodeCameraData')
    v = maprange(nt, out(cam, 'View Distance'), near, far, 1.0, 0.0)
    em = N(nt, 'ShaderNodeEmission', {'Color': out(N(nt, 'ShaderNodeCombineXYZ', {0: v, 1: v, 2: v})), 'Strength': 1.0})
    o = N(nt, 'ShaderNodeOutputMaterial')
    link(nt, out(em), o.inputs['Surface'])
    return m


def grass(name, base='#5c6a30', stones=0.0):
    """Mown or rough grass, optionally with rubble showing through (mounds)."""
    def build(nt, bsdf):
        p = coords(nt)
        n = out(noise(nt, p, 0.5, 5, 0.6), 'Factor')
        f = out(noise(nt, p, 3.0, 6, 0.7), 'Factor')
        col = ramp(nt, math(nt, 'ADD', math(nt, 'MULTIPLY', n, 0.6), math(nt, 'MULTIPLY', f, 0.4)),
                   [(0.3, srgb('#3f4a22')), (0.55, srgb(base)), (0.75, srgb('#8a8a48'))])
        h = f
        if stones:
            v = voronoi(nt, p, 1.4, 1.0)
            m = math(nt, 'MULTIPLY', maprange(nt, out(v, 'Distance'), 0.3, 0.18),
                     maprange(nt, n, 0.55 - stones * 0.3, 0.6 - stones * 0.3))
            col = mix(nt, m, col, srgb('#bdb49c'))
            h = math(nt, 'ADD', h, m)
        principled(nt, bsdf, col, rough=0.92, bump=h, bump_strength=0.4, bump_dist=0.15, spec=0.25)
    return C.material(name, build)


def palette(era, land):
    """Every material the scene uses, keyed by role. Weathering follows the era."""
    w = {2: 0.05, 3: 0.05, 4: 0.05, 5: 0.35, 6: 0.75}.get(era, 0.05)
    return {
        'ground': ground(land['lc'], land['static']),
        'strata': strata(),
        'water': water(),
        'terrace': stone('terrace', '#aca288', '#3d372c', 1.8),
        'terrace_old': stone('terrace_old', '#6f7058', '#2f3125', 1.8),
        'platform': stone('platform', '#c9bfa6', '#5c5446', 1.3),
        'stone': stone('stone', '#cbc2ac', '#5c5446', 1.5),
        'stone_round': stone('stone_round', '#cfc6ae', '#8a816c', 0.6),
        'patio': plaster('patio', '#a8987a', 0.4, '#7c6a4c'),
        'ruin_top': grass('ruin_top', '#66703a', 0.5),
        'mound': grass('mound', '#5e6b31', 0.25),
        'daub': daub(),
        'poles': flat('poles', '#5b4632', 0.85),
        'thatch': thatch('thatch', 0.0),
        'thatch_old': thatch('thatch_old', 1.0),
        'ember': emission('ember', '#ff6a20', 6.0),
        'fire': emission('fire', '#ff8a3a', 40.0),
        'plaster': plaster(f'plaster_{era}', '#cdc1a6', w),
        'floor': plaster(f'floor_{era}', '#8f8673', min(1.0, w + 0.2), '#6a6652'),
        'stela': flat('stela', '#d2cab4', 0.85),
        'void': flat('void', '#120f0d', 0.9),
        'sherd': flat('sherd', '#b5592f', 0.55),
        'sherd_dark': flat('sherd_dark', '#3a2c24', 0.5),
        'far_ground': grass('far_ground', '#6b7445'),
        'cap_plaster': plaster('cap_plaster', '#c6baa0', 0.0),
        'cap_plaster_old': plaster('cap_plaster_old', '#d6cdb8', 0.55, '#6f6a5e'),
        'cap_red': plaster('cap_red', '#a8432f', 0.0),
        'cap_red_old': plaster('cap_red_old', '#7d4a3a', 0.55, '#5a4a40'),
        'cap_ruin': plaster('cap_ruin', '#a39b88', 0.9, '#5a5a4a'),
        'pit': flat('pit', '#3b2a1e', 0.95),
        'string': flat('string', '#f2efe6', 0.6),
        'wood': flat('wood', '#5a4532', 0.8),
        'screen': flat('screen', '#4a4a48', 0.5, Metallic=0.6),
        'bucket': flat('bucket', '#c46a2c', 0.45),
        'spoil': flat('spoil', '#6d4c33', 0.95),
        'plinth': plinth(),
        'brass': brass(),
        'backdrop': backdrop(),
        'bark': flat('bark', '#4b4236', 0.9),
        'leaf_forest': foliage('leaf_forest', '#1c3217', '#2f5224', '#5f843a'),
        'leaf_ceiba': foliage('leaf_ceiba', '#2b4520', '#4d7030', '#8aa452'),
        'leaf_palm': foliage('leaf_palm', '#2f4a1c', '#557a2c', '#94a854', 0.03),
        'leaf_light': foliage('leaf_light', '#3a5426', '#6a8c3c', '#a6ba6a'),
        'leaf_dark': foliage('leaf_dark', '#14261b', '#24402b', '#48683e'),
        'leaf_emergent': foliage('leaf_emergent', '#2f3e23', '#56683c', '#949d68', 0.03),
        'leaf_shrub': foliage('leaf_shrub', '#2a3a18', '#4d6128', '#80893e'),
        'leaf_fruit': foliage('leaf_fruit', '#16301a', '#244a22', '#3f6a30'),
        'maize': foliage('maize', '#4a6a24', '#6d8c32', '#a3ac52', 0.02),
        'maize_dry': foliage('maize_dry', '#7d653a', '#a88c56', '#cdb173', 0.02),
        'tassel': flat('tassel', '#c9b46a', 0.7),
    }
