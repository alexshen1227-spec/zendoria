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
- **Verification:** harness re-run clean (0 errors); screenshot 07 shows "THE CONSTELLATION 1/21 STONES" with the read star pulsing under the focus ring.
- **Commit:** `6d5bb31` — pushed.

### 04:38 UTC — Cycle 4 — Typo sweep (13 HIGH + 6 MED glyph defects)
- **What:** Scrubbed every player-facing string that used a character outside the pixel-font CHARSET (`ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:.,!?-/ `). Replaced apostrophes (`'`), em-dashes (`—`), parens (`(` `)`), `+`, `%`, `→`, double-hyphen (`--`), `<` `>` with charset-safe forms. Surfaces affected:
  - Ending cutscene (`THE TIDEWARDEN'S CLOAK` → `THE TIDEWARDENS CLOAK`)
  - Credits scroll (`— A 3-AI AUTONOMOUS BUILD —` → `A 3-AI AUTONOMOUS BUILD`, `&` → `AND`)
  - Boatman rowboat dialog (7 contractions expanded to full forms)
  - 3 toasts: endgame priming, sandworm-down, tide-gate-sealed (em-dash → period)
  - Boss phase-2 label (`TIDEWARDEN — ORACLE` → `TIDEWARDEN: ORACLE`)
  - Constellation realm tag (parens dropped), bottom hint (`< > NAVIGATE` → `ARROWS NAVIGATE`), missing-body fallback (`--` → period)
  - Echoed re-read title (`WEATHERED STELE  (ECHOED)` → `WEATHERED STELE: ECHOED`)
  - First-read constellation hint (`T  VIEW THE CONSTELLATION` → `T: VIEW THE CONSTELLATION`)
  - Dev teleport + save migration toasts (arrows → colon/word)
  - 3 lore stones referencing `ZEN-KORAH` (canonical apostrophe-version is `Zen'Korah` — neither renders cleanly, so chose `ZENKORAH` matching the project's existing convention for `ELARAS`, `PILGRIMS`, `KEEPERS`)
  - 2 lore stones with em-dashes (`BURNT-PLAIN CAIRN`, `SOMETHING IS STILL DREAMING` — both rephrased to period)
  - 3 NPC dialog lines (Sable double-hyphen, Halden's coral edge, Mira's salt wraiths, Iri's listening might) — em-dashes/double-hyphens → periods
  - `TOVIN'S ROUTE WARD SET`, `TOVIN NEEDS ELARA'S MAP`, `TRAVELER'S STONE` — apostrophes dropped
  - 3 skill-tree `effectText` entries (`CRIT +8%`, `LIFESTEAL 18%`, `REACH +24`) → `CRIT 8 PCT`, `LIFESTEAL 18 PCT`, `REACH 24`
- **Why:** Pixel-font CHARSET is fixed; any character outside it renders as the last glyph (a blank/space), producing visible "broken glyph" defects in extremely high-visibility surfaces (boss labels, credits, endings, dialog). 13 of 19 surveyor findings were HIGH severity. The "right" long-term fix (extending the font atlas) is logged to R10 future-ideas; tonight's polish is the surgical scrub.
- **Files touched:** `js/game.js` (10 string edits), `js/world.js` (9 string edits), `js/player.js` (3 effectText edits).
- **Cache-bust:** `20260525-r95-1` → `20260525-r95-2` across 8 files.
- **Verification:** harness clean (0 errors). Ending page 2 renders cleanly with no broken glyphs.
- **Commit:** `fce9848` — pushed.

### 04:42 UTC — Cycle 5 — Scrub 26 middle-dot `·` glyph defects
- **What:** Mass-replaced ` · ` with `, ` across `js/game.js`. The middle dot character isn't in the pixel font CHARSET, so it rendered as blank — every toast, interact prompt, and map label using it had a hole where the separator should be.
- **Why:** The original dialog audit missed `·`. 26 instances found in extremely high-visibility surfaces: every toast (`PILLAR SHATTERED · 2 LEFT`, `CHECKPOINT SAVED · NAME`), the tombstone interact prompt (`E: SAVE · RESTORE HP`), the map header (`WORLD MAP · DRIFTMERE`), the death-screen reload toast (`RELOADED · NAME · BRIEF INVULNERABILITY`), AETHER FONT cooldown label, MNEMOFORGE messages.
- **Files touched:** `js/game.js` (26 sites; single sed).
- **Cache-bust:** rides with cycle 6 → `r95-3`.

### 04:48 UTC — Cycle 6 — Shorten K SKILL POINT beacon (HUD readability)
- **What:** Changed the singular skill-point beacon text from `K  NEW SKILL POINT` (18 chars, ~120 px wide box) to `K  SKILL POINT` (14 chars, ~96 px). The right HUD action panel starts at native x=116; the longer beacon ended at x=132, so the right panel's first 1-2 letters were covered each frame — `ESC MENU` read as `FSC MENU`, `M MAP` read as `MAP`.
- **Why:** Wave-3 visual surveyor flagged "M MOD" recurring across every HUD screenshot — that was the M being partially clipped by the beacon's right edge. The reading bug was in every shot where the player had a skill point pending (most of the game once basic unlocks hit).
- **Files touched:** `js/game.js` (`_drawSkillPointBeacon`).
- **Cache-bust:** `r95-2` → `r95-3` (combined with cycle 5).
- **Verification:** harness clean; screenshot 17 shows beacon = `K  SKILL POINT` and right panel rows are fully visible.
- **Commit:** `5c11d5a` — pushed.

### 04:50 UTC — Cycle 7 — Suppress lore readout under open dialog
- **What:** Added `if (this.dialog) return;` guard at top of `_drawLoreReadout`. Now when a dialog is open, the active lore-readout panel doesn't draw behind it.
- **Why:** Repro: complete a listening-tile memory, then open an NPC dialog within the 7-second readout timer. The dialog box isn't fully opaque, so the readout body ghosted through. Visible in harness screenshot 17 — MEMORY OF SONG text bleeding behind Vess's portrait panel.
- **Files touched:** `js/game.js`.
- **Cache-bust:** `r95-3` → `r95-4`.
- **Verification:** harness clean (0 errors); screenshot 17 now shows clean Vess dialog with no ghost text.
- **Commit:** `029b678` — pushed.

### 04:57 UTC — Cycle 8 — Bracket scrub + credits color match
- **What:** Three small fixes from wave-4 audit:
  - PAUSED overlay `STONES READ N/M [REALM]` → `STONES READ N/M IN REALM` (brackets not in CHARSET; players saw 'invisible-but-spaced' gaps).
  - Cutscene + credits skip hint `[ENTER] CONTINUE` / `[ENTER] RETURN TO TITLE` → `ENTER  CONTINUE` / `ENTER  RETURN TO TITLE` (same bracket issue).
  - Credits-line color highlight check compared against stale strings (`'— A 3-AI AUTONOMOUS BUILD —'` and `'ROUND 4: AETHER & ENDGAME'`) that no longer exist post-cycle-4 scrub. Two lines were silently rendering in default cyan instead of intended gold. Rebuilt as a Set-style `isHighlight` matching the current strings + maintenance comment.
- **Why:** Wave-4 visual surveyor flagged brackets as blank-glyph defects in highly visible surfaces (PAUSED is opened often, cutscene + credits are end-game key moments). The credits color regression was a side-effect of my own cycle-4 string edits — caught it in the same audit pass.
- **Files touched:** `js/game.js` (3 edits), `production/round10-future-ideas.md` (appended 5 R10 items).
- **Cache-bust:** `r95-4` → `r95-5`.
- **Verification:** harness clean (0 errors).
- **Commit:** `b7b4d25` — pushed.

### 05:09 UTC — Cycle 9 — Final glyph scrub (4 wave-5 finds)
- **What:** Four more CHARSET defects caught by wave-5 surveyor (mnemoforge / reward / world map / shrines / chests / boss intros audit):
  - `js/exploration.js:110` — shrine buff `'DAMAGE +1'` (the `+`) → `'DAMAGE BOOST'`.
  - `js/exploration.js:111` — shrine buff `'SPEED +25%'` (both `+` and `%`) → `'SPEED BOOST'`.
  - `js/game.js:6342` — mnemoforge prompt `'E: RE-TEMPER, -20% NEXT-LEVEL XP'` (`%`) → `'E: RE-TEMPER, COSTS A FIFTH OF NEXT XP'`.
  - `js/game.js:4434` — gate-sealed pillar toast `THE GATE IS SEALED — N PILLAR(S) STILL STANDING` (em-dash in a template-string variant, missed by cycle 4) → period-form.
- **Why:** Final pass before transitioning to DORMANT. The two shrine-buff names appear on every shrine activation (player will see them often). The mnemoforge prompt is the re-temper cost label. The pillar-count toast is shown when trying to use the Tide Gate before pillars are down — visible to anyone who walks to the gate early.
- **Files touched:** `js/exploration.js` (2 SHRINE_KINDS entries), `js/game.js` (2 string edits).
- **Cache-bust:** `r95-5` → `r95-6`.
- **Verification:** harness clean. Followed by global grep sweep for any remaining `%`, `+`, `·`, `→`, `—`, `[`, `]`, `'` in player-facing UPPERCASE strings → zero matches.
- **Commit:** `6b34a9f` — pushed.

---

## Going dormant @ 05:11 UTC

Active queue exhausted. Polish-night verdict: every HIGH-severity surveyor finding across 5 waves has been fixed and harness-verified. Dormant-watch begins.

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
| 04:14 | ACTIVE | First cycle (harness portal fix). 9 cycles + 1 docs-only commit in this window. |
| 05:11 | DORMANT | Polish queue exhausted. All HIGH findings fixed across waves 1-5. Harness re-verified clean. Continuing in dormant-watch mode until 15:00 UTC stop. |
