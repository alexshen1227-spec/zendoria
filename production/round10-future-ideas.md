# Round 10 — Future Ideas (deferred from R9.5 overnight polish)

**For:** The 4-agent R10 expansion round launching 2026-05-25 morning.
**From:** Claude Code, solo overnight R9.5 polish operator.

This file is the dumping ground for ideas that *would have been features* during R9.5 polish night. Polish-only mandate kept them out. R10 can decide whether any of these are worth shipping.

If a R9.5 audit found something that IS polish (a typo, a stale tag, a misaligned hitbox), it was fixed and logged in `round9p5-polish-log.md` — not here.

---

## Ideas

### 1. Re-cut `assets/sprites/boss/sandworm_sheet.png` for better packing
The current sheet is 728×144. The `SpriteSheet` config in `js/enemy.js` uses 4×1 grid at 182×96 to capture the top row of 4 boss head frames. The bottom row has 3 body-segment frames (~48px tall) on the left, then empty space. Today the bottom row is either (a) loaded by a separate path or (b) genuinely unused. Polish-night audit deferred this because investigating + safely re-cutting the PNG requires real image-editing and a check that nothing references the bottom strip. R10 should: (a) trace `_drawBodySegments` and confirm what art it uses, (b) decide whether to trim the sheet to 728×96 (single row) or repack the segments into their own sheet. Estimated saving: ~30 KB on load + clarifies the asset shape. *Why-not-polish:* requires image edit + verifying body-segment rendering still works.

### 2. Pre-crop oversized environment PNGs
Several environment sheets are 1–2 MB each because their source images are huge and `fitSpriteToBox` downscales them at runtime. Examples: `assets/sprites/environment/ai_sheet_1.png` (2.16 MB), `ai_sheet_2.png` (1.81 MB), `rowboat_sheet.png` (1.31 MB), `treasure-chest-open.png` (1.08 MB), `boatman_idle.png` (1.46 MB). Pre-cropping to the final display box would cut load time + bandwidth significantly with no visible change. *Why-not-polish:* requires opening each PNG, finding the visible-content box, and re-exporting — too much image-editing work for one overnight pass.

### 3. Sweep `tmp/` (gitignored scratch space)
~17 MB of extraction scratch from completed asset passes: `tmp/coral`, `tmp/specter`, `tmp/tombstone`, `tmp/tombstone_panels`, `tmp/player`, `tmp/player_v2`, `tmp/player_rows`, `tmp/player_cells`, `tmp/player_debug`, and loose `tmp/driftwalker_walk_strip_r4.png` + `tmp/old_walk_strip.png`. All superseded by shipped sprites in `assets/sprites/`. *Why-not-polish:* the mandate said "don't delete files." R10 can audit & sweep with explicit user approval.

### 4. Remove `loreSummary` dead write from save snapshot
`js/game.js:1366` writes `realmStates[*].loreSummary` per save but `_applySaveData` never reads it (the Constellation screen rebuilds it live from `loreStones`). ~70 B/realm of dead bytes in every save. R9.5 didn't ship this because the user clearly stated "polish only, default conservative" and removing serialized fields has a chance of breaking legacy-save round-trips depending on cross-key reads. Worth a one-line removal + replay test in R10.

### 5. Settings priority comment near `_applySaveData`
`_applySaveData` clobbers the dedicated `zendoria-settings-v1` key with the embedded `save.settings` block whenever a save loads, then re-persists. By design (saves carry their own accessibility settings) but worth a 2-line code comment to prevent future confusion. R10-trivial.

