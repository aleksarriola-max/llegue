"""The nine buildings. Each function stands at its own door: x = 0, z = 0 is the ground in front of it."""
from kit import *

def hvac(k, x, y, z, s=1):
    k.box(x, y, z, .5 * s, .3 * s, .4 * s, "#b9bfc6", .02, "satin"); k.cyl(x, y + .3 * s, z, .14 * s, .03, "#59626c", seg=14, mat="satin")
    for i in range(6): k.box(x, y + .05 * s + i * .035 * s, z + .2 * s, .42 * s, .012, .012, "#747d87", .003)
    snow(k, x - .1 * s, y + .3 * s, z - .06, .3 * s, .07, .3 * s, 0)
def vent(k, x, y, z): k.cyl(x, y, z, .035, .2, "#9aa3ad", seg=9, mat="satin"); k.lathe(x, y + .18, z, [(.06, 0), (.06, .03), (.02, .07)], "#7d8791", 9, "satin")
def chimney(k, x, y, z, h=.6, c="#a3563f"):
    with k.push(x, y, z): around(k, .3, .26, lambda w, r: bricks(k, -w, w, 0, h, 0, c, .12, .055))
    k.box(x, y + h, z, .38, .06, .34, "#c9bfae", .012); k.cyl(x - .06, y + h + .05, z, .045, .14, "#b8704f", seg=9); k.cyl(x + .07, y + h + .05, z, .045, .11, "#b8704f", seg=9)
def cornice(k, w, d, y, c, br=.2):
    k.box(0, y, 0, w + .16, .07, d + .16, c, .015); k.box(0, y + .07, 0, w + .3, .06, d + .3, c, .02); k.box(0, y + .13, 0, w + .22, .05, d + .22, shade(c, -.08), .012)
    def f(q, r):
        n = int(q * 2 / br)
        for i in range(n + 1): k.box(-q + .06 + (q * 2 - .12) * i / n, y - .1, .06, .05, .12, .1, c, .012)
    around(k, w, d, f)

