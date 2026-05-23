import { ENEMY_CONFIGS, createEnemy } from '../js/enemy.js';

function assert(condition, message) {
    if (!condition) throw new Error(message);
}

function makeWorld() {
    return { collides: () => false };
}

function makePlayer(x = 120, y = 96) {
    return {
        x,
        y,
        w: 32,
        h: 40,
        damageTaken: 0,
        get cx() { return this.x + this.w / 2; },
        get cy() { return this.y + this.h / 2; },
        getHitbox() {
            return { x: this.x + 11, y: this.y + 26, w: 10, h: 10 };
        },
        takeDamage(amount) {
            this.damageTaken += amount;
            return true;
        },
    };
}

function tickUntilProjectile(enemy, player, world, seconds = 2.5) {
    const steps = Math.ceil(seconds * 60);
    for (let i = 0; i < steps; i++) {
        enemy.update(1 / 60, player, world);
        const projectile = enemy.consumeProjectile();
        if (projectile) return projectile;
    }
    return null;
}

const originalRandom = Math.random;
Math.random = () => 0.5; // Disable rare golden variants for deterministic HP.

try {
    assert(ENEMY_CONFIGS.aetherSentinel?.isRanged === true, 'Aether Sentinel config missing ranged flag');
    assert(ENEMY_CONFIGS.sundustSlinger?.isRanged === true, 'Sundust Slinger config missing ranged flag');

    const world = makeWorld();
    const player = makePlayer(150, 90);

    const sentinel = createEnemy('aetherSentinel', 32, 96, {});
    sentinel.shootCooldown = 0;
    const aetherBolt = tickUntilProjectile(sentinel, player, world);
    assert(aetherBolt, 'Aether Sentinel did not emit a projectile');
    assert(aetherBolt.kind === 'aetherBolt', 'Aether Sentinel projectile kind mismatch');
    assert(aetherBolt.speed === ENEMY_CONFIGS.aetherSentinel.projectileSpeed, 'Aether Sentinel projectile speed mismatch');

    const sentinelHp = sentinel.health;
    sentinel.takeHit(2, 4, { damageType: 'magic' });
    assert(sentinelHp - sentinel.health === 2, 'Aether Sentinel magic resist did not reduce damage as expected');

    const slinger = createEnemy('sundustSlinger', 40, 96, {});
    slinger.shootCooldown = 0;
    const dustStone = tickUntilProjectile(slinger, player, world);
    assert(dustStone, 'Sundust Slinger did not emit a projectile');
    assert(dustStone.kind === 'sundustStone', 'Sundust Slinger projectile kind mismatch');

    const worm = createEnemy('sandworm', 100, 100, {});
    assert(worm.segments.length === ENEMY_CONFIGS.sandworm.segmentCount, 'Sandworm segment count mismatch');
    assert(worm.health === 42, 'Sandworm aggregate HP mismatch');

    worm.emergeTimer = 0;
    worm.focusSegmentIndex = 3;
    worm.takeHit(2, 3);
    assert(worm.segments[3].health === 3, 'Sandworm segment damage did not land on focused body segment');
    assert(worm.health === 39, 'Sandworm aggregate HP did not track segment damage');

    const tail = worm.segments[worm.segments.length - 1];
    const tailTarget = makePlayer(tail.cx - 16, tail.cy - 20);
    worm.tailWhipCooldown = 0;
    worm.update(1 / 60, tailTarget, world);
    assert(worm.tailWhipTimer > 0, 'Sandworm tail whip did not start near tail target');
    for (let i = 0; i < 40; i++) worm.update(1 / 60, tailTarget, world);
    assert(tailTarget.damageTaken > 0, 'Sandworm tail whip did not damage target during strike');

    const saved = worm.serializeState();
    const restored = createEnemy('sandworm', 100, 100, {});
    restored.restoreState(saved);
    assert(restored.segments[3].health === worm.segments[3].health, 'Sandworm segment restore mismatch');
    assert(restored.health === worm.health, 'Sandworm aggregate restore mismatch');

    console.log('round4 enemy mechanics smoke: PASS');
} finally {
    Math.random = originalRandom;
}
