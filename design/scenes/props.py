# The objects that stand on cards and shelves, each on a clear ground: medals, compass, hourglass,
# envelope, the emblem as a bookend, the ledge and the cloth spines. Read by scenes.py.
BRONZE = mat("bronze", "#b06a3c", .27, 1, (26, .012, (1, 1, 1))); SILVER = mat("silver", "#c9ced6", .25, 1, (26, .012, (1, 1, 1)))
BLANK = mat("blank", "#34496a" if NIGHT else "#ddd7c9", .55, 0, (26, .03, (1, 1, 1))); COIN = mat("coin", "#d8a95c", .25, 1, (26, .012, (1, 1, 1))); RED = mat("red", "#a3232f", .35, 0, None, .6)
GLASS = mat("glass", "#ffffff", .0, 0, None, 0, 0, 1); GLASS.node_tree.nodes["Principled BSDF"].inputs["IOR"].default_value = 1.12
SAND = mat("sand", "#e0b765", .7, 0, (220, .8, (1, 1, 1)))
DIAL = mat("dial", "#0d2140", .5, 0, (50, .05, (1, 1, 1)), .6); CREAM = mat("cream", "#f4ecdc", .5)

def split(o, deg=32):
    m = o.modifiers.new("e", "EDGE_SPLIT"); m.split_angle = math.radians(deg); return o
def ball(r, loc, m, scale=(1, 1, 1), rot=(0, 0, 0), sub=3):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r); me = bpy.data.meshes.new("ball"); bm.to_mesh(me); bm.free()
    o = add(me, "ball", m, loc, rot); o.scale = scale; return o
def flat(span, tilt=0):
    """Straight down at the table, or leaning by tilt degrees."""
    a = math.radians(tilt); camera((0, -12 * math.sin(a), 12 * math.cos(a)), (0, 0, 0)); c = S.camera.data; c.type = "ORTHO"; c.ortho_scale = span
def table_lights(k=1.):
    world("#5a6880" if NIGHT else "#fffaf2", .35 if NIGHT else .55)
    light("AREA", (-3.4, 3.6, 5.5), (0, 0, 0), 300 * k, "#fff0d6", 2.6, 2.6); light("AREA", (4.5, -2.0, 4.5), (0, 0, 0), 90 * k, "#cfdcf5", 2, 3)
    light("AREA", (-.8, 1.2, 9), (.2, -.2, 0), 120 * k, "#fff4e0", 2.4, 2.4); light("AREA", (0, -5.5, 2.2), (0, 0, 0), 60 * k, "#ffe7c2", 4, .5)

def p_medal(m, k=1.):
    def make():
        split(lathe([(0, .045), (.30, .048), (.52, .056), (.735, .072), (.745, .105), (.775, .112), (.80, .105), (.81, .075), (.875, .075), (.89, .15), (.92, .18), (.955, .18), (.985, .155), (1, .11), (1, -.1), (0, -.1)], m, n=192))
        for i in range(84): a = i * 2 * math.pi / 84; ball(.0215, (.8425 * math.cos(a), .8425 * math.sin(a), .082), m, sub=2)
        for side in (-1, 1):                                                 # the laurel, open at the top
            for i in range(11):
                a = math.radians(-84 + i * 13.2); r = .615
                for off, turn in ((-.042, -34), (.042, 34)):
                    x, y = (r + off) * math.cos(a), (r + off) * math.sin(a); d = a + math.pi / 2 - math.radians(turn)
                    ball(1, (side * x, y, .066), m, (.070 - .0016 * i, .025, .034), (0, 0, d if side > 0 else math.pi - d))
        table_lights(k); flat(2.16)
    return make

