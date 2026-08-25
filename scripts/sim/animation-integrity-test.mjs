// Regression guard for player frame semantics, attack orientation, and the
// cinematic first-tick synchronization bugs reported during visual playtests.
// Run: node scripts/sim/animation-integrity-test.mjs
import {
    Player,
    PLAYER_ATTACK_BODY_PHASES,
    PLAYER_ATTACK_POSE_STYLE,
    PLAYER_ATTACK_PRESENTATION,
    PLAYER_LOCOMOTION_PHASES,
    PLAYER_SLASH_FRAME_SEQUENCE,
    PLAYER_SLASH_TRAIL_STYLE,
    PLAYER_SLASH_VISUAL_SCALE,
    PLAYER_WALK_FRAME_SEQUENCE,
    PLAYER_WEAPONS,
    getPlayerAttackBodyPose,
    getPlayerLocomotionPose,
} from '../../js/player.js';
import { DIR, NATIVE_HEIGHT, NATIVE_WIDTH } from '../../js/constants.js';
import { Camera } from '../../js/camera.js';
import { CinematicRunner } from '../../js/cinematic.js';

let passed = 0;
let failed = 0;
function check(name, condition, detail = '') {
    if (condition) passed++;
    else {
        failed++;
        console.error(`  FAIL: ${name}${detail ? ` — ${detail}` : ''}`);
    }
}

const sheetCalls = [];
const player = new Player(100, 100, {
    playerSheet: { drawFrame: (...args) => sheetCalls.push({ kind: 'body', args }) },
    slashSheet: { drawFrame: (...args) => sheetCalls.push({ kind: 'slash', args }) },
});
const world = { collides: () => false };
const heldRight = {
    getMovement: () => ({ x: 1, y: 0 }),
    wasPressed: () => false,
    wasLeftClicked: () => false,
};

const walkColumns = new Set();
const walkSequence = [];
for (let i = 0; i < 18; i++) {
    player.update(0.1, heldRight, world);
    const col = player._currentFrame().col;
    walkColumns.add(col);
    walkSequence.push(col);
}
check('walk loop uses the four locomotion columns 0-3',
    [...walkColumns].sort().join(',') === '0,1,2,3',
    `saw ${[...walkColumns].sort().join(',')}`);
check('walk loop never enters any authored attack column',
    ![4, 5, 6].some((column) => walkColumns.has(column)));
check('walk semantic sequence completes a six-beat gait',
    PLAYER_WALK_FRAME_SEQUENCE.join(',') === '1,2,3,2,1,0');
check('runtime walk repeats the authored six-beat loop',
    walkSequence.slice(0, 12).join(',') === '2,3,2,1,0,1,2,3,2,1,0,1',
    `saw ${walkSequence.slice(0, 12).join(',')}`);
check('locomotion exposes six named visual phases',
    PLAYER_LOCOMOTION_PHASES.length === 6
    && new Set(PLAYER_LOCOMOTION_PHASES.map((phase) => phase.name)).size === 6);
const gait = PLAYER_LOCOMOTION_PHASES.map((_, index) => getPlayerLocomotionPose(DIR.RIGHT, index));
check('gait has separate plants, pass-throughs, flight, and settle',
    gait[0].name === 'rearPlant' && gait[1].name === 'rearPass'
    && gait[2].name === 'flight' && gait[3].name === 'frontPass'
    && gait[4].name === 'frontPlant' && gait[5].name === 'settle');
check('flight lifts the body and contracts its shadow',
    gait[2].bodyOffset.y < gait[0].bodyOffset.y
    && gait[2].shadowScale < gait[0].shadowScale);
check('opposed plants transfer weight to opposite sides',
    gait[0].weight === -gait[4].weight && gait[0].weight !== 0);
check('six-beat gait has a three-pixel forward silhouette transfer',
    Math.max(...gait.map((pose) => pose.bodyOffset.x))
        - Math.min(...gait.map((pose) => pose.bodyOffset.x)) >= 3,
    gait.map((pose) => pose.bodyOffset.x).join(','));
