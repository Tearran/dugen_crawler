# Dugen Crawler

A small, playable town prototype built with HTML Canvas, CSS and vanilla JavaScript.

## Run

Open `index.html` in a modern browser, or serve this directory with a static HTTP server. It is suitable for GitHub Pages. There is no build step, backend or external library.

## Controls

- Desktop: WASD or arrow keys to move; click nearby town objects to interact.
- Mobile: use the on-screen joystick; tap nearby town objects.
- Pack: inspect, equip, use or drop items.
- Tasks: view and accept the town delivery job.
- Attack: strike the training dummy at close range.
- Ability: release an expanding area damage field around the player.
- Save: write progress to versioned browser storage. The game loads a valid save automatically.

## Implemented

- 2:1 dimetric-style town ground, three buildings, task board, training dummy, herb patch, ore vein and road toward future dungeon content.
- Camera follow, depth sorting, keyboard and touch movement, building collision and tap interaction.
- Starter clothing, leather armour, hammer, three healing potions and one ability potion.
- Separate item definitions and UUID item instances. Items retain their identity as they move between inventory, equipment and merchant stock.
- Equipment slots for body armour, weapon and trinket.
- Healing and energy consumables.
- Copper, silver and gold denominations represented as a single integer currency balance.
- Merchant stock, limited merchant funds, configurable 30% markup, 25% resale value and a transaction ledger.
- Reusable timed damage-volume implementation with shape, expansion, duration, tick interval, damage and target filtering. Ability visuals are rendered separately from damage application.
- Town activity flags, an accepted, repeatable herb-gathering and delivery job, and progress tracking for the tutorial activities, including talking, equipping, trading, attacking, using consumables, gathering, delivery and exploration.
- Versioned localStorage save/load with structural validation and recovery from invalid save data.

## Known limitations

- This is a town prototype, not a complete RPG. There are no dungeon levels, hostile enemies, character classes, sound, animations beyond the test ability field, or online co-op.
- The task system currently demonstrates the town tutorial and one gather-and-deliver job; it is not yet a general-purpose quest editor.
- Resource nodes become available again after a short delay while the page remains open.
- Graphics are readable placeholder shapes, not final art.
- Browser storage is local to the browser and device. Clearing site data removes local saves.

## Testing status

JavaScript syntax and a simulated browser run were checked after the rebuild. The simulation verified startup, Pack opening, hammer equipping, saving, keyboard movement and area-ability damage to the dummy. Functional testing in a real Android browser has not yet been completed.