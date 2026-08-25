// Combat readability regression tests (js/enemy.js). Run: node scripts/sim/combat-readability-test.mjs
//
// Guards the M3 telegraph work: ranged enemies must give the player a
// reactable draw window and lock their aim so a sidestep actually dodges.
import {
    createEnemy,
    ENEMY_PRESENTATION,
    getEnemyGroundAnchor,
    getEnemyHurtPresentation,
} from '../../js/enemy.js';
import { DIR } from '../../js/constants.js';

let passed = 0, failed = 0;
function check(name, cond, detail = '') {
    if (cond) passed++;
    else { failed++; console.error(`  FAIL: ${name}${detail ? ' — ' + detail : ''}`); }
}

const stubSheet = { drawFrame() {}, cols: 4, rows: 4 };

class RecordingContext {
    constructor(events) {
        this.events = events;
        this.stack = [];
        this.globalAlpha = 1;
        this.globalCompositeOperation = 'source-over';
        this.fillStyle = '#000';
        this.strokeStyle = '#000';
        this.lineWidth = 1;
        this.filter = 'none';
        this.imageSmoothingEnabled = true;
        this.lineCap = 'butt';
        this.lineJoin = 'miter';
        this.path = [];
    }

    save() {
        this.stack.push({
            globalAlpha: this.globalAlpha,
            globalCompositeOperation: this.globalCompositeOperation,
            fillStyle: this.fillStyle,
            strokeStyle: this.strokeStyle,
            lineWidth: this.lineWidth,
            filter: this.filter,
            imageSmoothingEnabled: this.imageSmoothingEnabled,
            lineCap: this.lineCap,
            lineJoin: this.lineJoin,
        });
    }

    restore() { Object.assign(this, this.stack.pop()); }
    translate() {}
    scale() {}
    rotate() {}
    beginPath() { this.path = []; }
    closePath() { this.path.push({ op: 'closePath' }); }
    moveTo(x, y) { this.path.push({ op: 'moveTo', x, y }); }
    lineTo(x, y) { this.path.push({ op: 'lineTo', x, y }); }
    arc(x, y, r) { this.path.push({ op: 'arc', x, y, r }); }
    ellipse(x, y, rx, ry) { this.path.push({ op: 'ellipse', x, y, rx, ry }); }
    fill() { this.events.push(this._event('fill', { path: [...this.path] })); }
    stroke() { this.events.push(this._event('stroke', { path: [...this.path] })); }
    fillRect(x, y, w, h) { this.events.push(this._event('fillRect', { x, y, w, h })); }

    _event(type, extra) {
        return {
            type,
            composite: this.globalCompositeOperation,
            fillStyle: this.fillStyle,
            strokeStyle: this.strokeStyle,
            lineWidth: this.lineWidth,
            filter: this.filter,
            ...extra,
        };
    }
}

function captureRangedPresentation(dirX, dirY) {
    const events = [];
    const sheet = {
        cols: 4,
        rows: 4,
        drawFrame(ctx, col, row, x, y, options = {}) {
            events.push({
                type: 'sprite', col, row, x, y,
                alpha: options.alpha ?? 1,
                composite: ctx.globalCompositeOperation,
                filter: ctx.filter,
            });
        },
    };
    const enemy = createEnemy('tacticalArcher', 101.25, 203.5, { tacticalArcher: sheet });
    enemy.isGolden = false;
    enemy.state = 'chase';
    enemy.frame = 0;
    enemy.attackTimer = enemy.attackTotal * 0.3;
    enemy._aimDirX = dirX;
    enemy._aimDirY = dirY;
    enemy.draw(new RecordingContext(events));
    return { enemy, events, ground: getEnemyGroundAnchor(enemy) };
}

