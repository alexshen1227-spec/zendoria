import { NATIVE_WIDTH, NATIVE_HEIGHT } from './constants.js?v=20260525-r11-cinematic';

const DEADZONE_W = 28;
const DEADZONE_H = 22;
const SMOOTH_RATE = 9;

// Cinematic easing functions. Start with a small curated set — add more only
// when the shot list actually needs them. All take t in [0, 1] and return [0, 1].
const EASINGS = {
    linear: (t) => t,
    easeInQuad: (t) => t * t,
    easeOutQuad: (t) => 1 - (1 - t) * (1 - t),
    easeInOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    easeInOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
};

export class Camera {
    constructor() {
        this.x = 0;
        this.y = 0;
        this._initialized = false;
        // Remember the last followed target + world bounds so cinematic
        // releaseTo() can solve the follow position without the caller
        // having to thread them through again.
        this.target = null;
        this.worldW = 0;
        this.worldH = 0;
        // Mode is 'follow' (default — deadzone tracking of target) or
        // 'cinematic' (driven by tween from panTo/releaseTo). When in
        // cinematic mode, follow() is a no-op. snap() always returns the
        // camera to follow mode and clears any pending tween.
        this._mode = 'follow';
        // Active tween (panTo, releaseTo, or null). Shape:
        //   { startX, startY, endX, endY, duration, elapsed, easing, onComplete, releaseAfter }
        // The 'releaseAfter' flag means "switch to follow mode when this tween completes."
        this._tween = null;
    }

    follow(target, worldW, worldH, dt = 1 / 60) {
        // Always remember the most recent target + bounds. This lets
        // releaseTo() be called without the caller threading them again.
        this.target = target;
        this.worldW = worldW;
        this.worldH = worldH;

        // In cinematic mode the camera position is driven by the tween,
        // not the deadzone. The tween advances in update(dt).
        if (this._mode === 'cinematic') return;

        const cx = NATIVE_WIDTH / 2;
        const cy = NATIVE_HEIGHT / 2;

        // Convert current camera origin into a "screen-relative target" so the
        // deadzone box stays centered. We only move the camera if the player
        // strays outside this box.
        const screenX = target.cx - this.x;
        const screenY = target.cy - this.y;

        let desiredX = this.x;
        let desiredY = this.y;
        if (screenX < cx - DEADZONE_W) desiredX = target.cx - (cx - DEADZONE_W);
        else if (screenX > cx + DEADZONE_W) desiredX = target.cx - (cx + DEADZONE_W);
        if (screenY < cy - DEADZONE_H) desiredY = target.cy - (cy - DEADZONE_H);
        else if (screenY > cy + DEADZONE_H) desiredY = target.cy - (cy + DEADZONE_H);

        desiredX = Math.max(0, Math.min(desiredX, worldW - NATIVE_WIDTH));
        desiredY = Math.max(0, Math.min(desiredY, worldH - NATIVE_HEIGHT));

        if (!this._initialized) {
            this.x = desiredX;
            this.y = desiredY;
            this._initialized = true;
        } else {
            const k = 1 - Math.exp(-SMOOTH_RATE * dt);
            this.x += (desiredX - this.x) * k;
            this.y += (desiredY - this.y) * k;
        }
    }

    snap(target, worldW, worldH) {
        // Used after teleports / realm switches so the camera doesn't ease in.
        // Also fully resets cinematic state — teleports cancel any in-flight
        // cinematic.
        this._mode = 'follow';
        this._tween = null;
        this._initialized = false;
        this.follow(target, worldW, worldH, 1);
    }

    // -------------------------------------------------------------------
    // Cinematic primitives (R11). Caller pattern:
    //
    //   camera.panTo(x, y, 3.0, 'easeInOutQuad');
    //   // wait for camera.isTweenActive() to become false (typically by
    //   // accumulating dt in the caller's own shot list runner)
    //   camera.panTo(x2, y2, 3.0, 'easeInOutQuad');
    //   ...
    //   camera.releaseTo(player, 0.6);
    //
    // The Game owns the shot list timing (see Game._updateCinematic). The
    // camera only knows about the current tween.
    // -------------------------------------------------------------------

    /**
     * Advance the active cinematic tween. Call once per frame from the
     * Game loop while a cinematic is in flight.
     */
    update(dt) {
        if (!this._tween) return;
        this._tween.elapsed += dt;
        const tw = this._tween;
        const t = Math.min(1, tw.elapsed / tw.duration);
        const easeFn = EASINGS[tw.easing] || EASINGS.easeInOutQuad;
        const eased = easeFn(t);
        this.x = tw.startX + (tw.endX - tw.startX) * eased;
        this.y = tw.startY + (tw.endY - tw.startY) * eased;
        if (t >= 1) {
            const onComplete = tw.onComplete;
            const releaseAfter = tw.releaseAfter;
            this._tween = null;
            if (releaseAfter) {
                // Hand back to follow. _initialized stays true so follow()
                // smooth-eases from the current camera position into the
                // deadzone target instead of snapping.
                this._mode = 'follow';
                this._initialized = true;
            }
            if (typeof onComplete === 'function') onComplete();
        }
    }

