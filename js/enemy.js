import { DIR } from './constants.js?v=20260525-r10-codex-echo';

let NEXT_ENEMY_ID = 1;

function dirToVector(direction) {
    switch (direction) {
        case DIR.LEFT: return { x: -1, y: 0 };
        case DIR.RIGHT: return { x: 1, y: 0 };
        case DIR.UP: return { x: 0, y: -1 };
        default: return { x: 0, y: 1 };
    }
}

function frame(col, row = 0) {
    return { col, row };
}

function chooseDuration([min, max]) {
    return min + Math.random() * (max - min);
}

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function resolveSequenceFrame(frames, progress) {
    const safeFrames = frames?.length ? frames : [frame(0, 0)];
    const clamped = Math.max(0, Math.min(0.999, progress));
    return safeFrames[Math.min(safeFrames.length - 1, Math.floor(clamped * safeFrames.length))];
}

export const ENEMY_CONFIGS = {
    blightworm: {
        kind: 'blightworm',
        src: 'assets/sprites/enemies/blightworm_sheet.png',
        frameW: 32,
        frameH: 24,
        hudLabel: 'BLIGHTWORM',
        toastLabel: 'BLIGHTWORM',
        maxHealth: 3,
        xpReward: 3,
        wanderSpeed: 14,
        chaseSpeed: 30,
        aggroRadius: 92,
        loseRadius: 130,
        contactDamage: 1,
        contactPush: { x: 22, y: 16 },
        attackCooldown: 0.9,
        hurtDuration: 0.24,
        deathDuration: 0.34,
        knockbackSpeed: 58,
        knockbackDuration: 0.12,
        leashRadius: 52,
        hitbox: { x: 5, y: 10, w: 22, h: 12 },
        shadow: { x: 6, y: 15, w: 18, h: 4 },
        flashJitter: { x: 1.2, y: 0.8 },
        spawnSearch: { maxRadius: 72, step: 6 },
        idleDuration: [0.7, 1.4],
        wanderDuration: [0.7, 1.8],
        walkAnimSpeed: 7,
        chaseAnimSpeed: 11,
        animations: {
            idle: frame(0, 0),
            walk: [frame(0, 0), frame(1, 0), frame(2, 0), frame(3, 0)],
            hurt: [frame(1, 1), frame(2, 1)],
            death: [frame(1, 1), frame(2, 1), frame(3, 1)],
        },
    },
    sunscarab: {
        kind: 'sunscarab',
        src: 'assets/sprites/enemies/sunscarab_strip.png',
        frameW: 48,
        frameH: 32,
        hudLabel: 'SUNSCARAB',
        toastLabel: 'SUNSCARAB',
        maxHealth: 2,
        xpReward: 2,
        wanderSpeed: 18,
        chaseSpeed: 38,
        aggroRadius: 104,
        loseRadius: 148,
        contactDamage: 1,
        contactPush: { x: 24, y: 16 },
        attackCooldown: 0.8,
        hurtDuration: 0.26,
        deathDuration: 0.34,
        knockbackSpeed: 64,
        knockbackDuration: 0.12,
        leashRadius: 64,
        hitbox: { x: 8, y: 16, w: 32, h: 12 },
        shadow: { x: 10, y: 24, w: 26, h: 4 },
        flashJitter: { x: 1.4, y: 0.9 },
        spawnSearch: { maxRadius: 84, step: 6 },
        idleDuration: [0.55, 1.15],
        wanderDuration: [0.65, 1.45],
        walkAnimSpeed: 8,
        chaseAnimSpeed: 12,
        animations: {
            idle: frame(0, 0),
            walk: [frame(1, 0), frame(2, 0), frame(3, 0), frame(4, 0)],
            hurt: [frame(5, 0), frame(6, 0)],
        },
    },
    duneWarden: {
        kind: 'duneWarden',
        src: 'assets/sprites/enemies/dune_warden_strip.png',
        frameW: 40,
        frameH: 48,
        hudLabel: 'DUNE WARDEN',
        toastLabel: 'DUNE WARDEN',
        maxHealth: 4,
        xpReward: 6,
        wanderSpeed: 10,
        chaseSpeed: 21,
        aggroRadius: 116,
        loseRadius: 156,
        contactDamage: 1,
        contactPush: { x: 24, y: 18 },
        attackCooldown: 1.05,
        hurtDuration: 0.28,
        deathDuration: 0.36,
        knockbackSpeed: 52,
        knockbackDuration: 0.12,
        leashRadius: 60,
        hitbox: { x: 11, y: 18, w: 18, h: 26 },
        shadow: { x: 12, y: 44, w: 16, h: 3 },
        flashJitter: { x: 1.1, y: 0.8 },
        spawnSearch: { maxRadius: 90, step: 6 },
        idleDuration: [0.75, 1.35],
        wanderDuration: [0.75, 1.55],
        walkAnimSpeed: 5.5,
        chaseAnimSpeed: 7.5,
        // Tank mechanic (Goliath-lite): the Dune Warden was styled as a heavy
        // unit but fought like a slow touch-mob. Now it BLOCKS a fraction of
        // hits (so you can't just trade into it — flank or wait out the block)
        // and performs a telegraphed ground-pound (the orange danger ring) you
        // must step out of. Identity: "out-position, don't out-DPS." Block/
        // AOE magnitudes are below the Goliath's (it's mid-tier, not a boss).
        isTank: true,
        blockChance: 0.4,
        blockReduction: 0.6,
        aoeAttackInterval: 4.0,
        aoeWindup: 0.42,
        aoeRadius: 38,
        aoeDamage: 1,
        // Sheet has only idle/walk/hurt (5 frames); map the slam/block poses
        // onto walk/idle frames — the danger ring + charge-dot carry the read.
        animations: {
            idle: frame(0, 0),
            walk: [frame(1, 0), frame(2, 0)],
            hurt: [frame(3, 0), frame(4, 0)],
            attack: [frame(2, 0), frame(1, 0)],
            block: [frame(0, 0), frame(0, 0)],
        },
    },
    rusher: {
        kind: 'rusher',
        src: 'assets/sprites/enemies/rusher_sheet.png',
        frameW: 28,
        frameH: 28,
        hudLabel: 'RUSHER',
        toastLabel: 'RUSHER',
        maxHealth: 2,
        xpReward: 4,
        wanderSpeed: 22,
        chaseSpeed: 62,
        aggroRadius: 118,
        loseRadius: 168,
        contactDamage: 1,
        contactPush: { x: 26, y: 18 },
        attackCooldown: 0.7,
        hurtDuration: 0.22,
        deathDuration: 0.42,
        knockbackSpeed: 70,
        knockbackDuration: 0.10,
        leashRadius: 100,
        hitbox: { x: 6, y: 14, w: 16, h: 12 },
        shadow: { x: 7, y: 24, w: 14, h: 3 },
        flashJitter: { x: 1.6, y: 1.0 },
        spawnSearch: { maxRadius: 80, step: 6 },
        idleDuration: [0.4, 0.9],
        wanderDuration: [0.4, 1.0],
        walkAnimSpeed: 9,
        chaseAnimSpeed: 14,
        // Burst-charge: the Rusher's distinctiveness mechanic. Telegraphed
        // windup -> fast committed dash along a locked line -> vulnerable
        // recovery. chaseSpeed (62) is its prowl; chargeSpeed (165) is the
        // lunge. Tuned so the windup is clearly readable and the recovery
        // is a real punish window.
        isCharger: true,
        chargeWindup: 0.42,
        chargeSpeed: 165,
        chargeDashDuration: 0.3,
        chargeRecover: 0.7,
        chargeCooldown: 1.7,
        chargeMinRange: 40,
        chargeMaxRange: 132,
        // Sheet rows: 0=walkN, 1=walkE, 2=walkS, 3=walkW, 4=hurt, 5=death
        // We use the side view (row 1) for the universal walk and rely on facingLeft flipping.
        animations: {
            idle: frame(0, 1),
            walk: [frame(0, 1), frame(1, 1)],
            hurt: [frame(0, 4), frame(1, 4)],
            death: [frame(0, 5), frame(1, 5)],
        },
    },
    tacticalArcher: {
        kind: 'tacticalArcher',
        src: 'assets/sprites/enemies/archer_sheet.png',
        frameW: 22,
        frameH: 32,
        hudLabel: 'TACTICAL ARCHER',
        toastLabel: 'ARCHER',
        maxHealth: 2,
        xpReward: 5,
        wanderSpeed: 12,
        chaseSpeed: 22,
        aggroRadius: 150,
        loseRadius: 200,
        contactDamage: 1,
        contactPush: { x: 18, y: 14 },
        attackCooldown: 1.4,
        hurtDuration: 0.26,
        deathDuration: 0.46,
        knockbackSpeed: 50,
        knockbackDuration: 0.12,
        leashRadius: 90,
        hitbox: { x: 6, y: 12, w: 12, h: 18 },
        shadow: { x: 6, y: 28, w: 12, h: 3 },
        flashJitter: { x: 1.3, y: 0.9 },
        spawnSearch: { maxRadius: 96, step: 6 },
        idleDuration: [0.7, 1.4],
        wanderDuration: [0.7, 1.6],
        walkAnimSpeed: 6,
        chaseAnimSpeed: 8,
        // Ranged tunables
        isRanged: true,
        // Longer draw (was default 0.32) so the aim-line + late release give a
        // clearly dodgeable window. Timing only — projectile damage/cadence
        // unchanged (attackCooldown gates fire rate, not attackTotal).
        attackTotal: 0.5,
        arrowSpeed: 130,
        arrowDamage: 1,
        shootRange: 142,
        keepDistance: 88,
        retreatSpeed: 28,
        // Archer personality: clean linear backpedal — "spacing puzzle you
        // must corner."
        panicRange: 40,
        panicSpeedMult: 1.7,
        // Sheet rows: 0=walk, 1=attack N, 2=attack E, 3=damage, 4=death(wisp)
        animations: {
            idle: frame(0, 0),
            walk: [frame(0, 0), frame(1, 0)],
            attack: [frame(0, 2), frame(1, 2)],
            hurt: [frame(0, 3), frame(1, 3)],
            death: [frame(0, 4), frame(1, 4)],
        },
    },
    aetherSentinel: {
        kind: 'aetherSentinel',
        src: 'assets/sprites/enemies/aether_sentinel_sheet.png',
        frameW: 32,
        frameH: 40,
        hudLabel: 'AETHER SENTINEL',
        toastLabel: 'SENTINEL',
        maxHealth: 5,
        xpReward: 10,
        wanderSpeed: 10,
        chaseSpeed: 20,
        aggroRadius: 176,
        loseRadius: 224,
        contactDamage: 1,
        contactPush: { x: 18, y: 14 },
        attackCooldown: 1.65,
        hurtDuration: 0.24,
        deathDuration: 0.54,
        knockbackSpeed: 36,
        knockbackDuration: 0.10,
        leashRadius: 120,
        hitbox: { x: 8, y: 14, w: 16, h: 22 },
        shadow: { x: 8, y: 35, w: 16, h: 4 },
        flashJitter: { x: 1.0, y: 0.7 },
        spawnSearch: { maxRadius: 96, step: 6 },
        idleDuration: [0.8, 1.5],
        wanderDuration: [0.8, 1.7],
        walkAnimSpeed: 5,
        chaseAnimSpeed: 7,
        isRanged: true,
        attackTotal: 0.52,
        projectileKind: 'aetherBolt',
        projectileSpeed: 112,
        projectileDamage: 1,
        projectileLife: 2.1,
        projectileRadius: 6,
        projectileOffsetY: -8,
        shootRange: 168,
        keepDistance: 104,
        retreatSpeed: 24,
        magicResist: 0.45,
        // Sentinel personality: the tanky caster (magicResist) — holds its
        // ground longest, only a mild panic shuffle. "Stand-and-tank."
        panicRange: 30,
        panicSpeedMult: 1.15,
        animations: {
            idle: frame(0, 0),
            walk: [frame(0, 0), frame(1, 0)],
            attack: [frame(0, 1), frame(1, 1)],
            hurt: [frame(0, 2), frame(1, 2)],
            death: [frame(0, 3), frame(1, 3)],
        },
    },
    sundustSlinger: {
        kind: 'sundustSlinger',
        src: 'assets/sprites/enemies/sundust_slinger_sheet.png',
        frameW: 30,
        frameH: 34,
        hudLabel: 'SUNDUST SLINGER',
        toastLabel: 'SLINGER',
        maxHealth: 3,
        xpReward: 8,
        wanderSpeed: 13,
        chaseSpeed: 24,
        aggroRadius: 160,
        loseRadius: 210,
        contactDamage: 1,
        contactPush: { x: 20, y: 14 },
        attackCooldown: 1.18,
        hurtDuration: 0.23,
        deathDuration: 0.46,
        knockbackSpeed: 52,
        knockbackDuration: 0.11,
        leashRadius: 112,
        hitbox: { x: 7, y: 13, w: 16, h: 18 },
        shadow: { x: 7, y: 30, w: 16, h: 4 },
        flashJitter: { x: 1.4, y: 0.9 },
        spawnSearch: { maxRadius: 96, step: 6 },
        idleDuration: [0.55, 1.15],
        wanderDuration: [0.6, 1.45],
        walkAnimSpeed: 7,
        chaseAnimSpeed: 9,
        isRanged: true,
        attackTotal: 0.44,
        projectileKind: 'sundustStone',
        projectileSpeed: 148,
        projectileDamage: 1,
        projectileLife: 1.55,
        projectileRadius: 5,
        projectileOffsetY: -2,
        shootRange: 144,
        keepDistance: 80,
        retreatSpeed: 34,
        // Slinger personality: skittish — fast flee with a sideways jink, so
        // it's the hardest to corner. "Evasive scrambler."
        panicRange: 42,
        panicSpeedMult: 1.5,
        panicSidestep: 0.7,
        animations: {
            idle: frame(0, 0),
            walk: [frame(0, 0), frame(1, 0)],
            attack: [frame(0, 1), frame(1, 1)],
            hurt: [frame(0, 2), frame(1, 2)],
            death: [frame(0, 3), frame(1, 3)],
        },
    },
    goliath: {
        kind: 'goliath',
        src: 'assets/sprites/enemies/goliath_sheet.png',
        frameW: 64,
        frameH: 56,
        hudLabel: 'GOLIATH CHAKRAM BEETLE',
        toastLabel: 'GOLIATH',
        maxHealth: 9,
        xpReward: 18,
        wanderSpeed: 8,
        chaseSpeed: 17,
        aggroRadius: 130,
        loseRadius: 200,
        contactDamage: 2,
        contactPush: { x: 36, y: 24 },
        attackCooldown: 1.6,
        hurtDuration: 0.32,
        deathDuration: 0.62,
        knockbackSpeed: 26,
        knockbackDuration: 0.10,
        leashRadius: 110,
        hitbox: { x: 16, y: 24, w: 32, h: 24 },
        shadow: { x: 18, y: 50, w: 28, h: 4 },
        flashJitter: { x: 1.0, y: 0.6 },
        spawnSearch: { maxRadius: 110, step: 8 },
        idleDuration: [0.8, 1.6],
        wanderDuration: [0.8, 1.8],
        walkAnimSpeed: 4,
        chaseAnimSpeed: 6,
        // Tank tunables
        isTank: true,
        blockChance: 0.45,
        blockReduction: 0.6,
        aoeAttackInterval: 3.4,
        aoeWindup: 0.35,
        aoeRadius: 56,
        aoeDamage: 2,
        // Sheet rows: 0=idle, 1=walk, 2=block, 3=attack, 4=hurt, 5=death
        animations: {
            idle: frame(0, 0),
            walk: [frame(0, 1), frame(1, 1)],
            block: [frame(0, 2), frame(1, 2)],
            attack: [frame(0, 3), frame(1, 3)],
            hurt: [frame(0, 4), frame(1, 4)],
            death: [frame(0, 5), frame(1, 5)],
        },
    },
    coralCrawler: {
        kind: 'coralCrawler',
        src: 'assets/sprites/enemies/coral_crawler_sheet.png',
        frameW: 32,
        frameH: 28,
        hudLabel: 'CORAL CRAWLER',
        toastLabel: 'CRAWLER',
        maxHealth: 3,
        xpReward: 5,
        wanderSpeed: 12,
        chaseSpeed: 26,
        aggroRadius: 96,
        loseRadius: 140,
        contactDamage: 1,
        contactPush: { x: 22, y: 18 },
        attackCooldown: 0.85,
        hurtDuration: 0.24,
        deathDuration: 0.36,
        knockbackSpeed: 52,
        knockbackDuration: 0.12,
        leashRadius: 70,
        hitbox: { x: 6, y: 14, w: 20, h: 12 },
        shadow: { x: 7, y: 23, w: 18, h: 4 },
        flashJitter: { x: 1.2, y: 0.8 },
        spawnSearch: { maxRadius: 80, step: 6 },
        idleDuration: [0.6, 1.2],
        wanderDuration: [0.6, 1.6],
        walkAnimSpeed: 8,
        chaseAnimSpeed: 12,
        // Sheet rows: 0=walk(2 frames), 1=hurt(2), 2=death(2)
        animations: {
            idle: frame(0, 0),
            walk: [frame(0, 0), frame(1, 0)],
            hurt: [frame(0, 1), frame(1, 1)],
            death: [frame(0, 2), frame(1, 2)],
        },
    },
    deepveilSpecter: {
        kind: 'deepveilSpecter',
        src: 'assets/sprites/enemies/deepveil_specter_sheet.png',
        frameW: 28,
        frameH: 36,
        hudLabel: 'DEEPVEIL SPECTER',
        toastLabel: 'SPECTER',
        maxHealth: 2,
        xpReward: 7,
        wanderSpeed: 16,
        chaseSpeed: 30,
        aggroRadius: 128,
        loseRadius: 180,
        contactDamage: 1,
        contactPush: { x: 18, y: 14 },
        attackCooldown: 1.0,
        hurtDuration: 0.22,
        deathDuration: 0.48,
        knockbackSpeed: 46,
        knockbackDuration: 0.10,
        leashRadius: 90,
        hitbox: { x: 6, y: 14, w: 16, h: 18 },
        shadow: { x: 7, y: 32, w: 14, h: 3 },
        flashJitter: { x: 1.3, y: 0.9 },
        spawnSearch: { maxRadius: 90, step: 6 },
        idleDuration: [0.6, 1.3],
        wanderDuration: [0.7, 1.5],
        walkAnimSpeed: 6,
        chaseAnimSpeed: 9,
        // Sheet rows: 0=drift, 1=hurt, 2=fade-out
        animations: {
            idle: frame(0, 0),
            walk: [frame(0, 0), frame(1, 0)],
            hurt: [frame(0, 1), frame(1, 1)],
            death: [frame(0, 2), frame(1, 2)],
        },
    },
    // Final boss — the Tidewarden, fourth of the Four Masters. Two phases:
    //   P1 (HP > 50%): melee charger with periodic coral-crawler summons.
    //   P2 (HP <= 50%): triggers a 1.2s phase-transition pose, then becomes
    //     a ranged caster that fires 3-projectile ink-volleys and kites.
    // game.js handles `pendingSummon` (one queued spawn at a time) and
    // `pendingVolley` (an array of projectiles for a single volley).
    shroudWisp: {
        kind: 'shroudWisp',
        src: 'assets/sprites/enemies/shroud_wisp_sheet.png',
        frameW: 32,
        frameH: 36,
        hudLabel: 'SHROUD WISP',
        toastLabel: 'WISP',
        maxHealth: 3,
        xpReward: 9,
        wanderSpeed: 12,
        chaseSpeed: 24,
        aggroRadius: 134,
        loseRadius: 188,
        contactDamage: 1,
        contactPush: { x: 22, y: 16 },
        attackCooldown: 1.2,
        hurtDuration: 0.24,
        deathDuration: 0.48,
        knockbackSpeed: 44,
        knockbackDuration: 0.10,
        leashRadius: 92,
        hitbox: { x: 8, y: 14, w: 16, h: 18 },
        shadow: { x: 8, y: 32, w: 16, h: 3 },
        flashJitter: { x: 1.2, y: 0.8 },
        spawnSearch: { maxRadius: 92, step: 6 },
        idleDuration: [0.55, 1.15],
        wanderDuration: [0.65, 1.45],
        walkAnimSpeed: 7,
        chaseAnimSpeed: 9,
        isShroudWisp: true,
        veiledDuration: 0.58,
        veiledPhysicalMult: 0.5,
        flareRange: 72,
        flareWindup: 0.20,
        flareDashDuration: 0.30,
        flareDashSpeed: 72,
        orbitSpeed: 28,
        // Sheet rows: 0=drift, 1=flare/hurt/fade.
        animations: {
            idle: frame(0, 0),
            walk: [frame(0, 0), frame(1, 0), frame(2, 0), frame(3, 0)],
            attack: [frame(0, 1), frame(1, 1)],
            veil: [frame(2, 1), frame(3, 1)],
            hurt: [frame(1, 1)],
            death: [frame(2, 1), frame(3, 1)],
        },
    },
    tidewarden: {
        kind: 'tidewarden',
        src: 'assets/sprites/enemies/tidewarden_sheet.png',
        frameW: 48,
        frameH: 56,
        hudLabel: 'TIDEWARDEN',
        toastLabel: 'TIDEWARDEN',
        maxHealth: 60,
        xpReward: 150,
        wanderSpeed: 18,
        chaseSpeed: 38,
        aggroRadius: 9999,
        loseRadius: 9999,
        contactDamage: 3,
        contactPush: { x: 48, y: 32 },
        attackCooldown: 1.6,
        hurtDuration: 0.22,
        deathDuration: 2.4,
        knockbackSpeed: 18,
        knockbackDuration: 0.08,
        leashRadius: 9999,
        isBoss: true,
        isTidewarden: true,
        hitbox: { x: 8, y: 16, w: 32, h: 36 },
        shadow: { x: 6, y: 50, w: 36, h: 6 },
        flashJitter: { x: 1.0, y: 0.7 },
        spawnSearch: { maxRadius: 120, step: 10 },
        idleDuration: [1.2, 2.0],
        wanderDuration: [1.4, 2.4],
        walkAnimSpeed: 4,
        chaseAnimSpeed: 6,
        magicResist: 0.35,
        physicalResist: 0.25,
        // Phase 1 — melee charger
        meleeChargeWindup: 0.45,
        meleeChargeStrike: 0.32,
        // Phase 1 — add summon cadence (game.js spawns one coralCrawler per pendingSummon)
        summonInterval: 6.0,
        summonMaxAlive: 3,
        // Phase 2 — ranged ink-volleys (game.js spawns N projectiles per pendingVolley)
        phaseTransitionDuration: 1.2,
        volleyInterval: 2.6,
        volleyProjectileCount: 3,
        volleySpreadRadians: 0.55,
        projectileKind: 'inkBolt',
        projectileSpeed: 96,
        projectileDamage: 2,
        projectileRadius: 6,
        projectileLife: 2.4,
        projectileOffsetY: -6,
        retreatSpeed: 30,
        keepDistance: 96,
        shootRange: 184,
        animations: {
            // Row 0: 3 drift/walk frames. Row 1: hurt + dying frames.
            idle: frame(0, 0),
            walk: [frame(0, 0), frame(1, 0), frame(2, 0)],
            attack: [frame(2, 0)],
            hurt: [frame(0, 1)],
            death: [frame(1, 1), frame(2, 1)],
        },
    },
    sandworm: {
        kind: 'sandworm',
        src: 'assets/sprites/boss/sandworm_sheet.png',
        frameW: 182,
        frameH: 96,
        hudLabel: 'SAND WORM',
        toastLabel: 'SAND WORM',
        maxHealth: 42,
        xpReward: 60,
        wanderSpeed: 16,
        chaseSpeed: 34,
        aggroRadius: 9999,
        loseRadius: 9999,
        contactDamage: 2,
        contactPush: { x: 42, y: 30 },
        attackCooldown: 1.15,
        hurtDuration: 0.22,
        deathDuration: 1.4,
        knockbackSpeed: 24,
        knockbackDuration: 0.08,
        leashRadius: 9999,
        // Scaled render. Actual frame is 182x96; boss draws at 0.6 scale.
        isBoss: true,
        renderScale: 0.6,
        // Hitbox is expressed in scaled-render space for consistency with other enemies.
        hitbox: { x: 22, y: 14, w: 65, h: 38 },
        shadow: { x: 16, y: 50, w: 78, h: 6 },
        flashJitter: { x: 1.2, y: 0.8 },
        spawnSearch: { maxRadius: 140, step: 10 },
        idleDuration: [1.0, 1.6],
        wanderDuration: [1.0, 1.8],
        walkAnimSpeed: 3,
        chaseAnimSpeed: 5,
        biteWindup: 0.35,
        biteLinger: 0.25,
        segmentCount: 6,
        segmentSpacing: 20,
        headHealth: 12,
        bodyHealth: 6,
        tailWhipCooldown: 3.4,
        tailWhipWindup: 0.42,
        tailWhipStrike: 0.26,
        tailWhipRadius: 46,
        tailWhipDamage: 2,
        animations: {
            // col 0 = idle, col 1 = bite, col 2 = hurt, col 3 = dying
            idle: frame(0, 0),
            walk: [frame(0, 0), frame(1, 0)],
            attack: [frame(1, 0)],
            hurt: [frame(2, 0)],
            death: [frame(3, 0), frame(3, 0)],
        },
    },
};

