# Models the chess set in Blender and exports it for the site.
#   Blender --background --factory-startup --python tools/pieces.py -- out.glb [preview.png]
# One unit is half a board square, roughly. Every piece stands on z = 0.
import bpy, sys, math, numpy as np
from mathutils import Vector
args = sys.argv[sys.argv.index('--') + 1:]; OUT = args[0]; PREVIEW = args[1] if len(args) > 1 else None
bpy.ops.wm.read_factory_settings(use_empty=True)

# ---------------------------------------------------------------- turned pieces: a profile, spun
def arc(p, q, bulge, n=10):
    """Points after p up to q, bowing out to the right of the way up by `bulge` (a share of the length)."""
    (x0, y0), (x1, y1) = p, q; d = math.hypot(x1 - x0, y1 - y0); nx, ny = (y1 - y0) / d, -(x1 - x0) / d; out = []
    for i in range(1, n + 1):
        t = i / n; s = math.sin(math.pi * t) * bulge * d; k = (1 - math.cos(math.pi * t)) / 2 if bulge else t; out.append((x0 + (x1 - x0) * k + nx * s, y0 + (y1 - y0) * k + ny * s))
    return out
def bez(p, a, b, q, n=22):
    return [tuple((1 - t) ** 3 * p[i] + 3 * (1 - t) ** 2 * t * a[i] + 3 * (1 - t) * t * t * b[i] + t ** 3 * q[i] for i in (0, 1)) for t in (j / n for j in range(1, n + 1))]
def ball(r, cy, a0, a1, n=26, sy=1): return [(max(0, r * math.cos(a)), cy + r * sy * math.sin(a)) for a in (a0 + (a1 - a0) * i / n for i in range(n + 1))]
def foot(s=1.0, h=1.0):
    p = [(0, 0), (.72, 0), (.755, .012), (.775, .045), (.78, .09), (.78, .15), (.77, .185), (.745, .205), (.705, .212)]
    p += arc(p[-1], (.70, .40), .42, 14); p += [(.665, .408), (.655, .415)]; p += bez((.655, .415), (.60, .44), (.53, .47), (.505, .56), 12); p += arc((.505, .56), (.49, .655), .5, 10); p += [(.465, .662)]
    return [(x * s, y * h) for x, y in p]
def collar(r, y, h, lip=.035): return [(r - lip, y), (r - .008, y + h * .2), (r, y + h * .5), (r - .008, y + h * .8), (r - lip, y + h)]

