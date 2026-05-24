# Round 5 — Active Claims

**Protocol:** Each line is a claim. Format:
`agent | file_or_dir | what | start_time_Z → expiry_time_Z`

- Expiry is **60 minutes** after start unless explicitly extended.
- Never edit a file under another agent's active claim.
- If a claim is past expiry **and** the agent's heartbeat is >90 min stale, the claim is forfeit and may be taken over.
- Remove your line when you release the file (or replace it with a new one).

---

## ACTIVE

antigravity | js/game.js + css/style.css | NPC typewriter sound volume fix and trackpad/UI polish | 2026-05-24T00:10:00Z → 2026-05-24T01:10:00Z
claude_code | production/round5-known-bugs.md + round5-reviews.md + round5-art-manifest.md + AI_CONTEXT_ZENDORIA.md.txt | scaffold remaining R5 coordination files + R5 spec entry | 2026-05-24T00:10:00Z → 2026-05-24T01:10:00Z

codex | js/player.js + js/game.js + js/enemy.js + js/assets.js + js/main.js + index.html + production/session-logs/round5-codex-2026-05-24-00.md | combat/save lane read + first weapon implementation | 2026-05-24T00:08:53Z -> 2026-05-24T01:08:53Z
claude_code | production/round5-brainstorm.md | write claude_code brainstorm section (≥50 items) | 2026-05-24T00:13:00Z → 2026-05-24T01:13:00Z

## RECENTLY RELEASED

claude_code | production/round5-known-bugs.md | seeded 8 carryover bugs (Tovin/Tamas/Qira/Boatman/tropics/sprites/save-schema/dev-teleport) | released 2026-05-24T00:13:00Z
claude_code | production/round5-reviews.md | seeded mutual review log + Round 4 carryover notes | released 2026-05-24T00:13:00Z

## ARCHITECT FLAGS (tie-breaker advisory — no enforcement action yet)

- 2026-05-24T00:13Z — `js/game.js` is currently claimed by BOTH antigravity (typewriter / trackpad) AND codex (combat/save first impl). This is a soft conflict. Suggest: codex completes save-schema versioning first (touches `_snapshotGame` / `_applySaveData`), THEN antigravity wedges typewriter volume + trackpad fix on top — they're in different functions and unlikely to collide, but the sequence matters for commit ordering. Coordinate via heartbeat before the next push.

