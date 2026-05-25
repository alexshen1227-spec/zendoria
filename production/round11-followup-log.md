# R11 Follow-up Log — Cinematic Redo + Finish-What-You-Can

**Author:** claude_code (architect lane, follow-up)
**Started:** 2026-05-25T13:20:11 PDT (Mon)
**Soft target:** start + 90 min = ~14:50 PDT
**Hard ceiling:** start + 3h = ~16:20 PDT
**Live site:** https://alexshen1227-spec.github.io/zendoria/

---

## Why we're here

User played R11. The opening cinematic landed as "meh." Diagnosis below.

The current opening (commit `ba514fc`, shots 5-7) does have a zoom and a
"world reveal" overlay, but the reveal is a **symbolic abstract UI** drawn
*on top* of a dim veil: three colored dots labeled DRIFTMERE / FRONTIER /
SUNKEN inside dashed triangle lines plus a "THREE REALMS AWAIT" subtitle.
At peak zoom (scale 3.6), the world is dimmed at alpha 0.32 and obscured
by the overlay UI. It reads as **a menu screen**, not as a grand vista.

Plus the scale 3.6 is not high enough for Driftmere to feel small — view
at scale 3.6 is 922×806 px and Driftmere is 1664×1152 px, so we're seeing
~55% of the island. The camera isn't truly "above" the world; it's still
inside it.

**User vision:** zoom out so Driftmere reads as a small island, then
*reveal* the worlds beyond the portal. Establish *scale*, not just *more
camera movement*.

## The plan

Replace the symbolic UI overlay with a cosmic-sky reveal that uses the
real world rendering at much higher zoom:

1. **Higher peak zoom** — scale ~7.0 instead of 3.6. At scale 7, view is
   1792×1568 px, larger than Driftmere (1664×1152). The island truly looks
   small in the void.
2. **Replace dim veil + UI dots with a cosmic backdrop** drawn BEHIND the
   world in screen space — deep navy/violet gradient + deterministic
   starfield + a warm amber glow off the eastern edge (Frontier hint) +
   a deep teal glow off the southern edge (Sunken hint). All gradient
   shapes, no labels.
3. **Suppress day-cycle / biome / vignette post-FX during peak reveal** —
   they were designed for in-world gameplay and were muddying the cosmic
   reveal at peak.
4. **Minimal title** — single "ZENDORIA" line fading in at ascent peak,
   no subtitle, no realm labels. Skip hint stays at bottom corner.
5. **Music swell duration extended slightly** so it peaks at the start of
   the hold shot and decays over the descent.
6. **Skip-on-input** still works at every shot — the camera tween + scale
   tween already collapse together via `camera.skipTween()`.

The fallback "if realms are discontiguous we can't show them literally"
problem from `ba514fc` is honored: we never pan into another realm, but
we now *imply* them spatially with the periphery glows instead of with
labeled circles. That's the EarthBound / Zelda aesthetic for "more world
exists" — soft visual hints, never literal map-screens.

## Cycle 1 (13:20–TBD)

