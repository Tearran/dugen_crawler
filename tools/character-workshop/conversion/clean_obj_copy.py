import bpy
import json
import os
from collections import Counter

source = os.environ["BLEND_SOURCE"]
out_dir = os.environ.get("CLEAN_EXPORT_DIR", "dist/clean")
os.makedirs(out_dir, exist_ok=True)
base = os.path.splitext(os.path.basename(source))[0]
obj_path = os.path.join(out_dir, base + "-clean.obj")
report_path = os.path.join(out_dir, base + "-clean_report.json")

# Work only in Blender's in-memory scene. The original .blend is never saved.
bpy.ops.wm.open_mainfile(filepath=source)
mesh_objects = [o for o in bpy.context.scene.objects if o.type == "MESH"]
if not mesh_objects:
    raise RuntimeError("No mesh objects found in source project.")

def counts():
    result = {"vertices": 0, "edges": 0, "faces": 0, "quads": 0, "triangles": 0, "ngons": 0}
    for obj in mesh_objects:
        obj.data.update()
        result["vertices"] += len(obj.data.vertices)
        result["edges"] += len(obj.data.edges)
        result["faces"] += len(obj.data.polygons)
        sizes = Counter(len(p.vertices) for p in obj.data.polygons)
        result["quads"] += sizes.get(4, 0)
        result["triangles"] += sizes.get(3, 0)
        result["ngons"] += sum(v for k, v in sizes.items() if k not in (3, 4))
    return result

before = counts()
bpy.ops.object.select_all(action="DESELECT")
for obj in mesh_objects:
    obj.select_set(True)
bpy.context.view_layer.objects.active = mesh_objects[0]
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
# Conservative weld: merge duplicated seam vertices without aggressively reshaping the body.
bpy.ops.mesh.remove_doubles(threshold=0.0001)
# Remove isolated vertices/edges that cannot contribute to the visible surface.
bpy.ops.mesh.delete_loose()
# Make face winding consistent for reliable lighting.
bpy.ops.mesh.normals_make_consistent(inside=False)
bpy.ops.object.mode_set(mode="OBJECT")
after = counts()

try:
    bpy.ops.preferences.addon_enable(module="io_scene_obj")
except Exception:
    pass
bpy.ops.object.select_all(action="DESELECT")
for obj in mesh_objects:
    obj.select_set(True)
bpy.context.view_layer.objects.active = mesh_objects[0]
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
    raise RuntimeError("Clean OBJ export failed.")
report = {
    "source": source,
    "copy": "cleaned in-memory copy; original source unchanged",
    "cleanup": ["merge duplicated vertices within 0.0001 Blender units", "remove loose vertices and edges", "recalculate consistent face normals"],
    "before": before,
    "after": after,
    "obj": obj_path,
    "obj_bytes": os.path.getsize(obj_path)
}
with open(report_path, "w", encoding="utf-8") as f:
    json.dump(report, f, indent=2)
print("CLEAN_COPY_REPORT=" + json.dumps(report))
