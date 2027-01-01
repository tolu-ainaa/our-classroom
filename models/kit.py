"""Small helpers shared by the model scripts.

Every position here uses the app's axes, not Blender's: x is left to right, y is up and
z is back to front, in metres, with (0, 0, 0) in the middle of the floor. That way the
numbers match src/rooms.ts. Blender has z pointing up, so `to_blender` converts, and the
glTF exporter converts back.

A model is made of parts (`box`, `soft_box`, `turned`). `add` joins parts of one colour
into one named object, which costs a phone or iPad one drawing step however many parts it has.
"""

import math

import bmesh
import bpy
from mathutils import Matrix, Vector


def to_blender(x, y, z):
    return (x, -z, y)


def start_empty_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, hex_colour, roughness=0.85, glow=0.0, alpha=1.0):
    """A plain colour, written as a normal web hex value such as "#b5d4f4".

    `alpha` below 1 makes it see-through, like the bubble tube.
    """

    def linear(channel):  # Blender wants linear light; hex colours are sRGB
        return channel / 12.92 if channel <= 0.04045 else ((channel + 0.055) / 1.055) ** 2.4

    colour = (*(linear(int(hex_colour[i : i + 2], 16) / 255) for i in (1, 3, 5)), 1)
    result = bpy.data.materials.new(name)
    result.use_nodes = True
    result.use_backface_culling = True  # exported as single-sided, which is cheaper to draw
    shader = next(node for node in result.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = colour
    shader.inputs["Roughness"].default_value = roughness
    if glow:
        shader.inputs["Emission Color"].default_value = colour
        shader.inputs["Emission Strength"].default_value = glow
    if alpha < 1:
        shader.inputs["Alpha"].default_value = alpha
        result.surface_render_method = "BLENDED"
    return result


def _take(shape):
    """Turns a bmesh into a part: a list of corners and a list of faces."""
    bmesh.ops.recalc_face_normals(shape, faces=shape.faces)
    shape.verts.index_update()
    part = ([tuple(v.co) for v in shape.verts], [[v.index for v in face.verts] for face in shape.faces])
    shape.free()
    return part


def box(low, high):
    """A box with sharp edges, from its lowest corner to its highest."""
    return soft_box(low, high, 0)


def soft_box(low, high, radius=0.03, steps=None):
    """A box with rounded edges. Most things in the room use this, so nothing looks sharp.

    Small curves get one step and bigger ones two, because smooth shading hides the difference
    and a room full of small curves adds up.
    """
    steps = steps or (1 if radius <= 0.03 else 2)
    size = [b - a for a, b in zip(low, high)]
    assert min(size) > 0, f"a box is inside out or flat: {low} to {high}"
    shape = bmesh.new()
    bmesh.ops.create_cube(shape, size=1)
    middle = to_blender(*((a + b) / 2 for a, b in zip(low, high)))
    for vertex in shape.verts:
        x, y, z = vertex.co
        vertex.co = (x * size[0] + middle[0], y * size[2] + middle[1], z * size[1] + middle[2])
    if radius:
        radius = min(radius, min(size) / 2 * 0.98)
        bmesh.ops.bevel(
            shape, geom=shape.edges[:], offset=radius, segments=steps, profile=0.5, affect="EDGES"
        )
    return _take(shape)


def turned(at, outline, axis="y", sides=16, squash=(1, 1)):
    """A round shape, like something made on a lathe.

    `outline` lists (distance along the axis, radius) from one end to the other.
    `squash` flattens the circle, for things like coats that are wider than they are deep.
    """
    shape = bmesh.new()
    rings = []
    for along, radius in outline:
        ring = []
        for step in range(sides):
            angle = math.tau * step / sides
            a, b = math.cos(angle) * radius * squash[0], math.sin(angle) * radius * squash[1]
            offset = {"x": (along, a, b), "y": (a, along, b), "z": (a, b, along)}[axis]
            ring.append(shape.verts.new(to_blender(*(p + o for p, o in zip(at, offset)))))
        rings.append(ring)
    for one, two in zip(rings, rings[1:]):
        for i in range(sides):
            shape.faces.new((one[i], one[(i + 1) % sides], two[(i + 1) % sides], two[i]))
    shape.faces.new(rings[0])
    shape.faces.new(rings[-1])
    return _take(shape)


def ball(at, radius, sides=18):
    steps = sides // 2
    bends = [math.pi * i / steps for i in range(steps + 1)]
    return turned(at, [(-math.cos(b) * radius, max(math.sin(b) * radius, 0.002)) for b in bends], sides=sides)


def ring(at, radius, thick, axis="y", sweep=(0, 360), sides=28, round_sides=8):
    """A hoop, or part of one. `axis` is the direction you would look through it.

    `sweep` is in degrees. With axis "x" or "z", 0 is sideways and 90 is straight up.
    """
    start, end = (math.radians(d) for d in sweep)
    whole = sweep[1] - sweep[0] == 360
    shape = bmesh.new()
    loops = []
    for i in range(sides if whole else sides + 1):
        angle = start + (end - start) * i / sides
        loop = []
        for j in range(round_sides):
            around = math.tau * j / round_sides
            reach, along = radius + math.cos(around) * thick, math.sin(around) * thick
            a, b = math.cos(angle) * reach, math.sin(angle) * reach
            offset = {"x": (along, b, a), "y": (a, along, b), "z": (a, b, along)}[axis]
            loop.append(shape.verts.new(to_blender(*(p + o for p, o in zip(at, offset)))))
        loops.append(loop)
    for one, two in zip(loops, loops[1:] + loops[:1] if whole else loops[1:]):
        for j in range(round_sides):
            k = (j + 1) % round_sides
            shape.faces.new((one[j], one[k], two[k], two[j]))
    if not whole:
        shape.faces.new(loops[0])
        shape.faces.new(loops[-1])
    return _take(shape)


def half_dome(at, radius, height, thick, sweep=(-10, 190), sides=22, steps=8):
    """A hollow shell like a bandstand, open towards the front of the room (low z)."""
    start, end = (math.radians(d) for d in sweep)
    shape = bmesh.new()

    def skin(wide, tall):
        rows = []
        for row in range(steps + 1):
            up = math.pi / 2 * row / steps
            around = [start + (end - start) * i / sides for i in range(sides + 1)]
            points = [(math.cos(a) * math.cos(up) * wide, math.sin(up) * tall, math.sin(a) * math.cos(up) * wide) for a in around]
            rows.append([shape.verts.new(to_blender(*(p + o for p, o in zip(at, point)))) for point in points])
        for low, high in zip(rows, rows[1:]):
            for i in range(sides):
                shape.faces.new((low[i], low[i + 1], high[i + 1], high[i]))
        return rows

    outside, inside = skin(radius, height), skin(radius - thick, height - thick)
    for i in range(sides):  # along the floor
        shape.faces.new((outside[0][i], outside[0][i + 1], inside[0][i + 1], inside[0][i]))
    for side in (0, -1):  # up the two open edges
        for row in range(steps):
            shape.faces.new((outside[row][side], outside[row + 1][side], inside[row + 1][side], inside[row][side]))
    bmesh.ops.remove_doubles(shape, verts=shape.verts[:], dist=0.0005)  # the rows meet at the top
    return _take(shape)


def marker(name, at):
    """An invisible, named point, so the app knows where to put something later."""
    point = bpy.data.objects.new(name, None)
    point.location = to_blender(*at)
    bpy.context.scene.collection.objects.link(point)


def preview_sign(picture, at, size):
    """Shows a picture on the back wall in test pictures only. Call it after `export_glb`."""
    x, y, z = at
    half = size / 2
    corners = [(x + half, y - half, z), (x - half, y - half, z), (x - half, y + half, z), (x + half, y + half, z)]
    mesh = bpy.data.meshes.new("preview-sign")
    mesh.from_pydata([to_blender(*corner) for corner in corners], [], [(0, 1, 2, 3)])
    for loop, uv in zip(mesh.uv_layers.new().data, ((0, 0), (1, 0), (1, 1), (0, 1))):
        loop.uv = uv
    paint = bpy.data.materials.new("preview-sign")
    paint.use_nodes = True
    nodes, links = paint.node_tree.nodes, paint.node_tree.links
    shader = next(node for node in nodes if node.type == "BSDF_PRINCIPLED")
    image = nodes.new("ShaderNodeTexImage")
    image.image = bpy.data.images.load(picture)
    links.new(image.outputs["Color"], shader.inputs["Base Color"])
    links.new(image.outputs["Alpha"], shader.inputs["Alpha"])
    mesh.materials.append(paint)
    bpy.context.scene.collection.objects.link(bpy.data.objects.new("preview-sign", mesh))


def turn(part, degrees, around, axis="y"):
    """Rotates a part around a point."""
    vertices, faces = part
    centre = Vector(to_blender(*around))
    spin = Matrix.Rotation(math.radians(degrees), 3, Vector(to_blender(*(float(axis == a) for a in "xyz"))))
    return ([tuple(spin @ (Vector(v) - centre) + centre) for v in vertices], faces)


def add(name, mat, *parts):
    """Joins parts of one colour into one named object."""
    vertices, faces = [], []
    for part_vertices, part_faces in parts:
        first = len(vertices)
        vertices += part_vertices
        faces += [[first + corner for corner in face] for face in part_faces]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(mat)
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    mesh.set_sharp_from_angle(angle=math.radians(50))
    result = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(result)
    # Keeps big flat faces looking flat while their rounded edges stay smooth.
    flat = result.modifiers.new("flat-faces", "WEIGHTED_NORMAL")
    flat.keep_sharp = True
    flat.weight = 100
    return result


def export_glb(path):
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_texcoords=False,  # nothing has a texture yet
        export_cameras=False,
        export_lights=False,
        export_animations=False,
    )


