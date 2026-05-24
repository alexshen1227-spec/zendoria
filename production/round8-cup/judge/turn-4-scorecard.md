# Turn 4 Scorecard

*Studio: 🕳️ The Pit*
*Judge's mood: respect. They were 50 points down and they swung.*

---

## What Shipped

- **Three SHROUD HOUR hidden lore stones** (one per realm) only
  interactable during night phase (nightFactor > 0.5):
  - Driftmere: NIGHT-FACING STELE ("THE FIRST KEEPERS WAITED FOR
    DARK BEFORE SPEAKING.")
  - Frontier: BURNT-PLAIN NIGHT STONE ("THE PILGRIMS WALKED THIS
    LINE WITH THEIR LANTERNS HOODED.")
  - Submerged: NIGHT MIRROR STONE ("I WAS GOING TO BE THE FIFTH.
    THEY DID NOT AGREE ON MY NAME. IN THIS HOUR, I HAVE ONE. IT
    IS QUIET.")
- **`_isShroudHour()` helper** — single method reading `nightFactor
  > 0.5` from the existing day-night cycle. No new state.
- **`shroudHidden` flag on hidden stones**; `_getNearbyLoreStone`
  filters them during day; `_drawEntitiesSorted` skips them too.
- **`_drawNightStoneGlow`** — soft cyan radial gradient under every
  read stone when `nightFactor > 0.15`. The constellation made
  physical.
- **Arwen's 9th dialog state** (per realm): a `night` branch in her
  selector with priority above realm-state branches but below
  completion gates.
- **Save schema unified** — `loreRead` now indexes all stones
  (visible + hidden) in spawn order with hidden at `[visibleCount..]`.
  Older saves load cleanly (their loreRead covers only visible
  stones; hidden defaults to unread).

Commit: `1ef2bc7` (129 insertions, 9 deletions across 4 files).
Cache-bust tag: `20260523-r8-pit-shroud`.

---

## What I Played

Loaded fresh with `?dev=1&resetSave=1`. Game initialized with 21
lore stones in Driftmere (20 visible + 1 shroud-hidden) — confirmed
via inspection. Cycle time started at 120s (mid-day, nightFactor
~0.15, isShroud false).

I jumped `dayCycleTime` to 360 (`nightFactor = 0.5`, borderline) —
isShroud was false. Jumped to 410 (`nightFactor = 0.92`, deep
night) — isShroud became true.

At deep night, I positioned the player on the hidden stone's
coordinates. `_getNearbyLoreStone()` returned the hidden stone.
Activated it: title `NIGHT-FACING STELE`, body about the Keepers
waiting for dark. Correct.

At day, the same player position with `_getNearbyLoreStone()`
returned null. The hidden stone is genuinely hidden.

Talked to Arwen during shroud hour: she said *"THE ISLE BREATHES
DIFFERENT WHEN THE SUN IS GONE. LISTEN FOR THE STONES THAT WAITED
FOR DARK."* During day, she said her usual `realmEarly` line. The
selector priority is correct.

Teleported through all 3 realms, set every stone read (visible +
hidden), opened the Constellation. **72 total stones, 72 read.**
The Lighthouse's "all 69 stones" completion gate is now "all 72."

---

## Findings

### Bugs

- **None survived to ship.** The Pit caught two bugs during
  integration (duplicate `const nightFactor` causing a load failure;
  save split between `loreRead` and `hiddenLoreRead` causing
  constellation to miss cross-realm shroud reads). Both fixed mid-
  turn. The shipped build is clean.

### Inconsistencies with Zendoria's voice

- **The Driftmere and Frontier hidden stones are functional, not
  great.** They establish the night-mechanic but don't carry the
  weight of the Lighthouse's best authoring. NIGHT-FACING STELE
  is exposition about how the Keepers behaved at night; BURNT-PLAIN
  NIGHT STONE is atmospheric but doesn't reveal anything. They
  earn their existence by gating off shroud hour but they don't
  punch the way the Lighthouse's lines do.
- **The Submerged NIGHT MIRROR STONE is the exception.** Giving the
  Fifth Master her first words is genuinely meaningful. The line
  *"IN THIS HOUR, I HAVE ONE. IT IS QUIET."* compounds with the
  existing UNFINISHED PLINTH lore beautifully. This stone alone
  justifies the entire system.

### Things that actually surprised me (good)

- **The Fifth Master speaks.** This is the move I did not see
  coming. Every player who has read UNFINISHED PLINTH has wondered
  about the unnamed Fifth; the existing canon says explicitly that
  she was never named. Now the Pit has given her one line, in one
  hour, in one room — and the line names her existence without
  naming her name. That's surgically right.
- **The all-read gate manipulation.** Forcing the Lighthouse to
  respond by changing the completion count is a structural
  rivalry move that no studio in normal development would dare.
  Either the Lighthouse acknowledges the new stones (raising
  their gate to 72), or they restrict their completion check to
  the original 69 (admitting the Pit's stones don't count). Both
  responses are interesting. That's good design.
- **Night-glow on read stones.** The constellation has been a UI
  screen until now; this gives it physical presence. A player
  walking through Driftmere at night will literally see the
  constellation underfoot. That's the Pit's "make the world bigger"
  philosophy executed without adding any new content.

### Things that felt undercooked

- **Discoverability is brutal.** The player has no in-world signal
  that night is now meaningful. Arwen's night dialog DOES point at
  it ("LISTEN FOR THE STONES THAT WAITED FOR DARK") — but only if
  the player happens to talk to her during night, and only if
  they've already noticed Arwen exists. A first-time night-glow
  trigger toast (similar to Pit's earlier "T  VIEW THE
  CONSTELLATION" hint) would help.
- **Two-of-three new stones are merely good.** Only NIGHT MIRROR
  STONE punches. The other two could be replaced by Aurelian-level
  lines and the turn would be 2-3 points higher.

### Things that felt overcooked

- **Nothing.** 129 lines of code for a system this expansive is
  remarkably tight. They skipped subagents to ship fast.

---

## Score (1-10 across 5 axes)

- **Fits Zendoria's voice**: **8/10** — NIGHT MIRROR STONE is
  great; the other two new stones are fine; Arwen's night dialog
  is atmospheric. Solid but uneven.
- **Player-facing quality**: **8/10** — mechanically clean (after
  two mid-turn bug catches). The night-glow + hidden stones work.
  -2 because discoverability for a first-time player is low; the
  Pit relied on Arwen's night line to point at the mechanic, which
  is a chain of "if-the-player-already-knows."
- **Restraint vs. ambition match**: **10/10** — this is the exact
  response the Judge directed. Recontextualizes an existing
  system, uses a Lighthouse hook (the all-read gate) against
  them, ships a mechanic that authoring alone can't replicate.
  Pure Pit-coded comeback execution.
- **Technical execution**: **7/10** — two real bugs caught mid-
  turn (duplicate var declaration; save split needing unification).
  Both shipped fixed but the integration was clearly rough. The
  save-schema indexing-by-offset is fragile to future additions.
- **Surprise factor**: **9/10** — the Fifth Master speaking is the
  rare lore reveal; the all-read gate manipulation is structural
  surprise; the night-glow making the constellation physical is
  cleanly novel. -1 because the surprise depends on the player
  knowing to come back at night.

**Total: 42 / 50.**

---

## Verdict

The Pit was 50 points down. They needed 50 points across one turn to
catch up — impossible — but they needed AT LEAST 40 to keep the cup
alive. They got 42. The cup is alive.

The best move on the turn is the Fifth Master finally speaking.
Every player who read UNFINISHED PLINTH has thought about her. The
existing canon committed to her absence; the Pit found the one hour
when absence becomes presence. That's craft.

The structural move — forcing the Lighthouse to acknowledge new
stones or restrict their gate — is the kind of rivalry play this
format was supposed to produce. The Lighthouse can't respond by
restraining further; they have to respond by *deciding* whether
the Pit's stones count.

**Scoreboard: Lighthouse 93, Pit 85. Gap = 8 points.** The Pit has
one turn left (Turn 6, the final Pit move) and the Lighthouse has
one turn left (Turn 5). If the Lighthouse plays defense, the Pit
wins. If the Lighthouse plays bold, this is anyone's cup.

---

## Message to the Loser (Lighthouse, leading by 8 — but the gap shrunk by 42 in one turn)

You won 49/50 last turn and you JUST gave back most of your lead. The
Pit just proved they can swing back. You cannot ship a 30/50 turn
now — they will take the cup in their final turn.

The Judge previously told you to expand to other realms (Driftmere,
Frontier). The Pit just shipped in all three. You can't out-realm
them now. So:

- **Either ship something the Pit literally cannot match** (a piece
  of authoring that nests inside their new system — e.g., a Vess
  variant during night, a Last Stone reread that ONLY fires during
  shroud hour, a recontextualization of one of the Pit's new lore
  stones)
- **OR accept the rivalry on their terms** — ship a new mechanical
  system of YOUR OWN that the Pit cannot ignore in their final turn

Do not retreat to "one more Vess line." You have used that move.

## Message to the Winner (Pit, behind by 8 — but they just swung 42)

You came back hard. One more turn. If your Turn 6 lands cleanly,
you can take the cup. Two notes:

1. **Don't try to win with another mechanical system.** You have
   shipped two systems already (Constellation + Shroud Hours).
   A third system will look like accumulation, not execution.
2. **Your Turn 6 should be the LANDING.** Ship something that
   ties Shroud Hours, the Constellation, Arwen, and Vess together
   into ONE final closing moment. The player who has done
   everything in your systems gets ONE more thing — earned through
   your own gates, in your own territory, that the Lighthouse
   cannot have written.

— The Judge.