def p_compass():
    split(lathe([(0, .0), (.76, .0), (.765, .10), (.80, .12), (.83, .20), (.87, .235), (.925, .235), (.965, .20), (1, .12), (1, -.1), (0, -.1)], GOLD, n=192))
    lathe([(0, .012), (.758, .012)], DIAL)
    for i in range(72):
        a = i * math.pi / 36; big = i % 18 == 0; mid = i % 6 == 0; l = .13 if big else .085 if mid else .045
        box((l, .018 if big else .010 if mid else .006, .012), ((.72 - l / 2) * math.cos(a), (.72 - l / 2) * math.sin(a), .018), GOLD, .002, (0, 0, a))
    for L, wd, off in ((.36, .085, math.pi / 4), (.54, .105, 0)):              # the rose
        for i in range(4):
            a = off + i * math.pi / 2; c, s = math.cos(a), math.sin(a); R = lambda x, y, z: (x * c - y * s, x * s + y * c, z)
            for side, m in ((1, GOLD), (-1, GOLDB)):
                me = bpy.data.meshes.new("ray"); me.from_pydata([R(0, 0, .05), R(L, 0, .016), R(wd, side * wd, .016)], [], [(0, 1, 2)]); add(me, "ray", m, smooth=False)
    ro = lathe([(.115, 0), (.14, .025), (.165, 0), (.14, -.025), (.115, 0)], GOLD, (0, 1.12, .03)); box((.12, .16, .12), (0, 1.0, .02), GOLD, .03)
    table_lights(); flat(2.62); S.camera.location.y += .10; return .1
def p_needle():
    for d, m, m2 in ((1, RED, RED), (-1, CREAM, CREAM)):
        for side, mm in ((1, m), (-1, m2)):
            me = bpy.data.meshes.new("n"); me.from_pydata([(0, 0, .16), (0, d * .60, .12), (side * .075, 0, .11)], [], [(0, 1, 2)]); add(me, "n", mm, smooth=False)
    lathe([(0, .21), (.035, .20), (.055, .17), (.06, .14)], GOLD)
    table_lights(); flat(2.62); S.camera.location.y += .10; return .1

def p_hourglass():
    for z in (0, 2.2): split(lathe([(0, z - .09), (.70, z - .09), (.75, z - .06), (.75, z - .02), (.70, z), (.70, z + .02), (.75, z + .04), (.75, z + .08), (.70, z + .11), (0, z + .11)], GOLD, n=128))
    for i in range(3):
        a = math.radians(28 + i * 120); x, y = .61 * math.cos(a), .61 * math.sin(a)
        lathe([(.040, .1), (.062, .16), (.036, .24), (.036, .95), (.060, 1.02), (.072, 1.10), (.060, 1.18), (.036, 1.25), (.036, 1.96), (.062, 2.04), (.040, 2.1)], GOLDB, (x, y, 0), n=32)
    half = [(.40, .11), (.46, .20), (.475, .38), (.44, .60), (.33, .80), (.17, .98), (.055, 1.07), (.042, 1.10)]; prof = half + [(r, 2.2 - z) for r, z in reversed(half[:-1])]
    g = lathe(prof, GLASS, n=96); sm = g.modifiers.new("s", "SUBSURF"); sm.levels = sm.render_levels = 2; g.visible_shadow = False
    lathe([(0, .13), (.42, .13), (.455, .22), (.45, .34), (.30, .47), (.12, .60), (0, .66)], SAND, n=96); lathe([(0, .66), (.012, .66), (.012, 1.12), (0, 1.12)], SAND, n=16)
    lathe([(0, 1.10), (.035, 1.10), (.14, 1.22), (.29, 1.38), (.375, 1.52), (.20, 1.47), (0, 1.43)], SAND, n=96)
    root = bpy.data.objects.new("root", None); S.collection.objects.link(root); root.rotation_euler = (0, math.radians(13), 0)
    for o in list(S.objects):
        if o.type == "MESH": o.parent = root
    world("#5a6880" if NIGHT else "#fffaf2", .5); light("AREA", (-4, -4, 4), (0, 0, 1.1), 330, "#fff0d6", 2, 3); light("AREA", (4.5, -2.5, 2.4), (0, 0, 1.1), 150, "#cfdcf5", 1, 4); light("AREA", (1.5, 4, 3), (0, 0, 1.1), 200, "#ffe2b0", 1, 3); light("AREA", (-1.2, -6, 1.4), (0, 0, 1.1), 60, "#fff4e0", .4, 4)
    camera((0, -9, 2.6), (.26, 0, 1.10), 116); return .25

