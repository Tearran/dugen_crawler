import bpy
import json
import os
from collections import Counter
from mathutils import Vector

source = os.environ["BLEND_SOURCE"]
out_dir = os.environ.get("EXPORT_DIR", "dist")
os.makedirs(out_dir, exist_ok=True)
base = os.path.splitext(os.path.basename(source))[0]
obj_path = os.path.join(out_dir, base + ".obj")
report_path = os.path.join(out_dir, base + "_report.json")

# Read the legacy project. Never save over the source.
bpy.ops.wm.open_mainfile(filepath=source)

objects = []
mesh_objects = []
vertices = edges = faces = quads = triangles = 0
materials = set()
bounds_min = [float("inf")] * 3
bounds_max = [float("-inf")] * 3

for obj in bpy.data.objects:
    objects.append({"name": obj.name, "type": obj.type})
    if obj.type != "MESH":
        continue
    mesh = obj.data
    sizes = Counter(len(poly.vertices) for poly in mesh.polygons)
    vertices += len(mesh.vertices)
    edges += len(mesh.edges)
    faces += len(mesh.polygons)
    quads += sizes.get(4, 0)
    triangles += sizes.get(3, 0)
    mesh_objects.append(obj.name)
    for mat in mesh.materials:
        if mat:
            materials.add(mat.name)
    for corner in obj.bound_box:
        world = obj.matrix_world @ Vector(corner)
        for axis in range(3):
            bounds_min[axis] = min(bounds_min[axis], float(world[axis]))
            bounds_max[axis] = max(bounds_max[axis], float(world[axis]))

if not mesh_objects:
    raise RuntimeError("The project opened, but no mesh objects were found.")

# Blender 3.0 ships the OBJ exporter as an add-on, not bpy.ops.wm.obj_export.
try:
    bpy.ops.preferences.addon_enable(module="io_scene_obj")
except Exception as exc:
    print("OBJ_ADDON_ENABLE_WARNING=" + str(exc))

if not hasattr(bpy.ops, "export_scene") or not hasattr(bpy.ops.export_scene, "obj"):
    raise RuntimeError("The io_scene_obj exporter is unavailable in this Blender build.")

bpy.ops.object.select_all(action="DESELECT")
for obj in bpy.context.scene.objects:
    if obj.type == "MESH":
        obj.select_set(True)
mesh_active = bpy.context.scene.objects.get(mesh_objects[0])
if mesh_active:
    bpy.context.view_layer.objects.active = mesh_active

bpy.ops.export_scene.obj(
    filepath=obj_path,
    use_selection=True,
    use_materials=True,
    use_triangles=False,
    use_uvs=True,
    use_normals=True,
    axis_forward="-Z",
    axis_up="Y"
)

if not os.path.isfile(obj_path) or os.path.getsize(obj_path) == 0:
    raise RuntimeError("OBJ exporter returned without creating a non-empty OBJ file.")

report = {
    "source": source,
    "blender_version": bpy.app.version_string,
    "objects": objects,
    "mesh_objects": mesh_objects,
    "vertices": vertices,
    "edges": edges,
    "faces": faces,
    "quads": quads,
    "triangles": triangles,
    "other_ngons": faces - quads - triangles,
    "materials": sorted(materials),
    "bounds_world": [bounds_min, bounds_max],
    "obj": obj_path,
    "obj_bytes": os.path.getsize(obj_path)
}
with open(report_path, "w", encoding="utf-8") as f:
    json.dump(report, f, indent=2)
print("BLEND_IMPORT_REPORT=" + json.dumps(report))
