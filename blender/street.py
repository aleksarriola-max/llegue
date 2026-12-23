"""Streets, props, vehicles and trees."""
from kit import *

SPOT = dict(home=(-9.4, 3), market=(-4.6, 3), legal=(-.6, 3), rmv=(3.4, 3), work=(8, 3), school=(-8.2, -5), health=(-2.6, -5), bank=(2.2, -5), gov=(7.6, -5))
X0, X1, Z0, Z1 = -12, 11.4, -8.2, 8.3
FRONT, BACK = (4.15, 6.45), (-3.95, -2.0)  # the two roads
LEAVES, TUFTS = [], []

def ground(k):
    def dirt(u, v): 
        n = math.sin(u * 40) * math.cos(v * 31) + math.sin(u * 97 + v * 60) * .5; return shade("#6f9a45", -.12 + n * .07)
    nx, nz = 150, 106
    k.sheet(lambda u, v: (X0 + (X1 - X0) * u, -.012 + .01 * math.sin(u * 60) * math.sin(v * 44), Z0 + (Z1 - Z0) * v), nx, nz, lambda u, v: dirt(u, v), "grass", up=True)
    # cutaway: turf, soil with stones, bedrock and a water main
    for (ax, az, bx, bz) in ((X0, Z1, X1, Z1), (X0, Z0, X0, Z1), (X1, Z1, X1, Z0)):
        L = math.hypot(bx - ax, bz - az); a = -math.atan2(bz - az, bx - ax)
        with k.push((ax + bx) / 2, 0, (az + bz) / 2, ry=a):
            ph = rnd.random() * 9; edge = lambda x, j: -.2 - j * .38 + .06 * math.sin(x * 2.1 + ph + j) + .035 * math.sin(x * 5.7 + j * 2)
            bands = ["#79a64c", "#8a5f3d", "#74492d", "#5b4a42"]
            for j, col in enumerate(bands):
                top = (lambda x: -.0) if j == 0 else (lambda x, j=j: edge(x, j - 1)); bot = (lambda x: -1.55) if j == 3 else (lambda x, j=j: edge(x, j))
                k.sheet(lambda u, v, top=top, bot=bot: (-L / 2 + L * u, bot(-L / 2 + L * u) * (1 - v) + top(-L / 2 + L * u) * v, .0 + .02 * math.sin(v * 3.1) + (.03 if j == 0 else 0)), int(L / .16), 3, lambda u, v, col=col: shade(col, -.12 * (1 - v) + rnd.uniform(-.05, .05)), "matte")
            for i in range(int(L * 5)):
                x, y = rnd.uniform(-L / 2 + .1, L / 2 - .1), rnd.uniform(-1.45, -.32); r = rnd.uniform(.03, .1); k.ball(x, y, .0, r, jit(rnd.choice(["#a3968a", "#8b7d70", "#6f645c"]), .15), r * .7, r * .6, 7, 5, lump=.2)
            if az == bz:
                k.tube([(-L / 2 + .3, -.82, .03), (L / 2 - .3, -.82, .03)], .085, "#3f7fae", 12, "satin")
                for i in range(9): k.cyl(-L / 2 + 1 + i * L / 9.4, -.82, .03, .115, .1, "#336a93", seg=12, mat="satin", rz=math.pi / 2)
    k.box((X0 + X1) / 2, -1.72, (Z0 + Z1) / 2, X1 - X0 + .16, .2, Z1 - Z0 + .16, "#3a4654", .05)

def road(k, z0, z1):
    f = lambda u, v: shade("#4a515b", (-.12 if .16 < v < .3 or .36 < v < .5 or .56 < v < .68 or .74 < v < .86 else .1) + rnd.uniform(-.05, .05))
    k.sheet(lambda u, v: (X0 + (X1 - X0) * u, .012 + .018 * math.sin(v * math.pi), z0 + (z1 - z0) * v), 190, 18, f, "asphalt", up=True); zc = (z0 + z1) / 2
    for i in range(27): k.box(X0 + .6 + i * .87, .03, zc, .46, .006, .05, "#f2c94c", .002)
    for z in (z0 + .1, z1 - .1): k.box((X0 + X1) / 2, .016, z, X1 - X0, .006, .03, "#e9ebee", .002)
