# What stands in each scene, its light and its camera. Read by scenes.py.
def studio_lights(k=1.):
    if GLINT is not None: return
    if NIGHT:
        light("AREA", (-4.5, -4, 5.5), (0, 0, 1.2), 620 * k, "#ffe2b0", 2.2, 3.2)
        light("AREA", (5.5, -1.5, 3.2), (0, 0, 1.2), 260 * k, "#9db9e6", 1.2, 4)
        light("AREA", (0, 1.8, .2), (0, 6, 3.2), 190 * k, "#7f9fd0", 3, .6)
    else:
        light("AREA", (-5, -4.5, 7), (0, 0, 1), 330 * k, "#fffaf2", 4, 4)
        light("AREA", (6, -3, 5), (0, 0, 1.4), 110 * k, "#eef3ff", 4, 4)

def s_emblem():
    glint = GLINT is not None
    e = emblem(2.5, .15, .03, GOLD, (0, 0, .05), (0, 0, math.radians(-14)))
    if glint:                                                               # only the light that runs over the metal
        world("#000000", 0); x = -6.2 + 6.6 * GLINT
        light("AREA", (x, -4.2, 2.2), (0, 0, 1.3), 260, "#fff0cf", .35, 5)
    else:
        world("#33445e" if NIGHT else "#fffaf2", .22 if NIGHT else .46); sweep(4.6)
        studio_lights()
        # strips the metal can mirror
        light("AREA", (-2.6, -5, 1.6), (0, 0, 1.2), 90 if NIGHT else 60, "#fff0d2", .3, 5)
        light("AREA", (-.9, -5.4, 2.6), (.9, 0, 1.2), 70 if NIGHT else 26, "#fff0d2", .45, 5)
        light("AREA", (4.6, -3.2, 2.0), (.8, 0, 1.2), 110 if NIGHT else 50, "#ffe9c8", .5, 5)
    camera((0, -9.4, 1.75), (0, 0, 1.55), 62)

def s_shelf():
    world("#33445e" if NIGHT else "#fffaf2", .30 if NIGHT else .44)
    box((40, .3, 30), (0, 1.15, 8), WALL, 0)
    top = mat("ledge", "#10223d" if NIGHT else "#efe8da", .42, 0, (8, .12, (.3, 6, 6)), .2)
    box((40, 2.4, .34), (0, .0, -.17), top, .03); box((40, .02, .05), (0, -1.21, -.10), GOLD, .008)
    # cloth books lying to the left, the emblem as a bookend to the right
    book((1.55, 2.15, .36), (-2.95, .05, 0), "navy" if not NIGHT else "sand", (0, 0, math.radians(4)))
    book((1.45, 2.0, .30), (-3.02, .02, .36), "wine", (0, 0, math.radians(-3)))
    book((1.35, 1.85, .26), (-2.90, .0, .66), "green", (0, 0, math.radians(6)))
    emblem(.86, .11, .015, GOLD, (2.38, .05, .02), (0, 0, math.radians(-20)))
    if NIGHT:
        light("SPOT", (0, -4.2, 7.5), (0, .6, 1.2), 4300, "#ffd9a4", 44, .5); light("AREA", (-5, -4, 3), (-2, 0, .6), 420, "#ffe0b4", 1.4, 2); light("AREA", (6, -3, 3), (2.6, 0, .6), 300, "#a9c2ec", 1, 3)
        light("AREA", (-.2, -5, 2), (2.5, 0, .6), 240, "#fff0d2", 1.2, 3)
    else:
        light("AREA", (-4.5, -4.5, 7), (0, .4, .6), 330, "#fffaf2", 3, 3); light("AREA", (6, -4, 4), (2, 0, .8), 90, "#eef3ff", 3, 3); light("AREA", (-.2, -5, 2), (2.5, 0, .6), 60, "#fff0d2", 1.2, 3)
    camera((0, -10.5, 1.9), (0, 0, 1.75), 58)

def s_desk():
    world("#33445e" if NIGHT else "#fffaf2", .26 if NIGHT else .44)
    top = mat("desk", "#1a2a42" if NIGHT else "#f1eee6", .72, 0, (5, .10, (.4, 8, 1)), 0, 0, 0, .15)
    box((60, 60, .4), (0, 10, -.2), top, 0)
    open_book((-.15, .55, 0), (0, 0, math.radians(-16)))
    pen((1.02, -.30, .47), (math.radians(94), 0, math.radians(118)), 1.15)
    # the inkwell
    lathe([(0, 0), (.42, 0), (.46, .03), (.46, .50), (.42, .60), (.24, .66), (.24, .74)], INK, (2.15, 1.55, 0)); lathe([(.24, .72), (.30, .73), (.30, .90), (.27, .94), (0, .94)], GOLD, (2.15, 1.55, 0))
    book((1.5, 2.1, .34), (-2.55, 2.75, 0), "wine", (0, 0, math.radians(24))); book((1.35, 1.9, .28), (-2.5, 2.75, .34), "sand" if NIGHT else "navy", (0, 0, math.radians(12)))
    if NIGHT:
        light("SPOT", (-2.6, 1.5, 7), (0, .4, 0), 3000, "#ffdcaa", 50, .5); light("AREA", (5, 3, 3.5), (0, 0, 0), 330, "#a9c2ec", 2, 2); light("AREA", (1, 6, 2.5), (1, 0, .2), 90, "#ffe2b0", 2.5, .5); light("AREA", (-1, -6, 2.2), (0, 0, .2), 170, "#ffe6c0", 3, 1)
    else:
        light("AREA", (-5, 3, 6.5), (0, 0, 0), 300, "#fff8ec", 2.2, 2.2); light("AREA", (0, 9, 7), (0, 8, 0), 210, "#fffaf2", 12, 5); light("AREA", (5, -3, 6), (0, 0, 0), 80, "#eef3ff", 4, 4)
    camera((.1, -6.4, 5.6), (.1, .75, .1), 58, (0, .05))

