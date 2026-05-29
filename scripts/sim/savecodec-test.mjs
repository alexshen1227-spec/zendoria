// Deterministic unit test for js/saveCodec.js. Run: node scripts/sim/savecodec-test.mjs
import { encodeSave, decodeSave, isEncoded } from '../../js/saveCodec.js';

let passed = 0, failed = 0;
function check(name, cond) { if (cond) passed++; else { failed++; console.error(`  FAIL: ${name}`); } }

const sample = {
    schemaVersion: 2,
    player: { x: 123.5, y: 88, health: 4, level: 7, skills: { edge: 2, hearty: 3 } },
    worldState: { flags: { hasBoat: true }, counters: { gold: 250 }, vars: { playerName: 'WANDERER' } },
    inventory: { capacity: 24, slots: [{ id: 'tideHerb', qty: 3 }] },
    enemyKillCounts: { total: 42, kinds: { blightworm: 10 } },
    unicode: 'Liríen — child of foam · ☼ ✦',
};

// round-trip
const enc = encodeSave(sample);
check('encode produces envelope', isEncoded(enc));
check('encode is not plain-readable', !enc.includes('WANDERER') && !enc.includes('hasBoat'));
const dec = decodeSave(enc);
check('round-trip deep equal', JSON.stringify(dec) === JSON.stringify(sample));
check('round-trip preserves unicode', dec.unicode === sample.unicode);
check('round-trip floats', dec.player.x === 123.5);
check('round-trip nested', dec.worldState.counters.gold === 250);

// legacy plain JSON still loads
const legacy = JSON.stringify(sample);
check('legacy not detected as encoded', !isEncoded(legacy));
const decLegacy = decodeSave(legacy);
check('legacy decodes', decLegacy && decLegacy.player.level === 7);

// tamper detection
const tampered = enc.slice(0, -4) + 'AAAA'; // corrupt the payload tail
const decT = decodeSave(tampered);
// either unreadable (null) or flagged __integrity failed — both are acceptable "caught"
check('tamper caught', decT === null || decT.__integrity === 'failed');

// garbage / empty
check('empty -> null', decodeSave('') === null);
check('garbage -> null', decodeSave('not json at all {[') === null);
check('non-string -> null', decodeSave(null) === null);

// determinism
check('encode deterministic', encodeSave(sample) === enc);

// large-ish payload
const big = { arr: Array.from({ length: 500 }, (_, i) => ({ id: i, v: `item-${i}`, n: i * 1.5 })) };
check('large round-trip', JSON.stringify(decodeSave(encodeSave(big))) === JSON.stringify(big));

console.log(`SaveCodec test: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
