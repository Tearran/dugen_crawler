# SVG to 3D visual-hull reconstruction

This tool turns the eight **row 0 / idle** silhouettes in the character 8x8 SVG sheet into one static 3D mesh.

## Use it

1. Upload an 8x8 SVG into `tools/character-workshop/input/` and commit it.
2. The GitHub Action starts automatically when an SVG in that folder changes.
3. Open the repository's **Actions** tab, open the completed **Build character visual hull** run, and download its artifact.
4. The artifact contains a `.glb` model and a `.json` build report.

You can also run the workflow manually from **Actions → Build character visual hull → Run workflow**, selecting an SVG already committed to the input folder and a voxel resolution.

## What it does

- Rasterizes the SVG with CairoSVG, so curved SVG paths are supported (no hand-written M/L-only parser).
- Reads the eight directional silhouettes from row 0 using their `data-row`, `data-col`, and `data-dir` metadata.
- Intersects their orthographic projections to form a visual hull.
- Extracts a triangle mesh with marching cubes, recalculates normals, and exports GLB.

## Limitations

This creates a static visual-hull mesh, not an animation-ready character. Silhouettes cannot reveal hidden concavities or internal anatomy. The result must be inspected from all eight directions before rigging or retopology.

The default reconstruction uses strict intersection of all eight silhouettes. If tiny rasterization differences make the hull too thin, the script supports `--tolerance 1` to permit one view to disagree.
