// js/ecosystem.js — "living world" background simulation.
//
// A self-contained, DETERMINISTIC (seeded) simulation layer that makes the world
// feel alive without disturbing the existing, working entities. It runs as a
// background tick the Game drives; the Game queries it for prices, chatter lines,
// NPC activity, etc. The heavy/visible parts (live wildlife, NPC pathfinding) are
// provided as ready, tested sim primitives (Flock, NpcSchedule) that content can
// embody when desired — see ECOSYSTEM notes at the bottom.
//
// Subsystems (matching the overhaul brief):
//   * Weather        — clear/rain/storm cycle; other systems react to it
//   * Economy        — town supply/demand; resource depletion moves merchant prices
//   * FactionSim     — off-screen territory skirmishes that drop residual loot
//   * NpcSchedule    — utility-AI daily routine (sleep/forge/tavern) vs time+weather+threat
//   * Flock          — Boids predator/prey flocking + fleeing (wildlife primitive)
//   * ChatterDirector— context-aware NPC text-bubble lines from world events
//   * Distant-update throttling — far entities tick every N frames (perf directive)
//
// No engine deps — fully unit-testable under Node.

// --- seeded PRNG (mulberry32) so the whole sim is reproducible ---
function makeRng(seed) {
    let a = seed >>> 0;
    return function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ---------------------------------------------------------------------------
// Weather — drifts between states; rain/darkness influence AI + chatter.
// ---------------------------------------------------------------------------
export class Weather {
    constructor(rng) {
        this.rng = rng;
        this.state = 'clear';            // clear | rain | storm
        this.timer = 18 + rng() * 30;    // seconds until next roll
    }
    update(dt) {
        this.timer -= dt;
        if (this.timer > 0) return;
        const r = this.rng();
        // Markov-ish: mostly clear, sometimes rain, rarely storm.
        if (this.state === 'clear') this.state = r < 0.25 ? 'rain' : 'clear';
        else if (this.state === 'rain') this.state = r < 0.45 ? 'clear' : (r < 0.6 ? 'storm' : 'rain');
        else this.state = r < 0.7 ? 'rain' : 'clear';
        this.timer = 18 + this.rng() * 36;
    }
    get isWet() { return this.state === 'rain' || this.state === 'storm'; }
    serialize() { return { state: this.state, timer: this.timer }; }
    restore(d) {
        if (!d) return;
        if (['clear', 'rain', 'storm'].includes(d.state)) this.state = d.state;
        if (Number.isFinite(d.timer)) this.timer = d.timer;
    }
}

// ---------------------------------------------------------------------------
// Economy — per-good supply & demand. Price rises as supply falls / demand rises.
// Buying depletes supply (price up); selling adds supply (price down); both
// regress toward equilibrium over time so the market breathes.
// ---------------------------------------------------------------------------
export class Economy {
    constructor(rng, goods) {
        this.rng = rng;
        this.goods = {};
        // goods: { id: { base, supply, demand } }
        for (const [id, g] of Object.entries(goods || DEFAULT_GOODS)) {
            this.goods[id] = { base: g.base, supply: g.supply, demand: g.demand, eqSupply: g.supply, eqDemand: g.demand };
        }
        this.ids = Object.keys(this.goods);
        this.eventTimer = 45 + rng() * 35;
        this.eventLog = []; // recent {good, type:'shortage'|'boom'} for chatter
    }
    update(dt, weather) {
        for (const g of Object.values(this.goods)) {
            // supply regenerates toward equilibrium; demand drifts randomly + regresses
            g.supply += (g.eqSupply - g.supply) * 0.05 * dt;
            g.demand += ((g.eqDemand - g.demand) * 0.04 + (this.rng() - 0.5) * 0.3) * dt;
            g.supply = clamp(g.supply, 1, g.eqSupply * 4);
            g.demand = clamp(g.demand, 0.2, g.eqDemand * 3);
        }
        // Weather shapes supply: tide herb thrives in the wet; salt washes out.
        if (weather && weather.isWet) {
            const th = this.goods.tideHerb, sc = this.goods.saltCrystal;
            if (th) th.supply = clamp(th.supply + 6 * dt, 1, th.eqSupply * 4);
            if (sc) sc.supply = clamp(sc.supply - 4 * dt, 1, sc.eqSupply * 4);
        }
        // Market events: an occasional shortage (price spike) or boom (price drop).
        this.eventTimer -= dt;
        if (this.eventTimer <= 0) {
            this.eventTimer = 45 + this.rng() * 45;
            if (this.rng() < 0.5 && this.ids.length) {
                const id = this.ids[Math.floor(this.rng() * this.ids.length)];
                const g = this.goods[id];
                const shortage = this.rng() < 0.5;
                g.supply = clamp(g.supply * (shortage ? 0.3 : 2.4), 1, g.eqSupply * 4);
                this.eventLog.push({ good: id, type: shortage ? 'shortage' : 'boom' });
                if (this.eventLog.length > 5) this.eventLog.shift();
            }
        }
    }
    /** Current unit price: base scaled by demand/supply pressure, clamped sane. */
    priceOf(id) {
        const g = this.goods[id];
        if (!g) return 0;
        const pressure = g.demand / Math.max(0.1, g.supply / g.eqSupply * g.eqDemand);
        return Math.max(1, Math.round(g.base * clamp(pressure, 0.4, 2.6)));
    }
    /** Player buys `qty` — depletes supply, nudges price up. Returns total cost. */
    buy(id, qty = 1) {
        const g = this.goods[id]; if (!g) return 0;
        const unit = this.priceOf(id);
        g.supply = Math.max(1, g.supply - qty);
        return unit * qty;
    }
    /** Player sells `qty` — adds supply, nudges price down. Returns total earned. */
    sell(id, qty = 1) {
        const g = this.goods[id]; if (!g) return 0;
        const unit = Math.max(1, Math.round(this.priceOf(id) * 0.6)); // merchant margin
        g.supply += qty;
        return unit * qty;
    }
    snapshot() { const o = {}; for (const id of Object.keys(this.goods)) o[id] = this.priceOf(id); return o; }
    serialize() {
        const g = {};
        for (const [id, x] of Object.entries(this.goods)) g[id] = { supply: x.supply, demand: x.demand };
        return g;
    }
    restore(d) {
        if (!d) return;
        for (const [id, x] of Object.entries(d)) {
            if (!this.goods[id] || !x) continue;
            if (Number.isFinite(x.supply)) this.goods[id].supply = x.supply;
            if (Number.isFinite(x.demand)) this.goods[id].demand = x.demand;
        }
    }
}

const DEFAULT_GOODS = {
    saltCrystal: { base: 4, supply: 40, demand: 10 },
    rustScrap: { base: 3, supply: 50, demand: 8 },
    driftPearl: { base: 30, supply: 8, demand: 6 },
    amberChunk: { base: 26, supply: 10, demand: 7 },
    foamBread: { base: 3, supply: 60, demand: 14 },
    tideHerb: { base: 10, supply: 24, demand: 12 },
};

// ---------------------------------------------------------------------------
// FactionSim — off-screen territory control. Factions periodically skirmish over
// contested territories; flips emit "residual loot" events the world can drop.
// ---------------------------------------------------------------------------
export class FactionSim {
    constructor(rng, factions, territories) {
        this.rng = rng;
        this.factions = factions || ['Tideborn', 'DustClans', 'Wardens'];
        // territories: { name: ownerFaction }
        this.territories = territories || {
            SaltReach: 'DustClans', CoralMarch: 'Tideborn', GlassHollow: 'Wardens',
            DuneGate: 'DustClans', FoamShore: 'Tideborn',
        };
        this.timer = 25 + rng() * 25;
        this.events = []; // rolling log {type:'flip', territory, from, to, loot} — chatter reads this
        this.pendingLoot = []; // drain-once queue — the Game turns these into world drops
    }
    update(dt) {
        this.timer -= dt;
        if (this.timer > 0) return;
        this.timer = 25 + this.rng() * 35;
        const names = Object.keys(this.territories);
        const terr = names[Math.floor(this.rng() * names.length)];
        const owner = this.territories[terr];
        const challenger = this.factions[Math.floor(this.rng() * this.factions.length)];
        if (challenger === owner) return; // no contest this tick
        // Skirmish: ~40% chance the challenger takes it.
        if (this.rng() < 0.4) {
            this.territories[terr] = challenger;
            const lootTable = ['rustScrap', 'saltCrystal', 'amberChunk', 'driftPearl'];
            const loot = lootTable[Math.floor(this.rng() * lootTable.length)];
            this.events.push({ type: 'flip', territory: terr, from: owner, to: challenger, loot });
            if (this.events.length > 12) this.events.shift();
            this.pendingLoot.push({ territory: terr, to: challenger, loot });
            if (this.pendingLoot.length > 6) this.pendingLoot.shift();
        }
    }
    /** Drain the rolling event log. */
    drainEvents() { const e = this.events; this.events = []; return e; }
    /** Drain queued residual-loot drops (caller spawns them as world pickups). */
    drainLoot() { const l = this.pendingLoot; this.pendingLoot = []; return l; }
    controlOf(faction) { return Object.values(this.territories).filter((o) => o === faction).length; }
    serialize() { return { territories: { ...this.territories } }; }
    restore(d) {
        if (!d || !d.territories) return;
        for (const [k, v] of Object.entries(d.territories)) {
            if (k in this.territories && this.factions.includes(v)) this.territories[k] = v;
        }
    }
}

// ---------------------------------------------------------------------------
// NpcSchedule — utility AI: scores candidate activities against time-of-day,
// weather, and nearby threat, returns the winning activity. Data-driven weights.
// (timeOfDay is 0..1; 0=midnight-ish dawn ramp depends on caller's mapping.)
// ---------------------------------------------------------------------------
const ACTIVITIES = ['sleep', 'forge', 'tavern', 'wander'];
export function npcActivity(timeOfDay, { wet = false, threat = false, role = 'townsfolk' } = {}) {
    // night ~ timeOfDay in [0.75,1]u[0,0.2]; day ~ [0.25,0.7]
    const night = timeOfDay > 0.78 || timeOfDay < 0.18;
    const evening = timeOfDay >= 0.62 && timeOfDay <= 0.78;
    const scores = {
        sleep: (night ? 1.0 : 0.05) + (wet ? 0.15 : 0),
        forge: (!night && role === 'smith' ? 0.9 : (!night ? 0.4 : 0.0)) - (wet ? 0.2 : 0),
        tavern: (evening ? 0.8 : 0.2) + (wet ? 0.35 : 0),         // rain drives folk indoors
        wander: (!night && !wet ? 0.55 : 0.1),
    };
    if (threat) { scores.sleep = 0; scores.wander = 0; scores.tavern += 0.3; scores.forge += 0.1; } // flee indoors
    let best = 'wander', bestScore = -Infinity;
    for (const a of ACTIVITIES) { if (scores[a] > bestScore) { bestScore = scores[a]; best = a; } }
    return best;
}

// ---------------------------------------------------------------------------
// Flock — Boids (separation/alignment/cohesion) + flee-from-predator. The
// wildlife primitive (predator/prey food chain). Pure 2D vector sim.
// ---------------------------------------------------------------------------
export class Flock {
    constructor(rng, count, bounds) {
        this.rng = rng;
        this.bounds = bounds || { w: 512, h: 512 };
        this.boids = [];
        for (let i = 0; i < count; i++) {
            this.boids.push({
                x: rng() * this.bounds.w, y: rng() * this.bounds.h,
                vx: (rng() - 0.5) * 20, vy: (rng() - 0.5) * 20,
            });
        }
        this.maxSpeed = 40; this.perception = 48; this.fleeRange = 70;
    }
    update(dt, predators = []) {
        const b = this.boids, p = this.perception;
        for (let i = 0; i < b.length; i++) {
            const me = b[i];
            let sepX = 0, sepY = 0, aliX = 0, aliY = 0, cohX = 0, cohY = 0, n = 0;
            for (let j = 0; j < b.length; j++) {
                if (i === j) continue;
                const o = b[j], dx = o.x - me.x, dy = o.y - me.y, d2 = dx * dx + dy * dy;
                if (d2 > p * p || d2 === 0) continue;
                n++;
                cohX += o.x; cohY += o.y;
                aliX += o.vx; aliY += o.vy;
                const inv = 1 / d2; sepX -= dx * inv * 200; sepY -= dy * inv * 200;
            }
            let ax = 0, ay = 0;
            if (n > 0) {
                ax += (cohX / n - me.x) * 0.01 + (aliX / n - me.vx) * 0.05 + sepX;
                ay += (cohY / n - me.y) * 0.01 + (aliY / n - me.vy) * 0.05 + sepY;
            }
            // flee predators (the prey side of the food chain)
            for (const pr of predators) {
                const dx = me.x - pr.x, dy = me.y - pr.y, d2 = dx * dx + dy * dy;
                if (d2 < this.fleeRange * this.fleeRange && d2 > 0) {
                    const f = 60 / Math.sqrt(d2); ax += dx * f; ay += dy * f;
                }
            }
            me.vx += ax * dt; me.vy += ay * dt;
            const sp = Math.hypot(me.vx, me.vy);
            if (sp > this.maxSpeed) { me.vx = me.vx / sp * this.maxSpeed; me.vy = me.vy / sp * this.maxSpeed; }
            me.x += me.vx * dt; me.y += me.vy * dt;
            // wrap in bounds (migration handled by caller moving bounds)
            if (me.x < 0) me.x += this.bounds.w; if (me.x > this.bounds.w) me.x -= this.bounds.w;
            if (me.y < 0) me.y += this.bounds.h; if (me.y > this.bounds.h) me.y -= this.bounds.h;
        }
    }
    center() {
        let x = 0, y = 0; for (const o of this.boids) { x += o.x; y += o.y; }
        const n = this.boids.length || 1; return { x: x / n, y: y / n };
    }
}

// ---------------------------------------------------------------------------
// ChatterDirector — turns world state into short, in-voice NPC lines (UPPERCASE,
// matching the pixel-font convention). Context-aware: economy, factions, weather.
// ---------------------------------------------------------------------------
// Realm-flavored ambient lines (UPPERCASE per the pixel-font convention; voice:
// earnest, mysterious, warm — no anime/grim).
const REALM_AMBIENT = {
    driftmere: ['THE TIDE REMEMBERS.', 'STRANGE LIGHTS OFF THE REEF AGAIN.', 'MIND THE FLAW CRYSTALS.',
        'THE FOAM CARRIES OLD VOICES.', 'DRIFTMERE KEEPS ITS SECRETS.'],
    frontier: ['THE DUST NEVER SETTLES OUT HERE.', 'SALT IN THE WIND TODAY.', 'THE CANYONS SWALLOW SOUND.',
        'WATCH THE GLASSREACH AT DUSK.', "CARAVANS DON'T COME LIKE THEY USED TO."],
    submerged: ['THE DEEP IS LISTENING.', "ECHOES DON'T FADE DOWN HERE.", "THE WARDEN'S HALL STILL HUMS.",
        'PRESSURE AND MEMORY, BOTH.', 'SOMETHING MOVES BELOW.'],
};
const GENERIC_AMBIENT = ['THE MASTERS WALKED HERE ONCE.', "ZEN'KORAH SHAPED ALL THIS.",
    'STAY SAFE OUT THERE.', 'QUIET, FOR NOW.'];

function spacedGood(id) { return id.replace(/([A-Z])/g, ' $1').toUpperCase().trim(); }

export class ChatterDirector {
    constructor(rng) { this.rng = rng; }
    /**
     * Build a context-aware line. Candidates are pooled (ambient always present,
     * context lines added when relevant) then one is picked — so chatter stays
     * varied and surprising rather than a rigid priority chain.
     * @param {object} ctx { economy, factions, weather, player:{level,gold,kills,realm} }
     */
    line({ economy, factions, weather, player, time } = {}) {
        const pool = [];
        const realm = (player && player.realm) || 'driftmere';
        pool.push(...(REALM_AMBIENT[realm] || REALM_AMBIENT.driftmere), ...GENERIC_AMBIENT);

        // time-of-day greetings (acknowledges the day/night cycle)
        if (typeof time === 'number') {
            if (time > 0.78 || time < 0.16) pool.push('LATE TO BE OUT.', 'THE NIGHT WATCHES BACK.');
            else if (time < 0.30) pool.push('DAWN ALREADY?', 'EARLY START TODAY.');
            else if (time >= 0.62 && time <= 0.78) pool.push('DUSK SETTLES IN.', 'WATCH THE LIGHT FADE.');
            else pool.push('FINE DAY FOR IT.');
        }

        if (weather && weather.isWet) {
            pool.push(weather.state === 'storm' ? 'STORM COMING IN OFF THE TIDE.' : 'RAIN ON THE STONES TODAY.',
                'BEST FIND SHELTER.');
        }
        if (factions && factions.events.length) {
            const ev = factions.events[factions.events.length - 1];
            pool.push(`THEY SAY THE ${String(ev.to).toUpperCase()} TOOK ${String(ev.territory).toUpperCase()}.`,
                'THE TERRITORIES SHIFT AGAIN.');
        }
        if (economy) {
            let top = null, topP = 0;
            for (const [id, p] of Object.entries(economy.snapshot())) { if (p > topP) { topP = p; top = id; } }
            if (top) pool.push(`${spacedGood(top)} FETCHES ${topP} GOLD NOW.`);
            if (economy.eventLog && economy.eventLog.length) {
                const ev = economy.eventLog[economy.eventLog.length - 1];
                pool.push(ev.type === 'shortage' ? `A SHORTAGE OF ${spacedGood(ev.good)}!`
                    : `${spacedGood(ev.good)} FLOODS THE MARKET.`);
            }
        }
        if (player) {
            if (player.level >= 10) pool.push(`A LEVEL ${player.level} WANDERER? IMPRESSIVE.`);
            if ((player.level || 1) <= 2) pool.push('NEW TO THE ISLE? KEEP YOUR BLADE CLOSE.');
            if (player.kills >= 25) pool.push(`WORD IS YOU'VE FELLED ${player.kills} OF THEM.`);
            if (player.gold >= 100) pool.push(`THAT PURSE LOOKS HEAVY -- ${player.gold} GOLD?`);
        }
        return pool[Math.floor(this.rng() * pool.length)];
    }
}

// ---------------------------------------------------------------------------
// EcosystemManager — composes the subsystems + the distant-update throttle.
// ---------------------------------------------------------------------------
export class EcosystemManager {
    constructor({ seed = 1337 } = {}) {
        this.rng = makeRng(seed);
        this.weather = new Weather(this.rng);
        this.economy = new Economy(this.rng);
        this.factions = new FactionSim(this.rng);
        this.chatter = new ChatterDirector(this.rng);
        this.frame = 0;
        this.timeOfDay = 0;
    }
    /** Background tick. timeOfDay 0..1 from the day cycle. */
    update(dt, timeOfDay = 0) {
        this.frame++;
        this.timeOfDay = timeOfDay;
        this.weather.update(dt);
        this.economy.update(dt, this.weather);
        this.factions.update(dt);
    }
    /**
     * Distant-entity update throttle (perf directive). Near entities tick every
     * frame; entities beyond `radius` of `origin` tick once per `interval` frames.
     * Calls cb(entity, scaledDt) for each entity that should update this frame.
     */
    updateEntities(entities, origin, dt, { radius = 320, interval = 60, cb } = {}) {
        if (!entities || !cb) return 0;
        let updated = 0;
        const r2 = radius * radius;
        for (let i = 0; i < entities.length; i++) {
            const e = entities[i];
            const dx = (e.x || 0) - origin.x, dy = (e.y || 0) - origin.y;
            const near = dx * dx + dy * dy <= r2;
            if (near) { cb(e, dt); updated++; }
            else if (this.frame % interval === (i % interval)) {
                // far: tick once per interval, with catch-up dt so motion stays consistent
                cb(e, dt * interval); updated++;
            }
        }
        return updated;
    }
    npcActivity(role, threat) { return npcActivity(this.timeOfDay, { wet: this.weather.isWet, threat, role }); }
    chatterLine(player) { return this.chatter.line({ economy: this.economy, factions: this.factions, weather: this.weather, player, time: this.timeOfDay }); }
    // Persist the living world across saves so it feels continuous. (The RNG
    // stream is not persisted — the ambient sim simply continues from a fresh
    // stream after load; only the visible state — prices, territories, weather —
    // is restored.)
    serialize() {
        return {
            economy: this.economy.serialize(),
            factions: this.factions.serialize(),
            weather: this.weather.serialize(),
        };
    }
    restore(data) {
        if (!data) return;
        this.economy.restore(data.economy);
        this.factions.restore(data.factions);
        this.weather.restore(data.weather);
    }
}

export default EcosystemManager;
export { makeRng };
