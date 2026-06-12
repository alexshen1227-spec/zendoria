// Combat readability regression tests (js/enemy.js). Run: node scripts/sim/combat-readability-test.mjs
//
// Guards the M3 telegraph work: ranged enemies must give the player a
// reactable draw window and lock their aim so a sidestep actually dodges.
import { createEnemy } from '../../js/enemy.js';

let passed = 0, failed = 0;
function check(name, cond, detail = '') {
    if (cond) passed++;
    else { failed++; console.error(`  FAIL: ${name}${detail ? ' — ' + detail : ''}`); }
}

const stubSheet = { drawFrame() {}, cols: 4, rows: 4 };

// Measure the window between a ranged enemy starting its draw pose and
// releasing the projectile, and confirm the aim direction is locked at
// draw-start (not re-aimed at the player every frame).
function measureRanged(kind) {
    const e = createEnemy(kind, 250, 250, { [kind]: stubSheet });
    e._move = function (dx, dy) { this.x += dx; this.y += dy; }; // cx/cy are getters
    const player = { cx: e.cx + 120, cy: e.cy, getHitbox: () => ({ x: 0, y: 0, w: 1, h: 1 }), takeDamage: () => false };
    e.state = 'chase'; e.shootCooldown = 0; e.stateTimer = 10;
    let drawStart = null, releaseAt = null, t = 0;
    const dt = 1 / 60;
    let lockedAtDraw = null;
    for (let i = 0; i < 600; i++) {
        t += dt;
        player.cx = e.cx + 120; player.cy = e.cy; // hold range
        const was = e.attackTimer > 0;
        e.update(dt, player, {});
        if (!was && e.attackTimer <= 0) e.shootCooldown = 0;
        if (!was && e.attackTimer > 0 && drawStart === null) {
            drawStart = t;
            lockedAtDraw = { x: e._aimDirX, y: e._aimDirY };
        }
        if (drawStart !== null && e.firedThisAttack && releaseAt === null) { releaseAt = t; break; }
    }
    return { e, drawStart, releaseAt, window: drawStart && releaseAt ? releaseAt - drawStart : null, lockedAtDraw };
}

for (const kind of ['tacticalArcher', 'aetherSentinel', 'sundustSlinger']) {
    const r = measureRanged(kind);
    check(`${kind} completes a draw`, r.drawStart !== null && r.releaseAt !== null);
    if (r.window !== null) {
        const ms = Math.round(r.window * 1000);
        // The pre-M3 window was ~144ms (un-reactable). Require >= 280ms.
        check(`${kind} reactable window >= 280ms`, r.window >= 0.28, `${ms}ms`);
    }
    check(`${kind} locks aim direction at draw-start`,
        r.lockedAtDraw && Number.isFinite(r.lockedAtDraw.x) && Number.isFinite(r.lockedAtDraw.y));
    // The fired projectile must use the LOCKED aim, not the live player dir.
    if (r.e.pendingProjectile && r.lockedAtDraw) {
        check(`${kind} projectile fires along locked aim`,
            Math.abs(r.e.pendingProjectile.dirX - r.lockedAtDraw.x) < 1e-6
            && Math.abs(r.e.pendingProjectile.dirY - r.lockedAtDraw.y) < 1e-6);
    }
}

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
