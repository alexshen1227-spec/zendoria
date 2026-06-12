# Zendoria — Transformation Report (2026-06-11)

A single autonomous development pass took Zendoria from a systems-heavy prototype
with visible rough edges to a cohesive, readable, sensorially-complete action RPG.
Fifteen commits across six vertical milestones, each verified by automated tests,
the end-to-end browser harness, and multi-persona playtests. All work is on `main`
(committed locally, **not pushed** — the live site auto-deploys on push).

Final state: **722 automated assertions green** (14 suites), **combat-sim PASS**
(0 critical/high, 0 auto-tune proposals), **E2E reaches credits with zero console
errors**, and a 3-persona final playtest unanimously rated the build *"strongly
improved and cohesive… ship-ready"* with **zero functional regressions and zero
soft-locks**.

---

## 1. The transformation, in one paragraph

The game now *reads*. The opening tells a newcomer exactly where to go and gets
them to Elara in ~2 seconds (the historical #1 complaint, raised by every human
tester, is resolved). The world no longer looks like a debug grid — edge-aware
terrain shading gives the three realms genuine handcrafted identity. Nothing
floats in the ocean or hides inside a wall anymore, and a permanent validation
suite guarantees it stays that way. Combat went from "differently-sized health
bars" to distinct tactical problems: ranged attacks are dodgeable, the Rusher
lunges on a readable telegraph you bait and punish, the Dune Warden is a block-
and-AOE tank you out-position. Every blow now lands with a felt impact sound. The
once-invisible living-world sims (weather, the faction war) surface to the player.
And the death screen stopped punishing the player for dying.

---

## 2. Major design decisions and why they improved the game

| Decision | Why it improved the game |
|---|---|
| **Realm-aware objective cascade** rather than a flat flag chain | The objective text used to fall through to "RETURN TO DRIFTMERE AND FIND ELARA" *while fighting the final boss*. Now it tracks the player's actual realm + boss state ("DEFEAT THE TIDEWARDEN", "SEEK THE LIRIEN STELE"), so the HUD is never lying about what to do. |
| **Telegraph-first combat, not stat-first** | The audit found combat juice was already excellent; the gap was *readability and distinctiveness*. Rather than re-tune damage (which risked the sim-verified balance), every change adds a readable tell — a 383ms archer aim-line, a Rusher charge streak, a Dune Warden danger ring. Enemies became tactical puzzles without touching the balance curve. |
| **Reuse proven patterns over inventing new ones** | The Dune Warden became a `TankEnemy` (the existing Goliath class) and the ranged telegraph reuses the aim-line language. New distinctiveness, near-zero new risk. |
| **Default the death screen to Reload, offer "Latest Autosave"** | Dying without a tombstone checkpoint used to dump you to the title with no path back to your autosave; the screen pre-selected Quit, so mashing confirm lost your run. Both were a tester's literal "worst moment." Now death is a minor setback, not a punishment. |
| **Surface the sims, don't add more** | The economy/faction/weather sims already ran — they were just invisible. A weather glyph and a "DUSTCLANS SEIZED SALT FLATS NEARBY" toast make the living world *felt* for the cost of two small UI additions, instead of building new systems. |
| **Spectral audio fixes, not gain cuts** | The ear-piercing typewriter SFX survived three rounds of volume cuts because the problem was a 3–6 kHz resonance, not loudness. Replacing it (and synthesizing all new combat SFX) in the low-mid band fixed it at the source. |
| **A permanent placement guard** | "Floating in the ocean" was a recurring bug class. Rather than fix instances, I added `placement-test.mjs` (485 assertions, foot-reachability flood-fill across all realms) so it can never silently regress. |

---

## 3. Bugs fixed & systems upgraded

**Critical / high (player-visible):**
- Ear-piercing typewriter SFX (P0, 3 playtest rounds) — replaced with a soft synthesized blip, spectrally measured.
- Death screen soft-trap — added "Latest Autosave" reload entry + defaulted to Reload + made the death-fade skippable.
- **Floating / sealed entities** — the entire Tidereach Lagoon (Osric, Sable, carnival, shrine, 2 lore stones, enemy spawns) stood on open water; Driftmere's 10 offshore lore stones floated; `lore-submerged-14` was sealed *inside a wall* (unreadable in any playthrough); Ila was on an unreachable lake island. All grounded with authored islets/shoals + causeways.
- Stale late-game objectives during the final boss — now realm-aware.
- Un-removed sprite backgrounds — cream matte behind the tombstone, baked sand mounds under all 3 treasure-chest sprites.

**Medium / polish:**
- The "debug-grid" terrain look — edge-aware ledge shading + dither seams + grass-creep across all biomes.
- HUD collisions — SAVED indicator, nearby-enemy panel, lore readout, nameplates, and the objective arrow now all yield around boss bars and the boss-intro banner.
- Banner/panel objective wording desync ("FIND ELARA" vs "TALK TO ELARA").
- XP grind — quadratic weight trimmed 6→5.5 (~8% fewer kills/level).
- Shardfang point-blank reach — widened ~4px/direction.

**Systems upgraded:** objective system (realm-aware), enemy AI (3 new behavior archetypes), HUD composition, death/reload UX, ecosystem perceptibility, audio (combat impact layer), E2E harness robustness.

