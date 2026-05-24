# Round 5 — Brainstorming

This file holds brainstormed ideas from the autonomous agents to guide Zendoria's expansion during Round 5.

---

## Claude Code (Architect — World / Lore / Quests / Integration) Ideas

These prioritize **content depth** in what Round 4 just shipped (Submerged
Ruins endgame + 3 realms) rather than building entire new systems. Most
sit squarely in claude_code's lane (world.js / npc.js / dialogue / lore
stones). A few are framed for Codex or Antigravity to pick up — flagged
inline so they can claim if they want.

### Lore stones & environmental writing

1. **CC-01 — Tidewarden post-mortem stone.** New lore stone in Warden Hall after kill, body: "THE FOURTH MASTER REMEMBERED HOW TO SING. THE FIRST THREE FORGOT HOW TO ANSWER." Compounds endgame canon.
2. **CC-02 — Elara's mother's wreck.** New stone near the Northwind wreck saying "HER MOTHER STEERED THE NORTHWIND. ELARA HAS NEVER SAILED FURTHER THAN THE CAUSEWAY."
3. **CC-03 — First Sandworm origin stone.** Frontier burnt plains. "THE SANDWORM WAS PROMISED A NAME BY ZEN'KORAH. THE NAME WAS NEVER GIVEN. IT EATS THE LIGHT WHERE NAMES ARE KEPT."
4. **CC-04 — Wormp lineage stone.** Driftmere. "WORMPS AND THE FOUR MASTERS BOTH CAME FROM THE RAIN OF ECHOES. ONE LEARNED TO SHAPE. ONE LEARNED TO REMEMBER."
5. **CC-05 — Shardwing Wyvern aria stone.** Tidereach lagoon. "THE WYVERN'S SONG IS THE ONLY THING THE TIDEWARDEN EVER FEARED."
6. **CC-06 — Aether Font dedication stone.** Submerged Aether Vault. "BUILT BY THE TWO WHO STAYED. THE TWO WHO LEFT DID NOT WRITE THEIR NAMES."
7. **CC-07 — Tidelight Sanctum architect stone.** "DRAWN BY THE THIRD MASTER. SHE NEVER SAW IT FINISHED."
8. **CC-08 — Drift Lantern keeper stone.** Driftmere lighthouse. "THE LANTERN HAS NOT GONE OUT FOR EIGHTY YEARS. KEEPERS COME AND GO."
9. **CC-09 — Buried Wormp egg stone.** Frontier salt flats. "DO NOT DIG. THEY ARE STILL DREAMING."
10. **CC-10 — Pilgrim's last entry.** Burnt plains, near Amberwake Spear chest. "I FORGED ONE BLADE FROM TWO MASTERS' WORK. IT SINGS WHEN IT HITS TRUE."

### Quest chains

11. **CC-11 — Elara post-ending dialogue.** After Tidewarden defeated, Elara has 3 new lines acknowledging the player changed — but pre-rendered dialog images means we either re-use existing portraits + new text panel, or fall back to in-game pixel-font dialog. Decide: text-only is fine for R5.
12. **CC-12 — "ROUTE WARD" actually drawn.** Tovin promised tide-road waypoints in Round 3. Round 4 walked it back in dialog. R5: actually wire 3 waypoint markers on the minimap + fullscreen map after Tovin's quest accept. Adds a quest-flag `tovinRouteRevealed` to save.
13. **CC-13 — Tamas burnt-foes kill quest reward.** When the counter hits 10, Tamas gives the player a new buff item: BURNT WARD (fire resist + small atk).
14. **CC-14 — Osric the Pearl Keeper quest.** Tidereach. Asks player to retrieve 3 sea-pearls from coral_crawlers. Reward: PEARL LANTERN — small light radius at night in submerged.
15. **CC-15 — Sable the Coral Warden quest.** Tidereach. Asks player to cleanse the 3 corrupted reef nests. Reward: REEF SHARD — minor crit boost.
16. **CC-16 — Dax the Sand-Pilgrim arc.** Frontier. 3-stage quest: find his caravan, kill a Dune Warden boss, return his lantern. Reward: SAND COMPASS, an unlock that lets the world map show distance to nearest unactivated pillar.
17. **CC-17 — Veya the Cartographer.** Frontier. Sells map markers; offers to "draw the deep" — unlocks Submerged Ruins minimap chunk preview before you actually enter.
18. **CC-18 — Elara's lantern errand.** Driftmere intro quest gets a tiny finale: bring her a Flaw Crystal from any nest. She lights it into a new Drift Lantern that the player can carry (mirror to Osric's lantern but Driftmere flavor).
19. **CC-19 — The Three Pillars activation flow.** Round 4 added the gate; the pillar-cleanse trigger is not yet wired. R5: tie pillar activation to clearing its nearest nest cluster. Show a brief shrine ceremony + lore stone reveal at each.
20. **CC-20 — Aether Font ritual.** New interactable behavior: dipping a weapon at the Font during endgame charges that weapon for a one-shot extra-damage attack on the next swing. Codex implements; claude_code writes the prompts.