check('gait visibly squashes on plants and stretches in flight',
    gait[0].bodyScaleX > gait[2].bodyScaleX
    && gait[0].bodyScaleY < gait[2].bodyScaleY
    && new Set(gait.map((pose) => `${pose.bodyScaleX}/${pose.bodyScaleY}`)).size >= 4);
for (const direction of [DIR.DOWN, DIR.LEFT, DIR.RIGHT, DIR.UP]) {
    const phases = PLAYER_LOCOMOTION_PHASES.map((_, index) => getPlayerLocomotionPose(direction, index));
    const forward = direction === DIR.LEFT ? { x: -1, y: 0 }
        : direction === DIR.RIGHT ? { x: 1, y: 0 }
            : direction === DIR.UP ? { x: 0, y: -1 }
                : { x: 0, y: 1 };
    const projections = phases.map((pose) => pose.bodyOffset.x * forward.x + pose.bodyOffset.y * forward.y);
    check(`direction ${direction} gait advances from rear plant to front plant`,
        projections[4] - projections[0] >= 3,
        projections.join(','));
}
check('attack body phases align exactly with the real melee activity window',
    PLAYER_ATTACK_BODY_PHASES.windupEnd === 0.08
    && PLAYER_ATTACK_BODY_PHASES.anticipationEnd === 0.18
    && PLAYER_ATTACK_BODY_PHASES.contactEnd === 0.44
    && PLAYER_ATTACK_BODY_PHASES.impactEnd === 0.72
    && PLAYER_ATTACK_BODY_PHASES.recoveryEnd === 0.88
    && PLAYER_ATTACK_BODY_PHASES.anticipationColumn === 5
    && PLAYER_ATTACK_BODY_PHASES.impactColumn === 4
    && PLAYER_ATTACK_BODY_PHASES.recoveryColumn === 6);
check('body action presentation stays normal-blended and grid restrained',
    PLAYER_ATTACK_POSE_STYLE.composite === 'source-over'
    && PLAYER_ATTACK_POSE_STYLE.maxBodyOffset === 3
    && PLAYER_ATTACK_POSE_STYLE.phases.length === 6);
check('Shardfang trail preserves cyan hue instead of additive white saturation',
    PLAYER_SLASH_TRAIL_STYLE.composite === 'source-over'
    && PLAYER_SLASH_TRAIL_STYLE.shardfang.outer[2] > PLAYER_SLASH_TRAIL_STYLE.shardfang.outer[0]
    && PLAYER_SLASH_TRAIL_STYLE.shardfang.mid[2] > PLAYER_SLASH_TRAIL_STYLE.shardfang.mid[0]
    && PLAYER_SLASH_TRAIL_STYLE.shardfang.core[2] > PLAYER_SLASH_TRAIL_STYLE.shardfang.core[0]);

