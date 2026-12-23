"""The row of doors: one freestanding door for every errand, each holding up the next. Front is +z, 1.9 tall."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

W, H, D = 1.14, 1.9, .2   # outside of the frame

def frame(k, c, w=W, top=.12, post=.1):
    """Posts, lintel and a heavy sill, so it stands on its own the way a domino does."""
    for q in (-1, 1):
        k.box(q * (w / 2 - post / 2), .05, 0, post, H - top - .05, D, c, .016)
        k.box(q * (w / 2 - post / 2), .05, 0, post + .035, .17, D + .035, shade(c, -.1), .014)
        for s in (-1, 1): k.box(q * (w / 2 - post / 2), .3, s * (D / 2 + .002), post * .42, H - top - .52, .012, shade(c, -.14), .004)
    k.box(0, H - top, 0, w, top, D, c, .016); k.box(0, H - .035, 0, w + .1, .045, D + .1, shade(c, -.06), .012); k.box(0, H - top - .012, 0, w + .03, .026, D + .04, shade(c, -.12), .008)
    k.box(0, 0, 0, w + .06, .055, D + .1, "#8f8a80", .014); k.box(0, .05, 0, w - post * 2, .022, D * .9, "#6d6258", .006)
    snow(k, 0, H + .006, 0, w + .06, .085, D + .06, .02)
def slab(k, c, w=W - .2, h=H - .2):
    k.box(0, .075, 0, w - .012, h - .01, .07, c, .01)
    for y in (.32, .95, 1.5):
        for s in (-1, 1): k.cyl(-w / 2 + .004, y, s * .037, .012, .09, "#b9933c", seg=8, mat="satin", b=.003)
    return w, h
def panel(k, x, y, w, h, c, both=True):
    for s in (-1, 1) if both else (1,):
        k.box(x, y, s * .033, w, h, .02, shade(c, -.22), .006); k.box(x, y + .028, s * .042, w - .056, h - .056, .022, shade(c, .1), .012); k.box(x, y + .062, s * .05, w - .124, h - .124, .016, shade(c, .02), .008)
def knob(k, w, y=.93, c="#e0b04a"):
    for s in (-1, 1): k.box(w / 2 - .09, y - .1, s * .042, .06, .2, .012, shade(c, -.16), .005, "satin"); k.cyl(w / 2 - .09, y, s * .046, .013, .04, c, seg=10, mat="satin", rx=s * math.pi / 2, b=.002); k.ball(w / 2 - .09, y, s * .1, .036, c, seg=16, rings=10, mat="satin"); k.cyl(w / 2 - .09, y - .07, s * .044, .008, .007, "#2a2420", seg=8, rx=s * math.pi / 2, b=.001)
def lever(k, w, y=.92, c="#c5ccd4"):
    for s in (-1, 1): k.box(w / 2 - .08, y - .09, s * .042, .055, .2, .012, shade(c, -.2), .005, "satin"); k.box(w / 2 - .12, y, s * .088, .15, .024, .022, c, .008, "satin"); k.box(w / 2 - .07, y + .002, s * .064, .022, .02, .05, c, .004, "satin")
def pane(k, x, y, w, h, c="#6f9cc0", rim=TRIM, bars=(0, 0)):
    for s in (-1, 1):
        k.box(x, y, s * .034, w, h, .012, c, .003, "glow")
        k.poly([(x + a, y + b, s * .0405) for a, b in ((-w * .3, h * .08), (-w * .12, h * .08), (w * .26, h * .92), (w * .08, h * .92))][::s], shade(c, .45), "glow")
        for q in (-1, 1): k.box(x + q * w / 2, y - .02, s * .044, .034, h + .04, .024, rim, .006); k.box(x, y + (h if q > 0 else 0) - .017, s * .044, w + .034, .034, .024, rim, .006)
        for i in range(bars[0]): k.box(x - w / 2 + w * (i + 1) / (bars[0] + 1), y, s * .044, .018, h, .018, rim, .004)
        for i in range(bars[1]): k.box(x, y + h * (i + 1) / (bars[1] + 1) - .009, s * .044, w, .018, .018, rim, .004)

def address(k):
    c = "#1f7f8f"; frame(k, "#f3ead6"); w, h = slab(k, c)
    for x in (-.22, .22): panel(k, x, .16, .36, .46, c); panel(k, x, 1.1, .36, .5, c)
    for s in (-1, 1):  # mail slot with letters waiting in it
        k.box(-.06, .77, s * .044, .46, .16, .018, "#d9a53a", .008, "satin"); k.box(-.06, .815, s * .053, .36, .07, .008, "#3a2c16", .003); k.box(-.06, .862, s * .062, .38, .045, .01, "#efc25c", .004, "satin", rx=-s * .5)
    k.box(-.13, .8, .085, .23, .1, .012, "#fbf7ec", .002, rx=.5, rz=.1); k.box(-.0, .806, .095, .2, .1, .012, "#e9ddbf", .002, rx=.35, rz=-.14); k.box(.05, .868, .127, .035, .03, .003, "#c4281c", .001, rx=.35, rz=-.14)
    text(k, "3B", 0, 1.35, .085, .2, "#f2cf75", depth=.02); k.cyl(0, 1.62, .04, .02, .02, "#e0b04a", seg=12, mat="satin", rx=math.pi / 2, b=.003); knob(k, w)
def metal(k, c, stripe):
    frame(k, "#8d98a4"); w, h = slab(k, c); lever(k, w)
    for s in (-1, 1):
        k.box(0, .09, s * .04, w * .94, .24, .012, "#b8c0c9", .004, "satin"); [k.cyl(x, .09 + y, s * .046, .009, .006, "#7b858f", seg=6, mat="satin", rx=s * math.pi / 2, b=.001) for x in (-.4, .4) for y in (.035, .205)]
        k.box(0, .4, s * .037, w - .012, .09, .006, stripe, .002)
    k.box(0, H - .085, D / 2 + .004, .5, .05, .012, "#26303c", .004); return w
def permit(k):
    """The exam: a clipboard with a test still to pass."""
    w = metal(k, "#e4e8ec", "#e8a21c"); pane(k, 0, 1.12, .62, .5, rim="#5d6975", bars=(0, 0))
    with k.push(-.12, .84, .06, rz=.07):
        k.box(0, -.25, 0, .4, .5, .016, "#8a5a34", .01); k.box(0, -.23, .011, .345, .43, .006, "#fdf9ee", .002); k.box(0, .2, .016, .13, .05, .02, "#aeb7c0", .008, "satin")
        for i in range(5): k.box(-.115, .11 - i * .07, .016, .034, .034, .004, "#2f8f4e" if i < 3 else "#c9cfd6", .001); k.box(.035, .118 - i * .07, .016, .21 - (i % 2) * .05, .015, .003, "#7d8894", .001)
def car(k, x, y, z, c, s=1.0):
    q = lambda P: [(x + a * s, y + b * s) for a, b in P]
    k.prism(q([(-.2, 0), (.2, 0), (.21, .06), (.17, .1), (-.18, .1), (-.21, .06)]), z, z + .02, c); k.prism(q([(-.12, .1), (.1, .1), (.06, .175), (-.08, .175)]), z, z + .02, c); k.prism(q([(-.095, .108), (-.012, .108), (-.012, .16), (-.07, .16)]), z + .016, z + .023, "#ffd23e"); k.prism(q([(.012, .108), (.078, .108), (.047, .16), (.012, .16)]), z + .016, z + .023, "#ffd23e")
    for a in (-.115, .115): k.cyl(x + a * s, y, z + .004, .045 * s, .024, c, seg=16, rx=math.pi / 2, b=.003); k.cyl(x + a * s, y, z + .026, .018 * s, .006, "#ffd23e", seg=12, rx=math.pi / 2, b=.001)
def license(k):
    """The road test: a yellow road sign with a car on it."""
    w = metal(k, "#23456b", "#f2c230"); r = .37
    for s in (1, -1):
        with k.push(0, 1.22, 0, ry=0 if s > 0 else math.pi):
            for q, z, c in ((r, .036, "#20242a"), (r - .022, .044, "#ffd23e"), (r - .05, .05, "#20242a"), (r - .064, .054, "#ffd23e")):
                k.prism([(0, -q), (q, 0), (0, q), (-q, 0)], z, z + .008, c)
            car(k, 0, -.075, .058, "#20242a", 1.0)
def job(k):
    """A bakery's door: glass, a striped awning and a sign that says they are open."""
    c = "#d9642a"; frame(k, "#7a3c22"); w, h = slab(k, c); pane(k, 0, .62, .66, .96, "#ffd9a0", "#fbeed6", (0, 0)); panel(k, 0, .13, .74, .36, c)
    for s in (-1, 1): k.box(w / 2 - .085, .72, s * .092, .028, .42, .028, "#e8c268", .01, "satin"); [k.box(w / 2 - .085, y, s * .066, .022, .022, .05, "#e8c268", .004, "satin") for y in (.76, 1.07)]
    n = 10; aw = W + .1
    for i in range(n):  # awning
        x0 = -aw / 2 + aw * i / n; x1 = x0 + aw / n; col = "#fff4de" if i % 2 else "#c4381f"
        k.sheet(lambda u, v, x0=x0, x1=x1: (x0 + (x1 - x0) * u, H - .13 - .2 * v - .02 * math.sin(v * 3.1), D / 2 + .24 * v), 1, 5, col, two=True); k.poly([(x0, H - .33, D / 2 + .24), (x0, H - .385, D / 2 + .24), ((x0 + x1) / 2, H - .41, D / 2 + .24), (x1, H - .385, D / 2 + .24), (x1, H - .33, D / 2 + .24)], col, two=True)
    k.tube([(-.13, 1.42, .06), (0, 1.5, .06), (.13, 1.42, .06)], .006, "#3a2c16", 6); k.cyl(0, 1.5, .045, .014, .03, "#e0b04a", seg=10, mat="satin", rx=math.pi / 2, b=.003)
    k.box(0, 1.2, .066, .42, .22, .02, "#2f6a45", .012); k.box(0, 1.215, .073, .385, .19, .012, "#fbf7ec", .006); text(k, "OPEN", 0, 1.31, .085, .125, "#2f6a45", depth=.012)
