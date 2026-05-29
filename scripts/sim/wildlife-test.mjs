// Unit test for js/wildlife.js. Run: node scripts/sim/wildlife-test.mjs
import { Wildlife, WILDLIFE_SPECIES } from '../../js/wildlife.js';

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

let passed = 0, failed = 0;
function check(name, cond) { if (cond) passed++; else { failed++; console.error(`  FAIL: ${name}`); } }

const player = { cx: 500, cy: 500 };

// spawns around anchor on first update
(() => {
    const w = new Wildlife(rng(1), WILDLIFE_SPECIES.driftmere);
    w.update(1 / 60, { player, timeOfDay: 0.5 });
    check('spawns critters', w.critters.length > 0);
    const near = w.critters.every((c) => Math.hypot(c.x - 500, c.y - 500) < w.spawnRadius + 5);
    check('critters spawn near anchor', near);
})();

// population: more at night, fewer in rain
(() => {
    const w = new Wildlife(rng(2), WILDLIFE_SPECIES.driftmere);
    w.update(1 / 60, { player, timeOfDay: 0.5, wet: false });
    const day = w.activeCount;
    w.update(1 / 60, { player, timeOfDay: 0.95, wet: false });
    const night = w.activeCount;
    check('more critters at night', night > day);
    w.update(1 / 60, { player, timeOfDay: 0.95, wet: true });
    check('fewer critters in rain', w.activeCount < night);
})();

// flee: critters very close to player move away over time
(() => {
    const w = new Wildlife(rng(3), WILDLIFE_SPECIES.driftmere);
    w.update(1 / 60, { player, timeOfDay: 0.5 });
    // force a critter right on top of the player
    w.critters[0].x = 500; w.critters[0].y = 503; w.critters[0].vx = 0; w.critters[0].vy = 0;
    for (let i = 0; i < 30; i++) w.update(1 / 60, { player, timeOfDay: 0.5 });
    const d = Math.hypot(w.critters[0].x - 500, w.critters[0].y - 500);
    check('critter flees player', d > 3);
})();

// stays bounded near anchor (recycle keeps them within cullRadius-ish)
(() => {
    const w = new Wildlife(rng(4), WILDLIFE_SPECIES.driftmere);
    for (let i = 0; i < 600; i++) w.update(1 / 60, { player, timeOfDay: 0.5 });
    const maxD = Math.max(...w.critters.slice(0, w.activeCount).map((c) => Math.hypot(c.x - 500, c.y - 500)));
    check('critters stay roughly local', maxD < w.cullRadius * 1.5);
    check('no NaN positions', w.critters.every((c) => Number.isFinite(c.x) && Number.isFinite(c.y)));
})();

// anchor follows player
(() => {
    const w = new Wildlife(rng(5), WILDLIFE_SPECIES.driftmere);
    w.update(1 / 60, { player: { cx: 100, cy: 200 }, timeOfDay: 0.5 });
    check('anchor follows player', w.anchor.x === 100 && w.anchor.y === 200);
})();

// determinism
(() => {
    const a = new Wildlife(rng(9), WILDLIFE_SPECIES.driftmere);
    const b = new Wildlife(rng(9), WILDLIFE_SPECIES.driftmere);
    for (let i = 0; i < 100; i++) { a.update(1 / 60, { player, timeOfDay: 0.5 }); b.update(1 / 60, { player, timeOfDay: 0.5 }); }
    check('deterministic positions', a.critters[0].x === b.critters[0].x && a.critters[0].y === b.critters[0].y);
})();

// predator-prey: predators spawn and eat prey over time
(() => {
    const w = new Wildlife(rng(7), WILDLIFE_SPECIES.driftmere, { predatorCount: 2 });
    for (let i = 0; i < 1200; i++) w.update(1 / 60, { player: { cx: 9999, cy: 9999 }, timeOfDay: 0.95 }); // player far away
    check('predators spawn', w.predators.length === 2);
    check('predators eat prey over time', w.preyEaten > 0);
    check('predators no NaN', w.predators.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));
    check('prey count stays stable (eaten = recycled, not removed)', w.critters.length === w.maxCount);
})();
// determinism incl. predators
(() => {
    const a = new Wildlife(rng(8), WILDLIFE_SPECIES.driftmere, { predatorCount: 1 });
    const b = new Wildlife(rng(8), WILDLIFE_SPECIES.driftmere, { predatorCount: 1 });
    for (let i = 0; i < 200; i++) { a.update(1 / 60, { player, timeOfDay: 0.95 }); b.update(1 / 60, { player, timeOfDay: 0.95 }); }
    check('predator sim deterministic', a.preyEaten === b.preyEaten && (a.predators[0]?.x === b.predators[0]?.x));
})();

// weather-forced migration is stable (no NaN / unbounded) under storm
(() => {
    const w = new Wildlife(rng(31), WILDLIFE_SPECIES.driftmere);
    for (let i = 0; i < 600; i++) w.update(1 / 60, { player, timeOfDay: 0.5, wet: true, stormy: true });
    check('storm migration finite', w.critters.every((c) => Number.isFinite(c.x) && Number.isFinite(c.y)));
    const maxD = Math.max(...w.critters.slice(0, Math.max(1, w.activeCount)).map((c) => Math.hypot(c.x - 500, c.y - 500)));
    check('storm migration stays bounded', maxD < w.cullRadius * 2);
})();

// startle scatters nearby critters outward, ignores far ones
(() => {
    const w = new Wildlife(rng(41), WILDLIFE_SPECIES.driftmere);
    w.update(1 / 60, { player, timeOfDay: 0.5 });
    w.critters[0].x = 510; w.critters[0].y = 500; w.critters[0].vx = 0; w.critters[0].vy = 0; // +10 x from (500,500)
    w.startle(500, 500, 70, 95);
    check('startle pushes nearby critter outward (+x)', w.critters[0].vx > 0 && Number.isFinite(w.critters[0].vx));
    w.critters[1].x = 9999; w.critters[1].y = 9999; w.critters[1].vx = 0;
    w.startle(500, 500, 70, 95);
    check('startle ignores far critters', w.critters[1].vx === 0);
})();

// accessibility: motion scale reduces / disables wildlife
(() => {
    const w = new Wildlife(rng(51), WILDLIFE_SPECIES.driftmere);
    w.update(1 / 60, { player, timeOfDay: 0.5, motion: 1 }); const full = w.activeCount;
    w.update(1 / 60, { player, timeOfDay: 0.5, motion: 0.4 }); const reduced = w.activeCount;
    w.update(1 / 60, { player, timeOfDay: 0.5, motion: 0 }); const none = w.activeCount;
    check('reducedMotion lowers wildlife count', reduced < full && reduced > 0);
    check('motionSickness zeroes wildlife', none === 0);
})();

// species variety present
check('3 species defined', Object.keys(WILDLIFE_SPECIES).length === 3);
check('species have colors', Object.values(WILDLIFE_SPECIES).every((s) => Array.isArray(s.colors) && s.colors.length));

console.log(`Wildlife test: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