const expectedAttacks = [
    [DIR.LEFT, Math.PI, (o) => o.x < player.w / 2, 'left'],
    [DIR.RIGHT, 0, (o) => o.x > player.w / 2, 'right'],
    [DIR.UP, -Math.PI / 2, (o) => o.y < player.h / 2, 'up'],
    [DIR.DOWN, Math.PI / 2, (o) => o.y > player.h / 2, 'down'],
];
for (const [direction, angle, sideCheck, label] of expectedAttacks) {
    const anticipationPose = getPlayerAttackBodyPose(direction, 0.08);
    const impactPose = getPlayerAttackBodyPose(direction, 0.5);
    const recoveryPose = getPlayerAttackBodyPose(direction, 0.9);
    const forward = direction === DIR.LEFT ? { x: -1, y: 0 }
        : direction === DIR.RIGHT ? { x: 1, y: 0 }
            : direction === DIR.UP ? { x: 0, y: -1 }
                : { x: 0, y: 1 };
    const anticipationProjection = anticipationPose.bodyOffset.x * forward.x
        + anticipationPose.bodyOffset.y * forward.y;
    const impactProjection = impactPose.bodyOffset.x * forward.x
        + impactPose.bodyOffset.y * forward.y;
    check(`${label} body phases use three distinct authored columns`,
        new Set([anticipationPose.column, impactPose.column, recoveryPose.column]).size === 3);
    check(`${label} body coils away then commits into contact`,
        anticipationProjection < 0 && impactProjection > 0
        && recoveryPose.bodyOffset.x === 0 && recoveryPose.bodyOffset.y === 0);
    check(`${label} only contact pose advertises an active strike`,
        !anticipationPose.active && impactPose.active && !recoveryPose.active);
    const authoredPhases = [0.03, 0.12, 0.30, 0.58, 0.80, 0.94]
        .map((progress) => getPlayerAttackBodyPose(direction, progress));
    check(`${label} attack has two anticipation beats, contact, overshoot and two recoveries`,
        authoredPhases.map((pose) => pose.phase).join(',')
            === 'windup,coil,contact,overshoot,recovery,settle');
    check(`${label} anticipation is inactive and contact/overshoot match the hit window`,
        authoredPhases.slice(0, 2).every((pose) => pose.anticipation && !pose.active)
        && authoredPhases.slice(2, 4).every((pose) => pose.active)
        && authoredPhases.slice(4).every((pose) => pose.recovery && !pose.active));
    const authoredProjection = authoredPhases.map((pose) =>
        pose.bodyOffset.x * forward.x + pose.bodyOffset.y * forward.y);
    check(`${label} body weight coils, contacts, overshoots, then settles`,
        authoredProjection.join(',') === '-1,-2,2,3,1,0',
        authoredProjection.join(','));
    const longitudinalScale = (pose) => direction === DIR.LEFT || direction === DIR.RIGHT
        ? pose.bodyScaleX : pose.bodyScaleY;
    check(`${label} attack compresses on coil then stretches through overshoot`,
        longitudinalScale(authoredPhases[1]) < 1
        && longitudinalScale(authoredPhases[2]) > 1
        && longitudinalScale(authoredPhases[3]) > longitudinalScale(authoredPhases[2])
        && longitudinalScale(authoredPhases[5]) === 1);
    check(`${label} contact shadow contracts then recovers to a planted base`,
        authoredPhases[2].shadowScale < authoredPhases[1].shadowScale
        && authoredPhases[4].shadowScale > authoredPhases[3].shadowScale
        && authoredPhases[5].shadowScale === 1);

    player.direction = direction;
    player._startAttack();
    player.attackTimer = player.attackDuration * 0.92;
    check(`${label} attack begins in a readable anticipation pose`,
        player._currentFrame().col === PLAYER_ATTACK_BODY_PHASES.anticipationColumn
        && player._currentFrame().row === direction);
    check(`${label} anticipation does not expose an early hitbox`, player.getAttackRect() === null);

    player.attackTimer = player.attackDuration * 0.5;
    check(`${label} active hit uses impact column 4 and matching direction row`,
        player._currentFrame().col === PLAYER_ATTACK_BODY_PHASES.impactColumn
        && player._currentFrame().row === direction);
    const offset = player._slashOffset();
    check(`${label} slash origin is on the ${label} side`, sideCheck(offset), JSON.stringify(offset));
    sheetCalls.length = 0;
    player._drawSlash({});
    const slashCall = sheetCalls.find((entry) => entry.kind === 'slash');
    const actualAngle = slashCall?.args?.[5]?.rotation;
    check(`${label} slash rotation is oriented correctly`,
        Math.abs(actualAngle - angle) < 1e-9,
        `angle=${actualAngle}`);
    const rect = player.getAttackRect();
    const pcx = player.x + player.w / 2;
    const pcy = player.y + player.h / 2;
    const rcx = rect.x + rect.w / 2;
    const rcy = rect.y + rect.h / 2;
    const rectOnSide = direction === DIR.LEFT ? rcx < pcx
        : direction === DIR.RIGHT ? rcx > pcx
            : direction === DIR.UP ? rcy < pcy
                : rcy > pcy;
    check(`${label} melee hitbox is on the same side as the slash`, rectOnSide, JSON.stringify(rect));

    const crescentEvents = [];
    const crescentCtx = {
        imageSmoothingEnabled: true,
        globalCompositeOperation: 'source-over',
        fillStyle: '#000',
        save() {}, restore() {},
        fillRect(x, y, w, h) { crescentEvents.push({ x, y, w, h, fillStyle: this.fillStyle }); },
    };
    player._drawPixelAttackCrescent(crescentCtx, 0.5);
    check(`${label} ink-keyed contact tip stays inside exact hitbox reach`,
        player.lastPixelCrescent.tipDistance + player.lastPixelCrescent.tipInkRadius
            <= player.lastPixelCrescent.reachRadius,
        JSON.stringify(player.lastPixelCrescent));
    check(`${label} crescent contains terrain-independent ink under-key`,
        crescentEvents.some((event) => String(event.fillStyle).includes(PLAYER_SLASH_TRAIL_STYLE.ink.join(', '))));
    const groundingEvents = [];
    const groundingCtx = {
        globalCompositeOperation: 'source-over', imageSmoothingEnabled: true, fillStyle: '#000',
        save() {}, restore() {},
        fillRect(x, y, w, h) { groundingEvents.push({ x, y, w, h, composite: this.globalCompositeOperation }); },
    };
    player._drawAttackGrounding(groundingCtx, impactPose);
    check(`${label} contact pose plants a compact directional skid`,
        player.lastAttackGrounding?.active === true
        && player.lastAttackGrounding?.skidLength === 7
        && player.lastAttackGrounding?.braceWidth === 9
        && groundingEvents.length >= 8,
        JSON.stringify(player.lastAttackGrounding));
    check(`${label} action grounding remains source-over`,
        groundingEvents.every((event) => event.composite === 'source-over'));

    player.attackTimer = player.attackDuration * 0.12;
    check(`${label} attack ends in a grounded recovery pose`,
        player._currentFrame().col === PLAYER_ATTACK_BODY_PHASES.recoveryColumn
        && player._currentFrame().row === direction);
    check(`${label} recovery retracts the melee hitbox`, player.getAttackRect() === null);
    player.attackTimer = 0;
    player.attackCooldownTimer = 0;
}

