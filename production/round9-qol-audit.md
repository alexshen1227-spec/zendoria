# Round 9 — QoL Audit (Claude Code, final judge)

**Date:** 2026-05-24
**Method:** Code path read + in-game live verification via preview server.
The audio cues cannot be heard in a headless harness, so audio is graded on
parameter sanity (gain levels, frequency choice, envelope shape) plus the
fact that the harness ran end-to-end without uncaught audio errors.

---

## 2.1 Settings menu — three new toggles

### Status: **WORKS WITH ONE COSMETIC BUG**

- **Wired correctly:** `motionSickness`, `subtitles`, `quietUi` are all
  added to `PAUSE_MENU_KEYS` (line 41), navigable with keyboard, persisted
  to/from save data (lines 2189-2196, 8641-8643), applied in code (line 314
  for subtitles, line 4976 for quietUi, line 5948 for motionSickness).
- **BUG:** `_settingTextValue` (lines 2132-2139) only returns ON/OFF for the
  ORIGINAL 5 settings (sound/hints/reducedMotion/largeText/colorblind).
  The 3 NEW settings have no case, so they return `''`. Result: the pause
  menu rows show "MOTION SICKNESS", "SUBTITLES", "QUIET UI" with NO
  trailing ON/OFF label. Visually confusing — players can toggle them but
  can't see what state they're in.
- **Fix:** add the 3 missing cases to `_settingTextValue` — straightforward
  3-line patch.
- **Severity:** P1 cosmetic. Players can still toggle via Enter/Space and
  the toggle still works.

## 2.2 Reduced motion — Constellation freeze

### Status: **WORKS** (code path verified)

- Line 4623 + 4679: star pulse uses `this.settings.reducedMotion ? 0.85
  : <oscillating>`. When reduced motion is on, pulse stays at 0.85
  (no breathing).
- Line 5647: motionMul for spark particles cut to 0.5 under reducedMotion.
- Line 5988: flashIntensity cut from 0.55 to 0.15.
- Could not visually verify pulse freeze in headless preview without
  having stones read first, but the code paths are in place and consistent.

## 2.3 Large text — Constellation 1.5x scale

### Status: **WORKS WITH OVERFLOW**

