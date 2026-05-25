// js/cinematic.js
//
// R11 cinematic shot list runner. Lives in its own module so Antigravity
// can integrate it with minimal touches to game.js (just instantiate +
// gate _update on it). The Camera owns the panTo/releaseTo primitives;
// the CinematicRunner owns the timing + shot sequencing.
//
// Integration in game.js (Antigravity adds these — total ~6 lines):
//
//   // Imports — top of file
//   import { CinematicRunner } from './cinematic.js?v=20260525-r11-cinematic';
//
//   // In Game constructor, right after `this.camera = new Camera();`
//   this.cinematic = new CinematicRunner(this.camera);
//
//   // In Game._update(dt), at the very top — BEFORE the endingState check
//   if (this.cinematic.active) {
//       this.cinematic.update(dt);
//       if (this.input.wasPressed('Space') ||
//           this.input.wasPressed('Enter') ||
//           this.input.wasPressed('NumpadEnter')) {
//           this.cinematic.skipCurrent();
//       }
//       return;
//   }
//
// Then to actually play a cinematic anywhere (e.g. _startNewGame for opening):
//
//   this.cinematic.play({
//       id: 'opening',
//       shots: [
//           { cx: 128, cy: 128, duration: 3.0, hold: 0.0, easing: 'easeInOutQuad' },
//           // ...
//       ],
//       skippable: true,
//       releaseTarget: this.player,    // camera will smoothly hand back to follow
//       releaseBlend: 0.5,
//       onComplete: () => {
//           localStorage.setItem('zendoria-opening-seen-v1', '1');
//       },
//   });
//
// Skip-on-input semantics:
//   - First Space/Enter during a cinematic: snaps the current pan tween to
//     its end and zeroes out the linger ('hold'). The runner immediately
//     starts the next shot on the next update tick.
//   - If on the last shot, skip ends the cinematic, releasing the camera.
//
// Shot specification (each entry in spec.shots):
//   { cx, cy, duration, hold, easing, scale, onStart }  — "look at" worldspace point
//   { x, y, duration, hold, easing, scale, onStart }    — explicit camera origin
//   - duration: seconds for the pan tween (Camera.panTo)
//   - hold:     extra linger time at the destination before next shot (default 0)
//   - easing:   one of 'linear' | 'easeInQuad' | 'easeOutQuad' |
//               'easeInOutQuad' | 'easeInOutCubic' (default easeInOutQuad)
//   - scale:    optional target camera zoom for this shot (default keeps
//               current scale). scale > 1 zooms out (more world visible).
//               When supplied, the runner tweens scale OVER `duration` in
//               parallel with the pan, and computes pan endpoints using
//               the FUTURE scale so the look-at target stays centered.
//   - onStart:  optional callback fired once when this shot begins (after
//               the pan + scale tweens are kicked off). Use for music
//               swells, overlay fade-ins, etc.
//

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
        // Drive the camera's tween. The camera owns the actual interpolation.
        this.camera.update(dt);

        // Lazy-start the current shot's pan. We do this here (not in play())
        // so that if play() was called mid-frame the first update kick starts
        // the pan cleanly.
        if (!this._panStarted) {
            this._startCurrentShot();
            this._panStarted = true;
        }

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
