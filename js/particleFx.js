// js/particleFx.js — reusable particle PRESET factories.
//
// Zendoria's particle system (Game._spawnParticles + the `particles` pool, cap
// 256) is already mature, but spawn configs are written inline at each call-site.
// These presets standardise the common "spell" and "dust" bursts so new effects
// are one call (`game._spawnParticles(x, y, dustPuff())`) and stay visually
// consistent. Each returns a config object matching _spawnParticles' shape:
//   { count, angle, spread, minSpeed, maxSpeed, friction, gravity, life, colors[], size, shrink }
//
// No engine deps — pure data factories, unit-testable.

/** Soft kicked-up dust (footsteps, landings, light impacts). */
export function dustPuff(opts = {}) {
    return {
        count: opts.count ?? 8,
        angle: opts.angle ?? -Math.PI / 2,
        spread: opts.spread ?? Math.PI * 1.2,
        minSpeed: 14, maxSpeed: 40,
        friction: 0.88, gravity: 24,
        life: 0.55,
        colors: opts.colors ?? ['#cbb892', '#a8916a', 'rgba(203, 184, 146, 0.65)'],
        size: 2, shrink: true,
    };
}

/** Directional impact sparks (a hit landing). `angle` points away from impact. */
export function impactSparks(angle = 0, opts = {}) {
    return {
        count: opts.count ?? 10,
        angle,
        spread: opts.spread ?? Math.PI * 0.7,
        minSpeed: 60, maxSpeed: 150,
        friction: 0.82, gravity: 60,
        life: 0.4,
        colors: opts.colors ?? ['#fff4c2', '#ffd27a', '#ff9d4d'],
        size: 2, shrink: true,
    };
}

/** Radial spell burst (casts, magic hits). Tinted by `color`. */
export function spellBurst(color = '#8dffe2', opts = {}) {
    return {
        count: opts.count ?? 16,
        angle: 0,
        spread: Math.PI * 2,            // full radial
        minSpeed: 30, maxSpeed: 110,
        friction: 0.86, gravity: 0,
        life: opts.life ?? 0.7,
        colors: opts.colors ?? [color, '#ffffff', `rgba(141, 255, 226, 0.6)`],
        size: 2, shrink: true,
    };
}

/** Gentle upward sparkle (pickups, heals, lore reads). */
export function healSparkle(color = '#9ef7c4', opts = {}) {
    return {
        count: opts.count ?? 10,
        angle: -Math.PI / 2,
        spread: Math.PI * 0.5,
        minSpeed: 20, maxSpeed: 55,
        friction: 0.9, gravity: -10,    // drifts upward
        life: 0.8,
        colors: opts.colors ?? [color, '#ffffff', 'rgba(158, 247, 196, 0.6)'],
        size: 2, shrink: true,
    };
}

export const PARTICLE_PRESETS = { dustPuff, impactSparks, spellBurst, healSparkle };
export default PARTICLE_PRESETS;
