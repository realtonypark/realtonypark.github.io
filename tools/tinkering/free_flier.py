"""Render the homepage free-flier, a concept based on Tars Discovery's public art.

blender -b --factory-startup --python-exit-code 1 -P tools/tinkering/free_flier.py -- /tmp/free-flier
python3 tools/tinkering/pack_free_flier.py /tmp/free-flier assets

Add --preview after the output directory for a quick render of the detail pose.
"""

import argparse
import random
import sys
from math import cos, pi, radians, tau
from pathlib import Path

import bpy
from mathutils import Vector


def color(hex_rgb):
    """Convert sRGB color swatches to Blender's scene-linear RGB."""
    values = [int(hex_rgb[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in values)


def material(name, swatch, metallic=0, roughness=0.45, grain=None, coat=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    surface = nodes["Principled BSDF"]
    rgb = color(swatch)
    mat.diffuse_color = surface.inputs["Base Color"].default_value = (*rgb, 1)
    surface.inputs["Metallic"].default_value = metallic
    surface.inputs["Roughness"].default_value = roughness
    surface.inputs["Coat Weight"].default_value = coat
    if grain:
        stretch, strength = grain
        coords = nodes.new("ShaderNodeTexCoord")
        direction = nodes.new("ShaderNodeVectorMath")
        direction.operation = "MULTIPLY"
        direction.inputs[1].default_value = stretch
        links.new(coords.outputs["Object"], direction.inputs[0])
        noise = nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 1
        links.new(direction.outputs["Vector"], noise.inputs["Vector"])
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.28
        bump.inputs["Distance"].default_value = strength
        links.new(noise.outputs["Fac"], bump.inputs["Height"])
        links.new(bump.outputs["Normal"], surface.inputs["Normal"])
        variation = nodes.new("ShaderNodeMapRange")
        variation.inputs["To Min"].default_value = roughness - 0.12
        variation.inputs["To Max"].default_value = roughness + 0.13
        links.new(noise.outputs["Fac"], variation.inputs["Value"])
        links.new(variation.outputs["Result"], surface.inputs["Roughness"])
    return mat


def finish(name, parent, mat, bevel):
    obj = bpy.context.object
    obj.name, obj.parent = name, parent
    obj.data.materials.append(mat)
    if bevel:
        edge = obj.modifiers.new("Machined edge", "BEVEL")
        edge.width, edge.segments = bevel, 3
        normals = obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
        normals.keep_sharp = True
    return obj


def block(parent, name, p, size, mat, bevel=0.015):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p)
    bpy.context.object.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(name, parent, mat, bevel)


def cylinder(parent, name, p, radius, depth, mat, axis=(0, 0, 1), sides=32, bevel=0.006):
    rotation = Vector(axis).to_track_quat("Z", "Y").to_euler()
    bpy.ops.mesh.primitive_cylinder_add(vertices=sides, radius=radius, depth=depth,
                                       location=p, rotation=rotation)
    return finish(name, parent, mat, bevel)


def group(name, parent=None, location=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.parent, obj.location = parent, location
    return obj


def cable(parent, name, points, radius, mat):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution = "3D", radius, 4
    path = curve.splines.new("BEZIER")
    path.bezier_points.add(len(points) - 1)
    for point, position in zip(path.bezier_points, points):
        point.co = position
        point.handle_left_type = point.handle_right_type = "AUTO"
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    curve.materials.append(mat)


def label(parent, body, p, size, mat):
    font = bpy.data.curves.new(body, "FONT")
    font.body, font.size, font.space_character = body, size, 1.12
    obj = bpy.data.objects.new(body, font)
    bpy.context.collection.objects.link(obj)
    obj.parent, obj.location = parent, p
    obj.rotation_euler.x = tau / 4
    font.materials.append(mat)


def enclosure(root, steel, alloy, dark, black, brass, copper):
    block(root, "Equipment enclosure", (0, 0, 0), (2.12, 1.68, 1.52), dark, 0.065)
    for z in (-0.77, 0.77):
        block(root, "Machined end plate", (0, 0, z), (2.19, 1.79, 0.13), alloy, 0.036)
    for x in (-1.02, 1.02):
        for y in (-0.80, 0.80):
            block(root, "Corner extrusion", (x, y, 0), (0.18, 0.18, 1.65), alloy, 0.027)
            cylinder(root, "Cover screw", (x, y, 0.843), 0.041, 0.020, steel, sides=12)

    block(root, "Hatch gasket", (0, -0.872, 0), (1.95, 0.10, 1.31), black, 0.048)
    block(root, "Sample access hatch", (-0.025, -0.931, 0), (1.82, 0.11, 1.18), alloy, 0.051)
    for x in (-0.81, 0.76):
        for z in (-0.48, 0.48):
            cylinder(root, "Captive hatch bolt", (x, -0.998, z), 0.043, 0.028, steel, (0, -1, 0), 12)
            block(root, "Screw drive", (x, -1.014, z), (0.039, 0.006, 0.010), black, 0.002)
    for z in (-0.32, 0.32):
        block(root, "Hatch hinge", (-1.015, -0.938, z), (0.18, 0.14, 0.20), steel)
        cylinder(root, "Hinge pin", (-1.077, -1.006, z), 0.036, 0.24, alloy)
    block(root, "Asset plate", (-0.33, -0.992, 0.12), (0.68, 0.014, 0.34), steel, 0.017)
    label(root, "TARS", (-0.592, -1.002, 0.12), 0.162, black)
    label(root, "FREE-FLIER", (-0.588, -1.002, 0.017), 0.056, black)
    for radius, depth, y, mat in [(0.149, 0.072, -0.991, steel),
                                  (0.111, 0.058, -1.025, black),
                                  (0.066, 0.048, -1.055, brass)]:
        cylinder(root, "Sealed service connector", (0.51, y, -0.07), radius, depth, mat, (0, -1, 0))
    block(root, "Hatch latch", (0.48, -1.005, -0.31), (0.31, 0.056, 0.075), steel)

    for z in (-0.38, 0.35):
        block(root, "Side module standoff", (1.083, -0.11, z), (0.15, 1.11, 0.60), black, 0.042)
        block(root, "Side module cover", (1.184, -0.11, z), (0.16, 1.04, 0.55), steel, 0.041)
        block(root, "Radiator recess", (1.267, -0.11, z), (0.021, 0.79, 0.33), dark)
        for row in range(6):
            block(root, "Radiator fin", (1.293, -0.11, z - 0.123 + row * 0.049),
                  (0.046, 0.71, 0.023), alloy, 0.004)
        for y in (-0.53, 0.31):
            for edge_z in (z - 0.199, z + 0.199):
                cylinder(root, "Radiator screw", (1.269, y, edge_z), 0.026, 0.016, dark, (1, 0, 0), 8)

    for y in (0.51, 0.63):
        cable(root, "Copper-covered harness",
              [(0.92, y, 0.78), (1.16, y, 0.72), (1.24, y, 0.49),
               (1.20, y, 0.09), (1.17, y - 0.15, -0.35)], 0.021, copper)
        block(root, "Harness clip", (1.209, y, 0.16), (0.075, 0.09, 0.065), steel, 0.008)
    for x in (-0.76, 0.76):
        block(root, "Stand-off rail", (x, 0, -0.885), (0.22, 1.51, 0.17), steel, 0.026)
    block(root, "Underside electronics", (0, 0.01, -0.925), (1.21, 1.15, 0.18), dark, 0.023)
    for x in (-0.47, -0.26, 0.26, 0.47):
        block(root, "Bottom reinforcing rib", (x, 0, -1.018), (0.048, 1.13, 0.068), steel, 0.008)
    for x in (-0.44, 0.44):
        cylinder(root, "Recessed docking socket", (x, -0.576, -0.94), 0.073, 0.071, steel, (0, -1, 0))
        cylinder(root, "Socket interior", (x, -0.614, -0.94), 0.048, 0.009, black, (0, -1, 0))
    cylinder(root, "Antenna base", (-0.70, -0.08, 0.864), 0.117, 0.10, dark)
    cylinder(root, "Antenna mast", (-0.70, -0.08, 1.044), 0.025, 0.31, alloy)
    cylinder(root, "Antenna cap", (-0.70, -0.08, 1.20), 0.059, 0.05, steel)


def solar_array(root, steel, alloy, dark):
    hinge = group("Deployed solar mast", root, (0.49, 0.14, 0.82))
    hinge.rotation_euler = (radians(-13), radians(24), radians(17))
    block(hinge, "Mount", (0, 0, 0.08), (0.50, 0.37, 0.25), steel, 0.041)
    cylinder(hinge, "Hinge barrel", (0, 0, 0.24), 0.098, 0.58, alloy, (1, 0, 0))
    block(hinge, "Deployable boom", (0, 0, 0.43), (0.23, 0.14, 0.39), steel)
    panels = [material(f"Photovoltaic cell {n + 1}", swatch, 0.54, 0.30, coat=0.26)
              for n, swatch in enumerate(("102c59", "15386b", "182a54", "162f62", "153567"))]
    trace = material("Silver solar cell interconnects", "9cb0c7", 0.72, 0.43)
    rng = random.Random(92)
    for index in range(4):
        z = 0.94 + index * 0.663
        panel = group(f"Solar array segment {index + 1}", hinge, (0, 0, z))
        block(panel, "Aluminum frame", (0, 0, 0), (1.30, 0.085, 0.647), alloy, 0.015)
        block(panel, "Solar backplate", (0, -0.044, 0), (1.238, 0.029, 0.593), dark, 0.008)
        for row in range(3):
            for col in range(5):
                x, cell_z = (col - 2) * 0.243, (row - 1) * 0.192
                block(panel, "Solar cell", (x, -0.063, cell_z), (0.228, 0.017, 0.177),
                      rng.choice(panels), 0.004)
                for offset in (-0.055, 0.055):
                    block(panel, "Bus wire", (x + offset, -0.073, cell_z),
                          (0.004, 0.003, 0.164), trace, 0)
        for x in (-0.58, 0.58):
            block(panel, "Joining tab", (x, 0.034, -0.33), (0.072, 0.095, 0.068), steel, 0.008)


def area(name, location, target, energy, size, swatch):
    lamp = bpy.data.lights.new(name, "AREA")
    lamp.energy, lamp.size, lamp.color = energy, size, color(swatch)
    obj = bpy.data.objects.new(name, lamp)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    obj.rotation_euler = (Vector(target) - Vector(location)).to_track_quat("-Z", "Y").to_euler()


def pose(root, progress):
    turn = (1 - cos(progress * pi)) / 2
    root.rotation_euler = (radians(-4 + 7 * turn),
                           radians(-5 - 6 * turn),
                           radians(5 - 28 * turn))


def render(scene, path, width, height, samples):
    scene.render.resolution_x, scene.render.resolution_y = width, height
    scene.cycles.samples = samples
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--preview", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    args.output.mkdir(parents=True, exist_ok=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 5
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "AgX"
    scene.world = bpy.data.worlds.new("Cool orbital ambience")
    scene.world.use_nodes = True
    ambient = scene.world.node_tree.nodes["Background"]
    ambient.inputs["Color"].default_value = (*color("a0b4d8"), 1)
    ambient.inputs["Strength"].default_value = 0.36

    root = group("Tars Discovery free-flier concept")
    alloy = material("Brushed aluminum", "bab9ad", 0.73, 0.36, ((49, 172, 302), 0.012))
    steel = material("Bead-blasted titanium", "92979b", 0.76, 0.42, ((105, 99, 101), 0.016))
    dark = material("Dark anodized alloy", "3b4855", 0.68, 0.39)
    black = material("Gaskets and inserts", "181c24", 0.12, 0.54)
    brass = material("Service connector brass", "a37d49", 0.76, 0.32)
    copper = material("Copper harness jacket", "b97538", 0.55, 0.34)
    enclosure(root, steel, alloy, dark, black, brass, copper)
    solar_array(root, steel, alloy, dark)

    area("Warm key", (-3.8, -5.8, 6.7), (0, 0, 1), 1260, 3.6, "fff0d4")
    area("Blue Earth bounce", (4.3, -2.8, -0.1), (0, 0, 0.65), 520, 5.2, "a2c7ff")
    area("Hard sunlight rim", (3.2, 3.7, 4.9), (0, 0, 1), 1530, 2.25, "ffdbb4")
    area("Solar glass reflection", (-0.1, -6.8, 5.1), (0.8, 0.2, 2.8), 340, 4.3, "d4e5ff")

    camera = bpy.data.cameras.new("Orbital survey")
    scene.camera = bpy.data.objects.new(camera.name, camera)
    bpy.context.collection.objects.link(scene.camera)
    camera.type = "ORTHO"
    scene.camera.location = (5.7, -11.5, 4.0)
    scene.camera.rotation_euler = (Vector((0.52, 0, 1.34)) - scene.camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.ortho_scale = 8.05
    # Give the tall array equal headroom in the wider detail crop.
    detail_offset = scene.camera.rotation_euler.to_matrix() @ Vector((0, 0.20, 0))
    scene.camera.location += detail_offset
    pose(root, 0.49)
    render(scene, args.output / "detail.png", 900, 660, 20 if args.preview else 64)
    if args.preview:
        return

    scene.camera.location -= detail_offset
    camera.ortho_scale = 5.85
    # Sample one eased turn. The banner plays it forward and back.
    for index in range(36):
        pose(root, index / 35)
        render(scene, args.output / f"frame-{index:02}.png", 192, 192, 20)


if __name__ == "__main__":
    main()