def slabs(k, x0, x1, z0, z1, c="#c9c2b4", s=.52):
    nx, nz = round((x1 - x0) / s), max(1, round((z1 - z0) / s)); w, d = (x1 - x0) / nx, (z1 - z0) / nz
    for i in range(nx):
        for j in range(nz): k.box(x0 + (i + .5) * w, 0, z0 + (j + .5) * d, w - .012, .075 + rnd.uniform(-.004, .004), d - .012, jit(c, .05), .01)
def curb(k, z, gaps=()):
    x = X0
    while x < X1 - .1:
        if not any(a < x + .4 < b for a, b in gaps): k.box(x + .4, 0, z, .79, .1, .1, jit("#a9a69e", .05), .018)
        x += .8
def crosswalk(k, x, z0, z1):
    for i in range(int((z1 - z0) / .22)): k.box(x, .028, z0 + .12 + i * .22, .7, .007, .12, "#f4f5f7", .002)
def bank(k, x0, x1, z, w=.34, h=.2):
    """Plowed snow along the curb."""
    L = x1 - x0; ph = rnd.random() * 9
    def f(u, v):
        x = x0 + L * u; e = min(1, u * L / .3, (1 - u) * L / .3); H = h * (.75 + .3 * math.sin(x * 3.3 + ph) + .18 * math.sin(x * 8.1 + ph)) * max(0, e) ** .5; a = v * math.pi
        return (x, .03 + max(.0, math.sin(a)) ** .8 * H, z - math.cos(a) * w * (.42 + .1 * math.sin(x * 4 + ph)) * max(.15, e))
    k.sheet(lambda u, v: f(1 - u, v), max(8, int(L / .13)), 8, "#ffffff", "snow")

def lamp(k, x, z):
    k.lathe(x, .07, z, [(.075, 0), (.075, .05), (.05, .09), (.045, .2), (.03, .23), (.024, .3), (.02, 1.55), (.035, 1.6)], DARK, 12, "satin"); k.tube([(x, 1.62, z), (x, 1.78, z), (x, 1.84, z + .1), (x, 1.82, z + .22)], .015, DARK, 7, "satin")
    k.lathe(x, 1.68, z + .22, [(.115, .0), (.1, .05), (.03, .1), (.02, .14)], DARK, 14, "satin"); k.ball(x, 1.675, z + .22, .06, "#fff0c4", .05, seg=10, rings=6, mat="lamp"); snow(k, x, 1.79, z + .22, .1, .04, .1, 0)
    k.box(x + .13, 1.2, z, .2, .34, .008, "#c4452f", .003); k.tube([(x, 1.55, z), (x + .24, 1.55, z)], .008, DARK, 5, "satin")
def bench(k, x, z, ry=0):
    with k.push(x, .07, z, ry=ry):
        for i in range(3): k.box(0, .2, -.07 + i * .075, .8, .025, .062, jit(WOOD, .1), .008)
        for i in range(3): k.box(0, .27 + i * .075, -.13 - i * .014, .8, .06, .022, jit(WOOD, .1), .008, rx=-.16)
        for s in (-1, 1): k.tube([(s * .33, 0, .1), (s * .33, .19, .08), (s * .33, .2, -.1), (s * .33, .48, -.17)], .014, DARK, 6, "satin"); k.tube([(s * .33, 0, -.14), (s * .33, .2, -.09)], .014, DARK, 6, "satin")
        snow(k, 0, .225, 0, .74, .055, .2, 0)
def hydrant(k, x, z):
    c = "#d23b2a"; k.lathe(x, .07, z, [(.08, 0), (.08, .025), (.05, .035), (.05, .035), (.052, .2), (.068, .21), (.068, .235), (.05, .25), (.04, .29), (.015, .31), (.015, .33), (0, .33)], c, 14, "satin")
    for r in (0, math.pi / 2, -math.pi / 2):
        with k.push(x, .22, z, ry=r): k.lathe(0, 0, .04, [(.03, 0), (.03, .04), (.036, .04), (.036, .055), (0, .055)], "#f0c23a", 10, "satin", rx=math.pi / 2)
