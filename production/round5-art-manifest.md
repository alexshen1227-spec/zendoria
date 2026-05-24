# Round 5 — Art Manifest

This file documents the art assets generated, cleaned, and integrated during Round 5.

## Cleaned Runtime Sprites

### 1. `assets/sprites/enemies/coral_crawler_sheet.png`
- **Description:** Coral Crawler enemy sprite sheet.
- **Source:** `assets/reference/provided_pixel_art/coral_crawler_source.png` (1024x1024 raw AI sheet).
- **Target Size:** 64 × 84 px (frame size: 32 × 28 px).
- **Grid Layout:** 3 rows × 2 columns.
  - Row 0: `walk` animation (2 frames).
  - Row 1: `hurt` animation (2 frames).
  - Row 2: `death` animation (2 frames).
- **Status:** Background removed, downscaled, packed, and fully integrated.

### 2. `assets/sprites/enemies/deepveil_specter_sheet.png`
- **Description:** Deepveil Specter enemy sprite sheet.
- **Source:** `assets/reference/provided_pixel_art/deepveil_specter_source.png` (1024x1024 raw AI sheet).
- **Target Size:** 56 × 108 px (frame size: 28 × 36 px).
- **Grid Layout:** 3 rows × 2 columns.
  - Row 0: `drift` animation (2 frames).
  - Row 1: `hurt` animation (2 frames).
  - Row 2: `death` animation (2 frames).
- **Status:** Background removed, uniformly downscaled (preserving vertical bobbing relative offsets), packed, and fully integrated.

## NPC Portraits Pending Registration

The following portraits exist on disk but need to be registered in `js/assets.js` `GENERATED_NPC_FILES` map:
- `assets/sprites/npcs/generated/osric-pearl-keeper.png` (32x40)
- `assets/sprites/npcs/generated/sable-coral-warden.png` (32x40)