def home(k):
    W, D, F, c = 3.0, 2.7, 1.28, "#2f8a93"
    k.push(0, 0, -.42 - D / 2)
    around(k, W + .06, D + .06, lambda q, r: blocks(k, -q, q, 0, .24, 0, "#a49c90", .36, .12))
    def wall(q, r):
        siding(k, -q, q, .24, F * 3 + .1, 0, c)
        for sg in (-1, 1): k.box(sg * (q - .035), .24, .02, .09, F * 3 - .14, .06, TRIM, .012)
        for f in range(1, 3): k.box(0, F * f + .02, .025, q * 2, .06, .05, TRIM, .012)
        if r:
            for f in range(3):
                for i, x in enumerate((-.82, 0, .82) if q < 1.45 else (-1, -.3, .5, 1.1)):
                    window(k, x, F * f + .52, .02, .36, .56, "glowhome", f * 3 + i)
                    if (f, i) == (1, 1): acunit(k, x, F * f + .5, .02)
    around(k, W, D, wall)
    cornice(k, W, D, F * 3 + .1, TRIM)
    y = F * 3 + .28; k.box(0, y - .02, 0, W - .1, .04, D - .1, "#5d6066", .01)
    snow(k, 0, y + .01, 0, W - .25, .13, D - .25, 0); chimney(k, -.9, y, -.7); vent(k, .5, y, -.8); vent(k, .8, y, -.2)
    k.tube([(1.1, y, .7), (1.1, y + .4, .7)], .014, METAL, 6, "satin"); k.lathe(1.1, y + .4, .7, [(.0, 0), (.09, .02), (.15, .07)], "#d7dbe0", 12, "satin", rx=1.1)
    k.pop()
    # bay window, three floors tall
    z = -.42
    for f in range(3):
        Y = F * f + (.24 if f == 0 else .08); h = F * (f + 1) + .02 - Y
        for (cx, cz, w, a) in ((-.78, z + .36, .74, 0), (-1.285, z + .18, .45, -math.pi / 4), (-.275, z + .18, .45, math.pi / 4)):
            with k.push(cx, 0, cz, ry=a):
                siding(k, -w / 2, w / 2, Y, Y + h, -.01, c); window(k, 0, F * f + .5, .0, w * .62, .62, "glowhome", f * 5 + (a > 0) * 2)
                for sg in (-1, 1): k.box(sg * w / 2, Y, .005, .05, h, .05, TRIM, .01)
        k.prism([(-1.47, -.0), (-.1, -.0), (-.1, .06), (-1.47, .06)], z, z + .1, TRIM)
        with k.push(0, F * (f + 1) + .0, 0):
            pts = [(-1.5, z), (-1.18, z + .42), (-.38, z + .42), (-.06, z)]
            k.poly([(x, .07, q) for x, q in pts], TRIM); k.poly([(x, -.02, q) for x, q in pts[::-1]], TRIM)
            for (x1, z1), (x2, z2) in zip(pts, pts[1:]): k.poly([(x1, -.02, z1), (x2, -.02, z2), (x2, .07, z2), (x1, .07, z1)], TRIM)
    for (x1, z1), (x2, z2) in zip([(-1.49, z), (-1.17, z + .4), (-.39, z + .4), (-.07, z)], [(-1.17, z + .4), (-.39, z + .4), (-.07, z)]):
        with k.push((x1 + x2) / 2, 0, (z1 + z2) / 2, ry=-math.atan2(z2 - z1, x2 - x1)): blocks(k, -math.hypot(x2 - x1, z2 - z1) / 2, math.hypot(x2 - x1, z2 - z1) / 2, 0, .25, 0, "#a49c90", .26, .125)
    snow(k, -.78, F * 3 + .08, z + .2, 1.1, .1, .42, 0); flowerbox(k, -.78, F + .47, z + .3, .5)
    # porches
    px0, px1, pz = .02, 1.5, z + .8
    for f in range(3):
        Y = F * f + (.16 if f == 0 else 0)
        for i in range(8): k.box((px0 + px1) / 2, Y - .035, z + .06 + i * .1, px1 - px0, .035, .094, jit("#a7a49b", .06), .005)
        k.box((px0 + px1) / 2, Y - .11, pz - .03, px1 - px0 + .04, .085, .05, TRIM, .01); k.box((px0 + px1) / 2, Y + F - (.16 if f == 0 else 0) - .22, pz - .05, px1 - px0, .1, .06, TRIM, .012)
        for x in (px0 + .04, px1 - .04):
            H = F - (.27 if f == 0 else .12); k.box(x, Y, pz - .05, .11, .16, .11, TRIM, .012); k.lathe(x, Y + .16, pz - .05, [(.042, 0), (.05, .03), (.034, .07), (.04, H * .4), (.032, H - .3), (.05, H - .25), (.05, H - .2)], TRIM, 10)
            for sg in (-1, 1): k.box(x + sg * .1, Y + H - .16, pz - .05, .1, .025, .04, TRIM, .008, rz=sg * .7) if px0 < x + sg * .1 < px1 else None
        if f: rail(k, px0 + .08, pz - .05, px1 - .08, pz - .05, Y); rail(k, px1 - .04, z + .05, px1 - .04, pz - .08, Y); rail(k, px0 + .04, z + .05, px0 + .04, pz - .08, Y)
        else:
            rail(k, px0 + .08, pz - .05, .34, pz - .05, Y); rail(k, .98, pz - .05, px1 - .08, pz - .05, Y); rail(k, px1 - .04, z + .05, px1 - .04, pz - .08, Y)
        if f:
            k.push(0, 0, z); doorframe(k, .62, Y, .03, .42, .92, transom=False, light=False, mat="glowhome"); k.pop(); k.box(.62, Y + .02, z + .05, .4, .88, .03, "#7b3f33", .01); window(k, .62, Y + .42, z + .055, .22, .36, "glowhome", 3, sill=False); window(k, 1.18, Y + .38, z + .02, .34, .55, "glowhome", 4)
        snow(k, (px0 + px1) / 2, Y + (.34 if f else .0), pz - .05, 1.3 if f else .01, .03, .05, 0) if f else None
    k.box((px0 + px1) / 2, F * 3 - .03, z + .42, px1 - px0 + .1, .06, .9, TRIM, .015); snow(k, (px0 + px1) / 2, F * 3 + .03, z + .42, px1 - px0, .11, .82, .04)
    for i in range(10):  # string lights on the second porch
        u = i / 9; k.ball(px0 + .1 + u * 1.28, F * 2 - .16 - .12 * math.sin(u * 3.14), pz - .0, .017, ["#ffcf5a", "#ff8a5c", "#7fd0ff", "#ffcf5a"][i % 4], seg=6, rings=4, mat="lamp")
    k.push(0, .16, z); doorframe(k, .62, 0, .03, .46, .98, light=False, transom=False, mat="glowhome"); k.pop()
    window(k, 1.2, .62, z + .02, .3, .52, "glowhome", 1)
    steps(k, .66, pz + .16, .62, 2, "#a7a49b"); k.box(.62, .162, z + .22, .4, .012, .2, "#a4553a", .004)
    for i in range(3): k.box(1.16, .72 + i * .13, z + .06, .0001, .0001, .0001, TRIM, 0)
    k.box(.2, .75, z + .06, .13, .2, .06, "#3b4654", .01, "satin"); k.box(.2, .97, z + .06, .13, .05, .05, "#3b4654", .01, "satin")
    for i, q in enumerate(("#e2b34b", "#c65f4a")): k.lathe(.16 + i * .16, .16, pz - .14, [(.05, 0), (.065, .1), (.07, .1), (.06, .09)], "#b8704f", 10); bush(k, .16 + i * .16, .25, pz - .14, .06, "#5f8f3f")
    with k.push(1.24, .16, z + .4, ry=-.5):  # folding chair
        k.box(0, .2, 0, .24, .02, .22, q, .006); k.box(0, .24, -.11, .24, .22, .02, q, .006, rx=-.2)
        for a in (-1, 1): k.tube([(a * .11, 0, .1), (a * .11, .2, -.05), (a * .11, .46, -.15)], .009, METAL, 5, "satin"); k.tube([(a * .11, 0, -.12), (a * .11, .2, .09)], .009, METAL, 5, "satin")

