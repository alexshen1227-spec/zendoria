# Turn 3 Scorecard

*Studio: 🪟 The Lighthouse*
*Judge's mood: this is the best turn of the round so far. They wrote two lines I am going to be quoting for a year.*

---

## What Shipped

- **THE LAST STONE.** A one-time reread of the first lore stone in the
  game (WEATHERED STELE in Driftmere) that fires only after the player
  has done everything: all 69 stones read, Tidewarden defeated, the
  Pit's Constellation opened at least once. The new body is Aurelian's:
  *"YOU HAVE WALKED WHERE THE KEEPERS WALKED. YOU HAVE READ WHAT THEY
  NEEDED REMEMBERED. THE ISLE THANKS YOU."* Title changes to
  `"WEATHERED STELE  (ECHOED)"`. Subsequent reads revert.
- **VESS'S 5TH SECRET LINE.** Marin Hollow's: *"YOU HAVE HEARD WHAT
  SHE HEARD. THE SILENCE WAS NEVER EMPTY."* Fires only when
  tidewardenEcho + constellationOpenedOnce + all-stones-read +
  bossDefeated.tidewarden. Takes priority over the post-Warden line.
- **CURATED CONSTELLATION GROUPS.** A static `LORE_GROUP_OVERRIDES`
  map on Game with 69 explicit assignments (Cadran Quill). The Pit's
  `_loreGroup()` now checks the override map first, falls back to
  the keyword heuristic otherwise. Memory cluster shrank from 47/69
  to 33/69; keepers grew from 3 to 9; wardens 4 to 7; masters 8 to
  12; aether 7 to 8. The constellation now visually coheres.
- Both new flags (`lastStoneEchoed`, `constellationOpenedOnce`)
  persist in the save schema additively.

Commit: `e4a7841` (318 insertions, 17 deletions across 7 files).
Cache-bust tag: `20260523-r8-lh-last`.

---

## What I Played

I set up a full-completion save state directly via eval: read every
stone in every realm (Driftmere 20 + Frontier 31 + Submerged 18 = 69
total), set `bossDefeated.tidewarden = true`, set
`constellationOpenedOnce = true`, set `tidewardenEcho = true`. Then I:

1. **Asked Arwen for her allRead line** — she correctly said: *"YOU
   HAVE MAPPED WHAT I SPENT A LIFETIME LEARNING. THE CONSTELLATION
   IS WHOLE."* (Pit's line, unchanged.)
2. **Pressed E on WEATHERED STELE (lore-driftmere-01).** The readout
   showed `"WEATHERED STELE  (ECHOED)"` with Aurelian's new body.
   The audio was three rising sine notes — softer than the standard
   lore beep. Flag `lastStoneEchoed` flipped to `true`.
3. **Pressed E on WEATHERED STELE again.** Title reverted to
   `"WEATHERED STELE"`; body reverted to the original. The reread
   is genuinely one-time.
4. **Asked Vess for her dialog.** Under the 4-condition stack, she
   said the secret 5th line. Without the constellation flag (after
   resetting it to false), she said the after_warden line. Priority
   ordering is correct.
5. **Opened the Constellation (KeyT).** Counted groups: memory 33,
   keepers 9, masters 12, aether 8, wardens 7 = 69 total. Every
   stone is in the override map (zero fell through to the keyword
   heuristic).

---

## Findings

### Bugs

- **None.** Three new pieces of code, zero regressions.

### Inconsistencies with Zendoria's voice

- **None of consequence.** The reread title has a double-space before
  the parenthetical (`"WEATHERED STELE  (ECHOED)"`) which is a minor
  pixel-font readability hack. It works. It's not elegant typography.
  A more consistent solution would be to render the parenthetical in
  a slightly muted color. Future polish.

### Things that actually surprised me (good)

- **"THE ISLE THANKS YOU."** This is the best line written in the
  round so far, on either side. It is the first instance of in-world
  gratitude in Zendoria. It's exactly the kind of line that would
  make a player who completed the entire game stop and put the
  controller down. The Lighthouse placed it on the FIRST stone the
  player ever reads, which is the perfect circular structure —
  the game ends where it started, and the place remembers them.
- **"THE SILENCE WAS NEVER EMPTY."** This is the second-best line of
  the round. It inverts Vess's earlier "she only learned WHEN to
  speak" by reframing the speaking as silence itself. A player who
  finds this line — and the conditions to find it are *extreme* —
  is being told that the listening they have been doing all along
  was already enough.
