# Photographs the pieces one by one in a white studio, for the parts of the page that are not 3D.
#   Blender --background --factory-startup --python tools/stills.py -- pieces.glb out_dir [samples] [only,these]
import bpy, sys, math
from mathutils import Vector, Matrix
args = sys.argv[sys.argv.index('--') + 1:]; GLB, OUT = args[:2]; SAMPLES = int(args[2]) if len(args) > 2 else 128; ONLY = args[3].split(',') if len(args) > 3 else None
PX = 340  # pixels per unit
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=GLB)
sc = bpy.context.scene; objs = {o.name.split('.')[0]: o for o in sc.objects if o.type == 'MESH'}; print('PIECES', {k: [round(x, 2) for x in o.dimensions] for k, o in objs.items()})
for o in objs.values():
    m = o.matrix_world.copy(); o.parent = None; o.data.transform(m); o.matrix_world = Matrix.Identity(4); o.hide_render = True
    for p in o.data.polygons: p.use_smooth = True

def metal(name, base, edge, deep, rough):
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = next(x for x in n if x.type == 'BSDF_PRINCIPLED'); b.inputs['Metallic'].default_value = 1
    g = n.new('ShaderNodeNewGeometry'); r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .44; r.color_ramp.elements[0].color = (*deep, 1); r.color_ramp.elements[1].position = .56; r.color_ramp.elements[1].color = (*edge, 1); e = r.color_ramp.elements.new(.5); e.color = (*base, 1)
    l.new(g.outputs['Pointiness'], r.inputs[0]); l.new(r.outputs[0], b.inputs['Base Color'])
    t = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (3, 3, 60); no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 2.2; no.inputs['Detail'].default_value = 6; l.new(t.outputs['Object'], mp.inputs[0]); l.new(mp.outputs[0], no.inputs['Vector'])
    rr = n.new('ShaderNodeMapRange'); rr.inputs[3].default_value = rough - .06; rr.inputs[4].default_value = rough + .10; l.new(no.outputs[0], rr.inputs[0]); l.new(rr.outputs[0], b.inputs['Roughness'])
    bu = n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .05; bu.inputs['Distance'].default_value = .02; l.new(no.outputs[0], bu.inputs['Height']); l.new(bu.outputs[0], b.inputs['Normal'])
    return m
SETS = {'silver': metal('silver', (.80, .81, .83), (.97, .97, .98), (.20, .20, .22), .20), 'bronze': metal('bronze', (.115, .062, .036), (.62, .34, .16), (.02, .012, .008), .24)}

# the studio: soft white boxes with dark gaps between them, so the metal has something to draw its shape with
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; next(x for x in w.node_tree.nodes if x.type == 'BACKGROUND').inputs[0].default_value = (.055, .054, .056, 1)
def box(size, at, power, color=(1, 1, 1)):
    d = bpy.data.lights.new('box', 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = size; d.energy = power; d.color = color; o = bpy.data.objects.new('box', d); sc.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector((0, 0, 1.6)) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
box((2.4, 9), (-6.2, -4.2, 3.2), 900); box((1.3, 8), (5.6, -5.4, 2.6), 420); box((2.0, 8), (6.5, 3.5, 3.5), 900, (1, .86, .70)); box((1.6, 8), (-6.5, 4.0, 3.0), 520, (.86, .92, 1)); box((5, 5), (0, -1, 9), 620); box((9, 1.2), (0, -7, -.9), 120)

cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.type = 'ORTHO'; cam.clip_end = 200
r = sc.render; r.engine = 'CYCLES'; r.film_transparent = True; r.resolution_percentage = 100; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; sc.view_settings.view_transform = 'AgX'
try: sc.view_settings.look = 'AgX - Medium High Contrast'
except TypeError as e: print('look', e)
c = sc.cycles; c.samples = SAMPLES; c.use_denoising = True; c.max_bounces = 8
try:
    pf = bpy.context.preferences.addons['cycles'].preferences; pf.compute_device_type = 'METAL'; pf.get_devices(); [setattr(d, 'use', True) for d in pf.devices]; c.device = 'GPU'
except Exception as e: print('CPU only', e)

def shoot(name, o, mat, turn=0, lie=False):
    if ONLY and name not in ONLY: return
    x = o.copy(); x.data = o.data.copy(); sc.collection.objects.link(x); x.hide_render = False; x.data.materials.clear(); x.data.materials.append(SETS[mat])
    M = Matrix.Rotation(math.radians(turn), 4, 'Z')
    if lie: M = Matrix.Rotation(math.radians(-14), 4, 'Z') @ Matrix.Rotation(math.radians(90 + math.degrees(math.atan2(.40, 3.1))), 4, 'Y') @ M
    x.data.transform(M); vs = [v.co for v in x.data.vertices]; low = min(v.z for v in vs); x.data.transform(Matrix.Translation((0, 0, -low))); vs = [v.co for v in x.data.vertices]
    x0, x1, z1 = min(v.x for v in vs), max(v.x for v in vs), max(v.z for v in vs); W, H = x1 - x0 + .06, z1 + .04; r.resolution_x, r.resolution_y = round(W * PX), round(H * PX); cam.ortho_scale = max(W, H)
    pitch = math.radians(0); co.location = ((x0 + x1) / 2, -30, H / 2); co.rotation_euler = (math.pi / 2 - pitch, 0, 0); r.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True); print('SHOT', name, r.resolution_x, r.resolution_y); bpy.data.objects.remove(x)
for s in SETS:
    for k, o in objs.items(): shoot(f'{k}_{s}', o, s, {'knight': 0}.get(k, 12))
shoot('king_down', objs['king'], 'bronze', 20, True)
