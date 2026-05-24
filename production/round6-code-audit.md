# Round 6 — Code Audit

**Phase:** P3
**Date:** 2026-05-25
**Scope:** `js/player.js`, `js/enemy.js`, `js/game.js`, `js/world.js`, `js/npc.js`,
`js/portal.js`, `js/boat.js`, `js/tombstone.js`, `js/exploration.js`.
**Method:** structured grep audits + cache-bust ledger + live save-migration
testing in browser.

---

## Summary

**Issues found:** 4 (1 cosmetic admin bug, 1 dead import, 2 confirmed clean
after closer look)
**Save migration:** verified live on synthetic R4-era save — clean.
**Cache-bust drift:** none.
**Multi-agent half-mods:** none beyond the dead import.
**Logic errors:** none observed.

---

## Cache-bust ledger (all import tags)

After R6 P0 + P5 commits everything aligns:

```
main.js       → assets.js?v=r6-hud-polish, game.js?v=r6-hud-polish
index.html    → main.js?v=r6-hud-polish, style.css?v=r6-hud-polish
game.js       → player.js?v=r6-player-revert × 2
              → world.js?v=r5-content-8, enemy.js?v=r5-content, npc.js?v=r5-weapons
              → boat.js?v=r4 polish, tombstone.js?v=r5 aether, portal.js?v=r5 endgame
              → treasureChest.js?v=r4 chest, pillar.js?v=r4 pillars
              → exploration.js?v=r4 openworld, aetherFont.js?v=r4 font
              → mnemoforge.js?v=r4 singularity
              → constants.js?v=base, input.js?v=r3 polish, camera.js?v=base
```

The R5-era and older tags inside game.js are STABLE — those files haven't
been edited. Only the changed files (player.js, game.js itself via main.js)
needed bumps. No stale tags loading old code.

**Verdict: cache-bust CLEAN.** ✓

---

## Save schema v2 migration — live test on R4-era save

Built a synthetic R4 save in the browser:
- `currentRealmId: 'frontier'`
- `hasLevelUpAbility: true`, `hasMap: true`, `hasTalkedToElara: true`
- `enemyKillCounts: { total: 12, kinds: { blightworm: 5, sunscarab: 4 } }`
- No `schemaVersion`, no `weapons`, no `weaponChestsOpened` fields

Called `g._applySaveData(r4save)`. Result:

| Field | Restored as | Expected | Match |
|-------|-------------|----------|-------|
| realm | `frontier` | frontier | ✓ |
| hp | 3 | 3 | ✓ |
| level | 4 | 4 | ✓ |
| hasLevelUpAbility | true | true | ✓ |
| weapon | SHARDFANG | shardfang default | ✓ |
| mana | 5 | maxMana default | ✓ |
| weaponChestsOpened | {} | empty default | ✓ |
| toast | `SAVE MIGRATED v1 → v2` | yes | ✓ |

**Verdict: migration clean.** ✓ R4-era saves restore correctly with sane
defaults for all v2-only fields.

---

## Per-file findings

### `js/game.js` — line 23

**Issue:** `PLAYER_WEAPON_ORDER` is imported but never used inside game.js.
A leftover from R5 wiring — I added it thinking I'd need it for the admin
`grantWeapons` action but used a hardcoded `['amberwakeSpear', 'aetherStaff',
'voidGreatsword']` array instead.

**Severity:** LOW (dead import; no runtime effect; flagged by static grep).

**Fix:** drop the unused import in P4 light cleanup.

---

### `js/game.js` — `_runAdminAction('grantWeapons')` chest-open scope

**Issue:** The admin cheat marks `weaponChestsOpened[chest.id] = true` only
for chests CURRENTLY instantiated in `this.weaponChests` — which only
contains chests in the CURRENT realm. Granting weapons from driftmere
leaves the frontier amberwake-spear-chest + submerged aether-staff-chest +
submerged void-greatsword-chest tracked as not-opened, so they render
closed on realm switch.

**Effect:** the player can still walk up to a "closed" chest after granting
all weapons; `_activateWeaponChest` correctly falls through to "ALREADY
YOURS" instead of "CLAIMED" and re-marks the chest opened. Cosmetic only.

**Severity:** LOW (cosmetic, fully recoverable).

