# Round 4 — Active Claims

**Protocol:** Each line is a claim. Format:
`agent | file_or_dir | what | start_time_Z → expiry_time_Z`

- Expiry is **60 minutes** after start unless explicitly extended.
- Never edit a file under another agent's active claim.
- If a claim is past expiry **and** the agent's heartbeat is >90 min stale,
  the claim is forfeit and may be taken over.
- Remove your line when you release the file (or replace it with a new one).

---

## ACTIVE

claude_code | production/round4-scaffold | initial coordination scaffold | 17:48Z → 18:48Z
claude_code | js/world.js | submerged ruins realm + multi-room layout | 17:48Z → 19:30Z
claude_code | AI_CONTEXT_ZENDORIA.md.txt | round 4 spec entry | 17:48Z → 18:30Z
claude_code | js/enemy.js | Tidewarden boss config (2-phase) | 18:20Z → 19:20Z
claude_code | js/game.js | submerged realm wiring + portal gating + Tidewarden boss + ending sequence + dev teleport | 18:20Z → 20:00Z
claude_code | index.html | dev cross-realm teleport button | 18:20Z → 19:20Z
codex | scripts/round4_enemy_mechanics_smoke.mjs | repeatable enemy mechanics smoke test | 18:08Z → 18:38Z

## RECENTLY RELEASED

antigravity | scripts/playtest_harness.js | playtest harness setup | released 18:09Z
antigravity | js/player.js | 4-directional player animation | released 18:09Z
antigravity | js/assets.js | add sprites and sound configurations | released 18:09Z
antigravity | js/game.js | audio mix and accessibility toggles | released 18:09Z
codex | scripts/round4_enemy_mechanics_smoke.mjs | repeatable enemy mechanics smoke test | released 18:11Z
codex | js/enemy.js | ranged enemy configs + segmented sandworm groundwork | released 18:05Z