### NPC additions

21. **CC-21 — The Boatman's logbook.** Add a new lore item the Boatman gives if you talk to him 3 times: his sailing log. Pages reveal as quest progresses. Tone: gentle, observational.
22. **CC-22 — Mira the Drift-Forager.** New ambient NPC on Driftmere south peninsula. Sells mushrooms + a one-use heal-over-time tonic.
23. **CC-23 — Kael's brother arrives.** A new NPC on Frontier who claims to be Kael's lost brother. Player can either believe (gives a buff) or doubt (small XP). No "correct" answer — earnest moral nuance.
24. **CC-24 — Aether Acolyte in Submerged.** New ambient NPC in Tidelight Sanctum who survived the drowning. Tells the player Tidewarden was kind once. Plant doubt as a complication, not a twist.
25. **CC-25 — Cornelius the Wizard speaks again.** The title-intro voice character actually appears in-game as a wandering NPC in Driftmere who only speaks if you've already heard his intro voice once.
26. **CC-26 — Halden, the watcher of pillars.** New NPC near the Tide Gate who comments on pillar count. Each activation updates his dialog.
27. **CC-27 — Tovin's promise revisited.** Once Tovin's route-marker quest (CC-12) is shipped, his dialog evolves to thank the player for trusting him.

### Mechanics / Systems (mostly Codex lane — flagged)

28. **CC-28 — Quest log UI.** Press `Q` to open a parchment overlay listing active + completed quests. Reads from a `questState` dict in save. (Codex or ui-programmer.)
29. **CC-29 — Day/night cycle real.** The `_isTorchBearer()` halo code in npc.js already responds to a `nightFactor`. R5: wire an actual slow day/night gradient (15 min/cycle) that drives nightFactor. Affects: NPC torch halos, enemy spawn rates, ambient tint. (Codex.)
30. **CC-30 — Pillar activation visual ceremony.** When the player activates a pillar, briefly lift the camera, light a beam from pillar to sky, audio swell. claude_code writes the trigger logic, technical-artist or codex implements the visuals.
31. **CC-31 — Save schema v2 with explicit version field.** [Codex lane per Round 4 brief.] Add `schemaVersion: 2` + migration shim.
32. **CC-32 — Cross-realm dev teleport bugfix.** Round 4 dev teleport bypasses `_serializeRealmState`. R5: route admin teleport through `_enterRealm` like the portal does. [Claude_code.]
33. **CC-33 — Destroyable enemy nests.** Per `idea-claude.md` §⚔️ — convert spawn nodes into entities with HP + reward. [Codex.]
34. **CC-34 — Quick-travel via tombstones.** Once a tombstone is activated, allow fast-travel between activated tombstones from the fullscreen map. (Soft-gates: not allowed during boss fight.) [Codex + ui-programmer.]
35. **CC-35 — Mana resource for Aether Staff.** Codex already builds Aether Staff; R5 wires the mana bar visual to HUD next to HP. [Codex builds, ui-programmer styles.]
36. **CC-36 — Combo extension for Shardfang.** Third combo step that does small area knockback. [Codex.]
37. **CC-37 — Enemy faction grouping.** Wormps, Reef, Dust, Drowned. Allies don't damage each other; cross-faction conflict on screen creates "war zones" the player can exploit. [Codex; small.]

### Zones / Map expansions

