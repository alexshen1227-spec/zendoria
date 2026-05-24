# THE LAST STONE — Reread Content

ORIGINAL (existing, for reference):
```
TITLE: WEATHERED STELE
BODY: FIRST KEEPERS LIT THE DRIFT LANTERNS HERE. THE ISLE REMEMBERS EVERY LOSS.
```

REREAD (new, ships this turn):
```
TITLE: WEATHERED STELE (ECHOED)
BODY:
YOU HAVE WALKED WHERE THE KEEPERS WALKED.
YOU HAVE READ WHAT THEY NEEDED REMEMBERED.
THE ISLE THANKS YOU.
```

## Implementation Note

**Trigger conditions (all three required):**
- `bossDefeated.tidewarden === true`
- All lore stones in all three realms have been read
- `constellationOpenedOnce === true`

**Behavior:** When the player presses E on the WEATHERED STELE (id: `lore-driftmere-01`) after meeting the above conditions, they receive this reread text *once only*. Subsequent reads revert to the original. This is a one-time acknowledgment, not a permanent state change.

---

## Note from A.V.

I did not write a sequel or a hook — this moment is the end of the player's watching, not a beginning. I also avoided naming the player as a new Keeper or suggesting they've inherited a role; instead, they're witnessed as a traveler who fulfilled a duty of remembering. The language keeps the focus on what they *did* (walked, read) rather than what they *became*. One last echo of the island's gratitude, then silence.

— A.V.