def mailbox(k, x, z, ry=0):
    with k.push(x, .07, z, ry=ry):
        for a in (-1, 1): [k.box(a * .09, 0, b * .08, .022, .1, .022, DARK, .004) for b in (-1, 1)]
        k.box(0, .09, 0, .25, .28, .23, "#2b5da8", .015, "satin"); k.sheet(lambda u, v: (-.125 + .25 * v, .37 + .1 * math.sin(u * math.pi), -.115 * math.cos(u * math.pi)), 10, 2, "#2b5da8", "satin", up=True); k.prism([(math.cos(t) * .115, .37 + math.sin(t) * .1) for t in np.linspace(0, math.pi, 10)], -.001, .0, "#2b5da8")
        for s in (-1, 1): k.poly([(s * .125, .37 + math.sin(t) * .1, -math.cos(t) * .115 * s) for t in np.linspace(0, math.pi, 10)], "#2b5da8", "satin", two=True)
        k.box(0, .33, .118, .19, .06, .008, "#1f467f", .003, "satin"); k.box(0, .18, .118, .15, .08, .004, "#f4f5f7", .002); snow(k, 0, .465, 0, .2, .05, .14, 0)
def bins(k, x, z, ry=0):
    with k.push(x, .02, z, ry=ry):
        for i, c in enumerate(("#3b4654", "#2f7f4f")):
            q = i * .27; k.lathe(q, .02, 0, [(.0, 0), (.13, 0), (.13, 0), (.165, .4), (.175, .4), (.175, .42)], c, 4, ry=math.pi / 4); k.box(q, .43, -.0, .27, .035, .27, shade(c, -.1), .014, rx=-.06); k.box(q, .4, .14, .16, .03, .03, c, .008); [k.cyl(q + s * .1, .03, -.13, .035, .02, "#1c232b", seg=10, rz=math.pi / 2) for s in (-1, 1)]; snow(k, q, .455, 0, .22, .06, .22, 0)
def pole(k, x, z, h=3.5):
    k.tube([(x, 0, z), (x + .01, h * .5, z), (x, h, z)], .055, "#6b4c36", 9, r2=.04)
    for y in (h - .2, h - .48):
        k.box(x, y, z + .05, .9 if y > h - .3 else .6, .05, .05, "#6b4c36", .008)
        for s in (-.4, -.2, .2, .4): k.lathe(x + s * (1 if y > h - .3 else .62), y + .05, z + .05, [(.02, 0), (.026, .02), (.014, .035), (.02, .05), (0, .06)], "#5d8f8a", 7, "satin")
    k.lathe(x + .15, h - 1.0, z + .02, [(0, 0), (.095, 0), (.1, .02), (.1, .27), (.08, .3), (0, .31)], "#8d97a3", 12, "satin")
def wire(k, a, b, sag=.3): k.tube([(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * math.sin(t * math.pi), a[2] + (b[2] - a[2]) * t) for t in np.linspace(0, 1, 13)], .0075, "#20262e", 4, "satin", cap=False)
def meter(k, x, z): k.tube([(x, .07, z), (x, .52, z)], .014, METAL, 7, "satin"); k.box(x, .5, z, .09, .13, .06, "#4a5663", .022, "satin"); k.ball(x, .63, z, .045, "#4a5663", .04, .03, 10, 6, mat="satin"); k.box(x, .57, z + .031, .05, .04, .004, "#bfe3c6", .001)
def stop(k, x, z):
    k.tube([(x, .05, z), (x, 1.35, z)], .016, METAL, 7, "satin"); O = [(x + .19 * math.cos(t), 1.22 + .19 * math.sin(t)) for t in np.arange(8) * math.pi / 4 + math.pi / 8]; k.prism(O, z + .018, z + .03, "#ffffff"); k.prism([(x + (a - x) * .92, 1.22 + (b - 1.22) * .92) for a, b in O], z + .02, z + .034, "#c9302c"); text(k, "STOP", x, 1.22, z + .036, .115, "#ffffff", depth=.004)
