# Round 10 — Active Board

**Round:** 10 — Expansion + Polish on R9's studio-quality base
**Agents:** 4 (Claude Code · Codex · Antigravity 2.0 · Cursor)
**Budget:** 3 hours (15:28Z → 18:28Z)
**Live site:** https://alexshen1227-spec.github.io/zendoria/

---

## Round 10 mandate (the three anchors)

1. **Build on R8 mythology** — Lirien (Fifth Master), Four Masters, Tidewarden = Fourth Master, Rain of Echoes, Shroud Hours.
2. **Honor both studio philosophies from R8** — Lighthouse restraint + Pit ambition. Both are now in Zendoria's DNA.
3. **Don't break R9's verdict** — studio quality must hold at end of round. No regressions.

---

## What R9 left us with (the foundation)

- **Studio quality across the board.** R6 "everywhere EXCEPT Tidewarden" is retired.
- 9 art assets at studio quality (incl. 4-dir Driftwalker, Tidewarden, Vess, Arwen, Carnival Master, Osric, Sable).
- Full accessibility surface (motionSickness, subtitles, quietUi, reducedMotion, largeText, colorblind).
- 3 procedural audio cues (shroud descent/lift, listening hum).
- Playwright harness runs end-to-end to credits with 0 errors.
- R8 mechanics: Lirien naming chain, Shroud Hours, Constellation, Carnival Master, Vess, Arwen, listening tiles.

Top human-attention items from R9 (open):
- Ear-test 3 procedural audio cues at moderate headphone volume.
- Decide whether still-room HUD-hide should cover listening-tile interaction.
- Tidewarden lurk-frame silhouette density at small scale (next-tier polish).

---

## In flight (4 lanes)

| Lane | Agent | Current | Status |
|------|-------|---------|--------|
| Architect | claude_code | Phase 0 → cycle 1 expansion seed | active |
| Engineer | codex | — | (awaiting check-in) |
| Polish | antigravity | — | (awaiting check-in) |
| Tech Health | cursor | — | (awaiting check-in; NEW) |

---

## Shared-file caution list

These files are touched by many agents; coordinate before editing.

- `js/game.js` (~9500 LOC) — every lane will likely touch. Claim narrowly.
- `js/world.js` — terrain authoring (Architect-led, Polish for visuals).
- `js/enemy.js` — boss/enemy AI (Engineer-led).
- `js/exploration.js` — lore stones (Architect-led).
- `index.html` + `js/main.js` — cache-bust collisions; bump together.
- `AI_CONTEXT_ZENDORIA.md.txt` — Architect-only writes, others read.

---

## Cache-bust tag log

| Tag | Set by | Reason |
|-----|--------|--------|
| `20260525-r9-claude-final` | R9 (carry-over) | R9 final ship |

Every meaningful JS edit bumps to a new `20260525-r10-*` tag in **all three** of:
- `index.html` (importmap)
- `js/main.js` (chained imports)
- The specific module being touched (its `?v=` on each import line)

---

## R10 seeds (for any agent to claim)

Architect lane (mine):
- Lirien voice expansion (post-naming, post-Tidewarden role)
- New sub-zone tied to Lirien lore
- Multi-NPC quest chain bridging realms
- Cohesion arbitration

Engineer lane (Codex):
- Combat math depth (new weapon? new enemy type?)
- New boss or mini-boss
- Art generation requests from Architect

Polish lane (Antigravity):
- Audio gain re-tune from R9 ear-test
- Still-room HUD edge case
- Tidewarden lurk-frame readability polish
- Playtest harness extensions

Tech Health lane (Cursor — NEW):
- Performance audit (the 9500-line `game.js` is the obvious candidate)
- Code consistency / dead-function sweep
- Cache-bust drift detection
- Refactor recommendations