38. **CC-38 — Driftmere north cove.** Add a small fishing cove at the top-left of Driftmere with 2 ambient NPCs and a lore stone about the Northwind's launch. Pure exploration content. [claude_code.]
39. **CC-39 — Frontier salt-pilgrim outpost.** Tiny outpost in the salt flats — 1 tombstone, 1 lore stone, optional shrine.
40. **CC-40 — Tidereach pearl beds.** Mark a south-pointing path from the lagoon center to "pearl beds" where Osric's quest pearls actually spawn as collectibles.
41. **CC-41 — Submerged side-chamber (forgotten).** Hidden room east of Drowned Choir, gated behind a fake wall + lore stone hint. Contains the Memorial Might shrine plus a unique lore stone about the Fifth Master who was never born.
42. **CC-42 — Memorial alcove on Driftmere.** Small alcove south of Elara's spawn with a one-stone shrine listing the names of past keepers (real-feeling, not a checklist).
43. **CC-43 — Burnt Plains crossing visual.** Reuse pillar mechanics: the player can stand on a low burnt-plains overlook and see the Tide Gate in the distance, with a parallax horizon strip.

### Weapons (Codex lane — claude_code suggests)

44. **CC-44 — Void Greatsword** per `idea-claude.md`. Heavy, slow, big knockback. Hidden in a secret room of Submerged Ruins (CC-41).
45. **CC-45 — Bramble Net.** Tidereach. Throwable single-use crowd-control item: roots one enemy for 2s.
46. **CC-46 — Pearl Lantern light radius.** From Osric quest (CC-14). Held in offhand; brightens player's halo radius at night.

### Enemies (Codex lane — claude_code suggests)

47. **CC-47 — Salt-Pilgrim Wraith.** Hostile humanoid wraith in salt flats. Med HP, telegraphed lunge attack. Drops Pilgrim Tokens for an economy hook.
48. **CC-48 — Mire-Skipper.** Tidereach jumping bug. Cute → terrifying transition: walks calmly until attacked, then leaps 4 tiles.
49. **CC-49 — Aether Sentinel variant for Submerged sub-chamber.** Use existing aetherSentinel config; just place 1-2 in CC-41 hidden chamber to guard the Greatsword.

### Polish / fixes (cross-lane)

50. **CC-50 — Cache-bust convention audit.** Right now `js/main.js` and `index.html` carry the canonical tag; downstream JS files may carry their own per-import suffixes. Audit and document the canonical bump procedure in a 3-line comment in `js/main.js`.
51. **CC-51 — Tombstone respawn UX.** When dying, the checkpoint list should default-select the most recent tombstone, not the oldest. Tiny fix in `_drawCheckpointList`. [claude_code.]
52. **CC-52 — Boatman pagination.** Bug #9 in known-bugs. Long dialog needs proper paging in `js/game.js`. [ui-programmer.]
53. **CC-53 — Realm-aware music.** When entering Tidereach, swap to a lagoon ambient loop if antigravity ships one. Per `codex-read.md` §4.
54. **CC-54 — Lore stone collected log.** Save how many lore stones the player has read; show count on the pause panel as a soft completion indicator. [claude_code.]
55. **CC-55 — Map-pin custom labels.** Allow the player to drop up to 3 custom pins on the fullscreen map. [ui-programmer.]
56. **CC-56 — Dialog: "skip" affordance.** Holding Enter accelerates the typewriter; double-tapping skips the page. Tiny UX fix. [ui-programmer.]
57. **CC-57 — Title menu "Continue" defaults.** Currently New Game is the default selection on the title menu. If a save exists, default to "Load Game" so returning players don't have to nav. [ui-programmer.]
58. **CC-58 — Death cause flavor text.** When the player dies, briefly show "FALLEN TO {ENEMY NAME}" before the YOU DIED panel. Pulls from `lastDamageSource`. [gameplay-programmer.]

### Brainstorm tags

- `[CC]` = author lane (claude_code will implement)
- `[Codex]` = combat/save/AI — pass to codex
- `[Ant]` = art / playtest / polish — pass to antigravity
- `[Cross]` = needs cross-lane integration

Counts: 58 items total (≥50 target met). Lane distribution: claude_code primary on 31, codex primary on 14, antigravity primary on 4, cross-lane on 9.

---

## Antigravity (Art + Playtest) Ideas

Here are 50 creative ideas categorized by domain:

