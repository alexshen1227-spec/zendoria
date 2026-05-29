// js/gameClock.js — deterministic frame timing extracted from the Game loop.
//
// First step of modularizing the 14k-line Game monolith: pull the delta-time
// math into a focused, testable "engine" module. Behavior is identical to the
// previous inline `Math.min((now - last) / 1000, maxDt)` — the dt is clamped so a
// long stall (alt-tab, breakpoint) can never inject a huge time-step that would
// tunnel the player through colliders or fast-forward the sim. Frame-rate
// independent: every consumer scales by this dt.
//
// Optional fixed-timestep accumulator (fixedStep) is provided for systems that
// want fully deterministic integration; the main loop uses the clamped variable
// step it always has, so this is a non-breaking addition.
//
// No engine deps — unit-testable.

export class GameClock {
    /** @param {number} maxDt  hard cap on a single frame's dt (seconds). */
    constructor(maxDt = 0.05) {
        this.maxDt = maxDt;
        this.last = 0;
        this.elapsed = 0;     // total clamped time advanced (seconds)
        this.frame = 0;
        this._accum = 0;
    }

    /** Re-anchor to `now` (ms) without producing a dt — call on (re)start. */
    reset(now) {
        this.last = now;
        this._accum = 0;
    }

    /**
     * Advance to `now` (ms) and return the clamped dt in seconds.
     * @param {number} now  a monotonic timestamp in ms (performance.now()).
     */
    tick(now) {
        const dt = Math.min((now - this.last) / 1000, this.maxDt);
        this.last = now;
        const clamped = dt > 0 ? dt : 0;   // guard against clock going backwards
        this.elapsed += clamped;
        this.frame++;
        return clamped;
    }

    /**
     * Accumulate `dt` and yield N whole fixed steps of `step` seconds, draining
     * the accumulator. Lets a caller run a fully deterministic fixed update:
     *   for (let i = 0, n = clock.fixedSteps(dt); i < n; i++) sim.step(step);
     * @returns {number} number of fixed steps to run this frame.
     */
    fixedSteps(dt, step = 1 / 60, maxSteps = 5) {
        this._accum += dt;
        let n = 0;
        while (this._accum >= step && n < maxSteps) { this._accum -= step; n++; }
        if (n >= maxSteps) this._accum = 0; // spiral-of-death guard
        return n;
    }
}

export default GameClock;
