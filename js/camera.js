import { NATIVE_WIDTH, NATIVE_HEIGHT } from './constants.js?v=20260525-r11-followup';

const DEADZONE_W = 10;
const DEADZONE_H = 10;
const SMOOTH_RATE = 9;
const LOOK_AHEAD_RATE = 4.8;
const LOOK_AHEAD_X = 32;
const LOOK_AHEAD_Y = 20;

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
        // R11 followup: cinematic zoom. scale > 1 zooms OUT (view shows
        // more world). scale 1 = native gameplay. Gameplay must stay at
        // scale 1; only the cinematic system manipulates this.
        this.scale = 1;
        this._scaleTween = null;
        this.lookAheadX = 0;
        this.lookAheadY = 0;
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

        // Ease the composition toward the direction of travel. The player
        // settles slightly behind screen centre, exposing hazards and scenery
        // ahead without the twitch caused by snapping on short direction taps.
        let aimX = 0;
        let aimY = 0;
        if (target.moving) {
            if (target.direction === 1) aimX = -LOOK_AHEAD_X;
            else if (target.direction === 2) aimX = LOOK_AHEAD_X;
            else if (target.direction === 3) aimY = -LOOK_AHEAD_Y;
            else aimY = LOOK_AHEAD_Y;
        }
        const lookK = 1 - Math.exp(-LOOK_AHEAD_RATE * dt);
        this.lookAheadX += (aimX - this.lookAheadX) * lookK;
        this.lookAheadY += (aimY - this.lookAheadY) * lookK;
        const focusX = cx - this.lookAheadX;
        const focusY = cy - this.lookAheadY;

        // Convert current camera origin into a "screen-relative target" so the
        // deadzone box stays centered. We only move the camera if the player
        // strays outside this box.
        const screenX = target.cx - this.x;
        const screenY = target.cy - this.y;

        let desiredX = this.x;
        let desiredY = this.y;
        if (screenX < focusX - DEADZONE_W) desiredX = target.cx - (focusX - DEADZONE_W);
        else if (screenX > focusX + DEADZONE_W) desiredX = target.cx - (focusX + DEADZONE_W);
        if (screenY < focusY - DEADZONE_H) desiredY = target.cy - (focusY - DEADZONE_H);
        else if (screenY > focusY + DEADZONE_H) desiredY = target.cy - (focusY + DEADZONE_H);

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
        this._scaleTween = null;
        this.scale = 1;
        this.lookAheadX = 0;
        this.lookAheadY = 0;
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
        // Scale tween advances independently of position so a single shot
        // can pan AND zoom simultaneously (the "ascend over the portal"
        // effect in the R11-followup opening cinematic relies on this).
        if (this._scaleTween) {
            const sw = this._scaleTween;
            sw.elapsed += dt;
            const t = Math.min(1, sw.elapsed / sw.duration);
            const easeFn = EASINGS[sw.easing] || EASINGS.easeInOutQuad;
            const eased = easeFn(t);
            this.scale = sw.startScale + (sw.endScale - sw.startScale) * eased;
            if (t >= 1) {
                this.scale = sw.endScale;
                this._scaleTween = null;
            }
        }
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
     * Smoothly interpolate camera zoom over duration seconds. scale=1 is
     * native (1:1 world-to-screen mapping). scale=2.5 shows 2.5x more
     * world in each dimension (zoom out / "rise up" feel). Gameplay must
     * be at scale=1; releaseTo() and snap() both reset to 1.
     */
    setScale(targetScale, duration = 1.0, easing = 'easeInOutQuad') {
        const safe = Math.max(0.25, targetScale);
        if (duration <= 0) {
            this.scale = safe;
            this._scaleTween = null;
            return;
        }
        this._scaleTween = {
            startScale: this.scale,
            endScale: safe,
            duration: Math.max(0.001, duration),
            elapsed: 0,
            easing,
        };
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
        // R11-followup: cinematic pans bypass world-bound clamping. At
        // high zoom the visible region can exceed worldW/worldH; showing
        // dark canvas at the edges reads as "the world is floating" and
        // sells the "rising above the realm" feel for the opening.
        // releaseTo() clamps separately for the handoff back to follow().
        const endX = x;
        const endY = y;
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
     *
     * `atScale` overrides the scale used to compute the endpoint origin.
     * Pass the FUTURE scale (e.g., the scale you'll be at by the end of
     * the tween) so that pan + zoom stay centered on (cx, cy) throughout
     * the simultaneous tween. Defaults to current scale.
     */
    panToCenter(cx, cy, duration = 1.0, easing = 'easeInOutQuad', onComplete = null, atScale = null) {
        const useScale = (atScale !== null && atScale !== undefined) ? atScale : this.scale;
        const viewW = NATIVE_WIDTH * useScale;
        const viewH = NATIVE_HEIGHT * useScale;
        const endX = this._clampXAtScale(cx - viewW / 2, useScale);
        const endY = this._clampYAtScale(cy - viewH / 2, useScale);
        this.panTo(endX, endY, duration, easing, onComplete);
    }

    /**
     * Establish a cinematic composition immediately, without showing the
     * gameplay camera for one frame first. Coordinates are clamped so a
     * bounded overview can never expose the rectangular edge of the tilemap.
     */
    cutToCenter(cx, cy, scale = 1) {
        const safeScale = Math.max(0.25, scale);
        this.scale = safeScale;
        this._scaleTween = null;
        this._tween = null;
        this._mode = 'cinematic';
        this._initialized = true;
        this.x = this._clampXAtScale(cx - (NATIVE_WIDTH * safeScale) / 2, safeScale);
        this.y = this._clampYAtScale(cy - (NATIVE_HEIGHT * safeScale) / 2, safeScale);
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
            this._scaleTween = null;
            this.scale = 1;
            this._initialized = true;
            return;
        }
        this.target = target;
        // Release endpoint must use scale=1 (the gameplay scale). Compute
        // against native dims; the scale tween below brings camera back
        // to native zoom over the same blend window.
        const endX = this._clampXAtScale(target.cx - NATIVE_WIDTH / 2, 1);
        const endY = this._clampYAtScale(target.cy - NATIVE_HEIGHT / 2, 1);
        if (blendDuration <= 0) {
            this._mode = 'follow';
            this._tween = null;
            this._scaleTween = null;
            this.scale = 1;
            this._initialized = true;
            this.x = endX;
            this.y = endY;
            return;
        }
        // Run a scale tween in parallel back to 1.0 so handoff is smooth
        // even if we were zoomed out at the time of release.
        if (this.scale !== 1) {
            this.setScale(1, blendDuration, 'easeInOutQuad');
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
        // Collapse the scale tween too so the next shot starts at its
        // intended scale instead of mid-interpolation.
        if (this._scaleTween) {
            this.scale = this._scaleTween.endScale;
            this._scaleTween = null;
        }
        if (!this._tween) return;
        const tw = this._tween;
        this.x = tw.endX;
        this.y = tw.endY;
        const onComplete = tw.onComplete;
        const releaseAfter = tw.releaseAfter;
        this._tween = null;
        if (releaseAfter) {
            this._mode = 'follow';
            // Make sure scale is back at 1 if this was a release tween.
            this.scale = 1;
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
        this._scaleTween = null;
        this.scale = 1;
        this._mode = 'follow';
        this._initialized = true;
    }

    begin(ctx, shakeX = 0, shakeY = 0) {
        ctx.save();
        // Order matters: scale BEFORE translate. After scaling by 1/s, the
        // translate distance is measured in scaled-down space, so passing
        // raw worldspace camera origin yields the right transform. See
        // R11-followup architect log for the derivation.
        if (this.scale !== 1) {
            ctx.scale(1 / this.scale, 1 / this.scale);
        }
        ctx.translate(Math.round(-this.x + shakeX), Math.round(-this.y + shakeY));
    }

    end(ctx) {
        ctx.restore();
    }

    /**
     * R11-followup: visible region size in world pixels. Useful for code
     * that needs to draw something in screen space relative to the
     * current view (e.g., the cinematic world-reveal overlay).
     */
    getViewWidth() {
        return NATIVE_WIDTH * this.scale;
    }
    getViewHeight() {
        return NATIVE_HEIGHT * this.scale;
    }

    // -------- internal helpers --------

    _clampXAtScale(x, scale) {
        if (this.worldW <= 0) return x;
        const viewW = NATIVE_WIDTH * scale;
        if (viewW >= this.worldW) {
            // View larger than world — center the world by parking the
            // origin so equal-width void sits on each side.
            return -(viewW - this.worldW) / 2;
        }
        return Math.max(0, Math.min(x, this.worldW - viewW));
    }

    _clampYAtScale(y, scale) {
        if (this.worldH <= 0) return y;
        const viewH = NATIVE_HEIGHT * scale;
        if (viewH >= this.worldH) {
            return -(viewH - this.worldH) / 2;
        }
        return Math.max(0, Math.min(y, this.worldH - viewH));
    }
}