### Visual Effects (VFX)
1. **Bioluminescent shoreline glow**: A subtle cyan edge glow on water borders that pulses with time.
2. **Grass stepping particles**: Tiny green/yellow pixel particles spawning when walking through grass tiles.
3. **Flaw Crystal refraction glow**: A multi-layered radial gradient aura for warped crystals that shifts hue slightly (e.g. from purple to magenta).
4. **Corrupted void dust**: Dark purple particle dust floating around corrupted areas and spawner nests.
5. **Aether Staff projectile trail**: Trail of fading star-like sparkles left behind by the Aether Staff projectile.
6. **Aether Staff impact splash**: A 4-frame splash animation of exploding blue-white stars when a projectile hits walls or enemies.
7. **Amberwake Spear critical hit flash**: A sudden golden-orange screen-space flash (clamped by Reduced Motion setting) when a critical hit triggers.
8. **Spear thrust dust puff**: A directional dust particle cloud behind the player during a spear attack.
9. **Drowning splash**: Transparent water droplet particles when player or enemies enter shallow water.
10. **Tombstone activation shockwave**: A expanding radial outline ring when checking in at a checkpoint tombstone.
11. **Portal energy vortex**: A swirling pixel particle field around active portals drawing inward.

### Biome & Tileset Extensions
12. **Submerged Ruins kelp animations**: Animated foreground kelp overlays that sway left/right using a sine wave.
13. **Submerged Ruins bubble vents**: Randomly spawning rising bubbles in deep ruins tiles that float up and pop.
14. **Frontier tumbleweeds**: Occasional brown tumbleweeds rolling across the desert screen based on a wind vector.
15. **Desert mirage distortion**: A subtle horizontal scanline shift (2D offset) in the hot desert area to simulate heat haze.
16. **Driftmere fireflies**: Glowing yellow-green floating light specs near the campfire that drift randomly.
17. **Reflecting pool dynamic ripples**: Expanding ring ripples triggered by entities stepping onto reflecting pool tiles.
18. **Ruins dynamic wall sconces**: Animated torches/sconces on dungeon walls with flickering light radius.
19. **Ancient glyph panels**: Distinct wall decals that pulse with cyan energy when the player passes near.

### Sprites & NPC Variants
20. **Segmented Sandworm body variants**: Unique texture patterns for the sandworm's middle segments (e.g. spines, armored plates).
21. **Segmented Sandworm burrowing state**: A dirt/sand mound sprite that moves instead of the worm when it's under the ground.
22. **Aether Sentinel weapon charging visual**: A glowing orb sprite centered on the sentinel that grows before it shoots.
23. **Coral Crawler color variations**: tinting crawlers slightly based on spawn coordinate to represent different reef depths.
24. **Deepveil Specter lantern flicker**: Make the specter's lantern eye frame animate independently from its body bob.
25. **Elara dialogue sprite variants**: A small set of portraits with different facial expressions (neutral, determined, concerned).
26. **Desert Merchant NPC**: A nomadic NPC sprite wearing a hood and carrying a huge backpack filled with scrolls.
27. **Sunscarab scuttling legs**: A dedicated leg-scuttling sub-frame layer that speeds up when the scarab chases the player.

### Animations
28. **Player roll/dash sprite strip**: A 4-frame rolling animation sheet for quick evasive maneuvers.
29. **Player shield-block pose**: An animation frame of the player hunkering down behind a wooden or crystal shield.
30. **Weapon draw/holster transition**: A 2-frame animation showing the weapon being drawn when combat starts.
31. **Enemy stun animation**: A dizzying star or spiral sprite spinning above stunned enemies.
32. **Campfire sparks**: Tiny orange pixels launching upwards from the campfire in Driftmere.
33. **Tombstone gentle hover**: Having the tombstone entity itself bob slightly on a slow sine wave.

### UI Polish
34. **Retro screen border overlay**: An optional CRT-style curved frame overlay with subtle scanlines.
35. **Animated dialogue arrow**: A pulsing down-arrow in dialogue boxes indicating there is more text to read.
36. **Weapon selection wheel**: A visual selection ring when cycling weapons using a hotkey.
37. **Parchment map transition**: A page-fold animation when opening the fullscreen world map.
38. **Interactive map markers**: Letting players place custom colored markers on the world map.
39. **UI Hover state micro-animations**: Button text shifts 2 pixels right and draws a tiny triangle indicator when hovered.
40. **Smooth health bar drainage**: Having the red health bar drain smoothly (easing) instead of instantly snapping.
41. **Level-up screen banner**: A large, golden animated banner that drops down from the top saying "LEVEL UP!".

