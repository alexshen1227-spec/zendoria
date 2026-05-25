# Round 9 Codex Art Log

**Date:** 2026-05-24
**Agent:** Codex
**Lane:** Art engine

## Phase 0 Read State

- Read `AI_CONTEXT_ZENDORIA.md.txt`.
- Read `production/round8-final-report.md`.
- Read `production/round6-final-report.md`.
- Read `production/round5-fix-report-2026-05-24.md`.
- Read `codex-read.md`.
- Inspected `js/assets.js` generated NPC loader and `GENERATED_NPC_FILES`.
- Inspected `js/enemy.js` Tidewarden frame slicing, recognition telegraph path, and `SandwormBoss._drawBodySegments`.
- Inspected `js/player.js` current Round 6 single-row player rendering and `DIR` / frame constants.
- Checked `git log --oneline -30` and `git status --short --branch`.

## Worktree Note

The session started with unrelated deleted files under `.claude/` and `production/playtest-2026-04-26/`, plus unrelated untracked files. Round 9 staging will be path-specific.

## Asset Entries

Entries below are appended as assets ship.

### T1.1 Tidewarden Boss Sheet

- **Idea id:** Tier 1.1
- **Source:** `assets/reference/provided_pixel_art/codex_round9_tidewarden_source.png`
- **Archived placeholder:** `assets/reference/provided_pixel_art/tidewarden_placeholder_r4.png`
- **Processed alpha:** `tmp/round9/tidewarden_alpha.png`
- **Drop path:** `assets/sprites/enemies/tidewarden_sheet.png`
- **Dimensions:** 144x112, 3 columns x 2 rows, 48x56 frames
- **Corner alphas:** `[0, 0, 0, 0]`
- **Depicts:** Ancient drowned Tidewarden with bone-white crown/mask, teal kelp mantle, ink tendrils, coral accents, row 1 lurk frames and row 2 awakened/attack/shield-burst frames.
- **Code verification:** `js/enemy.js` still slices `tidewarden` at `frameW: 48`, `frameH: 56`; animations use row 0 for walk/attack and row 1 for hurt/death. Recognition halo remains in the Tidewarden volley telegraph path and was not changed.

### T1.2 Vess, the Quiet Keeper

- **Idea id:** Tier 1.2
- **Source:** `assets/reference/provided_pixel_art/codex_round9_vess_quiet_keeper_source.png`
- **Processed alpha:** `tmp/round9/vess_alpha.png`
- **Drop path:** `assets/sprites/npcs/generated/vess-quiet-keeper.png`
- **Dimensions:** 146x384 portrait source; loader trims/fits to 32x40 runtime NPC frame
- **Corner alphas:** `[0, 0, 0, 0]`
- **Depicts:** Peaceful old drowned-cathedral keeper in grey-blue robes holding a pearl shell lantern.
- **Wire-in:** Added `vess-quiet-keeper` to `GENERATED_NPC_FILES`.

### T1.3 Arwen, Cartographer of Echoes

- **Idea id:** Tier 1.3
- **Source:** `assets/reference/provided_pixel_art/codex_round9_arwen_cartographer_source.png`
- **Processed alpha:** `tmp/round9/arwen_alpha.png`
- **Drop path:** `assets/sprites/npcs/generated/arwen-cartographer.png`
- **Dimensions:** 206x384 portrait source; loader trims/fits to 32x40 runtime NPC frame
- **Corner alphas:** `[0, 0, 0, 0]`
- **Depicts:** Old wandering cartographer in pale cloak with star-chart fragment, chart roll, staff, and brass map case.
- **Wire-in:** Added all three exact Arwen spawn ids (`arwen-cartographer-driftmere`, `arwen-cartographer-frontier`, `arwen-cartographer-submerged`) to `GENERATED_NPC_FILES`, all using the same source path.

### T1.4 Carnival Master

- **Idea id:** Tier 1.4
- **Source:** `assets/reference/provided_pixel_art/codex_round9_carnival_master_source.png`
- **Processed alpha:** `tmp/round9/carnival_alpha.png`
- **Drop path:** `assets/sprites/npcs/generated/carnival-master.png`
- **Dimensions:** 202x384 portrait source; loader trims/fits to 32x40 runtime NPC frame
- **Corner alphas:** `[0, 0, 0, 0]`
- **Depicts:** Bright hooded secret fortune-teller with card fan, card patches, brass bells, crimson/teal/gold carnival palette.
- **Wire-in:** Added `carnival-master-fortune` to `GENERATED_NPC_FILES`.

### Tier 1 Cache Bust

