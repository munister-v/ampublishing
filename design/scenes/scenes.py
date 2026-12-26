# The scenes of the site, from the same workshop as the scenes of the app (ampublishing-ios, Tools/scenes):
# the gilt emblem, the desk, the stage, the gilt relief of Europe. site.py holds the wide pictures of the site.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P scenes.py -- band night 1200 450 48 /tmp/out.png
import bpy, bmesh, math, os, re, sys
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, "..", "..")
A = sys.argv[sys.argv.index("--") + 1:]
NAME, MODE, W, H, SPP, OUT = A[0], A[1], int(A[2]), int(A[3]), int(A[4]), A[5]
NIGHT = MODE != "day"; GLINT = float(A[6]) if len(A) > 6 and NAME != "props" else None; ONLY = A[6].split(",") if len(A) > 6 and NAME == "props" else None

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
def lin(c):
    if isinstance(c, str): c = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c) + (1,)

# ---- materials
def mat(name, color, rough=.5, metal=0., bump=None, coat=0., sheen=0., trans=0., spec=.5):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = lin(color); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat; b.inputs["Sheen Weight"].default_value = sheen; b.inputs["Transmission Weight"].default_value = trans
    b.inputs["Specular IOR Level"].default_value = spec
    if bump:
        scale, strength, kind = bump
        t = nt.nodes.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = scale; t.inputs["Detail"].default_value = 6
        co = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = kind
        bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = strength; bp.inputs["Distance"].default_value = .02
        nt.links.new(co.outputs["Object"], mp.inputs[0]); nt.links.new(mp.outputs[0], t.inputs["Vector"])
        nt.links.new(t.outputs["Fac"], bp.inputs["Height"]); nt.links.new(bp.outputs[0], b.inputs["Normal"])
    return m
GOLD = mat("gold", "#d8a95c", .20, 1, (60, .05, (1, 1, 1)))
GOLDB = mat("goldbrushed", "#cfa15a", .34, 1, (30, .10, (1, 1, 14)))
WALL = mat("wall", "#1b2c45" if NIGHT else "#f5f4ef", .85, 0, (14, .03, (1, 1, 1)))
FLOOR = mat("floor", "#0c1a30" if NIGHT else "#f1ede4", .28 if NIGHT else .42, 0, None, .25 if NIGHT else .1)
PAPER = mat("paper", "#f2eadb", .8, 0, (40, .05, (1, 1, 1)))
EDGE = mat("edges", "#e4d6ba", .8, 0, (30, .5, (.4, .4, 40)))
CLOTH = {k: mat("cloth" + k, c, .78, 0, (160, .18, (1, 1, 1)), 0, .25) for k, c in
         dict(navy="#13294b", deep="#0b1930", green="#1e3b30", wine="#4a1c25", sand="#c9b48c", paper="#e9e2d2").items()}
INK = mat("ink", "#0a1428", .12, 0, None, 1)
BLACK = mat("black", "#0a0d14", .24, 0, None, .8)

def add(me, name, m, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True):
    o = bpy.data.objects.new(name, me); S.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
    if hasattr(o.data, "materials"): o.data.materials.append(m)
    if smooth and hasattr(me, "polygons"):
        for p in me.polygons: p.use_smooth = True
    return o
def box(size, loc, m, bevel=.02, rot=(0, 0, 0), name="box", seg=3):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = add(me, name, m, loc, rot, False)
    if bevel:
        b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = seg; b.harden_normals = False
        for p in me.polygons: p.use_smooth = True
        o.modifiers.new("n", "WEIGHTED_NORMAL")
    return o
def lathe(pts, m, loc=(0, 0, 0), rot=(0, 0, 0), n=96, name="lathe"):
    v, f = [], []
    for r, z in pts:
        for i in range(n): a = i * 2 * math.pi / n; v.append((r * math.cos(a), r * math.sin(a), z))
    for k in range(len(pts) - 1):
        for i in range(n): j = (i + 1) % n; f.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.validate(); return add(me, name, m, loc, rot)
