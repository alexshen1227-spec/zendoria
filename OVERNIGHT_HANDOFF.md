# Overnight Ecosystem Session — Morning Handoff (2026-05-28 → 05-29)

**Where it lives:** all on branch **`agent-sandbox`** (13 commits ahead of `main`).
**Live site (`main`) is untouched** — these are gameplay-*feel* changes that deserve
your playtest before going live.

## What got built (the living world is now genuinely alive)
1. **Wildlife** — bioluminescent critters that flock, scatter from you, migrate, bloom at night / thin in rain (`js/wildlife.js`).
2. **Predator-prey food chain** — hunter critters chase prey; prey flee both you and predators.
3. **Faction loot** — off-screen territory skirmishes drop residual loot that washes up near you.
4. **Visual weather** — rain/storm rendering (accessibility-damped) driven by the weather sim.
5. **Weather-forced migration** — storms drive the flock before the wind.
6. **Player-aware chatter** — NPC bubbles react to your level/gold/kills + realm/weather/economy, lore-consistent.
7. **NPC sleep schedule** — villagers show a subtle "z" at deep night (utility-AI made visible).
8. **Market depth** — economy shortages/booms + weather→supply; merchant prices move.
9. **Save persistence** — economy/factions/weather survive save & load.

## Verification (all green)
- **208 assertions across 11 test suites** — run `node scripts/sim/run-all-tests.mjs`.
- **2-hour soak test** — no NaN/drift over 432k sim steps (`ecosystem-soak-test.mjs`).
- **Combat-sim fidelity** — sim math matches the real `enemy.takeHit` (`combat-sim-test.mjs`).
- **Performance** — worst case (storm + night + full wildlife) ~0.16 ms/frame (~1% of the 60 fps budget).
- **Live gameplay** — drove into a real new game: wildlife visible drifting by the hero, HUD/objective intact, autosave wrote a `ZDS1`-encoded save, **zero console errors**.

## To try it
```
git checkout agent-sandbox
launch.bat        # play on Driftmere — watch the glowing critters near you,
                  # talk to NPCs (chatter), wait for night (more critters + "z"),
                  # let weather roll in (rain)
```

## To ship it (after you're happy)
```
git checkout main && git merge agent-sandbox && git push origin main   # goes live in ~2 min
```

## Deferred on purpose (sim-ready, but need your playtest call — not shipped blind)
- NPC **pathfinding movement** (they decide an activity but don't walk to it yet).
- A **merchant shop UI** consuming the economy prices (economy is fully ready for it).
- Wildlife as **interactable** creatures (ambient only today).

Full design details: `ECOSYSTEM.md`. Per-change rationale: the `agent-sandbox` git log.