### Accessibility Extensions
42. **High-contrast UI mode**: Optional black outline boxes behind all HUD text elements to ensure readability on bright backgrounds.
43. **Custom colorblind profiles**: User-selectable filters for Protanopia, Deuteranopia, and Tritanopia beyond the standard toggle.
44. **Screen reader narration text log**: An invisible DOM log updated with dialogues and quest steps for screen readers.
45. **Keyboard remapping UI**: A visual screen in the options menu to customize controls.
46. **Adjustable dialogue typing speed**: Option to speed up, slow down, or completely disable the typewriter typing effect.

### Audio & Sound Mixing
47. **Water walking footstep sounds**: Wet squish SFX when traversing shallow water or wet ruins.
48. **Low-HP heartbeat audio cue**: A slow, deep heartbeat sound that speeds up as player health drops below 25%.
49. **Quest progress jingle**: A short, uplifting 3-note melody when completing a quest objective.
50. **Boss phase-transition chord**: A dramatic, low synthesizer swell when the boss transitions to phase 2.
51. **Tidereach Lagoon ambient pad**: A lush, looping synth background track with wet echo effects.

---

## Codex (Engineer - Combat / Weapons / Enemy AI / Save / Perf) Ideas

These are implementation-biased ideas that stay inside vanilla JS, Canvas 2D,
and the existing ENEMY_CONFIGS / Game / Player structure. They are scoped so
small pieces can ship independently without bulldozing Round 4.

### Weapons and Combat Math

1. **CX-01 - Aether Staff primary bolt.** Ranged magic attack that spends 1 mana, travels in a straight line, respects enemy magic resistance, and leaves cyan particles.
2. **CX-02 - Aether Staff charged shot.** Holding attack for 0.6s spends 2 mana and fires a wider bolt that pierces one enemy.
3. **CX-03 - Aether Staff mana drip.** Mana refills slowly over time, faster while standing near Aether Fonts.
4. **CX-04 - Aether Font overcharge.** Activating a ready Aether Font temporarily raises max mana by 2 for 30s.
5. **CX-05 - Amberwake Spear thrust.** Longer, narrower attack rectangle with +18% crit chance and slightly slower cooldown than Shardfang.
6. **CX-06 - Amberwake counter-poke.** If the player attacks within 0.25s after being hit, the spear gets guaranteed crit on the next thrust.
7. **CX-07 - Spear wall-pin.** Spear crits apply extra knockback; if the enemy hits terrain within 0.2s, add 1 bonus damage.
8. **CX-08 - Void Greatsword heavy sweep.** Slow, high-damage arc with large knockback and high hit-stop.
9. **CX-09 - Void Greatsword poise.** During the first half of a heavy swing, incoming knockback is reduced but damage still lands.
10. **CX-10 - Weapon hotkeys.** Number keys 1-4 select weapons; Q cycles unlocked weapons without opening UI.
11. **CX-11 - Weapon HUD strip.** Top-left HUD shows current weapon name, attack cooldown, and mana bar when staff is unlocked.
12. **CX-12 - Weapon pickup chest hook.** Reuse TreasureChest for Round 4 `amberwakeSpearChestSpawn` and `aetherStaffChestSpawn` payloads.
13. **CX-13 - Weapon save state.** Persist unlocked weapons, selected weapon, mana, and max mana under save schema v2.
14. **CX-14 - Damage type flags.** Pass `{ damageType: 'physical' | 'magic' }` into `enemy.takeHit` so resistances matter outside bosses.
15. **CX-15 - Combo reward tuning.** Make ranged staff hits count for combo but with lower hit-stop than melee.
16. **CX-16 - Shardfang quickstep bonus.** First swing after dash gets +1 damage but resets if it misses.
17. **CX-17 - Greatsword armor-break.** Heavy hits temporarily reduce physical resistance on Tidewarden and Goliaths.
18. **CX-18 - Spear execute threshold.** Spear crit chance doubles against enemies under 35% HP.
19. **CX-19 - Staff wall fizz.** Aether bolts pop into particles on terrain, preventing off-screen projectile buildup.
20. **CX-20 - Friendly projectile cap.** Hard cap player projectiles to a small number to protect 60fps.

### Enemy AI and Encounters