def light(kind, loc, to, energy, color="#ffffff", size=1., size_y=None, spread=None):
    l = bpy.data.lights.new("l", kind); l.energy = energy; l.color = lin(color)[:3]
    if kind == "AREA":
        l.size = size
        if size_y: l.shape = "RECTANGLE"; l.size_y = size_y
        if spread: l.spread = math.radians(spread)
    if kind == "SPOT": l.spot_size = math.radians(size); l.spot_blend = 1; l.shadow_soft_size = size_y or .3
    o = bpy.data.objects.new("l", l); S.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); o.visible_camera = False; return o
def camera(loc, to, lens=50, shift=(0, 0), dof=None):
    c = bpy.data.cameras.new("c"); c.lens = lens; c.shift_x, c.shift_y = shift; c.sensor_fit = "HORIZONTAL"; o = bpy.data.objects.new("c", c); S.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); S.camera = o
    if dof: c.dof.use_dof = True; c.dof.focus_distance = dof[0]; c.dof.aperture_fstop = dof[1]
def world(c, k):
    w = bpy.data.worlds.new("w"); S.world = w; w.use_nodes = True; bg = w.node_tree.nodes["Background"]; bg.inputs[0].default_value = lin(c); bg.inputs[1].default_value = k
def sweep(depth=6., height=14., width=40., r=2.4, y0=-14.):
    """The studio: a floor that curves up into the wall."""
    prof = [(y0, 0)] + [(depth - r + r * math.sin(a), r - r * math.cos(a)) for a in [i * math.pi / 2 / 24 for i in range(25)]] + [(depth, height)]
    v = [(x, y, z) for y, z in prof for x in (-width / 2, width / 2)]; f = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(prof) - 1)]
    me = bpy.data.meshes.new("sweep"); me.from_pydata(v, [], f); return add(me, "sweep", WALL)

# ---- the emblem, from the paths the app itself draws
def emblem(height=2.4, depth=.13, bevel=.022, m=GOLD, loc=(0, 0, 0), rot=(0, 0, 0)):
    src = open(os.path.join(HERE, "emblem.txt")).read()
    num = r"P\(([-\d.]+), ([-\d.]+)\)"; subs, cur = [], None
    for line in src.split("\n"):
        q = [(float(a), float(b)) for a, b in re.findall(num, line)]
        if "p.move" in line: cur = [("m", q[0])]; subs.append(cur)
        elif "addLine" in line: cur.append(("l", q[0]))
        elif "addCurve" in line: cur.append(("c", q[0], q[1], q[2]))
    cu = bpy.data.curves.new("emblem", "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "BOTH"; cu.extrude = depth; cu.bevel_depth = bevel; cu.bevel_resolution = 5; cu.resolution_u = 24
    pts_all = [p[1] for s in subs for p in s]; x0, x1 = min(p[0] for p in pts_all), max(p[0] for p in pts_all); y0, y1 = min(p[1] for p in pts_all), max(p[1] for p in pts_all)
    k = height / (y1 - y0); T = lambda p: ((p[0] - (x0 + x1) / 2) * k, (y1 - p[1]) * k, 0)
    for s in subs:
        nodes = [[s[0][1], None, None]]                                   # point, handle in, handle out
        for c in s[1:]:
            if c[0] == "l":
                if math.dist(c[1], nodes[-1][0]) > .6: nodes.append([c[1], None, None])
            else:
                p, a, b = c[1], c[2], c[3]
                if math.dist(p, nodes[-1][0]) < .05 and math.dist(a, p) < .05: continue
                nodes[-1][2] = a; nodes.append([p, b, None])
        if len(nodes) > 2 and math.dist(nodes[0][0], nodes[-1][0]) < .3: nodes[0][1] = nodes[-1][1]; nodes.pop()
        if len(nodes) < 3: continue
        sp = cu.splines.new("BEZIER"); sp.bezier_points.add(len(nodes) - 1); sp.use_cyclic_u = True
        for bp, (p, a, b) in zip(sp.bezier_points, nodes):
            bp.handle_left_type = bp.handle_right_type = "FREE"; bp.co = T(p); bp.handle_left = T(a or p); bp.handle_right = T(b or p)
    o = add(cu, "emblem", m, loc); o.rotation_euler = (Euler3(math.pi / 2, 0, 0) @ Matrix.Identity(3)).to_euler() if rot == (0, 0, 0) else (Euler3(*rot) @ Euler3(math.pi / 2, 0, 0)).to_euler()
    return o
def Euler3(x, y, z):
    from mathutils import Euler
    return Euler((x, y, z)).to_matrix()

# ---- books
def book(size, loc, cloth, rot=(0, 0, 0), bands=True):
    """A closed cloth book lying flat: size is width (spine to edge), height, thickness. The spine looks to -y when rot is zero."""
    w, h, t = size; root = bpy.data.objects.new("book", None); S.collection.objects.link(root); c = .05
    parts = [box((h, w, c), (0, 0, t - c / 2), CLOTH[cloth], .016), box((h, w, c), (0, 0, c / 2), CLOTH[cloth], .016),
             box((h - .12, w - .09, t - 2 * c), (0, .02, t / 2), EDGE, .004)]
    n, v, f = 20, [], []                                                    # the rounded spine
    for i in range(n + 1):
        a = -math.pi / 2 + math.pi * i / n; v += [(-h / 2, -w / 2 - .07 * math.cos(a), t / 2 + t / 2 * math.sin(a)), (h / 2, -w / 2 - .07 * math.cos(a), t / 2 + t / 2 * math.sin(a))]
    f = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)]; me = bpy.data.meshes.new("spine"); me.from_pydata(v, [], f)
    s = add(me, "spine", CLOTH[cloth]); so = s.modifiers.new("s", "SOLIDIFY"); so.thickness = .03; parts.append(s)
    if bands:
        for x in (-h * .40, -h * .36, h * .36, h * .40):
            v = []
            for i in range(n + 1):
                a = -math.pi / 2 * .96 + math.pi * .96 * i / n; y, z = -w / 2 - .078 * math.cos(a) - .012, t / 2 + (t / 2 + .004) * math.sin(a); v += [(x - .012, y, z), (x + .012, y, z)]
            me = bpy.data.meshes.new("band"); me.from_pydata(v, [], f); parts.append(add(me, "band", GOLDB))
    for p in parts: p.parent = root
    root.location = loc; root.rotation_euler = rot; return root
