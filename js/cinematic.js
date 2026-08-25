// Timed camera-shot runner. The Camera owns interpolation and clamping; this
// class owns shot sequencing, holds, completion callbacks, and the two clear
// skip contracts: skipCurrent() for authored partial skips and skipAll() for
// UI that promises a one-press presentation skip.

export class CinematicRunner {
    constructor(camera) {
        this.camera = camera;
        this.active = false;
        this.id = null;
        this.shots = [];
        this.currentShot = 0;
        this.shotElapsed = 0;
        this.skippable = true;
        this.onComplete = null;
        this.releaseTarget = null;
        this.releaseBlend = 0.6;
        this._panStarted = false;
    }

    /**
     * Begin playing a cinematic. Replaces any cinematic already in flight.
     * The Game loop must gate _update on `cinematic.active` and call
     * `cinematic.update(dt)` while active.
     */
    play(spec) {
        if (!spec || !Array.isArray(spec.shots) || spec.shots.length === 0) {
            // Nothing to play. Don't put the runner into a broken state.
            this.active = false;
            return;
        }
        this.active = true;
        this.id = spec.id || 'unknown';
        this.shots = spec.shots.slice();
        this.currentShot = 0;
        this.shotElapsed = 0;
        this.skippable = spec.skippable !== false;
        this.onComplete = typeof spec.onComplete === 'function' ? spec.onComplete : null;
        this.releaseTarget = spec.releaseTarget || null;
        this.releaseBlend = spec.releaseBlend !== undefined ? spec.releaseBlend : 0.6;
        this._panStarted = false;
    }

    /**
     * Advance the cinematic by one frame. Call this every frame while
     * `active` is true. Internally drives Camera.update() and tracks
     * shot transitions.
     */
    update(dt) {
        if (!this.active) return;
        // Start the shot before advancing the camera. The old order advanced
        // the shot clock by one frame before its camera tween existed. That
        // left every pan one tick behind its overlay/timeline and produced a
        // visible hitch at each opening-shot boundary.
        if (!this._panStarted) {
            this._startCurrentShot();
            this._panStarted = true;
        }

        // Drive the camera's tween. The camera owns the actual interpolation.
        this.camera.update(dt);

        this.shotElapsed += dt;

        const shot = this.shots[this.currentShot];
        if (!shot) {
            this._end();
            return;
        }
        const totalShotTime = (shot.duration || 0) + (shot.hold || 0);
        if (this.shotElapsed >= totalShotTime) {
            this._advance();
        }
    }

    /**
     * Skip the current shot — snap its pan tween to the endpoint and treat
     * any linger as already elapsed. Next update() begins the following shot.
     * If skipping the LAST shot, the cinematic ends and the camera releases.
     *
     * No-op if `skippable` was set false in play().
     */
    skipCurrent() {
        if (!this.active || !this.skippable) return;
        const shot = this.shots[this.currentShot];
        if (!shot) {
            this._end();
            return;
        }
        // Snap the camera tween to end of pan, and consume the entire shot
        // duration so the next update tick advances.
        this.camera.skipTween();
        this.shotElapsed = (shot.duration || 0) + (shot.hold || 0);
    }

    /**
     * Skip the whole presentation. UI that says "SPACE SKIP" must not make
     * the player press once for every shot. The release tween is collapsed
     * too, so control returns on the very next gameplay frame.
     */
    skipAll() {
        if (!this.active || !this.skippable) return;
        this._end();
        this.camera.skipTween();
    }

    /**
     * Force the cinematic to end immediately. Camera releases to follow if
     * a releaseTarget was provided to play(). onComplete fires.
     */
    cancel() {
        if (!this.active) return;
        this._end();
    }

    // -------- internal --------

    _startCurrentShot() {
        const shot = this.shots[this.currentShot];
        if (!shot) return;
        const easing = shot.easing || 'easeInOutQuad';
        const duration = Math.max(0.001, shot.duration || 1.0);
        // Scale tween (R11-followup). Kick off BEFORE pan so panToCenter
        // can use the future scale when solving the look-at endpoint.
        if (shot.scale !== undefined) {
            this.camera.setScale(shot.scale, duration, easing);
        }
        // Two address forms: 'look at center' (cx, cy) or explicit origin (x, y).
        if (shot.cx !== undefined && shot.cy !== undefined) {
            this.camera.panToCenter(shot.cx, shot.cy, duration, easing, null, shot.scale);
        } else if (shot.x !== undefined && shot.y !== undefined) {
            this.camera.panTo(shot.x, shot.y, duration, easing);
        }
        // If a shot has neither pair, the camera just sits still for
        // (duration + hold) — useful for "let the player breathe" beats.
        if (typeof shot.onStart === 'function') {
            try { shot.onStart(); } catch (err) { console.error('Cinematic shot onStart threw:', err); }
        }
    }

    _advance() {
        this.currentShot += 1;
        this.shotElapsed = 0;
        this._panStarted = false;
        if (this.currentShot >= this.shots.length) {
            this._end();
        }
    }

    _end() {
        const onComplete = this.onComplete;
        const releaseTarget = this.releaseTarget;
        const releaseBlend = this.releaseBlend;
        // Reset state BEFORE invoking callbacks so re-entrant play() calls
        // inside onComplete are clean.
        this.active = false;
        this.id = null;
        this.shots = [];
        this.currentShot = 0;
        this.shotElapsed = 0;
        this.skippable = true;
        this.onComplete = null;
        this.releaseTarget = null;
        this.releaseBlend = 0.6;
        this._panStarted = false;
        // Hand the camera back to follow. If no target was provided, the
        // caller is responsible for snap/release themselves.
        if (releaseTarget) {
            this.camera.releaseTo(releaseTarget, releaseBlend);
        }
        if (typeof onComplete === 'function') {
            try {
                onComplete();
            } catch (err) {
                // Don't let a buggy completion callback break the game loop.
                console.error('Cinematic onComplete threw:', err);
            }
        }
    }
}
