// Validates data/*.json is in sync with the live modules AND that the overlay
// merge logic in js/gameData.js works. Run: node scripts/sim/gamedata-test.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { ENEMY_CONFIGS } from '../../js/enemy.js';
import { PLAYER_WEAPONS } from '../../js/player.js';
import { applyEnemyOverrides, applyWeaponOverrides } from '../../js/gameData.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const enemiesJson = JSON.parse(readFileSync(join(ROOT, 'data', 'enemies.json'), 'utf8'));
const weaponsJson = JSON.parse(readFileSync(join(ROOT, 'data', 'weapons.json'), 'utf8'));

let passed = 0, failed = 0;
function check(name, cond) { if (cond) passed++; else { failed++; console.error(`  FAIL: ${name}`); } }

// 1) extracted JSON must match the live defaults (no drift)
let drift = 0;
for (const [kind, fields] of Object.entries(enemiesJson.enemies)) {
    for (const [k, v] of Object.entries(fields)) {
        if (ENEMY_CONFIGS[kind][k] !== v) { drift++; console.error(`   drift: ${kind}.${k} json=${v} live=${ENEMY_CONFIGS[kind][k]}`); }
    }
}
check('enemies.json in sync with ENEMY_CONFIGS', drift === 0);

let wDrift = 0;
for (const [id, fields] of Object.entries(weaponsJson.weapons)) {
    for (const [k, v] of Object.entries(fields)) {
        if (PLAYER_WEAPONS[id][k] !== v) { wDrift++; console.error(`   drift: ${id}.${k}`); }
    }
}
check('weapons.json in sync with PLAYER_WEAPONS', wDrift === 0);

// 2) applying the in-sync data overlays zero changes (identical values)
const clone = JSON.parse(JSON.stringify(ENEMY_CONFIGS));
check('overlay of in-sync data = 0 changes', applyEnemyOverrides(clone, enemiesJson) === 0);

// 3) overlay actually overrides when values differ ("dynamic")
const c2 = { blightworm: { maxHealth: 3, contactDamage: 1 } };
const overlay = { enemies: { blightworm: { maxHealth: 99, contactDamage: 5 } } };
const n = applyEnemyOverrides(c2, overlay);
check('overlay overrides differing values', n === 2 && c2.blightworm.maxHealth === 99 && c2.blightworm.contactDamage === 5);

// 4) overlay rejects unknown enemies / non-numeric / unknown fields
const c3 = { blightworm: { maxHealth: 3 } };
check('overlay ignores unknown enemy', applyEnemyOverrides(c3, { enemies: { ghost: { maxHealth: 1 } } }) === 0);
check('overlay ignores non-number', applyEnemyOverrides(c3, { enemies: { blightworm: { maxHealth: 'lots' } } }) === 0 && c3.blightworm.maxHealth === 3);

// 5) weapon overlay incl. damageType string
const w = { shardfang: { damage: 1, damageType: 'physical' } };
const wn = applyWeaponOverrides(w, { weapons: { shardfang: { damage: 3, damageType: 'magic' } } });
check('weapon overlay applies number+string', wn === 2 && w.shardfang.damage === 3 && w.shardfang.damageType === 'magic');

// 6) defensive: null/garbage data
check('null data safe', applyEnemyOverrides(ENEMY_CONFIGS, null) === 0);
check('empty data safe', applyEnemyOverrides(ENEMY_CONFIGS, {}) === 0);

console.log(`GameData test: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