BODY = {}
f = foot(.92, .92); BODY['pawn'] = f + bez(f[-1], (.33, .74), (.225, .92), (.205, 1.13)) + bez((.205, 1.13), (.22, 1.16), (.30, 1.175), (.365, 1.185), 8) + collar(.40, 1.187, .062)[1:] + bez((.365, 1.249), (.31, 1.265), (.24, 1.27), (.205, 1.292), 8) + ball(.335, 1.565, -.94, math.pi / 2)
f = foot(); BODY['rook'] = f + bez(f[-1], (.40, .82), (.355, 1.10), (.35, 1.42)) + bez((.35, 1.42), (.36, 1.46), (.39, 1.475), (.41, 1.48), 6) + collar(.445, 1.482, .07)[1:] + bez((.41, 1.552), (.40, 1.58), (.40, 1.60), (.425, 1.65), 6) + bez((.425, 1.65), (.46, 1.70), (.485, 1.72), (.49, 1.80), 8) + [(.49, 2.10), (.482, 2.125), (.46, 2.135), (.37, 2.135), (.35, 2.125), (.343, 2.10), (.343, 1.94), (.33, 1.925), (0, 1.90)]
f = foot(); BODY['bishop'] = f + bez(f[-1], (.36, .86), (.225, 1.20), (.20, 1.66)) + bez((.20, 1.66), (.22, 1.69), (.32, 1.705), (.385, 1.715), 8) + collar(.42, 1.717, .06)[1:] + bez((.385, 1.777), (.33, 1.79), (.27, 1.795), (.255, 1.81), 6) + arc((.255, 1.81), (.25, 1.90), .45, 8) + bez((.25, 1.90), (.215, 1.915), (.19, 1.93), (.185, 1.955), 6) + bez((.185, 1.955), (.33, 2.05), (.375, 2.28), (.235, 2.55)) + bez((.235, 2.55), (.19, 2.63), (.12, 2.70), (.062, 2.735), 10) + ball(.088, 2.80, -.78, math.pi / 2, 14)
f = foot(1.04, 1.05); BODY['queen'] = f + bez(f[-1], (.38, .95), (.24, 1.45), (.215, 2.02)) + bez((.215, 2.02), (.235, 2.055), (.36, 2.07), (.43, 2.08), 8) + collar(.465, 2.082, .062)[1:] + bez((.43, 2.144), (.37, 2.16), (.31, 2.165), (.29, 2.18), 6) + arc((.29, 2.18), (.285, 2.275), .45, 8) + bez((.285, 2.275), (.245, 2.29), (.225, 2.31), (.225, 2.34), 6) + bez((.225, 2.34), (.24, 2.55), (.30, 2.75), (.435, 2.92)) + [(.44, 2.945), (.425, 2.955), (.40, 2.95)] + bez((.40, 2.95), (.35, 2.90), (.30, 2.875), (.25, 2.88), 8) + bez((.25, 2.88), (.20, 2.94), (.14, 2.99), (.085, 3.01), 8) + ball(.108, 3.085, -.72, math.pi / 2, 16)
f = foot(1.08, 1.08); BODY['king'] = f + bez(f[-1], (.41, 1.0), (.265, 1.55), (.24, 2.18)) + bez((.24, 2.18), (.26, 2.215), (.39, 2.23), (.465, 2.24), 8) + collar(.50, 2.242, .066)[1:] + bez((.465, 2.308), (.40, 2.325), (.335, 2.33), (.315, 2.345), 6) + arc((.315, 2.345), (.31, 2.445), .45, 8) + bez((.31, 2.445), (.265, 2.46), (.245, 2.48), (.245, 2.51), 6) + bez((.245, 2.51), (.26, 2.75), (.33, 2.95), (.425, 3.08)) + [(.43, 3.105), (.42, 3.125)] + bez((.42, 3.125), (.36, 3.18), (.22, 3.24), (.115, 3.255), 12) + bez((.115, 3.255), (.09, 3.26), (.08, 3.27), (.075, 3.29), 6) + [(0, 3.29)]

def mesh(name, v, faces):
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(p) for p in v], [], [tuple(f) for f in faces]); m.update(); o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o); return o
def spin(name, prof, n=72):
    pts = [prof[0]]
    for p in prof[1:]:
        if math.hypot(p[0] - pts[-1][0], p[1] - pts[-1][1]) > .009: pts.append(p)
    v, fs, rows = [], [], []
    for r, y in pts:
        if r < 1e-4: rows.append([len(v)]); v.append((0, 0, y))
        else: rows.append(list(range(len(v), len(v) + n))); v += [(r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n), y) for k in range(n)]
    for a, b in zip(rows, rows[1:]):
        for k in range(n):
            j = (k + 1) % n
            if len(a) == 1: fs.append((a[0], b[j], b[k]))
            elif len(b) == 1: fs.append((a[k], a[j], b[0]))
            else: fs.append((a[k], a[j], b[j], b[k]))
    return mesh(name, v, fs)
def use(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def mod(o, kind, **kw):
    use(o); m = o.modifiers.new(kind, kind)
    for k, x in kw.items(): setattr(m, k, x)
    bpy.ops.object.modifier_apply(modifier=m.name)
def cut(o, tools, op='DIFFERENCE'):
    for t in tools: mod(o, 'BOOLEAN', object=t, operation=op, solver='EXACT'); bpy.data.objects.remove(t)
def block(size, at, rot=(0, 0, 0), bevel=.012):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=rot); o = bpy.context.object; o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel: mod(o, 'BEVEL', width=bevel, segments=3)
    return o

