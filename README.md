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

This is an evolving game project, not a finished release. Features, balance, art, maps, and interface are actively being built and revised.

Art assets are stored in `assets/`. Sprite atlas definitions are maintained in JSON manifests alongside their related asset folders. The game reads these manifests at runtime so sprite regions and names can be adjusted without hardcoding atlas coordinates throughout the renderer.

Saves are stored locally in the browser and may not remain compatible between development versions. There is currently no formal release schedule or compatibility guarantee.

## Milestone guide

The roadmap is organized around larger outcomes. Individual implementation tasks and their acceptance checklists belong in GitHub Issues. Status below reflects the current development state; a milestone is not considered finished merely because its basic system exists.

| # | Milestone | Status | Progress |
|---|---|---|---|
| 1 | Movement and isometric world foundation | **Complete** | Core movement, dimetric world coordinates, and the foundational world renderer are in place. |
| 2 | Player combat and damage | **Complete** | Player attacks, damage handling, and reusable damage-volume foundations are implemented. |
| 3 | Enemies and loot | **Core complete** | Enemy encounters, drops, and the basic loot loop work. More enemy content and balance remain ongoing work. |
| 4 | Inventory and equipment | **In progress** | Inventory, equipment slots, item use, and equipment progression exist. Continue auditing interactions, balance, and visual presentation. |
| 5 | Dungeon levels and exploration | **In progress** | Generated, persistent crypt depths and world-zone transitions are implemented. Continue testing exploration flow, depth progression, and zone content. |
| 6 | Merchants and economy | **In progress** | Merchant access, buying/selling, currency, and crafting-related shop flows are implemented. Continue balancing prices, stock, and the overall economy. |
| 7 | Guild tasks and character progression | **Current milestone** | Guild trial and membership flow, progression discoveries, separate Combat/Smithing/Alchemy tracks, ranks, and practice-based XP foundations are implemented. Combat attribute growth and broader progression testing remain. |
| 8 | Cooperative multiplayer | **Not started** | Optional co-op is planned after the solo game systems are stable. |
| 9 | Saving and persistence | **Core implemented; validation ongoing** | Local save/load covers player and progression state. Continue checking save restoration and compatibility as systems change. |
| 10 | Advertising and rewards | **Not started** | Monetization and reward systems are deferred until the game loop and progression are established. |

### Current milestone: 7 — Guild tasks and character progression

**Implemented foundations**
- Guild trial begins when the player first approaches the Crypt portal; the Guild Master owns the trial and membership handoff.
- Accepting the trial grants Crypt access. Clearing Depth 1 makes the trial ready to report; returning to the Guild Master completes membership and discovers Combat.
- Combat practice awards weighted progression from encounters, with depth and enemy difficulty contributing to the award.
- Smithing and Alchemy are independent disciplines with their own discovery, XP, ranks, and discipline-specific benefits.
- Smithing focuses on gathering, material assessment, and salvage. Alchemy focuses on extraction, purification, controlled experiments, and material/Ash efficiency.
- Quest, discovery, and progression state are included in local saving.

**Remaining work**
- Implement and balance automatic Combat attribute growth from meaningful practice: Vitality, Defence, Weapon skill, and Recovery.
- Test the complete first-time Guild journey, including portal trigger, trial acceptance, Depth 1 clear, return, and membership claim.
- Continue testing independent Smithing and Alchemy learning, XP, rank benefits, and their interactions with crafting and merchants.
- Verify progression notifications, journal updates, save restoration, and edge cases through actual gameplay.

### Cross-cutting visual and engineering work

Visual integration continues alongside the gameplay milestones. The actor atlas and manifest-based sprite definitions are in place; town ground-atlas integration and the first deterministic decoration pass are complete. Remaining visual work includes finishing and verifying the needed environment/structure assets, checking alignment and depth sorting in-game, and removing obsolete assets only after confirming they are no longer referenced.

Current engineering follow-ups are tracked in GitHub Issues:
- [#1 — Add repeatable pre-commit validation for the browser game](https://github.com/Tearran/dugen_crawler/issues/1)
- [#2 — Define and document shared world/sprite ground-anchor conventions](https://github.com/Tearran/dugen_crawler/issues/2)
- [#3 — Audit testing.html and establish a regression test plan](https://github.com/Tearran/dugen_crawler/issues/3)

## Project structure

- `index.html` — game interface, rendering, and game logic.
- `assets/` — sprite atlases and related art.
- `assets/*/manifest.json` — named sprite and animation-frame definitions.

## Contributing and feedback

Development is currently focused on building and testing the core game. Bug reports, gameplay feedback, and suggestions are welcome through the repository's GitHub issues.