def pay(k):
    """Pay day: a safe that opens on a date."""
    c = "#2f8a5b"; frame(k, "#174d36", top=.12); w, h = slab(k, c); panel(k, 0, .13, .74, .36, c)
    for s in (1, -1):
        with k.push(0, 1.13, 0, ry=0 if s > 0 else math.pi):
            k.cyl(0, 0, .034, .4, .024, "#1d5f42", seg=40, rx=math.pi / 2, b=.006); k.cyl(0, 0, .05, .345, .028, "#d6dde2", seg=40, rx=math.pi / 2, b=.01, mat="satin"); k.cyl(0, 0, .07, .28, .02, "#aeb8c0", seg=40, rx=math.pi / 2, b=.006, mat="satin")
            for i in range(12): a = i * math.tau / 12; k.cyl(math.cos(a) * .312, math.sin(a) * .312, .076, .015, .014, "#7d8892", seg=8, rx=math.pi / 2, b=.003, mat="satin")
            for i in range(3):
                a = i * math.pi / 3 + .3; k.tube([(-math.cos(a) * .22, -math.sin(a) * .22, .13), (math.cos(a) * .22, math.sin(a) * .22, .13)], .015, "#f0c455", 9, "satin")
                for q in (-1, 1): k.ball(q * math.cos(a) * .22, q * math.sin(a) * .22, .13, .031, "#f0c455", seg=12, rings=8, mat="satin")
            k.cyl(0, 0, .08, .035, .06, "#c79a3a", seg=14, rx=math.pi / 2, b=.004, mat="satin"); k.cyl(0, 0, .13, .1, .03, "#f0c455", seg=28, rx=math.pi / 2, b=.008, mat="satin"); text(k, "$", 0, 0, .166, .15, "#6b4a10", depth=.012)
    for y in (.72, 1.12, 1.5): k.box(-w / 2 + .03, y, .05, .06, .12, .06, "#d6dde2", .012, "satin")