P = {k: spin(k, v) for k, v in BODY.items()}
cut(P['rook'], [block((.17, 1.3, .30), (0, 0, 2.15), (0, 0, k * math.pi / 3 + .26)) for k in range(3)])
cut(P['bishop'], [block((.60, 1.2, .042), (.33, 0, 2.36), (0, -.86, 0), .008)])
def scallop(k):
    a = 2 * math.pi * k / 9; bpy.ops.mesh.primitive_cylinder_add(vertices=28, radius=.088, depth=.5, location=(math.cos(a) * .44, math.sin(a) * .44, 3.0), rotation=(0, math.pi / 2, a)); return bpy.context.object
cut(P['queen'], [scallop(k) for k in range(9)])
def cross():
    """The king's cross: four arms that flare outward."""
    s = [(-.035, .0), (-.075, -.13), (.075, -.13), (.035, .0)]; out = []; c = 3.475
    for k in range(4):
        a = k * math.pi / 2; h = .175 if k != 0 else .19
        q = [(-.034, .02), (-.082, h), (.082, h), (.034, .02)]; v = []
        for y in (-.045, .045):
            for x, z in q: v.append((x * math.cos(a) - z * math.sin(a), y, c + x * math.sin(a) + z * math.cos(a)))
        o = mesh('arm', v, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]); use(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(); bpy.ops.object.mode_set(mode='OBJECT'); mod(o, 'BEVEL', width=.014, segments=3); out.append(o)
    out.append(block((.085, .1, .085), (0, 0, c))); return out
cut(P['king'], cross(), 'UNION')

# ---------------------------------------------------------------- the knight: a solid described by distances, then skinned
def L2(*a): return np.sqrt(sum(x * x for x in a))
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def cap(p, a, b, r0, r1, flat=1.0):
    """A tapering limb from a to b; flat > 1 squeezes it sideways."""
    x, y, z = p; ax, ay = a[0], a[1]; dx, dy = b[0] - ax, b[1] - ay; az, dz = (a[2] if len(a) > 2 else 0), ((b[2] - a[2]) if len(a) > 2 else 0); t = np.clip(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz + 1e-9), 0, 1); r = r0 + (r1 - r0) * t
    return L2(x - ax - dx * t, y - ay - dy * t, (z - az - dz * t) * flat) - r
def ell(p, c, r): q = [(p[i] - c[i]) / r[i] for i in range(3)]; k = L2(*q); return (k - 1) * min(r)
def horse(x, y, z):
    p = (x, y, np.abs(z)); az = p[2]
    d = cap(p, (.02, .66), (-.06, 1.02), .47, .40, 1.05); d = smin(d, cap(p, (-.06, 1.02), (-.13, 1.42), .40, .345, 1.22), .14); d = smin(d, cap(p, (-.13, 1.42), (-.02, 1.86), .345, .255, 1.38), .14)
    d = smin(d, ell(p, (.20, .98, 0), (.34, .38, .33)), .16)                                             # chest
    head = cap(p, (.02, 1.93), (.52, 1.60), .245, .178, 1.16); head = smin(head, cap(p, (.50, 1.60), (.70, 1.475), .178, .162, 1.05), .06)   # skull and nose
    head = smin(head, ell(p, (.17, 1.69, .0), (.29, .265, .205)), .07); head = smin(head, ell(p, (.665, 1.375, 0), (.135, .095, .115)), .05)      # cheek, lower lip
    d = smin(d, head, .085)
    d = smax(d, -ell(p, (.50, 1.27, 0), (.30, .20, .60)), .06)                                            # the hollow under the jaw
    d = smin(d, ell(p, (.175, 1.70, .155), (.17, .165, .055)), .035)                                      # round cheekbone
    d = smax(d, -cap(p, (.92, 1.425, .0), (.54, 1.465, .0), .017, .011), .022)                             # mouth
    d = smax(d, -ell(p, (.785, 1.535, .122), (.046, .028, .038)), .022)                                   # nostril
    d = smin(d, cap(p, (.17, 1.955, .125), (.36, 1.86, .135), .042, .026), .035)                           # brow
    d = smax(d, -ell(p, (.285, 1.838, .178), (.062, .042, .045)), .02); d = np.minimum(d, ell(p, (.285, 1.836, .150), (.043, .036, .036)))      # eye
    ear = cap(p, (-.035, 2.06, .105), (.05, 2.37, .13), .098, .022, 1.0); ear = smax(ear, -ell(p, (.065, 2.19, .15), (.045, .12, .05)), .02); d = smin(d, ear, .04)
    # mane: a ridge down the back of the neck, cut into locks
    s = np.clip((2.12 - y) / 1.32, 0, 1); back = -.13 - .27 * np.sin(np.clip(s, 0, 1) * 2.2) - .02 * s; lock = .5 + .5 * np.cos((s * 7.0 - (x - back) * 1.1) * 2 * np.pi)
    ridge = L2((x - back - .055) / 1.55, az * 1.0 / .72) - (.105 + .028 * lock ** .7); ridge = np.maximum(ridge, np.maximum(y - 2.17, .80 - y)); d = smin(d, ridge, .05)
    fan = np.exp(-((x - back - .20) / .15) ** 2) * (s > .02) * (s < .98) * np.clip((az - .06) / .1, 0, 1); d = d - .024 * fan * (lock ** .6 - .5)
    d = np.maximum(d, .60 - y); return d
