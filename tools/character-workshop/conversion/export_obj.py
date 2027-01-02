import bpy
import json
import os
import sys
from collections import Counter
from mathutils import Vector

source = os.environ["BLEND_SOURCE"]
out_dir = os.environ.get("EXPORT_DIR", "dist")
os.makedirs(out_dir, exist_ok=True)
base = os.path.splitext(os.path.basename(source))[0]
obj_path = os.path.join(out_dir, base + ".obj")
report_path = os.path.join(out_dir, base + "_report.json")

# Load the legacy project in the installed Blender version.
bpy.ops.wm.open_mainfile(filepath=source)

objects = []
mesh_objects = []
total_vertices = total_edges = total_faces = total_quads = total_tris = 0
materials = set()
bounds_min = [float("inf")] * 3
bounds_max = [float("-inf")] * 3

for obj in bpy.data.objects:
    objects.append({
        "name": obj.name,
        "type": obj.type,
        "visible": not obj.hide_get() if hasattr(obj, "hide_get") else not obj.hide_viewport
    })
    if obj.type != "MESH":
        continue
    mesh = obj.data
    mesh.calc_loop_triangles()
    face_sizes = Counter(len(poly.vertices) for poly in mesh.polygons)
    total_vertices += len(mesh.vertices)
    total_edges += len(mesh.edges)
    total_faces += len(mesh.polygons)
    total_quads += face_sizes.get(4, 0)
    total_tris += face_sizes.get(3, 0)
    for mat in mesh.materials:
        if mat:
            materials.add(mat.name)
    for corner in obj.bound_box:
        world = obj.matrix_world @ Vector(corner)
        for axis in range(3):
            bounds_min[axis] = min(bounds_min[axis], float(world[axis]))
            bounds_max[axis] = max(bounds_max[axis], float(world[axis]))
    mesh_objects.append(obj.name)

if not mesh_objects:
    raise RuntimeError("The project opened, but no mesh objects were found.")

# Export only mesh objects; do not apply modifiers or triangulate faces.
bpy.ops.object.select_all(action="DESELECT")
for obj in bpy.context.scene.objects:
    obj.select_set(obj.type == "MESH")
mesh_active = bpy.context.scene.objects.get(mesh_objects[0])
if mesh_active:
    bpy.context.view_layer.objects.active = mesh_active

version = bpy.app.version
if hasattr(bpy.ops.wm, "obj_export"):
    bpy.ops.wm.obj_export(
        filepath=obj_path,
        export_selected_objects=True,
        export_materials=True,
        export_triangulated_mesh=False,
        export_uv=True,
        export_normals=True,
        forward_axis="NEGATIVE_Z",
        up_axis="Y"
    )
elif hasattr(bpy.ops, "export_scene") and hasattr(bpy.ops.export_scene, "obj"):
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
else:
    raise RuntimeError("This Blender build has no supported Wavefront OBJ exporter.")

report = {
    "source": source,
    "blender_version": bpy.app.version_string,
    "objects": objects,
    "mesh_objects": mesh_objects,
    "vertices": total_vertices,
    "edges": total_edges,
    "faces": total_faces,
    "quads": total_quads,
    "triangles": total_tris,
    "other_ngons": total_faces - total_quads - total_tris,
    "materials": sorted(materials),
    "bounds_world": [bounds_min, bounds_max],
    "obj": obj_path,
    "obj_bytes": os.path.getsize(obj_path) if os.path.exists(obj_path) else 0
}
with open(report_path, "w", encoding="utf-8") as f:
    json.dump(report, f, indent=2)
print("BLEND_IMPORT_REPORT=" + json.dumps(report))
