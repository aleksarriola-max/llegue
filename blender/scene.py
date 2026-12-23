"""Turns a Kit into Blender meshes, previews them, bakes ambient occlusion and exports."""
import bpy, numpy as np
from kit import lin

def clear(): bpy.ops.wm.read_factory_settings(use_empty=True)
def flip(v): v = np.asarray(v); return np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)  # web axes to Blender axes
def material(name):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; a = m.node_tree.nodes.new("ShaderNodeVertexColor"); a.layer_name = "Color"
    m.node_tree.links.new(a.outputs[0], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = {"satin": .35, "glass": .05, "snow": .6}.get(name, .82); b.inputs["Metallic"].default_value = .55 if name == "satin" else 0
    if name.startswith(("glow", "lamp")): m.node_tree.links.new(a.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = 1.1
    if name == "glass": b.inputs["Alpha"].default_value = .16
    if name == "snow": b.inputs["Subsurface Weight"].default_value = .2
    return m
def mesh(pile, name, mat):
    V, N, C = flip(np.concatenate(pile.v)), flip(np.concatenate(pile.n)), np.concatenate(pile.c)
    me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], pile.f); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    col = me.color_attributes.new("Color", "FLOAT_COLOR", "POINT"); col.data.foreach_set("color", np.concatenate([C, np.ones((len(C), 1))], 1).astype(np.float32).ravel())
    me.normals_split_custom_set_from_vertices(N.tolist()); me.materials.append(material(mat)); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); return ob
def build(kit, prefix=""): return {m: mesh(p, prefix + m, m) for m, p in kit.piles.items() if p.k}

def studio(eye, aim, lens=50, size=(1280, 800), samples=40, sun=4.0, sky=(.62, .78, .95), power=.9):
    s = bpy.context.scene; s.render.engine = "CYCLES"; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.max_bounces = 4; s.render.resolution_x, s.render.resolution_y = size; s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Medium High Contrast"
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (*sky, 1); w.node_tree.nodes["Background"].inputs[1].default_value = power
    l = bpy.data.lights.new("sun", "SUN"); l.energy = sun; l.angle = .03; l.color = (1, .87, .68); o = bpy.data.objects.new("sun", l); o.rotation_euler = (.85, .1, -.65); s.collection.objects.link(o)
    from mathutils import Vector
    c = bpy.data.cameras.new("c"); c.lens = lens; o = bpy.data.objects.new("c", c); s.collection.objects.link(o); s.camera = o
    e, a = Vector(flip([eye])[0]), Vector(flip([aim])[0]); o.location = e; o.rotation_euler = (a - e).to_track_quat("-Z", "Y").to_euler()
def shoot(path): bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