def skin(fn, lo, hi, h):
    ax = [np.arange(lo[i], hi[i] + h, h) for i in range(3)]; X, Y, Z = np.meshgrid(*ax, indexing='ij'); D = fn(X, Y, Z); S = D < 0; n = D.shape
    c = np.zeros([k - 1 for k in n], int); pos = np.zeros(c.shape + (3,)); cnt = np.zeros(c.shape); corners = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    at = lambda A, o: A[o[0]:n[0] - 1 + o[0], o[1]:n[1] - 1 + o[1], o[2]:n[2] - 1 + o[2]]
    for a in corners:
        for e in range(3):
            if a[e]: continue
            b = tuple(a[i] + (i == e) for i in range(3)); da, db = at(D, a), at(D, b); m = (da < 0) != (db < 0); t = np.where(m, da / np.where(m, da - db, 1), 0)
            for i in range(3): pos[..., i] += m * (a[i] + (t if i == e else 0))
            cnt += m
    act = cnt > 0; ids = -np.ones(c.shape, int); ids[act] = np.arange(act.sum()); cell = np.argwhere(act); v = (cell + pos[act] / cnt[act][:, None]) * h + np.array(lo); faces = []
    for e in range(3):
        u, w = (e + 1) % 3, (e + 2) % 3; A = S[tuple(slice(0, -1) if i == e else slice(None) for i in range(3))]; Bb = S[tuple(slice(1, None) if i == e else slice(None) for i in range(3))]
        for g in np.argwhere(A != Bb):
            if g[u] == 0 or g[w] == 0 or g[u] >= c.shape[u] or g[w] >= c.shape[w]: continue
            q = []
            for du, dw in ((-1, -1), (0, -1), (0, 0), (-1, 0)): k = g.copy(); k[u] += du; k[w] += dw; q.append(ids[tuple(k)])
            faces.append(q if A[tuple(g)] else q[::-1])
    eps = h * .5
    for _ in range(3):
        d0 = fn(*v.T); g = np.stack([fn(*(v + np.eye(3)[i] * eps).T) - fn(*(v - np.eye(3)[i] * eps).T) for i in range(3)], 1) / (2 * eps); v = v - g * (d0 / np.maximum(1e-4, (g * g).sum(1)))[:, None] * .7
    return v, faces
v, fs = skin(horse, (-1.0, .52, -.66), (1.05, 2.45, .66), .019 if not PREVIEW or True else .03); v = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)
head = mesh('horse', v, fs); mod(head, 'DECIMATE', ratio=.36)
f = foot(1.0, 1.0); knight = spin('knight', f + bez(f[-1], (.45, .675), (.44, .68), (.42, .69), 4) + [(0, .70)]); use(knight); head.select_set(True); bpy.context.view_layer.objects.active = knight; bpy.ops.object.join(); P['knight'] = knight