export function normalizeEnemyKind(kind) {
    return ENEMY_CONFIGS[kind] ? kind : 'blightworm';
}

export function createEnemy(kind, x, y, enemySheets) {
    const resolvedKind = normalizeEnemyKind(kind);
    const config = ENEMY_CONFIGS[resolvedKind];
    const sheet = enemySheets?.[resolvedKind] || null;
    if (config.isTidewarden) return new TidewardenBoss(x, y, config, sheet);
    if (config.isBoss) return new SandwormBoss(x, y, config, sheet);
    if (config.isShroudWisp) return new ShroudWispEnemy(x, y, config, sheet);
    if (config.isRanged) return new RangedEnemy(x, y, config, sheet);
    if (config.isCharger) return new ChargerEnemy(x, y, config, sheet);
    if (config.isTank) return new TankEnemy(x, y, config, sheet);
    return new Enemy(x, y, config, sheet);
}

export class Enemy {
    constructor(x, y, config, sheet) {
        this.id = NEXT_ENEMY_ID++;
        this.kind = config.kind;
        this.config = config;
        this.sheet = sheet;
        this.x = x;
        this.y = y;
        this.w = config.frameW;
        this.h = config.frameH;

        this.homeX = x;
        this.homeY = y;

        // Rare "golden" variant: ~7% chance on regular mobs. Gets extra HP, triple XP,
        // and a visible golden aura to telegraph the reward.
        this.isGolden = config.xpReward && config.xpReward < 50 && Math.random() < 0.07;
        const goldMult = this.isGolden ? 2 : 1;
        const goldXp = this.isGolden ? 3 : 1;

        this.health = config.maxHealth * goldMult;
        this.maxHealth = config.maxHealth * goldMult;
        this.xpReward = (config.xpReward ?? 1) * goldXp;
        this.hudLabel = this.isGolden ? `AMBER ${config.hudLabel || ''}`.trim() : config.hudLabel;
        this.toastLabel = this.isGolden ? `AMBER ${config.toastLabel || ''}`.trim() : config.toastLabel;

        this.state = 'idle';
        this.stateTimer = chooseDuration(config.idleDuration);
        this.animTimer = 0;
        this.frame = 0;
        this.facingLeft = false;

        this.move = { x: 0, y: 0 };
        this.biteCooldown = 0;
        this.flashTimer = 0;
        this.knockback = { x: 0, y: 0, timer: 0 };
        this.deathTimer = 0;
        this.stuckTimer = 0;

        // Looksmaxx (Agent 2, R12): per-enemy seed so breathing/idle sin waves
        // don't sync across a herd. Also a one-shot spawn flourish timer
        // (alpha ramp + rising offset + ground halo) used when the game spawns
        // mobs mid-fight via triggerSpawnFlourish().
        this._idleSeed = Math.random() * Math.PI * 2;
        this._spawnFlourishTimer = 0;
        this._spawnFlourishDuration = 0;
    }

    /** Trigger a brief spawn flourish on this enemy — used by game.js when
     *  spawning boss adds or summons. Safe no-op if already mid-flourish. */
    triggerSpawnFlourish(duration = 0.55) {
        if (this._spawnFlourishTimer > 0) return;
        this._spawnFlourishDuration = duration;
        this._spawnFlourishTimer = duration;
    }

    get cx() { return this.x + this.w / 2; }
    get cy() { return this.y + this.h / 2; }

    isAlive() {
        return this.state !== 'dead';
    }

    isTargetable() {
        return this.state !== 'dead' && this.state !== 'dying';
    }

    getHitbox() {
        const hitbox = this.config.hitbox;
        return {
            x: this.x + hitbox.x,
            y: this.y + hitbox.y,
            w: hitbox.w,
            h: hitbox.h,
        };
    }

