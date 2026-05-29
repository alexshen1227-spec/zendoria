# Living-World Ecosystem — Design & Reference

The "living world" layer that makes Driftmere feel inhabited. Built as a
**deterministic, additive simulation** (`js/ecosystem.js` + `js/wildlife.js`) that
the `Game` drives each frame; it never disturbs the existing entities/combat. All
logic is seeded → reproducible, and unit-tested (`scripts/sim/ecosystem-test.mjs`,
`scripts/sim/wildlife-test.mjs`).

## Performance
Worst case measured in-browser (storm + deep night + full wildlife + predator +
73 rain drops): **~0.16 ms/frame** for full update+render — ~1% of the 16.67 ms
60 FPS budget. The ecosystem is effectively free.

## Subsystems

### Weather (`Weather`)
`clear → rain → storm` Markov cycle. Drives: visual rain (`Game._drawWeather`),
wildlife population + migration, and economy supply. `isWet` convenience getter.
**Tuning:** transition odds + `timer` cadence in `Weather.update`.

### Economy (`Economy`)
Per-good supply/demand → price (`priceOf`, clamped 0.4–2.6× base so prices never go
absurd). `buy`/`sell` move supply. Supply/demand regress toward equilibrium so the
market breathes. **Weather** shapes supply (rain grows `tideHerb`, washes out
`saltCrystal`). **Market events**: occasional shortage (spike) / boom (drop), logged
for chatter. Goods are the item-system materials (ties to `js/items.js`).
**Tuning:** `DEFAULT_GOODS` table, regen rates, `eventTimer`, event magnitudes.

### Factions (`FactionSim`)
Off-screen territory war between `Tideborn / DustClans / Wardens`. Periodic skirmishes
flip territories; each flip enqueues **residual loot** (`pendingLoot`) that the Game
drops near the player as a collectible `ItemPickup`, plus an event in the rolling log
that chatter reads. **Tuning:** territories table, skirmish `timer`, 40% capture odds.

### Wildlife + Predator/Prey (`js/wildlife.js`)
Bioluminescent critters (Boids: separation/alignment/cohesion) that:
- keep a **skittish distance** from the player (flee),
- **bloom at night** / thin in rain (population by time + weather),
- **migrate**, driven faster before storms,
- are hunted by **predator** critters (the food chain): predators chase nearest prey,
  catch → recycle prey + satiate; prey flee predators too.
3 realm species (`tidewisp / dustmote / deepglow`), auto-swapped per realm. Purely
cosmetic (no collision/combat/save). **Tuning:** species table + the constructor
knobs (`maxSpeed`, `perception`, `fleeRange`, `huntSpeed`, `catchRange`, …).

### NPC schedule (`npcActivity`)
Utility-AI: scores `sleep/forge/tavern/wander` against time-of-day, weather, and
threat. Embodied visually as a subtle "z" over villagers at deep night
(`Game._drawNpcActivity`, Quiet-UI gated). **Tuning:** the score weights in `npcActivity`.

### Chatter (`ChatterDirector`)
Builds a *pool* of candidate one-liners (realm-flavored ambient always present;
weather / faction / economy / player-state lines added when relevant) and picks one.
Player-aware (level/gold/kills) and lore-consistent. Rendered as fading bubbles over
NPCs (`Game._updateChatter` / `_drawChatterBubbles`), Quiet-UI gated.

## Integration points (in `js/game.js`)
- `_resetSession`: instantiates `this.ecosystem` + `this.wildlife` + `this.chatterBubbles`.
- `_update` (gameplay only): `ecosystem.update(dt, timeOfDay)` → chatter, wildlife,
  weather FX, faction loot drops.
- `_render`: wildlife under entities; chatter + NPC "z" over entities; rain in screen
  space under the HUD.
- Save: `ecosystem.serialize()` / `restore()` in `_snapshotGame` / `_applySaveData`
  (additive, defensive — old saves lack the field and keep defaults).

## Distant-update throttle
`EcosystemManager.updateEntities(entities, origin, dt, {radius, interval})` — near
entities tick every frame, far ones once per `interval` frames (the perf directive).
Available as a primitive for future large entity sets.

## Accessibility
All visible additions honor settings: chatter + NPC "z" gated by **Quiet UI**; rain +
shake damped by **reduced motion** and off under **motion sickness**.

## Deferred (sim-ready foundations, not yet embodied — need playtest)
- NPC **pathfinding movement** (they compute an activity but don't walk to it).
- A **merchant shop UI** consuming `Economy.priceOf` (the economy is fully ready).
- Wildlife as **interactable** creatures (currently ambient only).

## Extending
Add a good → `DEFAULT_GOODS`. Add a faction/territory → `FactionSim` tables. Add a
wildlife species → `WILDLIFE_SPECIES`. Add chatter → the pools in `ChatterDirector`.
Keep additions **tasteful** (Driftmere's "Lighthouse" restraint) and re-run the two
test suites.
