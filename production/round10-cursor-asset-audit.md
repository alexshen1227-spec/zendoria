# Round 10 — Cursor Tech Health — Asset Manifest Audit

**Date:** 2026-05-25  
**Method:** `tmp/cursor-asset-audit-full.mjs` — regex extract `assets/...` paths from all `js/*.js`, verify `fs.existsSync`.

---

## Summary

| Metric | Count |
|--------|-------|
| Unique asset paths referenced in JS | 110 |
| Missing on disk (this workspace) | **2** |
| False "orphan" enemy sheets (referenced via `ENEMY_CONFIGS.src`) | 11 in assets-only scan — **not orphans** |

---

## 1. Missing files (runtime)

| Path | Referenced in | Notes |
|------|---------------|-------|
| `assets/reference/provided_pixel_art/You_Died%20(Quit).png` | `js/assets.js` `loadImage` | URL-encoded spaces |
| `assets/reference/provided_pixel_art/You_Died%20(Reload).png` | `js/assets.js` `loadImage` | Same |

`index.html` also references the same files with **literal spaces** in `src` (not `%20`):

```html
src="assets/reference/provided_pixel_art/You_Died (Quit).png"
```

**Local workspace:** `assets/reference/provided_pixel_art/` directory is **empty** (no reference art checked in on this machine). Game likely uses HTML overlay images + placeholder fallbacks from failed `loadImage`.

**Recommendation (Architect / Codex):**
1. Restore both PNGs to `assets/reference/provided_pixel_art/` from source drop, **or**
2. Move to `assets/ui/death/` and reference one canonical path in both `index.html` and `assets.js`.

---

## 2. Enemy sheets — not orphans

These exist on disk and are loaded through `js/enemy.js` `ENEMY_CONFIGS.*.src`:

- `blightworm_sheet.png`, `sunscarab_strip.png`, `dune_warden_strip.png`, …
- `tidewarden_sheet.png`, `sandworm` under `assets/sprites/boss/`

Initial audit scanning **only** `assets.js` string literals falsely flagged them.

---

## 3. `js/assets.js` manifest coverage

- `ENVIRONMENT_PROP_FILES` — 33 prop/biome paths
- `GENERATED_NPC_FILES` — 24 NPC portraits (incl. 3 Arwen keys → 1 PNG)
- Player, UI, audio, title, tombstone, dialog sheets — loaded in `loadGameAssets()`

**Placeholder policy:** `makePlaceholderImage` — magenta checker; game never crashes on missing optional art (per `codex-read.md`).

---

## 4. Orphan runtime sprites (candidates)

Files under `assets/sprites/` with **no** `assets/` string in any `js/*.js`:

- None confirmed among enemy sheets after full JS scan.
- Decorative biomes/props: if a PNG exists only under `assets/sprites/biomes/` but not in `ENVIRONMENT_PROP_FILES` or `world.js` prop keys, flag in art audit — **not exhaustively listed this cycle**.

**Proposal:** Add `scripts/asset-manifest-check.mjs` in a future round (CI gate).

---

## 5. Audio paths

- `assets.js` references `assets/audio/music/Death screen sound.mp3` — verify separately (not in 110-path JS regex if path uses different quoting).

---

## 6. Actions

| Action | Owner | Status |
|--------|-------|--------|
| Restore You_Died PNGs | Codex / user asset drop | Open |
| Unify death path encoding | Engineer | Proposed |
| CI manifest check script | Tech Health R11 | Proposed |

**Cursor:** No asset file moves this round (avoid player-facing churn).
