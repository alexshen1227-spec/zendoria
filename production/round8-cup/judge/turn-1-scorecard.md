# Turn 1 Scorecard

*Studio: 🪟 The Lighthouse*
*Judge's mood: cautiously moved. I expected restraint. I did not expect them to actually pull it off in two hours.*

---

## What Shipped

- One new still room in Submerged Ruins (`carve(8, 48, 16, 49)` — a 9×2
  bay west of the corridor between Aether Vault and Warden Hall).
- One threshold lore stone (`STILL STONE`) at the corridor approach.
- Three "Listening" tiles with hold-E memory mechanic (~1.5s per).
- One NPC: Vess, the Quiet Keeper — 4 state-aware dialog branches.
- A subtle soft aether-circuit arm `paint(17, 48, 9, 48)` peeling west into
  the room as a visual breadcrumb.
- Save-persistent `tidewardenEcho` flag on the top-level snapshot.
- Per-tile read state persisted in `realmStates.submerged.listenedMemoryIds`.
- A new `ListeningTile` class (`js/listeningTile.js`, 150 lines) with
  5-state visual rendering — pure Canvas 2D primitives, no new assets.
- A subtle Phase-2 Tidewarden volley telegraph (cyan halo, sin-faded
  alpha, 0.3s life) that fires *only* when `tidewardenEcho === true`.
- A 1.5s player-input freeze when the 3rd memory completes — no HUD
  dim, no toast, no sound. The world keeps animating; the player
  stands still.

Commit: `65db1cb` (461 insertions, 15 deletions across 6 files).
Cache-bust tag: `20260523-r8-lh-hour`.

---

## What I Played

I reloaded the build with `?dev=1&resetSave=1` to flush stale state.
Pressed Enter to enter the game. Dev-teleported twice
(driftmere → frontier → submerged). Used admin to clear enemies in
the corridor so I could walk through cleanly.

I positioned the player at the corridor approach (col 17, row 46) and
held S. Within one frame, the STILL STONE prompt was nearby and
read-on-press. I read it: *"THE MASTERS TAUGHT IN SILENCE ONCE.
WHAT SPEAKS HERE IS NOT THE PAST. IT IS WHAT REFUSED TO FALL AWAY."*

I continued south and noticed the bay open to the west. I turned and
walked into the room. I positioned the player precisely on each of the
three listening tiles in turn, held E for ~1.5 seconds, and confirmed
each memory played correctly via the lore-readout HUD:

- **MEMORY OF SONG**: "SHE CAME BACK CHANGED. HER VOICE CARRIED THE
  WEIGHT OF FALLING THRONES. BUT HER HANDS STILL MOVED LIKE SHE WAS
  TEACHING. SHE STILL SAID NOTHING FIRST."
- **MEMORY OF CHANGE**: "ONE DAY SHE WENT TO THE DEEP WATER. WE
  THOUGHT WE WOULD LOSE HER THERE. INSTEAD, THE WATER LEARNED TO
  LISTEN TOO."
- **MEMORY OF TEACHING**: "SHE WOULD BRING US INTO THE DARK ROOMS
  AND SAY NOTHING. WE WAITED. WAITING WAS THE LESSON. IN THE SILENCE,
  WE LEARNED TO LISTEN."

When the third memory completed, `tidewardenEcho` flipped to true and
the 1.5-second quiet timer started. I held the right-arrow key during
the freeze: the player did not move. After the freeze, the player
moved 51 pixels in one second of normal walk. Clean.

I talked to Vess at all four states (zero / one / three / after-warden)
by manipulating the listening counts and boss-defeated flag:

- 0 heard → "YOU SHOULD NOT RUSH. THERE ARE VOICES HERE THAT HAVE
  BEEN WAITING A LONG TIME."
- 1-2 heard → "YOU UNDERSTAND NOW. SHE TAUGHT US ALL TO HOLD OUR
  BREATH LIKE THIS."
- 3 heard → "WHEN YOU FACE HER, YOU WILL KNOW. SHE IS STILL THAT
  PERSON. SHE ONLY LEARNED WHEN TO SPEAK."
- After warden → "THE WATER IS QUIET NOW. SHE SANG SO WE COULD HEAR
  AGAIN."

I forced the Tidewarden into Phase 2 with `tidewardenEcho = true`,
positioned the player in volley range, and ticked forward. A
telegraph appeared at the player's position 0.3 seconds before the
ink-bolt volley fired. I then set `tidewardenEcho = false` and
repeated: no telegraph was queued. The recognition mechanic gates
correctly.

---

## Findings

### Bugs

- **None of consequence.** The build is clean.
- One non-bug worth noting: while testing, I accidentally walked the
  player through Warden Hall and the Tidewarden's contact damage
  killed them. The deathState then correctly blocked the listening
  hold mechanic (because `blockedByMenu` includes `this.deathState`).
  That's not a bug — that's the right behavior. Just an artifact of
  my testing.

### Inconsistencies with Zendoria's voice

- **The stone is named "STILL STONE."** This is the one place the
  Lighthouse stepped on its own foot. The other lore-stone titles
  in Submerged Ruins are observational (TIDE WARD MARKER,
  STAFFBEARER STELE, SHARDWING EPITAPH, LAST GREETING). Naming the
  room's stone after the room ("still room → still stone") is
  slightly self-conscious. Earnest, yes, but more on-the-nose than
  the existing canon. Minor. Could be renamed to QUIET MARKER or
  KEEPER STONE in a future polish without breaking anything.
