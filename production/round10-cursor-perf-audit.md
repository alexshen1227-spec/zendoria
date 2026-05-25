# Round 10 — Cursor Tech Health — Performance Audit

**Date:** 2026-05-25  
**Agent:** cursor  
**Method:** Static read of `js/game.js` hot paths + prior-round context (R8/R9 Constellation, Shroud Hours, Web Audio). **No Chrome DevTools trace in this session** — host has no headed browser automation wired for Performance panel; recommend Antigravity or Alex ear/eye pass for frame-time confirmation.

---

## Executive summary

| Area | Risk | Verdict |
|------|------|---------|
| Main loop structure | Low | Single `requestAnimationFrame` chain; menus freeze simulation correctly |
| `game.js` size (~9.8k LOC) | Medium (maintainability) | Not a per-frame cost by itself |
| Particle system | **Medium–High** | **No global cap**; trails + combat + ambient can grow unbounded |
| Constellation overlay | Low–Medium | O(n²) line mesh per group; n is small (~30 stones max) |
| Shroud / listening Web Audio | Low | One-shot oscillators; no leak if `stop()` runs (code paths look correct) |
| Autosave every 1s | Low–Medium | `_snapshotGame` + fog bitpack + `localStorage` JSON each second during play |
| Canvas gradients | Low | ~26 `createRadialGradient` sites in `game.js`; cost rises with night/shroud glow count |

**Recommendation:** Ship **no gameplay refactors** this cycle. Propose a **particle hard cap** (e.g. 256) and optional **autosave throttle** (2–3s) for Claude Code sign-off — both are player-invisible if tuned conservatively.

---

## 1. Frame loop

- Entry: `Game._loop` → `requestAnimationFrame` recursion.
- Overlays (constellation, pause, death, dialog) **early-return** before `_update` — good; no simulation time-skip exploit documented in code.
- Constellation open: still runs `_updateConstellation` + draw only — world frozen as intended.

**Finding:** No duplicate RAF listeners detected in static scan.

---

## 2. Particles (highest actionable concern)

`_spawnParticles` pushes to `this.particles` with **no maximum length**. Contrast: player projectiles use `PLAYER_PROJECTILE_CAP = 8`.

Sources that can stack in one fight:
- Sandworm emerge / segment hits (multi-burst)
- Projectile trails (`_updateProjectiles`: 50% chance per frame per bolt)
- Ambient biome emitter (`_emitAmbientBiomeParticles`: ~1–2/s, long `life` up to 2.8s, `shrink: false`)
- Combat hits, shrines, lore read FX, dash dust

`_updateParticles` only removes expired entries — during intense combat + frontier ambient, array length can spike → **GC pressure** on weaker laptops.

**Proposed fix (needs `game.js` — defer to Architect/Polish or post-claim):**
```javascript
const PARTICLE_CAP = 256;
// in _spawnParticles, before push loop:
while (this.particles.length >= PARTICLE_CAP) this.particles.shift();
```
Or drop oldest when over cap. Verify visually on sandworm + Tidewarden fights.

---

## 3. Constellation of Stones (`_drawConstellation`)

- Full-screen fill each frame.
- For each read group, connects **all pairs** of read stones (O(k²) per group). With ≤30 stones and sparse groups, k stays small — unlikely to dominate 256×224 canvas budget.
- Per-read star: `createRadialGradient` allocated but **unused** after R9 fix (fill uses solid `col` + hex alpha) — dead gradient alloc per read star each frame. Minor waste; safe to delete gradient block in a future micro-pass.

**Reduced motion:** pulse frozen on focus ring — good.

---

## 4. Shroud Hours & audio synthesis

- `_handleShroudHourTransition`: creates oscillator + gain, `stop()` scheduled — no long-lived nodes except listening hum.
- `_startListeningHum` / `_stopListeningHum`: guards `listeningHumOscillator` — R9 Antigravity pattern looks leak-safe if stop always called on exit (verify in playtest when canceling hold).

**Perf note:** Frequency ramps are cheap vs. particle overdraw. R9 deferred **ear-test** still applies; not a CPU issue.

---

## 5. Rendering / world

- Entity draw uses y-sort (`_drawEntitiesSorted`) — O(n log n) in entity count; n is modest per realm.
- Night stone glow: radial gradient per visible read stone during shroud — bounded by stone count in view.
- Fog-of-war: `Uint8Array` mask — efficient; **encode to base64 on every autosave** may sting on huge frontier maps (worth profiling if save hitches reported).

---

## 6. Enemy / spawn caps (positive)

- Frontier global enemy cap: 16 vs 10 elsewhere (`_spawnFromNode` area ~line 9003).
- Player projectile cap: 8.

---

## 7. Manual profiling checklist (for next agent or Alex)

With `launch.bat` + Chrome DevTools → Performance, 6× CPU throttle:

1. Idle in Driftmere grass 60s (ambient particles + day cycle).
2. Shroud hour transition (dusk → shroud) ×3.
3. Open Constellation with 10+ read stones; navigate focus 30s.
4. Sandworm boss fight until death.
5. Tidewarden phase-2 volleys + listening room hold/cancel.

Watch: **Scripting** spikes on `_updateParticles`, **GC** nodes, long tasks >50ms.

---

## 8. Files referenced

- `js/game.js` — loop, particles, constellation, shroud audio, autosave
- `js/enemy.js` — boss fight particle triggers via game callbacks

**Cursor did not modify `game.js` in R10 cycle 1** — Antigravity holds active claim.
