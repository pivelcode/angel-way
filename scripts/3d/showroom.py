"""F2–F3 · Blender: del GLB paramétrico al GLB del showroom (docs/06-showroom-3d.md).

- Importa build/3d/raw.glb (sale de export_glb.mjs).
- Suelda vértices, crea las UV de luz (segundo canal) del edificio y del patio
  y hornea con Cycles la oclusión ambiental en un mapa de 4096 px.
- Exporta build/3d/showroom.glb: cada malla con el nombre de su material y la oclusión
  enlazada como occlusionTexture en el canal UV 1. El visor pone sus propios materiales
  PBR por nombre y usa ese mapa como aoMap.

Uso: Blender -b --factory-startup --python scripts/3d/showroom.py -- [--size 4096] [--samples 128]
"""
import bpy, bmesh, os, sys, time

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
RAW = os.path.join(ROOT, "build/3d/raw.glb")
OUT = os.path.join(ROOT, "build/3d/showroom.glb")
AO_PNG = os.path.join(ROOT, "build/3d/ao.png")

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(name, default):
    return type(default)(argv[argv.index(name) + 1]) if name in argv else default
SIZE = arg("--size", 4096)
SAMPLES = arg("--samples", 128)

# superficies que reciben la oclusión horneada (el resto la proyecta, pero no la guarda)
BAKE = {
    "building": {"stucco", "roof", "dark", "slot", "wood", "glass", "glassLit"},
    "landscape": {"paver", "lawn", "concrete", "stucco", "white", "water", "dark", "canvas"},
}
NO_OCCLUDE = {"railGlass", "frond", "canopy", "bloom", "bushCore", "grassTuft"}  # transparentes o tarjetas de follaje: en Blender serían cuadros opacos

t0 = time.time()
def log(msg):
    print(f"[showroom {time.time() - t0:5.1f}s] {msg}", flush=True)

# ---------- escena limpia y GPU
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
for kind in ("METAL", "OPTIX", "CUDA", "HIP", "ONEAPI"):
    try:
        prefs.compute_device_type = kind
        prefs.get_devices()
        if any(d.type == kind for d in prefs.devices):
            for d in prefs.devices:
                d.use = d.type == kind
            scene.cycles.device = "GPU"
            log(f"Cycles en GPU ({kind})")
            break
    except TypeError:
        continue
scene.cycles.samples = SAMPLES
scene.world = bpy.data.worlds.new("mundo")
scene.world.light_settings.distance = 2.5  # alcance de la oclusión, en metros

# ---------- importar
bpy.ops.import_scene.gltf(filepath=RAW)
base = lambda name: name.split(".")[0]
meshes = [o for o in scene.objects if o.type == "MESH"]
log(f"importadas {len(meshes)} mallas")

# soldar vértices: el exportador manda triángulos sueltos
for o in meshes:
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    # caras hacia abajo apoyadas en el suelo: nunca se ven y gastarían mapa de luz
    # (glTF es Y-arriba, pero el importador ya pasó a Z-arriba)
    hidden = [f for f in bm.faces if f.normal.z < -0.95 and max(v.co.z for v in f.verts) < 0.12]
    bmesh.ops.delete(bm, geom=hidden, context="FACES")
    bm.to_mesh(o.data)
    bm.free()
    o["key"] = base(o.active_material.name) if o.active_material else base(o.name)
    o["group"] = o.parent.name if o.parent else ""
    if o["key"] in NO_OCCLUDE:
        o.hide_render = True

# ---------- juntar lo que se hornea en un solo objeto, con UV de luz compartidas
targets = [o for o in meshes if o["key"] in BAKE.get(o["group"], set())]
for o in targets:
    # el material lleva el grupo, para separar después sin confundir stucco del edificio y de la cabana
    o.active_material.name = f'{o["group"]}__{o["key"]}'
    o.data.uv_layers.new(name="lightmap")
    o.parent = None
bpy.ops.object.select_all(action="DESELECT")
for o in targets:
    o.select_set(True)
