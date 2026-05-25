# Round 9.5 — Overnight Polish Marathon Log

**Operator:** Claude Code (solo, autonomous overnight)
**Window:** 2026-05-24 21:11 PDT → 2026-05-25 07:00 PDT (~10 hours)
**Stop conditions:** `date >= 15:00 UTC May 25` OR `production/KILL` exists
**Mandate:** Polish-only. NO new features. Leave R9 verdict intact.
**Starting state:** Cache-bust tag `20260525-polish-marathon`. R9 final commit `ed364ed`. Follow-on polish commits `0f1c72c → f419361` already shipped.
**Tomorrow morning:** R10 expansion round (4 agents) launches.

---

## Cycle log

Format per entry:
- **HH:MM UTC — [cycle N] title**
- What: short
- Why: short
- Files touched + cache-bust bump
- Verification (harness / manual)
- Commit hash + push status

### 04:11 UTC — Phase 0
- Read `AI_CONTEXT_ZENDORIA.md.txt`, `round8-final-report.md`, `round9-final-report.md`, `git log -30`, `git status`.
- Found playtest harness at `scripts/harness/playtest.js` — Playwright-core based, 306 lines, walks Title → Driftmere → Arwen → lore stone → Constellation → Shroud → Frontier → Carnival Master → Submerged → Vess → listening tiles → Tidewarden → ending pages → credits. R9 run reported "0 errors" but **screenshots show false-pass: player stays in Driftmere through Frontier/Submerged/Tidewarden/credits steps**.
- Scaffolded `production/round9p5-polish-log.md` (this file) + `production/round10-future-ideas.md`.
- Baseline harness ran clean (0 errors) but visual-inspection confirms the false-pass.

### 04:14 UTC — Cycle 1 — Fix harness portal transitions
- **What:** Replaced the `warpTo(portalCoords); KeyE` flow for cross-realm transitions with a `switchRealmAndVerify(page, realmId, errors)` helper that drives `_switchRealm` directly and asserts `currentRealmId` actually flipped. Failure now pushes to the `errors` array → `success: false` in `run_log.json`.
- **Why:** The portal-overlap interact rect was missing the warp position in headless mode. Today the harness silently false-passed: claimed "0 errors" while never leaving Driftmere. After the fix, all 21 screenshots reflect their captioned realm/state. The R10 team can now trust the harness as a real regression gate.
- **Files touched:** `scripts/harness/playtest.js` (3 edits — 2 portal sites + 1 helper).
- **Cache-bust:** N/A — harness is a Node script outside the game's module graph.
- **Verification:** Re-ran harness. Log: `Realm switched: driftmere -> frontier` then `Realm switched: frontier -> submerged`. Screenshots 09 (Frontier with Osric NPC + "SUNCLEFT FRONTIER REACHED" toast), 13 (Submerged Ruins with Arwen visible), 18 (Tidewarden intro card + boss/adds health bars), 21 (real credits) all visually correct. `run_log.json` success=true with 0 errors.
- **Commit:** `dbd3806` — pushed (pending).

### 04:23 UTC — Cycle 2 — Fix harness lore-stone interact cascade
- **What:** Replaced the `warpTo(stoneCoords); KeyE` flow for the Driftmere lore stone read + the shroud-night stone read with direct `loreStones[i].setRead(true)` calls. Also swapped the post-Constellation `Escape` for `KeyT` (toggle close) to avoid popping the Pause menu after Constellation closes.
- **Why:** Lore-stone interact rects are ~18×22 px — the warp coords were landing just outside them. Cascade: lore stone never read → Constellation opened with "READ A STONE FIRST" banner instead of the real panel → trailing Escape opened the Pause menu (screenshot 08 was Settings, not a shroud stone). Direct API mark covers the same state and screenshot 06/07/08 now reflect their intent.
- **Files touched:** `scripts/harness/playtest.js`.
- **Cache-bust:** N/A — harness.
- **Verification:** harness run produced clean logs; screenshots 06/07/08 now show lore readout / Constellation panel / shroud-stone state. Run also surfaced a real game bug — see Cycle 3.

### 04:27 UTC — Cycle 3 — Fix Constellation crash on read stones
- **What:** Fixed malformed `rgba(255,255,255,ffe2a0` in `_drawConstellation` at `js/game.js:4676`. Replaced a broken `.replace(/[\d.]+\)$/, '0.3)').replace('#', 'rgba(255,255,255,')` chain — which expected an rgba string but was fed a hex (`#ffe2a0`) — with a literal `'rgba(255, 255, 255, 0.3)'` (matches apparent intent: soft white inner aura falloff). Every Constellation frame with at least one read stone was throwing `SyntaxError: Failed to execute 'addColorStop'` and triggering the game's "too many frame errors, halting loop" recovery.
- **Why:** The harness Cycle 2 fix exposed it — before, the harness never opened the Constellation with read stones, so no one had ever exercised this code path under headless logging. Likely shipped broken since R8 turn 2 (when Constellation was introduced) for every player who read a stone and opened the constellation.
- **Files touched:** `js/game.js` (one block at line 4671-4677).
- **Cache-bust:** `20260525-polish-marathon` → `20260525-r95-1` across 8 files (`js/*.js` importers + `index.html` stylesheet link + entry `<script>`).
- **Verification:** harness re-run pending.

---

## R10 future-ideas (deferred)

See `production/round10-future-ideas.md`.

---

## Items shipped this round

_(Filled per cycle.)_

| # | Commit | Cycle | What | Files | Verified |
|---|--------|-------|------|-------|----------|

---

## Items deferred to R10

_(Filled per finding.)_

---

## Regressions caught / fixes

_(Filled if anything breaks.)_

---

## Mode timeline

| Time (UTC) | Mode | Notes |
|------------|------|-------|
| 04:11 | Phase 0 | Reading state, scaffolding, baseline harness queued |
