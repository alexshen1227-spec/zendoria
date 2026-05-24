# Round 6 — Future Ideas (deferred, NOT shipping in R6)

Round 6's mandate: polish + audit, no new features. Anything that pops up as a
shiny idea while polishing lands here for a future round to claim.

---

## Art tasks (need a human or a real image-gen pass)

### P0-future-art — TRUE 4-directional player walk sheet

**Why deferred from R6:** R5 attempted this and shipped fundamentally broken art
(see `round6-polish-log.md` P0 diagnosis). R6 reverted to single-direction strip
+ mirror. Real fix needs a 32×40-per-frame, 4 rows × 5 cols (or wider) sheet
where each row is a distinct facing — DOWN/LEFT/RIGHT/UP per `DIR` enum order
in `js/constants.js`. Once shipped, `_currentFrame()` flips to `{col, row}`
return and the draw sites drop `flipX: this.facingLeft`.

### P1-future-art — Tidewarden boss real pixel art

Carryover from R5 known-bug #2. Existing placeholder is functional; the user
rejected its quality. Needs ~64×96 (or larger) pixel art at studio quality —
multi-phase boss, drowned-tide aesthetic, glowing cracks.

### P2-future-art — Sandworm segment differentiation

Codex shipped `sandworm_segment_row.png` in R5 (`abc7ad4`). The current draw
in `SandwormBoss` falls back to ellipses if the row is missing. Confirm the
visual at runtime; if segments look too uniform, author 3-4 visually distinct
segment patterns (head/body/wounded/tail) and update `SandwormBoss`.

---

## Mechanics / systems (deferred from R5 brainstorm)

These are R5 brainstorm items that didn't ship; preserved here so they don't
get lost. Originals in `production/round5-brainstorm.md`.

- **CC-19 / CC-30 — Pillar activation flow + ceremony.** Pillars exist but
  cleanse-on-nest-clear logic isn't wired.
- **CC-28 — Quest log UI (Q to open parchment).** Needs save schema v3.
- **CC-29 — Real day/night cycle (15 min/cycle).** `_isTorchBearer` halo
  already reads `nightFactor`; needs a driver + ambient tint.
- **CX-21..CX-26 — Codex enemy roster.** Salt-Pilgrim Wraith, Mire-Skipper,
  Aether Lattice Drone (turret), Drowned Bell Crawler, Reef Shieldbearer.
  Aether Sentinel + Sundust Slinger art already exists from R5; configs
  need to land in `ENEMY_CONFIGS`.
- **CX-37 — Save schema migration ladder helper.** Should land before v3.
- **Ant-VFX-1..11 — Antigravity particle/atmospheric work.** Kelp animation,
  bubble vents, firefly halos, projectile trails.
- **CX-46..CX-50 — Perf pool.** Projectile pool (already started — see
  `PLAYER_PROJECTILE_CAP=8`), particle tiers, offscreen terrain cache, enemy
  update distance cull, boss perf test harness.

---

## R6-discovered ideas (filled in as polish surfaces them)

*(empty — populated during phases 1-5 if non-trivial features surface)*
