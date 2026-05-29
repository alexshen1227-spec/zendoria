class BaseNpcActor {
    constructor(x, y, {
        w,
        h,
        frames = [],
        frameDuration = 0.24,
        shadowInset = 6,
        bobAmplitude = 0,
        bobSpeed = 1.6,
        interactPadX = 12,
        interactPadY = 8,
        colliderInsetX = 6,
        colliderH = 6,
    } = {}) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        this.frames = frames;
        this.frameDuration = frameDuration;
        this.frameTimer = 0;
        this.frameIndex = 0;
        this.shadowInset = shadowInset;
        this.bobAmplitude = bobAmplitude;
        this.bobSpeed = bobSpeed;
        this.bob = Math.random() * Math.PI * 2;
        this.interactPadX = interactPadX;
        this.interactPadY = interactPadY;
        this.colliderInsetX = colliderInsetX;
        this.colliderH = colliderH;
    }

    get cx() { return this.x + this.w / 2; }
    get cy() { return this.y + this.h / 2; }
    get sortY() { return this.y + this.h; }
    get currentFrame() {
        if (!this.frames.length) return null;
        return this.frames[this.frameIndex % this.frames.length];
    }
    get portraitFrame() { return this.frames[0] || null; }

    getInteractRect() {
        return {
            x: this.x - this.interactPadX,
            y: this.y - this.interactPadY,
            w: this.w + this.interactPadX * 2,
            h: this.h + this.interactPadY * 2,
        };
    }

    getCollider() {
        // Round 5 — known-bug #8 (Qira collider). The default 6 px tall
        // foot-stub let the player walk through the NPC's torso/head, which
        // broke the feeling that the NPC actually occupies space — most
        // noticeable on the taller salt-scribe variants. Bumping the
        // collider to ~38% of the sprite height (clamped >= 12) keeps a
        // forgiving step-around at the corners while making contact feel
        // physical. Foot anchor still aligned to the sprite bottom.
        const bodyH = Math.max(12, Math.min(this.h - 4, Math.round(this.h * 0.38)));
        return {
            x: Math.round(this.x + this.colliderInsetX),
            y: Math.round(this.y + this.h - bodyH - 2),
            w: Math.max(6, this.w - this.colliderInsetX * 2),
            h: bodyH,
        };
    }

    update(dt) {
        this.bob += dt;
        if (this.frames.length <= 1) return;
        this.frameTimer += dt;
        if (this.frameTimer >= this.frameDuration) {
            this.frameTimer -= this.frameDuration;
            this.frameIndex = (this.frameIndex + 1) % this.frames.length;
        }
    }

    _drawShadow(ctx, x, y) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.fillRect(x + this.shadowInset, y + this.h - 2, this.w - this.shadowInset * 2, 2);
    }

    draw(ctx) {
        const frame = this.currentFrame;
        if (!frame) return;
        const bobOffset = this.bobAmplitude > 0
            ? Math.round(Math.sin(this.bob * this.bobSpeed) * this.bobAmplitude)
            : 0;
        const x = Math.round(this.x);
        const y = Math.round(this.y) + bobOffset;
        this._drawShadow(ctx, x, y);
        ctx.drawImage(frame, x, y);
    }
}

export class Elara extends BaseNpcActor {
    constructor(x, y, assets) {
        super(x, y, {
            w: 24,
            h: 32,
            frames: assets.elaraIdleFrames || [],
            frameDuration: 0.22,
            shadowInset: 4,
            bobAmplitude: 0,
            bobSpeed: 2.2,
            interactPadX: 10,
            interactPadY: 6,
            colliderInsetX: 6,
            colliderH: 6,
        });
        this.sheet = assets.elaraIdleSheet;
    }

    draw(ctx) {
        const x = Math.round(this.x);
        const y = Math.round(this.y);
        this._drawShadow(ctx, x, y);
        if (this.sheet) {
            this.sheet.drawFrame(ctx, this.frameIndex, 0, x, y);
            return;
        }
        super.draw(ctx);
    }
}

