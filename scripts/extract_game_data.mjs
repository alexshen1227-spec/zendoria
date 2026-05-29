// Extract tunable game data from the live JS modules into external JSON assets.
// Run:  node scripts/extract_game_data.mjs
// Out:  data/enemies.json, data/weapons.json, data/progression.json
//
// These JSONs become an editable, external source of truth for BALANCE values.
// At boot, js/gameData.js loads them and overlays the values onto the baked-in
// defaults (defensive: missing/invalid file -> defaults are kept). Only numeric
// tuning fields are extracted — art/animation/hitbox data stays in the JS module
// because it is coupled to sprite sheets, not balance.

import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { writeFileSync, mkdirSync } from 'node:fs';

import { ENEMY_CONFIGS } from '../js/enemy.js';
import { PLAYER_WEAPONS, xpToNextLevel, MAX_PLAYER_LEVEL } from '../js/player.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'data');
mkdirSync(DATA_DIR, { recursive: true });

// Balance fields worth externalising per enemy (everything else — sprites,
// hitboxes, animation frames, knockback feel — stays in js/enemy.js).
const ENEMY_TUNING_FIELDS = [
    'maxHealth', 'xpReward', 'wanderSpeed', 'chaseSpeed', 'aggroRadius', 'loseRadius',
    'contactDamage', 'attackCooldown', 'physicalResist', 'magicResist',
    'blockChance', 'blockReduction', 'projectileDamage', 'arrowDamage', 'veiledPhysicalMult',
];

const enemies = {};
for (const [kind, cfg] of Object.entries(ENEMY_CONFIGS)) {
    const row = {};
    for (const f of ENEMY_TUNING_FIELDS) {
        if (typeof cfg[f] === 'number') row[f] = cfg[f];
    }
    enemies[kind] = row;
}

const WEAPON_TUNING_FIELDS = ['damage', 'cooldown', 'attackDuration', 'critChance', 'damageType', 'manaCost'];
const weapons = {};
for (const [id, w] of Object.entries(PLAYER_WEAPONS)) {
    const row = {};
    for (const f of WEAPON_TUNING_FIELDS) {
        if (w[f] !== undefined) row[f] = w[f];
    }
    weapons[id] = row;
}

const progressionTable = [];
for (let lvl = 1; lvl < MAX_PLAYER_LEVEL; lvl++) {
    progressionTable.push({ level: lvl, xpToNext: xpToNextLevel(lvl) });
}
const progression = {
    maxLevel: MAX_PLAYER_LEVEL,
    // The shipping curve is xpToNextLevel(L) = L*40 + L*L*6. Coefficients exposed
    // for transparency/editing; the precomputed table mirrors the live function.
    curve: { linear: 40, quadratic: 6 },
    table: progressionTable,
};

const header = { _generated: 'scripts/extract_game_data.mjs', _note: 'Edit to retune; js/gameData.js overlays these at boot. Numeric fields only.' };
writeFileSync(join(DATA_DIR, 'enemies.json'), JSON.stringify({ ...header, enemies }, null, 2));
writeFileSync(join(DATA_DIR, 'weapons.json'), JSON.stringify({ ...header, weapons }, null, 2));
writeFileSync(join(DATA_DIR, 'progression.json'), JSON.stringify({ ...header, progression }, null, 2));

console.log(`Extracted: ${Object.keys(enemies).length} enemies, ${Object.keys(weapons).length} weapons, ${progressionTable.length} levels -> data/*.json`);