def s_stage():
    world("#33445e" if NIGHT else "#fffaf2", .24 if NIGHT else .42)
    cloth = mat("curtain", "#22385a" if NIGHT else "#f1ede4", .8, 0, (90, .06, (1, 1, .2)), 0, .6)
    n, v = 1400, []                                                           # the curtain, in deep uneven folds
    for i in range(n + 1):
        x = -9 + 18 * i / n; q = math.sin(x * 6.1 + 1.3 * math.sin(x * .9)) + .35 * math.sin(x * 13.7 + 1) + .5 * math.sin(x * 2.3)
        for z, a in ((0, 1.15), (1.2, 1.05), (4, .95), (9, .85)): v.append((x + .05 * math.sin(x * 6 + z), 2.6 + .20 * q * a, z))
    me = bpy.data.meshes.new("curtain"); me.from_pydata(v, [], [(4 * i + k, 4 * (i + 1) + k, 4 * (i + 1) + k + 1, 4 * i + k + 1) for i in range(n) for k in range(3)]); add(me, "curtain", cloth)
    boards = mat("boards", "#101f38" if NIGHT else "#e6dcc8", .32, 0, (3, .10, (8, .4, 1)), .3); box((40, 14, .3), (0, -3.5, -.15), boards, 0)
    # the microphone
    m = (.0, -.6, 0)
    lathe([(0, 0), (.52, 0), (.54, .02), (.52, .06), (.10, .10), (.05, .14), (.035, .2), (.035, 2.30), (.05, 2.31), (.05, 2.36), (0, 2.37)], GOLDB, m)
    root = bpy.data.objects.new("mic", None); S.collection.objects.link(root)
    lathe([(0, -.36), (.07, -.35), (.085, -.30), (.13, .04), (.14, .06)], BLACK).parent = root
    lathe([(.145, .05), (.175, .06), (.175, .11), (.145, .12)], GOLD).parent = root
    mesh = mat("grille", "#8d9097" if NIGHT else "#b9bcc2", .32, 1, (210, .55, (1, 1, 1)))
    lathe([(.145, .11)] + [(.17 * math.cos(a) + .012, .22 + .20 * math.sin(a)) for a in [(-.45 + 2.02 * i / 24) for i in range(25)]] + [(0, .42)], mesh).parent = root
    lathe([(.172, .20), (.190, .205), (.190, .235), (.172, .24)], GOLD).parent = root
    root.location = (.0, -.68, 2.50); root.rotation_euler = (math.radians(42), 0, math.radians(20)); root.scale = (1.35,) * 3
    # a chair and a book left on it
    seat = mat("velvet", "#4a1520" if NIGHT else "#1b355e", .7, 0, (60, .1, (1, 1, 1)), 0, 1.)
    cx, cy = 1.95, .7
    box((1.15, 1.05, .22), (cx, cy, .98), seat, .09, (0, 0, math.radians(-24)), seg=6)
    R = Euler3(0, 0, math.radians(-24))
    def at(x, y, z): p = R @ Vector((x, y, 0)); return (cx + p.x, cy + p.y, z)
    box((1.10, .16, 1.15), at(0, .50, 1.86), seat, .08, (math.radians(-7), 0, math.radians(-24)), seg=6)
    for x in (-.5, .5):
        lathe([(.026, 0), (.036, .9)], GOLDB, at(x, -.42, 0)); lathe([(.026, 0), (.036, 1.0), (.034, 2.42), (.045, 2.44), (.045, 2.50), (0, 2.53)], GOLDB, at(x, .54, 0), (math.radians(-4), 0, 0))
    book((.78, 1.05, .16), at(-.02, -.08, 1.09), "sand" if NIGHT else "wine", (0, 0, math.radians(-46)))
    if NIGHT:
        light("SPOT", (-3.2, -5.5, 8.5), (.4, .2, 1.2), 8200, "#ffdcaa", 30, .12); light("SPOT", (4.5, -4.5, 8), (.6, 1.2, 1.4), 3200, "#a9c2ec", 40, .3); light("AREA", (0, 1.6, 7), (0, 2.6, 1), 220, "#8fb0e6", 6, .4); light("AREA", (-2.4, -3, 2.5), (0, -.6, 2.4), 90, "#fff0d2", .3, 2)
    else:
        light("AREA", (-5, -5, 7), (0, 0, 1), 340, "#fffaf2", 2.4, 2.4); light("AREA", (6, -4, 5), (0, 0, 1), 90, "#eef3ff", 4, 4)
    camera((.3, -9.6, 2.0), (.55, 0, 1.82), 60)

def s_letter():
    """The nib on the page, close: the card that invites authors."""
    s_desk(); camera((-.9, -3.3, 2.75), (.62, .06, .36), 74, (0, 0), (4.0, 3.2))

SETS = dict(letter=s_letter, emblem=s_emblem, shelf=s_shelf, desk=s_desk, stage=s_stage)
EXPO = {("letter", "night"): .1, ("letter", "day"): .22, ("shelf", "night"): .2, ("stage", "night"): .3, ("desk", "night"): .15, ("emblem", "day"): .10, ("shelf", "day"): .10, ("desk", "day"): -.12, ("stage", "day"): .22}