// Trail telemetry is captured from the real update path. It must retain the
// locked direction/reach after the active frame is gone, and its renderer is
// required to use grid-aligned rectangles rather than antialiased arc strokes.
const idleInput = {
    getMovement: () => ({ x: 0, y: 0 }),
    wasPressed: () => false,
    wasLeftClicked: () => false,
};
for (const [direction, angle, , label] of expectedAttacks) {
    player.direction = direction;
    player.attackCooldownTimer = 0;
    player._startAttack();
    player.attackTimer = player.attackDuration * 0.62;
    player.slashTrail.length = 0;
    player._lastSlashTrailPhase = -1;
    player.update(0.016, idleInput, world);
    const trail = player.slashTrail[0];
    const rect = PLAYER_WEAPONS.shardfang.rects[direction];
    const expectedReach = direction === DIR.LEFT ? player.w / 2 - rect.x
        : direction === DIR.RIGHT ? rect.x + rect.w - player.w / 2
            : direction === DIR.UP ? player.h / 2 - rect.y
                : rect.y + rect.h - player.h / 2;
    check(`${label} trail locks the attack direction and angle`,
        trail?.direction === direction && Math.abs(trail.angle - angle) < 1e-9);
    check(`${label} trail reach is derived from the live melee rectangle`,
        trail?.reachRadius === expectedReach, `${trail?.reachRadius}/${expectedReach}`);
    player.attackTimer = 0;
    player.update(0.05, idleInput, world);
    check(`${label} direction-shaped trail persists after contact`, player.slashTrail.length > 0);
}

const trailEvents = [];
const trailCtx = {
    imageSmoothingEnabled: true,
    globalCompositeOperation: 'source-over',
    fillStyle: '#000',
    save() {}, restore() {},
    fillRect(x, y, w, h) { trailEvents.push({ x, y, w, h, composite: this.globalCompositeOperation, fillStyle: this.fillStyle }); },
};
player._drawSlashTrail(trailCtx);
check('persistent trail is made from coarse pixel rectangles',
    trailEvents.length >= 20
    && trailEvents.every((event) => Number.isInteger(event.x) && Number.isInteger(event.y)
        && Number.isInteger(event.w) && Number.isInteger(event.h)));