def school(k):
    c = "#b05340"; W, D = 5.2, 2.3
    k.push(0, 0, -.32 - D / 2)
    def wall(q, r):
        bricks(k, -q, q, .22, 2.25, 0, c, .19, .072); blocks(k, -q, q, 0, .22, .03, "#cfc7b6", .5, .22)
        k.box(0, 1.18, .03, q * 2 + .06, .07, .06, "#ddd4c2", .012); k.box(0, 2.18, .03, q * 2 + .08, .1, .08, "#ddd4c2", .015)
        for sg in (-1, 1):
            for i in range(9): k.box(sg * (q - (.07 if i % 2 else .1)), .22 + i * .215, .015, .14 if i % 2 else .2, .2, .05, jit("#d9cfbb", .05), .012)
        xs = [-2.15, -1.6, -1.05, 1.05, 1.6, 2.15] if q > 2 else [-.7, 0, .7]
        for f in range(2):
            for i, x in enumerate(xs):
                window(k, x, .42 + f * .95, .02, .36, .62, "glow", 3 if i % 3 else 2, "#f3ecdc", mull=(1, 2)); k.box(x, 1.07 + f * .95, .035, .52, .075, .05, "#ddd4c2", .01)
                if f == 0 and i % 2: 
                    for j in range(3): k.box(x - .1 + j * .1, .5 + j % 2 * .12, .066, .07, .07, .004, rnd.choice(["#ffb81c", "#e2483d", "#4d7fd6", "#7fb043"]), .001)
    around(k, W, D, wall)
    k.box(0, 2.25, 0, W - .05, .05, D - .05, "#585d64", .01)
    around(k, W + .02, D + .02, lambda q, r: (k.box(0, 2.24, -.05, q * 2, .2, .1, "#c9c0ae", .015), None))
    snow(k, -1.75, 2.3, 0, 1.5, .13, D - .35, 0); snow(k, 1.75, 2.3, 0, 1.5, .13, D - .35, 0); hvac(k, -1.9, 2.3, -.4); hvac(k, 1.7, 2.3, .1, .8); k.pop()
    # entrance pavilion
    k.push(0, 0, -.12); w, h = 1.72, 2.75
    bricks(k, -w / 2, w / 2, .22, h, 0, c, .19, .072); blocks(k, -w / 2, w / 2, 0, .22, .03, "#cfc7b6", .43, .22)
    for sg in (-1, 1):
        with k.push(sg * w / 2, 0, -.6, ry=sg * math.pi / 2): bricks(k, -.6, .6, 0, h, 0, c, .19, .072)
        for i in range(12): k.box(sg * (w / 2 - (.07 if i % 2 else .1)), .22 + i * .21, .015, .14 if i % 2 else .2, .195, .05, jit("#d9cfbb", .05), .012)
    k.box(0, h - .04, -.5, w + .14, .1, 1.2, "#ddd4c2", .018)
    k.prism([(-w / 2 - .04, h + .05), (w / 2 + .04, h + .05), (0, h + .78)], -1.6, -.02, shade(c, .1))
    a = math.atan2(.73, w / 2 + .04); L = math.hypot(.73, w / 2 + .04) + .1
    for sg in (-1, 1):
        with k.push(sg * (w / 2 + .1), h + .02, -.78, ry=sg * math.pi / 2): shingles(k, 1.78, L, "#515a66", a)
        k.box(sg * (w / 4 + .03), h + .36, .02, L, .07, .09, TRIM, .015, rz=-sg * a)
        with k.push(sg * (w / 4 + .06), h + .43, -.8, rz=-sg * a): snow(k, 0, .02, 0, L * .92, .09, 1.6, .02)
    k.lathe(0, h + .32, .0, [(0, .05), (.2, .05), (.2, .05), (.235, .05), (.24, .0)], TRIM, 26, rx=math.pi / 2); k.lathe(0, h + .32, .012, [(0, .05), (.19, .05)], "#fffaf0", 26, rx=math.pi / 2)
    for i in range(12): 
        t = i * math.pi / 6; k.box(math.sin(t) * .16, h + .32 + math.cos(t) * .16 - .012, .066, .012, .025, .006, DARK, .001, rz=-t)
    k.box(.0, h + .32, .07, .014, .12, .006, DARK, .002, rz=0); k.box(.035, h + .315, .07, .014, .09, .006, DARK, .002, rz=-1.15)
    window(k, 0, 1.62, .02, .8, .7, "glow", 3, "#f3ecdc", mull=(3, 2)); k.box(0, 1.3, .05, 1.36, .2, .06, "#ddd4c2", .012); text(k, "SCHOOL", 0, 1.4, .085, .17, DARK)
    doorframe(k, 0, 0, .02, .62, 1.02, "#f3ecdc", transom=False)
    # bell tower
    y = h + .72; k.box(0, y - .12, -.8, .5, .24, .5, TRIM, .02)
    for sx in (-1, 1):
        for sz in (-1, 1): k.box(sx * .18, y + .12, -.8 + sz * .18, .06, .4, .06, TRIM, .01)
    k.lathe(0, y + .2, -.8, [(.0, .22), (.05, .21), (.07, .12), (.11, .02), (.12, 0)], "#c79a3a", 14, "satin"); k.lathe(0, y + .52, -.8, [(.36, 0), (.36, .03), (.3, .1), (.1, .34), (.02, .6), (0, .62)], "#3f7f79", 4, ry=math.pi / 4); k.ball(0, y + 1.16, -.8, .035, "#e0a526", seg=8, rings=6, mat="satin")
    k.pop()
    steps(k, 0, .22, 1.1, 1, "#cfc7b6", .05); bush(k, -1.3, 0, .0, .2); bush(k, 1.3, 0, .0, .22); bush(k, -2.3, 0, -.05, .18); bush(k, 2.3, 0, -.05, .2)

