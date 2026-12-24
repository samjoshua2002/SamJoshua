# Photographs the pieces in soft studio light, in white and in black, on nothing: the page puts its own ground under them. tools/studio.mjs then packs them.
#   Blender --background --factory-startup --python tools/studio.py -- pieces.glb out_dir [still|turn] [paint]
import bpy, sys, math
from mathutils import Vector, Matrix
args = sys.argv[sys.argv.index('--') + 1:]; GLB, OUT = args[:2]; TURN = args[2:3] == ['turn']; PX = 560 if TURN else 440
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=GLB)
sc = bpy.context.scene; objs = {o.name.split('.')[0]: o for o in sc.objects if o.type == 'MESH'}
for o in objs.values():
    m = o.matrix_world.copy(); o.parent = None; o.data.transform(m); o.matrix_world = Matrix.Identity(4); o.hide_render = True
    for p in o.data.polygons: p.use_smooth = True
def stuff(name, tone, rough, coat):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (tone, tone, tone, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .12; return m
SETS = {'white': (stuff('white', .80, .42, .25), .24, 1.15), 'black': (stuff('black', .010, .34, .6), .10, 1.5)}
def wood():
    """Boxwood, turned: long grain up the piece, a little darker where the rings pass."""
    m = stuff('wood', .5, .36, .35); n, l = m.node_tree.nodes, m.node_tree.links; b = next(x for x in n if x.type == 'BSDF_PRINCIPLED'); at = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (2.6, 2.6, .34); mp.inputs['Rotation'].default_value = (.12, .16, 0); l.new(at.outputs['Object'], mp.inputs[0])
    ring = n.new('ShaderNodeTexWave'); ring.wave_type = 'RINGS'; ring.rings_direction = 'Z'; ring.inputs['Scale'].default_value = 1.15; ring.inputs['Distortion'].default_value = 5; ring.inputs['Detail'].default_value = 3; l.new(mp.outputs[0], ring.inputs[0])
    fine = n.new('ShaderNodeTexNoise'); fine.inputs['Scale'].default_value = 16; fine.inputs['Detail'].default_value = 5; l.new(mp.outputs[0], fine.inputs[0]); mix = n.new('ShaderNodeMath'); mix.operation = 'MULTIPLY_ADD'; mix.inputs[1].default_value = .55; half = n.new('ShaderNodeMath'); half.operation = 'MULTIPLY'; half.inputs[1].default_value = .5; l.new(fine.outputs[0], half.inputs[0]); l.new(ring.outputs['Fac'], mix.inputs[0]); l.new(half.outputs[0], mix.inputs[2])
    r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .15; r.color_ramp.elements[0].color = (.30, .125, .042, 1); r.color_ramp.elements[1].position = .8; r.color_ramp.elements[1].color = (.66, .37, .165, 1); l.new(mix.outputs[0], r.inputs[0]); l.new(r.outputs[0], b.inputs['Base Color']); return m
SETS['wood'] = (wood(), .28, 1.25); ONLY = args[3:4]
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (1, 1, 1, 1); lights = []
def area(at, size, power, to=(0, 0, 1.2)):
    l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = power; o = bpy.data.objects.new('l', l); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); lights.append((l, power))
area((5, -5, 6), (3.5, 3.5), 330); area((-6, -2, 3), (1.2, 5), 60); area((3.5, 5, 4), (1.5, 4), 170)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
r = sc.render; r.engine = 'CYCLES'; r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.resolution_percentage = 100; sc.view_settings.view_transform = 'Standard'; sc.cycles.samples = 48; sc.cycles.use_denoising = True
# a floor that the camera cannot see, so the feet darken where they touch it
bpy.ops.mesh.primitive_plane_add(size=30); floor = bpy.context.object; floor.data.materials.append(stuff('floor', .75, .8, 0)); floor.visible_camera = False
try:
    pf = bpy.context.preferences.addons['cycles'].preferences; pf.compute_device_type = 'METAL'; pf.get_devices(); [setattr(d, 'use', True) for d in pf.devices]; sc.cycles.device = 'GPU'
except Exception as x: print('CPU only', x)
def shoot(name, src, paint, turn=0, wide=None):
    mat, sky, k = SETS[paint]; bg.inputs[1].default_value = sky
    for l, p in lights: l.energy = p * k
    x = src.copy(); x.data = src.data.copy(); sc.collection.objects.link(x); x.hide_render = False; x.data.materials.clear(); x.data.materials.append(mat); x.data.transform(Matrix.Rotation(math.radians(turn), 4, 'Z')); vs = [v.co for v in x.data.vertices]; low = min(v.z for v in vs); x.data.transform(Matrix.Translation((0, 0, -low + .001))); vs = [v.co for v in x.data.vertices]
    x0, x1, z1 = min(v.x for v in vs), max(v.x for v in vs), max(v.z for v in vs)
    if wide: x0, x1 = -wide, wide
    W, H = x1 - x0 + .06, z1 + .04; r.resolution_x, r.resolution_y = round(W * PX), round(H * PX); cam.ortho_scale = max(W, H); co.location = ((x0 + x1) / 2, -30, H / 2); co.rotation_euler = (math.pi / 2, 0, 0); r.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True); print('SHOT', name, r.resolution_x, r.resolution_y); bpy.data.objects.remove(x)
if TURN:
    k = objs['knight']; rad = max(math.hypot(v.co.x, v.co.y) for v in k.data.vertices)
    for i in range(21): shoot(f'turn_{i:02d}', k, 'black', (i - 10) * 4, wide=rad)
else:
    for k, q in objs.items():
        for c in ONLY or SETS: shoot(f'{k}-{c}', q, c, 0 if k == 'knight' else 12)