    update(dt, player, world) {
        if (this.state === 'dead') return;

        this.biteCooldown = Math.max(0, this.biteCooldown - dt);
        this.flashTimer = Math.max(0, this.flashTimer - dt);
        if (this._spawnFlourishTimer > 0) {
            this._spawnFlourishTimer = Math.max(0, this._spawnFlourishTimer - dt);
        }

        if (this.knockback.timer > 0) {
            this._move(this.knockback.x * dt, this.knockback.y * dt, world);
            this.knockback.timer = Math.max(0, this.knockback.timer - dt);
        }

        if (this.state === 'dying') {
            this.deathTimer = Math.max(0, this.deathTimer - dt);
            if (this.deathTimer <= 0) this.state = 'dead';
            return;
        }

        const toPlayerX = player.cx - this.cx;
        const toPlayerY = player.cy - this.cy;
        const distSq = toPlayerX * toPlayerX + toPlayerY * toPlayerY;
        const chaseDistSq = this.config.aggroRadius * this.config.aggroRadius;
        const loseDistSq = this.config.loseRadius * this.config.loseRadius;

        if (this.state === 'hurt') {
            this.stateTimer = Math.max(0, this.stateTimer - dt);
            if (this.stateTimer <= 0) {
                this.state = distSq < chaseDistSq ? 'chase' : 'wander';
                this.stateTimer = chooseDuration(this.config.wanderDuration);
            }
        } else {
            if (distSq < chaseDistSq) {
                this.state = 'chase';
            } else if (this.state === 'chase' && distSq > loseDistSq) {
                this.state = 'wander';
                this.stateTimer = chooseDuration(this.config.wanderDuration);
            } else if (this.state === 'idle' || this.state === 'wander') {
                this.stateTimer -= dt;
                if (this.stateTimer <= 0) this._pickNewWander();
            }
        }

        const prevX = this.x;
        const prevY = this.y;

        if (this.state === 'chase') {
            const invLen = 1 / Math.max(1, Math.hypot(toPlayerX, toPlayerY));
            this.move.x = toPlayerX * invLen;
            this.move.y = toPlayerY * invLen;
            this._move(this.move.x * this.config.chaseSpeed * dt, this.move.y * this.config.chaseSpeed * dt, world);
        } else if (this.state === 'wander') {
            this._move(this.move.x * this.config.wanderSpeed * dt, this.move.y * this.config.wanderSpeed * dt, world);
        } else {
            this.move.x = 0;
            this.move.y = 0;
        }

        if (Math.abs(this.move.x) > 0.05) this.facingLeft = this.move.x < 0;

        const moving = Math.abs(this.move.x) > 0.05 || Math.abs(this.move.y) > 0.05 || this.state === 'chase';
        const walkFrames = this.config.animations.walk;
        if (moving && this.state !== 'hurt') {
            this.animTimer += dt * (this.state === 'chase' ? this.config.chaseAnimSpeed : this.config.walkAnimSpeed);
            this.frame = Math.floor(this.animTimer) % walkFrames.length;
        } else if (this.state !== 'hurt') {
            this.frame = 0;
            this.animTimer = 0;
        }

        const movedDistance = Math.hypot(this.x - prevX, this.y - prevY);
        if (moving && movedDistance < 0.18) {
            this.stuckTimer += dt;
        } else {
            this.stuckTimer = 0;
        }

        if (this.stuckTimer > 0.35) {
            if (this.state === 'chase') {
                this._sidestepAroundObstacle(world);
            } else if (this.state === 'wander') {
                this._pickNewWander();
            }
            this.stuckTimer = 0;
        }

        if (this.biteCooldown <= 0 && this.health > 0 && this.state !== 'dying' && this.state !== 'dead' && this._overlaps(player.getHitbox())) {
            const pushX = toPlayerX === 0 ? 0 : toPlayerX / Math.abs(toPlayerX);
            const pushY = toPlayerY === 0 ? 0 : toPlayerY / Math.abs(toPlayerY);
            if (player.takeDamage(this.config.contactDamage, {
                x: pushX * this.config.contactPush.x,
                y: pushY * this.config.contactPush.y,
            })) {
                this.biteCooldown = this.config.attackCooldown;
            }
        }
    }

    takeHit(direction, damage = 1, opts = {}) {
        if (!this.isTargetable()) return false;

        const damageType = opts.damageType || 'physical';
        const resist = damageType === 'magic'
            ? (this.config.magicResist || 0)
            : (this.config.physicalResist || 0);
        const finalDamage = Math.max(1, Math.round(damage * (1 - clamp(resist, 0, 0.85))));

        this.health -= finalDamage;
        this.flashTimer = 0.18;

        const push = dirToVector(direction);
        this.knockback = {
            x: push.x * this.config.knockbackSpeed,
            y: push.y * this.config.knockbackSpeed,
            timer: this.config.knockbackDuration,
        };

        if (this.health <= 0) {
            this.state = 'dying';
            this.deathTimer = this.config.deathDuration;
        } else {
            this.state = 'hurt';
            this.stateTimer = this.config.hurtDuration;
        }

        return true;
    }

