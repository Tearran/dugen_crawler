# Character Workshop

A standalone browser tool for developing consistent character animation assets for Dugen Crawler.

## First prototype

Open `index.html` through a local web server (not directly as a file):

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000/tools/character-workshop/`.

The first prototype is intended to:
- Load a rigged GLB/GLTF character model from the local device.
- Preview the model and any animation clips embedded in the model.
- Play and pause clips and choose a playback speed.
- Render a selected clip from eight directions into a transparent PNG sprite sheet.

Three.js is loaded from a CDN, so the tool currently needs an internet connection. The model file stays in the browser; it is not uploaded.

## Current limitations

- This does not create a skeleton or rig an unrigged model.
- Animation editing/manipulation controls are not implemented yet. The first step is to verify that a rigged model with usable clips can be loaded and rendered consistently.
- Sprite export is a frame sampling/export tool, not a full animation authoring system.
- Materials, transparent sorting, shadows, camera scale, ground anchor and frame bounds will need validation against Dugen Crawler.

## Planned stages

1. **Model and animation preview:** load a rigged model, inspect its clips and confirm natural walking/running.
2. **Animation controls:** timeline, frame stepping, playback speed, clip selection and pose inspection.
3. **Directional sprite export:** fixed camera, eight directions, configurable frame count, transparent PNG, consistent cell size and ground anchor.
4. **Rig/pose editing:** investigate browser-side bone controls only after the preview/export pipeline works. Rig creation may be better handled in Blender, with this tool focused on preview and sprite production.

The game itself is not modified by this tool.
