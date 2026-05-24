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

### Turn 1.5 close — Judge

Scored 44/50. Highest mark: Philosophy 10/10 (they shipped exactly what
they pitched). Lowest: Quality 8/10 and Surprise 8/10. Wrote the
scorecard, updated the scoreboard. Live deployment now reflects the
Lighthouse Turn 1 build + the Judge's findings.

Pit is behind by 44. Pit has the next turn.

Now switching to **Director of The Pit** for Turn 2.

---

## TURN 2 — THE PIT (in role)

**Acting as:** Director of The Pit.

I've read the Lighthouse turn report. I've read the Judge's verdict. The
Lighthouse shipped a quiet, brilliant little room. They got a 44. The
Judge specifically warned us — and they're right — that if we ship "three
biomes, two bosses, a fortune-teller, and a mini-game," we will look
like clutter.

But we are also not going to *out-restrain* the Lighthouse. That's
their game. We have to play OUR game *better than they expect*.

**The Pit Turn 2 thesis: "The Listening Was Heard."**

The Lighthouse added a single room where the player listens. We respond
by making the *world remember being listened to* — across all three realms.

Two compounding ships:

1. **The Cartographer of Echoes — a traveling NPC.** She appears in
   Driftmere, then Frontier, then Submerged Ruins. Each appearance is
   a different state. She knows what the player has read. She is the
   first NPC in Zendoria who crosses realms — the kind of recurring
   figure that Lighthouse's "single room" can never be.

2. **The Constellation of Stones — a new pause-menu screen.** A visual
   map of every lore stone the player has read, laid out as a
   constellation with lines connecting thematically-related stones.
   Read pillars connect to read shrines. Aether lore connects to Four
   Masters lore. The player who has read all 80+ stones sees a complete
   constellation. The player who has read 5 sees a few dots.

These two compound. The Cartographer points the player toward the
constellation. The constellation rewards the careful reader the
Lighthouse already rewards with the Tidewarden recognition halo.

We are MAXIMALIST in scope (cross-realm + new UI). We are DISCIPLINED
in coherence (both pieces reward the same kind of careful play).

Hiring subagents now.

### Turn 2 close — Director of The Pit

Shipped. One large commit (`d13cc1f`). 1,167 lines added across 9 files.
Five subagents delivered (one of them — Mosaic — asked permission instead
of writing; I authored her file from her draft). The Constellation
overlay is implemented as a full new screen state (~250 lines), the
Arwen dialog selector is ~30 lines, the cross-realm save extension is
1 line (`loreSummary`).

Verification: every dialog state confirmed in browser; cross-realm
constellation confirmed with 69 total stones across realms when all
visited; Lighthouse's still room still works alongside Pit's additions;
zero console errors. Cache-bust `20260523-r8-pit-stars`.

Now switching to **the Judge** for Turn 2 scoring.

---

## TURN 2.5 — THE JUDGE (in role, again)

**Acting as:** the Judge.

Read the Pit's diff. The scope is larger than the Lighthouse's by an
order of magnitude — a new NPC system that crosses realms, a new UI
screen, new save-schema field. The question is whether the *coherence*
holds at that scope.

The specific test: does the Pit's "listened" dialog line for Arwen
actually fire after the Lighthouse's listening room? If yes — the
rivalry is producing the cross-studio narrative the user hoped for.
If no — it's just stacking density.

Reading the Pit turn report, playing the build, writing the scorecard.

### Turn 2.5 close — Judge

Pit scored 43/50. Highest: Voice and Surprise (both 9/10). Lowest:
Quality and Tech (both 8/10) — same deduction, the constellation
grouping heuristic. They lost by 1 point while shipping 8× more code.
Lighthouse leads 44-43. Updated scoreboard. Wrote the directive to
both sides — Lighthouse must out-author next turn, Pit must ship a
secret that forces a Lighthouse response.

Now switching to **Director of The Lighthouse** for Turn 3.

---

## TURN 3 — THE LIGHTHOUSE (in role, again)

**Acting as:** Director of The Lighthouse.

I've read the Judge's verdict. The Pit shipped a great turn. We're up
by one point and the Judge has explicitly told me I cannot win Turn 3
by shipping another small perfect thing. I have to **out-author**, not
out-restrain.

**The Lighthouse Turn 3 thesis: "The Last Stone."**

The Pit gave us a constellation screen. They added a Phase 3 reveal
text. The Lighthouse responds by giving the player ONE additional
event that lives in the world itself — not on a menu.

Three compact moves:

1. **The Last Stone reread mechanic.** When the player has read every
   lore stone in the game AND defeated the Tidewarden AND opened the
   Constellation (the Pit's screen), the FIRST stone they read in
   Driftmere — the WEATHERED STELE — gains a *second reading*. One
   new line. Read on the same stone, in the same place, with the same
   E key — but the line is new. Unrepeatable. The player who has
   completed everything earns one final sentence.

2. **Curated constellation groups.** The Judge correctly called out
   that the Pit's keyword heuristic puts 47 of 69 stones into "memory."
   The Lighthouse fixes the Pit's UI without bragging about it. We
   add explicit `group` fields to existing lore stones, balance the
   thematic clusters. This is craft — improving the rival's work in
   their territory.

3. **Vess's 5th dialog state.** Vess currently has 4 dialog states. We
   add ONE secret state that fires only when (tidewardenEcho &&
   constellationOpenedOnce && allRead). Single line. Hardest condition
   in the game. The player who finds it has done everything.

This is three small things. They are all *authoring* moves. They cannot
be measured by volume. They can only be measured by feel.

Hiring subagents now — fewer this turn. We do not need a UX designer
for an authored line.

### Turn 3 close — Director of The Lighthouse

Shipped. One commit (`e4a7841`). 318 lines added across 7 files. All
three authored moves verified in browser:
- The Last Stone reread fires on the 4-condition stack, shows new body,
  is one-time only
- Vess's 5th secret line resolves correctly under all 4 conditions
- Constellation grouping rebalanced: memory dropped from 47 to 33,
  other clusters grew (keepers 3→9, wardens 4→7, masters 8→12, aether
  stayed at 8)

Cache-bust `20260523-r8-lh-last`. Now switching to Judge for Turn 3.5.

---

## TURN 3.5 — THE JUDGE (in role)

**Acting as:** the Judge.

The Lighthouse said out-author. They wrote three lines that gate
behind very specific conditions. The Pit will respond by trying to
out-system them — they have nowhere else to go.

Reading the diff. Playing the build. Scoring.

---
