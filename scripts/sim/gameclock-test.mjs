// Unit test for js/gameClock.js. Run: node scripts/sim/gameclock-test.mjs
import { GameClock } from '../../js/gameClock.js';

let passed = 0, failed = 0;
function check(name, cond) { if (cond) passed++; else { failed++; console.error(`  FAIL: ${name}`); } }

const c = new GameClock(0.05);
c.reset(1000);
check('first tick after reset = small dt', Math.abs(c.tick(1016) - 0.016) < 1e-9);
check('normal 60fps dt ~0.0167', Math.abs(c.tick(1032.67) - 0.0166700) < 1e-3);

// clamp on long stall
c.reset(0);
check('long stall clamps to maxDt', c.tick(5000) === 0.05);

// matches the old inline formula exactly
const c2 = new GameClock(0.05);
c2.reset(100);
const now = 140; // 40ms later
check('matches Math.min((now-last)/1000, max)', c2.tick(now) === Math.min((140 - 100) / 1000, 0.05));

// backwards clock guard
const c3 = new GameClock();
c3.reset(1000);
check('clock going backwards -> 0 dt', c3.tick(900) === 0);

// elapsed + frame accumulate
const c4 = new GameClock();
c4.reset(0);
c4.tick(16); c4.tick(32); c4.tick(48);
check('frame counts', c4.frame === 3);
check('elapsed accumulates', Math.abs(c4.elapsed - 0.048) < 1e-6);

// fixed-step accumulator
const c5 = new GameClock();
check('0.05s @ 1/60 -> 3 steps', c5.fixedSteps(0.05, 1 / 60) === 3);
check('remainder carries', c5.fixedSteps(0, 1 / 60) === 0);
check('tiny dt -> 0 steps', c5.fixedSteps(0.001, 1 / 60) === 0);
check('spiral guard caps steps', c5.fixedSteps(100, 1 / 60, 5) === 5);

console.log(`GameClock test: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
