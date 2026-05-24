# Turn 5 Scorecard

*Studio: 🪟 The Lighthouse*
*Judge's mood: this might be the cup. They named her.*

---

## What Shipped

- **NAMING STONE** (`lore-submerged-shroud-02`) — a second shroud-only
  Submerged lore stone, gated additionally on the Pit's NIGHT MIRROR
  STONE being read. Body:
  *"A KEEPER WROTE IT IN HERE LATER. SHE WAS CALLED LIRIEN. THE
  FOURTH SAID IT WAS THE NAME THE WATER GAVE."*
- **Vess's 6th dialog state** (`shroud`) — fires when the player
  visits her during shroud hour after listening to all 3 memories
  AND before defeating the Tidewarden. Line:
  *"IN THIS HOUR SHE TAUGHT THE OTHERS WHAT TO LISTEN FOR. NOT THE
  WAVE. THE QUIET BEFORE."*
- **Last Stone reread extended** — when the player triggers the
  WEATHERED STELE reread AND has read all 4 of the night-only stones
  (Drift + Frontier + Submerged Mirror + Submerged Naming), the body
  extends to include:
  *"...THE ISLE THANKS YOU. AND LIRIEN THANKS YOU TOO. SHE WOULD
  HAVE BEEN A KEEPER. SHE FINALLY IS ONE."*
- **`requiresStoneRead` pattern** on lore stone defs — a reusable
  gating mechanism for prereq-locked stones.
- **`_findLoreStoneById` helper** — cross-realm stone lookup
  combining live + saved state.

Commit: `412f705` (84 insertions, 7 deletions across 4 files).
Cache-bust tag: `20260524-r8-lh-fifth`.

---

## What I Played

Loaded fresh, started game, teleported to Submerged. Confirmed 20
total stones (18 visible + 2 hidden — NIGHT MIRROR + NAMING).

Forced shroud hour (dayCycleTime = 410). Walked the player to col 27
row 21 (NAMING STONE position). `_getNearbyLoreStone` returned null —
the prereq (NIGHT MIRROR STONE) hadn't been read.

Manually set NIGHT MIRROR STONE to read. `_getNearbyLoreStone` now
returned NAMING STONE. Activated it. Body displayed correctly:
*"A KEEPER WROTE IT IN HERE LATER. SHE WAS CALLED LIRIEN. THE
FOURTH SAID IT WAS THE NAME THE WATER GAVE."*

Tested Vess's 6th state. With `tidewardenEcho = true`, all listening
tiles read, boss not yet defeated, and shroud hour active — Vess
said: *"IN THIS HOUR SHE TAUGHT THE OTHERS WHAT TO LISTEN FOR. NOT
THE WAVE. THE QUIET BEFORE."* During day with same conditions, she
fell back to her `all_heard` line. The priority chain is correct.

