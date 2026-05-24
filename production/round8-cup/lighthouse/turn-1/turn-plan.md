# 🪟 Lighthouse — Turn 1 Plan

*Written before subagents were hired. Retained for the record.*

The Pit doesn't exist yet — we are first. We shape what response they
have to write. We do not pre-empt them, we don't taunt before we've
done the work. We ship a single object so well that the next studio
has to address it.

**What we ship in Turn 1: "The Hour Between."**

A small still room in Submerged Ruins, between the Aether Vault and
the Warden Hall, inserted into the corridor's pacing dead zone. The
room contains:

1. A threshold lore stone.
2. Three "Listening" tiles — hold E to hear a 2-line memory.
3. One NPC (named, single-room).
4. One mechanical hook into the Tidewarden fight — the player who
   listened gets a subtle visual telegraph from the boss during phase 2.

**Not in scope:**
- A new biome.
- A new enemy.
- A new weapon.
- Tone changes to any existing system.
- Multiple subagents per role (we hire one per role; if we need more
  later turns, we hire then).

**Risks:**
- The 3rd-memory freeze is the most-felt UX moment. If we get the
  duration wrong, it feels broken instead of contemplative. Tuning
  ~1.5s; willing to adjust to 1.2 or 2.0.
- The Tidewarden telegraph could read as "the game broke" if the
  halo is too bright. Cyan, alpha sin-faded to a 0.55 max, 0.3s life.
- Save schema: we add `tidewardenEcho` to the top-level snapshot.
  Older saves load it as false. No migration ramp needed.
- Cache-bust audit: every JS edit bumps. The new tag is
  `20260523-r8-lh-hour`.

— The Lighthouse stands.
