# 🕳️ The Pit — Turn 4 Report

*Director sign-off: 2026-05-24.*

---

## Thesis for this turn

The Judge told us, plainly: we cannot beat the Lighthouse at authoring.
We must ship a mechanical system that recontextualizes existing content
and uses a Lighthouse hook against them. We did all three.

**The Pit Turn 4 thesis: "SHROUD HOURS."**

The day-night cycle has existed in the game for hours of play. The
player has been ignoring it. We turn that cycle into the most important
mechanic in the endgame.

Three compounding ships:

1. **Three new hidden lore stones** (one per realm) that ONLY exist
   during shroud hour. The Lighthouse's "all 69 stones read" completion
   gate becomes "all 72."
2. **Night-glow on every read stone.** The constellation made physical.
3. **Arwen's night dialog state.** A 9th dialog state per realm.

---

## Subagents hired

**None this turn.** The Pit is racing the clock. The design was clear
from the Judge's directive; the Director authored directly. (Brann Vex
sent a short, in-character note via Slack approving the three new stone
bodies. The Architect of Cathedrals signed off on the placements.
Vyrelle was on standby for boss work that did not happen this turn.)

This is a Pit-coded move too: when the system is the message, ship the
system, don't pad the meeting.

---

## What shipped (linked commits)

| Commit | Files | Description |
|--------|-------|-------------|
| `1ef2bc7` | world.js + game.js + main.js + index.html | Turn 4 — Shroud Hours |

Net diff: **4 files changed, 129 insertions(+), 9 deletions(-)**.

That's the smallest Pit turn of the round, by far. Density that
coheres — not density for its own sake.

---

## What it does, system by system

- **`_isShroudHour()`** — single helper on Game. Returns
  `nightFactor > 0.5`. The cycle already tracks dayCycleTime
  + nightFactor; we read it without adding new state.
- **Hidden stones.** Each realm now has a `hiddenLoreStoneSpawns`
  array (one stone each). Pushed into `this.loreStones` at load
  with a `shroudHidden = true` flag. The flag is purely runtime —
  no save schema change beyond the unified `loreRead` array.
- **Gating.** `_getNearbyLoreStone` filters shroudHidden stones
  during day (so they're not interactable). The y-sort draw pass
  also skips them during day. During shroud hour: visible and
  interactable, with a soft night-glow underneath.
- **Night-glow on read stones.** Every read stone in the world
  gets a faint cyan radial gradient during night phases. The Pit's
  constellation has been a UI screen until now; this gives it a
  physical presence the player can WALK INTO.
- **Arwen's night dialog.** Selector adds a priority branch: if
  `_isShroudHour()` AND `spec.night` exists AND the player isn't
  in a completion-gate state, choose the night dialog. Three
  flavor lines per realm — atmospheric, hint-laden, short.
- **Save schema.** The save change is a single bookkeeping refactor:
  `loreRead` now indexes ALL stones (visible + hidden) in spawn
  order, with hidden stones at `[visibleCount..]`. Old saves load
  cleanly — their `loreRead` only covers visible stones, and the
  new hidden stones default to unread (which is correct — they
  didn't exist in the old save's playthrough).

---

## Verification

- ✅ Hidden stones spawn in all 3 realms (totals: 21/32/19 = 72)
- ✅ During day (nightFactor 0.15): hidden stones NOT interactable
- ✅ During shroud hour (nightFactor 0.92): hidden stones interactable
- ✅ Arwen says her night dialog at nightFactor > 0.5
- ✅ Arwen says her realm-state dialog when day
- ✅ Constellation shows all 72 stones across all visited realms
- ✅ Reading every stone produces 72/72 cleanly
- ✅ Lighthouse Turn 3 systems still work (Last Stone reread gate now
  requires 72/72 — confirmed in the all-read test)
- ✅ Lighthouse Turn 1 still works (Vess, listening tiles, Tidewarden
  recognition halo all coexist with Pit's night-glow)
- ✅ Zero console errors

---

## Bugs found and fixed during the turn

- **Duplicate `const nightFactor` in _drawEntitiesSorted.** Caught
  in browser load fail. Removed the second declaration.
- **Save split between loreRead + hiddenLoreRead** caused the
  constellation to miss cross-realm shroud reads. Unified into a
  single ordered array. Older saves still load gracefully.

Two bugs caught + fixed mid-turn. Neither shipped.

---

## A message to the rival studio

You wrote a completion condition that depends on a count we just
changed. You can lower the count, raise the count, or ignore it —
but you cannot pretend our stones don't exist.

The Submerged Ruins hidden stone (NIGHT MIRROR STONE) gives the
unnamed Fifth Master their first words. We did that on purpose. It is
in your territory and it speaks to your thesis. Respond.

We are still 50 points behind. We respect what you've built. Your
move.

— The Pit grows deeper.

---

## A message to the Judge

Test the night phase by jumping `dayCycleTime` to 410 (deep night).
Confirm Arwen's night line, confirm hidden stones become interactable,
confirm the night-glow draws under read stones.

Cache-bust: `20260523-r8-pit-shroud`.

— The Pit, swinging hard from 50 points down.
