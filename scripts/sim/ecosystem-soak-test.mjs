// Soak/robustness test: run the full living-world sim for HOURS of simulated game
// time and assert it never drifts into NaN / unbounded / invalid state. The
// ecosystem + wildlife run continuously during play, so long-run stability matters.
// Run: node scripts/sim/ecosystem-soak-test.mjs
import { EcosystemManager } from '../../js/ecosystem.js';
import { Wildlife, WILDLIFE_SPECIES } from '../../js/wildlife.js';

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

let passed = 0, failed = 0;
function check(name, cond) { if (cond) passed++; else { failed++; console.error(`  FAIL: ${name}`); } }

const eco = new EcosystemManager({ seed: 2026 });
const wild = new Wildlife(rng(2026), WILDLIFE_SPECIES.driftmere, { predatorCount: 2 });

// Simulate ~2 hours of game time at 60fps. The player wanders (moving anchor),
// day cycles, weather changes — the realistic continuous-play scenario.
const dt = 1 / 60;
const STEPS = 2 * 60 * 60 * 60; // 2h * 3600s * 60fps  (= 432,000 steps)
let px = 500, py = 500;
let bad = 0;
const finite = (v) => Number.isFinite(v);

for (let i = 0; i < STEPS; i++) {
    const t = (i / (60 * 480)) % 1;            // day cycle (480s) normalized
    eco.update(dt, t);
    // player meanders so the wildlife anchor moves like real play
    px += Math.sin(i * 0.0007) * 0.6;
    py += Math.cos(i * 0.0005) * 0.6;
    wild.update(dt, { player: { cx: px, cy: py }, wet: eco.weather.isWet, stormy: eco.weather.state === 'storm', timeOfDay: t });

    // sample-check every ~10s of game time to keep it fast
    if (i % 600 === 0) {
        for (const g of Object.values(eco.economy.goods)) if (!finite(g.supply) || !finite(g.demand) || g.supply < 0) bad++;
        for (const c of wild.critters) if (!finite(c.x) || !finite(c.y) || !finite(c.vx)) bad++;
        for (const p of wild.predators) if (!finite(p.x) || !finite(p.y)) bad++;
    }
}

check('no NaN/negative state across 2h soak', bad === 0);
// economy prices remain sane after hours of events/weather
const prices = Object.values(eco.economy.snapshot());
check('prices bounded after soak', prices.every((p) => p >= 1 && p < 1000));
// territories all valid factions
check('territories valid after soak', Object.values(eco.factions.territories).every((o) => eco.factions.factions.includes(o)));
// wildlife stayed local to the (moved) anchor — no runaway dispersal
const maxD = Math.max(...wild.critters.slice(0, Math.max(1, wild.activeCount)).map((c) => Math.hypot(c.x - px, c.y - py)));
check('wildlife stayed local after soak', maxD < wild.cullRadius * 2);
// the food chain actually ran
check('predators ate prey over the soak', wild.preyEaten > 10);
// weather is a valid state
check('weather valid after soak', ['clear', 'rain', 'storm'].includes(eco.weather.state));
// determinism: a second identical soak (shorter) matches
(() => {
    const a = new EcosystemManager({ seed: 7 }); const b = new EcosystemManager({ seed: 7 });
    for (let i = 0; i < 50000; i++) { a.update(dt, (i / 28800) % 1); b.update(dt, (i / 28800) % 1); }
    check('long-run determinism holds', JSON.stringify(a.serialize()) === JSON.stringify(b.serialize()));
})();

console.log(`Ecosystem soak test: ${passed} passed, ${failed} failed  (simulated 2h game-time)`);
process.exit(failed ? 1 : 0);
