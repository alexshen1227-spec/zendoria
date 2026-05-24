# Listening Room UX Design
## A Study in Restraint

The Listening room is a threshold space between action and introspection. Its UX must vanish into the moment — no golden stars, no progress meters, no celebration. The player simply stops, listens, and moves on, changed by the quiet.

---

## 1. Listening Tile Visual States

The tile itself should feel like a resonant surface, not a button. Canvas primitives: concentric circles and a central focus point.

**At Rest:** 
- A subtle double-circle (radii 10 and 14 px) in `rgba(142, 220, 236, 0.15)` centered on the tile, drawn every frame. No sparkle, no float. Just a faint echo of the stone beneath.

**Player Nearby (not standing on):** 
- The outer circle pulses gently: `rgba(142, 220, 236, sin(gameTime * 2.2) * 0.1 + 0.15)`. The inner circle holds steady. The tile *breathes*.

**Player Standing On:** 
- Both circles brighten to `rgba(142, 220, 236, 0.35)`. The breathing continues. A single small dot (radius 1.5 px) appears at the center in `#8effec`, unmoving. The tile is *ready*.

**Player Holding E (filling, ~1.5s):** 
- The inner circle now animates: a thin arc grows clockwise from 12 o'clock, tracing 360° over 1.5 seconds. Arc stroke: `#ffd88a`, width 1 px. The outer circles fade to `rgba(142, 220, 236, 0.2)`. The arc is the only motion — drawing the eye inward toward the held key.

**After Memory Heard:** 
- The circles vanish. In their place: a single, stationary dot at the tile center, `rgba(142, 220, 236, 0.1)`. No pulse, no animation. The tile has been *touched* and now keeps silence.

---

## 2. Listening Prompt

**Text:** `E: LISTEN` — smaller and quieter than `E: TALK`. 

**Trigger:** Shows only when the player is standing directly on the tile AND no dialog is open. Prompt does not appear while holding E (during the fill).

**Position & Style:** 
- Same location as other interact prompts (bottom-center), but uses a dimmer palette: `rgba(7, 11, 19, 0.65)` for the box (vs. the normal 0.78 pulse), and the border color drops to `rgba(142, 220, 236, 0.25)` (vs. the normal 0.4-0.8 pulse). 
- No pulsing at all on the Listening prompt — it should feel static, contemplative. Text color: `#8effec`.
- This design keeps the prompt system consistent while making the Listening tiles *quieter* than other interactables.

---

## 3. Hold-to-Fill Interaction

**Duration:** Exactly 1.5 seconds of held E.

**Visual feedback:** The arc described above (inner circle, clockwise from 12 o'clock, growing to 360° in 1.5s). The arc is the whole conversation — no ring, no progress bar, no percentage.

**Metaphor:** Think of the arc as *gathering light* into the tile. It's not a progress meter; it's a physical act of collection. The Lighthouse beam rotates and settles.

**Early release:** 
- If the player releases E before 1.5s, the arc immediately vanishes and the tile returns to the "Player Standing On" state (circles visible, no arc). No penalty, no sound. The player can try again.

**Walking off tile during hold:**
- If the player steps off the tile while holding E, the arc stays *frozen* at its current progress for 0.3 seconds, then fades over 0.4 seconds. This gives feedback that the action cancelled without harshness. The tile returns to "At Rest" state.

---

## 4. The Memory Dialog Itself

**When it plays:**
- The dialog overlays the world normally (dim backdrop, parchment box at bottom). **BUT:** the typewriter speed is **slower** — instead of the normal ~1.8s per line, use ~2.4s per line. The player is hearing, not reading quickly.

**Box style:** Same parchment as normal dialog (the existing visual). No special color, no gold frame variation.

**Music:** Fade in a soft, sustained ambient tone (3-second fade-in) when the memory starts. Fade out over 2 seconds when it ends. If no ambient track exists yet, the silence is acceptable (the memory's own quiet is enough).

**Player pose:** The player sprite does not change posture — they stand in place during the memory. No sitting, no kneeling. They are simply *present*.

**Text:** All caps, as usual. Single-sentence memories are preferred (keeps the moment compact). If multiple sentences, separate them clearly with `—` or line breaks to preserve breathing room.

**No "continue" indicator:** Remove the blinking `[E]` prompt while a memory is playing. Players know they can press E to advance. The absence of UI is the signal that this moment is protected.

---

## 5. The 3rd Memory Moment (CRITICAL)

**The Recognition flag must NOT be announced.** No toast, no popup, no HUD flash, no ACHIEVEMENT banner.

**What happens instead:**

1. The 3rd memory dialog finishes as normal (typewriter, then waits for E).
2. Player presses E. Dialog closes.
3. For exactly 2.8 seconds, the **HUD goes completely silent** (no change to bars, no region label, no objective text flashing). The entire 40-pixel band at the top dims slightly: `rgba(7, 11, 19, 0.3)` fills the HUD area over 0.4s, then holds. Text on the HUD remains visible but muted in color (`#a9a098` instead of the normal bright yellows and teals).

4. During this 2.8-second period, the world continues to animate normally (day/night cycle, NPCs bobbing, etc.), but the player cannot move, attack, or interact. The game is not paused — it's *holding its breath*.

5. After 2.8 seconds, the dim overlay fades over 0.6s and HUD returns to normal. Input and gameplay resume. The Recognition flag is now internally set, but the player will not know it. They simply felt a moment of profound quiet.

**Why this design:** 
- The player knows something shifted because the HUD changed — the only UI language available.
- No external celebration (no popup) respects the introspective tone.
- The dimming is **felt**, not **announced**.
- It doubles as an accessibility feature: players who rely on the HUD to navigate time will notice the pause without needing a modal dialog.

---

## 6. Threshold Lore Stone

**No UX change from a normal lore stone.** The stone at the threshold is read on overlap (no `E` required), displays its text in the normal dialog box, and updates its internal `read` flag. 

For the integrator: Create a LoreStone definition with `onOverlapRead: true` or handle the read logic in the World's overlap-detection loop — whichever fits the existing codebase. The stone itself draws as normal (aura, stele, rune marks, no special visual treatment).

---

## Things I Considered and Rejected

1. **A Glowing Circle Underneath the Player While Holding E** — Rejected because it adds visual noise to an already introspective moment. The arc *is* the feedback; the world around the player should stay quiet.

2. **A "3rd Memory" Visual (e.g., a gold star appears above the tile after the 3rd memory)** — Rejected because it invites the player to "collect" the moment, turning a threshold into a trophy. The Lighthouse believes memories are *passed through*, not *kept*.

3. **Playing a One-Time Chime or Fanfare When the 3rd Memory Completes** — Rejected because audio celebration contradicts the silent moment we've carefully designed. The absence of sound *is* the announcement.

4. **Requiring the Player to Hold E for Exactly 1.5s and Punishing Early Release (e.g., "TOO FAST" text)** — Rejected because it shifts the moment from introspection to *performance*. The arc is visual feedback, not a judgment.

---

The Listening room is a gift to the player's attention. Every design choice here says: *we believe you know how to be quiet with us.*

— Ephren
