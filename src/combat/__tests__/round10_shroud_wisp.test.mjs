import { ENEMY_CONFIGS, createEnemy } from '../../../js/enemy.js';

function assert(condition, message) {
    if (!condition) throw new Error(message);
}

function makeWorld() {
    return { collides: () => false };
}

function makePlayer(x = 96, y = 88) {
    return {
        x,
        y,
        w: 32,
        h: 40,
        damageTaken: 0,
        get cx() { return this.x + this.w / 2; },
        get cy() { return this.y + this.h / 2; },
        getHitbox() {
            return { x: this.x + 9, y: this.y + 18, w: 14, h: 16 };
        },
        takeDamage(amount) {
            this.damageTaken += amount;
            return true;
        },
    };
}

const originalRandom = Math.random;
Math.random = () => 0.5;

try {
    const config = ENEMY_CONFIGS.shroudWisp;
    assert(config, 'Shroud Wisp config is missing');
    assert(config.frameW === 32 && config.frameH === 36, 'Shroud Wisp frame size mismatch');
    assert(config.isShroudWisp === true, 'Shroud Wisp behavior flag missing');

    const world = makeWorld();
    const player = makePlayer(72, 88);
    const wisp = createEnemy('shroudWisp', 64, 88, {});
    assert(wisp.kind === 'shroudWisp', 'createEnemy did not create a Shroud Wisp');

    wisp.flareCooldown = 0;
    wisp.update(1 / 60, player, world);
    assert(wisp.flareTimer > 0, 'Shroud Wisp did not enter flare windup near target');

    for (let i = 0; i < 45; i++) wisp.update(1 / 60, player, world);
    assert(player.damageTaken === config.contactDamage, 'Shroud Wisp flare did not apply exactly one contact hit');
    assert(wisp.veilTimer > 0, 'Shroud Wisp did not veil after flare dash');

    const veiled = createEnemy('shroudWisp', 160, 88, {});
    veiled.veilTimer = config.veiledDuration;
    const physicalBefore = veiled.health;
    veiled.takeHit(2, 4, { damageType: 'physical' });
    assert(physicalBefore - veiled.health === 2, 'Veiled physical damage was not reduced');

    const magicBefore = veiled.health;
    veiled.takeHit(2, 1, { damageType: 'magic' });
    assert(magicBefore - veiled.health === 1, 'Magic damage should bypass veil physical reduction');

    console.log('round10 shroud wisp headless: PASS');
} finally {
    Math.random = originalRandom;
}
