# Sanctum of Ash

A browser-based, top-down action RPG in active development.

The project is being built as a solo-first adventure, with exploration, combat, equipment, items, crafting, quests, and a growing world. Optional co-op is a longer-term direction; multiplayer is not implemented yet.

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

## Development status

This is an evolving, open-ended game project, not a finished release. Features, balance, art, maps, and interface will continue to be built and revised. The game has no fixed content-completion endpoint: dungeon depths, enemies, items, recipes, quests, and world content can keep growing.

The roadmap therefore uses **framework-first milestones**. A milestone is about establishing and integrating a system's essential capabilities, not exhausting all possible content or polishing every detail. Additional content and refinements continue in an ongoing expansion backlog after the relevant framework is established.

Art assets are stored in `assets/`. Sprite atlas definitions are maintained in JSON manifests alongside their related asset folders. The game reads these manifests at runtime so sprite regions and names can be adjusted without hardcoding atlas coordinates throughout the renderer.

Saves are stored locally in the browser and may not remain compatible between development versions. There is currently no formal release schedule or compatibility guarantee.

## Development stages

Each feature is tracked as one of three work types:

- **Framework:** the minimum capability required for a system to function and integrate with the rest of the game.
- **Validation:** focused testing that confirms the essential gameplay loop works.
- **Expansion:** additional content, balance, polish, and optional refinements.

A stage advances when its essential frameworks exist, their basic loops work end to end, required integrations are in place, critical blockers are addressed, and a focused validation pass has been performed. It does not wait for every planned feature, content item, balance adjustment, or optional refinement.

| # | Stage | Status | Scope |
|---|---|---|---|
| 1 | Playable foundation | **Established** | Movement, world navigation, Town, Underworld, Adventure, basic combat, and dungeon generation. |
| 2 | Core game systems | **Established; validation ongoing** | Inventory, equipment, loot, merchants, currency, crafting, professions, and saving. |
| 3 | Progression framework | **Current stage** | Guild tasks, discovery, skill unlocks, attribute development, recipe unlocks, rewards, and progression notifications. |
| 4 | Multiplayer framework | **Later stage** | Foundations for invited cooperative play. This is not a plan to build an MMO. |
| 5 | Operational framework | **Later stage** | Deployment, performance, mobile compatibility, security, monetization, and operational requirements. |

### Current stage: 3 — Progression framework

**Framework foundations already in place**
- Guild trial and membership flow.
- Progression discovery foundation and independent Combat, Smithing, and Alchemy tracks.
- Smithing and Alchemy station interactions with separate discipline-specific starter recipes.
- Warden's Edge is the Smithing starter recipe; Lesser Healing Potion is the Alchemy starter recipe.
- Other recipes remain locked until their progression tasks are designed.
- Combat practice progression foundations and difficulty/depth-weighted practice.
- Quest, discovery, and progression state are included in local saving.

**Current framework work**
- Complete and validate automatic Combat attribute development from meaningful practice, including Vitality, Defence, Weapon Skill, and Recovery.
- Validate the first-time Guild journey and the core discovery/unlock loops for Combat, Smithing, and Alchemy.
- Verify recipe unlocks, station access, progression notifications, journal updates, and save restoration as one connected progression loop.

These are framework and validation tasks. The stage does not require a complete profession catalogue, every possible attribute or rank, or a finished balance pass.

## Ongoing expansion backlog

Work that can continue without blocking stage advancement includes:

- Additional dungeon depths, room variations, enemies, bosses, loot, and environmental content.
- More weapons, armor, consumables, crafting recipes, materials, and profession tasks.
- Additional quests, Guild activities, progression ranks, rewards, and character development.
- Economy and combat balance, visual polish, interface refinements, and performance improvements.

A genuine defect that breaks an essential framework can reopen that framework for repair. New content, balance tuning, and optional polish do not by themselves reopen a completed stage.

## Cross-cutting visual and engineering work

Visual integration continues alongside the gameplay stages. The actor atlas and manifest-based sprite definitions are in place; town ground-atlas integration and the first deterministic decoration pass are complete. Remaining visual work includes finishing and verifying needed environment/structure assets, checking alignment and depth sorting in-game, and removing obsolete assets only after confirming they are no longer referenced.

Current engineering follow-ups are tracked in GitHub Issues:
- [#1 — Add repeatable pre-commit validation for the browser game](https://github.com/Tearran/dugen_crawler/issues/1) — still relevant; no validation script or CI workflow is present in the current repository root.
- [#2 — Define and document shared world/sprite ground-anchor conventions](https://github.com/Tearran/dugen_crawler/issues/2) — narrowed to documenting and visually validating the existing renderer-specific anchor conventions; no broad renderer rewrite is implied.
- [#3 — Audit the regression-test approach and establish a repeatable test plan](https://github.com/Tearran/dugen_crawler/issues/3)

## Project structure

- `index.html` — game interface, rendering, and game logic.
- `assets/` — sprite atlases and related art.
- `assets/*/manifest.json` — named sprite and animation-frame definitions.

## Contributing and feedback

Development is focused on establishing and validating the core game frameworks while expanding the world and content over time. Bug reports, gameplay feedback, and suggestions are welcome through the repository's GitHub issues.
