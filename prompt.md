# Project: Cooperative Fantasy Dungeon Crawler — First Playable Prototype

Act as the lead game developer. Build a working, browser-playable prototype of a mobile-first, Diablo-inspired top-down dungeon crawler.

The immediate objective is a playable town hub that establishes the reusable foundations of the larger game.

Do not build an MMO. Do not overengineer. Prioritize a working game that can be tested in a mobile browser.

## 1. Technical requirements

- Use HTML5, CSS and vanilla JavaScript.
- Use HTML Canvas for the game world.
- No frameworks, external libraries, build systems or external services.
- No backend required for this prototype.
- Make the project suitable for static hosting, including GitHub Pages.
- Keep code organized into logical systems and separate game content from game mechanics.
- Use readable names, straightforward functions and comments where they clarify important behavior.
- Support modern desktop and mobile browsers.
- Include a README with instructions for running and testing the game.

Do not replace existing project files blindly. Inspect the repository first, preserve useful existing work, and explain any structural changes.

## 2. Camera and world

Use a fixed, angled top-down 2:1 dimetric perspective, similar to classic Diablo-style games.

- 2D world with diamond-shaped ground tiles.
- Depth sorting for characters and objects.
- Player movement with collision detection.
- Buildings, paths, ground details and interactive objects.
- Camera follows the player where appropriate.
- Responsive rendering for mobile screens.

Use simple placeholder artwork drawn with Canvas shapes and gradients. Prioritize recognizable objects and readable gameplay over detailed artwork.

## 3. Starting location: Town Square

Create a small town with three buildings arranged around a central square.

### The Inn
- Innkeeper NPC.
- Starting point for the player.
- Tutorial introduction.
- Quest and task interactions.

### The Blacksmith
- Equipment inventory.
- Weapon and armour information.
- Equip and unequip equipment.
- Repair functionality can be added later.

### The General Store
- Buy and sell items.
- Consumables and materials.
- Merchant inventory and currency.

Also include:
- A town task board.
- A training area with a practice dummy.
- A few gathering objects for simple collection tasks.
- A visible road or exit suggesting where future dungeon content will connect.

The town is a safe zone. No hostile creatures or uncontrolled combat.

## 4. Player and controls

Create one playable character.

Desktop:
- WASD or arrow keys for movement.
- Mouse for selecting and interacting.

Mobile:
- Touch-friendly movement controls.
- Tap interactive objects and NPCs.
- Large, accessible buttons.
- Inventory and equipment interfaces designed for touch.

Avoid tiny controls and unnecessary menus.

## 5. Inventory and item system

Separate item definitions from individual item instances.

Every individual item instance receives a UUID.

An item definition describes what an item is. An item instance describes one particular copy of that item.

Item categories:

- Clothing: tunic, trousers, boots and gloves.
- Armour: protective equipment.
- Weapons: swords, hammers, axes and other weapons.
- Trinkets: rings, amulets and charms.
- Consumables: healing, ability and special potions.
- Tools: hammers and gathering tools.
- Materials: crafting resources and monster drops.
- Quest items: objects required by tasks.

Create equipment slots and a basic inventory interface.

Initial character equipment:
- Basic clothing.
- Basic leather armour.
- One basic starter weapon, using a hammer as the initial placeholder.
- Three healing potions.
- One ability potion.
- Empty trinket slot.
- No additional tools initially.

Allow players to:
- Pick up items.
- View item descriptions and properties.
- Equip and unequip equipment.
- Use consumables by tapping.
- Drop items.
- Sell items to merchants.

Use item definitions to control properties such as rarity, value, damage, protection, durability and usable effects.

## 6. Universal damage-volume system

This is an important architectural foundation.

All damage must pass through one reusable damage system.

A damage volume defines:
- Shape and dimensions.
- Position and offset.
- Expansion and contraction.
- Duration.
- Damage amount per tick.
- Tick interval.
- Valid target types.

The damage volume determines where damage can occur. Graphics never independently cause damage.

Separate the visual effect from the damage logic.

For example:
- A spinning hammer animation.
- A magical aura surrounding a player.
- A swelling spell effect.
- Fire, poison or frost fields.
- Expanding shockwaves.

These are different visual representations using the same damage-volume system.

Prevent the same target from receiving duplicate damage during one tick from the same effect.

Include one test ability that creates an area around the player and damages the training dummy over time. Make its size, duration, tick interval and damage configurable.

## 7. Merchant and currency system

Use one underlying currency with copper, silver and gold denominations.

Keep denomination conversion configurable.

Merchants have:
- Their own inventory.
- Limited available funds.
- Buy and sell prices.
- A configurable resale markup.

Transaction example:

- Player sells an item to the merchant for 100 currency units.
- Merchant adds it to inventory.
- Merchant offers it for 130 units.
- Another player could eventually purchase that same item.

For now, implement the merchant transaction locally.

Items must retain their UUID when ownership changes. Buying, selling and transferring must not create accidental duplicate instances.

Record important transactions in a simple ledger.

## 8. Tutorial and town tasks

Teach actual game mechanics through gameplay rather than separate instructional screens.

Create a short tutorial:

1. Meet the innkeeper and learn movement and interaction.
2. Visit the blacksmith and equip a weapon and armour.
3. Visit the general store and learn buying and selling.
4. Visit the training area and attack the dummy.
5. Test the special damage-volume ability.
6. Complete a simple collection and delivery task.

Add a basic reusable quest/task system.

Task types should include:
- Talk to an NPC.
- Collect items.
- Deliver items.
- Equip an item.
- Use a consumable.
- Attack a target.
- Defeat enemies (future use).
- Explore an area (future use).

Tasks should be defined as data wherever practical, so additional quests can be added without rewriting the quest system.

Include a few repeatable town jobs.

## 9. Saving and persistence

Use versioned browser localStorage for the initial prototype.

Save:
- Character state.
- Inventory and equipment.
- Currency.
- Quest progress.
- Merchant stock and funds.
- Relevant town state.

Keep persistence separate from game mechanics so a different storage system can be introduced later.

Validate saved data when loading. Handle missing or invalid saves gracefully.

Do not claim that browser-local data is secure against malicious modification.

## 10. Future cooperative architecture

Do not implement network multiplayer in this first build.

However, design the systems with these future principles:

- One player hosts the session.
- The host is authoritative over the session.
- Guests join with host-provided characters and equipment.
- Guests do not import arbitrary inventories.
- The host controls item creation, loot awards and transactions.
- Item identity and ownership are separate concepts.
- Important transactions can be validated and recorded.

Keep these boundaries in mind without adding networking complexity now.

## 11. Completion criteria

The prototype is not complete merely because the page loads.

I must be able to:

1. Open the game in a browser.
2. Move around the town.
3. Interact with all three buildings.
4. Talk to the innkeeper.
5. Open and use the inventory.
6. Equip and unequip equipment.
7. Buy and sell items.
8. Use healing and ability potions.
9. Attack the training dummy.
10. See the damage-volume ability work.
11. Accept and complete a town task.
12. Save, reload and retain progress.

Test the important interactions and fix errors before declaring completion.

At the end, provide:
- A summary of what was implemented.
- The files created or changed.
- Known limitations.
- Exact instructions for opening and playing the game in a browser.

**Development priority:** Make a small, functioning game first. Keep the architecture expandable, but do not sacrifice playability to build systems that the prototype does not yet need.