- Bumped `js/assets.js` internal import tags to `20260524-r9-tier1-art`.
- Bumped `js/main.js` asset/game imports to `20260524-r9-tier1-art`.
- Bumped `index.html` stylesheet and module script tags to `20260524-r9-tier1-art`.

### Tier 1 Verification

- `node --check js/assets.js` passed.
- `node --check js/main.js` passed.
- Python alpha/dimension check passed for all four runtime PNGs:
  - `assets/sprites/enemies/tidewarden_sheet.png` -> 144x112, corners `[0, 0, 0, 0]`.
  - `assets/sprites/npcs/generated/vess-quiet-keeper.png` -> 146x384, corners `[0, 0, 0, 0]`.
  - `assets/sprites/npcs/generated/arwen-cartographer.png` -> 206x384, corners `[0, 0, 0, 0]`.
  - `assets/sprites/npcs/generated/carnival-master.png` -> 202x384, corners `[0, 0, 0, 0]`.
- Launched local server on `http://127.0.0.1:8765/`.
- Browser spot-check showed Arwen using the new generated sprite in Submerged.
- Browser spot-check showed Vess using the new generated sprite in Submerged.
- Temporary module verification page `tmp/round9/verify-tier1.html` imported the real `loadGameAssets` and `Game`, then reported PASS for:
  - Tidewarden sheet grid `3x2 48x56`.
  - Runtime variants for `vess-quiet-keeper`, all three Arwen spawn ids, and `carnival-master-fortune`, each `32x40`.
  - World spawns for Vess, Arwen in Driftmere/Frontier/Submerged, Carnival Master in Frontier, and Tidewarden in Submerged.
- Verification screenshot written to `tmp/round9/tier1-verify.png` for local review; not staged.

### T2.1 Driftwalker 4-Directional Walk Sheet

- **Idea id:** Tier 2.1
- **Archived R6 mirror sheet:** `assets/reference/provided_pixel_art/driftwalker_walk_r6_mirror.png`
- **Source:** `assets/reference/provided_pixel_art/codex_round9_driftwalker_4dir_source.png`
- **Processed alpha:** `tmp/round9/driftwalker_4dir_alpha.png`
- **Drop path:** `assets/sprites/player/driftwalker_walk_strip.png`
- **Dimensions:** 160x160, 5 columns x 4 rows, 32x40 frames
- **Corner alphas:** `[0, 0, 0, 0]`
- **Depicts:** Driftwalker identity preserved as reddish-haired explorer in green cloak, brown travel gear, backpack, and cyan crystal dagger. Rows are true full-body DOWN, LEFT, RIGHT, UP facings, not vertical slices.
- **Code edit:** `js/player.js` `_currentFrame()` now returns `{ col, row }`; draw sites use `drawFrame(ctx, col, row, ...)` without mirror flipping. Echo trail handles both new `{col,row}` and legacy scalar snapshots defensively.

### T2.2 Sandworm Segment Art Wiring

- **Idea id:** Tier 2.2
- **Source art:** Existing `assets/sprites/boss/sandworm_segment_row.png` and the identical 192x48 segment row already appended to `assets/sprites/boss/sandworm_sheet.png` at y=96.
- **Drop path:** No regenerated art; `assets/sprites/boss/sandworm_segment_row.png` remains 192x48 and `assets/sprites/boss/sandworm_sheet.png` remains 728x144.
- **Corner alphas:** `sandworm_segment_row.png` `[0, 0, 0, 0]`; `sandworm_sheet.png` `[0, 0, 0, 0]`.
- **Code edit:** `js/enemy.js` `SandwormBoss._drawBodySegments` now blits the three 64x48 segment frames from the bottom row of the loaded sandworm sheet. The old ellipse renderer remains as fallback if the segment row is missing.

### Tier 2 Cache Bust

- Bumped `js/assets.js` internal import tags to `20260524-r9-tier2-art`.
- Bumped `js/game.js` imports for `player.js` and `enemy.js` to `20260524-r9-tier2-art`.
- Bumped `js/main.js` asset/game imports to `20260524-r9-tier2-art`.
- Bumped `index.html` stylesheet and module script tags to `20260524-r9-tier2-art`.

### Tier 2 Verification

- `node --check` passed for `js/player.js`, `js/enemy.js`, `js/game.js`, `js/assets.js`, and `js/main.js`.
- Python alpha/dimension check passed:
  - `assets/sprites/player/driftwalker_walk_strip.png` -> 160x160, corners `[0, 0, 0, 0]`.
  - `assets/sprites/boss/sandworm_segment_row.png` -> 192x48, corners `[0, 0, 0, 0]`.
  - `assets/sprites/boss/sandworm_sheet.png` -> 728x144, corners `[0, 0, 0, 0]`.
