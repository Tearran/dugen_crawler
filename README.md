# Sanctum of Ash

A browser-based, top-down action RPG in active development.

The project is being built as a solo-first adventure, with exploration, combat, equipment, items, crafting, quests, and a growing world. The longer-term direction includes optional co-op play, but multiplayer is not implemented yet.

## Run the game

The game uses HTML, CSS, JavaScript, Canvas, and local JSON/image assets. There is no build step or framework.

Because the game loads sprite manifests and other assets, run it through a local web server rather than opening `index.html` directly.

For example, from the project directory:

```bash
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000) in a modern browser.

The project can also be hosted on a static web host such as GitHub Pages.

## Controls

- **Move:** WASD or arrow keys.
- **Interact:** E or Space when near an interaction.
- **Mobile:** use the on-screen joystick and touch controls.

Some controls and interface details may change during development.

## Development

This is an evolving game project, not a finished release. Features, balance, art, maps, and interface are actively being built and revised.

Art assets are stored in `assets/`. Sprite atlas definitions are maintained in JSON manifests alongside their related asset folders. The game reads these manifests at runtime so sprite regions and names can be adjusted without hardcoding atlas coordinates throughout the renderer.

There is currently no formal release schedule or compatibility guarantee. Saves are stored locally in the browser and may not remain compatible between development versions.

## Project structure

- `index.html` — game interface, rendering, and game logic.
- `assets/` — sprite atlases and related art.
- `assets/*/manifest.json` — named sprite and animation-frame definitions.

## Contributing and feedback

Development is currently focused on building and testing the core game. Bug reports, gameplay feedback, and suggestions are welcome through the repository's GitHub issues.
