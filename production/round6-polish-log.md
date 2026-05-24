# Round 6 — Solo Polish & Audit Log

**Date:** 2026-05-25
**Author:** claude_code (solo polish + audit)
**Goal:** Studio quality. NOT building features. Ideas → `round6-future-ideas.md`.
**Live site:** https://alexshen1227-spec.github.io/zendoria/
**Stop conditions:** `production/KILL` exists, or all 6 phases + sprite fix complete.

---

## Phase index

| Phase | Status | Output |
|-------|--------|--------|
| P0 — Player sprite fix | **DONE** (`f443948`) | revert R5 broken 4-dir art + restore mirror logic |
| P0 — Read R5 + scaffold | **DONE** | this log + future-ideas + image-audit + playtest-log + code-audit |
| P1 — Image audit | pending | `round6-image-audit.md` |
| P2 — 5-round playtest | pending | `round6-playtest-log.md` |
| P3 — Code audit | pending | `round6-code-audit.md` |
| P4 — Light cleanup | pending | inline + this log |
| P5 — Studio polish | pending | inline + this log |
| P6 — Final report | pending | `round6-final-report.md` |

---

## Running fix log (oldest → newest)

### 2026-05-25 — Player sprite (P0, commit `f443948`)

**Diagnosis:** R5 commit `b9971f3` shipped a 160×160 file named "4-directional
player walk sheet" claiming 4 rows × 5 cols × 32×40 frames. The actual image was
5 columns of a single front-facing walk animation where each character is 160
pixels tall (no real per-direction art). The engine sliced it into 4 row × 5
col cells and rendered:
- DOWN (row 0) → top 40 px (head + hat)
- LEFT (row 1) → next 40 px (torso + arms)
- RIGHT (row 2) → next 40 px (hips)
- UP (row 3) → bottom 40 px (boots)

In-game the player showed as a different vertical slice of the same character
in every direction — a head only when walking down, boots only when walking up.
The R5 `_currentFrame()` change to return `{col, row}` was wired correctly
against the false claim in the art-manifest.

**Fix:** Reverted to the pre-R5 working sheet (`506db31`, 160×40, 9450 bytes,
5 frames, single direction) + restored `_currentFrame()` to return scalar col
+ restored 2 draw sites to use `flipX: this.facingLeft` for LEFT mirror. Bumped
cache-bust tag to `20260525-r6-player-revert` everywhere.

**Verified in browser:** Player renders as full character, all 4 directions
draw the same single-direction art with LEFT mirrored. Sheet dims 160×40, 5
frames, `_currentFrame()` returns scalar 0..4.

**Files:** `assets/sprites/player/driftwalker_walk_strip.png`, `js/player.js`,
`js/game.js`, `js/main.js`, `index.html`.

---

## Cache-bust ledger

| Date | Tag | Trigger |
|------|-----|---------|
| 2026-05-25 | `20260525-r6-player-revert` | Player sprite revert (R6 P0) |
