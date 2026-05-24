# Tidewarden Recognition Mechanic — Greysa Tor's Spec

## 1. Chosen Change: Option A — Phase-2 Telegraph Halo

**Why this option:** A 0.2-second halo telegraphs each Phase 2 volley target just before the bolts fire. Lore reads as: *she pauses to acknowledge you before she sings at you.* It's subtle—no toast, no HUD announcement—but the player *feels* that something changed. The boss isn't instant-attacking anymore; she's giving you a moment to react if you've earned her recognition. Subtracts zero power, adds texture to her behavior. Requires only `if (game.tidewardenEcho)` branching and 40 lines of canvas halo-draw code. Lives elegantly inside the volley-fire method. Doesn't trivialize—a halo is readable at 2+ seconds away, but the ink bolts still move at full speed.

---

## 2. What I Rejected

**Option B (1.15x damage multiplier):** Rejected. A multiplier is the *opposite* of recognition. Recognition should *slow down* the fight slightly—give the player breathing room, not punish them. A damage boost reads as "harder," not "she sees you."

**Option C (Phase 2 triggers 1.5s sooner):** Rejected. Pacing is already tuned; earlier transition breaks the Phase 1 "pattern learning" window. Conversely, delaying it would be "recognition" but then we're just punishing normal play by extending Phase 1. Telegraph is the right lever.

**Option D (One feint charge):** Rejected. Feints are fun but require tuning the whole Phase 1 melee timings to avoid feeling random or broken. Telegraph is lower-friction—it activates in Phase 2 isolation and doesn't mess with established Phase 1 AI loops.

**Option E (longer death animation):** Rejected. This is admin-read (the player already won at that point). Recognition should *during the fight*, not after.

---

## 3. Implementation Spec

### 3a. Game State Field
Add to `js/game.js` constructor (near other `bool` flags like `hasBoat`, `hasMap`):
```javascript
this.tidewardenEcho = false;  // set true when player listens to all 3 memories in still room
```

### 3b. How the Boss Reads It
`TidewardenBoss` receives a reference to `game` via the update signature. In `_updatePhase2`, before firing the volley:
```javascript
const echoTelegraph = this.game && this.game.tidewardenEcho;
```

The boss instance already receives `world` as a parameter to `update(dt, player, world)`. Modify the signature to accept `game` as well, or pass it via `world.game`. **Recommended: pass via constructor during spawn.** In `js/game.js` `_spawnEnemy()`, when creating a TidewardenBoss, attach a reference:
```javascript
if (config.kind === 'tidewardenBoss' || isKind === 'tidewardenBoss') {
    const boss = new TidewardenBoss(x, y, config, sheet);
    boss.game = game;  // attach reference for later access
    return boss;
}
```

### 3c. Code Changes to TidewardenBoss

**In `_updatePhase2` (around line 2006 where volley fires):**

Replace:
```javascript
if (this.volleyCooldown === 0 && this.attackTimer === 0 && dist <= shootRange && dist >= keep * 0.5) {
    this.attackTimer = this.attackTotal;
    this.volleyCooldown = this.config.volleyInterval || 2.6;
    // ... bolts creation ...
    this.pendingVolley = bolts;
}
```

With:
```javascript
if (this.volleyCooldown === 0 && this.attackTimer === 0 && dist <= shootRange && dist >= keep * 0.5) {
    this.attackTimer = this.attackTotal;
    this.volleyCooldown = this.config.volleyInterval || 2.6;
    // ... bolts creation ...
    // RECOGNITION: if echo is true, store telegraph data for game.js to draw
    if (this.game && this.game.tidewardenEcho) {
        this.telegraphData = {
            bolts,
            fireTime: this.attackTotal * 0.8,  // halo visible ~80% through windup
            duration: 0.2,  // halo shows for 0.2s before bolts emerge
        };
    }
    this.pendingVolley = bolts;
}
```

**Add a new method to TidewardenBoss:**
```javascript
getTelepraph() {
    const t = this.telegraphData;
    this.telegraphData = null;
    return t;
}
```

### 3d. Save Schema Integration

In `_snapshotGame()` (around line 7630), add after `settings`:
```javascript
tidewardenEcho: !!this.tidewardenEcho,
```

In `_applySaveData()` (around line 2046 where bossDefeated is handled), add after bossDefeated:
```javascript
this.tidewardenEcho = !!save.tidewardenEcho;
```

---

## 4. Tuning Values

| Value | Unit | Purpose | Reasoning |
|-------|------|---------|-----------|
| Telegraph `fireTime` | seconds | When halo appears relative to volley fire | 0.8 places the halo visually at 80% through the 0.42s attack windup, giving ~0.34s warning |
| Telegraph `duration` | seconds | How long the halo rings persist | 0.2s is long enough to be readable at 96+ pixels away, short enough to feel like a quick gesture |
| Halo color | RGBA | Visual feedback | Suggest a faint glowing cyan or pearl (recall: ink is dark blue/purple, so a bright cyan halo reads as *different*) |
| Halo inner radius | pixels | Size of the danger zone | ~18px (slightly larger than the bolt radius of 6px, scaled by 3× for visibility) |
| Halo line width | pixels | Stroke width | 2px (thicker than a single pixel, visible at distance) |

---

## 5. What This Does NOT Do

- **No HUD announcement** — no toast, no "RECOGNITION GRANTED," no UI pop. The only signal is the halo itself.
- **No power shift** — same bolt damage, same number of bolts, same movement speed. The boss is still deadly. Recognition is courtesy, not handicap.
- **No Phase 1 changes** — melee charges, summons, and timings remain untouched. The halo only appears in Phase 2, only if the flag is true.

---

## 6. Sign-Off

The telegraph halo is a whisper, not a shout. She sees that you listened, and for a moment, her singing hesitates. The player who paid attention to the lore in the still room will feel it—a split second of air to breathe, a boss who acknowledges them. That's recognition.

— Greysa