check('persistent trail stays source-over with no canvas arc dependency',
    trailEvents.every((event) => event.composite === PLAYER_SLASH_TRAIL_STYLE.composite));
check('persistent trail never accumulates an oversized dark contour',
    trailEvents.every((event) => event.w <= 3 && event.h <= 3));

check('slash origins are horizontally symmetric',
    PLAYER_ATTACK_PRESENTATION[DIR.LEFT].slashOrigin.x
        + PLAYER_ATTACK_PRESENTATION[DIR.RIGHT].slashOrigin.x === player.w);
check('slash origins are vertically symmetric around the body action center',
    PLAYER_ATTACK_PRESENTATION[DIR.UP].slashOrigin.y
        + PLAYER_ATTACK_PRESENTATION[DIR.DOWN].slashOrigin.y === 38);
check('UP slash layers behind the body while other directions layer in front',
    PLAYER_ATTACK_PRESENTATION[DIR.UP].layer === 'behind'
    && [DIR.DOWN, DIR.LEFT, DIR.RIGHT].every(
        (direction) => PLAYER_ATTACK_PRESENTATION[direction].layer === 'front',
    ));

player.attackDirection = DIR.RIGHT;
const slashFrames = [];
for (const progress of [0.05, 0.30, 0.55, 0.80]) {
    player.attackTimer = player.attackDuration * (1 - progress);
    sheetCalls.length = 0;
    player._drawSlash({});
    slashFrames.push(sheetCalls.find((entry) => entry.kind === 'slash')?.args?.[1]);
}
check('slash effect grows from anticipation to impact in source-sheet order',
    slashFrames.join(',') === PLAYER_SLASH_FRAME_SEQUENCE.join(','),
    `saw ${slashFrames.join(',')}`);
const slashDraw = sheetCalls.find((entry) => entry.kind === 'slash')?.args?.[5];
check('slash crescent is symmetrically scaled around its 24px source center',
    slashDraw?.scaleX === PLAYER_SLASH_VISUAL_SCALE
    && slashDraw?.scaleY === PLAYER_SLASH_VISUAL_SCALE
    && slashDraw?.originX === 24
    && slashDraw?.originY === 24);
check('white impact frame is attenuated below the cyan travel frames', slashDraw?.alpha === 0.56);
player.externalAttackOverlay = true;
player.attackDirection = DIR.RIGHT;
player.attackTimer = player.attackDuration * 0.5;
sheetCalls.length = 0;
player.drawAttackOverlay({});
check('front slash has a dedicated post-entity overlay draw',
    sheetCalls.some((entry) => entry.kind === 'slash'));
player.externalAttackOverlay = false;
player.attackTimer = 0;

for (const [direction, , , label] of expectedAttacks) {
    const presentation = PLAYER_ATTACK_PRESENTATION[direction];
    const rect = PLAYER_WEAPONS.shardfang.rects[direction];
    const horizontal = direction === DIR.LEFT || direction === DIR.RIGHT;
    const bodyCenter = horizontal ? player.w / 2 : player.h / 2;
    const origin = horizontal ? presentation.slashOrigin.x : presentation.slashOrigin.y;
    const visualEnvelope = Math.abs(origin - bodyCenter) + 24 * PLAYER_SLASH_VISUAL_SCALE;
    const hitboxEnvelope = direction === DIR.LEFT ? player.w / 2 - rect.x
        : direction === DIR.RIGHT ? rect.x + rect.w - player.w / 2
            : direction === DIR.UP ? player.h / 2 - rect.y
                : rect.y + rect.h - player.h / 2;
    check(`${label} slash visual envelope does not over-promise hitbox reach`,
        visualEnvelope <= hitboxEnvelope,
        `visual=${visualEnvelope}, hitbox=${hitboxEnvelope}`);
}

