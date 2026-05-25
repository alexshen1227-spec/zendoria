# Round 9 — Art Audit (Claude Code, final judge)

**Date:** 2026-05-24
**Method:** Static PNG review at native scale + in-game render at 1×
camera, via Playwright-driven preview at `localhost:8765?dev=1`,
admin teleports, and forced direction states.
**Baseline:** R6 verdict — "studio quality EVERYWHERE EXCEPT the Tidewarden."
**Bottom line:** That gap is closed. 9 of 9 assets ship.

---

## Score key

- **STUDIO QUALITY** — reads as intentional and crafted; sits comfortably
  next to the existing R5/R6 art that already passed.
- **ACCEPTABLE** — clears the bar, no longer the weak link; might be tightened
  later but not blocking ship.
- **NEEDS REDO** — recognizable failure; specific revised spec required.
- **BROKEN** — engine-side fault or art that does not load.

---

## 1.1 Tidewarden boss sheet — **STUDIO QUALITY**

- **Path:** `assets/sprites/enemies/tidewarden_sheet.png` (144×112, 3×2,
  48×56 frames)
- **Static read:** Bone-white crown/mask, teal kelp mantle, ink tendrils,
  coral pink/red accents. Six frames: 3 lurk/awakening + 3 attack/cast.
  Phase-2 caster frame (bottom-right with cyan discharge rays) is the
  cleanest pose. Some frames silhouettes are busy at small scale but
  the design language is consistent.
- **In-game:** Verified in the Submerged boss chamber adjacent to
  Vess. The boss sprite is substantially larger than the player and
  NPCs (~50% larger than 32×40). She reads as a final boss with her
  own visual language — drowned god, not a hostile mob.
- **Comparison to R6 baseline:** R6 said this single asset was the
  remaining gap to ship. That gap is closed. The R4 "chibi octopus"
  framing no longer applies.
- **Risks:** Sprite is somewhat dense in the lurk frames. If a R10
  pass wants to tighten silhouette readability at small scale, that's
  the next-tier polish. Not blocking.
- **R8 recognition halo:** Code path in `js/enemy.js` unchanged per
  Codex log; will verify in Phase 2 via the listen-then-fight
  sequence.

## 1.2 Vess, the Quiet Keeper — **STUDIO QUALITY**

- **Path:** `assets/sprites/npcs/generated/vess-quiet-keeper.png`
- **Static read:** Peaceful old monk with downcast eyes, white hair
  in bun, grey-blue and white robes with kelp-green tassels, pearl
  shell lantern in hand, shell sigil on tunic.
- **In-game:** Verified standing in the Submerged boss chamber. The
  runtime 32×40 frame preserves enough of her silhouette (round
  lantern + draping robe + bowed head) that she reads as Vess at any
  zoom.
- **Tone match:** Earnest, mysterious, warm. Drowned-cathedral palette
  lands.

## 1.3 Arwen of the Three Tides — **STUDIO QUALITY**

- **Path:** `assets/sprites/npcs/generated/arwen-cartographer.png`
- **Static read:** Pale cloak, white hair, brass-detail sash, brass
  map case at hip, chart roll, staff with brass cap, pointed ears
  (elven-coded). Star-chart fragment hanging visible.
- **In-game:** Verified in BOTH Frontier (Salt Flats) AND Submerged
  (entry hall). Same NPC, same sprite, two locations confirms the
  cross-realm continuity.
- **Continuity marker:** Antigravity's brass-needle star renders next
  to "ARWEN" in the dialog speaker row in both realms. Verified live.
- **Tone match:** "Former student of the Four Masters" reads
  immediately from the brass-needle iconography. Strongest character
  silhouette of the 9.

## 1.4 The Carnival Master — **STUDIO QUALITY**

- **Path:** `assets/sprites/npcs/generated/carnival-master.png`
- **Static read:** Crimson/teal/gold palette (intentionally LOUD),
  card-suit patches on robe (hearts/spades/clubs visible), bells at
  belt, card fan in hands, peeking eyes from under cloak hood.
- **In-game:** Verified at Frontier (col 162, row 92, "DUSTSTEPPE"
  region). She stands next to the new carnival tent prop. Together
  they create the exact "this thing does not belong here" silhouette
  the Pit's T6 charter promised.
- **Carnival tent prop** rendering correctly: small (32×32), bright
  enough to draw the eye, distinct from the muted desert palette.

## 1.5 Driftwalker 4-direction walk strip — **STUDIO QUALITY** ⭐

- **Path:** `assets/sprites/player/driftwalker_walk_strip.png` (160×160,
  5 cols × 4 rows, 32×40 frames)
- **Static read:** Row 0 DOWN — front-facing, face visible, dagger
  forward. Row 1 LEFT — profile, dagger toward L. Row 2 RIGHT —
  profile, dagger toward R. Row 3 UP — back view, backpack visible.
  Same identity (reddish-brown hair, green hooded cloak, brown
  travel gear, backpack, cyan dagger) preserved across all 4
  facings.
