# ASSET MANIFEST — Engine Overhaul (agent-sandbox)

Running log of **newly created files** and **missing/needed asset directories** produced by the systemic overhaul. Grows as work proceeds.

## New code files
| File | Purpose | Status |
|------|---------|--------|
| `.claude/launch.json` | Preview dev-server config (python http.server 8765) | pre-existing |
| `scripts/sim/combat-sim.mjs` | Deterministic combat-balance simulation (Task 4); importable (guarded main) | created |
| `scripts/sim/combat-sim-test.mjs` | Combat-sim fidelity test vs real enemy.takeHit (14 assertions) | created |
| `scripts/sim/combat-sim-results.json` | Full sweep data (generated) | generated |
| `scripts/sim/combat-tuning-proposals.json` | Auto-tuner output (0 = balance healthy) | generated |
| `js/worldState.js` | Central flag/counter/quest manager + dialogue token parser (Task 7) | created |
| `scripts/sim/worldstate-test.mjs` | WorldState unit test (34 assertions, all pass) | created |
| `js/items.js` | Item framework: registry, Inventory, ItemPickup, useItem, procedural icons (Task 5) | created |
| `scripts/sim/items-test.mjs` | Item/Inventory unit test (20 assertions, all pass) | created |
| `scripts/gen_item_placeholders.py` | Generates 32×32 placeholder item icons | created |
| `js/saveCodec.js` | Save serialization: obfuscation + integrity + legacy compat (Task 3) | created |
| `js/gameData.js` | Loads external balance JSON + defensive runtime overlay (Task 3) | created |
| `scripts/extract_game_data.mjs` | Extracts tunable data from JS → data/*.json | created |
| `scripts/sim/savecodec-test.mjs` | Save codec unit test (14 assertions, all pass) | created |
| `scripts/sim/gamedata-test.mjs` | Data overlay + sync validation test (9 assertions) | created |
| `js/screenShake.js` | Noise/trauma screen-shake utility (Task 9) | created |
| `js/particleFx.js` | Pooled spell/dust particle presets (Task 9) | created |
| `scripts/sim/vfx-test.mjs` | Screen-shake + particle preset unit test (30 assertions) | created |
| `js/sfxPool.js` | Generalized pooled-SFX manager + preload (Task 8) | created |
| `scripts/sim/sfxpool-test.mjs` | SFX pool/manager unit test (15 assertions) | created |
| `js/ecosystem.js` | Living-world sim: weather/economy/factions/utility-AI/Boids/chatter (Task 10) | created |
| `scripts/sim/ecosystem-test.mjs` | Ecosystem unit test (36 assertions, all pass) | created |
| `scripts/sim/ecosystem-soak-test.mjs` | 2h-game-time soak/stability test (7 assertions) | created |
| `js/gameClock.js` | Deterministic dt timing — first extracted engine module (Task 1) | created |
| `scripts/sim/gameclock-test.mjs` | GameClock unit test (11 assertions, all pass) | created |
| `scripts/audit_sprite_grids.py` | Sprite-sheet dimension + fidelity audit tool (Task 6) | created |
| `js/wildlife.js` | Ambient bioluminescent wildlife (Boids, flee, migrate, day/weather) | created |
| `scripts/sim/wildlife-test.mjs` | Wildlife unit test (22 assertions, all pass) | created |
| `scripts/sim/run-all-tests.mjs` | One-command regression runner (auto-discovers suites) | created |
| `scripts/sim/npc-wander-test.mjs` | Ambient NPC wander unit test (10 assertions, all pass) | created |

## New data / config files (JSON)
| File | Purpose | Status |
|------|---------|--------|
| `data/enemies.json` | Externalized enemy balance (13 enemies) — overlaid at boot | created |
| `data/weapons.json` | Externalized weapon balance (4 weapons) | created |
| `data/progression.json` | XP curve + level table | created |

## New documentation files
| File | Purpose | Status |
|------|---------|--------|
| `BLOCKERS.md` | Loop-breaker log | created |
| `ASSET_MANIFEST.md` | This file | created |
| `COMBAT_SIM_REPORT.md` | Combat balance report (Task 4) | created |
| `ITEM_PROMPTS.md` | Item art pipeline + per-item generation prompts (Task 5) | created |
| `PERF_REPORT.md` | Performance measurements + optimization rationale (Task 2) | created |
| `AUDIO_WISH_LIST.md` | Needed SFX/music tracks (no web streaming) (Task 8) | created |
| `SPRITE_AUDIT.md` | Sprite dimension inventory + fidelity verdict (Task 6, generated) | generated |
| `ECOSYSTEM.md` | Living-world ecosystem design & reference (overnight deepening) | created |
| `OVERNIGHT_HANDOFF.md` | Morning handoff summary of the overnight session | created |
| `ANIMATION_NEEDS.md` | Sprites/animations behaviors want but don't have yet (NPC walk-cycles) | created |

## Missing / needed asset directories
| Path | Needed for | Notes |
|------|------------|-------|
| `assets/tiles/` | (none) | Does not exist — terrain is procedural in `js/world.js`. Not a gap. |
| `data/` | External balance JSON (Task 3) | **CREATED** — enemies/weapons/progression. Regenerate via `node scripts/extract_game_data.mjs`. |
| `assets/items/` | Item system (Task 5) | **CREATED** — 10 procedural 32×32 placeholder PNGs (`scripts/gen_item_placeholders.py`). Real art prompts in `ITEM_PROMPTS.md`. Not yet wired into `assets.js` loader (game draws procedural icons; wiring is an optional documented step). |

## Audio needs
See `AUDIO_WISH_LIST.md` (tracks needed but not present; nothing streamed from web).