export class Boatman extends BaseNpcActor {
    constructor(x, y, assets) {
        super(x, y, {
            w: 32,
            h: 40,
            frames: assets.boatmanIdleFrames || [assets.boatmanSprite].filter(Boolean),
            frameDuration: 0.42,
            shadowInset: 6,
            bobAmplitude: 0.6,
            bobSpeed: 1.6,
            interactPadX: 12,
            interactPadY: 8,
            colliderInsetX: 8,
            colliderH: 6,
        });
    }
}

export class AmbientNpc extends BaseNpcActor {
    constructor(definition, assets, savedState = null) {
        const variant = assets.npcGeneratedVariants?.[definition.id]
            || assets.npcVariants?.[definition.variant]
            || assets.npcVariants?.['drift-scout']
            || null;
        const family = (variant?.family === 'boatman' || variant?.family === 'unique') ? 'boatman' : 'elara';
        const w = variant?.w || (family === 'boatman' ? 32 : 24);
        const h = variant?.h || (family === 'boatman' ? 40 : 32);
        super(definition.x, definition.y, {
            w,
            h,
            frames: variant?.frames || [],
            frameDuration: definition.frameDuration ?? variant?.frameDuration ?? (family === 'boatman' ? 0.42 : 0.22),
            shadowInset: family === 'boatman' ? 6 : 4,
            bobAmplitude: definition.bobAmplitude ?? variant?.floatAmplitude ?? (family === 'boatman' ? 0.6 : 0.3),
            bobSpeed: definition.bobSpeed ?? variant?.floatSpeed ?? (family === 'boatman' ? 1.6 : 2.1),
            interactPadX: definition.interactPadX ?? 12,
            interactPadY: definition.interactPadY ?? 8,
            colliderInsetX: family === 'boatman' ? 8 : 6,
            colliderH: 6,
        });
        this.definition = definition;
        this.variant = variant;
        this.family = family;
        this.cooldown = Math.max(0, Number(savedState?.cooldown) || 0);
        this.visits = Math.max(0, Math.floor(savedState?.visits || 0));
        this.used = !!savedState?.used;

        // --- ambient wandering ---
        // NPCs shuffle around their spawn ("home") on a short leash: pick a nearby
        // spot, walk to it (terrain/prop-collision-checked), pause, repeat. They
        // pause when the player is close (so dialogue isn't a moving target) and
        // drift home to "sleep" at night. Positions are not saved (reset to home).
        this.homeX = definition.x;
        this.homeY = definition.y;
        this.canRoam = definition.canRoam !== false;
        this.wanderSpeed = definition.wanderSpeed ?? 13;     // px/sec — gentle amble
        this.leash = definition.wanderLeash ?? 38;           // max drift from home
        this.wanderState = 'idle';
        this.wanderPause = 0.4 + Math.random() * 2.4;
        this.targetX = definition.x;
        this.targetY = definition.y;
        this.facingLeft = false;
        this.moving = false;
    }

    // Foot-collider rect at an arbitrary (x, y) — mirrors getCollider()'s math so
    // wander collision tests a *proposed* position.
    _colliderAt(x, y) {
        const bodyH = Math.max(12, Math.min(this.h - 4, Math.round(this.h * 0.38)));
        return {
            x: Math.round(x + this.colliderInsetX),
            y: Math.round(y + this.h - bodyH - 2),
            w: Math.max(6, this.w - this.colliderInsetX * 2),
            h: bodyH,
        };
    }

