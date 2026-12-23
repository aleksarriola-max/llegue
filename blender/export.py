"""Builds everything, bakes ambient occlusion into the vertices and writes one GLB."""
import json, struct, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from kit import *
import street, people

class Glb:
    def __init__(s): s.j = dict(asset=dict(version="2.0", generator="LLEGUE"), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[], buffers=[], skins=[]); s.b = bytearray(); s.mats = {}
    def acc(s, a, typ, ct, target=None, norm=False, mm=False):
        while len(s.b) % 4: s.b += b"\0"
        s.j["bufferViews"].append(dict(buffer=0, byteOffset=len(s.b), byteLength=a.nbytes, **({"target": target} if target else {}))); s.b += a.tobytes(); d = dict(bufferView=len(s.j["bufferViews"]) - 1, componentType=ct, count=len(a) if typ != "SCALAR" else a.size, type=typ)
        if norm: d["normalized"] = True
        if mm: d["min"], d["max"] = a.min(0).tolist(), a.max(0).tolist()
        s.j["accessors"].append(d); return len(s.j["accessors"]) - 1
    def mat(s, n):
        if n not in s.mats: s.mats[n] = len(s.j["materials"]); s.j["materials"].append(dict(name=n, pbrMetallicRoughness=dict(roughnessFactor=.8, metallicFactor=0)))
        return s.mats[n]
    def node(s, name, top=True, **k):
        s.j["nodes"].append(dict(name=name, **k)); i = len(s.j["nodes"]) - 1
        if top: s.j["scenes"][0]["nodes"].append(i)
        return i
    def mesh(s, name, mat, V, N, C, tris, J=None, W=None):
        at = dict(POSITION=s.acc(V.astype("<f4"), "VEC3", 5126, 34962, mm=True), NORMAL=s.acc(N.astype("<f4"), "VEC3", 5126, 34962), COLOR_0=s.acc((np.clip(C, 0, 1) * 65535).astype("<u2"), "VEC4", 5123, 34962, True))
        if J is not None: at["JOINTS_0"] = s.acc(J.astype("u1"), "VEC4", 5121, 34962); at["WEIGHTS_0"] = s.acc(W.astype("<f4"), "VEC4", 5126, 34962)
        s.j["meshes"].append(dict(name=name, primitives=[dict(attributes=at, indices=s.acc(tris.astype("<u4").ravel(), "SCALAR", 5125, 34963), material=s.mat(mat))])); return len(s.j["meshes"]) - 1
    def save(s, path):
        while len(s.b) % 4: s.b += b"\0"
        s.j["buffers"] = [dict(byteLength=len(s.b))]
        if not s.j["skins"]: del s.j["skins"]
        js = json.dumps(s.j, separators=(",", ":")).encode(); js += b" " * (-len(js) % 4)
        with open(path, "wb") as f: f.write(struct.pack("<III", 0x46546C67, 2, 28 + len(js) + len(s.b)) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(s.b), 0x004E4942) + s.b)
def arrays(p):
    T = [t for f in p.f for t in ([f] if len(f) == 3 else [(f[0], f[i], f[i + 1]) for i in range(1, len(f) - 1)])]
    return np.concatenate(p.v), np.concatenate(p.n), np.concatenate(p.c), np.array(T)

def occlusion(V, N, TV, TF, rays=64, dist=1.3, lift=.006):
    """How much sky each vertex sees: cosine-weighted rays against the whole town, fading with distance."""
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    global SCENES; key = id(TV)
    if key not in SCENES: sc = rs.EmbreeScene(); TriangleMesh(sc, TV[TF].astype(np.float32)); SCENES[key] = sc; KEEP.append(TV)  # an id is only unique while its owner lives
    sc = SCENES[key]; r = np.random.default_rng(3); t = np.cross(N, np.where(np.abs(N[:, 1:2]) < .9, [[0, 1, 0]], [[1, 0, 0]])); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; b = np.cross(N, t); O = (V + N * lift).astype(np.float32); out = np.zeros(len(V))
    for i in range(rays):
        a, q = r.random(len(V)) * 2 * np.pi, (i + r.random(len(V))) / rays; s = np.sqrt(q); D = t * (s * np.cos(a))[:, None] + b * (s * np.sin(a))[:, None] + N * np.sqrt(1 - q)[:, None]
        h = sc.run(O, D.astype(np.float32), query="DISTANCE"); out += np.minimum(1, h / dist) ** .6
    return out / rays
