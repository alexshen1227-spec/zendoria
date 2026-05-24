# Round 5 — Known Bugs & Issues

This document tracks known issues that need resolving during Round 5.

## ACTIVE BUGS

### 1. 4-Directional Player Walk Reverted / Broken (Priority: High)
- **Status:** CLOSED 2026-05-24T02:30Z, claude_code. Art shipped in `b9971f3` (antigravity). Wiring shipped in claude_code's solo-finish phase: `_currentFrame()` now returns `{col, row}` where `row = this.direction` (DIR enum already matches the sheet row order DOWN=0/LEFT=1/RIGHT=2/UP=3). All 3 draw call sites updated to pass `frame.col, frame.row` and drop `flipX` (the LEFT/RIGHT rows carry their own facing).
- **Files modified:** `js/player.js` (_currentFrame + 3 draw calls)
- **Verify:** Walk DOWN, LEFT, RIGHT, UP — the player sprite should show the correct rear/side/front view per direction, not the mirrored side-view.

### 2. Tidewarden Real Art Missing / Rejected (Priority: High)
- **Status:** Open
- **Diagnosis:** R4 placeholder was rejected by the user. Needs real high-quality pixel art with background removed, conforming to standard specs.
- **Assigned:** antigravity

### 3. NPC Dialogue Sound Too Loud on Headphones (Priority: High)
- **Status:** Open
- **Diagnosis:** Cheese reported typewriter sound nearly broke ears at 3/4 headphone volume. P0 audio fix required (reduce typewriter SFX volume by 60-70%).
- **Assigned:** antigravity

### 4. Trackpad Accessibility on Title Screen (Priority: Medium)
- **Status:** Open
- **Diagnosis:** Emmett reported title screen is hard to navigate on a laptop trackpad. Need to make hover and click regions more forgiving or add keyboard highlighting aids.
- **Assigned:** antigravity

### 5. Tombstone Idle Strip Wiring (Priority: Medium)
- **Status:** Open
- **Diagnosis:** Need to ensure `tombstone_idle_strip.png` is properly animated as a multi-frame strip instead of just a 2-frame split or still.
- **Assigned:** antigravity

