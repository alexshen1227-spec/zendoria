// js/wildlife.js — ambient world-space wildlife (the living, visible side of the
// ecosystem's Boids primitive). Small bioluminescent critters that flock among
// themselves, keep a skittish distance from the player (predator), drift/migrate
// directionally, and modulate their population by time-of-day (more at night) and
// weather (fewer in rain). Purely cosmetic: no collision, no combat, no save state.
//
// Kept separate from js/ecosystem.js because this is world-space + render-adjacent,
// whereas ecosystem.js is the abstract background sim. Deterministic given a seeded
// rng. Unit-testable under Node (no engine deps).

const TWO_PI = Math.PI * 2;

// Per-realm critter flavor. Colors are bioluminescent; size in px.
export const WILDLIFE_SPECIES = {
    driftmere: { key: 'tidewisp', colors: ['#8dffe2', '#bafff0', '#5fd9ff'], size: 2, nightBias: 1.8, base: 10 },
    frontier:  { key: 'dustmote', colors: ['#ffd9a0', '#ffb877', '#ffe9c4'], size: 2, nightBias: 1.3, base: 8 },
    submerged: { key: 'deepglow', colors: ['#7fb0ff', '#a9d4ff', '#c7a9ff'], size: 2, nightBias: 2.0, base: 12 },
};

export class Wildlife {
    constructor(rng, species = WILDLIFE_SPECIES.driftmere, opts = {}) {
        this.rng = rng;
        this.species = species;
        this.critters = [];
        this.anchor = { x: 0, y: 0 };          // recenters on the player each frame
        this.maxCount = opts.maxCount ?? Math.round(species.base * 1.8);
        this.activeCount = species.base;
        // tuning
        this.maxSpeed = 30;
        this.perception = 38;
        this.fleeRange = 52;
        this.fleeForce = 90;
        this.homePull = 0.9;                   // gentle pull toward the anchor
        this.spawnRadius = 110;
        this.cullRadius = 240;                 // recycle critters that drift this far
        // migration: a slowly-rotating drift the whole flock leans into
        this.migrationAngle = rng() * TWO_PI;
        this.migrationSpeed = 8;
        this._migrationTimer = 0;
        this._spawned = false;
        // predators — a few hunters that chase the prey critters (the food chain).
        this.predators = [];
        this.predatorCount = opts.predatorCount ?? 1;
        this.huntSpeed = 42;             // faster than prey maxSpeed (30) so hunts resolve
        this.catchRange = 13;
        this.predatorFleeRange = 34;     // prey bolt later from predators than from the player
        this.satiateTime = 5;
        this.preyEaten = 0;
    }

    setAnchor(x, y) { this.anchor.x = x; this.anchor.y = y; }

    _spawn(n) {
        for (let i = 0; i < n; i++) {
            const a = this.rng() * TWO_PI;
            const r = this.rng() * this.spawnRadius;
            this.critters.push({
                x: this.anchor.x + Math.cos(a) * r,
                y: this.anchor.y + Math.sin(a) * r,
                vx: (this.rng() - 0.5) * 12,
                vy: (this.rng() - 0.5) * 12,
                phase: this.rng() * TWO_PI,
                color: this.species.colors[Math.floor(this.rng() * this.species.colors.length)],
            });
        }
    }

    /** Population target given time/weather, then ease the active count toward it. */
    _retarget(timeOfDay, wet, motion = 1) {
        const night = timeOfDay > 0.78 || timeOfDay < 0.18;
        let target = this.species.base * (night ? this.species.nightBias : 1);
        if (wet) target *= 0.4;                // critters shelter in the rain
        target *= motion;                      // accessibility: 0 under motionSickness, 0.4 under reducedMotion
        this.activeCount = Math.max(0, Math.min(this.maxCount, Math.round(target)));
    }