def open_book(loc, rot=(0, 0, 0), w=1.75, h=2.45, t=.20):
    root = bpy.data.objects.new("open", None); S.collection.objects.link(root)
    def z(u, lift): return t * (1 - u) ** .5 * .42 + lift * math.sin(min(1, u * 1.02) * math.pi) ** .8 * .16 + t * .62 * (1 - u ** 5)
    for side in (-1, 1):
        n = 48; v, f = [], []
        prof = [(side * (.012 + w * (i / n)), z(i / n, 1)) for i in range(n + 1)]
        for x, zz in prof: v += [(x, -h / 2, zz + .03), (x, h / 2, zz + .03)]
        f = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)]
        me = bpy.data.meshes.new("page"); me.from_pydata(v, [], f); add(me, "page", PAPER).parent = root
        v, f = [], []                                                         # the cut edges, bottom and side
        for s_y in (-h / 2, h / 2):
            b = len(v)
            for x, zz in prof: v += [(x, s_y, .03), (x, s_y, zz + .03)]
            f += [(b + 2 * i, b + 2 * i + 1, b + 2 * i + 3, b + 2 * i + 2) for i in range(n)]
        b = len(v); xe, ze = prof[-1]; v += [(xe, -h / 2, .03), (xe, h / 2, .03), (xe, h / 2, ze + .03), (xe, -h / 2, ze + .03)]; f.append((b, b + 1, b + 2, b + 3))
        me = bpy.data.meshes.new("cut"); me.from_pydata(v, [], f); add(me, "cut", EDGE, smooth=False).parent = root
        # two leaves a little lifted
        for lift, sh in ((1.35, .02), (1.75, .05)):
            v = []
            for i in range(n + 1): u = i / n; v += [(side * (.012 + (w - sh) * u), -h / 2 + .01, z(u, lift) + .034), (side * (.012 + (w - sh) * u), h / 2 - .01, z(u, lift) + .034)]
            me = bpy.data.meshes.new("leaf"); me.from_pydata(v, [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)]); add(me, "leaf", PAPER).parent = root
    box((2 * w + .16, h + .14, .035), (0, 0, .012), CLOTH["navy"], .012).parent = root
    rb = box((.05, h * .62, .006), (.06, -h * .42, t * 1.05 + .03), GOLDB, .002, (math.radians(3), 0, 0)); rb.parent = root
    root.location = loc; root.rotation_euler = rot; return root