def home(k):
    """Theirs."""
    c = "#b3322a"; frame(k, "#fbf6ea"); w, h = slab(k, c)
    for x in (-.22, .22): panel(k, x, .16, .36, .5, c); panel(k, x, .74, .36, .3, c)
    pane(k, 0, 1.17, .7, .42, "#ffd98f", "#fbf6ea", (3, 0)); knob(k, w, .98)
    for i in range(30):  # a wreath
        a = i * math.tau / 30; r = .17 + .018 * math.sin(i * 2.7); k.ball(math.cos(a) * r, 1.13 + math.sin(a) * r, .09, .046, jit("#2f6a35", .22), seg=8, rings=6, mat="green", lump=.2)
    for i in range(7): a = i * math.tau / 7 + .4; k.ball(math.cos(a) * .165, 1.13 + math.sin(a) * .165, .137, .018, "#e2483d", seg=9, rings=7)
    for q in (-1, 1): k.tube([(0, .97, .13), (q * .05, 1.005, .14), (q * .085, .97, .135), (q * .05, .945, .14), (0, .97, .13)], .014, "#e2483d", 7); k.tube([(0, .97, .13), (q * .03, .9, .13), (q * .055, .84, .125)], .013, "#e2483d", 7)
    k.box(0, 1.65, D / 2 + .006, .24, .095, .014, "#26303c", .005); text(k, "24", 0, 1.697, D / 2 + .02, .085, "#ffe3a0", depth=.008)
    for q in (-1, 1):  # a small roof over it
        with k.push(0, H + .3, 0, rz=q * -.44):
            k.box(q * .36, -.02, 0, .76, .035, D + .34, "#5b4038", .008)
            for i in range(6): k.box(q * (.05 + i * .127), .012, 0, .14, .022, D + .36, jit("#56616e", .12), .006, rz=q * -.05)
    k.prism([(-W / 2 - .02, H), (W / 2 + .02, H), (0, H + .27)], -.1, .1, "#fbf6ea"); k.cyl(0, H + .1, .09, .06, .03, "#ffd98f", seg=20, rx=math.pi / 2, b=.004, mat="glow")
    for q in (-1, 1): k.box(q * (W / 2 - .05), 1.36, D / 2 + .03, .06, .1, .05, DARK, .008, "satin"); k.lathe(q * (W / 2 - .05), 1.3, D / 2 + .09, [(0, 0), (.036, .01), (.044, .07), (.034, .12)], "#ffe3a0", 10, "lamp"); k.cyl(q * (W / 2 - .05), 1.415, D / 2 + .09, .05, .035, DARK, .01, 10, "satin")