SCENES, KEEP = {}, []
def seen(V, F, TV, TF, rays=400):
    """Which triangles any camera outside could ever see. The rest are sealed inside something, so they are dropped."""
    occlusion(V[:1], np.array([[0, 1., 0]]), TV, TF, 1); sc = SCENES[id(TV)]; r = np.random.default_rng(5); P = V[F]; n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; keep = np.zeros(len(F), bool)
    for _ in range(rays):
        todo = np.flatnonzero(~keep); w = r.dirichlet((.7, .7, .7), len(todo)); d = r.normal(size=(len(todo), 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); d *= np.sign((d * n[todo]).sum(1, keepdims=True)); O = (P[todo] * w[:, :, None]).sum(1) + n[todo] * .002
        ok = d[:, 1] > -.05; h = np.zeros(len(todo)); h[ok] = sc.run(O[ok].astype(np.float32), d[ok].astype(np.float32), query="DISTANCE"); keep[todo[h > 30]] = True
    return keep
def compact(V, N, C, F):
    u, i = np.unique(F, return_inverse=True); return V[u], N[u], C[u], i.reshape(-1, 3)

DOORS = dict(home=(.62, .16, -.375, .46, .98, "#8c3d2f", 1), market=(0, 0, -.245, .54, 1.02, "#2f6a45", 0), legal=(-.05, 0, -.245, .48, 1.0, "#c65f4a", 1), rmv=(0, 0, -.245, .6, 1.02, "#46525e", 0), work=(0, 0, -.245, .6, 1.02, "#39444f", 0), school=(0, 0, -.085, .62, 1.02, "#a8322a", 2), health=(0, 0, -.245, .62, 1.02, "#46525e", 0), bank=(0, .165, -.485, .58, 1.02, "#7d6236", 2), gov=(0, .16, -.345, .56, 1.0, "#33404f", 2))
def door(k, w, h, c, kind):
    """Hinged on its left edge at the origin."""
    x = w / 2; k.box(x, .012, 0, w - .012, h - .016, .034, c, .008, "door")
    if kind == 0:
        k.box(x, .22, .001, w * .72, h * .68, .04, "#5d7f98", .01, "glow"); k.box(x, .5, .026, w * .7, .035, .03, "#c5ccd4", .01, "satin")
        k.box(x, .72, .026, .17, .07, .004, "#fdf7e8", .002)
    else:
        for i, (y, H) in enumerate(((.08, .3), (.45, .2))) if kind == 1 else enumerate(((.08, .26), (.39, .26))):
            for q in (-1, 1): k.box(x + q * w * .215, y, .016, w * .34, H, .016, shade(c, -.12), .008, "door"); k.box(x + q * w * .215, y + .025, .021, w * .26, H - .05, .016, shade(c, .12), .008, "door")
        k.box(x, .7, .012, w * .74, .24, .02, TRIM, .008); k.box(x, .715, .02, w * .68, .21, .014, "#5d7f98", .004, "glow"); [k.box(x + q * w * .115, .715, .028, .012, .21, .01, TRIM, .002) for q in (-1, 1)]
    k.ball(w - .06, .47, .04, .02, "#e0b04a", seg=10, rings=7, mat="satin"); k.box(w - .06, .43, .02, .036, .1, .008, "#c79a3a", .004, "satin")

def props():
    P = {}
    k = Kit(); k.box(0, -.085, .0, .15, .2, .004, "#fbf7ec", .001); [k.box(-.012 if i % 3 == 2 else 0, .065 - i * .02, .0026, .11 if i % 3 != 2 else .085, .006, .001, "#8d97a3", .0004) for i in range(7)]; k.box(-.04, .088, .0026, .04, .014, .001, "#c4281c", .0004); P["paper"] = k
    k = Kit(); k.box(0, -.04, 0, .055, .1, .009, "#1d2228", .004); k.box(0, -.033, .005, .047, .086, .001, "#8fd3ff", .0004, "lampsoft"); P["phone"] = k
    k = Kit(); k.box(0, -.2, 0, .25, .17, .075, "#4b3426", .014); k.box(0, -.11, .039, .25, .008, .004, "#33241a", .001); [k.box(q, -.125, .04, .025, .03, .006, "#d9a02c", .002, "satin") for q in (-.06, .06)]; k.tube([(-.045, -.03, 0), (-.04, 0, 0), (.04, 0, 0), (.045, -.03, 0)], .009, "#33241a", 7); P["case"] = k
    k = Kit(); 
    for x, h, c, d in ((0, .42, "#c65f4a", .17), (.36, .3, "#3f79b8", .15)):
        k.box(x, .035, 0, .29, h, d, c, .03); [k.box(x + q, .04, d / 2, .018, h - .01, .012, shade(c, -.2), .004) for q in (-.08, .08)]; k.tube([(x - .06, h + .03, 0), (x - .06, h + .14, 0), (x + .06, h + .14, 0), (x + .06, h + .03, 0)], .009, DARK, 6, "satin"); [k.cyl(x + a * .11, .0, b * .05, .02, .035, "#1d2228", seg=8) for a in (-1, 1) for b in (-1, 1)]
    k.box(.36, .345, 0, .2, .1, .13, "#e3a62b", .045); P["bags"] = k
    k = Kit(); k.push(0, .02, 0); street.car(k, "#ffffff", 1); k.pop(); P["car"] = k
    k = Kit(); k.ball(0, 0, 0, .035, "#8d97a3", .028, .06, 9, 7, mat="matte"); k.ball(0, .025, .055, .02, "#5f7f86", seg=8, rings=6); k.box(0, .02, .085, .008, .008, .02, "#e8a04a", .003); k.box(0, 0, -.075, .035, .008, .05, "#6d7780", .003); P["pigeon"] = k
    k = Kit(); k.box(.045, 0, 0, .09, .007, .045, "#7d8791", .003); P["wing"] = k
    return P

if __name__ == "__main__":
    out = sys.argv[-1]; k = Kit(); street.town(k); g = Glb(); A = {m: arrays(p) for m, p in k.piles.items()}
    solid = [m for m in A if m not in ("glass", "snow", "snowprop")]; TV = np.concatenate([A[m][0] for m in solid]); o = np.cumsum([0] + [len(A[m][0]) for m in solid]); TF = np.concatenate([A[m][3] + q for m, q in zip(solid, o)])
    for m, (V, N, C, F) in A.items():
        if m in ("matte", "satin", "paint", "rubber", "asphalt", "grass", "snow"): V, N, C, F = compact(V, N, C, F[seen(V, F, TV, TF)])
        ao = np.ones(len(V)) if m.startswith(("glow", "lamp", "window", "glass")) else np.clip(occlusion(V, N, TV, TF), .26, 1); print(m, len(V), len(F), "ao", np.percentile(ao, [10, 50, 90]).round(2), flush=True)
        g.node("town_" + m, mesh=g.mesh("town_" + m, m, V, N, np.c_[C, ao], F))
    def one(kk):  # a small object is a single mesh
        L = [arrays(p) for p in kk.piles.values()]; q = np.cumsum([0] + [len(l[0]) for l in L]); V, N, C = (np.concatenate([l[i] for l in L]) for i in range(3)); F = np.concatenate([l[3] + o for l, o in zip(L, q)]); return V, N, np.c_[C, np.clip(occlusion(V, N, V, F, 48, .3, .003), .2, 1)], F
    for n, (x, y, z, w, h, c, kind) in DOORS.items():
        kk = Kit(); door(kk, w - .01, h - .01, c, kind); X, Z = street.SPOT[n]; g.node("door_" + n, translation=[X + x - w / 2 + .005, .075 + y + .005, Z + z], children=[g.node(f"leaf_{n}", False, mesh=g.mesh("door_" + n, "door", *one(kk)))])
    for n, kk in props().items(): g.node("prop_" + n, children=[g.node("body_" + n, False, mesh=g.mesh("prop_" + n, "prop", *one(kk)))])
    names = list(people.BONES)
    for who in people.CAST:
        b = people.person(**people.CAST[who]); V, N, C, F = arrays(b.piles["skin"]); J = np.zeros((len(V), 4), int); W = np.zeros((len(V), 4))
        for i, w in enumerate(b.w):
            for q, (bn, x) in enumerate(sorted(w.items(), key=lambda t: -t[1])[:4]): J[i, q] = names.index(bn); W[i, q] = x
        W /= W.sum(1, keepdims=True); shadeao = np.clip(occlusion(V, N, V, F, 48, .22, .003), .25, 1); base = len(g.j["nodes"])
        for bn in names:
            par, j = people.BONES[bn]; pj = people.BONES[par][1] if par else (0, 0, 0); g.node(f"{who}_{bn}", False, translation=[a - q for a, q in zip(j, pj)])
        for i, bn in enumerate(names):
            ch = [base + q for q, c2 in enumerate(names) if people.BONES[c2][0] == bn]
            if ch: g.j["nodes"][base + i]["children"] = ch
        ib = np.array([np.array([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [-j[0], -j[1], -j[2], 1]], float) for _, j in people.BONES.values()]).reshape(-1, 16).astype("<f4")
        g.j["skins"].append(dict(joints=[base + i for i in range(len(names))], inverseBindMatrices=g.acc(ib, "MAT4", 5126))); m = g.mesh(who, "skin", V, N, np.c_[C, shadeao], F, J, W); sk = g.node(f"{who}_mesh", False, mesh=m, skin=len(g.j["skins"]) - 1); g.node("who_" + who, children=[base, sk])
    g.save(out); json.dump(dict(leaves=street.LEAVES, tufts=street.TUFTS), open(out.replace(".glb", ".json"), "w"), separators=(",", ":")); print("saved", os.path.getsize(out) // 1024, "KB", len(street.LEAVES), len(street.TUFTS))
