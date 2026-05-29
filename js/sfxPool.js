// js/sfxPool.js — generalized pooled SFX playback + preload manager.
//
// Zendoria already pools the sword-slash clip inline (Game._playSwordSlash) and
// preloads music/voice via HTMLAudioElement. This generalizes that proven pattern
// so the many combat/UI sounds on the AUDIO_WISH_LIST can drop in as one-liners:
//   game.sfx.register('hitFlesh', assets.hitFleshSrc, { size: 4, volume: 0.7 });
//   game.sfx.play('hitFlesh');
// A pool of pre-cloned clips lets rapid identical sounds overlap without cutting
// each other off or allocating on every play. Respects the global sound setting.
//
// `audioFactory` is injectable so the logic is unit-testable under Node without
// a real DOM Audio element.

export class SfxPool {
    constructor(src, { size = 4, volume = 1, audioFactory } = {}) {
        this.src = src;
        this.size = Math.max(1, size);
        this.volume = volume;
        this._make = audioFactory || ((s) => new Audio(s));
        this.clips = [];
        this._idx = 0;
        this._enabled = true;
    }

    /** Pre-create the clip clones so first playback has no load hitch. */
    preload() {
        while (this.clips.length < this.size && this.src) {
            const a = this._make(this.src);
            try { a.preload = 'auto'; } catch (_) {}
            try { a.volume = this.volume; } catch (_) {}
            try { if (typeof a.load === 'function') a.load(); } catch (_) {}
            this.clips.push(a);
        }
        return this;
    }

    setEnabled(on) { this._enabled = !!on; }
    setVolume(v) {
        this.volume = v;
        for (const c of this.clips) { try { c.volume = v; } catch (_) {} }
    }

    /** Play the next clip in the ring. Returns the clip (or null if muted/no src). */
    play() {
        if (!this._enabled || !this.src) return null;
        if (!this.clips.length) this.preload();
        if (!this.clips.length) return null;
        const clip = this.clips[this._idx];
        this._idx = (this._idx + 1) % this.clips.length;
        try { clip.currentTime = 0; } catch (_) {}
        try { const p = clip.play(); if (p && p.catch) p.catch(() => {}); } catch (_) {}
        return clip;
    }
}

export class SfxManager {
    constructor({ audioFactory } = {}) {
        this.pools = new Map();
        this._enabled = true;
        this._make = audioFactory;
    }

    /** Register a named SFX. No-op (returns null) if src is falsy (missing asset). */
    register(name, src, opts = {}) {
        if (!src) return null;
        const pool = new SfxPool(src, { audioFactory: this._make, ...opts });
        pool.setEnabled(this._enabled);
        this.pools.set(name, pool);
        return pool;
    }

    preloadAll() { for (const p of this.pools.values()) p.preload(); return this; }
    setEnabled(on) { this._enabled = !!on; for (const p of this.pools.values()) p.setEnabled(on); }
    has(name) { return this.pools.has(name); }
    play(name) { const p = this.pools.get(name); return p ? p.play() : null; }
    count() { return this.pools.size; }
}

export default { SfxPool, SfxManager };
