// js/screenShake.js — responsive noise-based screen shake.
//
// Zendoria already shakes the camera on combat impact (Game.screenShake scalar,
// applied as random per-frame jitter in _render). This upgrades the OFFSET model
// to coherent multi-frequency noise (reads as a weighty shake rather than raw
// static) and provides a reusable trauma container for future systems. Driven by
// the EXISTING screenShake scalar so none of the ~25 impact call-sites change.
//
// No engine deps — unit-testable.

// Layered-sine pseudo-noise in [-1, 1], continuous over time (no per-frame RNG),
// so the shake is smooth and direction-coherent instead of jittery static.
function noise1(t, freq, phase) {
    return Math.sin(t * freq + phase) * 0.6 + Math.sin(t * freq * 2.137 + phase * 1.7) * 0.4;
}

/**
 * Compute a screen-shake pixel offset from a magnitude scalar.
 * @param {number} magnitude  current shake magnitude (Game.screenShake)
 * @param {number} timeSec     a continuously increasing time (Game.gameTime)
 * @param {number} motionScale accessibility damp (0 = off, 0.25 = reduced, 1 = full)
 * @returns {{x:number, y:number}} integer pixel offset
 */
export function computeShakeOffset(magnitude, timeSec, motionScale = 1) {
    if (magnitude <= 0 || motionScale <= 0) return { x: 0, y: 0 };
    // Amplitude kept comparable to the previous model (screenShake * 2) so the
    // change is a feel refinement, not a magnitude jump. Distinct per-axis
    // frequencies avoid a diagonal-only wobble.
    const amp = magnitude * 2 * motionScale;
    return {
        x: Math.round(noise1(timeSec, 47, 0.0) * amp),
        y: Math.round(noise1(timeSec, 59, 1.7) * amp),
    };
}

/**
 * Trauma container (Nilson-style): callers add trauma on impact; perceived shake
 * is trauma², so small hits barely shake and big hits punch, then decay smoothly.
 * Reusable for any system that wants self-contained shake (not wired by default —
 * the game drives computeShakeOffset from its existing scalar).
 */
export class ScreenShake {
    constructor(decayPerSec = 1.4, maxOffset = 8) {
        this.trauma = 0;
        this.t = 0;
        this.decay = decayPerSec;
        this.maxOffset = maxOffset;
    }
    /** Add trauma (0..1). Big impacts ~0.6, small ~0.2. Clamped. */
    add(amount) { this.trauma = Math.min(1, this.trauma + amount); return this.trauma; }
    update(dt) { this.t += dt; this.trauma = Math.max(0, this.trauma - this.decay * dt); }
    /** Current offset; scale = accessibility damp. */
    offset(motionScale = 1) {
        const shake = this.trauma * this.trauma; // quadratic response
        return computeShakeOffset(shake * (this.maxOffset / 2), this.t, motionScale);
    }
}

export default { computeShakeOffset, ScreenShake };