def bike(k, x, z, ry, c):
    with k.push(x, .07, z, ry=ry):
        for q in (-.21, .21):
            k.tube([(q + .135 * math.cos(t), .14 + .135 * math.sin(t), 0) for t in np.linspace(0, 2 * math.pi, 21)], .011, "#20262e", 6, cap=False)
            for i in range(8): t = i * math.pi / 8; k.tube([(q + .13 * math.cos(t), .14 + .13 * math.sin(t), 0), (q - .13 * math.cos(t), .14 - .13 * math.sin(t), 0)], .0018, METAL, 3, "satin", cap=False)
        P = dict(r=(-.21, .14), b=(-.03, .14), s=(-.09, .36), h=(.13, .37), f=(.21, .14))
        for a, b in ("rb", "bs", "sh", "hb", "rs", "hf"): k.tube([(*P[a], 0), (*P[b], 0)], .011, c, 6, "satin")
        k.tube([(-.09, .36, 0), (-.1, .42, 0)], .008, METAL, 5, "satin"); k.ball(-.1, .43, 0, .06, "#20262e", .016, .03, 8, 5); k.tube([(.13, .37, 0), (.12, .44, 0), (.13, .45, .1)], .009, DARK, 5, "satin"); k.tube([(.12, .44, 0), (.13, .45, -.1)], .009, DARK, 5, "satin")
def wheel(k, x, y, z, r=.17, w=.11):
    s = 1 if z > 0 else -1
    with k.push(x, y, z, ry=0 if s > 0 else math.pi):
        k.lathe(0, 0, -w / 2, [(r * .6, 0), (r * .93, .0), (r, .02), (r, w - .02), (r * .93, w), (r * .62, w)], "#1d2228", 20, "rubber", rx=math.pi / 2); k.lathe(0, 0, w / 2 - .02, [(0, .02), (r * .2, .02), (r * .28, .006), (r * .6, .008), (r * .64, .018)], "#c5ccd4", 20, "satin", rx=math.pi / 2)
        for i in range(5): t = i * 2 * math.pi / 5; k.box(math.cos(t) * r * .4, math.sin(t) * r * .4 - .012, w / 2 - .002, r * .5, .024, .012, "#aab2bb", .004, "satin", rz=t)
def car(k, c, kind=0):
    """A small sedan or wagon, nose toward +x."""
    L, W = 1.72, .74; N = 34; M = 22
    hood = lambda t: .36 + .1 * math.sin(min(1, t / .12) * math.pi / 2) - (.07 * max(0, (t - .72) / .28) ** 1.6)
    def body(u, v):
        x = -L / 2 + L * u; top = hood(u); w = W / 2 * (1 - .16 * abs(u * 2 - 1) ** 3.2); end = min(1, min(u, 1 - u) / .045) ** .45; a = v * 2 * math.pi; n = 3.4
        cx, sx = math.cos(a), math.sin(a); r = (abs(cx) ** n + abs(sx) ** n) ** (-1 / n); h = (top - .1) / 2
        return (x, .1 + h + sx * r * h * (.62 + .38 * end), cx * r * w * (.8 + .2 * end))
    k.sheet(body, N, M, c, "paint"); 
    for u in (0, 1): k.poly([body(u, v)[0:3] for v in (np.linspace(1, 0, 22, endpoint=False) if u else np.linspace(0, 1, 22, endpoint=False))], shade(c, -.05), "paint")
    a0, a1, b0, b1 = (.12, .78, .24, .6) if kind == 0 else (.03, .76, .1, .6); H0, H1 = .43, .74
    def cab(u, v, g=0):
        t = v; x = -L / 2 + L * ((a0 * (1 - t) + b0 * t) * (1 - u) + (a1 * (1 - t) + b1 * t) * u); return x, H0 + (H1 - H0) * t, W / 2 * (.9 - .16 * t) + g
    for s in (-1, 1):
        q = [cab(0, 0), cab(1, 0), cab(1, 1), cab(0, 1)]; k.poly([(x, y, s * z) for x, y, z in (q if s > 0 else q[::-1])], shade(c, .05), "paint")
        for u0, u1 in ((.09, .46), (.52, .9)):
            q = [cab(u0 + .02, .12, .006), cab(u1 + (.03 if u1 > .8 else 0), .12, .006), cab(u1 - .02, .86, .006), cab(u0 + .02, .86, .006)]; k.poly([(x, y, s * z) for x, y, z in (q if s > 0 else q[::-1])], "#1d2a36", "window")
    f = lambda u, g=0: [(cab(u, t)[0] + g, cab(u, t)[1], sg * cab(u, t)[2]) for t, sg in ((0, 1), (0, -1), (1, -1), (1, 1))]
    k.poly(f(1), shade(c, .05), "paint"); k.poly(f(0)[::-1], shade(c, .05), "paint")
    for u, g in ((1, .008), (0, -.008)): 
        q = [(cab(u, t)[0] + g, cab(u, t)[1] + (.004), sg * (cab(u, t)[2] - .05)) for t, sg in ((.1, 1), (.1, -1), (.9, -1), (.9, 1))]; k.poly(q if u else q[::-1], "#1d2a36", "window")
    x0, x1 = cab(0, 1)[0], cab(1, 1)[0]; k.box((x0 + x1) / 2, H1 - .02, 0, x1 - x0 + .04, .045, cab(0, 1)[2] * 2 + .02, c, .02, "paint"); snow(k, (x0 + x1) / 2, H1 + .015, 0, (x1 - x0) * .92, .08, .46, 0); snow(k, .6, .455, 0, .4, .04, .5, 0)
    for x in (-.52, .53):
        for s in (-1, 1): k.lathe(x, .175, s * .3, [(.0, .0), (.205, 0), (.205, .06)], "#12161b", 20, rx=s * math.pi / 2); wheel(k, x, .175, s * .325)
    for s in (-1, 1):
        k.ball(L / 2 - .035, .33, s * .25, .05, "#fff6da", .045, .075, 10, 6, mat="lamp"); k.box(-L / 2 + .02, .3, s * .25, .04, .07, .12, "#c4281c", .012, "lampsoft"); k.box(.3, .47, s * .4, .06, .055, .07, c, .018, "paint"); [k.box(x, .4, s * .368, .1, .016, .016, "#dfe4e9", .005, "satin") for x in (-.28, .1)]; k.box(0, .13, s * .345, .8, .05, .03, "#20262e", .01)
    for x in (L / 2 - .01, -L / 2 + .01): k.box(x, .15, 0, .06, .085, .62, "#2b333c", .025); k.box(x + math.copysign(.03, x), .2, 0, .012, .06, .16, "#f4f5f7", .003)
    k.box(L / 2 - .01, .28, 0, .03, .07, .26, "#20262e", .01)
