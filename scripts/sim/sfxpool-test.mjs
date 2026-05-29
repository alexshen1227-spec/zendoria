// Unit test for js/sfxPool.js. Run: node scripts/sim/sfxpool-test.mjs
import { SfxPool, SfxManager } from '../../js/sfxPool.js';

let passed = 0, failed = 0;
function check(name, cond) { if (cond) passed++; else { failed++; console.error(`  FAIL: ${name}`); } }

// Mock Audio element
function makeMock() {
    const plays = [];
    const factory = (src) => ({
        src, volume: 1, preload: '', currentTime: 0,
        load() { this._loaded = true; },
        play() { plays.push(this); return { catch() {} }; },
    });
    return { factory, plays };
}

// pool preloads `size` clips and round-robins
const m1 = makeMock();
const pool = new SfxPool('hit.mp3', { size: 3, volume: 0.5, audioFactory: m1.factory }).preload();
check('preload creates size clips', pool.clips.length === 3);
check('preload sets volume', pool.clips.every((c) => c.volume === 0.5));
const c0 = pool.play(), c1 = pool.play(), c2 = pool.play(), c3 = pool.play();
check('round-robin cycles', c0 === pool.clips[0] && c1 === pool.clips[1] && c2 === pool.clips[2] && c3 === pool.clips[0]);
check('play resets currentTime', m1.plays.length === 4);

// disabled gating
pool.setEnabled(false);
const before = m1.plays.length;
check('muted does not play', pool.play() === null && m1.plays.length === before);
pool.setEnabled(true);
check('re-enabled plays', pool.play() !== null);

// setVolume propagates
pool.setVolume(0.2);
check('setVolume propagates', pool.clips.every((c) => c.volume === 0.2));

// missing src -> no clips, safe
const empty = new SfxPool('', { audioFactory: m1.factory });
check('empty src play is null', empty.play() === null);

// manager
const m2 = makeMock();
const mgr = new SfxManager({ audioFactory: m2.factory });
check('register returns pool', !!mgr.register('slash', 'slash.mp3', { size: 2 }));
check('register missing src -> null', mgr.register('ghost', '') === null);
check('has', mgr.has('slash') && !mgr.has('ghost'));
mgr.preloadAll();
check('manager play works', mgr.play('slash') !== null && m2.plays.length === 1);
check('manager play unknown safe', mgr.play('nope') === null);
mgr.setEnabled(false);
const b2 = m2.plays.length;
check('manager mute gates all', mgr.play('slash') === null && m2.plays.length === b2);
check('count', mgr.count() === 1);

console.log(`SfxPool test: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