function captureAreaPresentation(kind, prepare) {
    const events = [];
    const sheet = {
        cols: 4,
        rows: 4,
        drawFrame(ctx, col, row, x, y, options = {}) {
            events.push({
                type: 'sprite', col, row, x, y,
                alpha: options.alpha ?? 1,
                composite: ctx.globalCompositeOperation,
                filter: ctx.filter,
            });
        },
    };
    const enemy = createEnemy(kind, 73.25, 91.5, { [kind]: sheet });
    enemy.isGolden = false;
    enemy.state = 'chase';
    prepare(enemy);
    enemy.draw(new RecordingContext(events));
    return { enemy, events, ground: getEnemyGroundAnchor(enemy) };
}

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

// Visual grammar: enemy bodies use a dark terrain-facing outline plus a
// one-pixel sea-glass upper rim, giving separation on both salt and submerged
// palettes without a broad additive aura.
{
    const { events } = captureRangedPresentation(1, 0);
    const sprites = events.filter((event) => event.type === 'sprite');
    const darkRim = sprites.filter((event) => event.filter === ENEMY_PRESENTATION.darkOutlineFilter);
    const lightRim = sprites.filter((event) => event.filter === ENEMY_PRESENTATION.lightRimFilter);
    const body = sprites.filter((event) => event.filter === 'none');
    check('enemy silhouette has a complete four-sided dark support key', darkRim.length === 4, `${darkRim.length} passes`);
    check('telegraphing enemy has two restrained sea-glass rim edges', lightRim.length === 2, `${lightRim.length} passes`);
    check('enemy body remains a single unfiltered focal pass', body.length === 1, `${body.length} passes`);
    check('silhouette rim uses normal blending', [...darkRim, ...lightRim].every((event) => event.composite === 'source-over'));
}

// Grounding: nested contact ellipses and hard one-pixel foot pins share the
// exact same pixel-snapped anchor used by the directional tell.
{
    const { events, ground } = captureRangedPresentation(1, 0);
    const contactEllipses = events.filter((event) =>
        event.type === 'fill'
        && event.path.some((part) => part.op === 'ellipse' && part.x === ground.x && part.y === ground.y));
    const pins = events.filter((event) => event.type === 'fillRect' && event.y === ground.y && event.h === 1 && event.w === 3);
    const rootPlate = events.find((event) => event.type === 'fillRect'
        && event.x === ground.x - 4 && event.y === ground.y - 2 && event.w === 9 && event.h === 5);
    check('contact shadow has nested ground ellipses', contactEllipses.length >= 2, `${contactEllipses.length} ellipses`);
    check('contact shadow has two hard foot pins', pins.length >= 2, `${pins.length} pins`);
    check('directional tell has a foot-centered source plate', Boolean(rootPlate));
    check('ground anchor is pixel snapped', Number.isInteger(ground.x) && Number.isInteger(ground.y));
}