bpy.context.view_layer.objects.active = targets[0]
bpy.ops.object.join()
bake = bpy.context.active_object
bake.name = "bake"
bake.data.uv_layers.active = bake.data.uv_layers["lightmap"]
log(f"objeto de horneado: {len(bake.data.polygons)} caras")

bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.0015, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.uv.pack_islands(margin=0.0015, rotate=True)
bpy.ops.object.mode_set(mode="OBJECT")
log("UV de luz listas")

# ---------- hornear la oclusión ambiental
img = bpy.data.images.new("ao", SIZE, SIZE, alpha=False, float_buffer=False)
img.colorspace_settings.name = "Non-Color"
for slot in bake.material_slots:
    m = slot.material
    m.use_nodes = True
    nt = m.node_tree
    n = nt.nodes.new("ShaderNodeTexImage")
    n.image = img
    nt.nodes.active = n
scene.render.bake.margin = 6
scene.render.bake.use_selected_to_active = False
bpy.ops.object.select_all(action="DESELECT")
bake.select_set(True)
bpy.context.view_layer.objects.active = bake
bpy.ops.object.bake(type="AO")
img.filepath_raw = AO_PNG
img.file_format = "PNG"
img.save()
log(f"oclusión horneada: {SIZE} px, {SAMPLES} muestras")

# ---------- enlazar el mapa como occlusionTexture (canal UV 1) para el exportador glTF
def gltf_output_group():
    g = bpy.data.node_groups.get("glTF Material Output")
    if g:
        return g
    g = bpy.data.node_groups.new("glTF Material Output", "ShaderNodeTree")
    g.interface.new_socket("Occlusion", in_out="INPUT", socket_type="NodeSocketFloat")
    return g

for slot in bake.material_slots:
    nt = slot.material.node_tree
    for n in [n for n in nt.nodes if n.type == "TEX_IMAGE"]:
        nt.nodes.remove(n)
    uv = nt.nodes.new("ShaderNodeUVMap")
    uv.uv_map = "lightmap"
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    grp = nt.nodes.new("ShaderNodeGroup")
    grp.node_tree = gltf_output_group()
    nt.links.new(uv.outputs["UV"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], sep.inputs["Color"])
    nt.links.new(sep.outputs["Red"], grp.inputs["Occlusion"])

# ---------- separar por material y devolver nombres y grupos
bpy.ops.object.select_all(action="DESELECT")
bake.select_set(True)
bpy.context.view_layer.objects.active = bake
bpy.ops.mesh.separate(type="MATERIAL")
parents = {o.name: o for o in scene.objects if o.type == "EMPTY"}
for o in [o for o in scene.objects if o.type == "MESH" and o.active_material and "__" in o.active_material.name]:
    group, key = o.active_material.name.split("__")
    o.name = key
    o.data.name = key
    o.parent = parents.get(group)
    o.matrix_parent_inverse = o.parent.matrix_world.inverted() if o.parent else o.matrix_parent_inverse
for o in scene.objects:
    if o.type == "MESH":
        o.hide_render = False
        o.data.name = o.name

# ---------- exportar solo lo horneado: el visor ya tiene el resto (vegetación, entorno) y no lo usa del GLB
drop = [o for o in scene.objects if o.type == "MESH" and not (o.active_material and o.active_material.node_tree
        and any(n.type == "TEX_IMAGE" for n in o.active_material.node_tree.nodes))]
for o in drop:
    bpy.data.objects.remove(o, do_unlink=True)
log(f"exportadas solo las mallas horneadas ({len(drop)} fuera)")
bpy.ops.export_scene.gltf(
    filepath=OUT, export_format="GLB", export_texcoords=True, export_normals=True,
    export_materials="EXPORT", export_image_format="WEBP", export_image_quality=88,
    export_yup=True, export_apply=False, export_extras=True,
)
log(f"showroom.glb: {os.path.getsize(OUT) / 1048576:.1f} MB")
