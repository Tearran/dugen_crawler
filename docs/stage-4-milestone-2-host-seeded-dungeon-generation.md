# Stage 4 — Milestone 2: Host-Seeded Dungeon Generation

**Status:** Planned  
**Work type:** Multiplayer framework  
**Scope:** Generate the same static dungeon on the host and guest from the host's dungeon seed.  
**Production rule:** Work in an isolated test page first. Do not integrate into `index.html` until the milestone has been implemented and validated separately.

## Purpose

The Town multiplayer prototype has established that two players can connect, see one another, and exchange movement updates. The next step is to let a guest follow the host into the dungeon and generate the same dungeon locally.

The host sends the seed and the generation identity. The guest runs the existing dungeon generator with those values. The game does not need to transmit the complete map.

This is a continuation of **Stage 4 — Multiplayer framework**. It does not change the overall five-stage roadmap or start Stage 5 (Operational framework).

## What the milestone establishes

1. A host session has one authoritative world seed for that session.
2. When the host enters a dungeon depth, the host sends the guest the dungeon identity, depth, generation version, and exact level seed.
3. The guest generates that level locally using the received values.
4. Both clients produce matching static dungeon geometry and matching initial generated enemy identities and spawn positions.
5. The guest can move around the generated level and see the host's player presence using the existing multiplayer movement system.
6. Leaving the dungeon and returning to Town does not merge or overwrite either player's solo save.

## Existing code foundation

The current game already has useful pieces for this approach:

- `DungeonManager` stores a `worldSeed` and derives a depth-specific seed from the world seed, dungeon ID, depth, and `GENERATION_VERSION`.
- `generateLevel(seed, depth)` uses `seededRandom(seed)` to create the room and corridor layout.
- Initial crypt enemy creation receives a seed derived from the level seed.
- Dungeon generation has an explicit generation version, currently `7` in the inspected source.

These are promising foundations, not proof that every generated result is already identical across separate clients. The implementation must verify the full generation path and remove any unseeded randomness that affects static dungeon output.

## Session seed handoff

The host's session data should include, at minimum:

- Protocol/message version.
- Host world seed.
- Dungeon ID.
- Dungeon depth.
- Exact level seed.
- Dungeon generation version.

The guest must use the received level seed rather than generating a new one from its own solo save.

If the guest does not support the host's generation version or receives invalid seed data, it must not silently generate a different dungeon. It should report that the guest's game version is incompatible with the host session.

The seed is session data. Receiving it must not replace the guest's saved world seed or write host progression into the guest's solo save.

## Authority and boundaries

For this milestone:

- The host is authoritative for the session's world identity, dungeon selection, and depth transitions.
- Both clients generate the static level locally from the same generation inputs.
- The existing multiplayer connection continues to exchange player presence and movement.
- The host does not transmit the complete map.
- This milestone does **not** synchronise live enemy AI, enemy health, combat results, loot drops or collection, opened doors, switches, destructible objects, or other changing dungeon state.
- It does not synchronise inventory, equipment, quests, guild progression, character stats, or solo-save data.
- Town multiplayer must continue to work as it does now.
- Multiplayer remains optional and invited; this is not an MMO or public matchmaking system.

Matching seeds do not by themselves synchronise changing gameplay. Those systems require later, separately scoped milestones with explicit authority and state-update rules.

## Implementation sequence

1. Keep the working Town multiplayer test intact as the rollback point.
2. Create a separate dungeon multiplayer test page or isolated copy. Do not modify production `index.html`.
3. Inspect the full dungeon generation path, including room layout, stairs, walls, enemy templates, enemy IDs, and initial enemy positions.
4. Confirm every random choice that affects the generated level is derived from the supplied seed. Separate static generation randomness from runtime randomness such as enemy behaviour and loot rolls.
5. Add a versioned host-to-guest dungeon-entry message carrying the session seed and level identity.
6. Make the guest generate from the received level seed and verify matching output before enabling normal movement in that level.
7. Test return to Town, reconnect behaviour, and save isolation.
8. Record results and known limitations before considering production integration.

## Acceptance tests

The milestone is complete when all of the following pass:

- **Same session seed:** Host and guest use the exact same host-provided world and level seed values.
- **Same generated layout:** The same dungeon ID, depth, and generation version produce identical room cells, corridors, walls, stairs, and other static layout data on both devices.
- **Same initial enemy placement:** The same generated enemy set, stable IDs, types, and initial spawn positions appear on both devices before either player interacts with them.
- **Different solo saves remain separate:** The guest's saved world seed, character, inventory, progression, and dungeon progress remain unchanged by joining the host session.
- **Depth transition:** When the host changes dungeon depth, the guest receives the new level identity and generates the matching next level.
- **Return to Town:** Both players can return to Town and continue seeing one another.
- **Reconnect:** A guest who disconnects and rejoins the same active host session receives the current session seed and current dungeon identity, rather than creating a different world.
- **Version mismatch:** An unsupported generation version is detected and reported; the guest does not silently enter a mismatched level.
- **Existing Town behaviour:** Hosting, joining, movement, Settings controls, and leaving still work as validated in the Town prototype.

Record the devices/browsers used and the actual results. Do not mark a test passed based only on code inspection.

## Explicitly out of scope

The following are later multiplayer work, not requirements for this milestone:

- Shared enemy movement and AI after generation.
- Shared damage, enemy health, death, and combat rewards.
- Shared loot creation, pickup, and ownership.
- Synchronised doors, switches, destructible objects, and other mutable world state.
- Party systems, matchmaking, accounts, chat expansion, or MMO infrastructure.
- Production integration into `index.html`.

## Completion definition

This milestone establishes that two clients can independently generate the same host-selected dungeon level and occupy it together without exchanging the full map or contaminating either solo save.

Once validated, the next multiplayer milestone can address synchronised enemy and combat state. The exact scope should be documented separately after this milestone's results are known.