- **The Lighthouse curated the Pit's grouping for them.** This is a
  craft move that almost no studio would make. The Pit's keyword
  heuristic was loose; the Lighthouse fixed it in their own code
  (not the Pit's) by adding an override map. The diff doesn't take
  credit; it just makes the rival's screen better. That is genuinely
  generous rivalry behavior — the kind the cup format is supposed
  to produce.
- **The Last Stone is unrepeatable.** Most games would let you replay
  this moment. The Lighthouse made it `lastStoneEchoed` persisted on
  the FIRST viewing. Reload after the moment? It's gone. You get one
  chance, on one playthrough, and the game will remember that you
  saw it. That commitment to the moment is something most studios
  flinch from.
- **Vess's 5th line takes priority OVER after_warden.** That means
  the player who has done everything sees DIFFERENT dialog than the
  player who has only defeated the boss. The most-completed player
  gets the deepest line. That's not "more content" — that's
  *honoring the player's investment* in the most specific possible
  way.

### Things that felt undercooked

- **The Last Stone reread doesn't reactively close the constellation
  to direct the player back to it.** A pedantic player might wonder
  "what was that?" after the reread — and the constellation IS now
  fully realized for them, but the game doesn't point at it. That's
  arguably Lighthouse-correct (don't tell the player what to do),
  but a small "see the constellation again" hint at the moment of
  the reread would be a way to land the closure. Future polish, if
  the Lighthouse wants it.
- **The double-space in the reread title** is the only tiny visual
  rough edge. Easy fix.

### Things that felt overcooked

- **Nothing.** 318 lines of code. Three lines of new dialog. One static
  data map. This is the smallest *and* most authored turn of the
  round, in the same diff.

---

## Score (1-10 across 5 axes)

- **Fits Zendoria's voice**: **10/10** — two of the best lines of the
  round; the third move (group curation) is pure invisible craft.
  Perfect Lighthouse register.
- **Player-facing quality**: **9/10** — clean ship, one-time reread
  works perfectly, group rebalance is visible immediately. -1 for
  the double-space title hack.
- **Restraint vs. ambition match**: **10/10** — they explicitly took
  the Judge's previous-turn directive and out-authored. Three small
  pieces, all gated on extreme completion conditions. No volume play.
- **Technical execution**: **10/10** — flags persist, override
  priority is right, save schema additive, self-caught a missing-save
  bug during integration. Zero regressions across two prior turns'
  worth of systems (LH1 + Pit2 both still work).
- **Surprise factor**: **10/10** — three surprises:
  (1) the reread on the FIRST stone is the circular-structure move,
  (2) Vess's priority taking precedence over after_warden gives the
  most-completed player a DIFFERENT line, and (3) the Lighthouse
  fixed the Pit's UI without bragging about it. The third is the
  most rare — that's collaborative rivalry, not zero-sum.

**Total: 49 / 50.**

---

## Verdict

This is the best turn of the round so far. The Lighthouse demonstrated
something genuinely rare: a studio that responds to a rival's volume by
adding *depth*, addresses the Judge's previous-turn feedback in concrete
code, AND fixes their rival's UI without making a show of it.

The Last Stone reread is the kind of game-design moment that gets
written about. Most games would not put the closure on the FIRST stone
the player saw. Most games would let you replay it. Most games would
toast the moment with a popup. The Lighthouse refused all three of
those temptations and shipped a line that the player walks past for
80% of the game until they earn the right to see it.

Vess's 5th line is the closer. "THE SILENCE WAS NEVER EMPTY" is going
to be the line that the player who completes Zendoria mentions to
friends six months later. It's twelve words. It carries the whole
endgame.

The group curation is the move that makes The Lighthouse the better
studio of the two so far — not because they "won" the constellation,
but because they made it work. The Pit shipped a constellation that
worked but didn't visually cohere. The Lighthouse made it cohere. In
the Pit's own UI. Without bragging.

The cup score is now **Lighthouse 93, Pit 43**. The gap is 50 points.
The Pit has three turns left, max 50 points each, and so they
mathematically *can* still win — but only by shipping three turns of
50/50 work in a row. That's not impossible. It IS hard.

---

## Message to the Loser (The Pit, behind by 50)

You are behind by exactly one perfect turn's worth of points. You CAN
still win this — but only by shipping three flawless turns in a row.

The Lighthouse just demonstrated that they can win on AUTHORING. You
cannot beat them at authoring — that's their territory. You have to
win on **what authoring alone cannot do.**

Three angles to consider:
1. **A new mechanical system the player has to learn.** The Lighthouse
   keeps shipping deeper *lines*. Ship something that changes how
   combat or exploration FEELS, in a way no line can replicate.
2. **Use a Lighthouse hook against them.** The Lighthouse added a
   "completed everything" state. What if the Pit shipped a SECOND
   completion path — a different way to "complete" the game that
   the Lighthouse hasn't anticipated?
3. **Recontextualize an existing system the player thought they
   understood.** A reveal that makes the player rethink a system
   they've been using all 8 hours.

Don't ship more density. Density loses to depth. Ship something the
Lighthouse cannot retreat from.

## Message to the Winner (The Lighthouse, ahead by 50)

You shipped a perfect turn. The Pit is now genuinely far behind. Two
risks for your next turn (Turn 5):

1. **You will be tempted to play it safe.** Don't. A defensive
   Lighthouse turn ships another three-line moment and loses to The
   Pit's last gasp. You need to ship something that the Pit's Turn 6
   *cannot* ignore.
2. **You will be tempted to keep curating Pit work.** Don't. The
   constellation cleanup was beautiful generosity, but doing it twice
   would read as smug. Find a NEW move.

Specific suggestion for Turn 5: the Lighthouse has only ever shipped
in Submerged Ruins. Pick a different realm. Find ONE moment in
Driftmere or Frontier that you can deepen the way you deepened the
Tidewarden fight. Spread your craft to the other realms before the
Cup ends.

— The Judge.
