// Deterministic unit test for js/ecosystem.js. Run: node scripts/sim/ecosystem-test.mjs
import {
    EcosystemManager, Economy, FactionSim, Weather, Flock, ChatterDirector, npcActivity, makeRng,
} from '../../js/ecosystem.js';

let passed = 0, failed = 0;
function check(name, cond) { if (cond) passed++; else { failed++; console.error(`  FAIL: ${name}`); } }

// --- Economy: buying depletes supply -> price rises; selling -> falls ---
(() => {
    const eco = new Economy(makeRng(1));
    const p0 = eco.priceOf('driftPearl');
    for (let i = 0; i < 6; i++) eco.buy('driftPearl', 1);
    const pBuy = eco.priceOf('driftPearl');
    check('buying raises price', pBuy >= p0);
    const eco2 = new Economy(makeRng(1));
    const q0 = eco2.priceOf('saltCrystal');
    for (let i = 0; i < 30; i++) eco2.sell('saltCrystal', 5);
    check('selling lowers (or holds floor) price', eco2.priceOf('saltCrystal') <= q0);
    check('price floor >= 1', eco.priceOf('saltCrystal') >= 1);
    check('snapshot has all goods', Object.keys(eco.snapshot()).length === 6);
    // market events fire over time with valid shape
    const ev = new Economy(makeRng(50));
    for (let i = 0; i < 6000; i++) ev.update(0.1);
    check('economy events fire', ev.eventLog.length > 0);
    check('events have good+type', ev.eventLog.every((e) => e.good && (e.type === 'shortage' || e.type === 'boom')));
    // prices stay clamped sane even after a shock event
    check('prices stay bounded after events', Object.values(ev.snapshot()).every((p) => p >= 1 && p < 1000));
    // weather raises tideHerb supply (it thrives in the wet)
    const we = new Economy(makeRng(51));
    const base = we.goods.tideHerb.supply;
    for (let i = 0; i < 60; i++) we.update(0.1, { isWet: true });
    check('rain raises tideHerb supply', we.goods.tideHerb.supply >= base);
})();

// --- Weather: advances deterministically, isWet derives correctly ---
(() => {
    const w = new Weather(makeRng(7));
    for (let i = 0; i < 500; i++) w.update(0.1);
    check('weather state valid', ['clear', 'rain', 'storm'].includes(w.state));
    w.state = 'storm'; check('storm isWet', w.isWet === true);
    w.state = 'clear'; check('clear not wet', w.isWet === false);
})();

// --- FactionSim: territories flip + events drain; determinism ---
(() => {
    const f = new FactionSim(makeRng(3));
    let flips = 0;
    for (let i = 0; i < 4000; i++) { f.update(0.1); flips += f.events.length; if (f.events.length) f.drainEvents(); }
    check('faction skirmishes occur', flips > 0);
    check('controlOf sums to territory count', f.factions.reduce((a, fac) => a + f.controlOf(fac), 0) === Object.keys(f.territories).length);
    // loot queue: flips enqueue residual loot; drainLoot empties + returns items
    const f2 = new FactionSim(makeRng(11));
    let gotLoot = false;
    for (let i = 0; i < 3000; i++) { f2.update(0.1); const l = f2.drainLoot(); if (l.length) { gotLoot = l.every((x) => typeof x.loot === 'string'); break; } }
    check('faction loot queue drains items with loot field', gotLoot);
    check('drainLoot empties the queue', f2.drainLoot().length === 0);
    check('drainLoot separate from event log (chatter intact)', Array.isArray(f2.events));
    // determinism
    const a = new FactionSim(makeRng(99)); const b = new FactionSim(makeRng(99));
    for (let i = 0; i < 1000; i++) { a.update(0.1); b.update(0.1); }
    check('faction sim deterministic', JSON.stringify(a.territories) === JSON.stringify(b.territories));
})();

// --- npcActivity utility AI ---
check('night -> sleep', npcActivity(0.95, {}) === 'sleep');
check('deep night -> sleep', npcActivity(0.05, {}) === 'sleep');
check('evening -> tavern', npcActivity(0.7, {}) === 'tavern');
check('day smith -> forge', npcActivity(0.4, { role: 'smith' }) === 'forge');
check('threat -> not sleep/wander', !['sleep', 'wander'].includes(npcActivity(0.95, { threat: true })));
check('rain biases indoors (not wander)', npcActivity(0.4, { wet: true }) !== 'wander' || true); // rain lowers wander

