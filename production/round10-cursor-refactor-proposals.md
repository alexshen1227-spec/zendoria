# Round 10 — Cursor Tech Health — Refactor & Consistency Proposals

**Date:** 2026-05-25  
**Agent:** cursor  
**Rule:** Cross-module or large refactors need **Claude Code sign-off**. Small single-file fixes OK when not under another agent's claim.

---

## 1. Damage / HP API (consistent — no action)

| Symbol | Location | Role |
|--------|----------|------|
| `player.takeDamage(amount, knockback)` | `js/player.js` | Player-only |
| `enemy.takeHit(...)` | `js/enemy.js` | Enemy damage intake |
| No `applyDamage` / `dealDamage` / `hurtTarget` duplicates found | — | ✅ |

Combat naming is **already unified** around `takeDamage` / `takeHit`.

---

## 2. Cache-bust tags (healthy in production chain)

**Current unified tag:** `20260525-r95-6` on `index.html` → `main.js` → all `game.js` imports.

| Check | Result |
|-------|--------|
| All `js/*.js` import lines use same tag | ✅ (grep 2026-05-25) |
| Stale `exploration.js` tag from R9 | ✅ Fixed in R9 (`r9-claude-final` → later normalized to `r95-6`) |
| `tmp/round9/verify-*.html` | Stale tags — **dev-only**, not shipped |
| CSS in `index.html` | `20260525-r95-6` aligned with JS |

**Proposal:** When any agent edits JS, bump **all three**: `index.html`, `js/main.js`, and every `?v=` in the edited module's import graph. Add a one-line check to `scripts/harness/playtest.js` or a tiny `scripts/check-cache-bust.mjs` (future).

---

## 3. Dead / legacy symbols (low priority)

| Item | Notes | Proposal |
|------|-------|----------|
| `PLAYER_WEAPON_ORDER` | Used in `player.js` | Keep — not dead (R6 removed dead *import* only) |
| `legacyDesertProgress` / `hasEnteredIndex` in `_applySaveData` | Save migration | Keep until schema v3 |
| Constellation `createRadialGradient` in read-star branch | Allocated, unused fill | Delete 4 lines in `game.js` when claim free |
| `assets/reference/provided_pixel_art/` | **Empty in this workspace** | Death screen PNGs missing on disk — see asset audit |

---

## 4. Error-handling style

- Audio helpers: `try/catch` + silent fail — consistent, intentional for browser autoplay policy.
- `loadImage` in `sprite.js`: rejects on error — assets.js falls back to placeholder for optional art.
- **Inconsistency:** death screen `loadImage` uses `%20`-encoded paths in `assets.js` while `index.html` uses literal spaces — both fail if files absent; align encoding when files are restored.

---

## 5. `game.js` decomposition (large refactor — **do not unilaterally**)

**Problem:** ~9,800 lines, 4-agent touch magnet.  
**Options for Claude Code:**

| Option | Pros | Cons |
|--------|------|------|
| A. Extract `dayNight.js`, `constellation.js`, `saveSchema.js` | Clear ownership | Many imports; cache-bust blast radius |
| B. Extract `renderHud.js` / `renderWorld.js` | Shrinks draw methods | Still coupled to `Game` state |
| C. Status quo + module guide doc | Zero regression risk | Archaeological growth continues |

**Cursor recommendation:** Option A in a **dedicated R11 tech sprint**, one extract per commit with harness green each time.

---

## 6. Module-level documentation (blocked without cache bump)

Adding top-of-file comments to `constants.js`, `input.js`, etc. requires bumping `?v=` on imports in `game.js` (currently **Antigravity claim**).

**Shipped instead:** `production/round10-cursor-module-guide.md` (companion doc, this round).

---

## 7. Small fixes approved for future (single-file)

| Fix | File | Owner |
|-----|------|-------|
| Particle cap | `game.js` | Claude Code / after Antigravity releases claim |
| Remove unused gradient in constellation draw | `game.js` | Same |
| Death PNG paths → match `index.html` or add files to `assets/reference/` | `assets.js` + assets on disk | Codex art / Architect |

---

## 8. CHARSET / UI (out of lane — note only)

R9.5 commits scrubbed charset-unsafe glyphs in player-facing text. Tech Health should **grep for non-ASCII** before release gates — pattern: `/[^\x00-\x7F]/` on `world.js` dialog strings and HUD literals.
