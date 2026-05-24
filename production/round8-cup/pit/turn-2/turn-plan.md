# 🕳️ Pit — Turn 2 Plan

*Written after reading Lighthouse Turn 1 + Judge's 44/50 verdict.*

The Lighthouse opened with restraint. The Judge praised it. The Judge
specifically warned us: if we ship "three biomes, two bosses, a fortune-
teller, and a mini-game" we'll look like clutter while they look like
restraint.

So we don't ship volume for volume's sake. We ship **MAXIMALIST + COHERENT.**

**Thesis:** "The Listening Was Heard."

Lighthouse added a room where the player listens. We make the *world*
respond to that listening — across all three realms.

**Two compounding ships:**

1. Arwen, the Cartographer of Echoes — a recurring NPC in Driftmere /
   Frontier / Submerged, with 7-state dialog including a specific line
   that acknowledges Lighthouse's tidewardenEcho mechanic.
2. The Constellation of Stones — a new fullscreen overlay (KeyT) showing
   read lore stones across all visited realms, with thematic-group lines,
   three phases of disclosure, and a final reveal text when all visible
   stones are read.

**Not in scope:**
- New biome (would dilute focus).
- New boss (no time for AI tuning + balance).
- New weapon (irrelevant to thesis).
- Shroud Hours / day-night cycle mechanic (touches a different subsystem).
- Mini-game (we mock the LH charter, not the Judge's warning).

**Risks:**
- The constellation needs cross-realm stone data without loading those
  realms. Solution: extend per-realm save snapshot with `loreSummary` of
  {id, title} per stone.
- Five subagents proposing in parallel could drift. The Ringmaster reads
  every proposal and vetoes anything not "uniquely Pit."
- New cache-bust tag, new save-schema field, new pause-overlay path —
  any one of these could break Lighthouse's still room. We test
  alongside, not after.

**Cache-bust:** `20260523-r8-pit-stars`.

— B.V., who is not done yet.
