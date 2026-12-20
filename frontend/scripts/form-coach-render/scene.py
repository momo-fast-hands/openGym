# blender -b --factory-startup -P scene.py -- <rec dir> <id> <out dir> [stills|video] [angles csv]   (README.md)
import bpy, json, math, os, sys
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:]
REC, ID, OUT = argv[0], argv[1], argv[2]
MODE = argv[3] if len(argv) > 3 else 'stills'
ANGLES = [float(a) for a in argv[4].split(',')] if len(argv) > 4 else [0, 45, 90, 135, 180, 225, 270, 315]
meta = json.load(open(os.path.join(REC, ID + '.json')))
FPS, N = meta['fps'], meta['frames']
os.makedirs(OUT, exist_ok=True)

# --- scene ---------------------------------------------------------------------------------------------------
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
bpy.ops.import_scene.gltf(filepath=os.path.join(REC, ID + '.glb'))
sc.render.fps = FPS
sc.frame_start, sc.frame_end = 0, N - 1  # frame N == frame 0: a seamless loop
# glTF animation starts at frame 1 by Blender's import; shift all actions so frame f = t * fps
for a in bpy.data.actions:
    for fc in a.fcurves if hasattr(a, 'fcurves') else []:
        for k in fc.keyframe_points:
            k.co.x -= 1; k.handle_left.x -= 1; k.handle_right.x -= 1
            k.interpolation = 'LINEAR'

def hexcol(h, a=1.0):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x ** 2.2 for x in c] + [a]

objs = {o.name: o for o in bpy.data.objects}
body = next(o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith('body'))

# Skin: the baked vertex colours (skin, shorts, hair), softly translucent.
skin = bpy.data.materials.new('skin'); skin.use_nodes = True
nt = skin.node_tree; bsdf = nt.nodes['Principled BSDF']
attr = nt.nodes.new('ShaderNodeVertexColor'); attr.layer_name = body.data.color_attributes[0].name if body.data.color_attributes else ''
nt.links.new(attr.outputs['Color'], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = 0.5
bsdf.inputs['Subsurface Weight'].default_value = 0.12
bsdf.inputs['Subsurface Radius'].default_value = (0.9, 0.35, 0.2)
bsdf.inputs['Subsurface Scale'].default_value = 0.01
body.data.materials.clear(); body.data.materials.append(skin)
for p in body.data.polygons: p.use_smooth = True

# Muscles: red with fibres along each head (the head's UV runs u around, v along: stripes in u), glowing with effort.
def muscle_mat(name, base, primary):
    m = bpy.data.materials.new(name); m.use_nodes = True
    t = m.node_tree; b = t.nodes['Principled BSDF']
    tc = t.nodes.new('ShaderNodeTexCoord')
    wave = t.nodes.new('ShaderNodeTexWave'); wave.wave_type = 'BANDS'; wave.bands_direction = 'X'
    wave.inputs['Scale'].default_value = 28; wave.inputs['Distortion'].default_value = 3; wave.inputs['Detail'].default_value = 4
    t.links.new(tc.outputs['UV'], wave.inputs['Vector'])
    ramp = t.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = [c * 0.55 for c in base[:3]] + [1]; ramp.color_ramp.elements[1].color = base
    t.links.new(wave.outputs['Fac'], ramp.inputs['Fac'])
    t.links.new(ramp.outputs['Color'], b.inputs['Base Color'])
    bump = t.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.35
    t.links.new(wave.outputs['Fac'], bump.inputs['Height']); t.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = 0.42
    b.inputs['Coat Weight'].default_value = 0.25
    t.links.new(ramp.outputs['Color'], b.inputs['Emission Color'])
    em = b.inputs['Emission Strength']
    for f in range(N + 1):  # brighter as the muscle works harder (the spec's effort for each moment of the rep)
        e = meta['effort'][f]
        em.default_value = (0.25 + 1.6 * e) if primary else (0.08 + 0.35 * e)
        em.keyframe_insert('default_value', frame=f)
    return m

prim = muscle_mat('muscle-primary', hexcol('#c0392b'), True)
sec = muscle_mat('muscle-secondary', hexcol('#e08a74'), False)
for o in bpy.data.objects:
    if o.type == 'MESH' and ':' in o.name:
        mid = o.name.split(':')[0]
        o.data.materials.clear(); o.data.materials.append(prim if mid in meta['primary'] else sec)
        for p in o.data.polygons: p.use_smooth = True

# Studio: pale floor and walls that fade to the same tone, a big soft key, a fill and a rim.
w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = hexcol('#ecebe8'); w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.45
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0)); floor = bpy.context.object
fm = bpy.data.materials.new('floor'); fm.use_nodes = True
fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = hexcol('#e4e3df'); fm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.9
floor.data.materials.append(fm)

def light(kind, loc, energy, size, color='#ffffff'):
    d = bpy.data.lights.new(kind, 'AREA'); d.energy = energy; d.size = size; d.color = hexcol(color)[:3]
    o = bpy.data.objects.new(kind, d); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector((0, 0, 1)).rotation_difference(Vector(loc) - Vector((0, 0, 1.0)))).to_euler()
    return o