def health(k):
    W, D = 3.5, 2.2; k.push(0, 0, -.28 - D / 2)
    def wall(q, r):
        n = round(q * 2 / .44)
        for i in range(n):
            for j in range(3): k.box(-q + (i + .5) * q * 2 / n, .12 + j * .7, 0, q * 2 / n - .012, .688, .05, jit("#f1ede4", .02), .008)
        k.box(0, 0, 0, q * 2 + .04, .12, .08, "#8b9299", .012)
        if r: 
            for x in (-.6, .3): window(k, x, 1.2, .03, .55, .5, "glow", 2, "#46525e", mull=(1, 0))
    around(k, W, D, wall); k.box(0, 2.2, 0, W + .12, .26, D + .12, "#189482", .03); k.box(0, 2.44, 0, W - .1, .03, D - .1, "#5d6066", .01); snow(k, 0, 2.46, 0, W - .2, .12, D - .2, .1); hvac(k, .9, 2.46, -.3); k.pop()
    z = -.28
    for sg in (-1, 1):
        k.poly([(sg * 1.02 - .56, .16, z + .035), (sg * 1.02 + .56, .16, z + .035), (sg * 1.02 + .56, 1.2, z + .035), (sg * 1.02 - .56, 1.2, z + .035)], "#ffe2ac", "glow")
        for i in range(3): k.box(sg * 1.02 - .3 + i * .3, .16, z + .05, .2, .32, .02, ["#4d9fb0", "#e0a35a", "#4d9fb0"][i], .02); k.box(sg * 1.02 - .3 + i * .3, .3, z + .055, .2, .26, .012, ["#4d9fb0", "#e0a35a", "#4d9fb0"][i], .02)
        k.poly([(sg * 1.02 - .56, .16, z + .075), (sg * 1.02 + .56, .16, z + .075), (sg * 1.02 + .56, 1.2, z + .075), (sg * 1.02 - .56, 1.2, z + .075)], "#ffffff", "glass")
        for i in range(4): k.box(sg * 1.02 - .56 + i * 1.12 / 3, .14, z + .075, .03, 1.08, .05, "#46525e", .006, "satin")
        for y in (.14, 1.2): k.box(sg * 1.02, y, z + .075, 1.17, .03, .06, "#46525e", .006, "satin")
        for i in range(13): k.box(sg * 1.02 - .58 + i * 1.16 / 12, 1.32, z + .05, .055, .8, .06, jit("#b98450", .1), .008)
    doorframe(k, 0, 0, z + .02, .62, 1.02, "#46525e", transom=False)
    k.box(0, 1.24, .1, 1.3, .07, .86, "#189482", .025); snow(k, 0, 1.31, .1, 1.2, .08, .76, .03)
    for sg in (-1, 1): k.cyl(sg * .56, 0, .44, .022, 1.24, "#46525e", seg=8, mat="satin")
    k.box(0, 1.52, z + .06, .72, .62, .05, "#ffffff", .03)
    H = [(math.sin(t) ** 3 * .2, .035 + (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) * .0125) for t in np.linspace(0, 2 * math.pi, 40, endpoint=False)]
    k.push(0, 1.82, z + .09); k.prism(H[::-1], 0, .06, "#e2483d", "lampsoft"); k.pop()
    text(k, "HEALTH CENTER", 0, 2.32, z + .1, .16, "#ffffff")
    for i in range(6): k.box(-1.3 + i * .16, .0, .42 - 0 * i, .16, .012 + i * .02, .34, "#c4c0b6", .004)
    rail(k, -1.4, .6, -.4, .6, .02, .4, "#46525e", .22, False)
    for x in (.95, 1.35): k.box(x, 0, .12, .34, .2, .2, "#6d7780", .015); bush(k, x, .18, .12, .15)

def bank(k):
    c = "#e6dcc4"; W, D = 3.2, 2.1; k.push(0, 0, -.52 - D / 2)
    around(k, W, D, lambda q, r: (blocks(k, -q, q, .2, 2.12, 0, c), blocks(k, -q, q, 0, .2, .04, "#b9ae96", .6, .2), [window(k, x, .7, .02, .4, .85, "glow", 3, "#6b5636", mull=(1, 2)) for x in ((-.6, .3) if r else ())]))
    k.box(0, 2.12, 0, W + .1, .08, D + .1, c, .015); k.box(0, 2.2, 0, W - .1, .03, D - .1, "#6a6d70", .01); snow(k, 0, 2.22, -.5, W - .2, .1, .9, 0); k.pop()
    for i in range(3): k.box(0, i * .055, .02 - i * .0 + (.26 - i * .12), 3.5 - i * .1, .055, .14, jit("#d4c9b0", .03), .01); 
    k.box(0, 0, -.18, 3.4, .165, .72, "#d4c9b0", .012)
    for x in (-1.42, -.78, .78, 1.42):
        k.box(x, .165, .02, .34, .06, .34, c, .012); k.lathe(x, .225, .02, [(.155, 0), (.16, .03), (.13, .06), (.13, .06), (.125, .3), (.108, 1.58)], c, 24, flute=.075)
        k.lathe(x, 1.8, .02, [(.108, 0), (.13, .03), (.115, .05), (.115, .05), (.16, .11)], c, 18); k.box(x, 1.91, .02, .35, .055, .35, c, .012)
        for sg in (-1, 1): k.lathe(x + sg * .13, 1.86, -.12, [(.0, 0), (.05, .0), (.05, .28), (0, .28)], c, 12, rx=math.pi / 2)
    k.box(0, 1.965, -.12, 3.44, .16, .66, c, .015); text(k, "SAVINGS BANK", 0, 2.045, .225, .13, "#6b5636"); k.box(0, 2.125, -.12, 3.56, .05, .78, shade(c, .15), .012)
    for i in range(24): k.box(-1.66 + i * 3.32 / 23, 2.075, .25, .07, .05, .05, c, .008)
    k.prism([(-1.76, 2.175), (1.76, 2.175), (0, 2.86)], -.5, .12, shade(c, -.04)); a = math.atan2(.685, 1.76); L = math.hypot(.685, 1.76) + .06
    for sg in (-1, 1): k.box(sg * .9, 2.49, -.12, L, .08, .84, c, .015, rz=-sg * a); 
    for sg in (-1, 1):
        with k.push(sg * .9, 2.575, -.14, rz=-sg * a): snow(k, 0, 0, 0, L * .93, .09, .74, .02)
    k.lathe(0, 2.45, .11, [(0, .06), (.15, .06), (.15, .06), (.19, .05), (.2, 0)], "#d9a02c", 28, "satin", rx=math.pi / 2); k.lathe(0, 2.45, .13, [(.1, .05), (.12, .055), (.13, .05)], "#a87614", 24, "satin", rx=math.pi / 2)
    z = -.52
    for x in (-1.1, 1.1): window(k, x, .5, z + .03, .42, 1.05, "glow", 3, "#6b5636", mull=(1, 3))
    k.push(0, .165, 0); doorframe(k, 0, 0, z + .02, .58, 1.02, "#7d6236"); k.pop()
    k.box(1.62, .3, z + .02, .0001, .0001, .0001, c, 0); k.box(-1.1, .165, z + .16, .3, .12, .16, "#7d6236", .012)
    for sg in (-1, 1): k.lathe(sg * 1.62, .165, .12, [(.09, 0), (.11, .03), (.07, .06), (.13, .22), (.14, .22), (.12, .2)], c, 14); bush(k, sg * 1.62, .34, .12, .12)