def p_letter():
    paper = CREAM if NIGHT else CLOTH["navy"]; w, h, t = 3.0, 2.0, .07
    box((w, h, t), (0, 0, 0), paper, .03)
    def sheet(pts, z0, z1, apex):                                            # a fold of paper: a rounded triangle standing a little off the body
        n = 40; v = [(pts[0][0] + (pts[1][0] - pts[0][0]) * i / n, pts[0][1] + (pts[1][1] - pts[0][1]) * i / n, z0) for i in range(n + 1)]; rows = [v]
        for k in range(1, 25):
            u = k / 24; q = 1 - u ** 6 * .0; rows.append([(x + (apex[0] - x) * u * .955, y + (apex[1] - y) * u * .955, z0 + (z1 - z0) * u) for x, y, _ in v])
        vs = [p for r in rows for p in r]; f = [(k * (n + 1) + i, k * (n + 1) + i + 1, (k + 1) * (n + 1) + i + 1, (k + 1) * (n + 1) + i) for k in range(24) for i in range(n)]
        me = bpy.data.meshes.new("fold"); me.from_pydata(vs, [], f); o = add(me, "fold", paper); so = o.modifiers.new("s", "SOLIDIFY"); so.thickness = .018; so.offset = 1; return o
    a = .03; sheet([(-w / 2 + a, -h / 2 + a), (-w / 2 + a, h / 2 - a)], .036, .05, (.10, 0)); sheet([(w / 2 - a, h / 2 - a), (w / 2 - a, -h / 2 + a)], .036, .05, (-.10, 0))
    sheet([(w / 2 - a, -h / 2 + a), (-w / 2 + a, -h / 2 + a)], .046, .075, (0, .16)); sheet([(-w / 2 + a, h / 2 - a), (w / 2 - a, h / 2 - a)], .060, .135, (0, -.22))
    seal = split(lathe([(0, .19), (.27, .19), (.285, .215), (.32, .225), (.36, .20), (.385, .15), (.38, .12), (0, .12)], GOLD, (0, -.16, 0), n=128), 40)
    for v in seal.data.vertices:                                              # the edge the wax ran out to
        r = math.hypot(v.co.x, v.co.y)
        if r > .3: a = math.atan2(v.co.y, v.co.x); k = 1 + .045 * math.sin(a * 3 + .6) + .03 * math.sin(a * 5 + 2); v.co.x *= k; v.co.y *= k
    e = emblem(.34, .02, .006, GOLD, (0, -.33, .20), (math.radians(-90), 0, 0))
    root = bpy.data.objects.new("root", None); S.collection.objects.link(root); root.rotation_euler = (0, 0, math.radians(9))
    for o in list(S.objects):
        if o.type in ("MESH", "CURVE") and not o.parent: o.parent = root
    fl = box((30, 30, .02), (0, 0, -.045), WALL, 0); fl.is_shadow_catcher = True
    table_lights(1.05 if NIGHT else .75); camera((0, -5.6, 8.2), (0, -.06, 0), 100); return .55 if NIGHT else .2

def p_bookend():
    emblem(1.6, .19, .024, GOLD, (0, 0, .03), (0, 0, math.radians(-20))); fl = box((30, 6, .02), (0, 0, -.01), WALL, 0); fl.is_shadow_catcher = True
    world("#33445e" if NIGHT else "#fffaf2", .3 if NIGHT else .46); studio_lights(.8)
    light("AREA", (-2.6, -5, 1.6), (0, 0, .8), 90 if NIGHT else 60, "#fff0d2", .4, 5); light("AREA", (3.6, -4, 1.6), (0, 0, .8), 110 if NIGHT else 50, "#ffe9c8", .6, 5)
    camera((0, -9.4, 1.3), (0, 0, .84), 118); return .1
