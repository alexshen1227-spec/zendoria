# ANIMATION_NEEDS.md — sprites/animations the game's behaviors want next

The companion to `ITEM_PROMPTS.md` (item art) and `AUDIO_WISH_LIST.md` (sound):
animations a *shipped* behavior would use but doesn't have yet. Everything below is
**functional today with a fallback** — these are polish upgrades, not blockers.

## NPC walk-cycles  (for the new ambient NPC wandering)
Ambient NPCs now **wander** around their home (`js/npc.js` → `AmbientNpc._wander`),
but they only have **idle frames**, so while moving they currently *glide* (idle
sprite slides across the ground). `AmbientNpc` already tracks `facingLeft`, so the
art is the only missing piece.

**Needed:** a short **walk-cycle** per NPC family/variant.
- **Frame sizes** (match existing idle sheets): Elara-family variants **24×32**,
  Boatman-family variants **32×40**.
- **Cycle:** 4 frames is plenty (contact–passing–contact–passing), `frameDuration`
  ~0.16–0.20s while moving.
- **Directions:** minimum **left/right** (the code mirrors via `facingLeft`); ideal
  is 4-dir (down/left/right/up) like the player Driftwalker sheet.
- **Style:** transparent bg, nearest-neighbor, matches the generated NPC variants in
  `assets/sprites/npcs/generated/`.
- **NPC variants that wander** (from `js/world.js` npcSpawns): the ~11 ambient
  townsfolk per realm (e.g. Mira, Cornelius, Suri, Vael, Tamas, Halden, Kael …).
  A shared per-*family* walk sheet (one Elara-family, one Boatman-family) is enough;
  per-variant is nicer.

**Wiring when art arrives:** load the walk strips in `js/assets.js` alongside the
idle variants, give `AmbientNpc` a `walkFrames` set, and in `draw()` pick walk vs
idle by `this.moving` and flip horizontally when `this.facingLeft`. The wander logic,
collision, schedule, and facing are all already in place.

**Fallback today:** idle-frame glide (works, just not animated). NPCs correctly
avoid water/walls, pause for dialogue, and sleep at home at night.

## (Pre-existing, from AI_CONTEXT) Player directional sheet
`AI_CONTEXT_ZENDORIA.md.txt` already notes the player uses a side-view walk sheet
with up/down reusing body art. A true top-down 4-dir player sheet remains the
biggest single art upgrade. Not introduced by this work — listed here for one place.
