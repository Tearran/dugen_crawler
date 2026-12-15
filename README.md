# Dugen Crawler

A first playable, mobile-first browser prototype built with HTML Canvas, CSS and vanilla JavaScript.

## Run
Open `index.html` in a modern browser, or serve this folder with any static HTTP server. It is suitable for GitHub Pages. There is no build step, backend or external library.

## Controls
- Desktop: WASD or arrow keys to move; click nearby buildings and objects.
- Mobile: use the on-screen directional pad; tap nearby objects.
- Pack: inspect, equip, use or drop items.
- Tasks: view town activities.
- Attack and Ability: damage the training dummy when nearby.
- Save: store progress in versioned localStorage. The game also loads the previous save automatically.

## Implemented
- Dimetric/isometric-style safe town, camera follow and player movement.
- Inn, blacksmith, general store, task board, training dummy, gathering nodes and road.
- Starter clothing, hammer, three healing potions and one ability potion.
- Item instances with UUIDs, equipment slots and inventory actions.
- Merchant buy/sell flow, gold and a basic transaction ledger.
- Training dummy attack and area ability.
- Versioned localStorage save/load with basic validation.

## Known limitations
This is a foundation prototype, not a finished RPG. Art uses placeholder shapes. Dungeon levels, enemy AI, robust collision, complete quest progression, sound and online co-op are not implemented. Town interactions and merchant stock are intentionally simple.