KIND = dict(address=address, permit=permit, license=license, job=job, pay=pay, home=home)

if __name__ == "__main__":
    args = sys.argv[1:]
    if args[0] == "look":  # python doors.py look out.png
        import scene
        scene.clear(); k = Kit()
        for i, fn in enumerate(KIND.values()): k.push((i - 2.5) * 1.55, 0, 0, ry=.35); fn(k); k.pop()
        k.box(0, -.1, 0, 14, .1, 8, "#dfe8f0", 0); scene.build(k); scene.studio((1.2, 1.9, 11.5), (0, .95, 0), 45, (1500, 620), 24); scene.shoot(args[1])
    else:
        from export import Glb, arrays, occlusion
        g = Glb()
        for n, fn in KIND.items():
            k = Kit(); fn(k); every = [arrays(p) for p in k.piles.values()]; q = np.cumsum([0] + [len(a[0]) for a in every]); TV = np.concatenate([a[0] for a in every]); TF = np.concatenate([a[3] + o for a, o in zip(every, q)]); kids = []
            for name, test in (("paint", lambda m: m not in ("snow", "satin")), ("satin", lambda m: m == "satin"), ("snowprop", lambda m: m == "snow")):
                L = [arrays(p) for m, p in k.piles.items() if test(m)]
                if not L: continue
                o = np.cumsum([0] + [len(a[0]) for a in L]); V, N, C = (np.concatenate([a[i] for a in L]) for i in range(3)); F = np.concatenate([a[3] + b for a, b in zip(L, o)])
                kids.append(g.node(f"row_{n}_{name}", False, mesh=g.mesh(f"row_{n}_{name}", name, V, N, np.c_[C, np.clip(occlusion(V, N, TV, TF, 64, .5, .003), .22, 1)], F))); print(n, name, len(V), len(F))
            g.node("row_" + n, children=kids)
        g.save(args[0])
