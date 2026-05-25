# Round 10 — Cursor — JS Module Guide (documentation substitute)

Top-of-file comments were **not** written into `js/*.js` this round because every module is imported through `game.js` with a shared `?v=` tag, and `game.js` is under **Antigravity's active claim**. Bumping only leaf modules would not invalidate browser cache.

Use this guide until a coordinated cache-bust pass adds inline headers.

| Module | Purpose | Public surface | Gotchas |
|--------|---------|----------------|---------|
| `main.js` | Bootstrap: load assets, construct `Game`, start loop | imports only | Bumps with `index.html` |
| `game.js` | Orchestrator: loop, save, draw, combat, UI, bosses, R8 features | `Game` class | ~9.8k LOC; 4-agent conflict zone |
| `world.js` | Tile maps, props, NPC defs, lore stone placements per realm | `World`, `REALM_BIOMES` | Huge authored data tables |
| `player.js` | Movement, weapons, skills, attacks | `Player`, `SKILLS`, `PLAYER_WEAPONS` | `takeDamage` only on player |
| `enemy.js` | Enemy configs, AI classes, bosses | `ENEMY_CONFIGS`, `createEnemy`, boss classes | Sheet paths in configs |
| `assets.js` | Async load all runtime art/audio; matte cleanup | `loadGameAssets()` | Placeholder on missing PNG |
| `exploration.js` | Lore stones, shrines, crystals | `LoreStone`, etc. | Shroud flags on stones |
| `listeningTile.js` | Submerged memory holds | `ListeningTile` | Persists via `listenedMemoryIds` |
| `npc.js` | Elara, Boatman, ambient NPCs | `Elara`, `Boatman`, `AmbientNpc` | Arwen dialog built in `game.js` |
| `input.js` | Keyboard + mouse edge detection | `Input` | `wasLeftClicked` for attacks |
| `camera.js` | Dead-zone follow cam | `Camera` | Smooth lerp |
| `constants.js` | Native res, tile size, DIR enum | exports | Single source of 256×224 |
| `sprite.js` | Sheet draw + `loadImage` | `SpriteSheet`, `loadImage` | Pixelated scaling in game draw |
| `pixelText.js` | Bitmap font renderer | `PixelFont` | UPPERCASE UI constraint |
| `portal.js` | Realm warp zones | `Portal` | Targets `frontier` / `submerged` |
| `tombstone.js` | Checkpoint interactable | `Tombstone` | Separate localStorage checkpoints |
| `treasureChest.js` | Weapon pickups | `TreasureChest` | `weaponChestsOpened` save map |
| `boat.js` | Rideable boat post-sandworm | `Boat` | Gated by `hasBoat` |
| `pillar.js` | Corruption pillars | `Pillar` | Stage array in realm state |
| `aetherFont.js` | Mana regen fonts | `AetherFont` | Cooldown arrays in save |
| `mnemoforge.js` | Stat altars | `Mnemoforge` | One-shot `used` flags |
