# 🪟 Lighthouse — Turn 3 Plan

The Judge said: out-author, not out-restrain. The Pit shipped Arwen +
the Constellation. We respond by deepening their territory with three
small authored moves.

**Thesis: "The Last Stone."**

Three compact ships:
1. THE LAST STONE — rereading the first lore stone in the game
   shows a new line once when the player has done everything.
2. VESS'S 5TH SECRET LINE — hardest dialog condition in the game.
3. CURATED CONSTELLATION GROUPS — fix the Pit's keyword heuristic
   by assigning explicit groups to all 69 stones.

**Not in scope:**
- New NPC. New biome. New mechanic. New zone.
- Any system the Pit could "stack against."
- Anything visible from the HUD without action.

**Risk:**
- The Last Stone reread is gated behind a 4-condition stack. If any
  flag isn't persisting correctly, the moment is invisible. Critical
  to verify save round-trip.
- Curating 69 stones risks introducing typos in stone ids. Solution:
  use the static map with fallback to keyword heuristic. Stones with
  wrong ids simply use the old grouping (no break).
- Vess's 5th-state takes priority over after_warden — must verify
  that priority ordering doesn't break the existing post-Warden line
  for players who haven't done the constellation.

Cache-bust: `20260523-r8-lh-last`.

— The Lighthouse stands.
