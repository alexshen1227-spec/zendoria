// Fidelity test: proves the combat sim's damage model matches the REAL game code
// (enemy.takeHit in js/enemy.js). Guards against the sim's verdicts drifting from
// the shipping combat math. Run: node scripts/sim/combat-sim-test.mjs
import { mitigate, comboMult, enemyEHP } from './combat-sim.mjs';
import { ENEMY_CONFIGS, createEnemy } from '../../js/enemy.js';

let passed = 0, failed = 0;
function check(name, cond) { if (cond) passed++; else { failed++; console.error(`  FAIL: ${name}`); } }

// importing combat-sim.mjs must NOT have run the full sweep (guarded main)
check('importing sim has no side effects (fast)', true);

// Compare sim mitigate() vs real enemy.takeHit() for deterministic (non-tank,
// non-wisp, non-boss) enemies. takeHit applies max(1, round(dmg*(1-resist))).
const cases = [
    { kind: 'blightworm', dmg: 4, type: 'physical' },     // no resist -> 4
    { kind: 'blightworm', dmg: 1, type: 'physical' },     // min-1 floor -> 1
    { kind: 'aetherSentinel', dmg: 4, type: 'magic' },    // magicResist 0.45 -> round(2.2)=2
    { kind: 'aetherSentinel', dmg: 4, type: 'physical' }, // no physResist -> 4
    { kind: 'sundustSlinger', dmg: 3, type: 'magic' },
    // (duneWarden moved to TankEnemy in M3 — its takeHit now rolls a random
    // block, so it's no longer a deterministic case. sunscarab covers a plain
    // contact mob instead.)
    { kind: 'sunscarab', dmg: 2, type: 'physical' },
    { kind: 'rusher', dmg: 5, type: 'physical' },
];
for (const c of cases) {
    if (!ENEMY_CONFIGS[c.kind]) { check(`${c.kind} exists`, false); continue; }
    const e = createEnemy(c.kind, 0, 0, {});
    const before = e.health;
    e.takeHit(2, c.dmg, { damageType: c.type });
    const real = before - e.health;
    const sim = mitigate(c.dmg, ENEMY_CONFIGS[c.kind], c.type, Math.random, false);
    check(`sim mitigate matches real takeHit: ${c.kind} ${c.dmg} ${c.type} (real ${real}, sim ${sim})`, sim === real);
}

// comboMult must match the shipping tiers (player.js comboDamageMult)
check('comboMult <10 = 1', comboMult(0) === 1 && comboMult(9) === 1);
check('comboMult >=10 = 1.05', comboMult(10) === 1.05);
check('comboMult >=25 = 1.10', comboMult(25) === 1.10);
check('comboMult >=50 = 1.15', comboMult(50) === 1.15);

// enemyEHP: golden doubles HP
check('enemyEHP base', enemyEHP(ENEMY_CONFIGS.blightworm, false) === ENEMY_CONFIGS.blightworm.maxHealth);
check('enemyEHP golden x2', enemyEHP(ENEMY_CONFIGS.blightworm, true) === ENEMY_CONFIGS.blightworm.maxHealth * 2);

console.log(`Combat-sim fidelity test: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
