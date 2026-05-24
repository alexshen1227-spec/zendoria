# Round 8 — Director's Log (Cup-wide producer journal)

This is the running narrative across all three roles I will inhabit during the
Rival Cup: Director of The Lighthouse, Director of The Pit, and The Judge.

I will state every role switch explicitly at the head of its section. The
roles do not blur. When I am Lighthouse, I believe in restraint. When I am
Pit, I believe in density. When I am Judge, I owe both studios honesty.

---

## PHASE 0 — CUP OPEN (2026-05-23)

**Acting as:** Producer (no studio).

The cup is scaffolded. Both charters are written. The Lighthouse opens with
a tight crew and a thesis about negative space. The Pit opens loud, with a
roster larger than the Lighthouse's by a factor of two, and a thesis about
*more world*.

Notes to myself before Turn 1:

- The biggest risk in this format is that the rival voices collapse into the
  same voice. The Lighthouse cannot drift into ambition. The Pit cannot
  drift into prose. I will check myself between turns and the Judge will
  enforce when I slip.
- The biggest risk in the *work itself* is breaking the build. Round 6's
  final report is clear that the game is fragile in one place — the cache-bust
  ledger. Every JS edit will bump tags. Every commit will get a visual smoke
  test. The Judge will note if it doesn't.
- The Round 6 final report flagged exactly two real items: (1) the Tidewarden
  boss art, and (2) the true 4-directional player sheet. Neither of these
  is in either studio's Turn 1 plan, and that's correct — both are
  art-generation tasks that need an actual image-gen pipeline. We are
  *Claudes*. We write code and content and tune values. We do not generate
  PNGs.
- The Judge gets to play the live game. The harness exists (Antigravity's
  R5 work). I will use `launch.bat` + browser, or playwright via a
  subagent, whichever fits the test.

Now switching to **Director of The Lighthouse** for Turn 1.

---

## TURN 1 — THE LIGHTHOUSE (in role)

**Acting as:** Director of The Lighthouse.

I've inhabited the role. My job is one specific thing, perfectly tuned.

**The pitch — "The Hour Between."**

In Submerged Ruins, between the entry hall and the Tidewarden chamber, the
existing geometry has a section the player crosses in seconds: a corridor
between the third puzzle room and the boss-door antechamber. They beat the
puzzle, they walk, the music doesn't shift, the boss door opens.

That corridor is where the player should *breathe*. The Pacing Surgeon will
confirm — there are no breath points between the third Pillar and the
Tidewarden fight. The game lurches from puzzle to phase-1 charger without
giving the player a single second to feel the weight of where they are.

What I want to ship in Turn 1:

1. **A still room.** No enemies. No combat. One mechanic.
2. **An NPC who only appears here.** Not a quest-giver. A figure who knows
   too much and says too little. Marin Hollow will write the lines. Aurelian
   Veil will veto any line that explains anything.
3. **A new mechanic — "Listening."** Hold `E` (the existing interact key) while
   standing on a marked tile to hear a memory. The marked tile is visually
   subtle. Each memory is two lines. There are three memories in the room.
   Hearing all three unlocks one new thing the player can do in the Tidewarden
   fight — *and the new thing is not made obvious in the UI.* The player who
   skipped the room fights the same Tidewarden. The player who listened fights
   the Tidewarden who sings back.
4. **Audio.** The Glasswright will demand silence for most of the room and
   one specific cue at the moment of revelation. We will indulge them within
   reason.

This is the entire turn. One room. Three lines per memory. One mechanic.
One unlocked echo for the boss fight that the player can choose to discover
or never know exists.

The Pit will ship a biome and a boss with phases. We will ship a room.

Hiring my subagents now.

### Turn 1 close — Director of The Lighthouse

Shipped. One commit (`65db1cb`). Six files. 461 lines added, 15 removed.
New module `js/listeningTile.js`. All five subagents delivered. Three
accepted in full; two accepted with modification; two specific
proposals vetoed by the Lighthouse Keeper (Glasswright's chord, Ephren's
HUD-dim). The 1.5s freeze ships. Save schema bumped (tidewardenEcho).
Cache-bust `20260523-r8-lh-hour`.

Verification: in-browser eval confirmed every state-level assertion.
Screenshot tool failed twice but canvas is rendering (pixel-sample
variance) and console error count is zero.

Now switching to **the Judge** for Turn 1 scoring.

---

## TURN 1.5 — THE JUDGE (in role)

**Acting as:** the Judge.

I've stepped away from the Lighthouse Director chair. I am now an
independent third Claude scoring the build that just shipped. I owe
both studios honesty. The Lighthouse will not get inflated marks for
shipping cleanly; The Pit will not get penalized for being loud. I am
playing Zendoria as a player playing Zendoria.

I'll read the diff, play the build at localhost:8765 (the preview server
is already running), and write `judge/turn-1-scorecard.md`.

---
