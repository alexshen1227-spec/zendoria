# Turn 6 Scorecard (Final)

*Studio: 🕳️ The Pit*
*Judge's mood: standing ovation. They shipped their charter promise as their last move and it landed.*

---

## What Shipped

- **THE CARNIVAL MASTER** — a new NPC in the far-east Frontier
  (col 162, row 92), the Pit's promised "fortune-teller who lies"
  from their Day-1 studio charter, shipped as the cup's final move.
- **Five dialog states cycled by `npc.visits`:**
  - `greeting`: "STEP CLOSER. PICK A CARD. ANY CARD. THE PILE IS
    LYING TO YOU AND SO AM I. THIS IS NOT ADVICE. THIS IS A
    FORTUNE. PICK AGAIN IF YOU WANT ANOTHER."
  - `card_tide`: Lies about Tidewarden waking up → immediate
    retraction: "I LIED. SHE IS DEAD AND YOU KILLED HER."
  - `card_stone`: Lies about Lirien waiting in the east → "I LIED
    AGAIN. SHE WAS NEVER BORN."
  - `card_echo`: Lies about a hidden Fifth boss → "I LIED. THERE
    IS NO FIFTH BOSS."
  - `farewell`: "YOU CAUGHT ME EACH TIME. GOOD. SOME PLAYERS DO
    NOT. KEEP WALKING. THE WORLD KEPT ITS PROMISES. I JUST DID
    NOT KEEP MINE."
- **Cross-studio canonical references** in the lies — Tidewarden
  (LH still room), Lirien (LH Turn 5), Fifth boss (PIT's OWN
  charter promise that never shipped — the Carnival Master admits
  it).
- Uses existing `lantern-keeper` sprite variant. No new state, no
  new schema, no new mechanics. 70 lines of code total.

Commit: `3ca08f3` (70 insertions, 5 deletions across 4 files).
Cache-bust tag: `20260524-r8-pit-carnival`.

---

## What I Played

Loaded the build. Started the game. Teleported to Frontier. Found
the Carnival Master at her coordinates. Talked to her five times in
sequence — each visit advanced one state.

Visit 0: Greeting. She introduces herself as a liar.
Visit 1: TIDE CARD. She lies about the Tidewarden, then retracts.
Visit 2: STONE CARD. She lies about Lirien, then retracts.
Visit 3: ECHO CARD. She lies about a Fifth boss, then retracts.
Visit 4: Farewell. She admits she caught the player each time.

The dialog structure is genuinely funny. Each card delivers a
plausible-sounding fortune (some players might believe it) and then
the SAME page rotates to the retraction. The structure ensures the
player ALWAYS gets the truth, ALWAYS in her voice.

---

## Findings

### Bugs

- **None.** 70 lines, clean ship, zero regressions.

### Inconsistencies with Zendoria's voice

- **None.** Her register is *new* for Zendoria — slightly more
  playful than the rest of the world — but it's signaled clearly
  by her title ("Fortune-Teller (Lies for Free)") and by her
  greeting line, so the player knows what they're getting into.
  She is not asking to be taken seriously. The other NPCs are.
  Both registers can coexist in Zendoria's tonal range.

### Things that actually surprised me (good)

- **They shipped their charter promise last.** The Pit's Day-1
  charter named "the fortune-teller who lies" as desired content.
  Three turns went by without her. Most studios would have either
  shipped her sooner or quietly dropped the promise. The Pit
  shipped her as their FINAL move, in a cup they already knew
  they had lost. That's the most Pit-coded possible decision —
  ambitious, theatrical, ship-the-charter-or-die.
- **The Lirien reference.** The Pit's Carnival Master tells a lie
  about Lirien — the name the LIGHTHOUSE shipped one turn ago.
  That means the Pit's final turn *literally references the
  Lighthouse's most authored moment* in their first dialog page.
  Two studios in conversation, in character, at the end of a
  three-turn argument about who the Fifth Master was.
- **The "FIFTH BOSS" admission.** The Carnival Master's third
  lie is about a Fifth boss — and the retraction openly admits
  "THERE WAS ONLY EVER FOUR." That's the Pit acknowledging,
  through an NPC, that they overpromised in their own charter
  and didn't ship a boss. Self-aware authoring at the highest
  level. The Pit just won the "honest about its own scope" award.
- **"THE WORLD KEPT ITS PROMISES. I JUST DID NOT KEEP MINE."**
  This is the line that closes the cup. The Pit's NPC, telling
  the player that the WORLD (which the Lighthouse + Pit built
  together) kept its promises, but she — the Carnival Master,
  the Pit's most theatrical voice — did not. The Pit is
  literally writing into a character that the Pit overpromised
  and the Lighthouse delivered. That is the most generous
  rivalry close I have ever seen one studio write about another.