def bus(k):
    c = "#f5b31c"; L, W = 2.9, .86; k.box(-.18, .2, 0, L - .5, .92, W, c, .07, "paint"); k.box(1.2, .2, 0, .62, .48, W * .9, c, .08, "paint"); k.box(-.18, 1.09, 0, L - .6, .06, W - .14, "#f7f4ea", .03, "paint"); snow(k, -.18, 1.14, 0, L - .7, .1, W - .16, 0)
    for s in (-1, 1):
        for y in (.42, .6): k.box(-.18, y, s * W / 2, L - .54, .022, .014, "#20262e", .004)
        for i in range(7): k.box(-1.25 + i * .31, .7, s * W / 2 - s * .002, .25, .27, .02, "#22303f", .02, "window")
        text(k, "SCHOOL BUS", -.2, .51, s * (W / 2 + .004), .1, "#20262e", depth=.004, ry=0 if s > 0 else math.pi)
        for x in (-.95, 1.05): k.lathe(x, .2, s * .34, [(0, 0), (.24, 0), (.24, .08)], "#12161b", 20, rx=s * math.pi / 2); wheel(k, x, .2, s * .38, .2, .13)
        k.ball(1.5, .42, s * .3, .055, "#fff6da", seg=10, rings=6, mat="lamp"); k.tube([(1.05, .72, s * .4), (1.3, .86, s * .5)], .01, DARK, 5, "satin"); k.box(1.31, .82, s * .5, .02, .13, .08, DARK, .008)
        k.ball(-.18 + 1.2, 1.06, s * .3, .04, "#ff8a2a", seg=8, rings=5, mat="lampsoft")
    k.box(1.02, .68, 0, .03, .34, W - .16, "#22303f", .03, "window", rz=.08); k.box(1.5, .28, 0, .03, .22, .46, "#20262e", .02); k.box(1.52, .16, 0, .07, .1, W, "#20262e", .03)