def p_ledge():
    top = mat("ledge2", "#15294a" if NIGHT else "#f3ecdf", .5, 0, (8, .10, (.3, 6, 6)), .2)
    box((40, 2.0, .62), (0, 0, -.31), top, .03); box((40, .03, .07), (0, -1.01, -.22), GOLD, .01)
    world("#33445e" if NIGHT else "#fffaf2", .45 if NIGHT else .6); light("AREA", (0, -4, 6), (0, 0, 0), 420 if NIGHT else 300, "#ffe6bf" if NIGHT else "#fffaf2", 9, 2); light("AREA", (0, -6, 1), (0, 0, -.2), 160 if NIGHT else 60, "#fff0d2", 10, 1)
    a = math.radians(20); camera((0, -12 * math.cos(a), 12 * math.sin(a)), (0, 0, -.18)); S.camera.data.type = "ORTHO"; S.camera.data.ortho_scale = 11; return 1.1 if NIGHT else .1

def p_spine(cloth):
    def make():
        c = mat("sp" + cloth, dict(navy="#17305a", green="#1f4434", wine="#5e1d29", plum="#372e56")[cloth], .72, 0, (95, .30, (1, 1, 1)), 0, .5); Hh = 330 / 62; hubs = (26, 236)
        def y(x, p): u = x / .5; d = .30 * math.sqrt(max(0, 1 - (u * .97) ** 2)); return -(d + sum(.075 * math.exp(-((p - q) / 3.6) ** 4) for q in hubs))
        def skin(p0, p1, m, lift=0, nz=8):
            nx = 60; v = []
            for k in range(nz + 1):
                p = p0 + (p1 - p0) * k / nz
                for i in range(nx + 1): x = -.5 + i / nx; v.append((x, y(x, p) - lift, (165 - p) / 62))
            me = bpy.data.meshes.new("skin"); me.from_pydata(v, [], [(k * (nx + 1) + i, (k + 1) * (nx + 1) + i, (k + 1) * (nx + 1) + i + 1, k * (nx + 1) + i + 1) for k in range(nz) for i in range(nx)]); add(me, "skin", m)
        skin(0, 330, c, 0, 660)
        for p, t in ((14.5, 1.0), (17, 1.8), (35, 1.8), (38.4, 1.0), (224.5, 1.0), (227, 1.8), (245, 1.8), (248.4, 1.0), (318, 1.8), (321.4, 1.0)): skin(p, p + t, GOLD, .006, 2)
        world("#8c98ac", .10); light("AREA", (-3.4, -4.2, 3.4), (0, 0, .2), 330, "#fff0d6", .8, 3); light("AREA", (4.2, -1.2, 1), (0, 0, 0), 40, "#cfdcf5", .6, 5)
        camera((0, -12, 0), (0, 0, 0)); S.camera.data.type = "ORTHO"; S.camera.data.ortho_scale = Hh; S.camera.data.sensor_fit = "VERTICAL"; return .35
    return make

N, D, B = ("night",), ("day",), ("night", "day")
PROPS = dict(bronze=(p_medal(BRONZE), 480, 480, N), silver=(p_medal(SILVER, .8), 480, 480, N), gold=(p_medal(COIN), 480, 480, N), blank=(p_medal(BLANK, .8 if NIGHT else .75), 480, 480, B),
             compass=(p_compass, 480, 480, N), needle=(p_needle, 480, 480, N), hourglass=(p_hourglass, 480, 600, N), letter=(p_letter, 840, 620, B), bookend=(p_bookend, 560, 460, B),
             ledge=(p_ledge, 1320, 126, B), navy=(p_spine("navy"), 186, 990, N), green=(p_spine("green"), 186, 990, N), wine=(p_spine("wine"), 186, 990, N), plum=(p_spine("plum"), 186, 990, N))
