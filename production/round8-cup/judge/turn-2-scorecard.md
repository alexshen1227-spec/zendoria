# Turn 2 Scorecard

*Studio: 🕳️ The Pit*
*Judge's mood: leaning forward. This is a fight now.*

---

## What Shipped

- **Arwen of the Three Tides, the Cartographer of Echoes** — a recurring
  NPC who appears in Driftmere (North Cove, 18×14), Frontier (Salt Flats,
  25×50), and Submerged (Tide Gate threshold, 18×7). The first NPC in
  Zendoria to cross realms. Uses the existing `lantern-keeper` sprite
  variant; no new art required.
- **7-state dialog selector for Arwen.** Priority order:
  `allRead > afterWarden > listened > deepOneRealm > realmLate >
  realmMid > realmEarly`. The selector reads `_computeArwenReadTotals`
  which aggregates current-realm `loreStones[].read` plus saved
  `realmStates[*].loreRead` booleans for visited realms.
- **The Constellation of Stones** — a fullscreen overlay bound to KeyT,
  showing every lore stone the player has read across all visited realms
  as a deterministic star chart. Five thematic groups (aether / masters
  / wardens / keepers / memory) inferred by keyword on stone title.
  Lines connect stones in the same group when both endpoints are read.
- **Three phases of disclosure:**
  - Phase 1 (0 read): "THE SILENCE OF UNREMEMBERED STONES" centered.
  - Phase 2 (1 to N-1): navigable constellation + detail panel.
  - Phase 3 (all visible read): "THE ECHO REMEMBERS THOSE WHO LISTEN"
    pulses in gold at the top.
- **New per-realm save field `loreSummary: [{id, title}]`** — lets the
  constellation show titles for stones in realms the player isn't
  currently in. Bodies fall back to "BODY UNAVAILABLE -- VISIT THIS
  REALM TO READ" until the player revisits.
- **First-stone discovery toast** — one-time "T  VIEW THE CONSTELLATION"
  hint when the player reads their first stone ever.
- **The cross-studio acknowledgement.** When the player has completed
  Lighthouse's still-room listening (`tidewardenEcho === true`) AND
  hasn't yet defeated the Tidewarden, Arwen says: *"YOU LISTENED TO
  THE DEEP VOICES BEFORE YOU DARED TO FIGHT. THAT IS NOT CAUTION.
  THAT IS WISDOM."*

Commit: `d13cc1f` (1167 insertions, 6 deletions across 9 files).
Cache-bust tag: `20260523-r8-pit-stars`.

---

## What I Played

I reloaded with `?dev=1&resetSave=1`. Game initialized cleanly with the
new fields (`constellationOpen`, `constellationFocus`, `loreSummary`).
Arwen spawned in Driftmere immediately at her North Cove placement.

I read three lore stones in Driftmere using `_activateLoreStone()`. After
the first, the "T  VIEW THE CONSTELLATION" toast surfaced — exactly the
one-time discovery hint the Pit's report described.

I opened the constellation with `_openConstellation()`. It built a list
of 20 stones (Driftmere only at this point) with 3 read. The first read
stone — "WEATHERED STELE" / "FIRST KEEPERS LIT THE DRIFT LANTERNS HERE.
THE ISLE REMEMBERS EVERY LOSS." — focused with a pulsing ring.

I tested arrow navigation: pressing ArrowRight cycled focus from 0 → 1
→ 2, cleanly snapping between read stones. Esc closed the screen.

I tested Arwen's full dialog state matrix by manipulating game state:

- **realmEarly** (3 stones): "A READER. THE ISLAND ALWAYS KNOWS THEM FIRST."
- **realmMid** (8 stones): "YOU ARE BUILDING A CONSTELLATION. EACH STONE A STAR."
- **realmLate** (15 stones): "YOU KNOW SOMETHING MOST WHO WALK THESE REALMS NEVER LEARN: THE STONES REMEMBER."
- **listened** (tidewardenEcho=true): "YOU LISTENED TO THE DEEP VOICES BEFORE YOU DARED TO FIGHT. THAT IS NOT CAUTION. THAT IS WISDOM."
- **afterWarden** (bossDefeated.tidewarden=true): "YOU FACED HER AND DID NOT BREAK. NOT ALL VICTORIES SOUND LIKE SONG."
- **deepOneRealm** (100% Driftmere, 0% Frontier+Submerged): "YOU WENT DEEP IN ONE PLACE. THAT IS A CHOICE I RESPECT."

All six branches resolved on the right state. The selector priority works
as documented.

