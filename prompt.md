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

Existing code includes game events, player movement and interaction, camera/rendering, town and dungeon environments, enemy AI and combat, inventory/equipment and item handling, quests/tasks, merchants/economy, crafting/professions, progression, and browser-based persistence. Inspect the current implementation before changing or describing any of these systems.

Do not assume a separate `testing.html` page exists. Check the repository before referring to development or test pages; use the current source and available validation tools.

## Graphics and asset pipeline

The game uses sprite atlases with JSON manifests:

- `assets/overworld.webp` — `assets/overworld/manifest.json`
- `assets/structures.webp` — `assets/structures/manifest.json`
- `assets/actor_mannequin.webp` — `assets/actors/manifest.json`
- `assets/underworld.webp` — `assets/underworld/manifest.json`

Use the manifests as the source of truth for sprite names, categories, and frame rectangles. Do not reintroduce hardcoded atlas-grid coordinates or duplicate sprite definitions in rendering code.

Prefer the current sprite assets over deprecated or obsolete PNG artwork. Keep sprite selection separate from gameplay properties where practical. Preserve correct anchors, scale, depth sorting, transparency, and collision/interaction footprints. Mirroring and rotation may be added when a task calls for them, but do not add them speculatively.

For new art, prioritize consistent perspective, scale, palette, and readable silhouettes so assets fit the existing world. Distinguish concept art from sprites that are actually ready to use in the game.

## Development roadmap: framework-first milestones

Sanctum of Ash is an open-ended game. The dungeon, world, enemies, items, recipes, quests, and other content can continue expanding indefinitely. **Milestones measure system capability, not content quantity.** Do not hold a milestone open because more content, balance work, or optional refinements can always be added.

Use these five development stages:

1. **Playable foundation** — movement, world navigation, Town, Underworld, Adventure, basic combat, and dungeon generation.
2. **Core game systems** — inventory, equipment, loot, merchants, currency, crafting, professions, and saving.
3. **Progression framework** — Guild tasks, discovery, skill unlocks, attribute development, recipe unlocks, rewards, and progression notifications.
4. **Multiplayer framework** — establish the foundations for invited cooperative play; this does not mean building an MMO.
5. **Operational framework** — deployment, performance, mobile compatibility, security, monetization, and operational requirements.

Current project position: **Stage 3 — Progression framework**. Stage 1 is established. Stage 2's core systems are established and remain subject to ongoing validation and improvement. Stage 3 is the active development stage. Stage 4 and Stage 5 are later stages.

### Every feature has three work classifications

- **Framework:** the minimum capability required for the system to function and integrate with the rest of the game.
- **Validation:** focused tests that show the framework works reliably for its intended basic use.
- **Expansion:** additional content, recipes, enemies, floors, quests, balance, polish, and optional refinements.

A feature's framework is established when its essential gameplay loop exists, works, and is integrated with relevant systems. For example, a crafting discipline needs a way to unlock it, an accessible station, at least one usable recipe with valid costs and outputs, and correct inventory/progression/save integration. It does not need a large recipe catalogue.

A procedural dungeon framework needs a functioning generator, depth progression, enemy spawning, loot, and navigation/return flow. It does not need an unlimited amount of authored content or proof that infinite generation is literally endless.

### Milestone exit criteria

A stage can advance when:
- Its essential frameworks exist.
- The basic loops work end to end.
- Required integrations with other systems are in place.
- Critical defects blocking normal use have been addressed.
- A focused validation pass has been performed, with known limitations recorded.

Do not require every planned feature, every content item, perfect balance, or exhaustive edge-case coverage before advancing. Record non-blocking defects and unfinished work as follow-up tasks.

A completed framework may be reopened if a real defect is found that breaks its essential capability or integration. New content requests, balance tuning, and optional polish do not by themselves reopen a completed framework or block later stages.

Keep a separate **ongoing expansion/backlog** for content and refinements that can continue after a stage advances. When planning work, identify whether the task is framework, validation, or expansion, and whether it blocks the current stage. Do not silently turn expansion into a milestone requirement.

## Development priorities

1. Improve the playable world and its visual consistency.
2. Make town buildings, props, paths, and environmental details use the current manifest-driven sprite pipeline.
3. Improve dungeon presentation and combat readability without breaking gameplay.
4. Fix concrete bugs and rough interactions as they are encountered.
5. Keep mobile controls and small-screen UI usable alongside desktop controls.
6. Advance through framework milestones without waiting for the open-ended content backlog to be exhausted.

Do not broaden a task into unrelated redesigns. Ask one direct question only when a missing decision blocks implementation.

## Validation

After a change:

- Check JavaScript syntax and relevant references/manifest entries.
- Check that asset paths and sprite names match the manifests.
- Review affected interactions and rendering paths for regressions.
- Use a browser or available test tooling for visual/behavioral verification when available.
- Clearly state what was changed, what was actually tested, and any remaining limitation.

Validation should be proportional to the change. A focused feature check is sufficient for ordinary work; do not demand exhaustive regression testing for every small change. Record broader test coverage as ongoing validation work.

## Cooperative play

Invited co-op is a future direction, not a current implementation requirement. Do not add networking, accounts, servers, or multiplayer infrastructure unless explicitly requested.

**Working rule:** build on the game that exists. Establish reliable, integrated frameworks; validate their essential loops; then move forward. Keep adding content and improving systems through the ongoing backlog rather than treating an open-ended game as something that must be completely finished before the next stage can begin.
