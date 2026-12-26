# The wide pictures of the site. Read by scenes.py after sets.py; the words of the page stand to the left of the things.
def frame(lens, dx, dy=0.):
    c = S.camera.data; c.lens = lens; c.shift_x -= dx; c.shift_y += dy

def w_band():
    """The emblem at the end of the page, over the footer. With a 7th word (0..1) only the light that runs over the metal."""
    s_emblem(); frame(33, .205, .002)
def w_desk():
    s_desk(); frame(29, .235, -.004)
def w_stage():
    s_stage(); frame(31, .16, .012)

def w_nib():
    s_letter(); frame(47, .20, .0)
def w_shelf():
    """Cloth books on a shelf, the emblem holds them."""
    world("#fffaf2", .44); box((60, .3, 30), (0, 1.15, 8), WALL, 0)
    top = mat("ledge", "#efe8da", .42, 0, (8, .12, (.3, 6, 6)), .2)
    box((60, 2.4, .34), (0, 0, -.17), top, .03); box((60, .02, .05), (0, -1.21, -.10), GOLD, .008)
    x = -.35
    for cloth, w, h, t in (("wine", 1.45, 2.10, .34), ("paper", 1.40, 1.95, .26), ("navy", 1.50, 2.30, .40), ("green", 1.42, 2.05, .30), ("sand", 1.36, 1.86, .24), ("deep", 1.48, 2.22, .36)):
        book((w, h, t), (x, .12, h / 2), cloth, (0, math.pi / 2, 0)); x += t + .012
    book((1.40, 2.02, .28), (x + .30, .12, 1.02), "wine", (0, math.pi / 2 - .16, 0))        # one leans on the others
    emblem(1.12, .13, .018, GOLD, (3.15, -.05, .02), (0, 0, math.radians(-18)))
    light("AREA", (-4.5, -4.5, 7), (0, .4, .6), 330, "#fffaf2", 3, 3); light("AREA", (6, -4, 4), (2, 0, .8), 90, "#eef3ff", 3, 3); light("AREA", (.6, -5, 2), (3.2, 0, .7), 60, "#fff0d2", 1.2, 3)
    camera((0, -10.5, 1.9), (0, 0, 1.25), 58); frame(40, .0, .0)

def w_europe():
    """Europe as a gilt relief, seen straight from above, so the routes the page draws over it fit to the pixel.
    Outlines: components/europeMapData.ts, 1000 x 780."""
    import json
    t = open(os.path.join(HERE, "../../components/europeMapData.ts")).read(); t = t[t.index("EUROPE_COUNTRIES"):]; t = t[t.index("= [") + 2:]
    data = json.JSONDecoder().raw_decode(t)[0]
    land = mat("land", "#2a4166", .62, 0, (9, .16, (1, 1, 1)))
    gold = mat("reliefgold", "#d8a856", .34, 1, (26, .08, (1, 1, 1))); pale = mat("palegold", "#f1dca6", .32, 1, (26, .06, (1, 1, 1)))
    box((30, 30, .2), (0, 0, -.1), land, 0).is_shadow_catcher = True              # the sea is the ground of the page, only the shadows stay on it
    S.render.film_transparent = True; S.render.image_settings.color_mode = "RGBA"
    for c in data:
        z, b = (.115, .014) if c["hl"] else (.075, .012) if c["eu"] else (.018, .005)
        rings = []
        for ring in c["d"].split("M")[1:]:
            p = [tuple(map(float, q.split())) for q in ring.rstrip("Z ").split("L")]
            if p[0] == p[-1]: p.pop()
            xs, ys = [q[0] for q in p], [q[1] for q in p]
            if len(p) < 3 or max(max(xs) - min(xs), max(ys) - min(ys)) < (4 if c["eu"] else 3): continue
            rings.append(p)
        # every ring is its own plate: one broken outline must not empty the whole country
        for p in rings:
            cu = bpy.data.curves.new(c["name"], "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "BOTH"; cu.extrude = z; cu.bevel_depth = b; cu.bevel_resolution = 3; cu.offset = -b if c["name"] != "Italy" else 0   # the boot has a neck too thin to be drawn in
            sp = cu.splines.new("POLY"); sp.points.add(len(p) - 1); sp.use_cyclic_u = True
            for a, (x, y) in zip(sp.points, p): a.co = (x / 100 - 5, 3.9 - y / 100, 0, 1)
            add(cu, c["name"], pale if c["hl"] else gold if c["eu"] else land, (0, 0, z))
    world("#33445e", .32)
    light("AREA", (-7.5, 6.5, 4.2), (0, 0, 0), 1100, "#ffe6bd", 1.6, 1.6); light("AREA", (8, -3, 3.6), (1, 0, 0), 200, "#8fb0e6", 2, 5)
    light("AREA", (-1.5, 9, 7), (0, .5, 0), 330, "#fff0d2", 6, 1.6); light("AREA", (0, -1, 11), (0, 0, 0), 190, "#fff0d6", 7, 5)
    camera((0, 0, 20), (0, .0001, 0), 50); S.camera.rotation_euler = (0, 0, 0); S.camera.data.type = "ORTHO"; S.camera.data.ortho_scale = 10

SETS.update(band=w_band, wdesk=w_desk, wstage=w_stage, wnib=w_nib, wshelf=w_shelf, europe=w_europe)
EXPO.update({("wdesk", "day"): -.12, ("wdesk", "night"): .15, ("wstage", "day"): .22, ("wstage", "night"): .3, ("wnib", "day"): .22, ("wshelf", "day"): .10, ("europe", "night"): .12})
