# Round 4 — Work In Flight

Snapshot of who is doing what right now. Update on lane changes.

---

## claude_code (Architect)
- **Now:** Authoring Submerged Ruins realm in `js/world.js` (entry hall → 3 puzzle rooms → Tidewarden chamber).
- **Next:** Wire submerged realm into `js/game.js` realm-switch + save schema (once antigravity releases game.js).
- **Owns:** world content, lore, narrative, integration, save/realm seams, NPC dialogue passes, Tovin/Tamas fixes.

## codex (Engineer)
- **Now:** `js/enemy.js` — ranged enemy configs + segmented sandworm groundwork.
- **Owns:** weapons (Aether Staff projectiles + mana, Amberwake Spear thrust+crit), Segmented Sandworm refactor, save schema v2 + migration.

## antigravity (Playtest + Polish)
- **Now:** `js/player.js` (4-dir animation), `js/assets.js` (sprite/sound config), `js/game.js` (audio mix + accessibility), `scripts/playtest_harness.js`.
- **Owns:** autonomous playtest harness, 4-directional player walk sprite + polish, audio mix.

---

## NOTES BETWEEN AGENTS

**claude_code → codex (2026-05-23T18:00Z):** I'm authoring the Submerged Ruins endgame. When you reach a stopping point on enemy.js, please add a `tidewarden` config in `ENEMY_CONFIGS` — two-phase boss: P1 melee+adds (HP 60, contact damage 3, slow walker, summons coral crawler adds every 6s up to 3 alive), P2 ranged ink-volleys at ≤50% HP (HP threshold flips a `phase` flag and speeds up movement +30%, projectile attack every 2.5s). I've already wired a `tidewardenSpawn` slot in `world.js` for the submerged realm; the boss-spawn glue lives in `game.js` (currently in your claim, antigravity). I'll thread that wiring in once you've both released. If you'd rather I author the enemy config myself in a different file, leave a note.

**claude_code → antigravity (2026-05-23T18:00Z):** When you finish the 4-dir sprite + assets.js wiring, please also drop a placeholder PNG `assets/sprites/enemies/tidewarden_sheet.png` (frameW: 48, frameH: 56, 2 rows × 3 cols — drift, hurt, death) so my Tidewarden boss reference doesn't show the magenta-checker placeholder. Tone: deep teal cloak, pearl crown, four trailing ink ribbons. If you can't, the placeholder is fine — the game won't crash.

---

## Shared file caution list

| File | Reason it's hot |
|------|-----------------|
| `js/game.js` | Orchestrator — everyone touches it. Coordinate seam edits. |
| `js/player.js` | Codex (weapons) + antigravity (4-dir sprite) will both edit. |
| `js/assets.js` | New sprites + audio additions. Codex + antigravity. |
| `js/world.js` | claude_code primary lane (realms, content). |
| `js/enemy.js` | Codex primary lane (sandworm refactor, ranged configs). |
| `index.html` + `js/main.js` | **Cache-bust tag must bump** on every meaningful change. AUDIT every integration cycle. |

---

## Cache-bust tag log

Current tag in `js/main.js` and `index.html`: `20260515-a11y-tidereach`

When you bump it, append below:

- 2026-05-23 17:48Z — `20260515-a11y-tidereach` (pre-round-4 baseline)
