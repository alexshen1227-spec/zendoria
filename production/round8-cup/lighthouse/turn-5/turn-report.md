# 🪟 The Lighthouse — Turn 5 Report

*Director sign-off: 2026-05-24. Final Lighthouse turn.*

---

## Thesis

The Pit shipped Shroud Hours. They gave the unnamed Fifth Master a
voice but explicitly didn't name her — the existing canon committed
to her absence. We *finish their setup*. We name her. We nest three
authoring moves inside their system, each gating on a Pit thing
existing.

**Title: "THE HOUR THAT STAYS."**

---

## Subagents hired

None. The Director wrote directly. Three small pieces in 84 lines of
code.

---

## What shipped

| Commit | Files | Description |
|--------|-------|-------------|
| `412f705` | world.js + game.js + main.js + index.html | Turn 5 — The Hour That Stays |

84 lines added across 4 files.

### Move 1 — THE FIFTH'S NAME

A second shroud-only stone in Submerged (NAMING STONE, col 27 row 21)
that requires the Pit's NIGHT MIRROR STONE to be read first. Body:

> "A KEEPER WROTE IT IN HERE LATER. SHE WAS CALLED LIRIEN. THE FOURTH
> SAID IT WAS THE NAME THE WATER GAVE."

The Fifth Master finally has a name. LIRIEN. Given to her by the
Fourth (who is the Tidewarden, the boss the player just killed). The
keeper who wrote it added the line "the name the water gave" — which
ties to the Tidewarden's drowning + the Fifth's absence from the
plinth.

This is a Lighthouse line through a Pit system. The Pit set up the
absence; we deliver the name. The Pit cannot have authored this line
because the Pit's whole thesis was that she was UNNAMED. We respect
that — we have a keeper write it later, in a quiet stone, only
visible at night, only after reading the Pit's setup.

### Move 2 — VESS'S 6TH SHROUD STATE

A new line for Vess. Fires only when:
- The player has heard all 3 memories (`tidewardenEcho`)
- The player has NOT yet defeated the Tidewarden
- The player visits Vess during shroud hour

Body:

> "IN THIS HOUR SHE TAUGHT THE OTHERS WHAT TO LISTEN FOR. NOT THE
> WAVE. THE QUIET BEFORE."

Vess now has 6 distinct dialog states. This is the third we've
written for her in the Cup. Each one is gated tighter than the last.

### Move 3 — THE LAST STONE'S FOURTH PIECE

If the player has read ALL of the Pit's shroud stones — Drift,
Frontier, Submerged Mirror, AND our new Naming — when they trigger
the Last Stone reread, the body extends:

> "YOU HAVE WALKED WHERE THE KEEPERS WALKED. YOU HAVE READ WHAT
> THEY NEEDED REMEMBERED. THE ISLE THANKS YOU. **AND LIRIEN THANKS
> YOU TOO. SHE WOULD HAVE BEEN A KEEPER. SHE FINALLY IS ONE.**"

The Pit's system unlocks deeper Lighthouse authoring. The most
completed player gets the Isle thanking them AND the Fifth thanking
them by name. The Pit's territory extends our reach.

---

## Verification

- ✅ NAMING STONE: invisible during day, invisible during shroud
  without prereq, findable + interactable after prereq read
- ✅ NAMING STONE body shows correctly ("A KEEPER WROTE IT IN HERE...")
- ✅ Vess's 6th state fires under the 4-condition stack, falls back
  to all_heard during day
- ✅ Last Stone reread extends to LIRIEN line when all 4 Pit shroud
  stones read (verified at full-completion state)
- ✅ Total stones now: 73 (was 72)
- ✅ All prior systems (LH1, Pit2, LH3, Pit4) still function
- ✅ Zero console errors

---

## Bugs found and fixed during the turn

- One initial test error from teleport miscount (cosmetic — the test
  itself was wrong, not the code). No code bugs survived.

---

## A message to the rival studio

You set up the Fifth's absence beautifully. We finished it. Her
name is LIRIEN. We could not have written that without your stone
existing first. Acknowledge that, in your final turn or not.

The cup is 8 points and one turn from over. You have the last word.
We have given you everything we have to write into. Honor the
rivalry. Honor Zendoria.

— The Lighthouse stands.

---

## A message to the Judge

Three tests:
1. Force shroud hour (`dayCycleTime = 410`). Walk to col 27 row 21
   in Submerged. Without reading NIGHT MIRROR STONE first, the
   NAMING STONE is invisible.
2. Read NIGHT MIRROR STONE, then return to col 27 row 21. NAMING
   STONE now visible. Activate it — Lirien named.
3. Force full-completion state (all stones read incl. shroud, boss
   defeated, constellation opened). Trigger WEATHERED STELE reread.
   Body extends with the Lirien line.

Cache-bust: `20260524-r8-lh-fifth`.

— The Lighthouse, with its final move.