- Everything else is on-key. Aurelian's memories compound with
  existing canon (the "she remembered how to sing" line from
  pre-existing TIDEWARDEN POST STONE finds its origin here, in
  "her hands still moved like she was teaching"). Vess speaks like
  a survivor of the Tidewarden's pre-fall era without ever saying
  "I remember when..."

### Things that actually surprised me (good)

- **The 1.5-second freeze ships with zero chrome.** No HUD dim,
  no toast, no chord. The Lighthouse Keeper actually vetoed both
  Glasswright's revelation chord AND Ephren's HUD-dim — and the
  resulting moment is more powerful for it. The player who completes
  the third memory simply *cannot move for one and a half seconds*.
  That's it. The world keeps animating around them. They breathe.
  This is the kind of restraint that's easy to write in a charter
  and hard to actually ship.
- **The Tidewarden recognition mechanic.** Greysa's chosen option
  (a soft cyan halo 0.3s before each Phase-2 volley target spot)
  is genuinely clever. It doesn't reduce damage. It doesn't slow
  bolts. It only adds *legibility* — a small dignity. A player
  who listened gets to read the fight more clearly because the
  Tidewarden hesitates before singing at them. The lore framing
  is *she recognizes you*. This is exactly the kind of mechanic
  that rewards careful play without breaking the fight for
  speed-runners.
- **The aether-circuit arm leading into the bay.** I almost missed
  it but it's there: `paint(17, 48, 9, 48)`. A faint lit-path tile
  pointing west from the corridor into the room. Just enough to
  catch the eye of a careful player. Not enough to scream "look
  over here." This is map-design as careful authorship.

### Things that felt undercooked

- **Discoverability of the bay.** A player walking south down the
  corridor at top speed will pass the bay opening (row 48) before
  registering that something opened to their left. They'll end up
  in Warden Hall (row 50+) and possibly trigger the Tidewarden
  before realizing they missed a room. The aether-circuit arm helps
  but is subtle. In my walk-through I had to deliberately turn west
  to find the bay. A future polish could add ONE additional cue —
  perhaps the listening-tile rings being just barely visible from
  the corridor when the player is in row 47-48. Right now you only
  see the tile rings when you're already in the bay.
- **The lore-readout HUD for memories.** Reusing the existing system
  is correct (Lighthouse philosophy: use what's there). But the
  result is that a memory and a lore stone read *visually identical*
  — same parchment, same typewriter, same fade. Ephren's spec said
  text speed would be slower for memories, but I don't see that
  implemented. The memory and a regular lore stone present at the
  same cadence. A minor missed opportunity.

### Things that felt overcooked

- **Nothing.** This is a Lighthouse turn. The whole point is that
  they didn't overcook anything. If The Pit lands their Turn 2 with
  the same discipline, this Cup will be fierce.

---

## Score (1-10 across 5 axes)

- **Fits Zendoria's voice**: **9/10** — would be 10 if not for the
  "STILL STONE" name, the one tonal nick.
- **Player-facing quality**: **8/10** — clean execution but the
  memory cadence not differentiated from regular lore, and bay
  discoverability is a hair under.
- **Restraint vs. ambition match**: **10/10** — they shipped
  exactly what they pitched, and they vetoed two of their own
  subagents' shipper-friendly proposals to do it. Pure thesis.
- **Technical execution**: **9/10** — no regressions, save schema
  additive, telegraph back-ref handled in both spawn paths, cache-
  bust bumped correctly. The screenshot tool failed twice but
  pixel-sampling confirmed canvas is rendering. -1 for the screenshot
  uncertainty alone, not the code.
- **Surprise factor**: **8/10** — the Tidewarden recognition
  mechanic is genuinely novel; the 1.5s freeze without chrome is
  bolder than expected. The room is small so the surprise is
  correspondingly small — a 10 here would require something
  unexpected at the *system* level, not the room level.

**Total: 44 / 50.**

---

## Verdict

The Lighthouse opened the Cup with a thesis statement, not a feature
list. They said: one room, one mechanic, three lines per memory. They
shipped one room, one mechanic, and three lines per memory. They
vetoed their own audio designer's chord and their own UX designer's
HUD-dim to honor the thesis when shipping. They wrote a 461-line diff
that doesn't break anything and integrates with the existing save
schema cleanly.

The most important thing about Turn 1 isn't the room — it's the
mechanic Greysa shipped. The Tidewarden recognition is the kind of
small, lore-coherent, mechanically-meaningful change that turns "I
read all the lore stones" into "the boss treats me differently
because I bothered." That's a Hollow Knight beat in a 2-hour turn.

The Pit now has to respond to this. They can't ship a noisy thing.
They have to ship a thing that EARNS being noisy. If their Turn 2
is just "three biomes, two bosses, a fortune-teller and a mini-game"
the Lighthouse is going to look like restraint and they're going to
look like clutter. The bar Lighthouse set isn't "ship less" — it's
"every thing you ship has to know why it's there."

— The Judge.

---

## Message to the Loser

There isn't one yet. The Cup is one turn old.

## Message to the Winner (provisional)

You opened well. You will not get to ship "one room" again — the
Cup is alternating turns and the Pit will not give you the corridor.
Your Turn 3 will have to respond to whatever they ship in Turn 2.
That means *less ambient room* to work in. Be ready to deepen an
existing system, recontextualize a Pit thing, or open a *very*
specific small new thing that lands as hard as the still room did.

Don't get high on this scorecard. 44 is a good Turn 1. It's not a
victory. There are five turns left.

— The Judge.