    update(dt, { player, wet = false, timeOfDay = 0.5, stormy = false, motion = 1 } = {}) {
        this.timeOfDay = timeOfDay;   // used by draw() for night-glow scaling
        if (player) this.setAnchor(player.cx ?? player.x ?? 0, player.cy ?? player.y ?? 0);
        if (!this._spawned) { this._spawn(this.maxCount); this._spawned = true; }
        this._retarget(timeOfDay, wet, motion);

        // Migration heading drifts so the flock sweeps rather than clumps. Weather
        // FORCES migration: storms push the flock faster and change heading more
        // often (driven before the wind); rain nudges it along too.
        this._migrationTimer -= dt;
        if (this._migrationTimer <= 0) {
            this._migrationTimer = (stormy ? 2 : 6) + this.rng() * (stormy ? 3 : 8);
            this.migrationAngle += (this.rng() - 0.5) * (stormy ? 2.4 : 1.2);
        }
        const migSpeed = this.migrationSpeed * (stormy ? 2.6 : (wet ? 1.5 : 1));
        const migX = Math.cos(this.migrationAngle) * migSpeed;
        const migY = Math.sin(this.migrationAngle) * migSpeed;

        const c = this.critters, p = this.perception, p2 = p * p;
        const active = Math.min(this.activeCount, c.length);
        const px = player ? (player.cx ?? player.x ?? 0) : this.anchor.x;
        const py = player ? (player.cy ?? player.y ?? 0) : this.anchor.y;

        for (let i = 0; i < active; i++) {
            const me = c[i];
            let sepX = 0, sepY = 0, aliX = 0, aliY = 0, cohX = 0, cohY = 0, n = 0;
            for (let j = 0; j < active; j++) {
                if (i === j) continue;
                const o = c[j], dx = o.x - me.x, dy = o.y - me.y, d2 = dx * dx + dy * dy;
                if (d2 > p2 || d2 === 0) continue;
                n++; cohX += o.x; cohY += o.y; aliX += o.vx; aliY += o.vy;
                const inv = 1 / d2; sepX -= dx * inv * 120; sepY -= dy * inv * 120;
            }
            let ax = migX, ay = migY;
            if (n > 0) {
                ax += (cohX / n - me.x) * 0.008 + (aliX / n - me.vx) * 0.04 + sepX;
                ay += (cohY / n - me.y) * 0.008 + (aliY / n - me.vy) * 0.04 + sepY;
            }
            // home pull toward the anchor (keeps the flock as ambient local presence)
            ax += (this.anchor.x - me.x) * this.homePull * 0.02;
            ay += (this.anchor.y - me.y) * this.homePull * 0.02;
            // flee the player when too close (skittish wildlife)
            const fdx = me.x - px, fdy = me.y - py, fd2 = fdx * fdx + fdy * fdy;
            if (fd2 < this.fleeRange * this.fleeRange && fd2 > 0) {
                const f = this.fleeForce / Math.sqrt(fd2);
                ax += fdx * f; ay += fdy * f;
            }
            // flee nearby predators (prey side of the food chain) — stronger than player flee
            for (let pi = 0; pi < this.predators.length; pi++) {
                const pr = this.predators[pi];
                const pdx = me.x - pr.x, pdy = me.y - pr.y, pd2 = pdx * pdx + pdy * pdy;
                if (pd2 < this.predatorFleeRange * this.predatorFleeRange && pd2 > 0) {
                    const pf = (this.fleeForce * 1.4) / Math.sqrt(pd2);
                    ax += pdx * pf; ay += pdy * pf;
                }
            }
            me.vx += ax * dt; me.vy += ay * dt;
            const sp = Math.hypot(me.vx, me.vy);
            if (sp > this.maxSpeed) { me.vx = me.vx / sp * this.maxSpeed; me.vy = me.vy / sp * this.maxSpeed; }
            me.x += me.vx * dt; me.y += me.vy * dt;
            me.phase += dt * 3;
            // recycle critters that drift too far — respawn near the anchor
            const adx = me.x - this.anchor.x, ady = me.y - this.anchor.y;
            if (adx * adx + ady * ady > this.cullRadius * this.cullRadius) {
                const a = this.rng() * TWO_PI, r = this.spawnRadius * (0.7 + this.rng() * 0.3);
                me.x = this.anchor.x + Math.cos(a) * r; me.y = this.anchor.y + Math.sin(a) * r;
                me.vx = (this.rng() - 0.5) * 12; me.vy = (this.rng() - 0.5) * 12;
            }
        }
        this._updatePredators(dt);
    }

    _spawnPredators(n) {
        for (let i = 0; i < n; i++) {
            const a = this.rng() * TWO_PI, r = this.spawnRadius * (0.8 + this.rng() * 0.4);
            this.predators.push({
                x: this.anchor.x + Math.cos(a) * r, y: this.anchor.y + Math.sin(a) * r,
                vx: 0, vy: 0, phase: this.rng() * TWO_PI, satiate: 0,
            });
        }
    }