    // Step toward (tx,ty); returns true if the NPC actually moved this frame.
    _stepToward(dt, world, tx, ty, speed, stopDist) {
        const dx = tx - this.x, dy = ty - this.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= stopDist) return false;
        const step = Math.min(speed * dt, dist);
        const nx = this.x + (dx / dist) * step;
        const ny = this.y + (dy / dist) * step;
        const c = this._colliderAt(nx, ny);
        if (world.collidesStatic(c.x, c.y, c.w, c.h)) return false; // blocked
        if (Math.abs(dx) > 0.5) this.facingLeft = dx < 0;
        this.x = nx; this.y = ny;
        return true;
    }

    get id() { return this.definition.id; }
    get name() { return this.definition.name; }
    get title() { return this.definition.title; }
    get promptLabel() { return this.definition.promptLabel || this.definition.name || 'NPC'; }
    get accent() { return this.variant?.accent || '#8effec'; }
    get effect() { return this.definition.effect || null; }
    get portraitFrame() { return this.variant?.portrait || super.portraitFrame; }

    // True if this NPC carries a light source in their variant flavor (lantern
    // keeper, moon ferrier, star-herd, ember/burnt guides). At night these
    // get a soft warm halo on the ground around them. Source: vibe-code
    // session day/night cycle "NPC torches" feature.
    _isTorchBearer() {
        const v = this.definition.variant || '';
        const id = this.definition.id || '';
        return /lantern|moon|cinder|burnt|ember/i.test(v) || /lantern|moon|halden|kael|tamas/i.test(id);
    }

    drawTorchHalo(ctx, nightFactor = 0) {
        if (nightFactor <= 0.05) return;
        if (!this._isTorchBearer()) return;
        // Halo is centered on the NPC's feet so it reads as light cast on
        // the ground. Warm amber tone matches a torch / lantern.
        const cx = this.x + this.w / 2;
        const cy = this.y + this.h - 2;
        const radius = 22 + nightFactor * 10;
        const flicker = Math.sin(this.bob * 4.2) * 0.5 + 0.5;
        const alpha = (0.18 + flicker * 0.10) * nightFactor;
        const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, radius);
        grad.addColorStop(0, `rgba(255, 196, 120, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.6, `rgba(255, 160, 80, ${(alpha * 0.45).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255, 140, 60, 0)');
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = grad;
        ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
        ctx.restore();
    }

    update(dt, world = null, opts = {}) {
        super.update(dt);
        if (this.cooldown > 0) this.cooldown = Math.max(0, this.cooldown - dt);
        this.moving = this._wander(dt, world, opts);
        return this.moving;   // game refreshes entity colliders when any NPC moved
    }

    _wander(dt, world, opts) {
        if (!world || !this.canRoam || typeof world.collidesStatic !== 'function') return false;
        const { timeOfDay = 0.5, player = null } = opts;

        // Pause when the player is within talking distance so the NPC you're
        // approaching/talking to stays put.
        if (player) {
            const pdx = (player.cx ?? player.x ?? 0) - this.cx;
            const pdy = (player.cy ?? player.y ?? 0) - this.cy;
            if (pdx * pdx + pdy * pdy < 42 * 42) {
                this.wanderState = 'idle';
                if (this.wanderPause < 0.3) this.wanderPause = 0.3;
                return false;
            }
        }

        // At night, amble home and "sleep" (idle there).
        const night = timeOfDay > 0.80 || timeOfDay < 0.16;
        if (night) {
            return this._stepToward(dt, world, this.homeX, this.homeY, this.wanderSpeed * 0.8, 3);
        }

        if (this.wanderState === 'idle') {
            this.wanderPause -= dt;
            if (this.wanderPause <= 0) {
                const a = Math.random() * Math.PI * 2;
                const r = Math.random() * this.leash;
                this.targetX = this.homeX + Math.cos(a) * r;
                this.targetY = this.homeY + Math.sin(a) * r;
                this.wanderState = 'walk';
            }
            return false;
        }

        // walking toward target
        const moved = this._stepToward(dt, world, this.targetX, this.targetY, this.wanderSpeed, 2);
        if (!moved) {
            // arrived or blocked — rest, then pick a new spot
            this.wanderState = 'idle';
            this.wanderPause = 1.4 + Math.random() * 3.4;
        }
        return moved;
    }

    markVisited() {
        this.visits += 1;
    }

    markUsed() {
        this.used = true;
    }

    setCooldown(seconds) {
        this.cooldown = Math.max(0, Number(seconds) || 0);
    }

    serializeState() {
        return {
            id: this.id,
            cooldown: Number(this.cooldown.toFixed(2)),
            visits: this.visits,
            used: this.used,
        };
    }
}