for k, o in P.items():
    o.name = k; o.data.name = k; use(o)
    if k == 'knight': o.scale = (1.07,) * 3; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if k == 'knight': bpy.ops.object.shade_smooth()
    else: bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0008); bpy.ops.object.mode_set(mode='OBJECT'); bpy.ops.object.shade_auto_smooth(angle=math.radians(34)); bpy.ops.object.modifier_apply(modifier=o.modifiers[-1].name) if o.modifiers else None
    print('PIECE', k, len(o.data.vertices), sum(len(p.vertices) - 2 for p in o.data.polygons), tuple(round(x, 2) for x in o.dimensions))

# ---------------------------------------------------------------- how open each point is to the light, kept in the red vertex colour
S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = 32; S.world = bpy.data.worlds.new('w')
try:
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; S.cycles.device = 'GPU'
except Exception as e: print('CPU', e)
ground = block((6, 6, .02), (0, 0, -.011), bevel=0)
for k, o in P.items():
    for q in P.values(): q.hide_render = q is not o
    c = o.data.color_attributes.new('ao', 'BYTE_COLOR', 'POINT'); o.data.color_attributes.active_color = c; o.data.materials.clear(); o.data.materials.append(bpy.data.materials.new(k)); use(o); S.world.light_settings.distance = 1.4
    try: bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    except Exception as e: print('BAKE', k, e)
    a = np.zeros(len(o.data.vertices) * 4); c.data.foreach_get('color', a); print('AO', k, round(float(a[::4].min()), 2), round(float(a[::4].mean()), 2))
for q in P.values(): q.hide_render = False

bpy.data.objects.remove(ground); bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in P.values()]
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_materials='NONE', export_texcoords=False, export_vertex_color='ACTIVE', export_apply=True, export_yup=True)

if PREVIEW:
    def metal(name, col, rough):
        m = bpy.data.materials.new(name); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Metallic'].default_value = 1; b.inputs['Roughness'].default_value = rough; return m
    silver, bronze = metal('silver', (.82, .80, .77), .2), metal('bronze', (.11, .075, .05), .34)
    for i, k in enumerate(['pawn', 'rook', 'knight', 'bishop', 'queen', 'king']):
        o = P[k]; o.data.materials.clear(); o.data.materials.append(silver); o.location = ((i - 2.5) * 1.85, 0, 0); o.rotation_euler = (0, 0, -.5 if k == 'knight' else 0); q = o.copy(); q.data = o.data.copy(); q.data.materials.clear(); q.data.materials.append(bronze); q.location = ((i - 2.5) * 1.85 + .9, 2.6, 0); q.rotation_euler = (0, 0, math.pi if k == 'knight' else 0); bpy.context.collection.objects.link(q)
    fl = block((60, 60, .1), (0, 0, -.05), bevel=0); fl.data.materials.append(metal('floor', (.02, .012, .008), .3)); next(n for n in fl.data.materials[0].node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Metallic'].default_value = 0
    def area(at, size, power, col, to=(0, 0, 1.3)): l = bpy.data.lights.new('l', 'AREA'); l.size = size; l.energy = power; l.color = col; o = bpy.data.objects.new('l', l); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o)
    area((-5, -3, 9), 3, 700, (1, .93, .84)); area((7, 5, 3), 1.2, 260, (1, .55, .2)); area((-8, 5, 4), 1.5, 220, (1, .6, .3))
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); co.location = (0, -12.5, 3.3); co.rotation_euler = (Vector((0, 0, 1.45)) - co.location).to_track_quat('-Z', 'Y').to_euler(); cam.lens = 38; bpy.context.collection.objects.link(co); S.camera = co
    S.cycles.samples = 24; S.cycles.use_denoising = True; S.render.resolution_x = 1500; S.render.resolution_y = 620; S.render.filepath = PREVIEW; bpy.ops.render.render(write_still=True)
