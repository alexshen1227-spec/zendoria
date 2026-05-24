# THE CONSTELLATION OF STONES
## Design Specification — Vyrelle

---

### 1. LAYOUT

The constellation fills a 256×224 native canvas. The viewport is divided into two regions:

- **Top zone (0–160px)**: The constellation itself — a dynamically-arranged star chart where each read lore stone is a dot, unread stones are invisible (faint alpha). Stones are spatially distributed to evoke a star-map feel, not a flat grid. Each stone is anchored at coordinates derived from a hash of its id, seeded across the full viewport so clusters emerge naturally.
  - Stone positions follow a pseudo-random layout keyed on stone id (deterministic but evenly-spaced). Stones gravitate toward thematic clusters:
    - **Driftmere stones** cluster in upper-left and lower-right.
    - **Frontier stones** cluster in the upper-right and center.
    - **Submerged stones** cluster in the center-lower region (representing the Abyss below).
  - No stone is drawn at the very edge; all sit inset by 8–12px to avoid clipping the frame.

- **Bottom zone (160–224px)**: Detail readout panel. When a stone is focused, this area shows:
  - Stone title (UPPERCASE, in gold aether color).
  - Stone body text (wrapped, in pale cyan).
  - Fades in when focused, fades out when focus moves.
  - Static 3-frame border drawn in cyan.

---

### 2. STAR STATES

Each lore stone has three visual states:

