// Deterministic unit test for js/items.js. Run: node scripts/sim/items-test.mjs
import { Inventory, useItem, getItemDef, ITEM_DEFS, drawItemIcon } from '../../js/items.js';
import { WorldState } from '../../js/worldState.js';

let passed = 0, failed = 0;
function check(name, cond) { if (cond) passed++; else { failed++; console.error(`  FAIL: ${name}`); } }

// registry
check('foamBread defined', !!getItemDef('foamBread'));
check('unknown undefined', getItemDef('nope') === null);
check('all defs have id/name/type/rarity', Object.values(ITEM_DEFS).every((d) => d.id && d.name && d.type && d.rarity));

// code-native icon atlas: every registered item renders a colored, transparent
// silhouette inside the requested bounds without needing browser canvas APIs.
for (const def of Object.values(ITEM_DEFS)) {
    const fills = [];
    const ctx = {
        fillStyle: '',
        save() {},
        restore() {},
        fillRect(x, y, w, h) { fills.push({ x, y, w, h, color: this.fillStyle }); },
    };
    drawItemIcon(ctx, def, 4, 7, 12);
    check(`${def.id} has detailed icon`, fills.length >= 8 && new Set(fills.map((f) => f.color)).size >= 3);
    check(`${def.id} icon stays in bounds`, fills.every((f) => f.x >= 4 && f.y >= 7 && f.x + f.w <= 16 && f.y + f.h <= 19));
    check(`${def.id} icon keeps transparent corners`, !fills.some((f) => f.x === 4 && f.y === 7));
}

// stacking
const inv = new Inventory(4);
check('add stackable', inv.add('foamBread', 5) === 5 && inv.count('foamBread') === 5);
check('stack respects maxStack (9) across slots', (() => { inv.add('foamBread', 6); return inv.count('foamBread') === 11; })());
check('two slots used for 11 of maxStack-9', inv.slots.filter((s) => s.id === 'foamBread').length === 2);

// non-stackable takes its own slot
check('add non-stackable key', inv.add('wardenSigil', 1) === 1);
check('non-stackable maxStack 1', getItemDef('wardenSigil').stackable === false);

// capacity limit
const small = new Inventory(2);
check('capacity caps stacks', small.add('saltCrystal', 250) === 198); // 2 slots * 99

// remove
check('remove partial', inv.remove('foamBread', 3) === 3 && inv.count('foamBread') === 8);
check('remove more than have', inv.remove('foamBread', 999) === 8 && inv.count('foamBread') === 0);
check('has', inv.has('wardenSigil', 1) === true);

// useItem effects
const player = { health: 1, maxHealth: 5, mana: 0, maxMana: 5 };
const ws = new WorldState();
check('heal consumes + heals', (() => { const r = useItem('tideHerb', { player, worldState: ws }); return r.consumed && player.health === 3; })());
check('heal at full not consumed', (() => { player.health = 5; const r = useItem('tideHerb', { player, worldState: ws }); return r.consumed === false; })());
check('mana restore', (() => { const r = useItem('emberDraught', { player, worldState: ws }); return r.consumed && player.mana === 3; })());
check('gold pouch', (() => { const before = ws.gold; const r = useItem('goldPouch', { player, worldState: ws }); return r.consumed && ws.gold === before + 25; })());
check('key sets flag, not consumed', (() => { const r = useItem('wardenSigil', { player, worldState: ws }); return ws.getFlag('hasWardenSigil') && r.consumed === false; })());
check('material has no effect', useItem('saltCrystal', { player, worldState: ws }).consumed === false);

// serialize/restore (drops undefined items defensively)
inv.add('driftPearl', 7);
const snap = inv.serialize();
snap.slots.push({ id: 'deletedItem', qty: 3 }); // simulate removed content
const inv2 = new Inventory();
inv2.restore(snap);
check('restore keeps valid', inv2.count('driftPearl') === 7);
check('restore drops invalid', inv2.count('deletedItem') === 0);

console.log(`Items test: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