// Orientation/depth: paired one-pixel boundary rails are normal blended,
// leave the centre open, and follow the locked aim direction.
for (const [label, dirX, dirY] of [['right', 1, 0], ['up-left', -0.8, -0.6]]) {
    const { enemy, events, ground } = captureRangedPresentation(dirX, dirY);
    const strokes = events.filter((event) => event.type === 'stroke'
        && event.path.some((part) => part.op === 'lineTo'));
    const telegraphStrokes = strokes.filter((event) =>
        event.lineWidth === ENEMY_PRESENTATION.telegraphOuterWidth).slice(0, 2);
    const path = telegraphStrokes[0]?.path || [];
    const start = path.find((part) => part.op === 'moveTo');
    const end = path.find((part) => part.op === 'lineTo');
    const projected = start && end ? (end.x - start.x) * dirX + (end.y - start.y) * dirY : -1;
    check(`${label} telegraph has two dark boundary rails`, telegraphStrokes.length === 2);
    check(`${label} telegraph stays source-over`, telegraphStrokes.every((event) => event.composite === 'source-over'));
    check(`${label} telegraph rails stay one native pixel`,
        telegraphStrokes.every((event) => event.lineWidth === 1));
    check(`${label} telegraph keeps a restrained ink edge`,
        telegraphStrokes.every((event) => String(event.strokeStyle).includes(String(ENEMY_PRESENTATION.telegraphOuterAlpha))));
    check(`${label} telegraph follows locked direction`, projected > 40, `projection ${projected}`);
    check(`${label} telegraph starts beside the ground anchor`, start
        && Math.hypot(start.x - ground.x, start.y - ground.y) <= 10,
    start ? `${start.x},${start.y} vs ${ground.x},${ground.y}` : 'missing start');
    const filledLanes = events.filter((event) => event.type === 'fill'
        && event.path.filter((part) => part.op === 'lineTo').length === 3
        && event.path.some((part) => part.op === 'closePath'));
    check(`${label} telegraph includes filled outer/core danger lanes`,
        filledLanes.length >= 2, `${filledLanes.length} lanes`);
    const tideRails = strokes.filter((event) =>
        event.lineWidth === ENEMY_PRESENTATION.telegraphCoreWidth
        && String(event.strokeStyle).includes(ENEMY_PRESENTATION.tide));
    check(`${label} telegraph has paired sea-glass identity rails`, tideRails.length === 2,
        `${tideRails.length} tide rails`);
    check(`${label} telegraph telemetry distinguishes origin, charge and release`,
        enemy.lastGroundTelegraphPresentation?.dangerLaneWidth === 12
        && enemy.lastGroundTelegraphPresentation?.edgeRails === 4
        && enemy.lastGroundTelegraphPresentation?.centreOpen === true
        && enemy.lastGroundTelegraphPresentation?.chargeMarks >= 2
        && enemy.lastGroundTelegraphPresentation?.countdownSegments === 1
        && enemy.lastGroundTelegraphPresentation?.endpointVisible === true
        && enemy.lastGroundTelegraphPresentation?.endpointRadius === 6
        && enemy.lastGroundTelegraphPresentation?.countdownAnchorDistance === 14
        && enemy.lastGroundTelegraphPresentation?.chevronContrast === 'ink-warning'
        && enemy.lastGroundTelegraphPresentation?.release === true,
        JSON.stringify(enemy.lastGroundTelegraphPresentation));
    const telegraph = enemy.lastGroundTelegraphPresentation;
    const chevrons = telegraph?.chevrons || [];
    check(`${label} every chevron tip projects along projectile travel`,
        chevrons.length === telegraph?.chargeMarks
        && chevrons.every((chevron) => {
            const projected = (chevron.tip.x - chevron.base.x) * telegraph.direction.x
                + (chevron.tip.y - chevron.base.y) * telegraph.direction.y;
            return projected > 4 && Math.abs(projected - chevron.projectedTip) < 1e-9;
        }),
    JSON.stringify(chevrons));
}

// At draw start the lane already has a broad danger shape and charge marks,
// while the release diamond remains withheld until commitment.
{
    const events = [];
    const enemy = createEnemy('tacticalArcher', 40, 60, { tacticalArcher: stubSheet });
    enemy.isGolden = false;
    enemy.state = 'chase';
    enemy.attackTimer = enemy.attackTotal * 0.88;
    enemy._aimDirX = 1;
    enemy._aimDirY = 0;
    enemy.draw(new RecordingContext(events));
    check('early telegraph shows origin/danger/charge before release',
        enemy.lastGroundTelegraphPresentation?.dangerLaneWidth === 12
        && enemy.lastGroundTelegraphPresentation?.edgeRails === 4
        && enemy.lastGroundTelegraphPresentation?.centreOpen === true
        && enemy.lastGroundTelegraphPresentation?.chargeMarks === 2
        && enemy.lastGroundTelegraphPresentation?.countdownSegments === 3
        && enemy.lastGroundTelegraphPresentation?.endpointVisible === true
        && enemy.lastGroundTelegraphPresentation?.release === false);
}