def gov(k):
    c = "#cdd3da"; W, D = 4.6, 2.3; k.push(0, 0, -.38 - D / 2)
    def wall(q, r):
        blocks(k, -q, q, .26, 2.05, 0, c, .6, .3); blocks(k, -q, q, 0, .26, .05, "#99a2ac", .7, .26)
        xs = (-1.85, -1.2, 1.2, 1.85) if q > 2 else (-.65, 0, .65)
        for i, x in enumerate(xs):
            window(k, x, 1.18, .02, .36, .6, "glow", 2 + i % 2, TRIM, mull=(1, 1)); k.prism([(x - .3, 1.86), (x + .3, 1.86), (x, 1.98)], 0, .08, TRIM); window(k, x, .42, .02, .36, .48, "glow", 3, TRIM, mull=(1, 0))
        for x in np.linspace(-q + .1, q - .1, 4 if q < 2 else 2): k.box(x, .26, .035, .16, 1.75, .07, shade(c, .3), .015); k.box(x, 1.95, .045, .22, .07, .1, TRIM, .012)
    around(k, W, D, wall); cornice(k, W, D, 2.05, TRIM, .16); k.box(0, 2.22, 0, W, .04, D, "#6a6d70", .01)
    snow(k, -1.65, 2.25, 0, 1.15, .13, D - .2, 0); snow(k, 1.65, 2.25, 0, 1.15, .13, D - .2, 0)
    k.lathe(0, 2.22, 0, [(1.02, 0), (1.02, .1), (1.02, .1), (.94, .13), (.94, .2)], TRIM, 28)
    k.lathe(0, 2.4, 0, [(.82, 0), (.82, .5)], shade(c, .2), 28)
    for i in range(14):
        t = i * 2 * math.pi / 14; k.lathe(math.cos(t) * .9, 2.4, math.sin(t) * .9, [(.05, 0), (.04, .04), (.036, .42), (.055, .47), (.055, .5)], TRIM, 8)
        with k.push(math.cos(t + .22) * .815, 2.5, math.sin(t + .22) * .815, ry=math.pi / 2 - t - .22): window(k, 0, 0, 0, .14, .3, "glow", 3, TRIM, False, (0, 0))
    k.lathe(0, 2.9, 0, [(1.0, 0), (1.02, .05), (.94, .1), (.94, .1)], TRIM, 28)
    k.lathe(0, 3.0, 0, [(.88 * math.cos(a), .92 * math.sin(a)) for a in np.linspace(0, 1.42, 12)], "#dca22a", 28, "satin")
    for i in range(14):
        t = i * 2 * math.pi / 14; k.tube([(math.cos(t) * .89 * math.cos(a), 3.0 + .93 * math.sin(a), math.sin(t) * .89 * math.cos(a)) for a in np.linspace(0, 1.4, 9)], .02, "#b9831a", 5, "satin", cap=False)
    k.lathe(0, 3.9, 0, [(.17, 0), (.17, .04), (.12, .06), (.12, .06), (.12, .24), (.17, .26), (.15, .3), (.03, .44), (.015, .62), (0, .63)], TRIM, 12); k.pop()
    z = -.38
    k.box(0, 0, -.06, 1.9, .16, .66, "#b4bbc3", .015); steps(k, 0, .4, 1.7, 2, "#b4bbc3", .055, .12)
    for x in (-.72, -.42, .42, .72): k.lathe(x, .16, .16, [(.09, 0), (.09, .04), (.07, .07), (.07, .07), (.058, 1.3), (.09, 1.36), (.09, 1.4)], TRIM, 14)
    k.box(0, 1.56, .02, 1.72, .15, .5, TRIM, .015); text(k, "SOCIAL SECURITY", 0, 1.635, .285, .115, "#3a4654"); k.prism([(-.9, 1.71), (.9, 1.71), (0, 2.08)], -.3, .28, TRIM)
    a = math.atan2(.37, .9); L = math.hypot(.37, .9) + .05
    for sg in (-1, 1):
        k.box(sg * .46, 1.88, .0, L, .05, .66, TRIM, .01, rz=-sg * a)
        with k.push(sg * .46, 1.93, 0, rz=-sg * a): snow(k, 0, 0, 0, L * .9, .06, .56, .02)
    k.push(0, .16, 0); doorframe(k, 0, 0, z + .02, .56, 1.0, "#46525e"); k.pop()
    for sg in (-1, 1): k.lathe(sg * 1.2, 0, .42, [(.07, 0), (.05, .06), (.022, .1), (.018, .82), (.04, .86)], DARK, 9, "satin"); k.ball(sg * 1.2, .95, .42, .085, "#fff0c4", seg=12, rings=8, mat="lamp"); bush(k, sg * 1.7, 0, .0, .2)

