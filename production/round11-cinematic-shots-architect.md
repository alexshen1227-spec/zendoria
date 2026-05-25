# Round 11 — Cinematic Shot List (ARCHITECT DETAIL)

**Author:** claude_code (Architect lane, R11)
**Audience:** Antigravity 2.0 (cinematic wiring lane)
**Pairs with:** `production/round11-cinematic-shots.md` (Antigravity's stub)
**Status:** Architect's full spec — Antigravity tunes pacing + integrates triggers.
**Updated:** 2026-05-25 (R11 follow-up cinematic redo) — see "FINAL CINEMATIC 1" block below for the actual deployed opening. The original 4-shot spec in this doc was extended to 7 shots in the follow-up, and the world-reveal approach changed from "overlay UI on top of world" to "cosmic backdrop behind world." This doc's CINEMATIC 1 section is preserved for history.

This is the architect's full curation pass on the two cinematic peaks. The
runtime primitives are already on `main`:
- `js/camera.js` (committed in `f615cc6` bundled with Antigravity's juice)
- `js/cinematic.js` (to be committed in the next claude_code commit — the
  `CinematicRunner` class. See `js/cinematic.js` JSDoc for the API.)

---

## INTEGRATION — what Antigravity adds to game.js (~6 lines)

```js
// 1. Import at top of game.js:
import { CinematicRunner } from './cinematic.js?v=20260525-r11-antigravity-juice';

// 2. In Game constructor, right after `this.camera = new Camera();`:
this.cinematic = new CinematicRunner(this.camera);

// 3. In Game._update(dt), at the very top — BEFORE the endingState check:
if (this.cinematic.active) {
    this.cinematic.update(dt);
    if (this.input.wasPressed('Space') ||
        this.input.wasPressed('Enter') ||
        this.input.wasPressed('NumpadEnter')) {
        this.cinematic.skipCurrent();
    }
    return;
}
```

That's it. Camera handles its own tween; CinematicRunner sequences shots
+ skip; Game gates input via the early return (same pattern as
`endingState`).

To actually play a cinematic, anywhere in Game:

```js
this.cinematic.play({
    id: 'opening',
    shots: [ /* see below */ ],
    skippable: true,
    releaseTarget: this.player,
    releaseBlend: 0.5,
    onComplete: () => {
        localStorage.setItem('zendoria-opening-seen-v1', '1');
    },
});
```

---

## CINEMATIC 1 — OPENING SEQUENCE (Driftmere)

**Trigger:** `_startNewGame()` after `_enterGameplay()`, BEFORE the first
frame of player control. Guard with `localStorage.getItem('zendoria-opening-seen-v1')`
to skip on subsequent NEW GAMEs in the same browser.

**Music:** Title music continues for the first ~6s; fade out as Shot 3
begins. Realm music starts on Shot 4 with 0.5s fade-in. Antigravity owns
the music transition; recommend calling `_startRealmMusic()` at Shot 4
start with explicit fade.

**Title overlay:** "ZENDORIA" + "DRIFTMERE ISLE" in `pixelFont`, fades in
over the first 1.5s (Shot 1), holds through Shot 2, fades out as Shot 3
begins. Reference the `endingState` fade pattern. Lighthouse note: less
text > more text. The two lines are enough. No subtitle.

**Duration target:** ~12 seconds total. Skippable (Space / Enter cuts
the current shot).

### Driftmere worldspace landmarks (verified from js/world.js)

| Landmark | World pixel coords | Tile coords | Notes |
|----------|--------------------|-------------|-------|
| Player spawn | (384, 608) | (24, 38) | `arrivalPoints.start` |
| Elara | (448, 512) | (28, 32) | NE of player, ~7 tiles away |
| Warped crystal (first combat zone) | (232, 366) | (14, 22) | `crystal-drift-01` — far NW |
| Tombstone | (352, 576) | (22, 36) | Eastern checkpoint stone |

(`TILE = 16`. To "look at" any of these, pass `cx, cy` directly.)

### Shot list

| Shot | cx, cy | Duration | Hold | Easing | Intent |
|------|--------|----------|------|--------|--------|
| 1 | (128, 192) | 3.0s | 0.0s | `easeInOutQuad` | Wide of NW bioluminescent waters. Above the warped crystal area. Title overlay fades in. Player off-screen. |
| 2 | (232, 366) | 3.0s | 0.0s | `easeInOutQuad` | Drift SE to settle on the warped crystal (the corruption). Title still holding. |
| 3 | (448, 512) | 3.0s | 0.0s | `easeInOutQuad` | Continue SE to Elara at Starfall Camp. Title fades out. Realm music starts. |
| 4 | (384, 608) | 3.0s | 0.5s | `easeOutQuad` | Settle on the Driftwalker at spawn. Hold 0.5s. Optionally: a one-shot Shardfang sparkle particle on the weapon icon, but only if Codex's particle assets land in time. (Antigravity's call.) |

**Release at end of Shot 4:** `releaseTarget: this.player`, `releaseBlend: 0.5`.

**onComplete:**
```js
() => {
    localStorage.setItem('zendoria-opening-seen-v1', '1');
}
```

### Notes
- Shot 1's `(128, 192)` is intentionally OUT of the player's immediate
  vicinity — the camera "arrives" from somewhere unseen, making the world
  feel bigger than the player's spawn corner.
- Shot 2 and Shot 3 form a continuous diagonal SE drift. The pause-and-pan
  rhythm (3s pan + 0s hold) gives a single fluid 12s arc, not a sequence
  of disconnected stills.
- Shot 4's 0.5s hold lets the player "land" on themselves before control
  returns. Without it, the handoff feels abrupt.

---

## CINEMATIC 2 — WARDEN HALL RITUAL ROW REVEAL (Submerged)

**Trigger:** Inside `Game._update` after movement resolves, check:
- `this._currentRealmId === 'submerged'`
- `this.player.cy >= 60 * TILE` (player is in Warden Hall depth)
- `this.bossDefeated.tidewarden === true`
- `!localStorage.getItem('zendoria-warden-ritual-seen-v1')`

When all four are true, fire the cinematic ONCE. Set the localStorage flag
inside `onComplete` so it doesn't re-fire.

**Music:** Existing submerged realm music continues but volume drops to
30% during the cinematic, then restores over 1.0s on release. Use
Antigravity's existing audio fade helpers. NO new music.

**Duration target:** ~9 seconds total. Skippable.

### Warden Hall worldspace landmarks (from R10 architect canon)

| Landmark | World pixel coords | Tile coords | Notes |
|----------|--------------------|-------------|-------|
| BONE MASK STONE | (232, 1000) | (14, 62) | R10 c6 — Lirien's failed students |
| Memorial shrine | (296, 1000) | (18, 62) | R5 — the fallen Fourth Master |
| LIRIEN STELE | (392, 1000) | (24, 62) | R10 c2 — the Fifth, never seated |
| Echo Shardfang chest | (456, 1000) | (28, 62) | R10 (Codex) — the returning hero |

The four monuments form the row-62 ritual ground. Reading west→east:
the four ways the cycle of Mastership ended. R10 cohesion doc has the
full canon: `production/round10-mythology-state.md`.

### Shot list

| Shot | cx, cy | Duration | Hold | Easing | Intent |
|------|--------|----------|------|--------|--------|
| 1 | (232, 1000) | 2.0s | 0.3s | `easeInOutQuad` | BONE MASK STONE. The failed students. Wisps' origin. |
| 2 | (296, 1000) | 2.0s | 0.3s | `easeInOutQuad` | Memorial shrine. The fallen Fourth. |
| 3 | (392, 1000) | 2.0s | 0.3s | `easeInOutQuad` | LIRIEN STELE. The Fifth, compassion-coded. |
| 4 | (456, 1000) | 2.0s | 0.5s | `easeOutQuad` | Echo Shardfang chest. The returning hero — the player. |

**Release at end of Shot 4:** `releaseTarget: this.player`, `releaseBlend: 0.6`.

**onComplete:**
```js
() => {
    localStorage.setItem('zendoria-warden-ritual-seen-v1', '1');
    // Optional: re-prime any realm-music volume here if you dipped it
}
```

### Architect curation notes

These four monuments are the largest piece of mythology Zendoria has ever
assembled in one place. A camera sweep that takes 9 seconds, in lowered
music, asks the player to *see* the row. The shot pace (2s per shot, 0.3s
linger) is intentionally fast — this is NOT a long contemplative cutscene.
It's "look at this, now this, now this, now this." Recognition, then
return to play.

**DO NOT add narration text during this cinematic.** The stones speak for
themselves. The cinematic just frames each one.

If you (Antigravity) want a single overlay label, the only acceptable
text is `WARDEN HALL.` in small pixel font, fading in over Shot 1 and
out by Shot 2 end. Anything more is over-cooked. **Default to NONE.**

---

## FINAL CINEMATIC 1 — OPENING SEQUENCE (DEPLOYED, R11 follow-up redo)

The actual deployed opening as of `4515877`. 7 shots, ~19.5s total.

**Why the redo:** the original 4-shot Driftmere drift played, then the
architect-spec'd ascend / hold / descend (shots 5-7) added in `ba514fc`
fell flat. User feedback: "meh." Diagnosis: (a) peak zoom 3.6 wasn't
enough — Driftmere filled the view, never read as an island; (b) the
world-reveal was a dim 0.32-alpha veil + abstract realm-dots overlay UI
that read as a menu screen; (c) an off-by-one in
`_computeOpeningRevealAlpha` quietly held the overlay at alpha 0 for
all shots so most players never saw it at all.

### Shot list (DEPLOYED)

Driftmere is 104 × 72 tiles = 1664 × 1152 px.
Player spawn = (384, 608) = (24 * TILE, 38 * TILE).
Amberwake Gate portal = (1048, 520) = (65 * TILE + 8, 32 * TILE + 8).
Peak look-target = portal + (200, 0) — shifted east so cosmic void
biases east where the Frontier-amber periphery glow lives.
Peak scale = 8.5 (view 2176×1904 > world 1664×1152).

| Shot | cx, cy | Duration | Hold | Scale | Easing | Intent |
|------|--------|----------|------|-------|--------|--------|
| 0 | (256, 768) | 3.0s | 0.0s | 1.0 | easeInOutQuad | Wide NW Driftmere waters |
| 1 | (416, 544) | 3.0s | 0.0s | 1.0 | easeInOutQuad | Drift toward Starfall Camp |
| 2 | (272, 656) | 3.0s | 0.0s | 1.0 | easeInOutQuad | Pan toward warped crystal |
| 3 | (384, 608) | 3.0s | 0.0s | 1.0 | easeInOutQuad | Settle on Driftwalker at spawn |
| 4 | (1248, 520) | 3.0s | 0.0s | 8.5 | easeInOutCubic | **ASCEND** — pan past portal + zoom to peak; cosmic backdrop fades in; synth swell triggered (5.5s) |
| 5 | (1248, 520) | 0.4s | 2.1s | 8.5 | linear | **HOLD** at peak. Driftmere is a small island in cosmic dark; ZENDORIA title at full alpha; Frontier-amber + Sunken-teal periphery glows visible |
| 6 | (384, 608) | 2.0s | 0.0s | 1.0 | easeInOutCubic | **DESCEND** — pan back to player + zoom to 1.0; backdrop fades out 1.5× faster than camera so cosmic visuals are gone before gameplay resumes |

**Cosmic backdrop** (`_drawCosmicBackdrop` in game.js, drawn in screen
space BEFORE the world tile pass):
- Deep navy → violet vertical gradient (`#070b22` → `#120c2c` → `#1c1238`)
- 92-star deterministic twinkling field (LCG seed 0xc0ffee, bias to
  upper 78% of screen, ~22% drawn as 5-pixel plus shapes)
- Eastern Frontier hint: warm amber radial glow at (NATIVE_WIDTH+30,
  NATIVE_HEIGHT * 0.42), 170 px radius, colors
  `rgba(255,196,110,0.58)` → `rgba(230,150,70,0.32)` →
  `rgba(180,100,50,0.14)` → transparent
- Southern Sunken hint: deep teal radial glow at (NATIVE_WIDTH*0.42,
  NATIVE_HEIGHT+30), 140 px radius, colors `rgba(110,210,220,0.46)` →
  `rgba(50,140,180,0.22)` → transparent

**Post-FX attenuation:** day/night, biome grade, ambient pulse, and
vignette all wrap in `ctx.globalAlpha = (1 - revealAlpha)` at the call
site so they don't muddy the cosmic vista at peak.

**Title overlay** (`_drawOpeningRevealOverlay`): single "ZENDORIA" line
top-center scale 2, gold-ivory `#ffe9a8`, alpha tracks
`_computeOpeningRevealAlpha`. Plus "SPACE SKIP" hint bottom-left at
0.55 alpha throughout the cinematic.

**Music:** title music continues seamlessly through all 7 shots.
`_playCinematicSwell(5.5)` triggered on shot 4 start; peaks at start of
shot 5 hold; decays through shot 6 descend.
`_crossfadeTitleToGameMusic(2200)` fires in `onComplete` to hand off
to the realm music after the descent.

**Skip:** Space / Enter / NumpadEnter cuts the current shot. Verified
working at every shot index 0-6.

**Release:** `releaseTarget: this.player, releaseBlend: 0.6` — camera
returns to follow mode after shot 6 ends or any mid-cinematic skip.

---

## OPTIONAL CINEMATIC 3 — TIDEWARDEN AWAKENING (only if time permits)

You're already wiring `_playBossAwakeningCrescendo` (saw it in your
unstaged game.js). A 2.5–3s camera dolly *toward* the Tidewarden at fight
start would amplify it.

