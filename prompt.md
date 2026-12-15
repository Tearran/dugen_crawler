# Build: Mobile-First Fantasy Dungeon Crawler Prototype

Act as lead developer. Inspect the existing repository before making changes. Build a working browser game, not a mockup or design document.

## Technology
- HTML5, CSS and vanilla JavaScript.
- HTML Canvas rendering.
- No frameworks, external dependencies or backend.
- Compatible with Android mobile browsers and desktop.
- Suitable for static hosting (GitHub Pages).
- Modular code; separate game mechanics from content.
- Use versioned localStorage for saves.

## Game and World
Create a Diablo-inspired, top-down 2:1 dimetric (isometric-style) game.

Build a small town square with three buildings:
1. **Inn:** Innkeeper, starting point, tutorial and quests.
2. **Blacksmith:** Weapons, armour and equipment.
3. **General Store:** Potions, materials, buying and selling.

Include a task board, training dummy, gathering objects and a road leading toward future dungeon content.

The town is a safe zone.

Use simple, readable placeholder graphics. Implement ground tiles, collision, depth sorting and a camera that follows the player.

## Controls
Desktop: WASD/arrows to move in all eight screen directions: up, down, left, right and the four diagonals. Mouse to interact.

Mobile: Touch-friendly joystick with eight-direction movement, a contextual Action button for nearby gathering nodes/NPCs/buildings, tap interactions and large interface buttons. Combat is automatic: when a valid hostile target enters attack range, the player repeatedly attacks it at a controlled attack interval without any attack button or player input. Attacks stop when no valid target is in range. Diagonal movement must be normalized so it is not faster than straight movement. In the dimetric view, directional input should align with the screen directions (including true horizontal and vertical movement), not just the isometric grid axes. Design inventory and menus for small screens.

## Player and Inventory
Create one playable character with equipment slots.

Item categories:
- Clothing and armour.
- Weapons (swords, hammers, axes).
- Trinkets (rings, amulets).
- Consumables (healing, ability and special potions).
- Tools, materials and quest items.

Starting inventory:
- Basic clothing and leather armour.
- Basic hammer.
- Three healing potions.
- One ability potion.
- Empty trinket slot.

Support picking up, inspecting, equipping, unequipping, using and dropping items.

Separate item definitions from individual item instances. Give every item instance a UUID. Preserve its identity when ownership changes.

## Combat and Damage
Build one reusable damage-volume system. All damage must use it.

Each damage volume supports:
- Shape, size and position.
- Expansion and contraction.
- Duration and tick interval.
- Configurable damage per tick.
- Valid target types.

Visual effects must be independent of damage logic. Support different appearances such as hammer effects, player auras, poison, fire and magical fields.

Prevent duplicate damage to the same target during a single tick.

Implement a test ability that damages the training dummy through an adjustable area around the player. Basic attacks use the same reusable damage-volume system. Basic attacks happen automatically and repeatedly when valid targets are in range; there is no attack button or toggle. The town training dummy is the current test target; future hostile mobs must use the same target interface.

## Economy
Use one currency with copper, silver and gold denominations.

Merchants have limited funds and inventory. Players can buy and sell items.

Example: merchant buys an item for 100 units and resells it for 130.

Use configurable pricing and markup. Transactions must move existing item instances rather than create duplicates. Keep a basic transaction ledger.

## Quests and Tutorial
Teach gameplay through town activities:

1. Meet the innkeeper and learn movement.
2. Visit the blacksmith and equip equipment.
3. Visit the general store and buy or sell something.
4. Attack the training dummy.
5. Test the special ability.
6. Complete a collection and delivery task.

Build a reusable, data-driven task system supporting talking, collecting, delivering, equipping, using items, attacking and exploring. Include repeatable town jobs.

## Saving
Persist character state, inventory, equipment, currency, quests, merchant stock and relevant town state.

Keep storage independent of game logic. Validate saved data and handle corrupted or missing saves gracefully.

## Future Cooperative Design
Do not implement networking yet.

Keep the architecture compatible with optional invited co-op:
- One player hosts and controls the session.
- Guests use host-provided characters and equipment.
- Host validates item creation, loot and transactions.
- Item identity and ownership remain separate concepts.

## Completion Requirements
The game must actually allow me to:
1. Open and play in a browser.
2. Move around town.
3. Interact with all three buildings and NPCs.
4. Use inventory and equipment.
5. Buy and sell items.
6. Use potions.
7. Attack the training dummy and test damage volumes.
8. Accept and complete a task.
9. Save, reload and retain progress.

Test the game and fix errors before declaring completion.

Provide a README with launch instructions, a list of changed files, implemented features and known limitations.

**Priority: Deliver a small, genuinely playable game. Avoid unnecessary complexity and keep the architecture expandable.**