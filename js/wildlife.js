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
    _retarget(timeOfDay, wet) {
        const night = timeOfDay > 0.78 || timeOfDay < 0.18;
        let target = this.species.base * (night ? this.species.nightBias : 1);
        if (wet) target *= 0.4;                // critters shelter in the rain
        this.activeCount = Math.max(0, Math.min(this.maxCount, Math.round(target)));
    }

    update(dt, { player, wet = false, timeOfDay = 0.5 } = {}) {
        if (player) this.setAnchor(player.cx ?? player.x ?? 0, player.cy ?? player.y ?? 0);
        if (!this._spawned) { this._spawn(this.maxCount); this._spawned = true; }
        this._retarget(timeOfDay, wet);

        // migration heading drifts slowly so the flock sweeps rather than clumps.
        this._migrationTimer -= dt;
        if (this._migrationTimer <= 0) { this._migrationTimer = 6 + this.rng() * 8; this.migrationAngle += (this.rng() - 0.5) * 1.2; }
        const migX = Math.cos(this.migrationAngle) * this.migrationSpeed;
        const migY = Math.sin(this.migrationAngle) * this.migrationSpeed;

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
    }

    /** Iterate the currently-active critters for rendering. */
    forEachActive(cb) {
        const active = Math.min(this.activeCount, this.critters.length);
        for (let i = 0; i < active; i++) cb(this.critters[i], i);
    }

    draw(ctx) {
        const size = this.species.size;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';   // bioluminescent additive glow
        this.forEachActive((cr) => {
            const tw = 0.6 + 0.4 * Math.sin(cr.phase);  // twinkle
            // soft halo
            ctx.globalAlpha = 0.18 * tw;
            ctx.fillStyle = cr.color;
            ctx.beginPath();
            ctx.arc(cr.x, cr.y, size * 2.2, 0, TWO_PI);
            ctx.fill();
            // core
            ctx.globalAlpha = 0.9 * tw;
            ctx.fillRect(Math.round(cr.x - size / 2), Math.round(cr.y - size / 2), size, size);
        });
        ctx.restore();
    }
}

export default Wildlife;