- Temporary module verification page `tmp/round9/verify-tier2.html` imported the real tier-2 modules and reported PASS for:
  - Player sheet grid `5x4`.
  - Direction row mapping: DOWN row 0, LEFT row 1, RIGHT row 2, UP row 3.
  - Sandworm sheet segment row present at 728x144.
  - Sandworm boss spawned successfully.
- Verification screenshot written to `tmp/round9/tier2-verify.png` for local review; not staged.

### T3.1 Listening-Tile Floor Glyph

- **Idea id:** Tier 3.1
- **Source/reference:** `assets/reference/provided_pixel_art/codex_round9_listening_tile_glyph_source.png`
- **Drop path:** `assets/sprites/environment/listening_tile_glyph.png`
- **Dimensions:** 14x14
- **Corner alphas:** `[0, 0, 0, 0]`
- **Depicts:** Tiny worn drowned-cathedral sigil in blue-stone/cyan tones, intended to sit under the existing listening ring.
- **Wire-in:** Added `listeningTileGlyph` to `ENVIRONMENT_PROP_FILES`; `ListeningTile` now accepts assets and draws the glyph before the existing ring/hold arc.

### T3.2 Carnival Tent Prop

- **Idea id:** Tier 3.2
- **Source/reference:** `assets/reference/provided_pixel_art/codex_round9_carnival_tent_source.png`
- **Drop path:** `assets/sprites/environment/carnival_tent.png`
- **Dimensions:** 32x32
- **Corner alphas:** `[0, 0, 0, 0]`
- **Depicts:** Bright crimson/gold/teal carnival banner-tent with card motif.
- **Wire-in:** Added `carnivalTent` to `ENVIRONMENT_PROP_FILES` and placed it in Frontier decor near the Carnival Master at approximately tile `(160.4, 91.2)`.

### T3.3 Osric and Sable Portraits

- **Idea id:** Tier 3.3
- **Osric source:** `assets/reference/provided_pixel_art/codex_round9_osric_pearl_keeper_source.png`
- **Osric drop path:** `assets/sprites/npcs/generated/osric-pearl-keeper.png`
- **Osric dimensions:** 211x384, corners `[0, 0, 0, 0]`
- **Osric depicts:** Aged pearl keeper in sea-foam/white robes holding a large pearl.
- **Sable source:** `assets/reference/provided_pixel_art/codex_round9_sable_coral_warden_source.png`
- **Sable drop path:** `assets/sprites/npcs/generated/sable-coral-warden.png`
- **Sable dimensions:** 182x384, corners `[0, 0, 0, 0]`
- **Sable depicts:** Younger coral warden in coral/bronze/kelp tones with coral-branch staff.
- **Wire-in:** Added `osric-pearl-keeper` and `sable-coral-warden` to `GENERATED_NPC_FILES`, replacing the earlier unwired 32x40 placeholder files with full generated portrait sources.

### Tier 3 Cache Bust

- Bumped `js/assets.js` internal import tags to `20260524-r9-tier3-art`.
- Bumped `js/game.js` imports for `world.js` and `listeningTile.js` to `20260524-r9-tier3-art`.
- Bumped `js/main.js` asset/game imports to `20260524-r9-tier3-art`.
- Bumped `index.html` stylesheet and module script tags to `20260524-r9-tier3-art`.

### Tier 3 Verification

- `node --check` passed for `js/assets.js`, `js/game.js`, `js/world.js`, `js/listeningTile.js`, and `js/main.js`.
- Python alpha/dimension check passed:
  - `assets/sprites/npcs/generated/osric-pearl-keeper.png` -> 211x384, corners `[0, 0, 0, 0]`.
  - `assets/sprites/npcs/generated/sable-coral-warden.png` -> 182x384, corners `[0, 0, 0, 0]`.
  - `assets/sprites/environment/carnival_tent.png` -> 32x32, corners `[0, 0, 0, 0]`.
  - `assets/sprites/environment/listening_tile_glyph.png` -> 14x14, corners `[0, 0, 0, 0]`.
- Temporary module verification page `tmp/round9/verify-tier3.html` imported the real tier-3 modules and reported PASS for:
  - Osric/Sable generated NPC variants loaded.
  - Carnival tent 32x32 and listening glyph 14x14 loaded.
  - Frontier decor contains the carnival prop.
  - All three Submerged listening tiles carry the glyph image.
- Verification screenshot written to `tmp/round9/tier3-verify.png` for local review; not staged.
