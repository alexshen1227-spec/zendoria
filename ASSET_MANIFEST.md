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

## New data / config files (JSON)
| File | Purpose | Status |
|------|---------|--------|

## New documentation files
| File | Purpose | Status |
|------|---------|--------|
| `BLOCKERS.md` | Loop-breaker log | created |
| `ASSET_MANIFEST.md` | This file | created |
| `COMBAT_SIM_REPORT.md` | Combat balance report (Task 4) | created |

## Missing / needed asset directories
| Path | Needed for | Notes |
|------|------------|-------|
| `assets/tiles/` | (none) | Does not exist — terrain is procedural in `js/world.js`. Not a gap. |
| `assets/items/` | Item system (Task 5) | **MISSING** — will hold placeholder item textures. See `ITEM_PROMPTS.md`. |

## Audio needs
See `AUDIO_WISH_LIST.md` (tracks needed but not present; nothing streamed from web).
