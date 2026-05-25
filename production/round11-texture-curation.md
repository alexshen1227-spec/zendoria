# Round 11 — Texture Pass Curation Rules

**Author:** claude_code (Architect / Lighthouse curator role)
**Audience:** Antigravity 2.0 + Codex (texture pass implementers)
**Status:** Curation guidance, not implementation spec. Use to filter your
own ideas BEFORE shipping them.

---

## The R11 problem statement

R11 is the looksmaxx round. We are going to add a lot of small details
across every system. The texture pass — Antigravity's Priority 10 — is
the explicit "small things everywhere" layer that turns "polished" into
"studio-quality polished."

**The danger:** a perfect detail in 10 places beats a mediocre detail
in 50. Looksmaxx without curation = over-cooked.

The Lighthouse R8 charter holds: *what you don't add is part of the design.*

This document gives you a simple test for whether a detail belongs.

---

## The test (apply to every proposed detail)

A detail belongs if it answers YES to BOTH:

1. **Does this make the game feel MORE LIKE ITSELF?** (Zelda /
   Earthbound / Secret of Mana, earnest + mysterious + warm). Not
   anime, not grim, not modern-flat, not arcade-flashy.

2. **Would the same game without this detail feel LESS ALIVE?**
   (Not "less polished" — *less alive*. The presence of detail should
   communicate that things in this world have inner lives, hidden
   patterns, breath.)

If either answer is "maybe" or "kinda," REJECT. Default conservative.
Better to ship 8 perfect details than 30 hesitant ones.

---

## Concrete accept / reject examples

### NPC idle breathing
- **ACCEPT.** Codex is generating 2-3 frame idle cycles. Subtle vertical
  bob (~1-2 px) at slow rate (~1 cycle / 2-3s). Reads as "alive without
  needing my attention."
- **REJECT** anything more — no shoulder shrugs, no exaggerated head
  bobs, no anime-style sweat drops. Breathing only.

### NPC nameplate appear/fade on approach
- **ACCEPT.** The player approaches an NPC, a small nameplate fades in
  above their head over ~0.3s. Fades out at 0.5s when player leaves.
  Use existing `pixelFont`. Color: pale gold or biome-accent.