def render_picture(path, camera_at, look_at, size=(960, 720), view=45, samples=16, daylight=1.0):
    """Saves a picture from one point, in soft daylight, for checking by eye.

    Lower `daylight` to dim the room, so its own lights show.
    `view` is how many degrees the camera sees along the longer side of the picture.
    """
    scene = bpy.context.scene
    camera = bpy.data.objects.new("preview-camera", bpy.data.cameras.new("preview-camera"))
    camera.data.angle = math.radians(view)
    camera.location = to_blender(*camera_at)
    direction = Vector(to_blender(*look_at)) - camera.location
    camera.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()

    sun = bpy.data.objects.new("preview-sun", bpy.data.lights.new("preview-sun", "SUN"))
    sun.data.energy = 1.5 * daylight
    sun.data.angle = 0.6  # a big soft sun, so shadows have gentle edges
    sun.rotation_euler = (math.radians(-38), math.radians(18), 0)

    world = bpy.data.worlds.new("preview-sky")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (1, 0.985, 0.96, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.7 * daylight

    for item in (camera, sun):
        scene.collection.objects.link(item)
    scene.camera, scene.world = camera, world
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    # Use the graphics card when there is one, which is several times quicker.
    settings = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "CUDA", "HIP", "METAL"):
        try:
            settings.compute_device_type = kind
        except TypeError:  # this computer's Blender doesn't know that kind
            continue
        settings.get_devices()
        cards = [device for device in settings.devices if device.type == kind]
        if cards:
            for device in settings.devices:
                device.use = device in cards
            scene.cycles.device = "GPU"
            break
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = size
    scene.view_settings.view_transform = "Standard"
    if path.endswith(".jpg"):
        scene.render.image_settings.file_format = "JPEG"
        scene.render.image_settings.quality = 85
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    for item in (camera, sun):
        bpy.data.objects.remove(item)
