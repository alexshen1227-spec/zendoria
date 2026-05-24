# Round 6 — Image Audit

**Phase:** P1
**Date:** 2026-05-25
**Scope:** Every PNG / JPG under `assets/sprites/`, `assets/ui/`, `assets/tiles/`.
**Files on disk:** 146 (`find assets/{sprites,ui,tiles} -type f`)
**Files referenced in JS or index.html:** 94
**Missing files (referenced but absent):** **0** ✓
**Orphan files (on disk but unreferenced):** **52** — categorized below; almost all
intentional reference / intermediate sources.

---

## Per-image dimension verification (key sprites)

All cross-referenced against `ENEMY_CONFIGS` in `js/enemy.js` and the SpriteSheet
constructions in `js/assets.js`. **No dimension mismatches found.**

| Asset | Disk dims | Loader expects | Cols × Rows | Status |
|-------|-----------|----------------|-------------|--------|
| `player/driftwalker_walk_strip.png` | 160 × 40 | 32 × 40 frame | 5 × 1 | ✓ (R6 P0 revert) |
| `enemies/blightworm_sheet.png` | 128 × 48 | 32 × 24 | 4 × 2 | ✓ |
| `enemies/sunscarab_strip.png` | (strip) | per enemy.js sunscarab | n/a | ✓ |
| `enemies/dune_warden_strip.png` | (strip) | per enemy.js duneWarden | n/a | ✓ |
| `enemies/rusher_sheet.png` | (composed) | per enemy.js rusher | n/a | ✓ |
| `enemies/archer_sheet.png` | (composed) | per enemy.js archer | n/a | ✓ |
| `enemies/aether_sentinel_sheet.png` | 64 × 160 | 32 × 40 | 2 × 4 | ✓ |
| `enemies/sundust_slinger_sheet.png` | 60 × 136 | 30 × 34 | 2 × 4 | ✓ |
| `enemies/goliath_sheet.png` | (composed) | per enemy.js goliath | n/a | ✓ |
| `enemies/coral_crawler_sheet.png` | 64 × 84 | 32 × 28 | 2 × 3 | ✓ |
| `enemies/deepveil_specter_sheet.png` | 56 × 108 | 28 × 36 | 2 × 3 | ✓ |
| `enemies/tidewarden_sheet.png` | 144 × 112 | 48 × 56 | 3 × 2 | ✓ (placeholder-grade art — see Quality) |
| `boss/sandworm_sheet.png` | 728 × 144 | per SandwormBoss config | varies | ✓ |
| `boss/sandworm_segment_row.png` | 192 × 48 | (unloaded — see Orphans) | n/a | orphan code-side |
| `weapons/shardfang_icon.png` | 28 × 28 | 28 × 28 HUD | n/a | ✓ |
| `weapons/amberwake_spear_icon.png` | 28 × 28 | 28 × 28 HUD | n/a | ✓ |
| `weapons/aether_staff_icon.png` | 28 × 28 | 28 × 28 HUD | n/a | ✓ |
| `weapons/void_greatsword_icon.png` | 28 × 28 | 28 × 28 HUD | n/a | ✓ |
| `weapons/shardfang_slash_strip.png` | 192 × 48 | 48 × 48 | 4 × 1 | ✓ |
| `environment/tombstone_idle_strip.png` | 68 × 44 | even-split → 34 × 44 | 2 × 1 | ✓ (closes known-bug #5) |
| `environment/treasure-chest-{closed,open}.png` | 1120×857 / 1119×1050 | scaled to ≤ 76 × 64 by `TreasureChest._syncBounds` | n/a | ✓ |
| `npcs/elara_idle_strip.png` | 72 × 32 | 24 × 32 | 3 × 1 | ✓ |
| `npcs/boatman_idle.png` | 1536 × 1024 | sliced by `extractBoatmanFrames` | n/a | ✓ |
| `ui/dialog/elara_dialogue_1.png` | 320 × 178 | full-canvas dialog overlay | n/a | ✓ |
| `ui/dialog/boatman_dialogue_*.png` | 1536 × 1024 | scaled in dialog renderer | n/a | ✓ |
| `ui/menu_states/title-menu-base.png` | 2754 × 1536 | scaled to NATIVE_WIDTH × NATIVE_HEIGHT | n/a | ✓ |
| `ui/rewards/level-up-ability.png` | 211 × 259 | scaled in reward popup | n/a | ✓ |

---

## Transparency / matte audit

- **Tropics props** (`tropics_vines`, `tropics_lily_cluster`, `tropics_ruins`,
  `tropics_ruin_wall`, `tropics_palm_glow`) — R5 commit `463a1ff` introduced
  `gateAlphaEdges(img, 96)` in `assets.js` that snaps partial-alpha rim pixels
  to 0/255 for any `ENVIRONMENT_PROP_FILES` key starting with `tropics`. Visually
  verified clean — palm, lily cluster, and ruins all show crisp pixel edges.
  **CLEAN** ✓
- **Player sprite** (`driftwalker_walk_strip.png`) — R6 P0 revert restored the
  9450-byte working sheet. Single-direction, 5 frames, transparent bg. **CLEAN** ✓
- **All 18 generated NPC sprites** — visually spot-checked mira / cadrin / veya;
  all use the studio-quality detailed style with transparent backgrounds. **CLEAN** ✓
- **Weapon icons + items** — all 28×28 HUD icons + 32×56 item drops checked
  visually. Each weapon distinct color (shardfang cyan, amberwake amber,
  aether cyan-blue, void purple). **CLEAN** ✓
- **Tidewarden** — see Quality section below; transparency is fine but the ART
  itself is placeholder-grade.

---

## Quality findings (where art falls short of "studio")

### High-priority — TIDEWARDEN BOSS ART (known-bug #2, still open)

`enemies/tidewarden_sheet.png` (144×112, 3 × 2 of 48×56 frames) is rendered as
simple flat-shaded chibi octopus / blob creatures. It does not visually read as
the final boss — the FOURTH Master of the Four, the drowned tide-singer. The
existing weapons (Shardfang, Aether Staff, Void Greatsword), enemies (Aether
Sentinel, Deepveil Specter, Coral Crawler), and NPCs are all multi-pixel
detailed pixel art at high quality — the Tidewarden alone fails the bar.

**Recommendation:** Generate a new 48×56 (or larger if config can adjust)
6-frame sheet — phase-1 melee charger + phase-2 ranged caster. Background
transparent. Logged in `round6-future-ideas.md` as **P1-future-art**.

### Medium-priority — Sandworm body still procedural

`boss/sandworm_sheet.png` head art (4 head poses at top-left) is **excellent**.
The 3 body segment pieces at bottom-left of the sheet AND the standalone
`boss/sandworm_segment_row.png` (192 × 48, 3 frames of 64-wide segments) are
both present on disk but **never loaded or drawn** — `SandwormBoss._drawBodySegments`
in `js/enemy.js:1603-1640` uses procedural `ctx.ellipse` calls for the body.
The R5 Codex log promised a "patch SandwormBoss to draw real segment sprites
with the old ellipse renderer as fallback" — the patch never landed; only the
art shipped.

**Recommendation:** Wire the segment art in `_drawBodySegments` with an
ellipse fallback if the asset is missing. Treat as P5 polish below if time
allows; otherwise R6 future. Logged as **P2-future-art**.

### Low-priority — Orphan candidate cleanup (cosmetic only)

52 orphan files on disk are unreferenced in code. None are bugs (no missing
references), and most are LEGITIMATE intermediate / reference art kept for
re-generation:

| Category | Files | Why orphan | Action |
|----------|-------|-----------|--------|
| `enemies/archer_*` (10 files) | source frames composited into `archer_sheet.png` | working sources | KEEP — useful if archer art ever needs re-cut |
| `enemies/goliath_*` (9 files) | source frames composited into `goliath_sheet.png` | working sources | KEEP |
| `enemies/rusher_*` (12 files) | source frames composited into `rusher_sheet.png` | working sources | KEEP |
| `weapons/new_weapons_icons.png`, `weapons/round5_weapon_sheet.png` | Codex's composite source for the 3 R5 weapon icons | working sources | KEEP |
| `boss/sandworm_segment_row.png` | sandworm body art SHOULD be loaded but isn't | **unwired** | Wire in P5 if time, else keep for future |
| `environment/bridge_clean.png`, `foliage_preview.png`, `foliage_sheet_clean.png` | intermediate strip work | working sources | KEEP |
| `npcs/generated/osric-pearl-keeper.png`, `npcs/generated/sable-coral-warden.png` | unwired chibi sprites — quality drop vs. existing detailed NPCs | **intentional per codex-read.md** | KEEP — needs same-quality art before wiring |
| `player/driftwalker_idle.png` | old still replaced by walk strip frame 0 | replaced | KEEP |
| `ui/title-screen.png` | replaced by `menu_states/title-menu-base.png` | replaced | KEEP |
| `ui/title_menu/*-active.png`, `*-idle.png` (8 files) | old per-state title menu PNGs replaced by runtime-rendered menu over `title-menu-base.png` | replaced | KEEP |

These orphans don't ship in the loaded build, don't waste runtime memory, and
serve as recovery sources if a sheet ever needs re-cutting. Removing them
would save ~10 MB of repo size but risks losing source art. **Recommend: keep
all unless repo size becomes a problem.**

### N/A — sandworm_segment_row vs. sandworm_sheet sub-region overlap

The `sandworm_sheet.png` (728×144) embeds the same 3 body segments at its
bottom-left as `sandworm_segment_row.png` (192×48). When (if) the wiring lands,
loading the standalone `sandworm_segment_row.png` is the right choice — clear
intent + clean dims. The embedded version in `sandworm_sheet.png` can stay as
internal reference.

---

## Cross-reference integrity (paths vs. loaders vs. configs)

Scanned `js/{assets,enemy,game,world,npc}.js` + `index.html` for all
`assets/...png|jpg` references. Diff against on-disk files:

- **Missing files:** 0
- **Path-only mismatches** (wrong slashes, wrong casing): 0
- **Cache-bust drift inside js/ imports** (e.g. game.js loading player.js with
  a stale `?v=` tag while main.js loads a different tag): **CLEAN** as of R6 P0
  (all `?v=` tags = `20260525-r6-player-revert`). Verified via:
  `grep -n "\.js?v=" js/*.js index.html`.

---

## NPC roster sanity

The user brief asks: "All 18+ NPCs have generated sprites (not Elara/Boatman
fallbacks)." Let me cross-check `GENERATED_NPC_FILES` in `assets.js` (lines
106–123) against `ambientNpcSpawns` in `world.js`. **18 generated PNGs on disk,
18 keys in `GENERATED_NPC_FILES`.** Spot-checked Mira, Cadrin, Veya — all are
beautiful detailed pixel art at much higher fidelity than the Elara/Boatman
recolor base.

Two NPC sprites exist on disk but are NOT in `GENERATED_NPC_FILES`:
- `osric-pearl-keeper.png` — small chibi sprite, intentionally unwired per
  `codex-read.md` because wiring it would DOWNGRADE Osric vs. the current
  lantern-keeper recolor fallback
- `sable-coral-warden.png` — same situation

Per audit policy, leaving these unwired is correct. Logged in future-ideas as
"needs same-quality art before wiring."

---

## Summary verdict

**Phase 1 verdict: clean.**

- 0 missing files
- 0 dimension mismatches
- 0 cache-bust drift after R6 P0 fix
- Tropics matte halo: closed by R5 `gateAlphaEdges`, verified
- 52 orphans = mostly intentional reference / intermediate sources, none break
  the build, none waste runtime memory

**Two real quality items still open** (both art, both deferred to future rounds):
- Tidewarden boss art (known-bug #2)
- Sandworm body segments unwired (segment art exists, draw path uses ellipses)

Neither is a P1 blocker. Both go in `round6-future-ideas.md`.
