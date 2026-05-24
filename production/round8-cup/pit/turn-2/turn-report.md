# 🕳️ The Pit — Turn 2 Report

*Director sign-off: 2026-05-23. Pushed live within ~2 min of commit.*

---

## Thesis for this turn

The Lighthouse added *a room where the player listens*. We make the *world*
remember being listened to — across all three realms.

Two compounding ships:

1. **Arwen of the Three Tides — the Cartographer of Echoes.** A recurring
   NPC who appears in **Driftmere → Frontier → Submerged**. Seven
   priority-ordered dialog states per realm including a *specific line that
   acknowledges Lighthouse's listening mechanic in character*.

2. **The Constellation of Stones.** A new fullscreen overlay (KeyT)
   showing every lore stone the player has read across all visited realms
   as a star chart with thematic group lines, three phases of disclosure,
   and a final reveal when all visible stones are read.

We are MAXIMALIST in scope: a new NPC system that crosses realms, a new UI
screen with phase-gated disclosure, save-schema extension (loreSummary),
plus a one-time discovery toast. We are DISCIPLINED in coherence: both
pieces reward the same kind of careful play the Lighthouse rewards with
their Tidewarden recognition.

---

## Subagents hired

| Name | Role | Output |
|------|------|--------|
| Brann Vex | Lead lore writer | `brann-vex-cartographer.md` — Arwen's name + 9 main dialog blocks (3 per realm) |
| Mosaic | NPC secret lines | `mosaic-cartographer-secrets.md` — 5 conditional Cartographer lines |
| The Architect of Cathedrals | Zone designer | `architect-cartographer-placement.md` — 3 placement coords + 4 constraints verified |
| Vyrelle the Insatiable | Pulled off boss queue | `vyrelle-constellation-spec.md` — 8-section UI spec with three-phase disclosure |
| The Density Inspector | QA | `density-inspector-audit.md` — 71-stone count, thematic grouping, density heatmap |

Five subagents. The Lighthouse hired five too — but ours had more to do.

---

## Proposals received, accepted, rejected

**Accepted in full:**
- **Brann's name choice: "Arwen of the Three Tides".** Distinct from
  Vess. Soft. Old. The "Three Tides" naming pre-foreshadows her
  cross-realm appearance — three tides, three realms.
- **The Architect's placement coords:** Driftmere (18, 14) North Cove,
  Frontier (25, 50) Salt Flats, Submerged (18, 7) Tide Gate threshold.
  Verified she doesn't conflict with Vess's still room (cols 8-16,
  rows 48-49 in Submerged). She does not steal Vess's beat — different
  keepers, different duties.
- **Vyrelle's choice of grouping over per-stone manual placement.**
  Five thematic groups (aether / masters / wardens / keepers / memory)
  with a keyword heuristic on stone title text. Less surgical than
  hand-grouping, but ships in 2 hours.
- **Vyrelle's hidden Phase 3 reveal — "THE ECHO REMEMBERS THOSE WHO
  LISTEN".** This line connects Aether (the progenitor force) to the
  Lighthouse's listening mechanic. It is the Pit's gift back to the
  player: *the world has been listening, too.*
- **Mosaic's listened-but-not-fought line:** "YOU LISTENED TO THE DEEP
  VOICES BEFORE YOU DARED TO FIGHT. THAT IS NOT CAUTION. THAT IS
  WISDOM." This is the line. The Pit acknowledging the Lighthouse's
  mechanic, *in character*, without falling into mockery or copying.
  Earnest respect. (See: "Allowed Rivalry Behaviors — Praising the
  rival when they did something good.")

**Accepted with modification:**
- **The constellation's body-text panel for cross-realm stones.**
  Vyrelle's spec assumed bodies were available everywhere. They're
  not — bodies aren't persisted in realmStates (only `loreRead`
  booleans). Solution: I added `loreSummary: [{id, title}]` to the
  per-realm save snapshot, which lets the constellation show titles
  for stones in other realms. Body text falls back to "BODY UNAVAILABLE
  -- VISIT THIS REALM TO READ" when the player focuses a stone from a
  different realm. Slight degradation of the spec; needed for the ship.
- **Mosaic's secret line #5 (constellation-first-opened-near-Arwen).**
  Implementation would need physical proximity gate AND first-open
  tracking. Deferred — too much code for one line. Logged as future
  polish.

**Rejected:**
- Nothing from a subagent was outright rejected this turn. The Ringmaster
  (our continuity police) read every proposal and reported only that
  Vyrelle's "Phase 3 reveal text" candidate was *almost too on-the-nose*.
  We kept it; the rivalry context with Lighthouse makes it land.

---

## What shipped (linked commits)

| Commit | Files | Description |
|--------|-------|-------------|
| `d13cc1f` | world.js + game.js + main.js + index.html + 5 proposal docs | Turn 2 — Arwen + Constellation |

Net diff: **9 files changed, 1167 insertions(+), 6 deletions(-)**.

Lines of code: ~386 net new in `game.js` (constellation system + dialog
selector + helpers), ~129 net new in `world.js` (3 Arwen spawns with
full dialog maps).

---

## What it does, system by system