def snowman(k, x, z):
    for y, r in ((.17, .2), (.42, .145), (.62, .105)): k.ball(x, y, z, r, "#ffffff", r * .93, seg=16, rings=11, mat="snow", lump=.03)
    k.lathe(x, .625, z + .09, [(.022, 0), (.0, .13)], "#e8742c", 8, "snowprop", rx=math.pi / 2 + .05)
    for a, b in ((-.035, .655), (.035, .655)): k.ball(x + a, b, z + .093, .012, "#20262e", seg=6, rings=5, mat="snowprop")
    for i in range(3): k.ball(x, .36 + i * .06, z + .138 - abs(i - 1) * .006, .013, "#20262e", seg=6, rings=5, mat="snowprop")
    k.lathe(x, .705, z, [(.13, 0), (.13, .015), (.075, .02), (.075, .02), (.07, .14), (0, .145)], "#26303c", 14, "snowprop"); k.lathe(x, .53, z, [(.1, 0), (.125, .02), (.12, .05), (.09, .06)], "#d23b2a", 14, "snowprop")
    for s in (-1, 1): k.tube([(x + s * .12, .45, z), (x + s * .3, .56, z + .02), (x + s * .36, .64, z)], .009, "#6b4c36", 5, "snowprop")
def fence(k, x0, z0, x1, z1, c=TRIM, h=.42):
    L = math.hypot(x1 - x0, z1 - z0); n = int(L / .095)
    with k.push((x0 + x1) / 2, 0, (z0 + z1) / 2, ry=-math.atan2(z1 - z0, x1 - x0)):
        for y in (.12, .3): k.box(0, y, -.018, L, .035, .02, c, .006)
        for i in range(n + 1):
            q = -L / 2 + i * L / n; k.prism([(q - .032, .02), (q + .032, .02), (q + .032, h - .04), (q, h), (q - .032, h - .04)], -.008, .008, jit(c, .04))
def laundry(k, x0, x1, z):
    for x in (x0, x1): k.tube([(x, 0, z), (x, .95, z)], .02, "#8d97a3", 7, "satin"); k.tube([(x, .92, z - .16), (x, .92, z + .16)], .014, "#8d97a3", 6, "satin")
    y = lambda x: .92 - .05 * math.sin((x - x0) / (x1 - x0) * math.pi); k.tube([(x, y(x), z) for x in np.linspace(x0, x1, 9)], .004, "#f4f5f7", 4)
    for i, (c, w, h) in enumerate((("#d9483b", .22, .3), ("#ffb81c", .16, .24), ("#4d7fd6", .3, .36), ("#f6f1e4", .22, .28), ("#3fa66b", .14, .2))):
        a = x0 + .22 + i * .3; k.sheet(lambda u, v, a=a, w=w, h=h: (a + (u - .5) * w * (1 - .12 * v), y(a) - h * v, z + .03 * math.sin(u * 7 + i) * v), 8, 6, c, two=True)
def shelter(k, x, z):
    with k.push(x, .07, z, ry=math.pi):
        for a in (-.6, .6): [k.box(a, 0, b, .035, 1.05, .035, "#46525e", .008, "satin") for b in (-.2, .2)]
        k.box(0, 1.05, .02, 1.4, .05, .62, "#46525e", .018, "satin"); k.poly([(-.58, .12, -.2), (.58, .12, -.2), (.58, 1.0, -.2), (-.58, 1.0, -.2)], "#ffffff", "glass", two=True); k.box(0, .24, -.1, .95, .03, .17, WOOD, .01); snow(k, 0, 1.1, .02, 1.3, .09, .54, .03)
        for a in (-.35, .35): k.box(a, 0, -.1, .03, .25, .12, "#46525e", .006, "satin")
def tree(k, x, z, s=1, kind=0, seed=0):
    r = random.Random(seed); tips = []
    k.lathe(x, -.02, z, [(.2 * s, 0), (.13 * s, .04), (.1 * s, .12)], "#5f4636", 9)
    def grow(p, d, L, rad, lvl):
        pts = [p]; q = p.copy(); dd = d.copy()
        for i in range(4): dd = dd + np.array([r.uniform(-.16, .16), .05, r.uniform(-.16, .16)]); dd /= np.linalg.norm(dd); q = q + dd * L / 4; pts.append(q)
        k.tube(pts, rad, jit("#6a4e3b", .08), max(4, 8 - lvl * 2), r2=rad * .62, cap=False)
        if lvl >= 2: tips.extend([pts[2], pts[3], pts[4]])
        if lvl == 3: return
        n = 3 if lvl else 4
        for i in range(n):
            a = i * 2 * math.pi / n + r.random() * 1.2; sp = .75 if lvl else .62; nd = dd * (1 - sp * .45) + np.array([math.cos(a) * sp, .18, math.sin(a) * sp]); nd /= np.linalg.norm(nd); grow(pts[4] if i or lvl else pts[3], nd, L * r.uniform(.62, .78), rad * .58, lvl + 1)
    grow(np.array([x, 0, z], float), np.array([0, 1., 0]), .95 * s, .1 * s, 0)
    for t in tips: LEAVES.append([round(float(v), 3) for v in t] + [round(s * r.uniform(.8, 1.2), 2), kind])