for (const weapon of Object.values(PLAYER_WEAPONS).filter((entry) => entry.type === 'melee')) {
    const left = weapon.rects[DIR.LEFT];
    const right = weapon.rects[DIR.RIGHT];
    const up = weapon.rects[DIR.UP];
    const down = weapon.rects[DIR.DOWN];
    const leftReach = 16 - left.x;
    const rightReach = right.x + right.w - 16;
    const upReach = 20 - up.y;
    const downReach = down.y + down.h - 20;
    check(`${weapon.id} horizontal hitbox reach is symmetric`,
        Math.abs(leftReach - rightReach) <= 2,
        `left=${leftReach}, right=${rightReach}`);
    check(`${weapon.id} vertical hitbox reach is symmetric`,
        Math.abs(upReach - downReach) <= 2,
        `up=${upReach}, down=${downReach}`);
}

const camera = new Camera();
camera.x = 0;
camera.y = 0;
camera._initialized = true;
const runner = new CinematicRunner(camera);
runner.play({ id: 'timing-test', shots: [{ x: 100, y: 40, duration: 1, hold: 0 }] });
runner.update(0.25);
check('cinematic camera advances on its first update tick', camera.x > 0 && camera.y > 0,
    `camera=(${camera.x},${camera.y})`);
check('cinematic shot clock and camera tween stay synchronized',
    Math.abs(runner.shotElapsed - camera._tween.elapsed) < 1e-9,
    `shot=${runner.shotElapsed}, tween=${camera._tween?.elapsed}`);
runner.update(0.75);
check('cinematic reaches the exact shot endpoint', camera.x === 100 && camera.y === 40,
    `camera=(${camera.x},${camera.y})`);
check('single-shot cinematic completes without a boundary hitch', !runner.active);

const skipCamera = new Camera();
skipCamera.worldW = 1600;
skipCamera.worldH = 1100;
const skipTarget = { cx: 400, cy: 360 };
const skipRunner = new CinematicRunner(skipCamera);
let skipCompleted = 0;
skipRunner.play({
    id: 'skip-test',
    shots: [
        { x: 100, y: 40, duration: 3 },
        { x: 300, y: 140, duration: 3 },
        { x: 500, y: 240, duration: 3 },
    ],
    releaseTarget: skipTarget,
    releaseBlend: 0.4,
    onComplete: () => { skipCompleted++; },
});
skipRunner.update(0.2);
skipRunner.skipAll();
check('one skip command ends the entire multi-shot cinematic', !skipRunner.active);
check('whole-cinematic skip invokes completion exactly once', skipCompleted === 1);
check('whole-cinematic skip returns camera immediately to follow mode', !skipCamera.isCinematicActive());
check('whole-cinematic skip restores gameplay scale', skipCamera.scale === 1);

const boundedCamera = new Camera();
boundedCamera.worldW = 1664;
boundedCamera.worldH = 1152;
boundedCamera.panToCenter(-500, -500, 1, 'linear', null, 3.6);
check('centered cinematic pan clamps the left map edge', boundedCamera._tween.endX === 0,
    `endX=${boundedCamera._tween.endX}`);
check('centered cinematic pan clamps the top map edge', boundedCamera._tween.endY === 0,
    `endY=${boundedCamera._tween.endY}`);
boundedCamera.panToCenter(5000, 5000, 1, 'linear', null, 3.6);
const maxX = boundedCamera.worldW - NATIVE_WIDTH * 3.6;
const maxY = boundedCamera.worldH - NATIVE_HEIGHT * 3.6;
check('centered cinematic pan clamps the right map edge', Math.abs(boundedCamera._tween.endX - maxX) < 1e-9,
    `endX=${boundedCamera._tween.endX}, max=${maxX}`);
check('centered cinematic pan clamps the bottom map edge', Math.abs(boundedCamera._tween.endY - maxY) < 1e-9,
    `endY=${boundedCamera._tween.endY}, max=${maxY}`);

console.log(`Animation integrity test: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