- **In-game:** All 4 directions verified live by forcing
  `Input.held` keys and observing the sprite. Each direction shows
  the correct row of the new sheet:
  - DOWN → face visible
  - UP → backpack visible (clear "walking away" cue)
  - LEFT → distinct profile, dagger pointing left
  - RIGHT → mirror profile, dagger pointing right
- **Comparison to R4 / R5 / R6:** R4 and R5 both failed at 4-dir player
  art. R5's failure was so severe (head moving down, boots moving up)
  that R6 had to REVERT to a single-direction mirror sheet. R9 is the
  first round where 4-dir lands cleanly. Major win.

## 1.6 Sandworm body segment art — **STUDIO QUALITY**

- **Path:** `assets/sprites/boss/sandworm_segment_row.png` + the
  bottom row of `assets/sprites/boss/sandworm_sheet.png` at y=96.
- **Static read:** 3 frames: chunky body segment, alternate body
  segment, tail end. Earth-tone palette matches the head art.
- **Wiring verified:** `canDrawSegmentSprites: true` confirmed live —
  `sandwormSheet.image` is 728×144, satisfies the `>= 192 wide,
  >= 144 tall` gate in `SandwormBoss._drawBodySegments`. Ellipse
  fallback is therefore NOT used.
- **In-game:** Spawned the boss in the Frontier, paused, force-spread
  the segments to 35 px apart, screenshot confirms the segment sprites
  are drawn instead of plain ellipses. Each of the 5 body segments +
  tail is the new sprite.
- **Comparison to R6:** R6 logged this as "P2 future art" — the segment
  art existed on disk but was never wired into the renderer. R9 closes
  that loop.

## 1.7 Osric, the Pearl Keeper — **STUDIO QUALITY**

- **Path:** `assets/sprites/npcs/generated/osric-pearl-keeper.png`
- **Static read:** Sea-foam green and white robes, long white beard,
  aged-kind expression, large pearl held in both hands. Visible
  shell motif on belt.
- **In-game:** Verified in Frontier/Tidereach region. Dialog opens
  cleanly with portrait + "PEARL KEEPER" title + first line "THE
  LAGOON WAS A PEARL BED BEFORE THE WORM CRACKED THE SKY."
- **Wiring move:** R6 left Osric/Sable unwired because the previous
  placeholder sprites were lower quality than the lantern-keeper
  fallback. R9 ships proper portraits at full quality, so wiring
  them in is a clear upgrade.

## 1.8 Sable, the Coral Warden — **STUDIO QUALITY**

- **Path:** `assets/sprites/npcs/generated/sable-coral-warden.png`
- **Static read:** Deep coral pink and bronze armor, kelp-strand
  skirt, coral-branch staff, younger watchful expression. Reads as
  "Osric's apprentice / next generation" — perfect pairing.
- **In-game:** Verified in Frontier/Tidereach. Dialog opens with
  portrait + "CORAL WARDEN" title + first line "THE CRAWLERS ARE
  EATING THE REEF INTO SPURS. WE WILL NOT HAVE A LAGOON BY NEXT
  MOON."
- **Risks:** None. Clear win.

## 1.9 Listening tile glyph — **STUDIO QUALITY (in restraint)**

- **Path:** `assets/sprites/environment/listening_tile_glyph.png` (14×14)
- **Static read:** Pale blue/cyan stone sigil, deliberately worn and
  abstract. Reads as "old, half-remembered."
- **In-game:** Verified in the Submerged Hour Between still room.
  Three tiles in a horizontal row, each with the glyph overlaid
  beneath the existing concentric-rings hold indicator.
  Visually quiet, exactly the "barely visible, suggested-not-stated"
  Lighthouse T1 charter asked for. NOT too prominent, NOT lost.

---

## Aggregate verdict

| # | Asset | Verdict |
|---|-------|---------|
| 1 | Tidewarden boss sheet | STUDIO QUALITY |
| 2 | Vess, the Quiet Keeper | STUDIO QUALITY |
| 3 | Arwen of the Three Tides | STUDIO QUALITY |
| 4 | Carnival Master | STUDIO QUALITY |
| 5 | Driftwalker 4-dir walk | STUDIO QUALITY ⭐ |
| 6 | Sandworm body segments | STUDIO QUALITY |
| 7 | Osric, Pearl Keeper | STUDIO QUALITY |
| 8 | Sable, Coral Warden | STUDIO QUALITY |
| 9 | Listening tile glyph | STUDIO QUALITY (in restraint) |

9 of 9 assets pass. The R6 "everything except Tidewarden" gap is
closed. Codex's Art Conservatory shipped clean.

**Star asset:** the 4-direction player walk. Three prior rounds failed
on this exact asset (R4 source was side-view only; R5 shipped a vertical
slice that sliced the character into anatomical bands; R6 had to revert
to single-direction mirror). R9 delivers it correctly on first attempt.

**No redos requested.** No `round9-art-redo-spec.md` file needed.
