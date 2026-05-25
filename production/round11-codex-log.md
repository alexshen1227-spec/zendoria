# Round 11 Codex Log

**Agent:** codex  
**Lane:** Animation + Art Generator  
**Started:** 2026-05-25T16:57:56Z  
**Claim:** NPC idle frames, particle/effect sheets, small visual-treatment assets only.

## Phase 0

- 2026-05-25T16:57:56Z: Read required R11 state, STOP_AT, heartbeat, and git log. `production/KILL` absent. Stop time is `2026-05-25T18:28:01Z`.
- Active shared-code caution: Antigravity owns `js/game.js`, `js/player.js`, `js/enemy.js`, `js/world.js`, `js/camera.js`, and `js/assets.js` until `2026-05-25T17:57:00Z`; Codex will avoid those unless released.

## Running Asset Log

Entries append with source path, runtime path, dimensions, frame count, corner alphas, and depicted motion/effect.

### Batch 1 - NPC idle + particles + telegraphs

- Source: `assets/reference/provided_pixel_art/codex_round11_particle_fx_source.png`; processed alpha: `tmp/round11/particle_fx_alpha.png` via `remove_chroma_key.py --auto-key border --soft-matte --despill`.
- Source: `assets/reference/provided_pixel_art/codex_round11_weapon_trails_source.png`; processed alpha: `tmp/round11/weapon_trails_alpha_nodespill.png` via `remove_chroma_key.py --auto-key border --soft-matte`.
- Source: `assets/reference/provided_pixel_art/codex_round11_npc_idle_source.png`; processed alpha: `tmp/round11/npc_idle_alpha.png` via `remove_chroma_key.py --auto-key border --soft-matte --despill`.
- `assets/sprites/npcs/elara_idle_strip.png` - 96x32, 4 frames, corner alphas `[0, 0, 0, 0]`; existing Elara identity extended into a slower subtle breathe/sway/blink loop. Already loaded by current code.
- `assets/sprites/npcs/generated/vess-quiet-keeper_idle_strip.png` - 96x40, 3 frames, corner alphas `[0, 0, 0, 0]`; Vess subtle shoulder breath + sway frame from the R9 portrait.
- `assets/sprites/npcs/generated/arwen-cartographer_idle_strip.png` - 96x40, 3 frames, corner alphas `[0, 0, 0, 0]`; Arwen subtle breath + cloak sway from the R9 portrait.
- `assets/sprites/npcs/generated/osric-pearl-keeper_idle_strip.png` - 96x40, 3 frames, corner alphas `[0, 0, 0, 0]`; optional Lirien-adjacent / submerged NPC idle strip.
- `assets/sprites/npcs/generated/sable-coral-warden_idle_strip.png` - 96x40, 3 frames, corner alphas `[0, 0, 0, 0]`; optional submerged NPC idle strip.
- `assets/sprites/particles/codex_round11_lore_sparkle_strip.png` - 192x32, 6 frames, corner alphas `[0, 0, 0, 0]`; golden lore-stone read burst.
- `assets/sprites/particles/codex_round11_shroud_wisp_dissipate_strip.png` - 256x32, 8 frames, corner alphas `[0, 0, 0, 0]`; teal/lavender wisp death dissipation.
- `assets/sprites/particles/codex_round11_bone_shard_burst_strip.png` - 256x32, 8 frames, corner alphas `[0, 0, 0, 0]`; bone shard / Wormp death burst.
- `assets/sprites/particles/codex_round11_death_dust_strip.png` - 64x16, 4 frames, corner alphas `[0, 0, 0, 0]`; tiny settling dust.
- `assets/sprites/particles/codex_round11_driftmere_biolume_motes_strip.png` - 96x16, 6 frames, corner alphas `[0, 0, 0, 0]`; Driftmere ambient motes.
- `assets/sprites/particles/codex_round11_frontier_dust_motes_strip.png` - 96x16, 6 frames, corner alphas `[0, 0, 0, 0]`; Frontier dust drifts.
- `assets/sprites/particles/codex_round11_submerged_caustic_motes_strip.png` - 96x16, 6 frames, corner alphas `[0, 0, 0, 0]`; submerged caustic flecks.
- `assets/sprites/particles/codex_round11_sunken_coral_motes_strip.png` - 96x16, 6 frames, corner alphas `[0, 0, 0, 0]`; Sunken Tropics coral motes.
- `assets/sprites/particles/codex_round11_aether_staff_motes_strip.png` - 192x32, 6 frames, corner alphas `[0, 0, 0, 0]`; Aether Staff projectile motes.
- `assets/sprites/particles/codex_round11_pickup_glow_strip.png` - 96x16, 6 frames, corner alphas `[0, 0, 0, 0]`; item pickup glow pulse.
- `assets/sprites/particles/codex_round11_save_flash_icon_strip.png` - 32x16, 2 frames, corner alphas `[0, 0, 0, 0]`; save confirmation flash.
- `assets/sprites/effects/codex_round11_shardfang_trail_strip.png` - 288x48, 6 frames, corner alphas `[0, 0, 0, 0]`; Shardfang slash glow.
- `assets/sprites/effects/codex_round11_amberwake_thrust_flare_strip.png` - 288x32, 6 frames, corner alphas `[0, 0, 0, 0]`; Amberwake Spear thrust flare.
- `assets/sprites/effects/codex_round11_void_greatsword_sweep_strip.png` - 288x48, 6 frames, corner alphas `[0, 0, 0, 0]`; restrained void sweep.
- `assets/sprites/effects/codex_round11_echo_shardfang_resonance_strip.png` - 288x48, 6 frames, corner alphas `[0, 0, 0, 0]`; Echo Shardfang resonance trail.
- `assets/sprites/effects/codex_round11_tidewarden_p1_windup_strip.png` - 192x56, 4 frames, corner alphas `[0, 0, 0, 0]`; Tidewarden phase-1 tentacle gather.
- `assets/sprites/effects/codex_round11_tidewarden_volley_windup_strip.png` - 192x56, 4 frames, corner alphas `[0, 0, 0, 0]`; Tidewarden ink-volley swirl.
- `assets/sprites/effects/codex_round11_tidewarden_awakening_strip.png` - 192x56, 4 frames, corner alphas `[0, 0, 0, 0]`; shield burst into emergence.
- `assets/sprites/effects/codex_round11_sandworm_tail_whip_windup_strip.png` - 256x48, 4 frames, corner alphas `[0, 0, 0, 0]`; Sandworm tail recoil.
- `assets/sprites/environment/codex_round11_chest_open_strip.png` - 192x40, 4 frames, corner alphas `[0, 0, 0, 0]`; closed to open chest glow.
- `assets/sprites/environment/codex_round11_lore_stone_glow_strip.png` - 64x16, 4 frames, corner alphas `[0, 0, 0, 0]`; lore-stone pulse.
- `assets/sprites/environment/codex_round11_driftmere_water_flow_strip.png` - 48x16, 3 frames, corner alphas `[0, 0, 0, 0]`; Driftmere water overlay loop.
- `assets/sprites/environment/codex_round11_sunken_water_flow_strip.png` - 48x16, 3 frames, corner alphas `[0, 0, 0, 0]`; Sunken water overlay loop.
- `assets/sprites/environment/codex_round11_foliage_sway_overlay_strip.png` - 32x16, 2 frames, corner alphas `[0, 0, 0, 0]`; foliage sway overlay.
- `assets/sprites/environment/codex_round11_glassreach_shimmer_strip.png` - 48x16, 3 frames, corner alphas `[0, 0, 0, 0]`; reflective shimmer overlay.
- `assets/sprites/environment/codex_round11_cinderwaste_heat_shimmer_strip.png` - 48x16, 3 frames, corner alphas `[0, 0, 0, 0]`; heat shimmer overlay.

**Integration note:** `assets.js` is under Antigravity's active claim until `2026-05-25T18:07:00Z`. Elara is wired by asset replacement. Vess/Arwen/Osric/Sable idle strips are ready for a later strip-aware generated-NPC loader path or for Antigravity wiring.
