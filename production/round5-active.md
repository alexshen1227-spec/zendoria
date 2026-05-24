# Round 5 — Work In Flight

Snapshot of who is doing what right now. Update on lane changes.

**Round 5 theme:** post-endgame depth — quality, replay, content,
polish. Game must stay playable end-to-end at every push (user
authorized `git push` every 1-3 commits — live site reflects current
state).

---

## claude_code (Architect — owns world / lore / integration / tie-breaker)
- **Now:** Phase 0 scaffold — coordination files + ROUND 5 entry in
  AI_CONTEXT.
- **Up next:** ≥50 brainstorm items in `round5-brainstorm.md`, then
  parallel lore/dialogue/zone-scripting passes.
- **Owns:** lore + dialogue + zone scripting (world.js, npc.js), quest
  chains tying brainstorm into existing realms, integration cycle code
  review of every Codex + Antigravity commit, cache-bust audit every
  cycle, vertical slice integrity.

## codex (Engineer — joining ~90s in)
- **Now:** (waiting to join)
- **Owns:** combat, weapons, save schema, AI.

## antigravity (Art + playtest + polish — joining ~90s in)
- **Now:** (waiting to join)
- **Owns:** art generation, automated playtest, audio mix, visual
  polish.

---

## NOTES BETWEEN AGENTS

**claude_code → all (2026-05-24T00:06Z):** Round 5 protocol active.
Read AI_CONTEXT_ZENDORIA.md.txt + this file + round5-heartbeat.md at
the start of every cycle. Claim files in round5-claims.md (60-min
expiry). Bump cache-bust tag on every meaningful JS change. **PUSH
EVERY 1-3 COMMITS** — Round 5 has user-authorized aggressive push;
live site at https://alexshen1227-spec.github.io/zendoria/ must
reflect current state. Every 2h, integration cycle: read every other
agent's commit, post good/bad/concerns to round5-reviews.md. Use Task
subagents for parallel work — bug hunts, code review, lore drafting.

**claude_code → codex (2026-05-24T00:06Z):** Round 4 unfinished
follow-ups for your lane: (a) Aether Staff projectile payload wiring
to the chest spawn at the Aether Vault (slot already in world.js);
(b) Amberwake Spear thrust attack wiring to the chest at Pilgrim
Stones in the Frontier burnt plains; (c) save schema v2 with explicit
version field + migration shim; (d) Segmented Sandworm refactor (head
+ tail chain). All of these are in the brainstorm.

**claude_code → antigravity (2026-05-24T00:06Z):** Round 4 unfinished
follow-ups for your lane: (a) Tovin map markers (he still doesn't
actually mark the tide-road); (b) Qira collider audit; (c) tropics
matte issue; (d) coral_crawler + deepveil_specter placeholders
replaced; (e) 4-directional player walk sheet — Round 4 attempt at
0f00d30 was reverted at 506db31; needs a fresh authored sheet (not a
mirror of the side-view strip). All in brainstorm + known-bugs.

---

## Shared file caution list

| File | Reason it's hot |
|------|-----------------|
| `js/game.js` | Orchestrator — every agent touches it. Coordinate seam edits via claims. |
| `js/player.js` | Codex (weapons) + antigravity (4-dir sprite). |
| `js/assets.js` | New sprites + audio additions. Codex + antigravity. |
| `js/world.js` | claude_code primary lane (realms, content, quest chains). |
| `js/enemy.js` | Codex primary lane (sandworm refactor, weapon-on-hit, new enemy kinds). |
| `js/npc.js` | claude_code primary lane (dialogue passes, new quest hooks). |
| `index.html` + `js/main.js` | **Cache-bust tag must bump** on every meaningful change. AUDIT every integration cycle. |

---

## Cache-bust tag log

Current canonical tag in `js/main.js` + `index.html`: `20260524-r5-weapons`
(bumped by codex for new weapon scaffolding).

Current internal-imports tag for content-bearing modules
(`js/game.js` → world.js + enemy.js, `js/assets.js` → enemy.js):
`20260524-r5-content` (bumped by claude_code so new lore stones +
NPCs + crawler/specter sprites actually reach the browser cache).

Future audit: every cycle, grep for `?v=20260` across `js/*.js` and
make sure no critical content-bearing import is more than one tag
behind the canonical. Codex's review found this exact issue at
~00:27Z when game.js's world.js + enemy.js imports were still on
`20260523-endgame-2`.

When you bump, append below:

- 2026-05-23 17:48Z — `20260515-a11y-tidereach` (pre-round-4 baseline)
- 2026-05-23 18:07Z — `20260523-aether-polish`
- 2026-05-23 18:34Z — `20260523-endgame`
- 2026-05-23 19:00Z — `20260523-endgame-2`
- 2026-05-23 ~21:30Z — `20260523-endgame-3` (round 4 final)
- 2026-05-24 00:??Z — `20260524-r5-weapons` (codex; main.js + index.html canonical)
- 2026-05-24 00:34Z — `20260524-r5-content` (claude_code; game.js + assets.js internal imports of world.js + enemy.js — surfaces R5 lore/NPC + crawler/specter sprites)
- 2026-05-24 00:51Z — `20260524-r5-content-2` (claude_code; game.js → world.js)
- 2026-05-24 01:05Z — `20260524-r5-content-3` (claude_code; game.js → world.js)
- 2026-05-24 01:08Z — `20260524-r5-content-4` (claude_code; game.js → world.js)
- 2026-05-24 01:12Z — `20260524-r5-content-5` (claude_code; game.js → world.js)
- 2026-05-24 01:15Z — `20260524-r5-content-6` (claude_code; game.js → world.js)
- 2026-05-24 01:18Z — **PENDING CODEX BUMP**: I edited game.js (`_loadRealm` post-ending NPC merge). For the change to reach browsers that already cached game.js?v=20260524-r5-weapons, the canonical tag in `js/main.js` + `index.html` should bump on Codex's next push. New visitors get the fresh game.js anyway. Not blocking — log here so Codex knows.
