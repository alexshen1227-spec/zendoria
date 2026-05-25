# Round 10 — Cursor Tech Health — Cross-Realm Consistency Audit

**Date:** 2026-05-25  
**Scope:** Driftmere · Frontier · Submerged Ruins (+ legacy INDEX migration)

---

## 1. Realm model

| Realm ID | World factory | Notes |
|----------|---------------|-------|
| `driftmere` | `World` default | Opening isle, Elara, tombstone, boat unlock arc |
| `frontier` | `realmId === 'frontier'` | Canyons / salt / tropics / sandworm |
| `submerged` | `realmId === 'submerged'` | Tidewarden, listening tiles, Vess |

Invalid IDs fall back to **driftmere** (`js/world.js` constructor). Legacy `INDEX` / desert naming migrated via `hasEnteredIndex` → `hasReachedCanyons` flags in `_applySaveData`.

**Verdict:** Three-realm model is **consistent** in code; docs in `AI_CONTEXT` still mention "INDEX" in places — documentation drift only.

---

## 2. Save schema & realm state

`schemaVersion: 2` snapshot (`_snapshotGame`) includes:

- `currentRealmId`
- `realmStates[realmId]` per-realm blobs:
  - `enemies`, `enemySpawnNodes`, `pillars`
  - `loreRead[]` — boolean per stone **in spawn order** (includes shroud-hidden)
  - `loreSummary[]` — `{id, title}` for Constellation cross-realm
  - `npcStates` — keyed by NPC id (includes three Arwen ids)
  - `listenedMemoryIds` — submerged listening tiles
  - `fogMaskPacked` — base64 bitpack
  - `boat`, shrine/font cooldowns, etc.

Global flags (not per-realm): `constellationOpenedOnce`, `lastStoneEchoed`, `tidewardenEcho`, `bossDefeated`, weapon chests, run stats.

**Verdict:** Save shape **handles all three realms cleanly**. `_storeCurrentRealmState()` called before realm switch and on autosave.

---

## 3. Realm transitions

- `_loadRealm` stores outgoing realm unless `skipStoreCurrent` / `forceFresh`.
- Portal targets use `targetRealmId` — mid-boss gating checked before warp.
- Harness uses `_switchRealm` directly (R9 fix) — good for CI.

**Leak check:** Enemies serialized per realm; switching realms does not leave prior realm's live enemies in memory (world recreated).

**Concern (low):** If player force-quits mid-transition, autosave may capture half-updated state — pre-existing, not R10 regression.

---

## 4. Arwen (R8 cross-realm NPC)

### Placement

| Instance ID | Realm | Sprite |
|-------------|-------|--------|
| `arwen-cartographer-driftmere` | Driftmere | `arwen-cartographer.png` |
| `arwen-cartographer-frontier` | Frontier | same |
| `arwen-cartographer-submerged` | Submerged | same |

### Dialog logic (`game.js` `_buildNpcDialogPages`)

- Special branch when `npc.id.startsWith('arwen-cartographer')`.
- Uses `_computeArwenReadTotals()`:
  - Current realm: live `loreStones` read count
  - Other realms: `realmStates[realm].loreRead` boolean arrays
  - Unvisited realm: `{read:0, total:0}` until first visit

### Gates verified in code

| Line key | Trigger |
|----------|---------|
| `realmEarly` / `realmMid` / `realmLate` | Progress in **current** realm read count |
| `night` | Shroud hour (priority over realm tier) |
| `listened` | Submerged listening tiles read |
| `afterWarden` | Tidewarden defeated |
| `allRead` | **Cross-realm** totalRead === totalStones |
| `deepOneRealm` | One realm 100% read, others 0 reads |
| Secret mosaic | `constellationOpenedOnce` + allRead + echo + warden |

### Save / load for Arwen dialog state

- Per-realm `npcStates` via `npc.serializeState()` in `_storeCurrentRealmState`.
- **Constellation progress** is global (`constellationOpenedOnce`) + per-realm `loreRead` — correct for "Mosaic" line.

**Verdict:** Arwen is **consistent across realms** for read totals and dialog escalation. No code fix required.

### Playtest suggestions (manual)

1. Read 1 stone in Driftmere → talk Arwen Driftmere vs Frontier (before visiting other realms).
2. Complete all stones in one realm only → `deepOneRealm` line.
3. Save in Frontier, load → Arwen still uses correct `realmStates` totals.

---

## 5. Biome / enemy pattern parity

| Realm | Enemy kinds | Spawn caps |
|-------|-------------|------------|
| Driftmere | blightworm, nests | lower cap |
| Frontier | sunscarab, dune warden, goliath, sandworm boss, … | global cap 16 |
| Submerged | coral crawler, deepveil, tidewarden | boss + lagoon spawns |

Configs live in `ENEMY_CONFIGS` — **same pattern** (sheet path, animations, contact damage). Art placeholders fall back if sheet missing.

---

## 6. Shroud-hidden stones (cross-realm constellation)

- Spawned in all realms with `shroudHidden: true`.
- Interact only when `_isShroudHour()`.
- Indexed in `loreRead` array — older saves get `false` for new indices (comment in `_storeCurrentRealmState`).

**Verdict:** Intentional migration behavior; constellation totals include shroud stones once spawned.

---

## 7. Issues to escalate (none blocking)

| ID | Severity | Item |
|----|----------|------|
| R10-R-1 | Info | AI_CONTEXT still says "INDEX" desert realm in places |
| R10-R-2 | Low | Unvisited realm shows 0/0 stones in Arwen totals (by design; dialog copy accounts via realm-tier lines) |

---

## 8. Conclusion

**PASS** — Realm transitions, save schema, and Arwen cross-realm logic are architecturally sound after R8–R9 integration. No Tech Health code changes recommended this round.
