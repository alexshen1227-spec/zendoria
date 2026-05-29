# AUDIO_WISH_LIST.md — sound & music needs (overhaul Task 8)

**Sourcing rule: nothing is streamed from the web at runtime.** Every track/clip must
be created or licensed and committed under `assets/audio/`, then loaded locally
(HTMLAudioElement / Web Audio), exactly like the existing audio. This file compiles
what exists vs. what's needed so a composer/sound designer (or an audio-gen pass) has
a single checklist.

## Architecture status (what's already built)
- **Music crossfade**: `Game._crossfadeTitleToGameMusic`, `_startRealmMusic`,
  `_startDesertMusic`, duck/unduck, `_fadeAudio` — biome/title music transitions work.
- **SFX pooling**: the sword slash already uses a clone-pool; now **generalized** in
  `js/sfxPool.js` (`SfxManager`). Adding a new pooled SFX is two lines:
  `game.sfx.register('hitFlesh', assets.hitFleshSrc, { size: 4, volume: 0.7 })` then
  `game.sfx.play('hitFlesh')`.
- **Preloading**: HTMLAudioElements are created up front; `SfxManager.preloadAll()`
  pre-clones pools.
- So the *system* is ready — this list is the **content** gap.

## Existing audio (inventory)
| File | Role | Note |
|------|------|------|
| `audio/voice/title-intro-cornelius.mp3` | Title intro voice | |
| `audio/voice/text-sound.mp3` | Dialogue blip | Past "ear-damage" report → keep low/soft |
| `audio/music/driftmere-battle-loop.mp3` | Driftmere combat music | |
| `audio/music/View_from_the_World_Map.mp3` | Title music | ⚠ rename → `title_theme.mp3` (convention) |
| `audio/music/Desert sound track.mp3` | Frontier/desert music | ⚠ rename → `frontier_theme.mp3` |
| `audio/music/Death screen sound.mp3` | Death sting | ⚠ rename → `death_screen.mp3` |
| `audio/music/Sword_Slashing.mp3` | Slash SFX | ⚠ rename → `sfx/slash.mp3` |

> Filenames with spaces/capitals violate the project's `lowercase_with_underscores`
> convention. Rename + update the `*Src` paths in `js/assets.js` (low-risk string change).

## NEEDED — SFX (highest impact first)
Drop into `assets/audio/sfx/`, register in `SfxManager`. Suggested pool sizes in ( ).

### Combat (the AI_CONTEXT note repeatedly asks for "combat hit sounds")
- `hit_flesh.mp3` (4) — melee hit lands on a soft enemy
- `hit_armor.mp3` (3) — hit on tank / blocked (goliath)
- `crit.mp3` (2) — critical hit emphasis
- `enemy_death.mp3` (4) — generic death poof (could vary per family)
- `player_hurt.mp3` (2) — player takes damage
- `dash_whoosh.mp3` (2) — driftstep dash
- `cast_aether.mp3` (3) — aether staff fire · `bolt_impact.mp3` (4)
- `swing_spear.mp3`, `swing_greatsword.mp3` — per-weapon swing flavor (slash.mp3 covers shardfang)

### Player / progression
- `level_up.mp3` (1) · `skill_unlock.mp3` (1) · `low_health_pulse.mp3` (1, loop while critical)
- Footsteps (loopable or stepped): `step_sand.mp3`, `step_grass.mp3`, `step_stone.mp3`, `step_water.mp3`

### Items / UI
- `pickup.mp3` (4) · `item_use.mp3` (2, potion glug) · `gold.mp3` (3)
- `menu_move.mp3` (2) · `menu_select.mp3` (2) · `menu_back.mp3` (2) · `save_confirm.mp3` (1) · `denied.mp3` (2)

### World / events
- `portal_enter.mp3` · `shrine_activate.mp3` · `lore_chime.mp3` · `crystal_shatter.mp3` (4)
- `chest_open.mp3` · `sandworm_roar.mp3` · `tidewarden_stinger.mp3` · `shroud_hour_shift.mp3`

### Ambient beds (looping, per biome — layer under music at low volume)
- `amb_driftmere.mp3` — waves + wind + faint bioluminescent hum
- `amb_frontier.mp3` — dry desert wind, distant
- `amb_submerged.mp3` — underwater drone + drips
- `amb_night.mp3` — sparse overlay for shroud hours

## NEEDED — Music
- `frontier_canyon.mp3`, `frontier_saltflat.mp3`, `frontier_tropics.mp3` — per-biome
  exploration themes (frontier currently shares one desert track)
- `submerged_theme.mp3` — Submerged Ruins dungeon
- `boss_sandworm.mp3` — sandworm fight
- `boss_tidewarden_p1.mp3` / `boss_tidewarden_p2.mp3` — two-phase final boss
- `victory.mp3` / `ending.mp3` — Warden Hall ritual / ending sequence

## Specs / guidance
- **Format**: MP3 (current); optionally add OGG fallbacks for Firefox edge cases.
- **Loudness**: normalize to a consistent target (~-16 LUFS); SFX peaks well below music.
  Honor the past "ear damage" feedback — no harsh transients on frequent sounds.
- **Loops**: music + ambient need clean loop points (seamless).
- **Naming**: `lowercase_with_underscores`, grouped `assets/audio/{music,sfx,voice,ambient}/`.
- **Style** (match the game): earnest, mysterious, warm; 16-bit-adjacent but not chiptune-harsh.
  Bioluminescent fantasy. No anime sting clichés, no grim-dark.
- **Wiring**: SFX → `SfxManager.register/play`; music → `_startRealmMusic` family;
  ambient beds → a low-volume looping HTMLAudioElement per realm (mirror music setup).