// Countdown semantics must be monotonic and endpoint framing persistent from
// draw-start through release, independent of terrain or target position.
{
    const enemy = createEnemy('tacticalArcher', 40, 60, { tacticalArcher: stubSheet });
    enemy.isGolden = false;
    enemy.state = 'chase';
    enemy._aimDirX = 1;
    enemy._aimDirY = 0;
    const countdown = [];
    for (const progress of [0.08, 0.42, 0.74, 0.96]) {
        const events = [];
        enemy.attackTimer = enemy.attackTotal * (1 - progress);
        enemy.draw(new RecordingContext(events));
        countdown.push(enemy.lastGroundTelegraphPresentation?.countdownSegments);
        check(`telegraph endpoint persists at ${Math.round(progress * 100)} percent`,
            enemy.lastGroundTelegraphPresentation?.endpointVisible === true);
    }
    check('ranged countdown resolves monotonically from three pips to one',
        countdown.join(',') === '3,2,1,1', countdown.join(','));
}

// Charge hierarchy is deliberately compact: no additive charge geometry and
// the only near-white mark is a single release pixel, never a card-sized fill.
{
    const { events } = captureRangedPresentation(1, 0);
    const presentationGeometry = events.filter((event) => event.type !== 'sprite');
    const additive = presentationGeometry.filter((event) => event.composite === 'lighter');
    const bone = events.filter((event) => event.type === 'fillRect'
        && String(event.fillStyle).includes('216, 255, 245'));
    check('ranged presentation uses no additive haze', additive.length === 0, `${additive.length} additive calls`);
    check('release highlight is at most one pixel', bone.every((event) => event.w === 1 && event.h === 1));
}


// Tank and wisp areas now share the same terrain anchor and opaque ink/core
// language instead of floating at body center or washing the scene in bloom.
for (const [label, captured] of [
    ['tank AOE', captureAreaPresentation('duneWarden', (enemy) => {
        enemy.aoeWindup = enemy.config.aoeWindup * 0.5;
        enemy.attackTimer = enemy.aoeWindup;
        enemy.attackTotal = enemy.config.aoeWindup;
    })],
    ['wisp flare', captureAreaPresentation('shroudWisp', (enemy) => {
        enemy.flareTimer = enemy.flareTotal * 0.5;
        enemy.flareDir = { x: 0.6, y: 0.8 };
    })],
]) {
    const groundEllipses = captured.events.filter((event) => event.type === 'stroke'
        && event.path.some((part) => part.op === 'ellipse'
            && part.x === captured.ground.x && part.y === captured.ground.y));
    const additive = captured.events.filter((event) => event.type !== 'sprite' && event.composite === 'lighter');
    check(`${label} is centered on the contact anchor`, groundEllipses.length >= 2, `${groundEllipses.length} rings`);
    check(`${label} has dark support and two-pixel core`, groundEllipses.some((event) =>
        event.lineWidth === ENEMY_PRESENTATION.telegraphOuterWidth)
        && groundEllipses.some((event) => event.lineWidth === ENEMY_PRESENTATION.telegraphCoreWidth));
    check(`${label} uses no additive ground haze`, additive.length === 0, `${additive.length} additive calls`);
}