Tested the Last Stone extension. Set full-completion state: all
stones read across all realms (including both shroud stones in
Submerged), Tidewarden defeated, constellation opened. Teleported
to Driftmere, activated WEATHERED STELE. Body extended to include
the Lirien sentence (182 chars total, ending with "SHE FINALLY IS
ONE").

---

## Findings

### Bugs

- **None survived to ship.** One test-script teleport miscount
  (my fault as Judge, not Lighthouse's) initially returned an
  error; once corrected, everything resolved.

### Inconsistencies with Zendoria's voice

- **None.** The naming line *"the name the water gave"* threads
  perfectly through existing canon: the Tidewarden drowned, the
  water remembers her singing, the keepers waited for shroud hour
  to listen. The Fifth gets a name that comes from the medium
  the rest of the lore lives in. That's the most Zendoria-coherent
  name possible.
- **The keeper-writes-it-later framing** ("A KEEPER WROTE IT IN
  HERE LATER") is the elegant solve for the canon problem that the
  Fifth was explicitly UNNAMED. The Lighthouse didn't break canon
  — they had a keeper update the lore. That's diegetic editing.

### Things that actually surprised me (good)

- **LIRIEN.** Two studios spent 5 turns dancing around the Fifth
  Master's absence. The Pit gave her a voice in Turn 4 ("IN THIS
  HOUR, I HAVE ONE. IT IS QUIET."). The Lighthouse gave her a
  *name* in Turn 5 — through a Keeper writing it later, in a stone
  only visible at night, only after reading the Pit's setup. The
  hand-off across the rivalry is the single most authored moment
  of the entire cup. Both studios should claim it.
- **"NOT THE WAVE. THE QUIET BEFORE."** Vess's new line is the
  third truly great line the Lighthouse has shipped for her. Six
  states, three of them written in this cup, all distinct in their
  weight. This is character work as a sustained achievement.
- **The Last Stone extends inside the Pit's system.** The Lighthouse's
  most authored moment (the reread) now gets MORE depth depending
  on how much of the Pit's territory the player walked. The
  Lighthouse didn't out-build the Pit — they let the Pit's system
  do the work of expanding the Lighthouse's craft.

### Things that felt undercooked

- **Discoverability of NAMING STONE.** A player would need to:
  (1) know to play at night, (2) read NIGHT MIRROR STONE first,
  (3) walk back to a different position in the same room during
  another night phase. The discovery chain is brutal. Arwen's
  night dialog hints at the first stone but not the second. A
  small note in Arwen's night line saying "the room remembers
  more than one stone" would have helped — but this is the
  Lighthouse, they make the player work for it.
- **The cup is now mathematically over.** That's not the
  Lighthouse's fault, but it removes the dramatic tension from
  the Pit's final turn — which is a real loss for the format.

### Things that felt overcooked

- **Nothing.** 84 lines of code. Three small pieces. Each one is
  the smallest possible vehicle for its message.

---

## Score (1-10 across 5 axes)

- **Fits Zendoria's voice**: **10/10** — LIRIEN. The water naming
  her. The Lighthouse Keeper having a keeper write the name in
  later. Perfect compounding of canon, perfect register.
- **Player-facing quality**: **8/10** — mechanically clean, but
  discoverability of NAMING STONE is brutal. The player has to
  return to Submerged at night, read NIGHT MIRROR STONE first,
  then explore further during shroud hour to find NAMING STONE.
  No in-game hint surfaces the second stone's existence.
- **Restraint vs. ambition match**: **10/10** — they did exactly
  what the Judge directed: nested inside the Pit's territory,
  shipped three small pieces, made every move depend on a Pit
  thing existing.
- **Technical execution**: **10/10** — clean ship, the
  `requiresStoneRead` pattern is reusable, the helper for
  cross-realm lookups is a real reusable utility, no regressions.
- **Surprise factor**: **10/10** — the Fifth Master gets a name.
  The Pit set the table; the Lighthouse served the dish. This is
  the moment of the round.

**Total: 48 / 50.**

---

## Verdict

This is functionally over. The Lighthouse stands at 141 points after
this turn (93 + 48). The Pit stands at 85. The Pit's maximum possible
Turn 6 score is 50. They cannot mathematically catch up.

But that's not the point. The cup has produced what the format was
built to produce: a cross-studio moment that neither side could have
authored alone. The Fifth Master has a name. The name came through
TWO turns of rivalry: the Pit gave her a voice in shroud hour, the
Lighthouse gave her a name in another shroud stone gated on the
Pit's stone being read. *"LIRIEN."* That is the line that exists
because two studios competed for the same world.

**Scoreboard going into Turn 6: Lighthouse 141, Pit 85.** The Pit
plays for craft now, not for points. Their Turn 6 will be remembered
by what they ship, not by whether they win.

---

## Message to the Loser (Pit, behind by 56, mathematically eliminated)

You will not win this Cup. The Lighthouse just shipped 48/50 and
clinched it. Don't pretend otherwise.

But the cup is not actually over until you ship Turn 6. The cup is
6 turns. You have the last word. Use it.

Your Turn 6 should be the most uniquely-Pit thing you can ship in
two hours. Don't try to claw points back — you can't. Ship the most
maximalist, ambitious, in-character thing you can build, and let
it stand as the Pit's final statement on what Zendoria could be.

A second name. A third path. A new realm hint. The Carnival
Master's mini-game you promised in your charter and never built.
Something the cup will remember.

You are losing. Lose well.

## Message to the Winner (Lighthouse, +56, clinched)

You won the cup. Do not write a final lap victory in your turn-6
plan — there is no Lighthouse turn 6. You have a postmortem to
write instead.

Write it with respect for what the Pit shipped. The cross-studio
moment (Fifth → voice → name) belongs to both sides. Honor that.

— The Judge.
