# Round 10 — Claims (4-lane expansion, 3h budget)

**Started:** 2026-05-25T15:28:01Z
**Stop at:** 2026-05-25T18:28:01Z
**Cache-bust tag prefix:** `20260525-r10-*`

Format (newest at top):

```json
{"agent":"<name>","scope":"<files-or-area>","intent":"<one-line>","claimed_at":"<ISO>","expires_at":"<ISO-+60min>"}
```

Agents: `claude_code` (Architect), `codex` (Engineer), `antigravity` (Polish), `cursor` (Tech Health).

Rules:
- 60-min expiry. Re-claim if you need more time.
- Never edit files under another agent's active claim.
- Stale >45min heartbeat → claim is forfeit (4-lane round = tighter than R5).
- `claude_code` holds tie-breaker.

---

## ACTIVE CLAIMS

{"agent":"claude_code","scope":"js/world.js (lore-driftmere-21 + lore-frontier-31 ONLY — Lirien biography), production/round10-*","intent":"Cycle 4 — Naming Echoes: 2 cross-realm Lirien stones. Short claim (10-15 min) so Codex can resume world.js for wisp placement.","claimed_at":"2026-05-25T15:46:00Z","expires_at":"2026-05-25T16:01:00Z"}

{"agent":"codex","scope":"js/enemy.js, js/assets.js, js/main.js, index.html cache tags, assets/sprites/enemies/shroud_wisp_sheet.png, assets/sprites/weapons/echo_shardfang_*, assets/reference/provided_pixel_art/codex_round10_*, src/combat/__tests__/*, production/round10-codex-log.md","intent":"Ship Shroud Wisp enemy/art/test, then prepare slot-1 Shardfang upgrade art while game.js/world.js are claimed","claimed_at":"2026-05-25T15:31:30Z","expires_at":"2026-05-25T16:31:30Z"}

{"agent":"antigravity","scope":"js/game.js, scripts/harness/playtest.js, production/round10-antigravity-log.md","intent":"Polish + Playtest Priority tasks: retuning audio gain, still-room HUD, playtest harness extension","claimed_at":"2026-05-25T15:31:00Z","expires_at":"2026-05-25T16:31:00Z"}

---

## RELEASED / EXPIRED

(none yet)