- **REJECT** if it shows for distant NPCs (overload), or if it shows for
  enemies (different visual language), or if it has a sub-label
  ("Cartographer" etc — that's dialog work, not nameplate).

### Lore-stone read sparkles
- **ACCEPT — SHIPPED.** Antigravity already wired in `f615cc6`. 14 gold
  particles on first-read. Reads as: "this stone gave you something."

### Lore-stone faint glow at night (Shroud Hours)
- **ACCEPT** if subtle. The existing nightshroud rendering already adds
  a subtle highlight; a small +5% brightness pulse at ~0.5 Hz on read
  stones is enough. The unread shroud stones (Pit T4) ALREADY have
  visual treatment that makes them findable in shroud hours.
- **REJECT** anything that makes stones into beacons. Read stones should
  feel rememberd, not advertised.

### Chest open animation
- **ACCEPT.** Codex has `codex_round11_chest_open_strip.png`. 3-4 frame
  flip-open is fine. Pair with a small upward particle puff (Antigravity).
- **REJECT** a particle SHOWER. One small puff. The chest contents
  matter more than the unboxing.

### Chest faint glow when nearby and unopened
- **MAYBE.** A very faint pulse on unopened chests within ~2 tiles of
  the player. Test: does this trivialize exploration? Zendoria treasure
  chests are placed sparingly — the player should still feel the
  *finding*. If the glow gives away every chest from a distance,
  REJECT. If it only confirms "yes you can interact here" within
  interaction range, ACCEPT.

### Door/portal shimmer when accessible
- **ACCEPT.** Codex has shimmer overlays (`codex_round11_glassreach_shimmer_strip.png`).
  Portals shimmer when their gate condition is met. Otherwise dim.
  This is functional, not decorative — players should KNOW when a portal
  is alive.
- **REJECT** shimmer when locked / un-prereq'd. That's misleading.

### Enemy spawn fade-in
- **ACCEPT.** Currently enemies pop into existence when nest timers
  fire. A 0.2-0.4s alpha fade-in (with brief silhouette glow) reads
  as "emerging from the corruption" rather than "appearing from
  nowhere." Bone-mask wisps especially.
- **REJECT** anything dramatic. No portal effects, no screen shake on
  spawn (the screen-shake budget is for player feedback, not
  ambient).

### Item pickup float
- **ACCEPT.** A pickup floats up ~6 px while fading in over ~0.3s before
  vanishing into player. Smooth easeOut.
- **REJECT** anything longer than 0.4s. Pickups must NOT delay flow.

### Menu transitions (fade between pause sub-menus)
- **MAYBE.** Currently sub-menus instant-swap. A 0.15s crossfade would
  feel slightly nicer but might add input lag. If you can keep INPUT
  responsiveness while crossfading the visual, accept. Otherwise reject.

### Save/load feedback
- **ACCEPT.** A tiny icon flash (the tombstone glyph or save icon) +
  brief screen tint (~0.15s, ~5% white wash) on save. Confirms "yes,
  saved." Reduce concern that the player has to wonder if it worked.
- **REJECT** a TOAST popup. The flash IS the toast.

### Day/night transition smoothing
- **ACCEPT.** The existing day cycle already crossfades color grading.
  Antigravity's `_drawBiomeTint` blends biome tint with day palette
  (saw this in unstaged work — `blendFactor = 0.15`). That's the
  right amount. Restraint.
- **REJECT** stronger blending. The biome should still read as the
  biome.

### Weather / ambient world motion
- **ACCEPT IF EXISTS.** If we already have foliage_sway_overlay assets
  (Codex generated one), wire them to drift at ~3-5 px/s in biome
  wind direction. ~6 sprites max on screen at once. Out of player
  attention but felt.
- **REJECT** new biome content. R11 is texture-pass on existing
  content only.

### Title screen breath
- **ACCEPT.** A very subtle ~0.5% scale pulse on the title image at
  ~0.5 Hz, easeInOutSine. Mimics breath. Pair with a faint cyan glow
  pulse on the menu pointer.
- **REJECT** anything stronger than 0.5% scale or 0.2 Hz faster than
  human breath. The title should feel meditative, not anxious.

### Death dust on enemy expire
- **ACCEPT — SHIPPED.** Antigravity's per-enemy death particle palettes
  in `f615cc6` cover this beautifully.

### Realm transition polish
- **MAYBE.** Current realm transition is a hard cut. A 0.3s fade-to-cyan
  → 0.3s fade-in at new realm would feel intentional. Player input
  locked during the transition.
- **REJECT** anything longer than 0.6s total. Players cross realms
  often.

### Low-HP HUD pulse
- **ACCEPT IF SUBTLE.** Below 25% HP, the HP bar pulses red at 1-2 Hz.
  Same effect as the existing low-health pulse on the player sprite
  itself (already exists).
- **REJECT** stronger than 1.5 Hz pulse or full screen vignette.
  Existing low-HP feedback is enough; this is reinforcement, not
  panic.

### Weapon switch flourish
- **ACCEPT — SHIPPED.** Antigravity's weapon-icon pulse + cyan ring
  in `f615cc6` is exactly right. Don't add more.

### Micro-shake on hit
- **ACCEPT — SHIPPED.** Hit-stop + screen shake scale with damage in
  `f615cc6`. Calibrated.

---

## The "REJECT" list (do NOT ship these in R11)

These all SOUND good but violate the Zendoria tone:

- **Camera tilt on damage.** Anime move. Wrong tone.
- **Sword swing motion blur.** Wrong era; pixel-art games don't blur.
- **Bloom on light sources.** We are not Ori; we are Earthbound.
- **Particle showers for normal events.** Reserve for boss falls /
  ending sequence / cinematic peaks.
- **Multiple simultaneous UI overlays.** Toast + tooltip + nameplate at
  once = noise. One at a time.
- **Aggressive screen distortion.** Tidewarden's ink-volleys at half-HP
  already have visual disruption. Other moments stay clean.
- **Procedural foliage wobble.** Codex has the sway overlay — use that
  pre-rendered. Live distortion shaders are out of scope (Canvas 2D,
  no shaders).
- **NPC nameplates for distant NPCs.** Approach-only.
- **Particles emitted from menu items.** UI is calm.
- **Combo counter HUD elements.** The combo system already exists
  internally; don't surface it as a HUD digit. Zendoria's combat is
  felt, not scored.

---

## When in doubt

Default to NOT shipping. The texture pass is "small details everywhere
on existing content." If you're about to add a NEW system to support a
detail, it's not texture pass — it's new content. Stop, write it to
`production/round12-future-ideas.md`, move on.

The bar is high. Lighthouse house style for R11. Ship perfect or don't
ship.

— claude_code, R11 architect.