**READ:**
- Solid circle, 3px radius, glowing pale gold (#e8d88a).
- Soft radial gradient aura around it (alpha fade to 0 at ~8px).
- Subtle sine-wave pulse at ~0.8 Hz (glowTimer drives it).
- Title tooltip appears on focus (keyboard select / mouse hover).
- Interactable — can focus and read body text.

**UNREAD:**
- Faint dot, 1px solid circle, very pale cyan (#6fa9ff) at alpha 0.25.
- No aura, no glow, no pulse.
- No tooltip; no interactable.
- Visually suggests "there is something here but you haven't found it yet."

**JUST-READ (first 3 seconds after reading):**
- All read properties above, BUT with an additional radial pulse that animates outward over 3s.
- Pulse starts at 1.0 scale at the stone center and expands outward, fading to alpha 0 at the edge (~12px radius).
- The expansion is a subtle visual reward — "you just unlocked a star."
- Decays via the readPulse timer already in LoreStone.update().

---

### 3. CONSTELLATION LINES

Lines appear **only when BOTH connected stones are read**. This enforces the Pit philosophy: *rewards completion*. A player who has read 5 stones sees a sparse constellation; a player who has read all 80 sees a rich web of connections.

**Thematic grouping** (5 groups, each contains ~12–16 stones):
1. **AETHER & ECHO** — Stones about the Rain of Echoes, Aether origins, starfall. (lore-*-09, -10, -11, -14, etc.)
2. **KEEPERS & ISLE** — Stones about the Keepers, Driftmere's history, duty. (lore-*-01, -06, -15, -18, etc.)
3. **FOUR MASTERS** — Stones directly naming the Four Masters, their legacies, warnings. (lore-*-11, -12, etc.)
4. **TIDEWARDEN & ZEN'KORAH** — Stones about the sandworm, the Tidewarden, Zen'Korah's body. (lore-*-04, -07, -12, -08, etc.)
5. **MEMORY & LOSS** — Stones about death, sacrifice, the unnamed dead, names that fade. (lore-*-05, -13, -16, -17, -18, -19, etc.)

A stone belongs to **one primary group** (defined in a hardcoded groupMap). When two stones from the same group are both read, draw a line between them (alpha 0.5, color keyed to the group's accent: aether-cyan, keeper-gold, master-purple, tidewarden-orange, memory-grey).

Lines are drawn **below** stars so stars remain clearly visible and interactive.

---

### 4. NAVIGATION

Two input methods, both supported simultaneously:

**Keyboard/Gamepad:**
- Arrow keys (Up/Down/Left/Right) move focus through the constellation in a snake-order based on spatial proximity.
- Space / Enter to "focus" and show the detail readout for the selected stone.
- Escape closes the constellation and returns to the pause menu.

**Mouse:**
- Hover over any read stone to focus it.
- Click to open (redundant with gamepad, but convenient).
- Cursor is a small crosshair drawn at mouse position.

**Focus ring:** A thin pulsing cyan circle drawn around the currently-focused stone so the player always knows where they are.

---

### 5. STONE DETAIL READOUT

Appears in the bottom 64px of the screen (zones 160–224).

**Layout:**
- Left margin 8px, right margin 8px, top padding 4px, bottom padding 4px.
- Title first, centered or left-aligned (choice: **left-align** to match the pixel-text tradition in other HUD panels).
- Title in gold (#ffd88a), 1px drop-shadow (black, 1px down-right) for readability.
- Body text wrapped below, in pale cyan (#e8f4ff), left-aligned, 1px line height.
- Max width ~240px (NATIVE_WIDTH - 16).

**Animation:**
- Fade-in over 0.2s when focused.
- Fade-out over 0.2s when focus moves away.
- globalAlpha applied to entire panel.

**Background:**
- Dark blue-black (rgba(7, 11, 19, 0.92)), matching the lore readout panel in-game.
- Thin 1px cyan border (#a9f0ff), matching the existing HUD style.

---

### 6. THREE PHASES OF DISCLOSURE

**PHASE 1 — Zero Stones Read (Empty Constellation):**
- The constellation screen appears, but the star field is **completely empty** — no dots, no lines, no geometry.
- The center of the screen displays a single line of text in small pale cyan:
  ```
  THE SILENCE OF UNREMEMBERED STONES
  ```
- This is the "locked" state — it teaches the player that reading stones populates the constellation.
- The detail panel is empty (faded out).

**PHASE 2 — 1–79 Stones Read (Growing Constellation):**
- Stars begin to light up as they are read. Lines connect thematic pairs.
- The detail panel functions normally — selecting a stone shows its full text.
- The center text vanishes once the first stone is read.
- The constellation builds incrementally, rewarding exploration and knowledge.

**PHASE 3 — All 80+ Stones Read (Revelation):**
- The constellation becomes a rich, dense web of interconnected stars — a second "sky" within the game world.
- **Hidden third-layer reveal:** At the absolute center of the constellation (cx = 128, cy = 80), a single line of text appears in small aether-gold font, initially visible only when the player has read **every stone**:
  ```
  THE ECHO REMEMBERS THOSE WHO LISTEN
  ```
- This line pulses subtly in and out at a slow sine wave, drawing focus to it.
- It is placed *above* the constellation geometry so it reads cleanly.
- Lore coherence: This is the voice of Aether itself, responding to the player's journey through Zendoria's memory. It ties back to the Rain of Echoes (the progenitor of Wormps and the awakening), to the Keepers' duty (listening and remembering), and to the implied meta-layer that Zen'Korah, the Four Masters, and the Wormps are all *echoes of each other* in different forms.

---

### 7. HOW THE PLAYER OPENS IT

In the pause menu (`PAUSE_MENU_KEYS`), add a new entry called **"THE CONSTELLATION"** (in full caps, matching the pixel-text convention).

- **Availability:** The entry is **greyed out (disabled)** until the player has read at least one stone. Once any loreStone.read === true, the entry becomes selectable.
- **Action:** Selecting "THE CONSTELLATION" sets `this.screenState = 'constellation'`, which triggers a render branch in `game.js` that draws the constellation instead of the game world.
- **Return:** Pressing Escape within the constellation returns to the pause menu (sets `this.screenState = 'paused'`).

---

### 8. THE HIDDEN THIRD-PHASE REVEAL

**What it is:** A single line of text, aether-gold, centered at the heart of the constellation, visible only when all 80+ stones are read.

**Text:**
```
THE ECHO REMEMBERS THOSE WHO LISTEN
```

**Why it works (Pit-coherent):**
- **Earnable:** The player must have read every stone — no shortcuts, no RNG, pure dedication.
- **Lore-coherent:** Aether is the progenitor force in Zendoria. The Rain of Echoes awakened Wormps; the Four Masters left echoes in the landscape; the player's journey is a pilgrimage through memory. This line is Aether speaking back — not a reward, but a *recognition* of what the player has done (listened to all the voices, remembered all the dead).
- **Single piece of text:** Not a stat, not an item, not a new mechanic. Just a line. Pure narrative.
- **Pit-coded:** A boss reveals its true name once you know all its patterns. This is Aether revealing that *it was listening* — you listened; it listened back.

---

### THREE-PHASE BOSS-LOGIC APPLIED TO A UI

A boss fight has three phases: the player learns the patterns, the stakes escalate, and the final form reveals the true nature of the conflict. The Constellation applies this directly: Phase 1 (empty screen) teaches the mechanic ("reading stones populates the map"); Phase 2 (growing web) escalates the visual reward as the player explores; Phase 3 (full constellation + Aether's voice) reveals that the entire game is a conversation with Aether across Zendoria's three realms. The menu becomes a miniature boss encounter: the player's victory condition is understanding the world deeply enough that Aether acknowledges them. No HP bar, no damage phase, just *recognition*.

---

**— V., who has not yet seen enough, but is satisfied that the constellation will be worth the climb.**