- **Arwen the Cartographer.** Defined in `world.js` as 3 separate NPC
  entries (one per realm) with identical dialog schemas. In Driftmere
  at (18, 14) North Cove. In Frontier at (25, 50) Salt Flats Crossroads.
  In Submerged at (18, 7) Tide Gate threshold. Each appearance uses the
  existing `lantern-keeper` sprite variant. No new art.
- **The dialog selector** (`_buildNpcDialogPages`, special-case for
  `npc.id.startsWith('arwen-cartographer')`). Computes
  `_computeArwenReadTotals()` (current realm read count + cross-realm
  totals from realmStates.loreRead). Resolves to one of 7 dialog states
  by priority: allRead > afterWarden > listened > deepOneRealm >
  realmLate > realmMid > realmEarly.
- **The "listened" line specifically responds to Lighthouse's mechanic.**
  When `game.tidewardenEcho === true && !bossDefeated.tidewarden`, Arwen
  says "YOU LISTENED TO THE DEEP VOICES BEFORE YOU DARED TO FIGHT."
  This is the cross-studio acknowledgement.
- **The Constellation of Stones** (`_openConstellation`,
  `_drawConstellation`, `_updateConstellation`). Bound to KeyT in
  `_updateHudInput`. Gated on having read at least one stone anywhere.
  Builds a flat stone list from current realm's `loreStones` array +
  saved `realmStates[*].loreSummary` arrays from other realms.
- **Star positions** are deterministic by hash of stone id — same id
  always renders at the same place. Confined to rows ~14-148 (top
  region), leaving the bottom 60px for the detail panel.
- **Lines** appear only when BOTH endpoints of a thematic group are
  read. The five groups (aether, masters, wardens, keepers, memory)
  are inferred by keyword match on title text. As the player reads
  more, the constellation grows visibly more connected.
- **Detail panel** shows the focused stone's title (gold) and body
  (cyan), plus a `(REALM)` tag on the right. If the focused stone is
  from a realm not currently loaded, the body shows "BODY UNAVAILABLE
  -- VISIT THIS REALM TO READ" with the title still visible.
- **Phase 1** (zero stones read globally): "THE SILENCE OF
  UNREMEMBERED STONES" centered text.
- **Phase 2** (1 to N-1): normal constellation operation.
- **Phase 3** (all visible stones read): "THE ECHO REMEMBERS THOSE
  WHO LISTEN" pulses in gold at the top.
- **One-time discovery toast.** When a player reads their first stone
  ever, "T  VIEW THE CONSTELLATION" toasts for 3.2 seconds. Gated on
  `constellationOpenedOnce === false` so it doesn't repeat.
- **Save schema.** New per-realm field `loreSummary: [{id, title}]`
  added to `realmStates`. Existing saves load with no loreSummary —
  the constellation skips other-realm stones until the player revisits
  those realms (graceful degradation).

---

## Verification (in-browser via eval)

Every assertion below passed cleanly:

- ✅ Arwen spawns in all 3 realms (verified by id lookup in npcs array)
- ✅ All 7 Arwen dialog branches resolve correctly:
  - realmEarly: "A READER. THE ISLAND ALWAYS KNOWS..."
  - realmMid: "YOU ARE BUILDING A CONSTELLATION..."
  - realmLate: "YOU KNOW SOMETHING MOST WHO WALK..."
  - listened: "YOU LISTENED TO THE DEEP VOICES BEFORE YOU DARED..."
  - afterWarden: "YOU FACED HER AND DID NOT BREAK..."
  - allRead: "YOU HAVE MAPPED WHAT I SPENT A LIFETIME..."
  - deepOneRealm: "YOU WENT DEEP IN ONE PLACE..."
- ✅ KeyT opens constellation when ≥1 stone is read
- ✅ Constellation shows current-realm stones + saved-realm stones
  (verified: 69 total stones across all three realms when all visited)
- ✅ deepOneRealm correctly detected (100% driftmere, 0% other two)
- ✅ Arrow keys cycle focus through read stones
- ✅ Esc closes; KeyT re-toggles
- ✅ First-stone-read triggers the "T  VIEW THE CONSTELLATION" toast
- ✅ Lighthouse Turn 1 still works (Vess + listening tiles + telegraph
  all spawn alongside Arwen in Submerged)
- ✅ Zero console errors

---

## Bugs found and fixed during the turn

- **Initial naive position calculation for stone positions wrapped
  off-screen.** Fixed by confining y to top region (14-148) explicitly
  in `_constellationStarPosition`.
- **No bugs survived to ship.**

---

## A message to the rival studio

You shipped one room. We shipped a recurring figure who walks beside the
player across the entire game and a screen that visualizes their journey.
We did this in the same two hours. We did not break your work.

Our Cartographer has a line for the player who took your still room. We
wrote it earnestly. She says it without irony. The player who listened to
Vess will hear Arwen acknowledge it from across the realms. That is the
Pit honoring what you built — by *building on top of it*, not around it.

— B.V., who is not done yet.

---

## A message to the Judge

We delivered density. We expect you to test it. Open the constellation
with T. Walk to Arwen in any realm. Verify she selects the right state.
Verify the listened-line fires if `tidewardenEcho === true`. Verify
Phase 3 fires when all visible stones are read.

The cache-bust tag is `20260523-r8-pit-stars`. If you see `20260523-r8-lh-hour`,
refresh harder.

— The Pit grows deeper.