def market(k):
    c = "#c98f5a"; W, D = 3.1, 2.2; k.push(0, 0, -.28 - D / 2)
    def wall(q, r):
        bricks(k, -q, q, 1.42 if not r else 0, 2.7, 0, c, .18, .07)
        for i, x in enumerate((-1.02, -.34, .34, 1.02) if q > 1.2 else (-.55, .45)): window(k, x, 1.72, .02, .36, .62, "glow", i * 3 + 1, "#f3ecdc"); k.box(x, 2.36, .03, .5, .08, .05, "#e2d5bd", .01)
    around(k, W, D, wall); cornice(k, W, D, 2.7, "#3b7049", .22); k.box(0, 2.87, 0, W, .03, D, "#5d6066", .01); snow(k, 0, 2.9, 0, W - .1, .13, D - .1, .02); hvac(k, .8, 2.88, -.4, .8); vent(k, -.9, 2.88, -.5); k.pop()
    z = -.28; g = "#2f6a45"
    k.box(0, 0, z - .02, W, 1.42, .06, g, .01)
    for sg in (-1, 1):
        x = sg * .95; k.poly([(x - .5, .34, z + .03), (x + .5, .34, z + .03), (x + .5, 1.1, z + .03), (x - .5, 1.1, z + .03)], "#ffdf9f", "glow")
        for j in range(2):
            k.box(x, .5 + j * .28, z + .04, .96, .018, .03, "#8a5a34", .003)
            for i in range(12): k.box(x - .44 + i * .08, .518 + j * .28, z + .045, .055, rnd.uniform(.1, .19), .024, jit(rnd.choice(["#e2483d", "#ffb81c", "#4d7fd6", "#7fb043", "#f6f1e4", "#e8742c"]), .1), .006)
        k.poly([(x - .5, .34, z + .075), (x + .5, .34, z + .075), (x + .5, 1.1, z + .075), (x - .5, 1.1, z + .075)], "#ffffff", "glass")
        k.box(x, .3, z + .07, 1.1, .05, .1, g, .01); k.box(x, 1.1, z + .06, 1.08, .05, .07, g, .01)
        for i in (-1, 1): k.box(x + i * .52, .06, z + .06, .06, 1.1, .08, g, .012)
        k.box(x, .06, z + .03, .9, .2, .04, shade(g, .15), .015)
    doorframe(k, 0, 0, z + .02, .54, 1.02, g, transom=False, light=False)
    k.box(0, 1.18, z + .08, W + .06, .26, .09, g, .018); k.box(0, 1.44, z + .1, W + .12, .05, .16, g, .012); text(k, "WIC  ·  FRESH MARKET  ·  WIC", 0, 1.31, z + .135, .135, "#ffe9b8")
    N = 14; aw = 3.0
    for i in range(N):
        x0 = -aw / 2 + i * aw / N; w = aw / N; col = "#d8402f" if i % 2 else "#fbf4e4"
        k.sheet(lambda u, v, x0=x0, w=w: (x0 + v * w, 1.17 - .3 * u - .03 * math.sin(u * 3.1), z + .1 + .72 * u), 6, 2, col, two=True)
        k.sheet(lambda u, v, x0=x0, w=w: (x0 + v * w, .87 - u * (.05 + .05 * math.sin(v * math.pi)), z + .82), 2, 6, col, two=True)
    for sg in (-1, 1): k.tube([(sg * aw / 2, .88, z + .8), (sg * aw / 2, .74, z + .07)], .011, DARK, 6, "satin")
    with k.push(0, 1.03, z + .46, rx=.39): snow(k, 0, 0, -.05, 2.8, .06, .5, 0)
    fr = [("#e8742c", -1.35), ("#d23b30", -.98), ("#8bbd3f", -.6), ("#f1c232", .62), ("#a3295a", 1.0), ("#5f8f3f", 1.38)]
    for col, x in fr:
        with k.push(x, 0, z + .5, rx=0):
            for dz in (-.13, .13): k.box(0, .1 + (dz < 0) * .12, dz, .34, .13, .02, jit("#b07a45", .1), .005)
            for dx in (-.16, .16): k.box(dx, .14, 0, .02, .13, .28, jit("#b07a45", .1), .005, rx=.4)
            for q in (-.13, .13): k.box(q, 0, .0, .03, .16, .22, "#8a5a34", .006)
            for i in range(5):
                for j in range(4): k.ball(-.125 + i * .062, .2 + j * .036, .09 - j * .062, .036, jit(col, .12), seg=8, rings=6)
            k.box(.0, .3, -.16, .16, .1, .01, "#26303c", .004)
    with k.push(-1.72, 0, .2, ry=.3): k.box(0, 0, 0, .3, .5, .02, "#8a5a34", .008, rx=-.15); k.box(0, .06, .016, .25, .4, .01, "#2a3338", .004, rx=-.15)

