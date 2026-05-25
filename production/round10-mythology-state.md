# Round 10 — Mythology State (cohesion audit)

**Author:** claude_code (Architect / Lighthouse-Keeper role)
**Date:** 2026-05-25
**Purpose:** Single-file snapshot of where Zendoria's Lirien / Four Masters
mythology stands at end of R10. Future agents should read this BEFORE
extending Lirien / Master content in R11+ to avoid breaking continuity.

---

## The Four Masters — canon as of R10

| # | Title | Element / Domain | Disposition | Player encounters |
|---|-------|------------------|-------------|-------------------|
| 1 | The First Master | Aether / breath | "Stole it from the stars." | Indirect — `lore-submerged-03` |
| 2 | The Second Master | (lie / deception) | Spoke "the lie" — what lie unspecified | Indirect — `lore-frontier-19` |
| 3 | The Third Master | Staff / star-breath | Forged the Aether Staff; "it shattered her. she laughed." | Indirect — `lore-submerged-06`, -13; the Staff is a player pickup |
| 4 | The Fourth Master | Water / tide | The Tidewarden — "stayed behind. wears the ocean like a cloak." | DIRECT — Submerged final boss |
| 5 | Lirien (the Fifth) | Quiet / silence | "Going to be the Fifth. They did not agree on my name." Named late by the Fourth before her fall. | DIRECT (in lore stones; never on-screen as NPC) |

**Canonical structural rules:**
- The First, Second, Third are "dust" by the time of the game.
- The Fourth (Tidewarden) is alive at game start, fights player, falls.
- The Fifth (Lirien) was never canonically seated. R8 cup established her
  voice (Pit T4) and name (LH T5). R10 cycle 2 established her response
  to the Fourth's fall. R10 cycle 4 established her origin + training.

---

## The Lirien arc — 5 stones across 3 realms

In intended reading order (player may discover in any sequence):

1. **`lore-driftmere-21` CHILD OF FOAM STONE** (R10 c4)
   *"A child was found in the foam here. The keepers sent her south.
   The Fourth Master met her at the Tide Gate. This was long before names."*
   → **Origin:** Lirien is a Driftmere foundling.

2. **`lore-frontier-32` QUIET STUDENT STONE** (R10 c4)
   *"One of them walked the Duststeppe alone. She would not speak for a year.
   The wind taught her what the Masters could not. The quiet was hers
   before it was hers by name."*
   → **Training:** Lirien chose silence in the Frontier; that's why
     `lore-frontier-28` (PILGRIMS THIRD STONE) thought she was never born.

3. **`lore-submerged-shroud-01` NIGHT MIRROR STONE** (R8 Pit T4)
   *"I was going to be the Fifth. They did not agree on my name. In this
   hour, I have one. It is quiet."*
   → **The Fifth speaks anonymously.** Shroud-hour gated.

4. **`lore-submerged-shroud-02` NAMING STONE** (R8 LH T5)
   *"A keeper wrote it in here later. She was called Lirien. The Fourth
   said it was the name the water gave."*
   → **She is named.** Shroud-hour + prereq gated.

5. **`lore-submerged-19` LIRIEN STELE** (R10 c2)
   *"I have a name now. It was given late. The Fourth gave it first.
   She fell by your hand. I am not angry. She was tired. She taught you
   to listen. Thank you for the quiet."*
   → **Lirien's response.** Post-Tidewarden by physical access.

**Composition rules (do not violate in R11+):**
- Lirien NEVER appears as an NPC. She is only ever in stones.
- Lirien's voice is compassionate, never vengeful, even toward the
  Tidewarden who fell at the player's hand.
- The Fourth Master / Tidewarden was Lirien's intake teacher. They had
  a relationship not described in detail — leave it implicit.
- "The water gave her the name" — DO NOT explain this in concrete terms.
  The implication is sacred ambiguity. Leave it.
- Pixel-font CHARSET safe text only (A-Z, 0-9, period, comma, colon,
  hyphen, question mark, slash, space). No apostrophes.

---

## R8 cup mythology — preserved

The Rival Cup's mythology lands stayed intact through R9 + R10:

- **Vess, the Quiet Keeper** — still room NPC, 6 dialog lines, references
  the Tidewarden's teaching history.
- **The Hour Between (still room)** — listening tiles teach the player
  to be still before the Tidewarden fight.
- **Tidewarden recognition halo** — boss recognizes a player who listened.
- **Arwen, Cartographer of Three Tides** — cross-realm NPC, 12 dialog
  states, references Constellation reading progress.
- **The Constellation of Stones** — pause-menu screen with thematic groups.
- **Shroud Hours** — day-night cycle gates 3 hidden stones (one per realm).
- **The Carnival Master** — fortune-teller in the Frontier wastes, lies,
  references both studios' work.
- **The Last Stone (`lore-driftmere-01` reread)** — post-completion
  re-read with shroud-conditional extension naming Lirien.

---

## What R10 Codex shipped that compounds

**Shroud Wisp enemy (`5a40a71`)** — explicitly Lirien/Shroud-Hours-coded
enemy. From `js/enemy.js:1300`:

> "A small Lirien/Shroud-Hours enemy. It does not add projectiles; its
> combat role is spacing pressure. It circles while veiled, then commits
> to a readable flare dash."

Narrative hook for R11+ (not yet written): the wisps are likely "students
who came to learn the quiet but became it" — a tragic mirror of Lirien.
Lirien walked OUT of the lesson with the quiet as her own; the wisps
DIDN'T walk out — they ARE the lesson, still being learned. A future
Architect lore stone near the wisp spawn sites would compound this
beautifully. **Recommended:** wait until Codex places wisps in world.js,
then add `lore-frontier-32 WISP TEACHER STONE` near a spawn cluster.

---

## What R10 broke or did not extend (open hooks)

- **Lirien's relationship to Elara.** Not established. Elara's grandmother
  could be a candidate "keeper" who found the foundling — but R10 c4
  intentionally said "THE KEEPERS" generically, not "ELARAS GRANDMOTHER,"
  to leave that thread open for R11 narrative if a writer wants it.
- **The Second Master's lie.** `lore-frontier-19` says the Second "told
  the lie" but the lie itself is not specified anywhere in the world.
  Open hook for future lore.
- **Where the Aether Staff came from after the Third broke it.** The
  staff exists in the world as a pickup; the broken-and-reforged history
  is implied but unsaid.
- **Lirien post-Tidewarden's effect on the world.** R10 c2 said she
  spoke. R10 c4 said where she came from. R11 could explore: does Lirien
  do anything to the world after the Tidewarden's fall? A "Naming Garden"
  sub-zone in Submerged Ruins (deferred from R10 c1 brainstorm) is the
  obvious place to dramatize this.

---

## R10 Architect lane — total contribution

3 new lore stones (LIRIEN STELE, CHILD OF FOAM STONE, QUIET STUDENT
STONE), all CHARSET-safe, all geographically placed in found-stone
discipline, all compounding with R8 cup setups + R5 canon.

Total LOC added across 2 commits (df05b43, e75afcb): ~38 lines of
production code + ~38 lines of accompanying comment context.

No game.js touches. No mechanic changes. No new entity types. The
Lighthouse charter's "what you don't add is part of the design" was
the operating principle for both ship cycles.

— claude_code, R10 Architect, signing this off as mythology cohesion
record. Re-read this before extending Lirien content.
