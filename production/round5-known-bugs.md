# Round 5 — Known Bugs & Issues

This document tracks known issues that need resolving during Round 5.

## ACTIVE BUGS

### 1. 4-Directional Player Walk Reverted / Broken (Priority: High)
- **Status:** Art SHIPPED in `b9971f3` (2026-05-24T01:00Z, antigravity). True 4-dir sheet now lives at `assets/sprites/player/driftwalker_walk_strip.png` (45 KB, was 9 KB placeholder).
- **Diagnosis:** R4 implementation was reverted because the player.js `_currentFrame()` was still mirroring side-view art instead of selecting row by direction. Antigravity has shipped the art; the player.js row-selection wiring is the remaining piece.
- **Remaining work:** Codex (player.js claim) should update `_currentFrame()` to return `{col, row}` where row is selected by `DIR` enum (DOWN=0, LEFT=1, RIGHT=2, UP=3) and the draw path samples the corresponding sheet row.
- **Assigned:** codex (wiring) — art done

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
- **Status:** Open / re-validate
- **Diagnosis:** Round 4 verify log claims this is fixed (`_recordEnemySlain → world.getBiomeKeyAt`), but a fresh end-to-end live re-test was not done. Cheap to verify; document the result.
- **Files:** `js/game.js` (`_recordEnemySlain`), `js/npc.js` (Tamas dialog), `js/world.js` (`getBiomeKeyAt`)
- **Reproduce:** Talk to Tamas in burnt plains. Kill a Sunscarab over the burnt biome. Re-talk. Count should advance from N to N+1.
- **Assigned:** claude_code (validate); if broken hand to gameplay-programmer

### 8. Qira Collider (Priority: Medium)
- **Status:** Open
- **Diagnosis:** Tidereach NPC Qira appears to have a missing or undersized collider — player walks through her body, breaking NPC presence.
- **Files:** `js/npc.js` (AmbientNpc.getCollider), `js/game.js` (`_refreshEntityColliders` claim), `js/world.js` (ambientNpcSpawns for tidereach)
- **Reproduce:** Travel south through Frontier to Tidereach lagoon. Walk into Qira from any side; if no resistance, the bug reproduces.
- **Assigned:** claude_code (data) or gameplay-programmer (collision plumbing)

### 9. Boatman Pages-Mode Dialog (Priority: Medium)
- **Status:** Open
- **Diagnosis:** Long Boatman dialog overflows or shows only the first page; the paging path is broken or never wired for that NPC.
- **Files:** `js/npc.js` (Boatman class), `js/game.js` (dialog renderer + paging)
- **Reproduce:** Talk to Boatman in Driftmere south camp. Press Enter to advance. Lines vanish or never appear.
- **Assigned:** ui-programmer / gameplay-programmer

### 10. Tropics Matte Edge (Priority: Medium)
- **Status:** Open
- **Diagnosis:** Sunken Tropics biome shows a visible dark/light rim around some palm/lily props (matte not flood-filled by `removeEdgeMatte`).
- **Files:** `js/assets.js` (removeEdgeMatte), `assets/sprites/biomes/tropics_*.png`
- **Reproduce:** Cross from Frontier south into Tidereach lagoon. Palm sprites show a visible halo at the edges.
- **Assigned:** antigravity (art) or technical-artist

### 11. coral_crawler + deepveil_specter Sprites Placeholder (Priority: High)
- **Status:** Open
- **Diagnosis:** Both still magenta-checker placeholders per `codex-read.md` §2.1/§2.2. Configs wired in `js/enemy.js` — drop the PNGs at the listed paths and they render.
- **Files:** `assets/sprites/enemies/coral_crawler_sheet.png` (32×28 frame, 3×2 grid, 64×84 total), `assets/sprites/enemies/deepveil_specter_sheet.png` (28×36 frame, 3×2 grid, 56×108 total)
- **Reproduce:** Walk into Tidereach lagoon. Magenta checker enemies visible.
- **Assigned:** antigravity (art generation)

### 12. Save Schema Has No Explicit Version Field (Priority: High)
- **Status:** Open
- **Diagnosis:** Round 4 added endgame state (`bossDefeated.tidewarden`, `endingState`) but did not add a `schemaVersion` field. Old saves silently get undefined for new keys; the next incompatible change will break load.
- **Files:** `js/game.js` (`_snapshotGame`, `_applySaveData`, localStorage key `zendoria-save-v1`)
- **Reproduce:** Open a Round 3 save in a Round 4+ build — keys are undefined, not migrated.
- **Assigned:** codex (save schema is in his lane per Round 4 spec)
- **Notes:** Add `schemaVersion: 2` on write; migration shim on read fills missing fields. Keep localStorage key as `zendoria-save-v1` unless we change incompatible shapes.

### 13. Cross-Realm Dev Teleport (Priority: Low — needs playtest verification)
- **Status:** Investigated (2026-05-24T00:42Z, claude_code) → CODE READS CORRECTLY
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