### 6. Tovin Map Markers Never Render (Priority: High)
- **Status:** FIXED (2026-05-24T01:50Z, claude_code) — commits `5ae659e` (data slot) + `6bdae91` (render hook)
- **Diagnosis:** Round 4 rewrote Tovin's dialog to stop *promising* the tide-road marker, but the underlying feature was never built. R5 ships both halves:
  - `world.tovinRouteWaypoints` defines 3 waypoint coords on the Driftmere → Frontier tide-road
  - `_getMapMarkers` in game.js conditionally pushes the waypoints when `tovinNpc.used === true` (Tovin's quest complete)
  - Markers use the lighthouse hue (#fff2a0) to read as cartographer's chart, not world geography
- **Files modified:** `js/world.js` (Driftmere setup, +tovinRouteWaypoints field), `js/game.js` (_getMapMarkers append branch)
- **Verify:** Travel to Frontier, complete Tovin's quest, return to Driftmere, open map (`M`). 3 lantern-colored "TIDE-ROAD" pins should appear along the Driftmere → Frontier tide-road.
- **Assigned:** ~~claude_code~~ DONE

### 7. Tamas Burnt-Foes Counter Re-validate (Priority: Medium)
- **Status:** CODE-VERIFIED 2026-05-24T02:35Z, claude_code. Pipeline traced end-to-end:
  - `_recordEnemySlain` (game.js:1174) calls `world.getBiomeKeyAt(Math.floor(enemy.cx/TILE), Math.floor(enemy.cy/TILE))` and increments `enemyKillCounts.biomes[biome]`.
  - `world.getBiomeKeyAt` (world.js:1718) returns `'burnt'` for burnt-plains tiles via `_isInBurntPlains`.
  - Tamas's dialog (world.js:1132) reads `enemyKills.biome === 'burnt', count: 3`.
- **Conclusion:** Code path is correct. Re-validate in browser playtest next cycle.
- **Files:** `js/game.js` (`_recordEnemySlain`), `js/npc.js` (Tamas dialog), `js/world.js` (`getBiomeKeyAt`)

### 8. Qira Collider (Priority: Medium)
- **Status:** CLOSED 2026-05-24T02:32Z, claude_code. The default 6-px foot-stub collider on `BaseNpcActor.getCollider()` let players walk through every ambient NPC's body, most noticeable on the taller `salt-scribe` variant Qira uses. Fix: bump collider height to `~38% of sprite height (clamped >= 12)`, keep foot anchor, keep horizontal inset. Player still rounds the corners but the torso feels solid.
- **Files modified:** `js/npc.js` (BaseNpcActor.getCollider)
- **Side benefit:** Every other ambient NPC (Vael, Marn, Cornelius, Roen, Brennor, Iri, Mira, Soren, etc.) also gets the upgrade.
- **Verify:** Walk into Qira (salt flats `24*TILE, 63*TILE` in Frontier). Should now stop the player.

### 9. Boatman Pages-Mode Dialog (Priority: Medium)
- **Status:** CLOSED 2026-05-24T02:38Z, claude_code. Root cause: `_paginateNpcDialogBody` re-joined the 5-line slice with spaces and let the renderer re-wrap; a single boundary word slipping past the 202-px wrap line caused page 1 to silently drop its 5th line (renderer hard-clips to 5). Fix: paginate now emits page strings with `\n` separators between source-wrapped lines, and `_renderRuntimeDialogPage` splits on `\n` BEFORE re-wrapping each segment — guaranteeing the per-page output is always exactly the 5 lines paginate measured.
- **Files modified:** `js/game.js` (_paginateNpcDialogBody + _renderRuntimeDialogPage)
- **Verify:** Talk to Boatman in Driftmere south camp before sandworm defeat (he refuses) or after sandworm + return-to-driftmere (full 3-line dialog). All 3 lines should render fully across however many pages they need.

### 10. Tropics Matte Edge (Priority: Medium)
- **Status:** CLOSED 2026-05-24T02:40Z, claude_code. Root cause: source PNGs for tropics props had anti-aliased rim pixels (alpha 24..200) — readable as a halo against the lagoon water. `removeEdgeMatte` only flood-fills opaque-matte regions; it doesn't clean partial-alpha edges. Fix: new `gateAlphaEdges(img, 96)` helper that snaps any alpha < threshold to 0 and >= threshold to 255. Applied ONLY to keys starting with `tropics` so player/NPC shadows (which legitimately use partial alpha) stay intact.
- **Files modified:** `js/assets.js` (new gateAlphaEdges helper + tropics-only application in environmentProps loop)
- **Verify:** Cross Frontier → Tidereach. Palm/lily/ruin props should show clean pixel edges, no halo against the water.

### 11. coral_crawler + deepveil_specter Sprites Placeholder (Priority: High)
- **Status:** Open
- **Diagnosis:** Both still magenta-checker placeholders per `codex-read.md` §2.1/§2.2. Configs wired in `js/enemy.js` — drop the PNGs at the listed paths and they render.
- **Files:** `assets/sprites/enemies/coral_crawler_sheet.png` (32×28 frame, 3×2 grid, 64×84 total), `assets/sprites/enemies/deepveil_specter_sheet.png` (28×36 frame, 3×2 grid, 56×108 total)
- **Reproduce:** Walk into Tidereach lagoon. Magenta checker enemies visible.
- **Assigned:** antigravity (art generation)

### 12. Save Schema Has No Explicit Version Field (Priority: High)
- **Status:** CLOSED 2026-05-24T02:15Z, claude_code (continuing Codex's prep). `_snapshotGame` now writes `schemaVersion: 2` + `weapons` (player.serializeWeaponState) + `weaponChestsOpened`. `_applySaveData` reads `Number(save.schemaVersion) || 1` and runs a migration shim: missing `weapons`/`weaponChestsOpened` get sensible defaults (shardfang only, no chests opened, full mana). A dev toast `SAVE MIGRATED v1 → v2` surfaces when a legacy save is upgraded. localStorage key stayed at `zendoria-save-v1`.
- **Files modified:** `js/game.js` (_snapshotGame + _applySaveData migration shim)
- **Verify:** Load a v1 save (no schemaVersion field) — player keeps existing progress, equips shardfang, mana fills, dev toast briefly shows.

### 13. Cross-Realm Dev Teleport (Priority: Low — needs playtest verification)
- **Status:** CODE-VERIFIED 2026-05-24T00:42Z, claude_code — read trace below stands. Needs live playtest to confirm; re-classifying as low priority because the read traces clean.
- **Diagnosis:** Round 4 added `_runAdminAction('teleportRealm')`. I traced the path:
  - `teleportRealm` → `_switchRealm(next, 'start')` → `_loadRealm(next, 'start')`
  - `_loadRealm` at line 1218-1220: IF `this.world && this.currentRealmId` then `_storeCurrentRealmState()` IS called. So the OLD realm's state IS preserved into `realmStates[oldId]` before the new realm constructs.
  - `_storeCurrentRealmState` (line 1153) serializes enemies (with `alive`, `x`, `y`, `health`), spawn nodes, pillars, lore read state, NPC state, crystal state, shrines, fonts, boat — every per-realm thing.
  - When teleporting back, `_loadRealm(target)` reads `realmStates[target]` (existing code at line 1271) and restores it.
- **Conclusion on read:** The code path appears correct. Killing an enemy in driftmere, teleporting to frontier, teleporting back, SHOULD show the dead enemy stayed dead. The known-bug carryover claim from Round 4 may have been about an older version or a different symptom.
- **Next:** Needs an in-browser playtest verification, ideally via the Antigravity playtest harness. If reproducible, the bug is real and probably in the restore-side branch I haven't audited. If not reproducible, close.
- **Files:** `js/game.js` (`_runAdminAction('teleportRealm')`, `_switchRealm`, `_loadRealm`, `_storeCurrentRealmState`)
- **Assigned:** antigravity (playtest harness verify) → claude_code (fix if reproducible)

## NEW BUGS (found this round)

(append below as we discover them — every agent finds AND fixes ≥10 issues in Hours 18-22)