def legal(k):
    c = "#7b4a86"; W, D = 2.1, 2.0; k.push(0, 0, -.28 - D / 2)
    def wall(q, r):
        blocks(k, -q, q, 0, .2, .02, "#a49c90", .35, .1); siding(k, -q, q, .2, 2.2, 0, c)
        for sg in (-1, 1): k.box(sg * (q - .03), .2, .02, .08, 2.0, .06, TRIM, .012)
        k.box(0, 1.22, .025, q * 2, .06, .05, TRIM, .01)
        if r: [window(k, x, y, .02, .34, .6, "glow", i, TRIM) for i, (x, y) in enumerate(((-.45, .5), (.45, .5), (-.45, 1.46), (.45, 1.46)))]
    around(k, W, D, wall); a = math.atan2(1.15, W / 2 + .1); L = math.hypot(1.15, W / 2 + .1) + .12
    k.prism([(-W / 2, 2.2), (W / 2, 2.2), (0, 3.3)], -D / 2, D / 2, c)
    k.push(0, 0, D / 2)
    for i in range(9):
        for j in range(12):
            y = 2.24 + i * .115; w = (3.3 - y) / 1.1 * W / 2 - .06; x = -W / 2 + .08 + (j + (i % 2) * .5) * .18
            if abs(x) < w: k.lathe(x, y + .06, .0, [(0, .02), (.075, .018), (.08, .0)], jit("#a878b3", .12), 10, rx=math.pi / 2)
    window(k, 0, 2.42, .03, .34, .42, "glow", 3, TRIM)
    for sg in (-1, 1): k.box(sg * (W / 4 + .05), 2.69, .06, L, .1, .06, TRIM, .015, rz=-sg * a); 
    for i in range(5): k.box(-.24 + i * .12, 3.02 - abs(i - 2) * .02, .07, .02, .16, .03, TRIM, .005)
    k.lathe(0, 3.32, .02, [(.05, 0), (.03, .05), (.045, .1), (.012, .16), (.006, .4), (0, .41)], TRIM, 8); k.pop()
    for sg in (-1, 1):
        with k.push(sg * (W / 2 + .1), 2.17, 0, ry=sg * math.pi / 2): shingles(k, D + .26, L, "#4b3557", a)
        with k.push(sg * (W / 4 + .07), 2.79, 0, rz=-sg * a): snow(k, 0, .02, 0, L * .9, .1, D + .1, .03)
    chimney(k, .5, 2.6, -.5, .8, "#8c4b3e"); k.pop(); z = -.28
    window(k, -.62, 1.46, z + .02, .38, .62, "glow", 0, TRIM); window(k, .0, 1.46, z + .02, .34, .62, "glow", 8, TRIM); window(k, .62, 1.46, z + .02, .38, .62, "glow", 5, TRIM)
    for x in (-.68, .66): window(k, x, .48, z + .02, .38, .6, "glow", 1, TRIM)
    doorframe(k, -.05, 0, z + .02, .48, 1.0, TRIM, transom=False)
    k.box(-.05, 1.16, z + .3, 1.0, .05, .62, TRIM, .014); snow(k, -.05, 1.21, z + .3, .95, .07, .55, .03)
    for x in (-.49, .39): k.lathe(x, 0, z + .54, [(.045, 0), (.05, .08), (.03, .12), (.035, .6), (.028, 1.06), (.05, 1.12), (.05, 1.16)], TRIM, 10); [k.box(x + sg * .07, 1.05, z + .54, .1, .02, .03, TRIM, .006, rz=sg * .75) for sg in (-1, 1)]
    k.tube([(-1.32, 0, .42), (-1.32, 1.02, .42)], .025, TRIM, 8); k.tube([(-1.34, .96, .42), (-.86, .96, .42)], .014, DARK, 6, "satin")
    for x in (-1.2, -.96): k.tube([(x, .96, .42), (x, .86, .42)], .005, DARK, 4, "satin")
    k.box(-1.08, .56, .42, .42, .3, .035, "#fdf7e8", .012); text(k, "LEGAL", -1.08, .755, .442, .105, "#54305a"); text(k, "AID · FREE", -1.08, .645, .442, .062, "#c65f4a")
    bush(k, .85, 0, .02, .2)

def rmv(k):
    c = "#dfe5ec"; W, D, o = 3.5, 2.1, "#e06a1c"; k.push(0, 0, -.28 - D / 2)
    def wall(q, r):
        bricks(k, -q, q, 0, .4, .01, "#8b939c", .2, .08); n = round(q * 2 / .5)
        for i in range(n): k.box(-q + (i + .5) * q * 2 / n, .4, 0, q * 2 / n - .01, 1.2, .05, jit(c, .02), .006)
        if r: [window(k, x, .62, .03, .55, .6, "glow", 2, "#46525e", mull=(1, 0)) for x in (-.5, .4)]
    around(k, W, D, wall); k.box(0, 1.56, .12, W + .36, .3, D + .5, o, .03); k.box(0, 1.86, .12, W + .42, .05, D + .56, TRIM, .015); k.box(0, 1.9, .1, W, .03, D, "#5d6066", .01)
    snow(k, 0, 1.92, .12, W + .1, .12, D + .25, .02); hvac(k, -.8, 1.92, -.3); hvac(k, .6, 1.92, -.4, .8); vent(k, 1.3, 1.92, 0); k.pop(); z = -.28
    for sg in (-1, 1):
        x = sg * 1.04; k.poly([(x - .6, .4, z + .035), (x + .6, .4, z + .035), (x + .6, 1.4, z + .035), (x - .6, 1.4, z + .035)], "#ffe2ac", "glow")
        for i in range(3): k.box(x - .38 + i * .38, .4, z + .045, .3, .34, .02, "#b98450", .01); k.lathe(x - .38 + i * .38, .82, z + .055, [(0, 0), (.05, .02), (.06, .09), (0, .14)], "#5b6b7c", 8); k.box(x - .38 + i * .38, 1.12, z + .05, .2, .1, .012, o if i == 1 else "#26303c", .006)
        k.poly([(x - .6, .4, z + .075), (x + .6, .4, z + .075), (x + .6, 1.4, z + .075), (x - .6, 1.4, z + .075)], "#ffffff", "glass")
        for i in range(4): k.box(x - .6 + i * .4, .38, z + .075, .03, 1.04, .05, "#46525e", .006, "satin")
        for y in (.38, 1.4): k.box(x, y, z + .075, 1.24, .03, .06, "#46525e", .006, "satin")
    doorframe(k, 0, 0, z + .02, .6, 1.02, "#46525e", transom=False, light=False); text(k, "REGISTRY OF MOTOR VEHICLES", 0, 1.71, z + .39, .165, "#ffffff")
    for x, q in ((-1.62, .55), (-1.3, .72), (1.45, .6), (1.75, .75)):
        k.box(x, 0, q, .17, .018, .17, "#e8590c", .008); k.lathe(x, .018, q, [(.062, 0), (.046, .09)], "#f2660f", 12); k.lathe(x, .108, q, [(.046, 0), (.036, .05)], "#ffffff", 12); k.lathe(x, .158, q, [(.036, 0), (.014, .11), (0, .115)], "#f2660f", 12)
    for i in range(4): k.lathe(.55 + i * .22, 0, .3, [(.06, 0), (.06, .012), (.012, .02), (.012, .38), (.02, .4), (0, .41)], METAL, 8, "satin")
    k.tube([(.55 + i * .022, .35 - .05 * math.sin(i / 30 * 3 * math.pi) ** 2, .3) for i in range(31)], .012, "#2f5fb0", 5)

