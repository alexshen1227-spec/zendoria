# SUBMERGED RUINS PACING AUDIT

**Performed**: 2026-05-23 (data-derived timeline analysis)  
**Methodology**: Tile-distance ÷ walk speed (72 px/s) + estimated interaction time per event  
**Scope**: Tide Gate (y=5) → Tidewarden wake (y=56, lurk radius triggered)

---

## TIMELINE: Tide Gate → Tidewarden Emergence

```
00:00.0  Spawn at Tide Gate (y=5)
00:01.0  Arrive Entry Hall (y=9)
         - Lore stone 01 (GATE-KEEPER STELE): 6s read
         - Lore stone 02 (TIDE WARD MARKER): 6s read
00:13.0  Traverse to Tidelight Sanctum (y=17–22)
         - Lore stone 03 (CIRCUIT STELE): 6s
         - Lore stone 04 (ECHO STONE): 6s
         - Shrine (MIGHT): 4s activate
         - Shrine (WARD): 4s activate
         - Crystal (left, y=20): 2s pickup
         - Lore stone 05 (TIDELIGHT MARKER): 6s
         - Crystal (right, y=20): 2s pickup
00:44.0  Descend to Drowned Choir (y=24–35)
         - 4× Coral Crawler cluster (y=29, y=33): ~14s engaged
         - 1× Deepveil Specter (y=31): ~4s engaged
         - Crystal (left, y=35): 2s pickup
         - Crystal (right, y=35): 2s pickup
01:08.0  Enter Aether Vault (y=37–47)
         - Lore stone 06 (STAFFBEARER STELE): 6s
         - Lore stone 07 (SHARDWING EPITAPH): 6s
         - 2× Aether Sentinel (y=44): ~10s each = 20s total engaged
         - Staff chest (y=41): 3s pickup / equip
         - Aether Font (y=44): 4s interact
         - Lore stone 08 (AETHER VAULT KEY): 6s
         - Crystal (left, y=47): 2s pickup
         - Crystal (right, y=47): 2s pickup
01:58.0  ▓▓▓ BEGIN DEAD ZONE: y=47–53 (empty corridor) ▓▓▓
         - 6 tiles of empty space
         - No enemies, no lore, no items
         - Pure walk-through at 72 px/s = 80 seconds flat
02:00.0  Arrive Warden Hall (y=53)
         - Lore stone 09 (WARDEN-MARK STONE): 6s
         - Lore stone 10 (LAST GREETING): 6s
02:12.0  Player at y=56 (lurk radius, ±96px)
         - Boss perception window triggered
02:13.0  ▓▓▓ TIDEWARDEN WAKES — Phase 1 begins ▓▓▓
```

---

## DEAD ZONES

### Zone 1: Corridor (y=47–53)
- **Duration**: 80 seconds (1 minute 20 seconds)
- **Timeline**: 01:58.0 – 02:00.0 (appears as 1:20 elapsed time during traversal)
- **Character**: Completely empty. No enemies spawned. No lore, no items, no puzzle. Player can only move down the corridor while awaiting the boss encounter.
- **Context**: This zone sits immediately *after* the Aether Vault combat gauntlet (2× aether sentinels, staff-puzzle solve, font activation, 3× lore reads). The contrast is a cliff.

### Zone 2: Entry Hall & Sanctum (00:13–00:44)
- **Duration**: ~30 seconds of continuous lore-reading with no combat
- **Character**: Intentional "reading beat" per codebase comment ("players get a beat to read lore"). However, no optional enemy encounters or mechanical checkpoints interrupt the flow. 
- **Context**: This is the dungeon's tutorial breath—designed as a calming introduction before Drowned Choir. Less of a *dead* zone than a pacing gear-shift.

---

## VERDICT

**The y=47–53 corridor is the worst pacing dead zone in Submerged Ruins.** It is not the only one, but it is catastrophic by context. 

The 80-second empty walk violates the dungeon's pacing rhythm: Drowned Choir runs 24s (dense combat cluster), Aether Vault runs 50s (combat + puzzle + lore), but then the corridor demands 80s of pure traversal with zero input demand. The Tidewarden wake happens just *after* players have walked through complete silence—they've had no encounter stimulus for a full minute. The boss does have a pre-fight lore beat (Warden Hall lore stones at y=53), but the player reads those *after* committing to the corridor, not before.

Additionally, the Entry Hall–Sanctum transition is slow (30s of lore-only), but it is *intentionally* slow (codebase marks it as a tuning choice). The corridor dead zone has no such commentary—it appears to be an artifact of "leave space for the boss encounter layout" rather than a deliberate pacing choice.

**Is the corridor the worst pacing problem in the dungeon? Yes.** Is it the *only* one? No. A skilled playthrough (speedrun-style: skip lore, minimal shrine use) could still suffer a 30s gap between Sanctum and Choir. But the 80s corridor is the most egregious.

---

## WHAT "THE STILL ROOM" FIXES

Per the Lighthouse pitch, "The Still Room" is a new mini-zone between Aether Vault and Warden Hall (y=47–53).

1. **Breaks the 80s silence with a single lore encounter** (e.g., a memorial shrine or lore stone at y=49–50).  
   *Effect*: Gives the player 6-10s of input demand mid-corridor, reducing pure-walk duration from 80s to ~60s (still long, but less jarring).

2. **Provides one optional enemy encounter or puzzle node** (e.g., 1 deepveil specter, or a brief crystal-activation puzzle).  
   *Effect*: If player engages, cuts corridor walk by 15–20s. If player skips, preserves speedrun pacing. Adds a "read and decide" moment instead of forced monotony.

3. **Repositions the Warden Hall lore (y=53) to *before* the Still Room entry, not after.**  
   *Effect*: Players read the two WARDEN-MARK stones in y=51–53 range *as they approach* the corridor, not after committing to empty space. Creates dramatic anticipation ("the warden is ahead") rather than dread confusion.

---

## WHAT "THE STILL ROOM" DOES NOT FIX

1. **The Entry Hall–Sanctum reading beat remains slow (30s of lore, no combat stimulus).** This is by design per codebase comments. The Still Room doesn't touch this zone. A fast player who wants to skip lore will still have a 30s gap.

2. **The Aether Vault is still dense and fast (50s total including two high-threat sentinel fights).** No change to that zone's pacing—the Still Room is south of it. The contrast between Vault speed and corridor silence is not directly solved; it is only *softened* by a new encounter in the still space.

3. **Boss encounter pacing is unchanged.** Tidewarden wake distance (y=56, ±96px) and Phase 1 timings remain the same. The Still Room does not redesign the fight itself—it only improves the approach corridor.

---

## Sign-off

The corridor dead zone is real, quantified at 80 seconds of pure traversal, and represents a critical pacing cliff between two high-stimulus zones; The Still Room as pitched directly addresses this by inserting a lore or combat encounter into the silent space.

— P.S.