light('key', (2.2, -2.6, 3.4), 520, 1.6, '#fff3e6')
light('fill', (-3.0, -1.5, 1.8), 90, 3, '#e6eeff')
light('rim', (-0.8, 3.0, 2.8), 420, 1.2)

# Cables: a thin dark rod per segment, keyed to the recorded ends each frame.
cm = bpy.data.materials.new('cable'); cm.use_nodes = True; cm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = hexcol('#3a3a3e')
segs = len(meta['cables'][0]) // 6
yup = lambda v: Vector((v[0], -v[2], v[1]))  # three.js y-up -> Blender z-up
for s in range(segs):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.0035, depth=1, vertices=12); c = bpy.context.object; c.data.materials.append(cm)
    for f in range(N + 1):
        a = meta['cables'][f]; p, q = yup(a[s * 6:s * 6 + 3]), yup(a[s * 6 + 3:s * 6 + 6])
        d = q - p
        c.location = (p + q) / 2; c.rotation_mode = 'QUATERNION'; c.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d)
        c.scale = (1, 1, max(d.length, 1e-4))
        for prop in ('location', 'rotation_quaternion', 'scale'): c.keyframe_insert(prop, frame=f)

# The movement to learn: the hands' path while working (exhale), as a soft green line with an arrowhead.
mid = [(Vector(p[:3]) + Vector(p[3:])) / 2 for p in meta['palms']]
work = [f for f in range(N) if meta['breath'][f] == 'exhale'] or list(range(N // 2))
pts = [yup(mid[f]) for f in work]
if len(pts) > 2 and (pts[-1] - pts[0]).length > 0.08:
    cu = bpy.data.curves.new('path', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.01
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts): sp.points[i].co = (p.x, p.y, p.z + 0, 1)
    po = bpy.data.objects.new('path', cu); sc.collection.objects.link(po)
    am = bpy.data.materials.new('arrow'); am.use_nodes = True; ab = am.node_tree.nodes['Principled BSDF']
    ab.inputs['Base Color'].default_value = hexcol('#2fbf5a'); ab.inputs['Emission Color'].default_value = hexcol('#2fbf5a'); ab.inputs['Emission Strength'].default_value = 0.6
    ab.inputs['Alpha'].default_value = 0.85
    cu.materials.append(am)
    d = (pts[-1] - pts[-3]).normalized()
    bpy.ops.mesh.primitive_cone_add(radius1=0.035, depth=0.08, vertices=24, location=pts[-1] + d * 0.02)
    head = bpy.context.object; head.rotation_mode = 'QUATERNION'; head.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d); head.data.materials.append(am)

# Framing: the body and kit over the rep, seen from a ring of cameras a little above chest height.
dg = bpy.context.evaluated_depsgraph_get()
lo, hi = Vector((1e9,) * 3), Vector((-1e9,) * 3)
for f in range(0, N, max(1, N // 8)):
    sc.frame_set(f); dg = bpy.context.evaluated_depsgraph_get()
    ev = body.evaluated_get(dg)
    for v in ev.to_mesh().vertices:
        p = ev.matrix_world @ v.co; lo = Vector(map(min, lo, p)); hi = Vector(map(max, hi, p))
    ev.to_mesh_clear()
center = (lo + hi) / 2; radius = (hi - lo).length / 2
cam_d = bpy.data.cameras.new('cam'); cam_d.lens = 50
cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
dist = radius / math.tan(cam_d.angle / 2) * 0.84  # the lifter fills the frame; the machine may crop

sc.render.engine = 'BLENDER_EEVEE'
ee = sc.eevee
for k, v in (('use_raytracing', True), ('taa_render_samples', int(os.environ.get('TAA', 24))), ('use_shadows', True)):
    if hasattr(ee, k): setattr(ee, k, v)
sc.render.resolution_x = sc.render.resolution_y = int(os.environ.get('RES', 480))
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast' if 'AgX - Medium High Contrast' in [l.name for l in []] else 'None'
sc.render.film_transparent = False

def aim(yaw):
    a = math.radians(yaw)
    # yaw 0 = in front of the lifter (three.js +z = Blender -y)
    cam.location = center + Vector((math.sin(a), -math.cos(a), 0.12)).normalized() * dist
    cam.rotation_euler = (center - cam.location).to_track_quat('-Z', 'Y').to_euler()

if MODE == 'stills':
    for yaw in ANGLES:
        aim(yaw)
        for f in (0, int(N * 0.45)):
            sc.frame_set(f); sc.render.filepath = os.path.join(OUT, f'{ID}-a{int(yaw):03d}-f{f:03d}.png')
            bpy.ops.render.render(write_still=True)
else:
    sc.render.image_settings.file_format = 'PNG'
    for yaw in ANGLES:
        aim(yaw)
        sc.render.filepath = os.path.join(OUT, f'{ID}-a{int(yaw):03d}', 'f')
        bpy.ops.render.render(animation=True)
print('DONE', ID, N, 'frames', 'radius', round(radius, 2))