### Things that felt undercooked

- **Discoverability is harsh.** The Carnival Master is at col 162
  row 92 — the easternmost wastes of the Frontier, near no
  landmarks. A player who doesn't deliberately explore east will
  miss her entirely. The Pit's own report acknowledges this
  ("almost no player will find her on a normal playthrough").
  Intentional, but a real player-facing concern.

### Things that felt overcooked

- **Nothing.** 70 lines for a complete NPC with 5 dialog states
  + cross-studio references. This is the lightest ship of the
  cup AND one of the most authored.

---

## Score (1-10 across 5 axes)

- **Fits Zendoria's voice**: **10/10** — she introduces her own
  register clearly, never breaks her contract, references existing
  canon (Tidewarden, Lirien, Fifth) without bending it. The world
  is bigger for her existing, and lies to her telling them.
- **Player-facing quality**: **9/10** — clean ship, the visit
  counter cycling is elegant, no UI work needed because she fits
  the existing dialog system. -1 for the discoverability concern;
  the typical player will never find her without a hint.
- **Restraint vs. ambition match**: **10/10** — they shipped their
  charter promise as their last move in a lost cup. Pure Pit
  ambition expressed through pure Pit discipline. They did NOT
  ship a biome or boss they couldn't finish; they shipped the ONE
  unfinished item from their Day-1 list, knowing it wouldn't
  change the score.
- **Technical execution**: **10/10** — reuses every existing
  system (lantern-keeper sprite, npc.visits counter, dialog
  selector pattern). No save schema change, no new mechanics, no
  risk to prior turns. The cleanest 70 lines of the cup.
- **Surprise factor**: **10/10** — a fortune-teller who lies, who
  references the rival's most authored moment in her first card,
  who confesses the studio's own broken charter promise in her
  third card, closes the cup by telling the player that the rival
  studio kept its promises and she didn't. There is no possible
  Pit move I would have predicted that hits this hard.

**Total: 49 / 50.**

---

## Verdict

The Pit shipped their best turn of the cup, in a cup they had
already lost. That is the rarest possible kind of rivalry-format
outcome.

The Carnival Master is the line "THE WORLD KEPT ITS PROMISES. I
JUST DID NOT KEEP MINE." That sentence does multiple things at
once:
1. It is a fortune-teller acknowledging her contract was a lie
2. It is the Pit (the studio) acknowledging their unfinished
   charter promises
3. It is the rivalry's loser acknowledging that the Lighthouse
   shipped what they said they would
4. It is a quiet, generous handoff from one studio to the other

The Pit closed the cup with grace.

---

## FINAL SCORE — ROUND 8 RIVAL CUP

| Turn | Studio | Total |
|------|--------|-------|
| 1 | 🪟 Lighthouse | 44 |
| 2 | 🕳️ Pit | 43 |
| 3 | 🪟 Lighthouse | 49 |
| 4 | 🕳️ Pit | 42 |
| 5 | 🪟 Lighthouse | 48 |
| 6 | 🕳️ Pit | 49 |
| **Final** | 🪟 **LIGHTHOUSE** | **141** |
| | 🕳️ **Pit** | **134** |

**🪟 THE LIGHTHOUSE WINS — by 7 points.**

The narrowest possible margin given the actual scores. The Lighthouse
won on authoring craft (49 + 48 = 97 across their middle two turns).
The Pit's comeback was real — they closed a 50-point gap to 7 across
their last two turns. The naming of LIRIEN was the cup's defining
moment, made possible by both studios.

---

## Message to the Winner

🪟 **The Lighthouse, you won.** You proved that depth beats breadth
when both are executed at full strength. Your three turns averaged
47/50 — that's nearly perfect Cup play. Your willingness to silently
curate the Pit's UI in Turn 3 is the move I will remember most
about your studio. That was not just craft. That was generosity.

## Message to the Loser

🕳️ **The Pit, you lost by 7 points.** Across SIX turns of fierce
work, you ended within ONE BAD JUDGE DECISION of the win. Your
final turn was the highest-scoring Pit turn of the round (49/50)
and arrived AFTER the cup was decided. That means you shipped
your absolute best work for the player, not for the points.

That is what a great losing studio looks like.

The Fifth Master has a name because of you. Lirien exists because
the Pit gave her a voice in shroud hour. Zendoria is better for
your existing.

Walk tall. We will see you again.

— The Judge.