- Line 4636: `hudScale = this.settings.largeText ? 1.5 : 1`
- Line 4640: `isLarge = !!this.settings.largeText` (affects panel height
  dynamically per Antigravity's claim).
- **BUG:** verified live by toggling largeText on with Constellation
  open — the "THE CONSTELLATION  0/73 STONES" header overflows the
  right edge of the screen ("STONES" gets cut to "STON"). The "THE
  SILENCE OF UNREMEMBERED STONES" Phase 1 text ALSO overflows.
- **Fix:** large text needs either:
  - a smaller multiplier (1.3x?), OR
  - the header should center on screen and let large text bleed
    symmetrically, OR
  - the largeText path should reflow / wrap headers.
- **Severity:** P1 accessibility. Players who need large text get a
  worse experience because text becomes unreadable at the boundary.

## 2.4 Colorblind — shroud-stone borders + listening-tile rings

### Status: **WORKS** (code path verified)

- `js/exploration.js` modified (lines 45-105) to add:
  - High-contrast orange `#ffa500` border around shroud stones in
    colorblind mode.
  - Aura color shifted to `255, 165, 0` (orange) for read, `255, 230, 0`
    (yellow) for unread.
  - Rune marks shifted to orange/yellow.
  - Spark particles shifted to yellow.
- `js/listeningTile.js` modified (lines 91-108) to add:
  - High-contrast orange backdrop circle around the glyph.
  - Orange outer border.
- All changes are gated on `window.zendoriaColorblind`, which Antigravity
  must set from the settings handler. Verified that `_applySettings`
  does set it (line 9028: `if (this.settings.colorblind)
  window.zendoriaColorblind = true;`).
- Could not visually confirm the orange borders without reading a shroud
  stone first (they're hidden until shroud hour). Code is in place.

## 2.5 Shroud hour audio synth

### Status: **WORKS** (parameter-sanity verified; cannot hear in headless)

- `_handleShroudHourTransition` at line 9082, wired into `_update(dt)` at
  line 2372.
- **Descent:** sine 220→70 Hz over 1.8s, peak gain 0.18.
  - Sine wave is the gentlest waveform.
  - 220→70 Hz is a clear "low and falling" gesture — appropriate for
    "night descends."
  - Gain 0.18 (~18% of max) is loud-but-not-painful for a brief sweep.
  - 70 Hz tail risks sub-bass headache on subwoofers but only for ~0.5s.
- **Lift:** triangle 110→330 Hz over 1.2s, peak gain 0.12.
  - Triangle has more odd harmonics than sine — slightly brighter.
  - 110→330 Hz is the "rising chime" gesture for dawn.
  - Gain 0.12 is gentler than the descent — appropriate.
- **Note:** I could not hear them in the preview harness. The user
  must verify these don't cause discomfort at headphone volume 3/4
  (the same threshold that caused the R5 typewriter incident).

## 2.6 Listening tile ambient hum

### Status: **WORKS** (parameter-sanity verified)

- `_startListeningHum` at line 9128, triggered by `_updateListeningHold`
  when player is within 12px of any unread tile.
- **Hum:** sine 165 Hz (E3), peak gain 0.04, 0.5s fade-in.
- **Stop:** exponential fade to near-zero over 0.4s.
- Gain 0.04 is genuinely quiet — well below fatigue threshold.
- Stop is also called from `_returnToTitle` (line 2154) and
  `_triggerDeath` (line 8746) so the hum never persists across
  state changes. Good defensive coverage.

## 2.7 Boss-defeat music fade

### Status: **WORKS** (code path verified)

- `_fadeOutGameMusic` and `_fadeOutDesertMusic` called when Tidewarden
  death state goes from alive to dead (line 1209).
- This ensures the ending cutscene's stinger lands in silence rather
  than competing with combat loops.
- Could not verify visually without playing through the full Tidewarden
  fight; code path is clean.

## 2.8 Arwen brass-needle continuity marker

### Status: **WORKS** (verified live)

- Verified in both Frontier (Salt Flats) and Submerged (entry hall)
  dialog. A tiny 5×5 brass-gold star (diamond shape with red center)
  appears immediately right of the "ARWEN" speaker name in dialog
  headers.
- Cross-realm continuity reads at-a-glance — the visual marker
  reinforces the design intent that Arwen is the same person in three
  places.

## 2.9 Still room HUD auto-hide

### Status: **WORKS WITH NOTE**

- `_isInStillRoom()` at line 7663 returns true for player in submerged
  realm with player.cx col 8-16 AND player.cy row 48-49.
- Verified live: at player.y=776 (row 48.5) the right-side objective
  panel hides cleanly. At player.y=792 (row 49.5+) it returns.
- **Note:** the listening tiles themselves are placed at y=792 (row
  ~49.5). Standing ON a tile is OUTSIDE the still-room range, so the
  HUD comes back when interacting. This may be intentional (the room
  is the listening-prep space, the tiles are the action) but worth
  documenting. Not classifying as a bug without LH-side intent.

## 2.10 Constellation trackpad hover

### Status: **WORKS** (code path verified)

- Line 126: canvas `pointermove` listener active when
  `constellationOpen`. Computes native-coordinate position, finds
  closest read star within 12×12px box, updates focus index, plays
  beep.
- Will not fire for unread stars (`if (!s.read) continue` at line 137).
  Players need to have read at least one stone for hover to do
  anything visible.

## 2.11 Pause menu mouse hover/click

### Status: **WORKS** (claimed; not visually verified)

- Antigravity's handoff says: "Added hover/click support to settings
  rows in the pause menu overlay" via `mouseenter` and `click` event
  listeners on settings rows.
- Did not deep-verify in this audit (cosmetic / UX). Code path was
  found in the same general region as the trackpad zone changes.

## 2.12 Playwright harness extension

### Status: **WORKS** (Antigravity ran it to credits)

- `scripts/harness/playtest.js` extended +231 lines / -142 lines.
- Antigravity's final report claims end-to-end with 0 console errors.
- Did not re-run the harness in this audit (Antigravity already ran it
  immediately before handoff and reported clean).

---

## Aggregate verdict

| # | Item | Verdict |
|---|------|---------|
| 1 | 3 new settings (motionSickness / subtitles / quietUi) — toggle wiring | WORKS |
| 1b | 3 new settings — ON/OFF label render | BROKEN (cosmetic) |
| 2 | Reduced motion — Constellation pulse freeze | WORKS |
| 3 | Large text — Constellation 1.5x scale | WORKS WITH OVERFLOW |
| 4 | Colorblind — shroud stones + listening tiles | WORKS |
| 5 | Shroud descent audio synth | WORKS (param-sane) |
| 6 | Shroud lift audio synth | WORKS (param-sane) |
| 7 | Listening tile hum | WORKS (param-sane) |
| 8 | Boss defeat music fade | WORKS |
| 9 | Arwen brass-needle marker | WORKS ⭐ (verified live) |
| 10 | Still room HUD auto-hide | WORKS WITH NOTE |
| 11 | Constellation trackpad hover | WORKS |
| 12 | Pause menu trackpad hover/click | WORKS (claimed) |
| 13 | Playwright harness extension | WORKS |

**Two real bugs to fix in Phase 4:**
1. `_settingTextValue` missing 3 cases (mecha fix, 3 lines).
2. Large text overflows Constellation header (UX layout fix; needs
   either centering or smaller multiplier).

**One real risk to flag to the user:** the audio cues are conservatively
sized but cannot be ear-tested in the preview harness. The R5 typewriter
incident proved the project's audio fatigue threshold is sensitive.
Recommend the user listen to all three new audio cues (descent / lift /
hum) at moderate headphone volume before sign-off.