def pen(loc, rot, k=1.):
    root = bpy.data.objects.new("pen", None); S.collection.objects.link(root); X = (0, math.pi / 2, 0)
    body = [(0, 1.30), (.05, 1.295), (.082, 1.27), (.095, 1.2), (.105, .6), (.11, 0), (.105, -.04)]
    lathe(body, INK).parent = root
    lathe([(.106, -.04), (.114, -.045), (.114, -.10), (.106, -.105)], GOLD).parent = root
    lathe([(.112, .02), (.117, .025), (.117, .05), (.112, .055)], GOLD).parent = root
    lathe([(.100, -.10), (.088, -.30), (.082, -.42), (.090, -.46), (.080, -.475)], INK).parent = root
    n, v, f = 24, [], []                                                      # the nib: a sheet curled round the feed, drawn to a point
    for i in range(33):
        u = i / 32; wd = (.078 if u < .30 else .078 + .012 * math.sin((u - .30) / .25 * math.pi) if u < .55 else .078 * (1 - ((u - .55) / .45) ** 1.35)) + .003
        for j in range(n + 1): a = math.radians(-78 + 156 * j / n); v.append((math.sin(a) * wd, math.cos(a) * wd * .8, -.47 - .46 * u))
    f = [(i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j) for i in range(32) for j in range(n)]
    me = bpy.data.meshes.new("nib"); me.from_pydata(v, [], f); nb = add(me, "nib", GOLD); so = nb.modifiers.new("s", "SOLIDIFY"); so.thickness = .008; nb.parent = root
    lathe([(.0, -.86), (.02, -.8), (.045, -.6), (.055, -.47)], BLACK).parent = root
    root.location = loc; root.rotation_euler = rot; root.scale = (k, k, k); return root

exec(open(os.path.join(HERE, "sets.py")).read())
exec(open(os.path.join(HERE, "props.py")).read())
exec(open(os.path.join(HERE, "site.py")).read())
if NAME in SETS: SETS[NAME]()

# ---- the picture
S.render.engine = "CYCLES"; C = S.cycles; C.samples = SPP; C.use_adaptive_sampling = True; C.adaptive_threshold = .02; C.use_denoising = True; C.max_bounces = 7; C.sample_clamp_indirect = 6; C.caustics_reflective = False; C.caustics_refractive = False
try:
    pr = bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type = "METAL"; pr.get_devices()
    for d in pr.devices: d.use = d.type == "METAL"
    C.device = "GPU"
except Exception as e: print("cpu", e)
S.render.resolution_percentage = 100; S.render.image_settings.file_format = "PNG"
S.view_settings.view_transform = "AgX" if NIGHT else "Standard"
if NIGHT: S.view_settings.look = "AgX - Medium High Contrast"
if NAME == "props":                                                          # the objects: OUT is a folder, the 7th word may name some of them
    S.render.film_transparent = True; C.film_transparent_glass = True; S.render.image_settings.color_mode = "RGBA"
    for n, (make, w, h, modes) in PROPS.items():
        if MODE not in modes or (ONLY and n not in ONLY): continue
        for o in list(S.objects): bpy.data.objects.remove(o, do_unlink=True)
        S.view_settings.exposure = make() or 0
        S.render.resolution_x, S.render.resolution_y = w, h; S.render.filepath = os.path.join(OUT, f"prop-{n}-{MODE}.png"); bpy.ops.render.render(write_still=True)
else:
    S.camera.data.shift_y += max(0, H / W - 1214 / 1320) / 2                 # a taller picture grows upwards: wall for the title
    S.render.resolution_x, S.render.resolution_y = W, H; S.view_settings.exposure = EXPO.get((NAME, MODE), 0)
    S.render.filepath = OUT; bpy.ops.render.render(write_still=True)