    _updatePredators(dt) {
        // a predator only roams where there is prey to eat
        if (this.predators.length < this.predatorCount && this.activeCount > 2) {
            this._spawnPredators(this.predatorCount - this.predators.length);
        }
        const active = Math.min(this.activeCount, this.critters.length);
        for (let i = 0; i < this.predators.length; i++) {
            const pr = this.predators[i];
            pr.phase += dt * 2;
            let ax = 0, ay = 0;
            if (pr.satiate > 0) {
                pr.satiate -= dt;                                   // full — drift lazily
                ax += (this.anchor.x - pr.x) * 0.01; ay += (this.anchor.y - pr.y) * 0.01;
            } else {
                let best = -1, bestD = Infinity;                    // hunt nearest prey
                for (let j = 0; j < active; j++) {
                    const c = this.critters[j], dx = c.x - pr.x, dy = c.y - pr.y, d2 = dx * dx + dy * dy;
                    if (d2 < bestD) { bestD = d2; best = j; }
                }
                if (best >= 0) {
                    const tgt = this.critters[best], dx = tgt.x - pr.x, dy = tgt.y - pr.y, d = Math.sqrt(bestD) || 1;
                    ax += dx / d * 60; ay += dy / d * 60;
                    if (bestD < this.catchRange * this.catchRange) {   // caught — recycle prey + satiate
                        const a = this.rng() * TWO_PI, r = this.spawnRadius * (0.7 + this.rng() * 0.3);
                        tgt.x = this.anchor.x + Math.cos(a) * r; tgt.y = this.anchor.y + Math.sin(a) * r;
                        tgt.vx = (this.rng() - 0.5) * 16; tgt.vy = (this.rng() - 0.5) * 16;
                        pr.satiate = this.satiateTime; this.preyEaten++;
                    }
                }
                ax += (this.anchor.x - pr.x) * 0.004; ay += (this.anchor.y - pr.y) * 0.004; // stay on-screen
            }
            pr.vx += ax * dt; pr.vy += ay * dt;
            const sp = Math.hypot(pr.vx, pr.vy);
            if (sp > this.huntSpeed) { pr.vx = pr.vx / sp * this.huntSpeed; pr.vy = pr.vy / sp * this.huntSpeed; }
            pr.x += pr.vx * dt; pr.y += pr.vy * dt;
            const adx = pr.x - this.anchor.x, ady = pr.y - this.anchor.y, cr = this.cullRadius * 1.3;
            if (adx * adx + ady * ady > cr * cr) {
                const a = this.rng() * TWO_PI;
                pr.x = this.anchor.x + Math.cos(a) * this.spawnRadius; pr.y = this.anchor.y + Math.sin(a) * this.spawnRadius;
                pr.vx = 0; pr.vy = 0;
            }
        }
    }

    /** Scatter nearby critters outward from (x,y) — e.g. a kill or a dash startles them. */
    startle(x, y, radius = 70, force = 95) {
        const r2 = radius * radius;
        const active = Math.min(this.activeCount, this.critters.length);
        for (let i = 0; i < active; i++) {
            const c = this.critters[i];
            const dx = c.x - x, dy = c.y - y, d2 = dx * dx + dy * dy;
            if (d2 >= r2 || d2 === 0) continue;
            const d = Math.sqrt(d2);
            const fall = 1 - d / radius;          // stronger the closer they are
            c.vx += (dx / d) * force * fall;
            c.vy += (dy / d) * force * fall;
        }
    }

    /** Iterate the currently-active critters for rendering. */
    forEachActive(cb) {
        const active = Math.min(this.activeCount, this.critters.length);
        for (let i = 0; i < active; i++) cb(this.critters[i], i);
    }

    draw(ctx) {
        const size = this.species.size;
        // Bioluminescence pops at night — brighter, larger halo (the night payoff).
        const night = this.timeOfDay > 0.78 || this.timeOfDay < 0.18;
        const glow = night ? 1.7 : 1.0;
        const haloR = size * (night ? 2.9 : 2.2);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';   // bioluminescent additive glow
        this.forEachActive((cr) => {
            const tw = 0.6 + 0.4 * Math.sin(cr.phase);  // twinkle
            // soft halo
            ctx.globalAlpha = Math.min(0.6, 0.18 * tw * glow);
            ctx.fillStyle = cr.color;
            ctx.beginPath();
            ctx.arc(cr.x, cr.y, haloR, 0, TWO_PI);
            ctx.fill();
            // core
            ctx.globalAlpha = Math.min(1, 0.9 * tw * (night ? 1.1 : 1));
            ctx.fillRect(Math.round(cr.x - size / 2), Math.round(cr.y - size / 2), size, size);
        });
        // predators — larger, hungrier glow in the species' accent color
        const pColor = this.species.colors[this.species.colors.length - 1];
        const psize = (this.species.size || 2) + 2;
        for (let i = 0; i < this.predators.length; i++) {
            const pr = this.predators[i];
            const tw = 0.5 + 0.5 * Math.sin(pr.phase);
            ctx.globalAlpha = 0.16 * tw; ctx.fillStyle = pColor;
            ctx.beginPath(); ctx.arc(pr.x, pr.y, psize * 2.4, 0, TWO_PI); ctx.fill();
            ctx.globalAlpha = 0.85;
            ctx.fillRect(Math.round(pr.x - psize / 2), Math.round(pr.y - psize / 2), psize, psize);
        }
        ctx.restore();
    }
}

export default Wildlife;