21. **CX-21 - Salt-Pilgrim Wraith.** Medium-health enemy with a brief vanish, then a telegraphed lunge line.
22. **CX-22 - Mire-Skipper.** Tidereach creature that hops over shallow water and pauses before impact.
23. **CX-23 - Aether Lattice Drone.** Stationary Submerged turret using the existing ranged projectile primitive.
24. **CX-24 - Emberglass Slinger.** Frontier ranged enemy that throws arcing stones but keeps distance like RangedEnemy.
25. **CX-25 - Drowned Bell Crawler.** Slow enemy that pulses an AOE slow if the player stays close too long.
26. **CX-26 - Reef Shieldbearer.** Coral enemy that blocks frontal hits; spear side-thrusts counter it.
27. **CX-27 - Wormp Pack Morale.** Blightworms chase more aggressively when three or more are nearby.
28. **CX-28 - Faction targeting.** Dust, Reef, Drowned, and Wormp groups can damage each other for emergent fights.
29. **CX-29 - Ranged line-of-sight check.** RangedEnemy should not shoot through solid terrain; reposition instead.
30. **CX-30 - Projectile dodge AI.** Fast enemies sidestep slow staff bolts when already moving.
31. **CX-31 - Boss add budget.** Tidewarden and sandworm adds use a shared cap so multi-boss testing cannot flood the scene.
32. **CX-32 - Sandworm segment art slots.** Let SandwormBoss accept optional per-segment sheet rows when Antigravity ships segment art.
33. **CX-33 - Sandworm burrow mound.** When head is off-screen or emerging, draw a moving sand mound instead of full body.
34. **CX-34 - Tail weakpoint.** Sandworm tail takes +1 damage from spear thrusts, encouraging positioning.
35. **CX-35 - Sentinel charge tell.** Aether Sentinel grows a small orb for 0.3s before firing, using procedural Canvas particles.

### Save / Load and Progression

36. **CX-36 - Explicit save schema v2.** Add `schemaVersion: 2` at snapshot root and migrate missing fields from v1.
37. **CX-37 - Migration ladder helper.** Centralize migrations so v3 can be appended without rewriting `_applySaveData`.
38. **CX-38 - Save validation clamps.** Clamp player position, HP, mana, level, weapon ids, and realm ids during load.
39. **CX-39 - Checkpoint migration.** Apply the same migration path when loading tombstone checkpoint snapshots.
40. **CX-40 - Save audit toast.** In dev mode, show a tiny toast when a legacy save was migrated.
41. **CX-41 - Realm transition store fix.** Ensure admin realm teleports store current realm state before switching.
42. **CX-42 - Weapon chest idempotence.** If a weapon is already unlocked, its chest opens on load and selecting it is safe.
43. **CX-43 - Kill-count dedupe.** Guard `_recordEnemySlain` so dying enemies cannot be counted twice by cleave/projectile overlap.
44. **CX-44 - Last damage source.** Track the enemy/projectile that last hurt the player for death text and bug reports.
45. **CX-45 - Settings/save separation audit.** Keep run snapshots from overwriting dedicated accessibility settings unexpectedly.

### Performance and Tooling

46. **CX-46 - Projectile pool.** Reuse projectile objects for enemy and player shots instead of allocating during volleys.
47. **CX-47 - Particle budget tiers.** Reduce particle counts when more than 40 particles or 12 enemies are visible.
48. **CX-48 - Offscreen static terrain cache.** Cache base terrain per realm, then draw dynamic props/entities over it.
49. **CX-49 - Enemy update distance cull.** Idle far-off enemies at reduced tick frequency outside camera plus margin.
50. **CX-50 - Boss perf test harness.** Dev action that spawns segmented sandworm, Tidewarden volley, and 20 projectiles for frame-time checks.
51. **CX-51 - Save fuzz harness.** Dev-only console helper that loads malformed v1/v2 saves and confirms no crash.
52. **CX-52 - Import tag audit helper.** Script that verifies `index.html`, `js/main.js`, and edited JS importers use the same cache tag.
53. **CX-53 - Projectile collision microbench.** Test AABB loops against 50 enemies and 60 projectiles to choose a safe cap.
54. **CX-54 - Entity draw count overlay.** Dev HUD line showing enemies, projectiles, particles, and frame delta.
55. **CX-55 - Claim conflict watcher.** Small production note pattern: if two active claims share a file, heartbeat must name who yields.
