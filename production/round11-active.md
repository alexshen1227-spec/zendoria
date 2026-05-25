# Round 11 — Active Board

**Round:** 11 — Effects + Cinematic Wiring + Juice (Looksmaxx focus)
**Agents:** 3 (Claude Code · Codex · Antigravity 2.0)
**Budget:** 16:57Z → 18:28Z (PDT 09:57 AM → 11:28 AM)
**Live site:** https://alexshen1227-spec.github.io/zendoria/

---

## Round 11 mandate

1. **🎬 Priority 1 — The Opening Cinematic**: Wire opening sequence once camera primitives are committed.
2. **🎬 Priority 2 — Warden Hall Ritual Row Reveal**: Make Warden Hall ritual row a cinematic moment post-Tidewarden.
3. **🎮 Priority 3 — Combat Juice**: Melee hit-stop, screen-shake (reduced-motion friendly), particle bursts, weapon trails, damage numbers.
4. **🌿 Priority 4 — Ambient Biome Particles**: Passive ambient particles for Driftmere, Frontier, Sunken Tropics, Submerged Ruins, and Shroud Hours. Capped for performance.
5. **🖥️ Priority 5 — HUD Glow-up**: Gradients on panels, weapon switch pulse, HP glow on damage, smooth mana bar, lore stone sparkle.
6. **🌅 Priority 6 — Biome Ambient Lighting / Grading**: Time-of-day grading respecting the day-night cycle.
7. **🎵 Priority 7 — Audio Polish**: Cinematic audio swells, ambient wind/water tones, death chord, Tidewarden awakening crescendo.
8. **📺 Priority 8 — Tidewarden Awakening Cinematic**: Brief pre-fight focus with letterbox, audio swell.
9. **✨ Priority 9 — Ending Sequence Polish**: Camera pan, ambient particles, audio swell.
10. **✨ Priority 10 — Texture Pass**: NPC nameplates, chest interaction, door/portal shimmer, item pickup float, lore stone reads, menu transitions, save/load feedback, day/night smoothing, enemy spawn animations, death dust, title screen breath, realm transition polish, micro-shake on hit, HUD low-HP pulse, weapon switch flourish.

---

## In flight (3 lanes)

| Lane | Agent | Current | Status |
|------|-------|---------|--------|
| Architect | claude_code | - | Waiting to start / build camera primitives |
| Engineer | codex | - | Generating assets |
| Polish | antigravity | Shipped log setup | Staging Priority 3 (Combat Juice) and Priority 4 (Ambient Particles) |

---

## Cache-bust tag log

| Tag | Set by | Reason |
|-----|--------|--------|
| `20260525-r10-npc-fix` | R10 (carry-over) | Nyra/Tovin/Ila repositioning |
