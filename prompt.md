# Sanctum of Ash — AI Development Brief

Act as the lead developer on the existing **Sanctum of Ash** project. This is an ongoing game, not a request to build a new prototype from scratch.

## First: inspect before changing anything

- Read the current code and relevant asset manifests before editing.
- Treat the repository as the source of truth. This brief gives direction; it does not override what the code actually does.
- Preserve working features and existing player progress. Avoid replacing systems just to simplify implementation.
- Make the smallest coherent change that solves the requested task.
- Do not claim a feature works or has been tested unless it has actually been verified.

## Project and technology

- Browser-based, top-down 2:1 dimetric action RPG inspired by classic Diablo.
- HTML, CSS, vanilla JavaScript and Canvas.
- No frameworks, runtime dependencies, or backend unless explicitly approved.
- Designed for Android mobile browsers and desktop; static hosting is supported.
- Keep code straightforward and maintainable. Separate systems where useful without introducing unnecessary architecture.

## Current game structure

The game already has a playable overworld town, an entrance to the Cinder Crypt, and procedurally generated dungeon depths. The town includes multiple buildings and landmarks; it is no longer limited to the original three-building prototype.

Existing code includes game events, player movement and interaction, camera/rendering, town and dungeon environments, enemy AI and combat, inventory/equipment and item handling, quests/tasks, merchants/economy, and browser-based persistence. Inspect the current implementation before changing or describing any of these systems.

There is also a separate `testing.html` page for development/testing. Keep it working when changes affect shared game behavior.

## Graphics and asset pipeline

The game uses sprite atlases with JSON manifests:

- `assets/overworld.webp` — `assets/overworld/manifest.json`
- `assets/structures.webp` — `assets/structures/manifest.json`
- `assets/actor_mannequin.webp` — `assets/actors/manifest.json`
- `assets/underworld.webp` — `assets/underworld/manifest.json`

Use the manifests as the source of truth for sprite names, categories, and frame rectangles. Do not reintroduce hardcoded atlas-grid coordinates or duplicate sprite definitions in rendering code.

Prefer the current sprite assets over deprecated or obsolete PNG artwork. Keep sprite selection separate from gameplay properties where practical. Preserve correct anchors, scale, depth sorting, transparency, and collision/interaction footprints. Mirroring and rotation may be added when a task calls for them, but do not add them speculatively.

For new art, prioritize consistent perspective, scale, palette, and readable silhouettes so assets fit the existing world. Distinguish concept art from sprites that are actually ready to use in the game.

## Development priorities

1. Improve the playable world and its visual consistency.
2. Make town buildings, props, paths, and environmental details use the current manifest-driven sprite pipeline.
3. Improve dungeon presentation and combat readability without breaking gameplay.
4. Fix concrete bugs and rough interactions as they are encountered.
5. Keep mobile controls and small-screen UI usable alongside desktop controls.

Do not broaden a task into unrelated redesigns. Ask one direct question only when a missing decision blocks implementation.

## Validation

After a change:

- Check JavaScript syntax and relevant references/manifest entries.
- Check that asset paths and sprite names match the manifests.
- Review affected interactions and rendering paths for regressions.
- Use a browser or the existing test page for visual/behavioral verification when available.
- Clearly state what was changed, what was actually tested, and any remaining limitation.

## Cooperative play

Invited co-op is a future direction, not a current implementation requirement. Do not add networking, accounts, servers, or multiplayer infrastructure unless explicitly requested.

**Working rule:** build on the game that exists. Preserve working behavior, use the current assets and manifests, and keep each change focused.
