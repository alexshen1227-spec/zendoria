// Unit test for AmbientNpc wandering (js/npc.js). Run: node scripts/sim/npc-wander-test.mjs
import { AmbientNpc } from '../../js/npc.js';

let passed = 0, failed = 0;
function check(name, cond) { if (cond) passed++; else { failed++; console.error(`  FAIL: ${name}`); } }

const def = { id: 'tester', name: 'Tester', x: 100, y: 100 };
const openWorld = { collidesStatic: () => false };   // everywhere walkable
const wallWorld = { collidesStatic: () => true };    // everywhere blocked

// roams within leash over time (day, no player nearby)
(() => {
    const npc = new AmbientNpc(def, {});
    let moved = false, maxDrift = 0;
    for (let i = 0; i < 60 * 40; i++) {
        if (npc.update(1 / 60, openWorld, { timeOfDay: 0.5 }) === true) moved = true;
        maxDrift = Math.max(maxDrift, Math.hypot(npc.x - 100, npc.y - 100));
    }
    check('npc roams (moves) on open ground', moved);
    check('npc stays within its leash', maxDrift <= npc.leash + 6);
    check('home preserved', npc.homeX === 100 && npc.homeY === 100);
    check('no NaN position', Number.isFinite(npc.x) && Number.isFinite(npc.y));
    check('update returns a boolean', typeof npc.update(1 / 60, openWorld, { timeOfDay: 0.5 }) === 'boolean');
})();

// blocked terrain: NPC never moves into walls
(() => {
    const npc = new AmbientNpc(def, {});
    for (let i = 0; i < 600; i++) npc.update(1 / 60, wallWorld, { timeOfDay: 0.5 });
    check('blocked NPC stays put', npc.x === 100 && npc.y === 100);
})();

// pauses when the player is within talking distance
(() => {
    const npc = new AmbientNpc(def, {});
    let movedNearPlayer = false;
    for (let i = 0; i < 600; i++) {
        if (npc.update(1 / 60, openWorld, { timeOfDay: 0.5, player: { cx: 108, cy: 112 } }) === true) movedNearPlayer = true;
    }
    check('NPC pauses near the player (dialogue-safe)', !movedNearPlayer && npc.x === 100);
})();

// canRoam:false keeps the NPC stationary
(() => {
    const npc = new AmbientNpc({ ...def, canRoam: false }, {});
    let moved = false;
    for (let i = 0; i < 600; i++) if (npc.update(1 / 60, openWorld, { timeOfDay: 0.5 }) === true) moved = true;
    check('canRoam:false stays stationary', !moved);
})();

// at night a displaced NPC heads home
(() => {
    const npc = new AmbientNpc(def, {});
    npc.x = 130; npc.y = 130;            // displaced from home (100,100)
    const before = Math.hypot(npc.x - 100, npc.y - 100);
    for (let i = 0; i < 300; i++) npc.update(1 / 60, openWorld, { timeOfDay: 0.95 });
    const after = Math.hypot(npc.x - 100, npc.y - 100);
    check('night: NPC ambles back toward home', after < before);
})();

// no world (e.g. not provided) -> safe no-op, no throw
(() => {
    const npc = new AmbientNpc(def, {});
    let err = null; try { npc.update(1 / 60); npc.update(1 / 60, null, {}); } catch (e) { err = String(e); }
    check('update without world is safe', err === null && npc.x === 100);
})();

console.log(`NPC wander test: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