    /**
     * Smoothly pan the camera origin to (x, y) in worldspace. Implicitly
     * switches the camera into 'cinematic' mode — follow() is suppressed
     * until releaseTo() (or snap()) is called.
     *
     * The target (x, y) is the CAMERA ORIGIN (top-left of the visible
     * region). To "look at" a worldspace point centered, use panToCenter().
     */
    panTo(x, y, duration = 1.0, easing = 'easeInOutQuad', onComplete = null) {
        const endX = this._clampX(x);
        const endY = this._clampY(y);
        this._mode = 'cinematic';
        this._tween = {
            startX: this.x,
            startY: this.y,
            endX,
            endY,
            duration: Math.max(0.001, duration),
            elapsed: 0,
            easing,
            onComplete,
            releaseAfter: false,
        };
    }

    /**
     * Pan the camera so that the worldspace point (cx, cy) ends up at
     * the center of the screen. Most cinematic shots want this — "look
     * at this thing" is easier to reason about than "set the origin to
     * this offset."
     */
    panToCenter(cx, cy, duration = 1.0, easing = 'easeInOutQuad', onComplete = null) {
        this.panTo(cx - NATIVE_WIDTH / 2, cy - NATIVE_HEIGHT / 2, duration, easing, onComplete);
    }

    /**
     * Smooth handoff from cinematic mode back to follow. Computes the
     * current follow position for the given target and tweens there over
     * blendDuration. When the tween completes, mode returns to 'follow'.
     *
     * Pass blendDuration = 0 to switch back instantly (follow's own
     * smoothing will still ease from the camera's current position).
     */
    releaseTo(target, blendDuration = 0.6) {
        if (!target) {
            // Nothing to release to. Just end cinematic immediately so the
            // next follow() call resumes deadzone tracking.
            this._mode = 'follow';
            this._tween = null;
            this._initialized = true;
            return;
        }
        this.target = target;
        const endX = this._clampX(target.cx - NATIVE_WIDTH / 2);
        const endY = this._clampY(target.cy - NATIVE_HEIGHT / 2);
        if (blendDuration <= 0) {
            this._mode = 'follow';
            this._tween = null;
            this._initialized = true;
            this.x = endX;
            this.y = endY;
            return;
        }
        this._mode = 'cinematic';
        this._tween = {
            startX: this.x,
            startY: this.y,
            endX,
            endY,
            duration: Math.max(0.001, blendDuration),
            elapsed: 0,
            easing: 'easeInOutQuad',
            onComplete: null,
            releaseAfter: true,
        };
    }

    /**
     * True if the camera is currently being driven by a cinematic tween
     * (panTo or releaseTo). Use this to suppress player input or HUD.
     */
    isCinematicActive() {
        return this._mode === 'cinematic';
    }

    /**
     * True if a tween is currently advancing toward its endpoint. After
     * the tween completes, the camera may stay in cinematic mode but
     * be idle (e.g. holding a beat between shots). The shot list runner
     * watches this to know when to start the next shot.
     */
    isTweenActive() {
        return this._tween !== null;
    }

    /**
     * Snap the camera to the end of the active tween and fire any
     * onComplete handler. Use for skip-on-input: the player's Space/Enter
     * during a cinematic cuts the current shot short.
     *
     * If the active tween is a releaseTo, this immediately drops back
     * to follow mode. If it's a regular panTo, the camera stays in
     * cinematic mode (the next shot in the runner kicks in).
     */
    skipTween() {
        if (!this._tween) return;
        const tw = this._tween;
        this.x = tw.endX;
        this.y = tw.endY;
        const onComplete = tw.onComplete;
        const releaseAfter = tw.releaseAfter;
        this._tween = null;
        if (releaseAfter) {
            this._mode = 'follow';
            this._initialized = true;
        }
        if (typeof onComplete === 'function') onComplete();
    }

    /**
     * Force the camera fully out of cinematic mode immediately. The
     * camera stays at its current position; follow() will smooth-ease
     * from here. Use this when the caller wants to abort a cinematic
     * cleanly without playing a release blend.
     */
    cancelCinematic() {
        this._tween = null;
        this._mode = 'follow';
        this._initialized = true;
    }

    begin(ctx, shakeX = 0, shakeY = 0) {
        ctx.save();
        ctx.translate(Math.round(-this.x + shakeX), Math.round(-this.y + shakeY));
    }

    end(ctx) {
        ctx.restore();
    }

    // -------- internal helpers --------

    _clampX(x) {
        if (this.worldW <= 0) return x;
        return Math.max(0, Math.min(x, this.worldW - NATIVE_WIDTH));
    }

    _clampY(y) {
        if (this.worldH <= 0) return y;
        return Math.max(0, Math.min(y, this.worldH - NATIVE_HEIGHT));
    }
}
