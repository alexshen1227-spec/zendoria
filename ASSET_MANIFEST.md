# ASSET MANIFEST — Engine Overhaul (agent-sandbox)

Running log of **newly created files** and **missing/needed asset directories** produced by the systemic overhaul. Grows as work proceeds.

## New code files
| File | Purpose | Status |
|------|---------|--------|
| `.claude/launch.json` | Preview dev-server config (python http.server 8765) | pre-existing |
| `scripts/sim/combat-sim.mjs` | Deterministic combat-balance simulation (Task 4) | created |
| `scripts/sim/combat-sim-results.json` | Full sweep data (generated) | generated |
| `scripts/sim/combat-tuning-proposals.json` | Auto-tuner output (0 = balance healthy) | generated |
| `js/worldState.js` | Central flag/counter/quest manager + dialogue token parser (Task 7) | created |
| `scripts/sim/worldstate-test.mjs` | WorldState unit test (34 assertions, all pass) | created |
| `js/items.js` | Item framework: registry, Inventory, ItemPickup, useItem, procedural icons (Task 5) | created |
| `scripts/sim/items-test.mjs` | Item/Inventory unit test (20 assertions, all pass) | created |
| `scripts/gen_item_placeholders.py` | Generates 32×32 placeholder item icons | created |

## New data / config files (JSON)
| File | Purpose | Status |
|------|---------|--------|

## New documentation files
| File | Purpose | Status |
|------|---------|--------|
| `BLOCKERS.md` | Loop-breaker log | created |
| `ASSET_MANIFEST.md` | This file | created |
| `COMBAT_SIM_REPORT.md` | Combat balance report (Task 4) | created |
| `ITEM_PROMPTS.md` | Item art pipeline + per-item generation prompts (Task 5) | created |

## Missing / needed asset directories
| Path | Needed for | Notes |
|------|------------|-------|
| `assets/tiles/` | (none) | Does not exist — terrain is procedural in `js/world.js`. Not a gap. |
| `assets/items/` | Item system (Task 5) | **CREATED** — 10 procedural 32×32 placeholder PNGs (`scripts/gen_item_placeholders.py`). Real art prompts in `ITEM_PROMPTS.md`. Not yet wired into `assets.js` loader (game draws procedural icons; wiring is an optional documented step). |

## Audio needs
See `AUDIO_WISH_LIST.md` (tracks needed but not present; nothing streamed from web).
