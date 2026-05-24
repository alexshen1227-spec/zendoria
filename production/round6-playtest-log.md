# Round 6 — Playtest Log

**Phase:** P2
**Date:** 2026-05-25
**Method:** Local preview server (`python -m http.server 8765` on `:8765`) +
scripted browser eval via `mcp__Claude_Preview__preview_eval`. The page
background-tab rAF throttling forces synthetic `g._update(1/60)` ticks for
anything time-sensitive; otherwise calls go through `_runAdminAction` and
direct method invocation.

---

## R1 — Vanilla NEW GAME boot

- Fresh `?resetSave=1&dev=1` load → title screen renders cleanly
- SPACE → game starts; player spawns at Driftmere (384, 608)
- HP 5/5, mana 5/5, weapon SHARDFANG, no dialog, no weapon chests in
  driftmere (correct — chests live in frontier + submerged)
- Console: 0 errors
- **PASS**

## R2 — Admin teleport-rush every biome

- `grantAll` → maxLevel 25, 35 skill points, all 4 weapons, boat, map,
  relic, sandworm defeated
- Driftmere → render OK; tiles, NPCs (11), player sprite, HUD ✓
- Frontier (`teleportRealm`) → 15 NPCs, 18 enemies, 3 pillars, 2 portals,
  1 weapon chest (amberwakeSpear) ✓. Portal vortex animates correctly.
- Submerged (`teleportRealm`) → 0 NPCs (pre-ending), 10 enemies, 2 weapon
  chests (aetherStaff + voidGreatsword) ✓. Tile texture submerged-dark
  reads correctly. Lore stones visible in view (5 in range).
- **Bug found:** admin `grantWeapons` marks weapon chests opened ONLY in
  the CURRENT realm; chests in other realms render closed even though the
  weapon is unlocked. Graceful fallback — `_activateWeaponChest` says
  "ALREADY YOURS" instead of "CLAIMED". Cosmetic only.
- **Bug found (HUD):** "MAX" label floated into the MP row at the right
  edge; "K /35 POINTS" beacon clipped the cooldown-pip ATK/DSH labels;
  beacon text read as "K slash 35 POINTS". **FIXED in commit `28f70f5`
  during this phase** — see `round6-polish-log.md` P5 entry.
- **PASS** after HUD fix

## R3 — All weapons distinct + save/load preserves

Per-weapon stats probed via `_currentFrame()` + `currentWeapon()`:

| Weapon | Type | Damage | CD | Crit% | Mana | Verdict |
|--------|------|--------|----|----|------|---------|
| SHARDFANG | melee | 1 | 0.36 | 0% | 0 | starter — fast |
| AMBERWAKE SPEAR | melee | 2 | 0.46 | 18% | 0 | precision |
| AETHER STAFF | projectile | 2 | 0.62 | 4% | 1 | ranged magic |
| VOID GREATSWORD | melee | 4 | 0.92 | 6% | 0 | heavy |

All 4 distinct stats + types. Save schema v2 round-trip preserved current
weapon ID + mana exactly (verified in R5 finish phase, re-verified here).
- **PASS**

## R4 — NPC sanity (every NPC has portrait + variant + name)

Probed every NPC in driftmere (11) + frontier (15) = 26 ambient NPCs total
(submerged is intentionally empty pre-ending). All have:
- `name`, `id`, `variant`, `family` populated
- `portraitFrame` non-null (no missing portraits in any dialog)
- Either a generated PNG (`isGenerated: true`) OR an intentional recolor
  fallback (R5 architect-shipped NPCs Vael / Cornelius / Marn / Roen /
  Brennor / Iri / Osric / Sable — 8 of 26 use recolor on purpose to avoid
  needing fresh art)

- **PASS** (0 missing portraits; 0 NPCs crash on dialog open)

## R5 — Stress tests

| Test | Iters | Result |
|------|-------|--------|
| Weapon swap mid-cast (every other frame for 20 iter) | 20 | no error |
| Spam-attack Shardfang (200 swings @ 120 fps) | 200 | no error |
| Save → JSON round-trip with schemaVersion check | 1 | schemaVersion = 2 ✓ |
| Apply legacy save data (`_applySaveData`) on live game | 1 | no error |
| Rapid dash spam (50 dashes with cooldown bypass) | 50 | no error |
| Cross-realm dev teleport (driftmere→frontier→submerged) | 3 hops | enemy stayed dead ✓ |

**0 errors** across all stress paths.

**Closes known-bug #13** (cross-realm dev teleport) — live-verified that
killing an enemy in submerged, teleporting away, and returning preserves
the dead state. The R5 code-only verification was correct.

---

## Summary

| Phase | Bugs found | Bugs fixed live |
|-------|------------|------------------|
| R1 | 0 | — |
| R2 | 2 (HUD MAX float, HUD beacon clip) | 2 (`28f70f5`) |
| R3 | 0 | — |
| R4 | 0 | — |
| R5 | 0 | — |
| **Total** | **2** | **2** |

**Closes:** known-bug #13 (live-verified cross-realm teleport)
**Still open:** known-bug #2 (Tidewarden art), known-bug #5 reconfirmed
closed (tombstone strip splits correctly into 2 frames as `SpriteSheet(...)`
expects), grantWeapons cross-realm chest-open polish (cosmetic only)
