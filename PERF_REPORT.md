# Performance Report — Zendoria (overhaul Task 2)

**TL;DR: The game is *far* under the 60 FPS budget — ~0.3 ms/frame against a 16.67 ms
budget (~2% utilised, ~50× headroom).** There is no performance problem to fix. This
report documents the real measurements, the one safe allocation-hygiene optimisation
applied, and an explicit, reasoned decision *not* to rewrite delicate render code for
a non-problem.

## Measurement method
Measured live in-browser (Chromium via the preview harness) on the loaded Driftmere
realm using the dev hook: timed `Game._update(1/60) + Game._render()` per iteration
over 180 frames after a warm-up. This is the full simulation + render cost per frame.

### Results (Driftmere, representative load)
| Metric | Value |
|--------|-------|
| Frame budget @ 60 FPS | 16.67 ms |
| **Update+render avg** | **0.31 ms** |
| Update+render median | 0.20 ms |
| Update+render p95 | 0.90 ms |
| Update+render max (spike) | 3.0 ms |
| **Budget utilisation** | **~2%** |

### Scene complexity at measurement
4 enemies · 11 NPCs · 22 lore stones · 37 décor props · 11 structures · 0 particles
(idle). Worst observed gameplay loads (combat + particle bursts) remain well within
budget given the per-frame cost above and the 256-particle cap.

**Conclusion:** 60 FPS is met with enormous headroom on the loaded content. The frame
is not CPU-bound; the dominant cost is Canvas2D blits, already viewport-culled
(`world.getVisibleProps/Structures`).

## Hot-path allocation inventory (from code recon)
The user flagged high-frequency `.filter`/`.map` in loops. Full inventory found:

| Location | Pattern | Frequency | Verdict |
|----------|---------|-----------|---------|
| `_update` dead-enemy cull | `enemies = enemies.filter(...)` | every frame | **OPTIMISED** ↓ |
| `_drawEntitiesSorted` | `const drawables = []` + closure/entity + `.sort()` | every frame | **Left as-is** (see below) |
| `_updateEnemySpawners` | `enemies.filter(isAlive)` nested | every frame (when spawners active) | Left — n≈4, O(n²) trivial at this scale |
| `_getMapMarkers` (minimap) | `.filter().map()` | every HUD frame | Left — ~10–20 markers, negligible |
| `_drawHUD` text layout | `.forEach`/`.map`/spread | every frame | Left — arrays ≤8, pure churn to convert |
| `_drawLoreReadout` | `.map`/`.forEach` | when readout active | Left — ≤6 lines |

## Optimisation applied
**In-place enemy compaction** (`_update`). Replaced the per-frame
`this.enemies = this.enemies.filter(e => e.state !== 'dead')` (which allocates a new
array every frame) with a write-index `for`-loop that compacts in place and sets
`.length`. Keeps the **same array reference** (no realloc, no GC churn, no risk of
stale references elsewhere) and preserves order.

Verified in-browser: a dead enemy is culled (4→3), no dead survive, the array
reference is stable, and frame timing is unchanged (still ~0.3 ms median).

## Deliberately NOT changed (with rationale)
- **`_drawEntitiesSorted` closure/array allocation.** This is the single largest
  per-frame allocation, *but*: (1) the frame is at ~2% budget, so it is invisible in
  practice; (2) de-closuring requires rewriting ~260 lines of carefully-ordered draw
  code (each drawable currently carries its own `draw()` closure), a high-risk change
  to the most delicate rendering path for **zero measurable gain** at current entity
  counts. Rewriting working render code with no perf justification violates the
  project's "no bugs" priority. **Left intact by design.**
- **HUD/minimap small-array `.forEach`/`.map`.** Converting ≤8–20 element loops to
  `for` yields no measurable benefit and only adds typo risk. Skipped intentionally.
- **Offscreen prop pre-render.** The `AI_CONTEXT` note says to pre-render static prop
  layers *"if the island grows much beyond the current prototype"* / >~500 sprites/
  frame. We are far below that (37 props). Not needed yet.

## Scaling playbook (when to revisit)
Revisit perf only when a *measured* regression appears. Triggers and fixes:
1. **Props/structures > ~300 visible per frame** → pre-render the static prop layer to
   an offscreen canvas once per camera region; blit it instead of per-prop draws.
2. **Entity count 10× (≥ ~50 on-screen)** → reuse a persistent `drawables` buffer
   (`length = 0` instead of `[]`) and replace per-entity closures with a typed entry
   (`{kind, ref, sortY}`) drawn via a `switch`, eliminating per-frame closure GC.
3. **Particle bursts dropping frames** → the 256 cap already guards this; lower the cap
   or add spatial culling for off-screen particles before raising it.
4. Always **measure before and after** (the method above) — never optimise blind.

## State leaks / redraw correctness
No state leaks found in the hot path: VFX pools (particles, projectiles, swingFx,
critFlashes, damageNumbers, xpPopups, levelUpRings) all use reverse-index `splice`
or in-place updates and are reset in `_resetSession`. `_render` fully clears the
canvas each frame (`#050814`) — no stale-pixel accumulation. The new item-drop array
(`itemDrops`) follows the same reverse-index splice discipline.