**Fix in P5:** seed `weaponChestsOpened` with all 3 R5 chest IDs in the
`grantWeapons` admin action so the chests stay opened across realms.

---

### `js/player.js` — `pendingCast` lifecycle

**Reviewed:** initialized to `null` in constructor, set in `_startAttack`
projectile branch, cleared in `_startAttack` melee branch, drained
exclusively by `consumeCastRequest()`, drained by `game.js:2213` once per
frame.

**Concern:** if a frame produces multiple `_startAttack` calls (impossible
under input layer but tested in stress R5 by direct method call), only
the LAST cast survives because `pendingCast` is a scalar. Tested with
20-iteration rapid swap — no error, mana drained as expected, no
projectiles lost (because the rate-limit imposed by `attackCooldownTimer`
prevents multiple casts per same frame in practice).

**Verdict: clean.** ✓ Scalar pendingCast is the right contract.

---

### `js/player.js` — `restoreWeaponState` save migration robustness

**Reviewed:** accepts arbitrary `state` (defaults to `{}`), guards every
field type (`typeof state.maxMana === 'number'`, array check for unlocks),
clamps mana to `[0, maxMana]`, falls back to `'shardfang'` if the saved
weapon ID isn't unlocked. Resets `pendingCast` to null.

**Verdict: clean.** ✓ Robust against malformed v2 saves and v1 fallbacks.

---

### `js/game.js` — `_updateProjectiles` friendly vs hostile branching

**Reviewed:** the branching reads `p.friendly` once per projectile per
frame. Friendly branch loops enemies, deduplicates via `p.victims` Set,
calls `enemy.takeHit(p.direction || 0, dmg, {damageType})`, registers
combo hit, records slain. Hostile branch unchanged from R4 code.

**Concerns considered:**
- ✓ `enemy.takeHit` returns boolean (not object) — code now correctly
  checks `enemy.health <= 0` for slain detection (was wrong in R5 first
  draft, fixed in same commit)
- ✓ `p.victims` Set prevents double-hit on same enemy
- ✓ `break` after first hit makes the bolt single-target
- ✓ `p.life` decay handles missed bolts cleanly

**Verdict: clean.** ✓

---

### `js/enemy.js` — `SandwormBoss._drawBodySegments` segment art unused

**Already documented** in `round6-image-audit.md` as P2-future-art. The
`sandworm_segment_row.png` (192 × 48, 3 frames) exists on disk but is
never loaded; `_drawBodySegments` always uses procedural `ctx.ellipse`
calls. Codex's R5 session log promised the wiring but only the art
landed. Wiring is a P5 candidate if time allows; otherwise R7.

**Severity:** LOW (cosmetic — body still draws as recognizable segments,
just procedural).

---

### `js/game.js` — `_applySaveData` guard chain

**Reviewed:** every field access uses `?.` / `??` / `||` / typeof guards.
Boolean coercion via `!!` for old-shape booleans. Legacy field
fallbacks for `hasReachedEastIsle` / `encounterCleared` (Round 3
holdovers). Migration shim sets defaults BEFORE the existing field reads.

**Verdict: clean.** ✓ The migration shim is positioned correctly (at top
of `_applySaveData`, before the field reads execute).

---

### `js/world.js` and friends — sweep

`world.js`, `npc.js`, `portal.js`, `boat.js`, `tombstone.js`,
`exploration.js`, `treasureChest.js`, `pillar.js`, `aetherFont.js`,
`mnemoforge.js`:

- `grep -nE 'TODO|FIXME|XXX|deprecated|_OLD|console\.log\('` across all
  → **0 matches**.
- All export their classes / data slots; no duplicate definitions.
- No half-finished feature flags or dead branches observed.
- `world.js` data slots for R5 chests (`amberwakeSpearChestSpawn`,
  `aetherStaffChestSpawn`, `voidGreatswordChestSpawn`) and post-ending
  NPCs (`postEndingNpcSpawns`) are clean data — properly consumed by
  `game.js`.

**Verdict: clean.** ✓

---

## Fixes scheduled for P4 / P5

| Phase | Issue | Effort | Risk |
|-------|-------|--------|------|
| P4 | Dead `PLAYER_WEAPON_ORDER` import in game.js | trivial | none |
| P5 | grantWeapons cross-realm chest tracking | trivial | none |
| Future | SandwormBoss segment art wiring | small | tested visual change |