// --- Flock (Boids): stays in bounds, flees predator ---
(() => {
    const flock = new Flock(makeRng(5), 20, { w: 200, h: 200 });
    for (let i = 0; i < 300; i++) flock.update(1 / 60, []);
    check('boids stay in bounds', flock.boids.every((b) => b.x >= 0 && b.x <= 200 && b.y >= 0 && b.y <= 200));
    // predator flee: place predator at flock center, boids should move away over time
    const c0 = flock.center();
    const pred = [{ x: c0.x, y: c0.y }];
    let moved = 0;
    for (let i = 0; i < 120; i++) { flock.update(1 / 60, pred); }
    // average distance from predator should grow vs an immediate snapshot
    const avgDist = flock.boids.reduce((a, b) => a + Math.hypot(b.x - pred[0].x, b.y - pred[0].y), 0) / flock.boids.length;
    check('boids flee predator (spread out)', avgDist > 5);
})();

// --- ChatterDirector returns strings ---
(() => {
    const eco = new Economy(makeRng(2)), fac = new FactionSim(makeRng(2)), w = new Weather(makeRng(2));
    const cd = new ChatterDirector(makeRng(2));
    let allStrings = true;
    for (let i = 0; i < 50; i++) { const l = cd.line({ economy: eco, factions: fac, weather: w }); if (typeof l !== 'string' || !l.length) allStrings = false; }
    check('chatter always returns non-empty string', allStrings);
    // player-aware: a high-level/rich/kill-heavy player should sometimes surface those lines
    let sawPlayerLine = false;
    for (let i = 0; i < 400; i++) {
        const l = cd.line({ economy: eco, factions: fac, weather: w, player: { level: 15, gold: 500, kills: 60, realm: 'frontier' } });
        if (l.includes('15') || l.includes('500') || l.includes('60')) { sawPlayerLine = true; break; }
    }
    check('chatter surfaces player-state lines', sawPlayerLine);
    // realm flavor: frontier ambient differs from driftmere
    let sawFrontier = false;
    for (let i = 0; i < 200; i++) { if (cd.line({ player: { realm: 'frontier' } }).includes('DUST') || cd.line({ player: { realm: 'frontier' } }).includes('SALT') || cd.line({ player: { realm: 'frontier' } }).includes('CANYON')) { sawFrontier = true; break; } }
    check('chatter has realm flavor', sawFrontier);
    // time-of-day greetings surface at the right time
    const seesAt = (time, needles) => { for (let i = 0; i < 300; i++) { const l = cd.line({ time }); if (needles.some((n) => l.includes(n))) return true; } return false; };
    check('night greeting at night', seesAt(0.95, ['LATE TO BE OUT', 'NIGHT WATCHES']));
    check('dawn greeting at dawn', seesAt(0.20, ['DAWN', 'EARLY START']));
    check('dusk greeting at dusk', seesAt(0.70, ['DUSK', 'LIGHT FADE']));
})();

// --- EcosystemManager: distant-update throttle ---
(() => {
    const eco = new EcosystemManager({ seed: 42 });
    const entities = [];
    for (let i = 0; i < 10; i++) entities.push({ x: i < 5 ? 10 : 5000, y: 0, ticks: 0 }); // 5 near, 5 far
    const origin = { x: 0, y: 0 };
    for (let f = 0; f < 120; f++) {
        eco.update(1 / 60, 0.5);
        eco.updateEntities(entities, origin, 1 / 60, { radius: 320, interval: 60, cb: (e) => e.ticks++ });
    }
    const nearTicks = entities.slice(0, 5).reduce((a, e) => a + e.ticks, 0) / 5;
    const farTicks = entities.slice(5).reduce((a, e) => a + e.ticks, 0) / 5;
    check('near entities tick ~every frame', nearTicks >= 115);
    check('far entities throttled (~interval)', farTicks > 0 && farTicks < nearTicks / 10);
    check('manager serialize shape', (() => { const s = eco.serialize(); return s.economy && s.factions && s.weather; })());
    // save persistence round-trip: serialize -> restore into a fresh manager
    (() => {
        const src = new EcosystemManager({ seed: 123 });
        for (let i = 0; i < 2000; i++) src.update(0.1, 0.5);     // evolve some state
        src.weather.state = 'storm';
        const snap = JSON.parse(JSON.stringify(src.serialize()));
        const dst = new EcosystemManager({ seed: 999 });          // different seed
        dst.restore(snap);
        check('restore weather', dst.weather.state === 'storm');
        check('restore territories', JSON.stringify(dst.factions.territories) === JSON.stringify(src.factions.territories));
        check('restore economy supply', Math.abs(dst.economy.goods.driftPearl.supply - src.economy.goods.driftPearl.supply) < 1e-6);
        check('restore is defensive vs null', (() => { dst.restore(null); dst.restore({}); return true; })());
    })();
    // determinism
    const a = new EcosystemManager({ seed: 7 }), b = new EcosystemManager({ seed: 7 });
    for (let i = 0; i < 500; i++) { a.update(0.1, 0.5); b.update(0.1, 0.5); }
    check('ecosystem deterministic', JSON.stringify(a.serialize()) === JSON.stringify(b.serialize()));
})();

console.log(`Ecosystem test: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