def evergreen(k, x, z, s=1):
    k.cyl(x, 0, z, .07 * s, .3 * s, "#5f4636", seg=8)
    for i in range(6):
        y = (.22 + i * .27) * s; R = (.56 - i * .083) * s
        k.sheet(lambda u, v, y=y, R=R: (x + math.cos(u * 2 * math.pi) * R * v * (1 + .1 * (round(u * 26) % 2)), y + (.42 * s) * (1 - v) - .06 * s * v * (round(u * 26) % 2), z + math.sin(u * 2 * math.pi) * R * v * (1 + .1 * (round(u * 26) % 2))), 26, 3, lambda u, v: shade("#2f6048", -.25 * (1 - v)), "matte", two=False)
        k.sheet(lambda u, v, y=y, R=R: (x + math.cos(u * 2 * math.pi) * R * v * .9, y + .02 + (.42 * s) * (1 - v), z + math.sin(u * 2 * math.pi) * R * v * .9), 16, 3, "#ffffff", "snow")

def town(k):
    import buildings as B
    for n, (x, z) in SPOT.items(): k.push(x, .07, z); getattr(B, n)(k); k.pop()
    ground(k); road(k, *FRONT); road(k, *BACK)
    slabs(k, X0, X1, 2.62, FRONT[0] - .1); slabs(k, X0, X1, BACK[0] - 1.35, BACK[0] - .1); slabs(k, X0, X1, FRONT[1] + .1, FRONT[1] + .62); slabs(k, -7.55, -6.45, BACK[1] + .1, 2.6, "#b9a98f", .37)
    for z in (FRONT[0] - .05, FRONT[1] + .05, BACK[0] - .05, BACK[1] + .05): curb(k, z)
    crosswalk(k, -7, *FRONT); crosswalk(k, -7, *BACK); crosswalk(k, 5.9, *FRONT)
    for x, z in ((-3, 5.9), (6.6, 4.7), (1.5, -3.4)): k.lathe(x, .03, z, [(0, .006), (.13, .006), (.13, .006), (.15, 0)], "#39414b", 18, "satin"); [k.box(x, .036, z - .08 + i * .04, .16, .004, .012, "#59626c", .001, "satin") for i in range(5)]
    for x in (-11.2, -6.1, -2.4, 1.2, 5.8, 10.4): lamp(k, x, 3.86)
    for x in (-11, -5.3, -.1, 5, 10.6): lamp(k, x, -4.25)
    bench(k, -2.8, 6.85, math.pi); bench(k, 1.4, 6.85, math.pi); bench(k, -.25, -4.7); hydrant(k, -7.75, 3.86); hydrant(k, 4.6, -4.25); mailbox(k, 6.55, 3.72); mailbox(k, -5.1, -4.6)
    for x in (-3.6, -1.7, 1.6, 2.9): meter(k, x, 3.93)
    stop(k, -6.2, 6.7); stop(k, -7.8, -4.3); shelter(k, 7.6, 6.85); bike(k, .75, 3.35, .12, "#d9483b"); bike(k, 4.95, -4.75, -.1, "#2f8a93"); bike(k, -10.75, 3.05, .5, "#ffb81c")
    pole(k, -11.7, -1.4); pole(k, -3.1, -1.4); pole(k, 5.6, -1.4); pole(k, 11.1, -1.4)
    P = [-11.7, -3.1, 5.6, 11.1]
    for a, b in zip(P, P[1:]):
        for q in (-.4, -.2, .2, .4): wire(k, (a + q, 3.41, -1.35), (b + q, 3.41, -1.35), .34)
        wire(k, (a, 3.1, -1.35), (b, 3.1, -1.35), .4)
    for a, x, y, z in ((-11.7, -9.6, 3.6, .1), (-3.1, -4.4, 2.8, .7), (5.6, 4.4, 2.0, .7), (-3.1, -.6, 2.6, .9)): wire(k, (a, 3.0, -1.35), (x, y, z), .16)
    fence(k, -11.8, -.35, -11.8, 2.4); fence(k, -11.8, -.4, -7.75, -.4); fence(k, -1.9, -.25, 1.2, -.25, "#8a6a4a"); fence(k, -11.8, 7.95, 11.2, 7.95, "#6b4c36", .34); laundry(k, -11.4, -9.7, -.95); bins(k, -6.1, -.1, math.pi); bins(k, 5.7, .1, math.pi); bins(k, 1.5, .35, math.pi)
    for x, z, ry, c, kind in ((-4.6, 4.52, 0, "#d9483b", 0), (2.6, 4.52, 0, "#3f8f86", 1), (9.2, 6.08, math.pi, "#e9e3d3", 0), (6.6, -.75, .06, "#4d6fa8", 1), (8.9, -.75, -.05, "#c9a23f", 0), (3.2, -3.62, 0, "#8a4d8f", 0)): k.push(x, .02, z, ry=ry); car(k, c, kind); k.pop()
    k.push(-9.6, .02, -3.55); bus(k); k.pop()
    snowman(k, -11.2, 2.0); snowman(k, -4.6, 7.4)
    T = [(-11.4, 7.3, .85, 1), (-8.6, 7.35, .7, 0), (-.7, 7.4, .72, 1), (4.2, 7.35, .8, 0), (10.6, 7.3, .85, 1), (-11.55, .6, 1.15, 0), (-2.3, -.9, 1.15, 0), (1.9, -1.0, 1.2, 1), (10.4, -.7, 1.1, 0), (-11.5, -6.2, 1.2, 0), (-5.0, -6.6, 1.25, 1), (4.95, -6.7, 1.3, 0), (10.8, -6.3, 1.2, 1), (-.15, -7.0, 1.2, 0)]
    for i, (x, z, s, c) in enumerate(T): tree(k, x, z, s, c, i + 3)
    evergreen(k, -5.6, 1.0, .9); evergreen(k, 10.9, 1.4, 1.1); evergreen(k, -11.0, -7.6, 1.2); evergreen(k, 7.6, 7.5, .5)
    for z, xs in ((FRONT[0] - .16, ((-11.9, -8.1), (-5.9, -3.7), (-1.5, .1), (.9, 2.2), (6.9, 11.3))), (FRONT[1] + .18, ((-11.9, -7.8), (-5.9, -.5), (.3, 5), (6.9, 11.3))), (BACK[0] - .14, ((-7.6 - 4.2, -8.3), (-6, -.6), (.7, 4.2), (5.4, 11.3))), (BACK[1] + .2, ((-11.9, -8), (-6, 4.6), (5.4, 11.3)))): [bank(k, a, b, z) for a, b in xs]
    # snow on the lawns, thinner near walls and walked on
    def lawn(x0, x1, z0, z1, h=.07):
        ph = rnd.random() * 9
        def f(u, v):
            x, z = x0 + (x1 - x0) * u, z0 + (z1 - z0) * v; e = min(1, min(u, 1 - u) * (x1 - x0) / .16, min(v, 1 - v) * (z1 - z0) / .16); return (x, -.01 + (h * (1 + .35 * math.sin(x * 2.3 + ph) * math.cos(z * 2.7) + .12 * math.sin(x * 7 + z * 5)) + .012) * max(0, e) ** .5, z)
        k.sheet(f, max(3, int((x1 - x0) / .17)), max(3, int((z1 - z0) / .17)), "#ffffff", "snow", up=True)
        for _ in range(int((x1 - x0) * (z1 - z0) * 14)): TUFTS.append([round(rnd.uniform(x0 + .05, x1 - .05), 2), round(rnd.uniform(z0 + .05, z1 - .05), 2)])
    lawn(X0, X1, FRONT[1] + .64, Z1); lawn(X0, -7.6, BACK[1] + .12, 2.6); lawn(-6.4, X1, BACK[1] + .12, 2.6); lawn(X0, X1, Z0, BACK[0] - 1.36)
