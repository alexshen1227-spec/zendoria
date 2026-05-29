// Unit test for js/screenShake.js + js/particleFx.js. Run: node scripts/sim/vfx-test.mjs
import { computeShakeOffset, ScreenShake } from '../../js/screenShake.js';
import { dustPuff, impactSparks, spellBurst, healSparkle, PARTICLE_PRESETS } from '../../js/particleFx.js';

let passed = 0, failed = 0;
function check(name, cond) { if (cond) passed++; else { failed++; console.error(`  FAIL: ${name}`); } }

// computeShakeOffset
check('zero magnitude -> no offset', (() => { const o = computeShakeOffset(0, 1.23, 1); return o.x === 0 && o.y === 0; })());
check('motionScale 0 -> no offset', (() => { const o = computeShakeOffset(5, 1.23, 0); return o.x === 0 && o.y === 0; })());
let maxAbs = 0;
for (let i = 0; i < 2000; i++) { const o = computeShakeOffset(3, i * 0.016, 1); maxAbs = Math.max(maxAbs, Math.abs(o.x), Math.abs(o.y)); }
check('offset bounded by ~magnitude*2', maxAbs <= 3 * 2 + 1); // amp = mag*2; rounded
check('offset non-trivial (it actually shakes)', maxAbs >= 2);
check('reducedMotion damps amplitude', (() => {
    let full = 0, red = 0;
    for (let i = 0; i < 500; i++) { full = Math.max(full, Math.abs(computeShakeOffset(4, i * 0.02, 1).x)); red = Math.max(red, Math.abs(computeShakeOffset(4, i * 0.02, 0.25).x)); }
    return red < full;
})());
check('deterministic for same time', computeShakeOffset(3, 2.5, 1).x === computeShakeOffset(3, 2.5, 1).x);

// ScreenShake trauma
const s = new ScreenShake(1.4, 8);
s.add(0.8);
check('trauma clamped <=1', (() => { s.add(0.5); return s.trauma <= 1; })());
check('trauma offset non-zero while high', (() => { s.t = 0.1; const o = s.offset(1); return Math.abs(o.x) + Math.abs(o.y) > 0; })());
s.update(1.0);
check('trauma decays', s.trauma < 1);
for (let i = 0; i < 100; i++) s.update(0.1);
check('trauma reaches 0', s.trauma === 0 && s.offset(1).x === 0);

// particle presets
for (const [name, fn] of Object.entries(PARTICLE_PRESETS)) {
    const cfg = fn();
    check(`${name}: valid count`, Number.isFinite(cfg.count) && cfg.count > 0);
    check(`${name}: colors array`, Array.isArray(cfg.colors) && cfg.colors.length > 0);
    check(`${name}: positive life`, cfg.life > 0);
    check(`${name}: has spread`, typeof cfg.spread === 'number');
}
check('spellBurst is radial', spellBurst().spread === Math.PI * 2);
check('healSparkle drifts up (neg gravity)', healSparkle().gravity < 0);
check('impactSparks honors angle', impactSparks(1.5).angle === 1.5);
check('dustPuff override count', dustPuff({ count: 3 }).count === 3);

console.log(`VFX test: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