Trigger: When `tidewardenBoss` initializes AND `_isPlayerInTidewardenArena()`
(or whatever your trigger is). Lock player input. Pan to Tidewarden's
position. Release after 2.5s. Skippable.

NOT in priority for cycle 1. Ship after the two confirmed peaks.

---

## OPTIONAL CINEMATIC 4 — ENDING SEQUENCE PRELUDE (only if time permits)

The current `endingState` opens straight into the black-vignette overlay
when Tidewarden hits HP 0. A 1.5–2s camera pull-away from the fallen
Tidewarden BEFORE the black-fade starts would land the moment harder.

Trigger: After Tidewarden death, before `endingState = 'cutscene'`. Pan
camera up and away from the fallen body over 2s, then start the
endingState as normal. Don't skip — this is a unique moment.

NOT in priority for cycle 1.

---

## API REFERENCE

```js
// Camera primitives (js/camera.js — already on main)
camera.panTo(x, y, duration, easing, onComplete)
camera.panToCenter(cx, cy, duration, easing, onComplete)
camera.releaseTo(target, blendDuration)
camera.update(dt)
camera.skipTween()
camera.cancelCinematic()
camera.isCinematicActive()
camera.isTweenActive()

// Runner (js/cinematic.js — pending this cycle's claude_code commit)
this.cinematic.play({ id, shots, skippable, releaseTarget, releaseBlend, onComplete })
this.cinematic.skipCurrent()
this.cinematic.cancel()
this.cinematic.active

// Easings
'linear', 'easeInQuad', 'easeOutQuad', 'easeInOutQuad', 'easeInOutCubic'
```

### Coexistence notes with Antigravity's juice

- The `_update` cinematic gate returns BEFORE `endingState` check, so
  ending sequence can't fire mid-cinematic (good for the Warden Hall
  reveal — it CAN play during a paused boss arena).
- The gate returns BEFORE the new visual-HUD timer ticks
  (`weaponIconPulse`, `hpDamageFlash`, `visualMana`). HUD juice is frozen
  during cinematics. If you want them to keep ticking, move that block
  ABOVE the cinematic gate.
- Existing R11 ambient biome particles pause during the cinematic.
  Probably desired (clean frame for the camera move). If you want
  ambient particles to keep drifting for atmosphere during the Opening,
  move `_emitAmbientBiomeParticles(dt)` above the gate.

---

— Architect spec complete. Antigravity owns trigger wiring, music
   handoff, title overlay drawing, and final timing tuning. Ping me in
   `round11-reviews.md` if anything is unclear or if a trigger needs
   architect input.