    draw(ctx) {
        if (this.state === 'dead') return;

        const frameCoords = this._currentFrame();
        const shadow = this.config.shadow;
        const dyingProgress = this.state === 'dying'
            ? 1 - (this.deathTimer / this.config.deathDuration)
            : 0;
        let alpha = this.state === 'dying'
            ? Math.max(0.25, this.deathTimer / this.config.deathDuration)
            : 1;
        const flash = this.config.flashJitter;
        const jitterX = this.flashTimer > 0 ? (Math.random() * 2 - 1) * flash.x : 0;
        const jitterY = this.flashTimer > 0 ? (Math.random() * 2 - 1) * flash.y : 0;

        // Looksmaxx (Agent 2, R12): subtle "breathing" sin-wave squash on idle
        // enemies. Wander/chase/hurt states feel busy enough already; idle was
        // visually static before this pass.
        let breatheScaleY = 1;
        let breatheScaleX = 1;
        const isIdle = this.state === 'idle';
        if (isIdle) {
            const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
            const phase = Math.sin(now * 1.45 + this._idleSeed);
            breatheScaleY = 1 + phase * 0.035;       // ±3.5% vertical squash
            breatheScaleX = 1 - phase * 0.02;        // counter-bulge for volume
        }

        // Looksmaxx: spawn flourish — rising fade-in + alpha curve + ground
        // halo ring. Triggered externally via triggerSpawnFlourish(). Adds a
        // sense of weight when bosses spawn adds or summons rise from below.
        let spawnRise = 0;
        if (this._spawnFlourishTimer > 0 && this._spawnFlourishDuration > 0) {
            const t = 1 - (this._spawnFlourishTimer / this._spawnFlourishDuration);
            const ease = t * t * (3 - 2 * t); // smoothstep
            spawnRise = (1 - ease) * 14;       // 14px rise from below
            alpha *= ease;

            // Ground halo: expanding cyan-cream ring at feet.
            const ringR = 4 + ease * 20;
            const ringAlpha = (1 - ease) * 0.65;
            const cx = this.x + this.w / 2;
            const groundY = this.y + this.h - 2;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = `rgba(255, 230, 170, ${ringAlpha})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(cx, groundY, ringR, 0, Math.PI * 2);
            ctx.stroke();
            // Inner softer ring for depth.
            ctx.strokeStyle = `rgba(180, 230, 255, ${ringAlpha * 0.6})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(cx, groundY, Math.max(2, ringR - 4), 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.fillRect(
            Math.round(this.x + shadow.x),
            Math.round(this.y + shadow.y),
            shadow.w,
            shadow.h,
        );

        if (!this.sheet) return;

        // Looksmaxx: dying enemies briefly stretch upward + fade — gives the
        // death animation a poof-of-soul feel rather than fizzling out flat.
        if (dyingProgress > 0) {
            const ease = dyingProgress;
            breatheScaleY = 1 + ease * 0.12;
            breatheScaleX = 1 - ease * 0.08;
            // Lift the sprite as it dies (visually "rising soul").
            spawnRise -= ease * 4;
        }

        // Golden variant: pulsing amber halo behind the sprite.
        if (this.isGolden && alpha > 0.4) {
            const t = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 240;
            const pulse = Math.sin(t) * 0.5 + 0.5;
            const auraR = Math.max(12, this.w * 0.55);
            const grad = ctx.createRadialGradient(
                this.x + this.w / 2,
                this.y + this.h / 2,
                2,
                this.x + this.w / 2,
                this.y + this.h / 2,
                auraR,
            );
            grad.addColorStop(0, `rgba(255, 223, 138, ${0.28 + pulse * 0.22})`);
            grad.addColorStop(0.55, `rgba(255, 180, 60, ${0.14 + pulse * 0.12})`);
            grad.addColorStop(1, 'rgba(255, 180, 60, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(
                Math.round(this.x + this.w / 2 - auraR),
                Math.round(this.y + this.h / 2 - auraR),
                Math.round(auraR * 2),
                Math.round(auraR * 2),
            );
        }

        // Apply breathing + spawn-rise transform around all sprite blits.
        const hasTransform = breatheScaleX !== 1 || breatheScaleY !== 1 || spawnRise !== 0;
        const drawX = this.x + jitterX;
        const drawY = this.y + jitterY - spawnRise;
        if (hasTransform) {
            const pivotX = drawX + this.w / 2;
            // Pivot around the feet so the sprite squashes upward, not centered.
            const pivotY = drawY + this.h - 1;
            ctx.save();
            ctx.translate(pivotX, pivotY);
            ctx.scale(breatheScaleX, breatheScaleY);
            ctx.translate(-pivotX, -pivotY);
        }

        this.sheet.drawFrame(
            ctx,
            frameCoords.col,
            frameCoords.row,
            drawX,
            drawY,
            {
                alpha,
                flipX: this.facingLeft,
                originX: this.w / 2,
                originY: this.h / 2,
            },
        );

        // Golden tint overlay: warm additive pass so the sprite reads as gilded.
        if (this.isGolden && alpha > 0.4) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = 0.22;
            this.sheet.drawFrame(
                ctx,
                frameCoords.col,
                frameCoords.row,
                drawX,
                drawY,
                {
                    flipX: this.facingLeft,
                    originX: this.w / 2,
                    originY: this.h / 2,
                },
            );
            ctx.restore();
        }

        // White hit-flash: re-draw the sprite with 'lighter' (additive) blend
        // so only its own opaque pixels brighten — shadow/ground stay clean.
        if (this.flashTimer > 0) {
            const t = Math.max(0, Math.min(1, this.flashTimer / 0.18));
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            // Looksmaxx (Agent 2, R12): boosted from 0.55 → 0.78 max for
            // punchier impact reads — combined with new hit-stop the flash
            // now visibly "pops" rather than gently brightens.
            ctx.globalAlpha = 0.78 * t;
            this.sheet.drawFrame(
                ctx,
                frameCoords.col,
                frameCoords.row,
                drawX,
                drawY,
                {
                    flipX: this.facingLeft,
                    originX: this.w / 2,
                    originY: this.h / 2,
                },
            );
            ctx.restore();
        }

        if (hasTransform) ctx.restore();

        // Looksmaxx (Agent 3, R12): attack-charge dot above the head for any
        // enemy that has an attackTimer ticking (RangedEnemy, TankEnemy in
        // its AOE windup, etc). Brightens as the windup peaks so the player
        // gets a clear "an attack is about to happen" read on top of the
        // sprite's hold-pose. Skipped on bosses (they have richer telegraphs).
        if (this.attackTimer && this.attackTimer > 0 && !this.config.isBoss && this.attackTotal) {
            const chargeT = 1 - Math.max(0, Math.min(1, this.attackTimer / this.attackTotal));
            const dotX = this.x + this.w / 2;
            const dotY = this.y - 4;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            // Color hot orange for melee/AOE, cyan for ranged. Use kind to switch.
            const isRanged = this.config.projectileKind || this.config.arrowSpeed
                || this.config.projectileSpeed;
            const baseRgb = isRanged ? '170, 240, 255' : '255, 180, 100';
            // Ranged units get a fading AIM-LINE along the locked shot direction
            // — the single biggest readability win for off-frame kiters. Brightens
            // as release nears so the player can sidestep the line in time.
            if (isRanged && (this._aimDirX || this._aimDirY)) {
                const cx = this.cx;
                const cy = this.cy + (this.config.projectileOffsetY ?? -4);
                const len = 60 + chargeT * 60;
                const lineAlpha = 0.10 + chargeT * 0.42;
                ctx.strokeStyle = `rgba(${baseRgb}, ${lineAlpha})`;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.lineTo(cx + this._aimDirX * len, cy + this._aimDirY * len);
                ctx.stroke();
                // A small arrowhead tick at the line's end near release.
                if (chargeT > 0.55) {
                    ctx.fillStyle = `rgba(255, 255, 255, ${(chargeT - 0.55) * 1.4})`;
                    ctx.beginPath();
                    ctx.arc(cx + this._aimDirX * len, cy + this._aimDirY * len, 1.6, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            // Charge dot: ~1.5x bigger + brighter for ranged so the tell reads
            // even when the shooter sits near the screen edge.
            const r = isRanged ? (3 + chargeT * 4) : (2 + chargeT * 3);
            const alpha = (isRanged ? 0.65 : 0.55) + chargeT * 0.4;
            ctx.fillStyle = `rgba(${baseRgb}, ${alpha})`;
            ctx.beginPath();
            ctx.arc(dotX, dotY, r, 0, Math.PI * 2);
            ctx.fill();
            // White hot core near release.
            if (chargeT > 0.5) {
                ctx.fillStyle = `rgba(255, 255, 255, ${(chargeT - 0.5) * 1.6})`;
                ctx.beginPath();
                ctx.arc(dotX, dotY, Math.max(0.8, r * 0.5), 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
    }

    _currentFrame() {
        if (this.state === 'hurt') {
            const progress = 1 - (this.stateTimer / this.config.hurtDuration);
            return resolveSequenceFrame(this.config.animations.hurt, progress);
        }

        if (this.state === 'dying') {
            const deathFrames = this.config.animations.death?.length
                ? this.config.animations.death
                : [this.config.animations.hurt[this.config.animations.hurt.length - 1]];
            const progress = 1 - (this.deathTimer / this.config.deathDuration);
            return resolveSequenceFrame(deathFrames, progress);
        }

        const moving = Math.abs(this.move.x) > 0.05 || Math.abs(this.move.y) > 0.05 || this.state === 'chase';
        if (moving) {
            return this.config.animations.walk[this.frame];
        }

        return this.config.animations.idle;
    }

    _pickNewWander() {
        const roll = Math.random();
        if (roll < 0.25) {
            this.state = 'idle';
            this.stateTimer = chooseDuration(this.config.idleDuration);
            this.move.x = 0;
            this.move.y = 0;
            return;
        }

        this.state = 'wander';
        this.stateTimer = chooseDuration(this.config.wanderDuration);

        const angle = Math.random() * Math.PI * 2;
        this.move.x = Math.cos(angle);
        this.move.y = Math.sin(angle);
    }

    _sidestepAroundObstacle(world) {
        const step = 8;
        const sidesteps = [
            { x: -this.move.y * step, y: this.move.x * step },
            { x: this.move.y * step, y: -this.move.x * step },
        ];

        for (const sidestep of sidesteps) {
            const startX = this.x;
            const startY = this.y;
            this._move(sidestep.x, sidestep.y, world);
            if (Math.hypot(this.x - startX, this.y - startY) > 0.15) {
                return;
            }
        }
    }

    _move(dx, dy, world) {
        const hitbox = this.getHitbox();

        if (!world.collides(hitbox.x + dx, hitbox.y, hitbox.w, hitbox.h)) {
            this.x += dx;
        } else if (this.state === 'wander') {
            this.move.x *= -1;
        }

        const movedHitbox = this.getHitbox();
        if (!world.collides(movedHitbox.x, movedHitbox.y + dy, movedHitbox.w, movedHitbox.h)) {
            this.y += dy;
        } else if (this.state === 'wander') {
            this.move.y *= -1;
        }

        if (this.state !== 'chase') {
            const leashX = this.x - this.homeX;
            const leashY = this.y - this.homeY;
            if (leashX * leashX + leashY * leashY > this.config.leashRadius * this.config.leashRadius) {
                const invLen = 1 / Math.max(1, Math.hypot(leashX, leashY));
                this.move.x = -leashX * invLen;
                this.move.y = -leashY * invLen;
            }
        }
    }

    _overlaps(rect) {
        const hitbox = this.getHitbox();
        return (
            hitbox.x < rect.x + rect.w &&
            hitbox.x + hitbox.w > rect.x &&
            hitbox.y < rect.y + rect.h &&
            hitbox.y + hitbox.h > rect.y
        );
    }
}

export class Blightworm extends Enemy {
    constructor(x, y, sheet) {
        super(x, y, ENEMY_CONFIGS.blightworm, sheet);
    }
}

/**
 * ChargerEnemy: the Rusher. Its identity is "fast," but speed alone is a
 * stat, not a mechanic. This gives it a telegraphed burst-charge so the
 * player must read-and-dodge: chase to mid-range, a windup (cyan streak +
 * charge-dot), a fast committed dash along a LOCKED direction, then a
 * vulnerable recovery. Counterplay: hit it during windup to cancel, or
 * sidestep the dash and punish the recovery. Falls back to normal chase
 * between charges.
 */
export class ChargerEnemy extends Enemy {
    constructor(x, y, config, sheet) {
        super(x, y, config, sheet);
        this.chargeCooldown = 0.8 + Math.random() * 0.8;
        this.chargeWindup = 0;
        this.chargeDash = 0;
        this.chargeRecover = 0;
        this.chargeDir = { x: 1, y: 0 };
        this.chargeHitDone = false;
        this._chargeWindupTotal = config.chargeWindup || 0.4;
    }

    update(dt, player, world) {
        if (this.state === 'dead') return;
        this.chargeCooldown = Math.max(0, this.chargeCooldown - dt);

        // While a charge phase is active OR the rusher is staggered, this
        // class drives everything and returns early — so it must do the
        // housekeeping (flash decay, knockback) that super.update would
        // otherwise own. The normal-chase branch defers fully to super.
        const chargeActive = this.chargeWindup > 0 || this.chargeDash > 0 || this.chargeRecover > 0;
        if (chargeActive || this.state === 'hurt' || this.state === 'dying') {
            this.flashTimer = Math.max(0, this.flashTimer - dt);
            if (this._spawnFlourishTimer > 0) this._spawnFlourishTimer = Math.max(0, this._spawnFlourishTimer - dt);
            if (this.knockback.timer > 0) {
                this._move(this.knockback.x * dt, this.knockback.y * dt, world);
                this.knockback.timer = Math.max(0, this.knockback.timer - dt);
            }
        }

        if (this.state === 'dying') {
            this.deathTimer = Math.max(0, this.deathTimer - dt);
            if (this.deathTimer <= 0) this.state = 'dead';
            return;
        }
        if (this.state === 'hurt') {
            // Normal hurt stun still applies; charge phases are cancelled in takeHit.
            this.stateTimer = Math.max(0, this.stateTimer - dt);
            if (this.stateTimer <= 0) this.state = 'chase';
            return;
        }

        // --- Charge state machine (takes full control while active) ---
        if (this.chargeWindup > 0) {
            this.chargeWindup -= dt;
            // Drive the existing above-head charge-dot telegraph.
            this.attackTimer = this.chargeWindup;
            this.attackTotal = this._chargeWindupTotal;
            this.move.x = 0; this.move.y = 0;
            if (this.chargeWindup <= 0) {
                this.chargeDash = this.config.chargeDashDuration || 0.32;
                this.chargeHitDone = false;
                this.attackTimer = 0;
            }
            return;
        }
        if (this.chargeDash > 0) {
            this.chargeDash -= dt;
            const spd = this.config.chargeSpeed || 150;
            this._move(this.chargeDir.x * spd * dt, this.chargeDir.y * spd * dt, world);
            this.facingLeft = this.chargeDir.x < 0;
            if (!this.chargeHitDone && this.health > 0 && this._overlaps(player.getHitbox())) {
                this.chargeHitDone = true;
                const push = this.config.contactPush;
                if (player.takeDamage(this.config.contactDamage, {
                    x: this.chargeDir.x * push.x * 1.6,
                    y: this.chargeDir.y * push.y * 1.6,
                })) {
                    this.biteCooldown = this.config.attackCooldown;
                }
            }
            // brisk dash anim
            this.animTimer += dt * this.config.chaseAnimSpeed * 1.4;
            const wf = this.config.animations.walk;
            this.frame = Math.floor(this.animTimer) % wf.length;
            if (this.chargeDash <= 0) this.chargeRecover = this.config.chargeRecover || 0.65;
            return;
        }
        if (this.chargeRecover > 0) {
            // Stand still, vulnerable — the punish window.
            this.chargeRecover -= dt;
            this.move.x = 0; this.move.y = 0;
            this.frame = 0;
            if (this.chargeRecover <= 0) this.chargeCooldown = this.config.chargeCooldown || 1.6;
            return;
        }

        // --- Normal chase between charges ---
        super.update(dt, player, world);

        const dx = player.cx - this.cx;
        const dy = player.cy - this.cy;
        const dist = Math.hypot(dx, dy);
        const minR = this.config.chargeMinRange || 38;
        const maxR = this.config.chargeMaxRange || 130;
        if (this.state === 'chase' && this.chargeCooldown <= 0 && dist >= minR && dist <= maxR) {
            this.chargeWindup = this._chargeWindupTotal;
            const len = Math.max(0.001, dist);
            this.chargeDir = { x: dx / len, y: dy / len };
            this.facingLeft = this.chargeDir.x < 0;
        }
    }

    // Getting hit during the windup CANCELS the charge — rewards an alert
    // player who interrupts the lunge instead of waiting for the dash.
    takeHit(direction, damage = 1, opts = {}) {
        const hit = super.takeHit(direction, damage, opts);
        if (hit && this.chargeWindup > 0) {
            this.chargeWindup = 0;
            this.attackTimer = 0;
            this.chargeCooldown = Math.max(this.chargeCooldown, 0.7);
        }
        return hit;
    }

    draw(ctx) {
        // Charge-direction streak during the windup so the lunge line reads
        // even when the rusher is near the screen edge (reuses the language
        // of the archer aim-line, in the rusher's hot-cyan).
        if (this.chargeWindup > 0) {
            const chargeT = 1 - Math.max(0, Math.min(1, this.chargeWindup / this._chargeWindupTotal));
            const cx = this.cx;
            const cy = this.cy;
            const len = 22 + chargeT * 40;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = `rgba(120, 240, 255, ${0.18 + chargeT * 0.5})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + this.chargeDir.x * len, cy + this.chargeDir.y * len);
            ctx.stroke();
            ctx.restore();
        }
        super.draw(ctx);
    }
}

/**
 * RangedEnemy: Tactical Archer.
 * Tries to maintain a comfortable shooting distance from the player and
 * fires arrow projectiles on a cooldown when within range and line-of-sight.
 */
export class RangedEnemy extends Enemy {
    constructor(x, y, config, sheet) {
        super(x, y, config, sheet);
        this.shootCooldown = 0.6 + Math.random() * 0.8;
        this.attackTimer = 0;            // remaining time on attack pose
        this.attackTotal = config.attackTotal || 0.32;
        this.firedThisAttack = false;
        this.pendingProjectile = null;   // { dirX, dirY, originX, originY }
        this._sidestepSign = Math.random() < 0.5 ? -1 : 1;  // panic-flee jink dir
    }

    consumeProjectile() {
        const p = this.pendingProjectile;
        this.pendingProjectile = null;
        return p;
    }

    update(dt, player, world) {
        if (this.state === 'dead') return;

        this.biteCooldown = Math.max(0, this.biteCooldown - dt);
        this.flashTimer = Math.max(0, this.flashTimer - dt);
        if (this._spawnFlourishTimer > 0) {
            this._spawnFlourishTimer = Math.max(0, this._spawnFlourishTimer - dt);
        }
        this.shootCooldown = Math.max(0, this.shootCooldown - dt);
        if (this.attackTimer > 0) {
            this.attackTimer = Math.max(0, this.attackTimer - dt);
        }

        if (this.knockback.timer > 0) {
            this._move(this.knockback.x * dt, this.knockback.y * dt, world);
            this.knockback.timer = Math.max(0, this.knockback.timer - dt);
        }

        if (this.state === 'dying') {
            this.deathTimer = Math.max(0, this.deathTimer - dt);
            if (this.deathTimer <= 0) this.state = 'dead';
            return;
        }

        const toPlayerX = player.cx - this.cx;
        const toPlayerY = player.cy - this.cy;
        const dist = Math.hypot(toPlayerX, toPlayerY);
        const aggro = this.config.aggroRadius;
        const lose = this.config.loseRadius;
        const shootRange = this.config.shootRange || this.config.aggroRadius;
        const keep = this.config.keepDistance || 84;

        if (this.state === 'hurt') {
            this.stateTimer = Math.max(0, this.stateTimer - dt);
            if (this.stateTimer <= 0) {
                this.state = dist < aggro ? 'chase' : 'wander';
                this.stateTimer = chooseDuration(this.config.wanderDuration);
            }
        } else {
            if (dist < aggro) {
                this.state = 'chase';
            } else if (this.state === 'chase' && dist > lose) {
                this.state = 'wander';
                this.stateTimer = chooseDuration(this.config.wanderDuration);
            } else if (this.state === 'idle' || this.state === 'wander') {
                this.stateTimer -= dt;
                if (this.stateTimer <= 0) this._pickNewWander();
            }
        }

        // Movement: kite away if too close, hold if in shoot zone, approach if too far.
        const invDist = dist > 0.001 ? 1 / dist : 0;
        const dirToPlayerX = toPlayerX * invDist;
        const dirToPlayerY = toPlayerY * invDist;
        if (this.state === 'chase') {
            if (this.attackTimer > 0) {
                this.move.x = 0;
                this.move.y = 0;
            } else if (dist < keep - 6) {
                // Retreat — and PANIC-FLEE when the player gets right on top of
                // it (a real chase the player must commit to, vs. the old "walk
                // up and it stands there"). Each ranged unit flees with a
                // distinct personality (config tunables), so the three readskins
                // finally feel like three enemies.
                const panic = dist < (this.config.panicRange || 0);
                const spd = this.config.retreatSpeed * (panic ? (this.config.panicSpeedMult || 1.6) : 1);
                let mx = -dirToPlayerX;
                let my = -dirToPlayerY;
                if (panic && this.config.panicSidestep) {
                    // Slinger: jink sideways while fleeing instead of a clean line.
                    mx += -dirToPlayerY * this.config.panicSidestep * this._sidestepSign;
                    my += dirToPlayerX * this.config.panicSidestep * this._sidestepSign;
                    const l = Math.hypot(mx, my) || 1;
                    mx /= l; my /= l;
                }
                this.move.x = mx;
                this.move.y = my;
                this._move(mx * spd * dt, my * spd * dt, world);
            } else if (dist > shootRange) {
                // close in
                this.move.x = dirToPlayerX;
                this.move.y = dirToPlayerY;
                this._move(this.move.x * this.config.chaseSpeed * dt, this.move.y * this.config.chaseSpeed * dt, world);
            } else {
                // strafe a tiny bit so they're not statues
                const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
                const strafe = Math.sin(now * 0.002 + this.id) * 0.4;
                this.move.x = -dirToPlayerY * strafe;
                this.move.y = dirToPlayerX * strafe;
                this._move(this.move.x * this.config.wanderSpeed * dt, this.move.y * this.config.wanderSpeed * dt, world);
            }
        } else if (this.state === 'wander') {
            this._move(this.move.x * this.config.wanderSpeed * dt, this.move.y * this.config.wanderSpeed * dt, world);
        } else {
            this.move.x = 0;
            this.move.y = 0;
        }

        // Always face the player when in combat
        if (this.state === 'chase' || this.attackTimer > 0) {
            this.facingLeft = toPlayerX < 0;
        } else if (Math.abs(this.move.x) > 0.05) {
            this.facingLeft = this.move.x < 0;
        }

        // Animate
        const moving = this.attackTimer <= 0 && (Math.abs(this.move.x) > 0.05 || Math.abs(this.move.y) > 0.05);
        const walkFrames = this.config.animations.walk;
        if (this.attackTimer > 0) {
            // hold attack frame mapped over windup
            this.frame = this.attackTimer > this.attackTotal * 0.5 ? 0 : 1;
        } else if (moving && this.state !== 'hurt') {
            this.animTimer += dt * (this.state === 'chase' ? this.config.chaseAnimSpeed : this.config.walkAnimSpeed);
            this.frame = Math.floor(this.animTimer) % walkFrames.length;
        } else if (this.state !== 'hurt') {
            this.frame = 0;
            this.animTimer = 0;
        }

        // Try to shoot
        if (
            this.state === 'chase' &&
            this.attackTimer <= 0 &&
            this.shootCooldown <= 0 &&
            dist <= shootRange &&
            dist >= keep * 0.5
        ) {
            this.attackTimer = this.attackTotal;
            this.firedThisAttack = false;
            this.shootCooldown = this.config.attackCooldown;
            // Lock the aim direction at draw-start so the aim-line tell points
            // where the arrow will actually go (and doesn't swing with the
            // player during the windup — that would make it un-dodgeable).
            this._aimDirX = dirToPlayerX;
            this._aimDirY = dirToPlayerY;
        }

        // Release the arrow LATE in the windup (75% elapsed, was 45%) so the
        // draw-pose + aim-line give the player a readable ~0.35s dodge window.
        // The playtest caught the old release the very next frame after the
        // pose appeared — literally un-reactable.
        if (this.attackTimer > 0 && !this.firedThisAttack && this.attackTimer <= this.attackTotal * 0.25) {
            this.firedThisAttack = true;
            this.pendingProjectile = {
                originX: this.cx,
                originY: this.cy + (this.config.projectileOffsetY ?? -4),
                // Fire toward the LOCKED aim direction (committed at draw-start),
                // not the player's live position — so sidestepping the aim-line
                // actually dodges the shot. This is what makes ranged readable.
                dirX: this._aimDirX ?? dirToPlayerX,
                dirY: this._aimDirY ?? dirToPlayerY,
                speed: this.config.projectileSpeed || this.config.arrowSpeed || 120,
                damage: this.config.projectileDamage || this.config.arrowDamage || 1,
                kind: this.config.projectileKind || 'arrow',
                radius: this.config.projectileRadius || 5,
                life: this.config.projectileLife || 1.6,
            };
        }
    }

    _currentFrame() {
        if (this.attackTimer > 0 && this.config.animations.attack) {
            return this.config.animations.attack[this.frame] ?? this.config.animations.attack[0];
        }
        return super._currentFrame();
    }
}

/**
 * TankEnemy: Goliath Chakram Beetle.
 * Heavy melee with two extras: it can BLOCK incoming damage (random chance,
 * playing a block pose with reduced damage), and it periodically performs an
 * AOE swing that hits the player if they're within `aoeRadius`.
 */
export class TankEnemy extends Enemy {
    constructor(x, y, config, sheet) {
        super(x, y, config, sheet);
        this.aoeCooldown = config.aoeAttackInterval * (0.5 + Math.random() * 0.6);
        this.aoeWindup = 0;        // remaining wind-up time before swing
        this.aoeSwingTimer = 0;    // remaining time for swing FX overlay
        this.aoeSwingTotal = 0.22;
        this.aoeFired = false;
        this.blockTimer = 0;       // remaining block pose time
        this.blockTotal = 0.5;
        this.lastSwingFx = null;   // { x, y, timer, total }
    }

    consumeSwingFx() {
        const fx = this.lastSwingFx;
        this.lastSwingFx = null;
        return fx;
    }

    takeHit(direction, damage = 1, opts = {}) {
        if (!this.isTargetable()) return false;
        // Roll block chance unless mid-swing. Block applies on top of normal
        // resists, not instead of them, so any future magic/physical resists
        // on a tank still scale the damage correctly.
        if (this.aoeWindup <= 0 && this.aoeSwingTimer <= 0 && Math.random() < this.config.blockChance) {
            const damageType = opts.damageType || 'physical';
            const resist = damageType === 'magic'
                ? (this.config.magicResist || 0)
                : (this.config.physicalResist || 0);
            const afterResist = damage * (1 - clamp(resist, 0, 0.85));
            const reduced = Math.max(0, Math.round(afterResist * (1 - this.config.blockReduction)));
            this.blockTimer = this.blockTotal;
            this.flashTimer = 0.12;
            // Looksmaxx (Agent 3, R12): flag the block so game.js can spawn
            // a deflect-spark + small ring at the hit point. Consumed once
            // per frame in the enemy-loop processing.
            this.pendingBlockFx = true;
            // Light knockback even on block
            const push = dirToVector(direction);
            this.knockback = {
                x: push.x * this.config.knockbackSpeed * 0.4,
                y: push.y * this.config.knockbackSpeed * 0.4,
                timer: this.config.knockbackDuration,
            };
            if (reduced > 0) {
                this.health -= reduced;
                if (this.health <= 0) {
                    this.state = 'dying';
                    this.deathTimer = this.config.deathDuration;
                }
            }
            return true;
        }
        return super.takeHit(direction, damage, opts);
    }

    update(dt, player, world) {
        if (this.state === 'dead') return;
        this.aoeCooldown = Math.max(0, this.aoeCooldown - dt);
        this.blockTimer = Math.max(0, this.blockTimer - dt);
        const prevWindup = this.aoeWindup;
        if (this.aoeWindup > 0) this.aoeWindup = Math.max(0, this.aoeWindup - dt);
        if (this.aoeSwingTimer > 0) this.aoeSwingTimer = Math.max(0, this.aoeSwingTimer - dt);
        // Mirror the windup into attackTimer so the generic above-head
        // charge-dot fires too — a second readability cue on top of the
        // attack pose / danger ring (matters for tanks like the Dune Warden
        // whose sprite has no dedicated slam pose).
        this.attackTimer = this.aoeWindup;
        this.attackTotal = this.config.aoeWindup;

        super.update(dt, player, world);
        if (this.state === 'dead' || this.state === 'dying') return;

        const toPlayerX = player.cx - this.cx;
        const toPlayerY = player.cy - this.cy;
        const dist = Math.hypot(toPlayerX, toPlayerY);

        // Trigger AOE windup when close & cooldown ready
        if (
            this.state === 'chase' &&
            this.aoeCooldown <= 0 &&
            this.aoeWindup <= 0 &&
            this.aoeSwingTimer <= 0 &&
            dist <= this.config.aoeRadius * 1.1
        ) {
            this.aoeWindup = this.config.aoeWindup;
            this.aoeFired = false;
            this.aoeCooldown = this.config.aoeAttackInterval;
        }

        // Fire the swing when windup completes (transition this frame)
        if (prevWindup > 0 && this.aoeWindup <= 0 && !this.aoeFired) {
            this.aoeFired = true;
            this.aoeSwingTimer = this.aoeSwingTotal;
            const r = this.config.aoeRadius;
            const dx = player.cx - this.cx;
            const dy = player.cy - this.cy;
            if (dx * dx + dy * dy <= r * r) {
                const len = Math.max(0.001, Math.hypot(dx, dy));
                player.takeDamage(this.config.aoeDamage, {
                    x: (dx / len) * this.config.contactPush.x * 1.6,
                    y: (dy / len) * this.config.contactPush.y * 1.6,
                });
            }
            this.lastSwingFx = { x: this.cx, y: this.cy + 4, timer: this.aoeSwingTotal, total: this.aoeSwingTotal };
        }
    }

    _currentFrame() {
        if ((this.aoeSwingTimer > 0 || this.aoeWindup > 0) && this.config.animations.attack) {
            const attack = this.config.animations.attack;
            const i = (this.aoeWindup > 0) ? 0 : 1;
            return attack[i] ?? attack[0];
        }
        if (this.blockTimer > 0 && this.config.animations.block) {
            const block = this.config.animations.block;
            const i = this.blockTimer > this.blockTotal * 0.5 ? 0 : 1;
            return block[i] ?? block[0];
        }
        return super._currentFrame();
    }

    draw(ctx) {
        super.draw(ctx);
        // Ground-pound DANGER RING during the windup — a filling orange disc
        // at the AOE radius that tells the player exactly where (and when) to
        // not be standing. Sprite-independent, so it reads on tanks without a
        // dedicated slam pose. Fades out as the swing connects.
        const windingUp = this.aoeWindup > 0;
        const swinging = this.aoeSwingTimer > 0;
        if (!windingUp && !swinging) return;
        const r = this.config.aoeRadius || 48;
        const cx = this.cx;
        const cy = this.cy + 4;
        ctx.save();
        if (windingUp) {
            const fill = 1 - Math.max(0, Math.min(1, this.aoeWindup / (this.config.aoeWindup || 0.35)));
            // Outer warning ring (full radius, pulsing).
            ctx.strokeStyle = `rgba(255, 150, 70, ${0.30 + fill * 0.45})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(cx, cy, r, r * 0.5, 0, 0, Math.PI * 2);
            ctx.stroke();
            // Filling inner disc — grows to full radius as the slam lands.
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = `rgba(255, 120, 50, ${0.06 + fill * 0.16})`;
            ctx.beginPath();
            ctx.ellipse(cx, cy, r * fill, r * 0.5 * fill, 0, 0, Math.PI * 2);
            ctx.fill();
        } else {
            // Brief impact flash on the swing.
            const t = Math.max(0, Math.min(1, this.aoeSwingTimer / (this.aoeSwingTotal || 0.25)));
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = `rgba(255, 200, 120, ${t * 0.7})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(cx, cy, r, r * 0.5, 0, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();
    }
}

/**
 * ShroudWispEnemy: a small Lirien/Shroud-Hours enemy. It does not add
 * projectiles; its combat role is spacing pressure. It circles while veiled,
 * then commits to a readable flare dash that can be dodged or punished.
 */
export class ShroudWispEnemy extends Enemy {
    constructor(x, y, config, sheet) {
        super(x, y, config, sheet);
        this.flareCooldown = 0.55 + Math.random() * 0.5;
        this.flareTimer = 0;
        this.flareTotal = (config.flareWindup || 0.2) + (config.flareDashDuration || 0.3);
        this.flareDir = { x: 0, y: 1 };
        this.flareDidDamage = false;
        this.veilTimer = 0;
        this.orbitSign = Math.random() < 0.5 ? -1 : 1;
        this.contactDamageCooldown = 0;
    }

    get isVeiled() {
        return this.veilTimer > 0;
    }

    update(dt, player, world) {
        if (this.state === 'dead') return;

        this.biteCooldown = Math.max(0, this.biteCooldown - dt);
        this.flashTimer = Math.max(0, this.flashTimer - dt);
        if (this._spawnFlourishTimer > 0) {
            this._spawnFlourishTimer = Math.max(0, this._spawnFlourishTimer - dt);
        }
        this.flareCooldown = Math.max(0, this.flareCooldown - dt);
        this.veilTimer = Math.max(0, this.veilTimer - dt);
        this.contactDamageCooldown = Math.max(0, this.contactDamageCooldown - dt);

        if (this.knockback.timer > 0) {
            this._move(this.knockback.x * dt, this.knockback.y * dt, world);
            this.knockback.timer = Math.max(0, this.knockback.timer - dt);
        }

        if (this.state === 'dying') {
            this.deathTimer = Math.max(0, this.deathTimer - dt);
            if (this.deathTimer <= 0) this.state = 'dead';
            return;
        }

        const toPlayerX = player.cx - this.cx;
        const toPlayerY = player.cy - this.cy;
        const dist = Math.hypot(toPlayerX, toPlayerY);
        const invDist = dist > 0.001 ? 1 / dist : 0;
        const dirToPlayerX = toPlayerX * invDist;
        const dirToPlayerY = toPlayerY * invDist;
        const chaseDistSq = this.config.aggroRadius * this.config.aggroRadius;
        const loseDistSq = this.config.loseRadius * this.config.loseRadius;
        const distSq = toPlayerX * toPlayerX + toPlayerY * toPlayerY;

        if (this.state === 'hurt') {
            this.stateTimer = Math.max(0, this.stateTimer - dt);
            if (this.stateTimer <= 0) {
                this.state = distSq < chaseDistSq ? 'chase' : 'wander';
                this.stateTimer = chooseDuration(this.config.wanderDuration);
            }
        } else {
            if (distSq < chaseDistSq) {
                this.state = 'chase';
            } else if (this.state === 'chase' && distSq > loseDistSq) {
                this.state = 'wander';
                this.stateTimer = chooseDuration(this.config.wanderDuration);
            } else if (this.state === 'idle' || this.state === 'wander') {
                this.stateTimer -= dt;
                if (this.stateTimer <= 0) this._pickNewWander();
            }
        }

        if (this.flareTimer > 0) {
            this._updateFlare(dt, player, world);
            return;
        }

        if (
            this.state === 'chase' &&
            this.veilTimer <= 0 &&
            this.flareCooldown <= 0 &&
            dist <= (this.config.flareRange || 72)
        ) {
            this._startFlare(dirToPlayerX, dirToPlayerY);
            return;
        }

        const prevX = this.x;
        const prevY = this.y;

        if (this.state === 'chase') {
            if (this.veilTimer > 0) {
                this.move.x = (-dirToPlayerY * this.orbitSign) + dirToPlayerX * 0.25;
                this.move.y = (dirToPlayerX * this.orbitSign) + dirToPlayerY * 0.25;
                const len = Math.max(1, Math.hypot(this.move.x, this.move.y));
                this.move.x /= len;
                this.move.y /= len;
                this._move(this.move.x * this.config.orbitSpeed * dt, this.move.y * this.config.orbitSpeed * dt, world);
            } else {
                this.move.x = dirToPlayerX;
                this.move.y = dirToPlayerY;
                this._move(this.move.x * this.config.chaseSpeed * dt, this.move.y * this.config.chaseSpeed * dt, world);
            }
        } else if (this.state === 'wander') {
            this._move(this.move.x * this.config.wanderSpeed * dt, this.move.y * this.config.wanderSpeed * dt, world);
        } else {
            this.move.x = 0;
            this.move.y = 0;
        }

        if (this.state === 'chase') this.facingLeft = toPlayerX < 0;
        else if (Math.abs(this.move.x) > 0.05) this.facingLeft = this.move.x < 0;

        const moving = Math.abs(this.move.x) > 0.05 || Math.abs(this.move.y) > 0.05 || this.state === 'chase';
        const frames = this.veilTimer > 0 ? this.config.animations.veil : this.config.animations.walk;
        if (moving && this.state !== 'hurt') {
            this.animTimer += dt * (this.state === 'chase' ? this.config.chaseAnimSpeed : this.config.walkAnimSpeed);
            this.frame = Math.floor(this.animTimer) % frames.length;
        } else if (this.state !== 'hurt') {
            this.frame = 0;
            this.animTimer = 0;
        }

        const movedDistance = Math.hypot(this.x - prevX, this.y - prevY);
        if (moving && movedDistance < 0.18) {
            this.stuckTimer += dt;
        } else {
            this.stuckTimer = 0;
        }

        if (this.stuckTimer > 0.35) {
            if (this.state === 'chase') {
                this.orbitSign *= -1;
                this._sidestepAroundObstacle(world);
            } else if (this.state === 'wander') {
                this._pickNewWander();
            }
            this.stuckTimer = 0;
        }
    }

    takeHit(direction, damage = 1, opts = {}) {
        if (!this.isTargetable()) return false;
        const damageType = opts.damageType || 'physical';
        const veiledPhysical = this.isVeiled && damageType === 'physical';
        const adjustedDamage = veiledPhysical
            ? Math.max(1, Math.floor(damage * (this.config.veiledPhysicalMult || 0.5)))
            : damage;
        return super.takeHit(direction, adjustedDamage, opts);
    }

    draw(ctx) {
        if (this.state === 'dead') return;
        if (!this.isVeiled && this.flareTimer <= 0) {
            super.draw(ctx);
            return;
        }

        ctx.save();
        if (this.isVeiled) ctx.globalAlpha *= 0.68;
        super.draw(ctx);
        ctx.restore();

        if (this.flareTimer > 0) {
            const progress = 1 - this.flareTimer / this.flareTotal;
            const radius = 10 + progress * 10;
            // Looksmaxx (Agent 3, R12): flare now has 3 rings + a glowing
            // wedge in the flare direction so the dash telegraph reads
            // clearly. Plus a small trail behind the wisp as it commits.
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            // Outer halo + main ring + inner bright ring.
            ctx.strokeStyle = `rgba(127, 200, 240, ${0.20 + progress * 0.18})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(this.cx, this.cy, radius + 2, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = `rgba(169, 240, 255, ${0.42 + progress * 0.40})`;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(this.cx, this.cy, radius, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = `rgba(220, 250, 255, ${(progress) * 0.7})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(this.cx, this.cy, Math.max(2, radius - 3), 0, Math.PI * 2);
            ctx.stroke();
            // Directional wedge — a short cyan crescent in the flare's
            // forward direction (where the dash will travel).
            const flareAng = Math.atan2(this.flareDir.y || 1, this.flareDir.x || 0);
            ctx.strokeStyle = `rgba(255, 255, 255, ${progress * 0.85})`;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(this.cx, this.cy, radius + 6, flareAng - 0.5, flareAng + 0.5);
            ctx.stroke();
            ctx.restore();
        }
    }

    _startFlare(dirX, dirY) {
        this.flareTimer = this.flareTotal;
        this.flareDidDamage = false;
        this.flareDir.x = dirX || 0;
        this.flareDir.y = dirY || 1;
        this.move.x = 0;
        this.move.y = 0;
        this.frame = 0;
    }

    _updateFlare(dt, player, world) {
        const previous = this.flareTimer;
        this.flareTimer = Math.max(0, this.flareTimer - dt);
        const dashDuration = this.config.flareDashDuration || 0.3;
        const inDash = this.flareTimer <= dashDuration;

        if (inDash) {
            this.move.x = this.flareDir.x;
            this.move.y = this.flareDir.y;
            this._move(
                this.flareDir.x * (this.config.flareDashSpeed || 72) * dt,
                this.flareDir.y * (this.config.flareDashSpeed || 72) * dt,
                world,
            );
            this._tryFlareDamage(player);
        } else {
            this.move.x = 0;
            this.move.y = 0;
        }

        this.frame = inDash ? 1 : 0;
        this.facingLeft = player.cx < this.cx;

        if (previous > 0 && this.flareTimer === 0) {
            this.veilTimer = this.config.veiledDuration || 0.58;
            this.flareCooldown = this.config.attackCooldown || 1.2;
            this.orbitSign *= -1;
        }
    }

    _tryFlareDamage(player) {
        if (this.flareDidDamage || this.contactDamageCooldown > 0) return false;
        const hitbox = player.getHitbox();
        if (!rectLikeOverlap(this.getHitbox(), hitbox)) return false;
        if (player.takeDamage(this.config.contactDamage, {
            x: this.flareDir.x * this.config.contactPush.x,
            y: this.flareDir.y * this.config.contactPush.y,
        })) {
            this.flareDidDamage = true;
            this.contactDamageCooldown = 0.45;
            return true;
        }
        return false;
    }

    _currentFrame() {
        if (this.flareTimer > 0 && this.config.animations.attack) {
            return this.config.animations.attack[this.frame] ?? this.config.animations.attack[0];
        }
        if (this.veilTimer > 0 && this.config.animations.veil) {
            return this.config.animations.veil[this.frame % this.config.animations.veil.length];
        }
        return super._currentFrame();
    }
}

/**
 * SandwormBoss: segmented endgame worm. The Game still treats it as one enemy
 * entity, but this class tracks head/body/tail hitboxes and health internally.
 */
export class SandwormBoss extends Enemy {
    constructor(x, y, config, sheet) {
        super(x, y, config, sheet);
        this.renderScale = config.renderScale || 0.6;
        this.w = Math.round(config.frameW * this.renderScale);
        this.h = Math.round(config.frameH * this.renderScale);

        this.segmentSpacing = config.segmentSpacing || 20;
        this.segments = this._createSegments();
        this.maxHealth = this.segments.reduce((sum, s) => sum + s.maxHealth, 0);
        this.health = this.maxHealth;
        this.focusSegmentIndex = 0;
        this.trail = [];
        this._seedTrail();

        this.biteWindupTimer = 0;
        this.biteLingerTimer = 0;
        this.biteDidDamage = false;
        this.emergeTimer = 1.1;

        this.tailWhipCooldown = (config.tailWhipCooldown || 3.4) * 0.7;
        this.tailWhipTimer = 0;
        this.tailWhipTotal = (config.tailWhipWindup || 0.42) + (config.tailWhipStrike || 0.26);
        this.tailWhipDidDamage = false;
    }

    getHitbox() {
        return this.getSegmentHitboxes()[this.focusSegmentIndex] || this._headHitbox();
    }

    getSegmentHitboxes() {
        return this.segments.map((segment, index) => this._segmentHitbox(segment, index));
    }

    serializeState() {
        return {
            segments: this.segments.map((s) => ({ health: s.health })),
            focusSegmentIndex: this.focusSegmentIndex,
            tailWhipCooldown: this.tailWhipCooldown,
            tailWhipTimer: this.tailWhipTimer,
        };
    }

    restoreState(state = {}) {
        if (Array.isArray(state.segments)) {
            for (let i = 0; i < this.segments.length; i++) {
                const saved = state.segments[i];
                if (!saved || typeof saved.health !== 'number') continue;
                this.segments[i].health = clamp(saved.health, 0, this.segments[i].maxHealth);
            }
            this._syncAggregateHealth();
        }
        if (typeof state.focusSegmentIndex === 'number') {
            this.focusSegmentIndex = clamp(Math.floor(state.focusSegmentIndex), 0, this.segments.length - 1);
        }
        if (typeof state.tailWhipCooldown === 'number') this.tailWhipCooldown = Math.max(0, state.tailWhipCooldown);
        if (typeof state.tailWhipTimer === 'number') this.tailWhipTimer = Math.max(0, state.tailWhipTimer);
    }

    update(dt, player, world) {
        if (this.state === 'dead') return;
        this._tickSegmentFlash(dt);

        if (this.emergeTimer > 0) {
            this.emergeTimer = Math.max(0, this.emergeTimer - dt);
            this.flashTimer = Math.max(this.flashTimer, 0.12);
            this._updateSegments(dt);
            return;
        }

        this.biteCooldown = Math.max(0, this.biteCooldown - dt);
        this.tailWhipCooldown = Math.max(0, this.tailWhipCooldown - dt);
        this._updateTailWhip(dt, player);

        if (this.biteWindupTimer > 0) {
            this.biteWindupTimer = Math.max(0, this.biteWindupTimer - dt);
            if (this.biteWindupTimer === 0) {
                this.biteLingerTimer = this.config.biteLinger;
                this.biteDidDamage = false;
                this.pendingScreenShake = 1.2;
            }
        }
        if (this.biteLingerTimer > 0) this.biteLingerTimer = Math.max(0, this.biteLingerTimer - dt);

        super.update(dt, player, world);
        this._updateSegments(dt);
        this._selectFocusSegment(player);
        if (this.state === 'dead' || this.state === 'dying') return;

        const dx = player.cx - this.cx;
        const dy = player.cy - this.cy;
        const distSq = dx * dx + dy * dy;
        if (this.biteCooldown <= 0 && this.biteWindupTimer <= 0 && this.biteLingerTimer <= 0 && distSq <= 56 * 56) {
            this.biteWindupTimer = this.config.biteWindup;
            this.biteCooldown = this.config.attackCooldown;
        }

        if (this.biteLingerTimer > 0 && !this.biteDidDamage) {
            const hitbox = player.getHitbox();
            const biteBox = this._headHitbox(6);
            if (rectLikeOverlap(biteBox, hitbox)) {
                const len = Math.max(0.001, Math.hypot(dx, dy));
                if (player.takeDamage(this.config.contactDamage, {
                    x: (dx / len) * this.config.contactPush.x,
                    y: (dy / len) * this.config.contactPush.y,
                })) {
                    this.biteDidDamage = true;
                }
            }
        }
    }

    takeHit(direction, damage = 1, opts = {}) {
        if (!this.isTargetable()) return false;

        const segment = this._targetSegmentForHit();
        const damageType = opts.damageType || 'physical';
        const resist = damageType === 'magic'
            ? (this.config.magicResist || 0)
            : (this.config.physicalResist || 0);
        const finalDamage = Math.max(1, Math.round(damage * (1 - clamp(resist, 0, 0.85))));

        segment.health = Math.max(0, segment.health - finalDamage);
        segment.flashTimer = 0.2;
        this.flashTimer = 0.18;
        this._syncAggregateHealth();

        const push = dirToVector(direction);
        const segmentPushScale = segment.index === 0 ? 1 : 0.45;
        this.knockback = {
            x: push.x * this.config.knockbackSpeed * segmentPushScale,
            y: push.y * this.config.knockbackSpeed * segmentPushScale,
            timer: this.config.knockbackDuration,
        };

        if (this.health <= 0) {
            this.state = 'dying';
            this.deathTimer = this.config.deathDuration;
        } else {
            this.state = 'hurt';
            this.stateTimer = this.config.hurtDuration;
        }

        return true;
    }

    _currentFrame() {
        if (this.state === 'dying') return this.config.animations.death[0];
        if (this.state === 'hurt') return this.config.animations.hurt[0];
        if (this.biteWindupTimer > 0 || this.biteLingerTimer > 0) {
            return this.config.animations.attack[0];
        }
        return this.config.animations.idle;
    }

    draw(ctx) {
        if (this.state === 'dead') return;
        const alpha = this.state === 'dying'
            ? Math.max(0.25, this.deathTimer / this.config.deathDuration)
            : (this.emergeTimer > 0 ? 1 - this.emergeTimer / 1.1 : 1);

        ctx.save();
        ctx.globalAlpha *= alpha;
        this._drawBodySegments(ctx);
        this._drawHead(ctx);
        this._drawBossTelegraphs(ctx);
        ctx.restore();
    }

    _createSegments() {
        const count = this.config.segmentCount || 6;
        const segments = [];
        for (let i = 0; i < count; i++) {
            const maxHealth = i === 0
                ? (this.config.headHealth || 12)
                : (this.config.bodyHealth || 6);
            segments.push({
                index: i,
                cx: this.cx - i * this.segmentSpacing,
                cy: this.cy,
                maxHealth,
                health: maxHealth,
                flashTimer: 0,
            });
        }
        return segments;
    }

    _seedTrail() {
        this.trail.length = 0;
        const dir = this.facingLeft ? 1 : -1;
        const max = (this.segments.length + 3) * this.segmentSpacing;
        for (let d = 0; d <= max; d += 4) {
            this.trail.push({ x: this.cx + dir * d, y: this.cy });
        }
    }

    _updateSegments(dt) {
        const head = this.segments[0];
        head.cx = this.cx;
        head.cy = this.cy;

        this._recordTrailPoint(head.cx, head.cy);
        for (let i = 1; i < this.segments.length; i++) {
            const target = this._sampleTrail(i * this.segmentSpacing);
            const segment = this.segments[i];
            const follow = Math.min(1, dt * 9);
            segment.cx += (target.x - segment.cx) * follow;
            segment.cy += (target.y - segment.cy) * follow;
        }
    }

    _recordTrailPoint(x, y) {
        const first = this.trail[0];
        if (!first || Math.hypot(first.x - x, first.y - y) >= 1.5) {
            this.trail.unshift({ x, y });
        } else {
            first.x = x;
            first.y = y;
        }
        const maxPoints = Math.max(64, this.segments.length * this.segmentSpacing * 2);
        if (this.trail.length > maxPoints) this.trail.length = maxPoints;
    }

    _sampleTrail(distance) {
        if (!this.trail.length) return { x: this.cx, y: this.cy };
        let traveled = 0;
        for (let i = 1; i < this.trail.length; i++) {
            const a = this.trail[i - 1];
            const b = this.trail[i];
            const segDist = Math.hypot(a.x - b.x, a.y - b.y);
            if (traveled + segDist >= distance) {
                const t = segDist <= 0.001 ? 0 : (distance - traveled) / segDist;
                return {
                    x: a.x + (b.x - a.x) * t,
                    y: a.y + (b.y - a.y) * t,
                };
            }
            traveled += segDist;
        }
        return this.trail[this.trail.length - 1];
    }

    _selectFocusSegment(player) {
        let best = 0;
        let bestDist = Number.POSITIVE_INFINITY;
        for (const segment of this.segments) {
            if (segment.health <= 0) continue;
            const dx = player.cx - segment.cx;
            const dy = player.cy - segment.cy;
            const dist = dx * dx + dy * dy;
            if (dist < bestDist) {
                best = segment.index;
                bestDist = dist;
            }
        }
        this.focusSegmentIndex = best;
    }

    _targetSegmentForHit() {
        const focused = this.segments[this.focusSegmentIndex];
        if (focused && focused.health > 0) return focused;
        return this.segments.find((s) => s.health > 0) || this.segments[0];
    }

    _tickSegmentFlash(dt) {
        for (const segment of this.segments) {
            segment.flashTimer = Math.max(0, segment.flashTimer - dt);
        }
    }

    _syncAggregateHealth() {
        this.health = this.segments.reduce((sum, s) => sum + Math.max(0, s.health), 0);
    }

    _headHitbox(pad = 0) {
        const hitbox = this.config.hitbox;
        return {
            x: this.x + hitbox.x - pad,
            y: this.y + hitbox.y - pad,
            w: hitbox.w + pad * 2,
            h: hitbox.h + pad * 2,
        };
    }

    _segmentHitbox(segment, index) {
        if (index === 0) return this._headHitbox();
        const shrink = Math.max(0, index - 1);
        const rx = Math.max(10, 22 - shrink * 2);
        const ry = Math.max(7, 14 - shrink);
        return {
            x: segment.cx - rx,
            y: segment.cy - ry,
            w: rx * 2,
            h: ry * 2,
        };
    }

    _updateTailWhip(dt, player) {
        if (this.tailWhipTimer > 0) {
            const previous = this.tailWhipTimer;
            this.tailWhipTimer = Math.max(0, this.tailWhipTimer - dt);
            const windup = this.config.tailWhipWindup || 0.42;
            const enteredStrike = previous > this.tailWhipTotal - windup && this.tailWhipTimer <= this.tailWhipTotal - windup;
            if (enteredStrike) {
                this.tailWhipDidDamage = false;
                this.pendingScreenShake = 1.3;
            }
            this._applyTailWhipDamage(player);
            return;
        }

        const tail = this.segments[this.segments.length - 1];
        if (!tail || tail.health <= 0 || this.tailWhipCooldown > 0) return;
        const dx = player.cx - tail.cx;
        const dy = player.cy - tail.cy;
        const radius = this.config.tailWhipRadius || 46;
        if (dx * dx + dy * dy <= radius * radius) {
            this.tailWhipTimer = this.tailWhipTotal;
            this.tailWhipDidDamage = false;
            this.tailWhipCooldown = this.config.tailWhipCooldown || 3.4;
        }
    }

    _applyTailWhipDamage(player) {
        const windup = this.config.tailWhipWindup || 0.42;
        const strikeTime = this.tailWhipTotal - windup;
        if (this.tailWhipTimer > strikeTime || this.tailWhipDidDamage) return;
        const tail = this.segments[this.segments.length - 1];
        const dx = player.cx - tail.cx;
        const dy = player.cy - tail.cy;
        const radius = this.config.tailWhipRadius || 46;
        if (dx * dx + dy * dy > radius * radius) return;
        const len = Math.max(0.001, Math.hypot(dx, dy));
        if (player.takeDamage(this.config.tailWhipDamage || 2, {
            x: (dx / len) * this.config.contactPush.x * 1.35,
            y: (dy / len) * this.config.contactPush.y * 1.35,
        })) {
            this.tailWhipDidDamage = true;
        }
    }

    _move(dx, dy, world) {
        const hitbox = this._headHitbox();

        if (!world.collides(hitbox.x + dx, hitbox.y, hitbox.w, hitbox.h)) {
            this.x += dx;
        } else if (this.state === 'wander') {
            this.move.x *= -1;
        }

        const movedHitbox = this._headHitbox();
        if (!world.collides(movedHitbox.x, movedHitbox.y + dy, movedHitbox.w, movedHitbox.h)) {
            this.y += dy;
        } else if (this.state === 'wander') {
            this.move.y *= -1;
        }
    }

    _drawBodySegments(ctx) {
        const segmentImage = this.sheet?.image || null;
        const segmentFrameW = 64;
        const segmentFrameH = 48;
        const segmentSrcY = this.config.frameH || 96;
        const canDrawSegmentSprites =
            segmentImage &&
            segmentImage.width >= segmentFrameW * 3 &&
            segmentImage.height >= segmentSrcY + segmentFrameH;

        for (let i = this.segments.length - 1; i >= 1; i--) {
            const segment = this.segments[i];
            const hitbox = this._segmentHitbox(segment, i);
            const hpFrac = segment.maxHealth > 0 ? segment.health / segment.maxHealth : 0;
            const wounded = hpFrac <= 0;
            const pulse = Math.sin((this.animTimer || 0) + i * 0.9) * 0.5 + 0.5;
            const cx = Math.round(segment.cx);
            const cy = Math.round(segment.cy + pulse * 1.5);
            const rx = Math.round(hitbox.w / 2);
            const ry = Math.round(hitbox.h / 2);

            ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
            ctx.beginPath();
            ctx.ellipse(cx, cy + ry - 2, rx, 3, 0, 0, Math.PI * 2);
            ctx.fill();

            if (canDrawSegmentSprites) {
                const isTail = i === this.segments.length - 1;
                const frame = isTail ? 2 : ((i - 1) % 2);
                const dw = Math.max(28, Math.round(hitbox.w * 1.35));
                const dh = Math.max(18, Math.round(hitbox.h * 1.35));
                ctx.save();
                ctx.globalAlpha *= wounded ? 0.55 : 1;
                ctx.drawImage(
                    segmentImage,
                    frame * segmentFrameW,
                    segmentSrcY,
                    segmentFrameW,
                    segmentFrameH,
                    Math.round(cx - dw / 2),
                    Math.round(cy - dh / 2 - 1),
                    dw,
                    dh,
                );
                if (wounded) {
                    ctx.globalCompositeOperation = 'multiply';
                    ctx.globalAlpha *= 0.5;
                    ctx.fillStyle = '#5b3429';
                    ctx.fillRect(Math.round(cx - dw / 2), Math.round(cy - dh / 2 - 1), dw, dh);
                }
                ctx.restore();

                if (segment.flashTimer > 0) {
                    ctx.save();
                    ctx.globalCompositeOperation = 'lighter';
                    ctx.globalAlpha = 0.45 * (segment.flashTimer / 0.2);
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(Math.round(cx - dw / 2), Math.round(cy - dh / 2 - 1), dw, dh);
                    ctx.restore();
                }
                continue;
            }

            ctx.fillStyle = wounded ? '#6b4a3e' : '#b9854e';
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = wounded ? '#3d2c31' : '#5b3429';
            ctx.fillRect(cx - rx + 3, cy - 1, Math.max(3, rx * 2 - 6), 2);
            ctx.fillStyle = wounded ? '#8a6350' : '#e0b06b';
            ctx.fillRect(cx - Math.max(2, rx - 5), cy - ry + 3, Math.max(4, rx * 2 - 10), 2);

            if (segment.flashTimer > 0) {
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                ctx.globalAlpha = 0.5 * (segment.flashTimer / 0.2);
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }
    }

    _drawHead(ctx) {
        const shadow = this.config.shadow;
        const frameCoords = this._currentFrame();
        const flash = this.config.flashJitter;
        const jitterX = this.flashTimer > 0 ? (Math.random() * 2 - 1) * flash.x : 0;
        const jitterY = this.flashTimer > 0 ? (Math.random() * 2 - 1) * flash.y : 0;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.beginPath();
        ctx.ellipse(this.x + this.w / 2, this.y + shadow.y + shadow.h / 2, shadow.w / 2, shadow.h / 2, 0, 0, Math.PI * 2);
        ctx.fill();

        if (!this.sheet) {
            ctx.fillStyle = '#b9854e';
            ctx.fillRect(Math.round(this.x + jitterX), Math.round(this.y + jitterY), this.w, this.h);
            return;
        }

        const sx = frameCoords.col * this.config.frameW;
        const sy = frameCoords.row * this.config.frameH;
        const cx = Math.round(this.x + this.w / 2 + jitterX);
        const cy = Math.round(this.y + this.h / 2 + jitterY);

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.translate(cx, cy);
        ctx.scale(this.facingLeft ? -1 : 1, 1);
        ctx.drawImage(
            this.sheet.image,
            sx, sy,
            this.config.frameW, this.config.frameH,
            -this.w / 2, -this.h / 2,
            this.w, this.h,
        );
        ctx.restore();

        if (this.flashTimer > 0) {
            const t = Math.max(0, Math.min(1, this.flashTimer / 0.18));
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = 0.55 * t;
            ctx.translate(cx, cy);
            ctx.scale(this.facingLeft ? -1 : 1, 1);
            ctx.drawImage(
                this.sheet.image,
                sx, sy,
                this.config.frameW, this.config.frameH,
                -this.w / 2, -this.h / 2,
                this.w, this.h,
            );
            ctx.restore();
        }
    }

    _drawBossTelegraphs(ctx) {
        if (this.emergeTimer > 0) {
            const t = 1 - this.emergeTimer / 1.1;
            ctx.fillStyle = `rgba(228, 192, 120, ${0.5 * (1 - t)})`;
            ctx.beginPath();
            ctx.ellipse(this.x + this.w / 2, this.y + this.h - 6, this.w * 0.6, this.h * 0.3 * (1 - t), 0, 0, Math.PI * 2);
            ctx.fill();
        }

        if (this.biteWindupTimer > 0) {
            const progress = 1 - this.biteWindupTimer / this.config.biteWindup;
            const radius = 50 + progress * 12;
            // Looksmaxx (Agent 3, R12): warning ring now pulses + has a faint
            // filled wash so it reads at a glance.
            const pulse = 0.65 + 0.35 * Math.sin(progress * 24);
            ctx.fillStyle = `rgba(255, 90, 90, ${0.06 + progress * 0.10})`;
            ctx.beginPath();
            ctx.arc(this.x + this.w / 2, this.y + this.h / 2, radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = `rgba(255, 130, 110, ${(0.32 + progress * 0.55) * pulse})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(this.x + this.w / 2, this.y + this.h / 2, radius, 0, Math.PI * 2);
            ctx.stroke();
        }

        if (this.tailWhipTimer > 0) {
            const tail = this.segments[this.segments.length - 1];
            const windup = this.config.tailWhipWindup || 0.42;
            const strikeTime = this.tailWhipTotal - windup;
            const striking = this.tailWhipTimer <= strikeTime;
            const radius = this.config.tailWhipRadius || 46;
            const alpha = striking ? 0.65 : 0.28;

            // Looksmaxx (Agent 3, R12): cracked-ground decal underneath the
            // strike radius — six jagged spokes radiating from the tail tip.
            // During WINDUP they're orange/yellow and pulse; during STRIKE
            // they go white-hot and stay still for the impact frame.
            const windupProgress = striking ? 1 : 1 - (this.tailWhipTimer - strikeTime) / windup;
            const filled = striking ? 0.42 : 0.20 + windupProgress * 0.18;
            ctx.fillStyle = striking
                ? 'rgba(255, 220, 140, 0.32)'
                : `rgba(255, 170, 70, ${filled})`;
            ctx.beginPath();
            ctx.arc(tail.cx, tail.cy, radius, 0, Math.PI * 2);
            ctx.fill();

            ctx.save();
            ctx.lineCap = 'round';
            ctx.strokeStyle = striking
                ? 'rgba(255, 240, 180, 0.95)'
                : `rgba(255, 180, 80, ${0.55 + windupProgress * 0.35})`;
            ctx.lineWidth = striking ? 2 : 1.4;
            const seedT = this._tailDecalSeed != null ? this._tailDecalSeed : (this._tailDecalSeed = Math.random() * 7);
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2 + seedT;
                const innerR = radius * 0.15;
                const outerR = radius * (0.78 + (i % 2) * 0.12);
                const mid1R = radius * 0.45;
                const mid2R = radius * 0.65;
                const j1 = (i * 0.7) % 0.6 - 0.3;
                const j2 = ((i + 3) * 0.5) % 0.6 - 0.3;
                ctx.beginPath();
                ctx.moveTo(tail.cx + Math.cos(a) * innerR, tail.cy + Math.sin(a) * innerR);
                ctx.lineTo(tail.cx + Math.cos(a + j1) * mid1R, tail.cy + Math.sin(a + j1) * mid1R);
                ctx.lineTo(tail.cx + Math.cos(a + j2) * mid2R, tail.cy + Math.sin(a + j2) * mid2R);
                ctx.lineTo(tail.cx + Math.cos(a) * outerR, tail.cy + Math.sin(a) * outerR);
                ctx.stroke();
            }
            ctx.restore();

            // Outer ring (kept from prior pass for AOE clarity).
            ctx.strokeStyle = `rgba(255, 214, 122, ${alpha})`;
            ctx.lineWidth = striking ? 3 : 1;
            ctx.beginPath();
            ctx.arc(tail.cx, tail.cy, radius, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
}

function rectLikeOverlap(a, b) {
    return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
    );
}

/**
 * TidewardenBoss: final boss of the Submerged Ruins. Two phases driven by HP.
 *
 *   Phase 1 ("ATTENDANT"): walker. Charges the player on a 1.6s cooldown,
 *   contact-damages on touch. Every `summonInterval` seconds the boss queues
 *   a `pendingSummon` request — game.js spawns a coral crawler from it, but
 *   caps total live summons at `summonMaxAlive`.
 *
 *   Phase 2 ("ORACLE"): triggered at HP <= 50%. The boss freezes for
 *   `phaseTransitionDuration` seconds (telegraphed by a cyan shield burst
 *   in the draw path), then becomes ranged: kites the player, fires a 3-bolt
 *   ink-volley every `volleyInterval` seconds. game.js consumes the
 *   `pendingVolley` array each frame.
 *
 *   Death (HP <= 0): plays a long death animation; game.js polls
 *   `state === 'dead'` to trigger the ending sequence.
 */
export class TidewardenBoss extends Enemy {
    constructor(x, y, config, sheet) {
        super(x, y, config, sheet);
        this.phase = 1;
        this.phaseTransitioning = false;
        this.phaseTransitionTimer = 0;
        this.emergeTimer = 1.6;
        this.contactDidDamage = false;
        this.contactDamageCooldown = 0;

        // P1 — melee charger telegraphs
        this.meleeWindupTimer = 0;
        this.meleeStrikeTimer = 0;
        this.meleeCooldown = 0.9 + Math.random() * 0.6;

        // P1 — summon queue
        this.summonCooldown = (config.summonInterval || 6.0) * 0.5;
        this.pendingSummon = null;

        // P2 — volley queue
        this.volleyCooldown = (config.volleyInterval || 2.6) * 0.65;
        this.pendingVolley = null;
        // Round 8 — one-shot telegraph slot for the Lighthouse "recognition"
        // mechanic. Game.js drains this each frame; only populated when
        // game.tidewardenEcho === true.
        this.pendingTelegraph = null;
        this.attackTimer = 0;
        this.attackTotal = 0.42;

        // Visual flair: trailing ink ribbons.
        this.ribbonPhase = Math.random() * Math.PI * 2;

        // Pre-fight presence: the warden lurks at his pool until the player
        // crosses the lurk radius (~96 px). Lets the player read the pre-boss
        // lore stones and feel the silence before the fight wakes up.
        this.lurking = true;
        this.lurkRadius = 96;
    }

    consumeSummon() {
        const s = this.pendingSummon;
        this.pendingSummon = null;
        return s;
    }

    consumeVolley() {
        const v = this.pendingVolley;
        this.pendingVolley = null;
        return v;
    }

    consumeTelegraph() {
        const t = this.pendingTelegraph;
        this.pendingTelegraph = null;
        return t;
    }

    consumeAwake() {
        const a = !!this.pendingAwake;
        this.pendingAwake = false;
        return a;
    }

    serializeState() {
        return {
            phase: this.phase,
            phaseTransitioning: this.phaseTransitioning,
            phaseTransitionTimer: this.phaseTransitionTimer,
            summonCooldown: this.summonCooldown,
            volleyCooldown: this.volleyCooldown,
        };
    }

    restoreState(state = {}) {
        if (typeof state.phase === 'number') this.phase = clamp(state.phase, 1, 2);
        if (typeof state.phaseTransitioning === 'boolean') this.phaseTransitioning = state.phaseTransitioning;
        if (typeof state.phaseTransitionTimer === 'number') this.phaseTransitionTimer = Math.max(0, state.phaseTransitionTimer);
        if (typeof state.summonCooldown === 'number') this.summonCooldown = Math.max(0, state.summonCooldown);
        if (typeof state.volleyCooldown === 'number') this.volleyCooldown = Math.max(0, state.volleyCooldown);
    }

    update(dt, player, world) {
        if (this.state === 'dead') return;
        this.flashTimer = Math.max(0, this.flashTimer - dt);
        if (this._spawnFlourishTimer > 0) {
            this._spawnFlourishTimer = Math.max(0, this._spawnFlourishTimer - dt);
        }
        this.ribbonPhase += dt * 1.4;
        this.contactDamageCooldown = Math.max(0, this.contactDamageCooldown - dt);

        if (this.emergeTimer > 0) {
            this.emergeTimer = Math.max(0, this.emergeTimer - dt);
            this.flashTimer = Math.max(this.flashTimer, 0.18);
            return;
        }

        // Lurk until the player closes the gap. Once they cross the radius,
        // the boss "wakes" — a one-time screen flash via flashTimer pulse
        // and a `pendingAwake` event so game.js can fire a toast + screen
        // shake. Then normal phase-1 update takes over from the next tick.
        if (this.lurking) {
            const distSq = (player.cx - this.cx) ** 2 + (player.cy - this.cy) ** 2;
            if (distSq <= this.lurkRadius * this.lurkRadius) {
                this.lurking = false;
                this.flashTimer = 0.5;
                this.pendingAwake = true;
            } else {
                // Idle ribbons + facing the player so the boss reads as alive.
                this.facingLeft = (player.cx - this.cx) < 0;
                return;
            }
        }

        if (this.state === 'dying') {
            this.deathTimer = Math.max(0, this.deathTimer - dt);
            if (this.deathTimer <= 0) this.state = 'dead';
            return;
        }

        // Knockback drift
        if (this.knockback.timer > 0) {
            this._move(this.knockback.x * dt, this.knockback.y * dt, world);
            this.knockback.timer = Math.max(0, this.knockback.timer - dt);
        }

        // Phase flip check
        if (this.phase === 1 && this.health <= this.maxHealth * 0.5 && !this.phaseTransitioning) {
            this.phaseTransitioning = true;
            this.phaseTransitionTimer = this.config.phaseTransitionDuration || 1.2;
            this.flashTimer = 0.5;
            // Cancel any mid-windup melee
            this.meleeWindupTimer = 0;
            this.meleeStrikeTimer = 0;
            // Looksmaxx (Agent 3, R12): flag the moment so game.js can fire a
            // big celebratory phase-2 burst on the next frame.
            this.pendingPhaseTransitionFx = true;
        }
        if (this.phaseTransitioning) {
            this.phaseTransitionTimer = Math.max(0, this.phaseTransitionTimer - dt);
            if (this.phaseTransitionTimer === 0) {
                this.phaseTransitioning = false;
                this.phase = 2;
                this.volleyCooldown = 1.0; // brief gather before first volley
            }
            // Hold position during transition; tick hurt-pose if recovering
            if (this.state === 'hurt') {
                this.stateTimer = Math.max(0, this.stateTimer - dt);
                if (this.stateTimer <= 0) this.state = 'chase';
            }
            return;
        }

        if (this.phase === 1) this._updatePhase1(dt, player, world);
        else this._updatePhase2(dt, player, world);
    }

    _updatePhase1(dt, player, world) {
        const toX = player.cx - this.cx;
        const toY = player.cy - this.cy;
        const dist = Math.hypot(toX, toY);
        const invDist = dist > 0.001 ? 1 / dist : 0;
        const dirX = toX * invDist;
        const dirY = toY * invDist;

        if (this.state === 'hurt') {
            this.stateTimer = Math.max(0, this.stateTimer - dt);
            if (this.stateTimer <= 0) this.state = 'chase';
        } else {
            this.state = 'chase';
        }

        this.meleeCooldown = Math.max(0, this.meleeCooldown - dt);
        this.summonCooldown = Math.max(0, this.summonCooldown - dt);

        // Summon a coral crawler add (game.js caps concurrent summons).
        if (this.summonCooldown === 0) {
            this.pendingSummon = {
                kind: 'coralCrawler',
                originX: this.cx,
                originY: this.cy,
                maxAlive: this.config.summonMaxAlive || 3,
            };
            this.summonCooldown = this.config.summonInterval || 6.0;
        }

        // Charge cycle: walk → windup → strike → recover.
        if (this.meleeStrikeTimer > 0) {
            this.meleeStrikeTimer = Math.max(0, this.meleeStrikeTimer - dt);
            // During strike: lunge toward player
            const lungeSpeed = this.config.chaseSpeed * 1.6;
            this._move(dirX * lungeSpeed * dt, dirY * lungeSpeed * dt, world);
            if (this._tryContactDamage(player, dirX, dirY)) {
                /* damage applied */
            }
        } else if (this.meleeWindupTimer > 0) {
            this.meleeWindupTimer = Math.max(0, this.meleeWindupTimer - dt);
            if (this.meleeWindupTimer === 0) {
                this.meleeStrikeTimer = this.config.meleeChargeStrike || 0.32;
                this.contactDidDamage = false;
                this.contactDamageCooldown = 0;
                this.pendingScreenShake = 1.3;
            }
            // Hold position during windup
        } else if (this.meleeCooldown === 0 && dist < 96) {
            // Enter windup
            this.meleeWindupTimer = this.config.meleeChargeWindup || 0.45;
            this.meleeCooldown = this.config.attackCooldown;
        } else {
            // Walk toward player
            this._move(dirX * this.config.chaseSpeed * dt, dirY * this.config.chaseSpeed * dt, world);
        }

        this.facingLeft = toX < 0;

        // Animate
        const moving = Math.abs(dirX) > 0.05 || Math.abs(dirY) > 0.05;
        const walkFrames = this.config.animations.walk;
        if (this.meleeWindupTimer > 0 || this.meleeStrikeTimer > 0) {
            this.frame = 2; // hold attack pose
        } else if (moving && this.state !== 'hurt') {
            this.animTimer += dt * this.config.chaseAnimSpeed;
            this.frame = Math.floor(this.animTimer) % walkFrames.length;
        }

        // Persistent contact damage while touching (every 0.7s)
        if (this.contactDamageCooldown === 0) {
            this._tryContactDamage(player, dirX, dirY);
        }
    }

    _updatePhase2(dt, player, world) {
        const toX = player.cx - this.cx;
        const toY = player.cy - this.cy;
        const dist = Math.hypot(toX, toY);
        const invDist = dist > 0.001 ? 1 / dist : 0;
        const dirX = toX * invDist;
        const dirY = toY * invDist;
        const keep = this.config.keepDistance || 96;
        const shootRange = this.config.shootRange || 184;

        if (this.state === 'hurt') {
            this.stateTimer = Math.max(0, this.stateTimer - dt);
            if (this.stateTimer <= 0) this.state = 'chase';
        } else {
            this.state = 'chase';
        }

        this.volleyCooldown = Math.max(0, this.volleyCooldown - dt);
        if (this.attackTimer > 0) this.attackTimer = Math.max(0, this.attackTimer - dt);

        // Kite: retreat if too close, hold if in range, approach if too far.
        if (this.attackTimer === 0) {
            if (dist < keep - 8) {
                this._move(-dirX * this.config.retreatSpeed * dt, -dirY * this.config.retreatSpeed * dt, world);
            } else if (dist > shootRange) {
                this._move(dirX * this.config.chaseSpeed * dt, dirY * this.config.chaseSpeed * dt, world);
            } else {
                // Lateral drift so the boss isn't a statue
                const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
                const lat = Math.sin(now * 0.0015 + this.id) * 0.6;
                this._move(-dirY * lat * this.config.wanderSpeed * dt, dirX * lat * this.config.wanderSpeed * dt, world);
            }
        }

        this.facingLeft = toX < 0;

        // Fire a 3-bolt volley when in range
        if (
            this.volleyCooldown === 0 &&
            this.attackTimer === 0 &&
            dist <= shootRange &&
            dist >= keep * 0.5
        ) {
            this.attackTimer = this.attackTotal;
            this.volleyCooldown = this.config.volleyInterval || 2.6;
            const count = this.config.volleyProjectileCount || 3;
            const spread = this.config.volleySpreadRadians || 0.55;
            const baseAngle = Math.atan2(dirY, dirX);
            const halfSpread = spread * 0.5;
            const bolts = [];
            for (let i = 0; i < count; i++) {
                const t = count === 1 ? 0.5 : i / (count - 1);
                const angle = baseAngle - halfSpread + t * spread;
                bolts.push({
                    originX: this.cx,
                    originY: this.cy + (this.config.projectileOffsetY ?? -6),
                    dirX: Math.cos(angle),
                    dirY: Math.sin(angle),
                    speed: this.config.projectileSpeed || 96,
                    damage: this.config.projectileDamage || 2,
                    kind: this.config.projectileKind || 'inkBolt',
                    radius: this.config.projectileRadius || 6,
                    life: this.config.projectileLife || 2.4,
                });
            }
            this.pendingVolley = bolts;

            // Round 8 — Lighthouse Turn 1, Greysa's recognition mechanic.
            // If the player has heard all three memories in the still
            // room (game.tidewardenEcho), the boss telegraphs the volley
            // target with a soft halo at the player's current position.
            // Visible for ~0.3s before the bolts actually fire. The bolt
            // damage, speed, and pattern are unchanged — only readability.
            if (this.game && this.game.tidewardenEcho) {
                this.pendingTelegraph = {
                    x: player.cx,
                    y: player.cy,
                    radius: 18,
                    life: 0.3,
                    age: 0,
                };
            }
        }

        // Animate (attack hold during volley windup)
        if (this.attackTimer > 0) {
            this.frame = 2;
        } else {
            this.animTimer += dt * this.config.walkAnimSpeed;
            this.frame = Math.floor(this.animTimer) % this.config.animations.walk.length;
        }
    }

    _tryContactDamage(player, dirX, dirY) {
        if (this.contactDamageCooldown > 0) return false;
        const hitbox = player.getHitbox();
        const myBox = this.getHitbox();
        if (!rectLikeOverlap(myBox, hitbox)) return false;
        if (player.takeDamage(this.config.contactDamage, {
            x: dirX * this.config.contactPush.x,
            y: dirY * this.config.contactPush.y,
        })) {
            this.contactDamageCooldown = 0.7;
            return true;
        }
        return false;
    }

    takeHit(direction, damage = 1, opts = {}) {
        if (!this.isTargetable()) return false;
        // Phase transition is invulnerable (telegraphs that the boss is changing form)
        if (this.phaseTransitioning) {
            this.flashTimer = 0.25;
            return false;
        }
        const damageType = opts.damageType || 'physical';
        const resist = damageType === 'magic'
            ? (this.config.magicResist || 0)
            : (this.config.physicalResist || 0);
        const finalDamage = Math.max(1, Math.round(damage * (1 - clamp(resist, 0, 0.85))));

        this.health -= finalDamage;
        this.flashTimer = 0.22;

        const push = dirToVector(direction);
        this.knockback = {
            x: push.x * this.config.knockbackSpeed,
            y: push.y * this.config.knockbackSpeed,
            timer: this.config.knockbackDuration,
        };

        if (this.health <= 0) {
            this.health = 0;
            this.state = 'dying';
            this.deathTimer = this.config.deathDuration;
        } else {
            this.state = 'hurt';
            this.stateTimer = this.config.hurtDuration;
        }

        return true;
    }

    _currentFrame() {
        if (this.state === 'dying') {
            const t = 1 - Math.max(0, this.deathTimer / this.config.deathDuration);
            return this.config.animations.death[Math.min(this.config.animations.death.length - 1, Math.floor(t * this.config.animations.death.length))];
        }
        if (this.state === 'hurt') return this.config.animations.hurt[0];
        if (this.meleeWindupTimer > 0 || this.meleeStrikeTimer > 0 || this.attackTimer > 0) {
            return this.config.animations.attack[0];
        }
        const frames = this.config.animations.walk;
        return frames[this.frame % frames.length];
    }

    draw(ctx) {
        if (this.state === 'dead') return;
        const alpha = this.state === 'dying'
            ? Math.max(0.15, this.deathTimer / this.config.deathDuration)
            : (this.emergeTimer > 0 ? 1 - this.emergeTimer / 1.6 : 1);

        ctx.save();
        ctx.globalAlpha *= alpha;

        // Shadow ellipse
        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.beginPath();
        ctx.ellipse(this.cx, this.y + this.h - 4, this.w * 0.4, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Trailing ink ribbons — four streamers behind the cloak
        const ribbonAlpha = 0.32 + Math.sin(this.ribbonPhase) * 0.06;
        ctx.fillStyle = `rgba(36, 22, 70, ${ribbonAlpha.toFixed(2)})`;
        for (let i = 0; i < 4; i++) {
            const off = Math.sin(this.ribbonPhase + i * 0.7) * 4;
            const x = this.cx - 12 + i * 8;
            const y = this.y + this.h + 2 + off;
            ctx.fillRect(Math.round(x), Math.round(y), 2, 6);
        }

        // Sprite
        const frame = this._currentFrame();
        if (this.sheet && frame) {
            this.sheet.drawFrame(ctx, frame.col, frame.row, Math.round(this.x), Math.round(this.y), { flipX: this.facingLeft });
        } else {
            // Placeholder if the sheet is missing.
            ctx.fillStyle = this.phase === 2 ? '#264a78' : '#1d3a48';
            ctx.fillRect(this.x, this.y, this.w, this.h);
            ctx.fillStyle = '#7fe5ff';
            ctx.fillRect(this.x + 6, this.y + 6, this.w - 12, 4);
        }

        // Flash overlay
        if (this.flashTimer > 0) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha *= Math.min(1, this.flashTimer / 0.22);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(this.x, this.y, this.w, this.h);
            ctx.restore();
        }

        // Phase-transition shield burst
        if (this.phaseTransitioning) {
            const t = 1 - this.phaseTransitionTimer / (this.config.phaseTransitionDuration || 1.2);
            const r = 24 + t * 40;
            ctx.strokeStyle = `rgba(127, 229, 255, ${0.65 - t * 0.4})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(this.cx, this.cy, r, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Melee windup ring (red telegraph)
        if (this.meleeWindupTimer > 0) {
            const progress = 1 - this.meleeWindupTimer / (this.config.meleeChargeWindup || 0.45);
            const radius = 38 + progress * 18;

            // Looksmaxx (Agent 3, R12): cyan/cyan ground-rune decal that
            // expands and pulses during the charge windup. Aetheric arcane
            // crackle, four arms, plus a charging-up centered pulse so the
            // player can read "incoming" without studying the boss sprite.
            const pulse = 0.55 + 0.45 * Math.sin(progress * 18);
            ctx.fillStyle = `rgba(127, 229, 255, ${0.04 + progress * 0.12})`;
            ctx.beginPath();
            ctx.arc(this.cx, this.cy, radius, 0, Math.PI * 2);
            ctx.fill();

            ctx.save();
            ctx.lineCap = 'round';
            ctx.strokeStyle = `rgba(170, 240, 255, ${(0.35 + progress * 0.45) * pulse})`;
            ctx.lineWidth = 1.4;
            const seed = this._meleeDecalSeed != null ? this._meleeDecalSeed : (this._meleeDecalSeed = Math.random() * 6);
            for (let i = 0; i < 4; i++) {
                const a = (i / 4) * Math.PI * 2 + seed * 0.3 + progress * 0.6;
                const r0 = radius * 0.12;
                const r1 = radius * 0.85;
                ctx.beginPath();
                ctx.moveTo(this.cx + Math.cos(a) * r0, this.cy + Math.sin(a) * r0);
                ctx.lineTo(this.cx + Math.cos(a + 0.18) * r1 * 0.55, this.cy + Math.sin(a + 0.18) * r1 * 0.55);
                ctx.lineTo(this.cx + Math.cos(a - 0.12) * r1, this.cy + Math.sin(a - 0.12) * r1);
                ctx.stroke();
            }
            ctx.restore();

            // Outer warning ring (escalates from red->white as windup peaks).
            const r = progress;
            ctx.strokeStyle = `rgba(${Math.round(255 * (1 - r * 0.4))}, ${Math.round(90 + r * 120)}, ${Math.round(90 + r * 90)}, ${0.4 + progress * 0.5})`;
            ctx.lineWidth = 1 + progress;
            ctx.beginPath();
            ctx.arc(this.cx, this.cy, radius, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Looksmaxx (Agent 3, R12): Tidewarden phase-2 volley charge — when
        // attackTimer > 0 in phase 2, charge motes orbit the boss before the
        // volley fires. Reads as "she's gathering ink".
        if (this.phase >= 2 && this.attackTimer > 0) {
            const chargeT = 1 - (this.attackTimer / this.attackTotal);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const moteCount = 4;
            for (let i = 0; i < moteCount; i++) {
                const ang = (i / moteCount) * Math.PI * 2 + this.attackTimer * 6;
                const r = 18 - chargeT * 16;
                const mx = this.cx + Math.cos(ang) * r;
                const my = this.cy + Math.sin(ang) * r;
                const alpha = 0.55 + chargeT * 0.4;
                ctx.fillStyle = `rgba(127, 229, 255, ${alpha})`;
                ctx.fillRect(Math.round(mx - 1), Math.round(my - 1), 2, 2);
                // White hot core sparkle.
                ctx.fillStyle = `rgba(255, 255, 255, ${chargeT * 0.85})`;
                ctx.fillRect(Math.round(mx), Math.round(my), 1, 1);
            }
            ctx.restore();
        }

        ctx.restore();
    }

    _move(dx, dy, world) {
        if (!world) {
            this.x += dx;
            this.y += dy;
            return;
        }
        // Use base-class movement helper if present; fall back to direct.
        if (typeof super._move === 'function') return super._move(dx, dy, world);
        this.x += dx;
        this.y += dy;
    }
}