// Hurt staging: the body displaces along the real incoming direction, uses a
// brief directional squash, and confirms impact with a bounded source-over
// chip instead of random jitter or a white additive card.
{
    const events = [];
    const sheet = {
        cols: 4,
        rows: 4,
        drawFrame(ctx, col, row, x, y, options = {}) {
            events.push({
                type: 'sprite', col, row, x, y,
                alpha: options.alpha ?? ctx.globalAlpha,
                composite: ctx.globalCompositeOperation,
                filter: ctx.filter,
            });
        },
    };
    const enemy = createEnemy('blightworm', 50, 70, { blightworm: sheet });
    enemy.isGolden = false;
    const hit = enemy.takeHit(DIR.RIGHT, 1);
    const fresh = getEnemyHurtPresentation(enemy);
    check('regular enemy accepts the staged hit', hit);
    check('hurt recoil travels in the incoming hit direction',
        fresh.active && fresh.offsetX > 0 && fresh.dirX === 1 && fresh.dirY === 0,
        JSON.stringify(fresh));
    check('hurt recoil is a readable three-to-five pixel impulse',
        fresh.recoilPx >= 3 && fresh.recoilPx <= 5 && fresh.offsetX === fresh.recoilPx,
        JSON.stringify(fresh));
    check('hurt recoil includes a clear but bounded directional squash',
        fresh.scaleX < 1 && fresh.scaleY > 1
        && fresh.scaleX >= 0.86 && fresh.scaleY <= 1.11,
        `${fresh.scaleX}/${fresh.scaleY}`);
    check('fresh hit begins on a held contact beat with a full skid budget',
        fresh.beat === 'contact' && fresh.hitStopActive && fresh.skidLength === 8,
        JSON.stringify(fresh));
    enemy.draw(new RecordingContext(events));
    const body = events.find((event) => event.type === 'sprite' && event.filter === 'none');
    check('drawn hurt body uses deterministic recoil displacement',
        body?.x === enemy.x + fresh.offsetX && body?.y === enemy.y + fresh.offsetY,
        body ? `${body.x},${body.y}` : 'missing body');
    const impactTint = events.find((event) =>
        event.type === 'sprite' && event.filter === ENEMY_PRESENTATION.impactFilter);
    check('hit confirmation is a restrained source-over coral silhouette',
        impactTint?.composite === 'source-over' && impactTint.alpha <= 0.4);
    const whiteTint = events.find((event) =>
        event.type === 'sprite' && event.filter === ENEMY_PRESENTATION.whiteFlashFilter);
    check('first impact beat includes a bounded white palette key',
        whiteTint?.composite === 'source-over' && whiteTint.alpha > 0 && whiteTint.alpha <= 0.52);
    const impactGeometry = events.filter((event) => event.type !== 'sprite'
        && String(event.fillStyle).includes(ENEMY_PRESENTATION.impact));
    check('impact accent uses source-over coarse pixels',
        impactGeometry.length >= 1
        && impactGeometry.every((event) => event.composite === 'source-over'));
    check('impact response stays inside a compact 32x24 footprint',
        enemy.lastHurtAccentBounds?.w === 32 && enemy.lastHurtAccentBounds?.h === 24);
    check('impact response emits three-to-five directional debris chips',
        enemy.lastHurtAccentBounds?.count >= 3 && enemy.lastHurtAccentBounds?.count <= 5);
    check('impact response telemetry retains contact beat and ground skid',
        enemy.lastHurtAccentBounds?.beat === 'contact'
        && enemy.lastHurtAccentBounds?.skidLength === fresh.skidLength);
    check('hurt presentation contains no additive wash',
        events.every((event) => event.composite !== 'lighter'));

    enemy.stateTimer *= 0.4;
    enemy.flashTimer *= 0.4;
    const decayed = getEnemyHurtPresentation(enemy);
    check('recoil strength decays with the existing hurt and flash timers',
        decayed.strength < fresh.strength && decayed.offsetX <= fresh.offsetX);

    enemy._lastImpactDamage = 99;
    const heavy = getEnemyHurtPresentation(enemy);
    check('damage hierarchy increases only bounded impact shards',
        heavy.accentCount === 5);
}

// Hit-stop is local and deterministic: the enemy freezes at contact while
// the world can continue, then resumes knockback/hurt clocks on the next tick.
{
    const enemy = createEnemy('blightworm', 30, 40, { blightworm: stubSheet });
    enemy.isGolden = false;
    enemy.takeHit(DIR.DOWN, 1);
    const stateBefore = enemy.stateTimer;
    const flashBefore = enemy.flashTimer;
    const player = {
        cx: 400, cy: 400,
        getHitbox: () => ({ x: 400, y: 400, w: 1, h: 1 }),
        takeDamage: () => false,
    };
    const world = { collides: () => false };
    enemy.update(0.02, player, world);
    check('hit-stop holds hurt and flash clocks on the contact pose',
        enemy.hitStopTimer > 0 && enemy.stateTimer === stateBefore && enemy.flashTimer === flashBefore);
    enemy.update(0.04, player, world);
    const releaseState = enemy.stateTimer;
    enemy.update(0.016, player, world);
    check('enemy resumes controlled recoil immediately after hit-stop',
        enemy.hitStopTimer === 0 && enemy.stateTimer < releaseState && enemy.knockback.timer > 0);
}

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