def work(k):
    c = "#b9683f"; W, D = 3.4, 2.4; k.push(0, 0, -.32 - D / 2)
    def wall(q, r):
        bricks(k, -q, q, .16, 2.05, 0, c, .18, .07); k.box(0, 0, .0, q * 2 + .06, .16, .08, "#8f8a80", .015)
        for x in np.linspace(-q + .09, q - .09, 4 if q > 1.5 else 3): bricks(k, x - .09, x + .09, .16, 1.95, .05, shade(c, -.08), .18, .07)
        k.box(0, 1.95, .04, q * 2 + .1, .1, .1, "#d9cbb3", .015)
        if r: [window(k, x, .7, .02, .55, .85, "glow", 3, "#39444f", mull=(2, 3)) for x in (-.56, .56)]
    around(k, W, D, wall)
    for i in range(3):  # saw-tooth roof with north lights
        x0 = -W / 2 + i * W / 3; w = W / 3; k.prism([(x0, 2.05), (x0 + w, 2.05), (x0 + .06, 2.72)], -D / 2, D / 2, "#6e5a4b")
        L = math.hypot(w, .67); a = math.atan2(.67, w)
        with k.push(x0 + w / 2 + .03, 2.4, 0, rz=-a):
            for j in range(13): k.box(0, .0, -D / 2 + .1 + j * .185, L + .08, .025, .17, jit("#66717d", .06), .008, "satin")
            snow(k, .02, .03, 0, L * .86, .1, D - .1, .02)
        with k.push(x0 + .05, 2.05, 0, ry=-math.pi / 2):
            for j in range(4): window(k, -.88 + j * .59, .08, .0, .5, .48, "glow", 3, "#39444f", False, (2, 1))
    with k.push(1.15, 1.9, -.72):  # tall chimney
        k.lathe(0, 0, 0, [(.27, 0), (.2, 2.1), (.2, 2.1), (.25, 2.14), (.25, 2.24), (.2, 2.26), (.15, 2.26), (.15, 2.1)], "#a04f38", 18)
        for i in range(14): k.lathe(0, .05 + i * .145, 0, [(.268 - i * .0048, 0), (.272 - i * .0048, .01), (.266 - i * .0048, .02)], "#7f3c2b", 18)
        k.lathe(0, 1.55, 0, [(.218, 0), (.22, .16), (.216, .16)], TRIM, 18)
    k.pop(); z = -.32
    for x in (-1.05, 1.05): window(k, x, .5, z + .08, .74, .95, "glow", 3, "#39444f", mull=(3, 3)); k.box(x, 1.5, z + .06, .95, .1, .06, "#d9cbb3", .012)
    doorframe(k, 0, 0, z + .06, .6, 1.02, "#39444f", transom=False, light=False)
    k.box(0, 1.46, z + .12, 1.0, .34, .05, "#26303c", .02); text(k, "BREAD CO.", 0, 1.635, z + .15, .17, "#ffd98a", "lampsoft")
    for sg in (-1, 1): k.tube([(sg * .3, 1.95, z + .06), (sg * .3, 2.0, z + .28), (sg * .3, 1.9, z + .34)], .01, DARK, 6, "satin"); k.lathe(sg * .3, 1.84, z + .34, [(.02, .07), (.03, .05), (.075, 0)], "#2f6a45", 12, "satin")
    with k.push(-1.35, 0, .32, ry=.15):  # pallet with flour sacks
        for i in range(5): k.box(-.2 + i * .1, .06, 0, .08, .015, .42, jit("#b58a58", .1), .003)
        for q in (-.17, 0, .17): k.box(0, 0, q, .48, .06, .05, "#94703f", .004)
        for i, (x, y, q) in enumerate(((-.1, .075, -.08), (.12, .075, -.06), (0, .075, .12), (.0, .185, .0))): k.ball(x, y + .055, q, .13, jit("#eee3cc", .05), .06, .09, 12, 8, lump=.1)
    for i in range(3):
        with k.push(1.5, i * .1, .28, ry=.1 * i):
            k.box(0, 0, 0, .36, .09, .3, jit("#3f79b8", .05), .012)
            if i == 2: [k.ball(-.1 + j % 3 * .1, .1, -.06 + j // 3 * .12, .055, jit("#c98239", .1), .035, .045, 9, 6) for j in range(6)]
    k.box(.62, 0, .16, .0001, .0001, .0001, c, 0)
