# Measures the pieces for the flat drawings: which way each point faces, and how tucked away it is. tools/flat.mjs then paints them.
#   Blender --background --factory-startup --python tools/flat.py -- pieces.glb out_dir [turn|depth]
import bpy, sys, math
from mathutils import Vector, Matrix
args = sys.argv[sys.argv.index('--') + 1:]; GLB, OUT = args[:2]; TURN = args[2:] == ['turn']; DEPTH = args[2:] == ['depth']
PX = 680 if not TURN else 760
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=GLB)
sc = bpy.context.scene; objs = {o.name.split('.')[0]: o for o in sc.objects if o.type == 'MESH'}
for o in objs.values():
    m = o.matrix_world.copy(); o.parent = None; o.data.transform(m); o.matrix_world = Matrix.Identity(4); o.hide_render = True
    for p in o.data.polygons: p.use_smooth = True
m = bpy.data.materials.new('m'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear()
g = n.new('ShaderNodeNewGeometry'); s = n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Normal'], s.inputs[0]); c = n.new('ShaderNodeCombineColor')
def half(src):
    a = n.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = .5; a.inputs[2].default_value = .5; l.new(src, a.inputs[0]); return a.outputs[0]
ao = n.new('ShaderNodeAmbientOcclusion'); ao.samples = 16; ao.inputs['Distance'].default_value = .42
l.new(half(s.outputs[0]), c.inputs[0]); l.new(half(s.outputs[2]), c.inputs[1]); l.new(ao.outputs['AO'], c.inputs[2])
if DEPTH: # how near each point is, from 0 (a unit behind the middle) to 1 (a unit in front)
    p = n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Position'], p.inputs[0]); q = n.new('ShaderNodeMath'); q.operation = 'MULTIPLY_ADD'; q.inputs[1].default_value = -.5; q.inputs[2].default_value = .5; l.new(p.outputs[1], q.inputs[0]); [l.new(q.outputs[0], c.inputs[i]) for i in range(3)]
e = n.new('ShaderNodeEmission'); o = n.new('ShaderNodeOutputMaterial'); l.new(c.outputs[0], e.inputs[0]); l.new(e.outputs[0], o.inputs[0])
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.type = 'ORTHO'; cam.clip_end = 200
r = sc.render; r.engine = 'CYCLES'; r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '16'; sc.view_settings.view_transform = 'Raw'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 0
try:
    pf = bpy.context.preferences.addons['cycles'].preferences; pf.compute_device_type = 'METAL'; pf.get_devices(); [setattr(d, 'use', True) for d in pf.devices]; sc.cycles.device = 'GPU'
except Exception as x: print('CPU only', x)
def shoot(name, src, turn=0, lie=False, wide=None):
    x = src.copy(); x.data = src.data.copy(); sc.collection.objects.link(x); x.hide_render = False; x.data.materials.clear(); x.data.materials.append(m)
    M = Matrix.Rotation(math.radians(turn), 4, 'Z')
    if lie: M = Matrix.Rotation(math.radians(-14), 4, 'Z') @ Matrix.Rotation(math.radians(90 + math.degrees(math.atan2(.40, 3.1))), 4, 'Y') @ M
    x.data.transform(M); vs = [v.co for v in x.data.vertices]; low = min(v.z for v in vs); x.data.transform(Matrix.Translation((0, 0, -low))); vs = [v.co for v in x.data.vertices]
    x0, x1, z1 = min(v.x for v in vs), max(v.x for v in vs), max(v.z for v in vs)
    if wide: x0, x1 = -wide, wide
    W, H = x1 - x0 + .06, z1 + .04; r.resolution_x, r.resolution_y = round(W * PX), round(H * PX); cam.ortho_scale = max(W, H); co.location = ((x0 + x1) / 2, -30, H / 2); co.rotation_euler = (math.pi / 2, 0, 0); r.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True); print('SHOT', name, r.resolution_x, r.resolution_y, round(x0, 3), round(x1, 3)); bpy.data.objects.remove(x)
if TURN:
    k = objs['knight']; rad = max(math.hypot(v.co.x, v.co.y) for v in k.data.vertices)
    for i in range(21): shoot(f'turn_{i:02d}', k, (i - 10) * 4, wide=rad)
else:
    for k, q in objs.items(): shoot(k, q, 0 if k == 'knight' else 12)
    if not DEPTH: shoot('king-down', objs['king'], 20, True)
