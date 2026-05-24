# THE CARTOGRAPHER OF ECHOES — SPATIAL PLACEMENT

The Cartographer of Echoes moves between realms like a solitary lighthouse — always where the player's journey intensifies, never where she blocks it. Arwen does not walk; she materializes at the threshold of each realm's lore constellation. This placement honors her function as a *witness to pattern recognition*, not a quest-giver or obstacle.

---

## 1. DRIFTMERE ISLE PLACEMENT

**Coordinates:** `18 * TILE, 14 * TILE` (col 18, row 14)

**Location:** North Cove, the isolated promontory on the northwest coast

**Why Here:**
- North Cove is a named landmark (already in the fullscreen map) that feels like a *threshold place* — reachable from the main island by natural traversal but set apart enough to feel discovered rather than stumbled upon.
- A lore-stone sits at `(18 * TILE + 8, 14 * TILE + 8)` at the same location. Arwen *stands beside the stone she is about to recognize the player has started reading*.
- Isolated from fixed enemy spawns and NPC nodes — no Blightworms within 5 tiles, no competing NPCs.
- Players reaching North Cove are already showing a willingness to explore; they are her ideal audience.

---

## 2. FRONTIER PLACEMENT

**Coordinates:** `25 * TILE, 50 * TILE` (col 25, row 50)

**Location:** Salt Flats Crossroads (northern edge of the salt biome, near the crossroads lore-stone and salt shrine)

**Why Here:**
- The crossroads lore-stone sits at (50*TILE, 50*TILE) and is named "FOUR WINDS MEET HERE" — a natural place for a cartographer to stand and mark the player's arrival into the Frontier proper.
- Arwen's position near (25*TILE, 50*TILE) places her in the salt flats themselves, isolated from the canyon and central landing zones, but reachable during natural exploration after the Driftmere gate.
- The salt shrine sits at (36*TILE, 54*TILE); her placement near the salt region's northwest corner feels like a lonely outpost — *she has been waiting in the emptiness for a reader to arrive*.
- No fixed enemies within 5 tiles. The nearest tactical archer spawn node is at (25*TILE, 52*TILE), which is 2 rows south and can be avoided if her collider is kept tight.
- The location reads as a transition threshold: player enters the Frontier, moves west past the initial enemies, and discovers her standing alone in the flats.

---

## 3. SUBMERGED RUINS PLACEMENT

**Coordinates:** `18 * TILE, 7 * TILE` (col 18, row 7)

**Location:** Tide Gate threshold, interior side (just inside the exit portal)

**Why Here:**
- Arwen greets the player at the moment they cross into the deepest realm. The placement reads as *she has been expecting you here all along*.
- This sits at the top of the Entry Hall, 2 rows down from the exit portal itself. The player passes this exact tile when moving from the portal into the dungeon proper — a natural pause point for dialog.
- Avoids Vess's still room (cols 8-16, rows 48-49) entirely. Arwen and Vess do not occupy the same sacred space; they are different kinds of keepers.
- No fixed enemies in the Entry Hall. The Drowned Choir combat zone starts at row 24.
- The placement establishes the Entry Hall as a safe lore-reading zone — *The Cartographer stands guard over the threshold, holding the player's gaze before the first real trial*.

---

## 4. REALM PERSISTENCE & IMPLEMENTATION NOTE

Arwen does not physically walk between realms. When the player crosses a realm boundary (Driftmere → Frontier or Frontier → Submerged), her previous instance despawns and her new instance spawns. This mimics the behavior of other realm-specific NPCs like Elara (Driftmere only) and Vess (Submerged only).

In `js/world.js`, add three `npcSpawns` entries:
- `_setupDriftmere()`: one entry for Arwen at North Cove
- `_setupFrontier()`: one entry for Arwen at Salt Pilgrim Outpost
- `_setupSubmerged()`: one entry for Arwen at the Tide Gate threshold

Dialog and animation state can reference `game.loreStoneCount` to select appropriate dialog lines (early / midway / late constellation states), as already defined in `brann-vex-cartographer.md`.

---

## 5. VISUAL SIGNAL AT EACH LOCATION

Before the player talks to Arwen, what do they *see*?

**Driftmere:** A faint aether shimmer (matching the accent color `#8effec`) outlined against the lore-stone itself — as if the stone is *humming* recognition of a reader nearby.

**Frontier:** A heat-shimmer or mirage-warp effect, with Arwen's silhouette flickering at the edge of visibility, watching the dunes shift — she is halfway between solid and echo.

**Submerged:** A single column of upwelling aether-light spiraling down from the Tide Gate portal above, with Arwen standing motionless in its center — as if the portal itself has *called her down*.

---

## 6. CONSTRAINT VERIFICATION

| Constraint | Driftmere (18, 14) | Frontier (25, 50) | Submerged (18, 7) |
|---|---|---|---|
| **Does not block existing path** | ✓ North Cove is off the main route | ✓ Salt flats are optional exploration; no mandatory crossing | ✓ Entry Hall is wide; 2-tile spacing from portal |
| **Visible from natural direction** | ✓ Player approaches from the south along the northern coast | ✓ Player traverses the Frontier west; she is visible across the salt terrain | ✓ Player faces downward into the dungeon; Arwen is at eye level |
| **No enemy spawn within 5 tiles** | ✓ Nearest spawn node is at row 18+ | ✓ Tactical archer node at (25*TILE, 52*TILE) is 2 rows away; safe | ✓ Entry Hall combat-free; Choir starts row 24+ |
| **Uses lantern-keeper sprite variant** | ✓ Can reuse Cornelius base model | ✓ Can reuse Cornelius base model | ✓ Matches Vess thematically; same variant |

---

The Cartographer of Echoes stands in three doorways: one of earth, one of sand, one of water. She does not open the doors. She simply *notices when someone walks through who knows to pause and listen*.

— The Architect
