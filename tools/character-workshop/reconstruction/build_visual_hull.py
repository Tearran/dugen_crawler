#!/usr/bin/env python3
"""Build a static 3D visual hull from the eight idle silhouettes in an 8x8 SVG sheet."""

import argparse
import json
import math
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

import cairosvg
import numpy as np
import trimesh
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes
from PIL import Image
from io import BytesIO

DIRECTIONS = {"S": 0.0, "SW": 45.0, "W": 90.0, "NW": 135.0,
              "N": 180.0, "NE": 225.0, "E": 270.0, "SE": 315.0}


def load_idle_masks(svg_path: Path, raster_scale: int = 4):
    """Rasterize the original SVG (including curves) and extract row-0 masks."""
    root = ET.parse(svg_path).getroot()
    ns = {"svg": "http://www.w3.org/2000/svg"}
    sheet = root.find(".//svg:g[@id='spritesheet']", ns)
    if sheet is None:
        raise ValueError("Could not find SVG spritesheet group.")

    row = root.find(".//svg:g[@data-row='0'][@data-animation='idle']", ns)
    if row is None:
        raise ValueError("Could not find row 0 idle group.")

    cols = {}
    for group in row.findall(".//svg:g[@data-row='0'][@data-col]", ns):
        col = int(group.attrib["data-col"])
        direction = group.attrib.get("data-dir")
        if direction not in DIRECTIONS:
            continue
        cols[direction] = col
    if set(cols) != set(DIRECTIONS):
        raise ValueError(f"Expected all eight idle directions; found {sorted(cols)}")

    # Rasterize the vector source at 4x its authored 1024px sheet size.
    raster_size = 1024 * raster_scale
    png = cairosvg.svg2png(url=str(svg_path), output_width=raster_size, output_height=raster_size)
    rgba = np.asarray(Image.open(BytesIO(png)).convert("RGBA"))
    if rgba.shape[0] < raster_size or rgba.shape[1] < raster_size:
        raise ValueError(f"Unexpected raster dimensions: {rgba.shape}")
    cell_height = rgba.shape[0] // 8
    cell_width = rgba.shape[1] // 8
    if cell_width != cell_height:
        raise ValueError(f"Expected square sprite cells, got {cell_width}x{cell_height}")

    masks = {}
    for direction, col in cols.items():
        cell = rgba[0:cell_height, col * cell_width:(col + 1) * cell_width]
        # The source uses black filled paths on transparency. Alpha handles both
        # transparent and white backgrounds; luminance avoids treating white as ink.
        luminance = cell[:, :, :3].mean(axis=2)
        mask = (cell[:, :, 3] > 16) & (luminance < 160)
        if int(mask.sum()) < 20:
            raise ValueError(f"Direction {direction} produced an empty/near-empty mask.")
        masks[direction] = mask.astype(np.uint8)
    return masks


def build_visual_hull(masks, resolution=256, tolerance=0):
    """Intersect eight orthographic silhouettes without allocating full 3D coordinate grids."""
    coords = np.linspace(-1.0, 1.0, resolution, dtype=np.float32)
    mask_height, mask_width = next(iter(masks.values())).shape
    y_idx = np.clip(np.rint((1.0 - coords) * (mask_height - 1) / 2.0).astype(np.int32),
                    0, mask_height - 1)
    z_grid = np.broadcast_to(coords[None, :], (resolution, resolution))

    # Build one X slice at a time to keep peak memory practical at 256^3.
    votes = np.zeros((resolution, resolution, resolution), dtype=np.uint8)
    for ix, x in enumerate(coords):
        for direction, mask in masks.items():
            theta = math.radians(DIRECTIONS[direction])
            projected = x * math.cos(theta) + z_grid * math.sin(theta)
            u_idx = np.clip(np.rint((projected + 1.0) * (mask_width - 1) / 2.0).astype(np.int32),
                            0, mask_width - 1)
            votes[ix] += mask[y_idx[:, None], u_idx]

    # Exact visual hull is the intersection (8/8). A tolerance of one view can
    # be enabled later if rasterization noise proves to be a problem.
    required = len(masks) - int(tolerance)
    volume = (votes >= required).astype(np.float32)
    volume = gaussian_filter(volume, sigma=0.65)
    if float(volume.max()) < 0.1:
        raise ValueError("Visual hull is empty; check direction angles and SVG alignment.")
    return volume


def export_glb(volume, output_path: Path, height_m=1.70):
    verts, faces, _normals, _ = marching_cubes(volume, level=0.45)
    # marching_cubes returns coordinates in volume-axis order (X, Y, Z).
    verts = verts.astype(np.float32)
    verts = (verts / (np.array(volume.shape, dtype=np.float32) - 1.0)) * 2.0 - 1.0
    verts[:, 1] -= verts[:, 1].min()
    current_height = float(verts[:, 1].max())
    if current_height <= 0:
        raise ValueError("Generated mesh has zero height.")
    verts *= height_m / current_height

    mesh = trimesh.Trimesh(vertices=verts, faces=faces, process=True)
    mesh.remove_unreferenced_vertices()
    mesh.fix_normals()
    if len(mesh.vertices) == 0 or len(mesh.faces) == 0 or not mesh.is_watertight:
        print("WARNING: output mesh is not watertight; inspect the model.", file=sys.stderr)
    mesh.visual.face_colors = [190, 190, 198, 255]
    output_path.parent.mkdir(parents=True, exist_ok=True)
    mesh.export(output_path, file_type="glb")
    return mesh


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("svg", type=Path, help="8x8 character silhouette SVG")
    parser.add_argument("--output", type=Path, default=Path("female_mannequin_visual_hull.glb"))
    parser.add_argument("--resolution", type=int, default=256)
    parser.add_argument("--height", type=float, default=1.70)
    parser.add_argument("--tolerance", type=int, choices=(0, 1), default=0,
                        help="Allow one of eight views to disagree (default: exact intersection).")
    args = parser.parse_args()

    masks = load_idle_masks(args.svg, raster_scale=4)
    volume = build_visual_hull(masks, args.resolution, args.tolerance)
    mesh = export_glb(volume, args.output, args.height)
    report = {
        "source": str(args.svg),
        "directions": list(masks.keys()),
        "resolution": args.resolution,
        "height_m": args.height,
        "vertices": int(len(mesh.vertices)),
        "triangles": int(len(mesh.faces)),
        "watertight": bool(mesh.is_watertight),
        "bounds_m": mesh.bounds.tolist(),
        "output": str(args.output),
    }
    args.output.with_suffix(".json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