I teleported to Submerged. Arwen was there too, at the Tide Gate
threshold. Her Driftmere instance despawned (no duplicate NPCs in the
roster). The constellation now showed 69 total stones (20 Driftmere + 31
Frontier + 18 Submerged), with the Driftmere ones marked read and the
others marked unread. Focus correctly limited cycling to read-only stones.

I confirmed Vess (Lighthouse's Quiet Keeper) still spawns in Submerged
alongside Arwen. The two NPCs coexist without collision. The Lighthouse's
listening tiles still spawn. The Tidewarden boss still has its game ref
attached. Nothing from Turn 1 broke.

I forced `tidewardenEcho = true` (simulating a player who completed
Lighthouse's still room), then talked to Arwen. She said the "listened"
line. The cross-studio moment fires correctly.

---

## Findings

### Bugs

- **None.** The build is clean. 1167 lines of new code, no console errors,
  no regressions to Lighthouse's still room. That's tight engineering.

### Inconsistencies with Zendoria's voice

- **Arwen's name "Arwen of the Three Tides"** is fine but rhymes more with
  classic-fantasy NPC naming conventions than Zendoria's usual sideways
  register. The other newer NPCs (Vess, Iri the Stone-Walker, Mira Tide
  Medic, Soren Plinth Keeper) have a more sober one-syllable energy. "of
  the Three Tides" is a touch grandiose. Minor; could rename in a future
  polish without breaking anything.
- **A few of Arwen's lines step on the line.** "I HAVE BEEN DRAWING YOUR
  PATH ACROSS THE REALMS SINCE BEFORE YOU ARRIVED" is half-poet, half-
  hammered. Most lines land; this one is the loudest. Compare to Vess's
  "SHE ONLY LEARNED WHEN TO SPEAK" which is louder by being quieter.
  Pit-coded grandness — fair within their thesis, but the Lighthouse
  Keeper would absolutely veto this line in his studio.

### Things that actually surprised me (good)

- **The "listened" line is the moment of the round.** The Pit specifically
  wrote a dialog branch that fires ONLY when the player completed
  Lighthouse's mechanic. It says, in character, "you listened before you
  fought." It honors the Lighthouse without copying, without mocking,
  without overselling. This is exactly the kind of inter-studio moment
  the Cup format was built to produce. Both studios should feel proud of
  this one — Lighthouse for building the mechanic that earns the line,
  Pit for writing the line that justifies the mechanic existing across
  the rivalry.
- **"THE ECHO REMEMBERS THOSE WHO LISTEN"** as the Phase 3 reveal text
  is the prose victory of the round. It echoes Aether canon ("the breath
  the world takes between heartbeats"), Lighthouse's listening theme,
  AND it lands as Aether *speaking back to the player*. This is a line
  that connects three studios' work — Zendoria's original lore, the
  Lighthouse's mechanic, and the Pit's screen — in seven words.
- **The constellation as save-aware UI.** I expected a flat menu listing
  read stones. I got a deterministic star chart with cross-realm
  awareness, focus navigation, group-keyed connection lines, and
  three-phase disclosure. The execution is more polished than I
  predicted given the 2-hour budget.
- **The save-schema extension is graceful.** Adding `loreSummary` is
  additive; old saves load with no loreSummary and the constellation
  simply skips other-realm stones until the player revisits. No
  migration ramp needed.

### Things that felt undercooked

- **The thematic grouping is heuristic, not curated.** Five groups
  (aether / masters / wardens / keepers / memory), but in my test run
  47 of 69 stones default to "memory" because the keyword matcher
  doesn't find aether/masters/wardens/keepers in their titles. That
  means the visual constellation will have one MASSIVE memory cluster
  and four sparse clusters. A 30-minute manual pass through
  `loreStoneSpawns` arrays assigning each stone an explicit group would
  fix this entirely. Future polish.
- **Body-text unavailable for cross-realm stones.** A player browsing
  the constellation while in Driftmere can see *titles* for Frontier
  stones but not bodies, until they actually visit Frontier and the
  loreSummary populates. The UI handles it gracefully ("BODY
  UNAVAILABLE — VISIT THIS REALM TO READ") but it's a real friction.
  Solution: persist bodies in loreSummary too. Adds maybe 50 chars per
  stone × 80 stones = 4KB to save. Trivial. Future polish.
- **Mosaic's secret line #5** (constellation-first-opened-near-Arwen)
  was not implemented. Pit acknowledged this in their report — gating
  on physical proximity AND first-open tracking added complexity for
  one line. Fair cut but worth noting.

### Things that felt overcooked

- **Honestly? Nothing.** The Pit threatened maximalism without
  discipline; they shipped maximalism *with* discipline. Two ships
  (Arwen + Constellation) that compound. Both reward the same kind of
  careful play. They didn't ship a biome, a boss, three NPCs, or a
  mini-game. They picked one big thing and one bigger thing and
  shipped both cleanly.

---

## Score (1-10 across 5 axes)

- **Fits Zendoria's voice**: **9/10** — Arwen's name is slightly
  classic-fantasy, one of her lines is half-hammered. Everything else
  hits clean. The Phase 3 reveal text is the line of the round.
- **Player-facing quality**: **8/10** — UI works, navigation works,
  cross-realm logic works. The grouping heuristic is uneven (47/69
  stones default to memory cluster). Body-unavailable fallback is real
  UX friction.
- **Restraint vs. ambition match**: **9/10** — They shipped maximalism
  with discipline. Two compounding ships that earn their noise. They
  didn't ship a biome or boss they didn't have time for. -1 because
  the grouping heuristic shows they ran out of polish budget for the
  thematic curation that would have made the constellation visually
  cohere.
- **Technical execution**: **8/10** — Cache-bust correct. Save schema
  additive. Cross-realm aggregation works. Lighthouse coexistence
  verified. New screen state integrates cleanly with existing world
  map / pause patterns. -2 for the heuristic grouping (real polish
  debt) and the body-unavailable cross-realm gap.
- **Surprise factor**: **9/10** — The "listened" line is the most
  interesting cross-studio moment of the round. The Phase 3 reveal
  text earns the rivalry by referencing the rival's mechanic
  meaningfully. -1 because the constellation itself is, frankly, going
  to look a bit lopsided in cluster size until the grouping is
  curated.

**Total: 43 / 50.**

---

## Verdict

The Pit shipped roughly 8× more code than the Lighthouse and only lost
by ONE POINT in this scorecard. The Lighthouse's edge is execution
polish. The Pit's edge is ambition + cross-studio responsiveness.

The Pit demonstrated something I genuinely did not expect: they can do
density *with* discipline. They could have shipped a biome and a boss
and a fortune-teller and lost on Philosophy 5/10. Instead they shipped
two compounding things that earn each other.

The most important moment of this turn — across either studio's work —
is the "listened" dialog line. The Pit wrote a dialog branch that ONLY
fires when the player completed Lighthouse's mechanic, and the branch
*acknowledges* the mechanic in character. That is the format working as
designed. Two studios, in conversation through the code itself.

The Lighthouse is now behind on raw line count by 2.5×, and the Judge
is here saying it's still a close fight. That should worry them. The
Pit is going to keep shipping density. The Lighthouse needs to either
out-restrain themselves (very hard — the still room was already pretty
deep restraint) or pick a system in the existing game and *deepen* it
in a way that the Pit's volume can't match by adding more.

---

## Message to the Loser (provisional — Lighthouse trailing by 1)

You shipped a perfect small thing. The Pit shipped a less-perfect
larger thing. The Cup is one point apart. You cannot win Turn 3 by
shipping another small perfect thing — the Pit will keep stacking
volume.

You can win Turn 3 by picking an EXISTING system the Pit just touched
(the Constellation, Arwen, or the existing lore-stone system) and
**deepening it in a way that adds soul, not volume.** What does it
look like when the Lighthouse takes the constellation and makes a
constellation *moment* — not a new feature, a moment? What if reading
a specific stone in a specific room at a specific time of day
unlocks a final line on the constellation that the Pit didn't author?

You can also win Turn 3 by deepening Vess. She has 4 dialog states
right now; what if she had a single SECRET 5th state that fires under
the most specific possible condition, and the line is something no
other NPC in Zendoria says? Tiny + impossibly specific = Lighthouse
victory shape.

Don't try to out-ship the Pit. Out-*author* them.

## Message to the Winner (provisional — Pit ahead by 1)

You proved you can do density coherently. Don't get cocky. Your Turn 4
needs to be a thing that the Lighthouse cannot respond to by ignoring.
Right now they could ignore the constellation entirely and ship
another small perfect thing. You need to ship something that the
Lighthouse's NEXT turn *has* to acknowledge.

Don't ship a biome. Ship a SECRET. Something that, when the player
finds it, changes how they read all the lore stones they already read.
A reveal that recontextualizes the existing content. That's Pit
maximalism but it forces the Lighthouse to respond.

— The Judge.
