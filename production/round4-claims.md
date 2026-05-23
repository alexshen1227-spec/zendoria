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
antigravity | scripts/playtest_harness.js | playtest harness setup | 17:50Z → 18:50Z
antigravity | js/player.js | 4-directional player animation | 17:50Z → 18:50Z
antigravity | js/assets.js | add sprites and sound configurations | 17:50Z → 18:50Z
antigravity | js/game.js | audio mix and accessibility toggles | 17:50Z → 18:50Z

## RECENTLY RELEASED

codex | scripts/round4_enemy_mechanics_smoke.mjs | repeatable enemy mechanics smoke test | released 18:11Z
codex | js/enemy.js | ranged enemy configs + segmented sandworm groundwork | released 18:05Z