---

## 4. New artwork, audio, content & tooling created

- **Audio (5 new synthesized assets):** `text_blip_loop.wav` (dialog), `hit_flesh.wav`, `hit_crit.wav`, `enemy_purge.wav`, `pickup.wav` — all low-mid biased, spectrally verified to avoid the 3–6 kHz ear-pain band, played through the pooled `SfxManager`.
- **Art corrections:** matte removal on `tombstone_idle_strip.png` and all 3 treasure-chest sprites; edge-aware procedural terrain shading (code, not assets) giving every biome handcrafted depth.
- **Content / world:** 3 lagoon islets + carnival islet + reef shoals + causeways; relocated soft-locked interactables; weather HUD glyph; faction clash toasts.
- **Tooling / tests:** `placement-test.mjs` (485 assertions, foot-reachability), `combat-readability-test.mjs` (12 assertions, telegraph timing); hardened E2E harness (representative Elara completion, rAF-freeze-proof realm loads, full late-game flag priming).

---

## 5. Architecture changes & save migration

- **New enemy class `ChargerEnemy`** + `createEnemy` dispatch (`isCharger`); **`TankEnemy` extended** with a sprite-independent AOE danger-ring telegraph and graceful handling of configs lacking attack/block frames; **`RangedEnemy`** gained locked-aim + panic-flee.
- **Save schema:** additive `savedAt` timestamp on snapshots (old loaders ignore it; the death-screen reload list reads it and tolerates `null`). No schema-version bump needed — fully backward-compatible. The XOR+checksum codec and legacy-plain-JSON fallback are unchanged; `savecodec-test.mjs` still passes round-trip + legacy.
- **No big-bang refactor** of the 14.7k-line `Game` class (the `BLOCKERS.md` decision stands) — all changes were additive hooks and isolated modules.

---

## 6. Evidence

- **Automated:** `node scripts/sim/run-all-tests.mjs` → 14 suites / 722 assertions, 0 failed. `node scripts/sim/combat-sim.mjs` → PASS, 0 critical/high, 0 auto-tune proposals (balance preserved through all combat changes).
- **Browser E2E:** `node scripts/harness/playtest.js` → title to credits, **zero console errors** (`production/playtests/round11-18/`). Verified through Driftmere → Frontier → Sandworm → Submerged → Tidewarden → ending → credits.
- **Performance:** worst-case scene (16 clustered enemies + 18 wildlife + storm weather) measured at **6.34 ms avg / 11.7 ms p95 update+render** = ~38% of the 16.67 ms frame budget, in *slow headless software rendering*; real GPU-accelerated desktop will be substantially faster, and frame pace stays sub-budget at p95.
- **Playtests:** an M1 multi-persona round (mined manually after the workflow crashed pre-synthesis) plus a final 3-persona round (genuine player, speedrunner, chaos stress tester) — **unanimous "strongly improved and cohesive," zero regressions, zero soft-locks, zero console errors** across 8 chaos scenarios + the full speedrun + death-loop stress. Verdict: `tmp/final-playtest-verdict.md`. Accessibility: all 6 settings verified toggling, persisting, and applying.

---

## 7. Remaining risks (stated honestly)

1. **Audio mix/feel is unverified by human ears (P1, the top pre-ship item).** The SFX fire at the right moments and are spectrally healthy, but headless testing has no audio device. A single real-hardware listening pass is the one thing I could not self-verify.
2. **Death-screen Escape quits to title (low).** A player frantically mashing keys on the death screen can hit the intended quit path and lose their place. Intended behavior, but a panic-masher footgun.
3. **Objective desync on cheat-warp only (not player-facing).** Admin-warping past prerequisites can show a stale objective; impossible on the real critical path (the flags are gated by progression).
4. **Sunscarab / Coral Crawler / Deepveil Specter remain deliberate contact-mob filler.** Differentiating them further (and a post-game "dodger" archetype, camera lookahead for edge-kiting, per-biome ambient audio beds) is the natural next pass.
5. **Not pushed live.** Per the live-deploy convention, this build should get a real-hardware human playtest (primarily for the audio pass) before pushing to the public site.

---

## 8. Player-facing changelog

**Zendoria — The Clarity Update**

- ⚔️ **Combat that fights back.** Enemies now telegraph their attacks — dodge the archer's arrow, bait and punish the rusher's charge, step out of the dune warden's slam. Every hit lands with a satisfying *thwack*.
- 🧭 **Always know where to go.** Clearer objectives from the first second to the final boss, with a guiding arrow and a decluttered HUD.
- 🎨 **A world that looks made, not generated.** Reworked terrain gives Driftmere, the Frontier, and the Submerged Ruins real visual identity.
- 🌊 **A world that's alive.** Watch storms roll in and hear news of the faction war from the road.
- 💀 **A kinder death.** Dying now lets you reload your latest save instantly — no more losing your run to a stray button press.
- 🔊 **A fuller sound.** New combat, pickup, and dialogue audio — and the harsh text beep is gone for good.
- 🐛 Squashed a pile of bugs: floating objects, unreachable areas, see-through sprite backgrounds, and overlapping menus.
