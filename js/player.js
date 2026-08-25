import { DIR, PLAYER_FRAME_H, PLAYER_FRAME_W, PLAYER_SPEED } from './constants.js?v=20260525-r10-codex-echo';

export const MAX_PLAYER_LEVEL = 25;

export function xpToNextLevel(level) {
    // Amberwake curve: L1->2=45.5, L5->6=337, L10->11=950, L24->25=4128.
    // Quadratic weight trimmed 6 -> 5.5 (2026-06-11) to shave the sustained
    // mid/late grind the combat audit flagged — ~8% fewer kills per level
    // overall, biggest relief where the curve is steepest. Skill-point pacing
    // is unaffected: 24 points are still earned by reaching L25 regardless of
    // the XP magnitudes.
    return level * 40 + level * level * 5.5;
}

// Central skill catalog. Append entries here to add new nodes — the UI auto-lays
// them out in their column and every derived stat flows through computeSkillBonuses.
// `requires: 'sandworm'` marks a capstone that only unlocks after defeating the
// Sand Worm boss (gated via Game.bossDefeated.sandworm).
export const SKILLS = [
    // BODY column — survival
    {
        id: 'hearty',
        name: 'HEARTY',
        column: 'body',
        row: 0,
        maxRank: 3,
        icon: 'heart',
        short: 'MAX HP',
        desc: 'RAISE MAX HP BY 1.',
        effectText: (rank) => `MAX HP /${rank}`,
    },
    {
        id: 'regen',
        name: 'REGEN',
        column: 'body',
        row: 1,
        maxRank: 1,
        icon: 'regen',
        short: 'HEAL OVER TIME',
        desc: 'RECOVER 1 HP EVERY 12 SECONDS.',
        effectText: () => 'HEAL /12S',
    },
    {
        id: 'wardskin',
        name: 'WARD SKIN',
        column: 'body',
        row: 2,
        maxRank: 2,
        icon: 'heart',
        short: 'ABSORB HITS',
        desc: 'ABSORB 1 DAMAGE FROM EACH HIT PER RANK.',
        effectText: (rank) => `ABSORB -${rank}`,
    },
    {
        id: 'worm_heart',
        name: 'WORM HEART',
        column: 'body',
        row: 3,
        maxRank: 1,
        icon: 'heart',
        short: 'SECOND WIND',
        desc: 'MAX HP +3. ONCE PER FIGHT A FATAL HIT HEALS 2 HP INSTEAD.',
        effectText: () => 'WORM HEART',
        requires: 'sandworm',
    },

    // BLADE column — offense
    {
        id: 'edge',
        name: 'EDGE',
        column: 'blade',
        row: 0,
        maxRank: 3,
        icon: 'edge',
        short: 'DAMAGE',
        desc: 'RAISE DAMAGE BY 1.',
        effectText: (rank) => `DAMAGE /${rank}`,
    },
    {
        id: 'swiftstrike',
        name: 'SWIFTCUT',
        column: 'blade',
        row: 1,
        maxRank: 1,
        icon: 'bolt',
        short: 'FASTER SLASH',
        desc: 'COOLDOWN BETWEEN SWINGS DROPS BY 30 PERCENT.',
        effectText: () => 'COOLDOWN 0.7X',
    },
    {
        id: 'keenedge',
        name: 'KEEN EDGE',
        column: 'blade',
        row: 2,
        maxRank: 3,
        icon: 'edge',
        short: 'CRIT CHANCE',
        desc: 'EACH RANK GIVES 8 PERCENT CHANCE TO DEAL DOUBLE DAMAGE.',
        effectText: (rank) => `CRIT ${rank * 8} PCT`,
    },
    {
        id: 'lifedrinker',
        name: 'DRINKER',
        column: 'blade',
        row: 3,
        maxRank: 1,
        icon: 'heart',
        short: 'HEAL ON KILL',
        desc: 'KILLS HAVE A 18 PERCENT CHANCE TO RESTORE 1 HP.',
        effectText: () => 'LIFESTEAL 18 PCT',
    },
    {
        id: 'amberwake',
        name: 'AMBERWAKE',
        column: 'blade',
        row: 4,
        maxRank: 1,
        icon: 'bolt',
        short: '5TH HIT CLEAVES',
        desc: 'EVERY FIFTH SWING RELEASES A 360 DEGREE CLEAVE.',
        effectText: () => '5TH SWING CLEAVE',
        requires: 'sandworm',
    },

    // SPIRIT column — mobility / utility
    {
        id: 'soullink',
        name: 'SOUL LINK',
        column: 'spirit',
        row: 0,
        maxRank: 2,
        icon: 'link',
        short: 'MORE XP',
        desc: 'XP GAINED FROM ENEMIES RISES BY 25 PERCENT.',
        effectText: (rank) => `XP /${1 + rank * 0.25}X`,
    },
    {
        id: 'swiftfoot',
        name: 'SWIFT FOOT',
        column: 'spirit',
        row: 1,
        maxRank: 2,
        icon: 'wing',
        short: 'MOVE FASTER',
        desc: 'MOVEMENT SPEED RISES BY 10 PERCENT.',
        effectText: (rank) => `SPEED /${1 + rank * 0.1}X`,
    },
    {
        id: 'soulmagnet',
        name: 'SOUL MAGNET',
        column: 'spirit',
        row: 2,
        maxRank: 2,
        icon: 'link',
        short: 'PICKUP REACH',
        desc: 'XP ORBS DRIFT TOWARD YOU FROM FAR AWAY.',
        effectText: (rank) => `REACH ${rank * 24}`,
    },
    {
        id: 'twinstep',
        name: 'TWIN STEP',
        column: 'spirit',
        row: 3,
        maxRank: 1,
        icon: 'wing',
        short: 'DOUBLE DASH',
        desc: 'HOLD A SECOND DASH CHARGE IN RESERVE.',
        effectText: () => 'DASH /2',
    },
    {
        id: 'amber_echo',
        name: 'AMBER ECHO',
        column: 'spirit',
        row: 4,
        maxRank: 1,
        icon: 'bolt',
        short: 'KILL HASTE',
        desc: 'KILLS GRANT 25 PERCENT MOVE AND ATTACK HASTE FOR 1.2 SECONDS.',
        effectText: () => 'KILL HASTE',
        requires: 'sandworm',
    },
];

export const SKILL_COLUMNS = ['body', 'blade', 'spirit'];

export const SKILL_BY_ID = Object.fromEntries(SKILLS.map((s) => [s.id, s]));

function computeSkillBonuses(skills) {
    const hearty = skills.hearty || 0;
    const edge = skills.edge || 0;
    const swiftfoot = skills.swiftfoot || 0;
    const swiftstrike = skills.swiftstrike || 0;
    const soullink = skills.soullink || 0;
    const regen = skills.regen || 0;
    const keenedge = skills.keenedge || 0;
    const lifedrinker = skills.lifedrinker || 0;
    const wardskin = skills.wardskin || 0;
    const soulmagnet = skills.soulmagnet || 0;
    const twinstep = skills.twinstep || 0;
    const amberwake = skills.amberwake || 0;
    const wormheart = skills.worm_heart || 0;
    const amberecho = skills.amber_echo || 0;
    return {
        maxHealthBonus: hearty * 1 + wormheart * 3,
        attackDamageBonus: edge * 1,
        speedMult: 1 + swiftfoot * 0.1,
        cooldownMult: swiftstrike > 0 ? 0.7 : 1,
        xpMult: 1 + soullink * 0.25,
        regenPerSec: regen > 0 ? (1 / 12) : 0,
        critChance: keenedge * 0.08,
        lifestealChance: lifedrinker > 0 ? 0.18 : 0,
        wardAbsorb: wardskin,
        pickupRadius: 32 + soulmagnet * 24,
        maxDashCharges: 1 + twinstep,
        amberwake: amberwake > 0,
        wormHeart: wormheart > 0,
        amberEcho: amberecho > 0,
    };
}

function directionToVector(direction) {
    switch (direction) {
        case DIR.LEFT: return { x: -1, y: 0 };
        case DIR.UP: return { x: 0, y: -1 };
        case DIR.DOWN: return { x: 0, y: 1 };
        default: return { x: 1, y: 0 };
    }
}

// One source of truth couples body rows, effect rotation, origin and draw
// order. Keeping these values together prevents a correct hitbox from being
// paired with a slash that appears on another side of the hero.
export const PLAYER_ATTACK_PRESENTATION = Object.freeze({
    [DIR.DOWN]: Object.freeze({ angle: Math.PI / 2, slashOrigin: Object.freeze({ x: 16, y: 32 }), layer: 'front' }),
    [DIR.LEFT]: Object.freeze({ angle: Math.PI, slashOrigin: Object.freeze({ x: 4, y: 19 }), layer: 'front' }),
    [DIR.RIGHT]: Object.freeze({ angle: 0, slashOrigin: Object.freeze({ x: 28, y: 19 }), layer: 'front' }),
    [DIR.UP]: Object.freeze({ angle: -Math.PI / 2, slashOrigin: Object.freeze({ x: 16, y: 6 }), layer: 'behind' }),
});

// The passing pose repeats between alternating foot plants. A 1-2-3 loop
// snapped directly from the right plant back to the left plant and made the
// cape pop once per cycle.
// Six beats turn the three authored locomotion drawings into a complete gait:
// plant -> pass -> flight -> pass -> opposite plant -> settle. The repeated
// drawings intentionally receive different weight/foot treatment below, so
// the loop no longer reads like three cards cycling at a constant height.
export const PLAYER_WALK_FRAME_SEQUENCE = Object.freeze([1, 2, 3, 2, 1, 0]);
export const PLAYER_LOCOMOTION_PHASES = Object.freeze([
    Object.freeze({ name: 'rearPlant', frame: 1, lift: 0, weight: -1, drive: -1, footArc: -1, shadowScale: 1.12, bodyScaleX: 1.04, bodyScaleY: 0.97 }),
    Object.freeze({ name: 'rearPass', frame: 2, lift: 1, weight: -1, drive: 0, footArc: 0, shadowScale: 0.98, bodyScaleX: 0.99, bodyScaleY: 1.02 }),
    Object.freeze({ name: 'flight', frame: 3, lift: 2, weight: 0, drive: 1, footArc: 1, shadowScale: 0.86, bodyScaleX: 0.96, bodyScaleY: 1.05 }),
    Object.freeze({ name: 'frontPass', frame: 2, lift: 1, weight: 1, drive: 1, footArc: 0, shadowScale: 0.98, bodyScaleX: 1.00, bodyScaleY: 1.02 }),
    Object.freeze({ name: 'frontPlant', frame: 1, lift: 0, weight: 1, drive: 2, footArc: -1, shadowScale: 1.12, bodyScaleX: 1.05, bodyScaleY: 0.96 }),
    Object.freeze({ name: 'settle', frame: 0, lift: 0, weight: 0, drive: 0, footArc: 0, shadowScale: 1.02, bodyScaleX: 1, bodyScaleY: 1 }),
]);
export const PLAYER_SLASH_FRAME_SEQUENCE = Object.freeze([3, 2, 1, 0]);
export const PLAYER_SLASH_VISUAL_SCALE = 0.70;
export const PLAYER_SLASH_TRAIL_STYLE = Object.freeze({
    composite: 'source-over',
    persistence: 0.26,
    maxSamples: 9,
    ink: Object.freeze([7, 18, 27]),
    shardfang: Object.freeze({
        outer: Object.freeze([25, 118, 190]),
        mid: Object.freeze([70, 196, 236]),
        core: Object.freeze([142, 232, 248]),
    }),
});
export const PLAYER_ATTACK_BODY_PHASES = Object.freeze({
    windupEnd: 0.08,
    anticipationEnd: 0.18,
    contactEnd: 0.44,
    impactEnd: 0.72,
    recoveryEnd: 0.88,
    anticipationColumn: 5,
    impactColumn: 4,
    recoveryColumn: 6,
});

// Body motion remains independently readable when the slash texture is
// hidden: anticipation settles one pixel away from the strike, impact commits
// one pixel into it, and recovery keeps the planted foot while the torso
// returns. These are visual-only offsets; hitbox timing and reach continue to
// come exclusively from getAttackRect().
export const PLAYER_ATTACK_POSE_STYLE = Object.freeze({
    composite: 'source-over',
    maxBodyOffset: 3,
    phases: Object.freeze(['windup', 'coil', 'contact', 'overshoot', 'recovery', 'settle']),
    groundInk: Object.freeze([7, 18, 27]),
    groundTide: Object.freeze([102, 215, 196]),
});

export function getPlayerLocomotionPose(direction, walkTimer) {
    const rawPhase = Math.floor(Math.max(0, Number.isFinite(walkTimer) ? walkTimer : 0));
    const index = rawPhase % PLAYER_LOCOMOTION_PHASES.length;
    const phase = PLAYER_LOCOMOTION_PHASES[index];
    const forward = directionToVector(direction);
    const side = { x: -forward.y, y: forward.x };
    return Object.freeze({
        ...phase,
        index,
        direction,
        bodyOffset: Object.freeze({
            x: forward.x * phase.drive + side.x * phase.weight,
            y: forward.y * phase.drive + side.y * phase.weight - phase.lift,
        }),
        forward,
    });
}

export function getPlayerAttackBodyPose(direction, progress) {
    const p = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
    const forward = directionToVector(direction);
    const phase = p < PLAYER_ATTACK_BODY_PHASES.windupEnd
        ? 'windup'
        : p < PLAYER_ATTACK_BODY_PHASES.anticipationEnd
            ? 'coil'
            : p < PLAYER_ATTACK_BODY_PHASES.contactEnd
                ? 'contact'
                : p <= PLAYER_ATTACK_BODY_PHASES.impactEnd
                    ? 'overshoot'
                    : p < PLAYER_ATTACK_BODY_PHASES.recoveryEnd
                        ? 'recovery'
                        : 'settle';
    const signedOffset = phase === 'windup' ? -1
        : phase === 'coil' ? -2
            : phase === 'contact' ? 2
                : phase === 'overshoot' ? 3
                    : phase === 'recovery' ? 1
                        : 0;
    const side = { x: -forward.y, y: forward.x };
    const sideWeight = phase === 'windup' ? -1
        : phase === 'coil' ? 1
            : phase === 'contact' ? -1
                : phase === 'overshoot' ? 1
                    : 0;
    const forwardScale = phase === 'windup' ? 0.98
        : phase === 'coil' ? 0.94
            : phase === 'contact' ? 1.09
                : phase === 'overshoot' ? 1.13
                    : phase === 'recovery' ? 1.04
                        : 1;
    const crossScale = phase === 'windup' ? 1.03
        : phase === 'coil' ? 1.08
            : phase === 'contact' ? 0.95
                : phase === 'overshoot' ? 0.93
                    : phase === 'recovery' ? 0.98
                        : 1;
    const horizontal = direction === DIR.LEFT || direction === DIR.RIGHT;
    const shadowScale = phase === 'windup' ? 1.06
        : phase === 'coil' ? 1.14
            : phase === 'contact' ? 0.86
                : phase === 'overshoot' ? 0.92
                    : phase === 'recovery' ? 1.06
                        : 1;
    return Object.freeze({
        phase,
        direction,
        progress: p,
        bodyOffset: Object.freeze({
            x: forward.x * signedOffset + side.x * sideWeight,
            y: forward.y * signedOffset + side.y * sideWeight,
        }),
        bodyScaleX: horizontal ? forwardScale : crossScale,
        bodyScaleY: horizontal ? crossScale : forwardScale,
        shadowScale,
        groundDrive: signedOffset,
        column: phase === 'windup' || phase === 'coil'
            ? PLAYER_ATTACK_BODY_PHASES.anticipationColumn
            : phase === 'contact' || phase === 'overshoot'
                ? PLAYER_ATTACK_BODY_PHASES.impactColumn
                : PLAYER_ATTACK_BODY_PHASES.recoveryColumn,
        active: phase === 'contact' || phase === 'overshoot',
        anticipation: phase === 'windup' || phase === 'coil',
        contact: phase === 'contact',
        overshoot: phase === 'overshoot',
        recovery: phase === 'recovery' || phase === 'settle',
    });
}

export const PLAYER_WEAPONS = {
    shardfang: {
        id: 'shardfang',
        name: 'SHARDFANG',
        slot: 1,
        type: 'melee',
        damage: 1,
        cooldown: 0.36,
        attackDuration: 0.28,
        critChance: 0,
        damageType: 'physical',
        drawSlash: true,
        // Reach widened ~4px per direction (2026-06-11). The live playtest
        // found the baseline blade connected only at 0-15px and whiffed at
        // 26-52px, so it read as point-blank — you felt like you were always
        // lunging into chargers/kiters. Still well short of the Amberwake
        // Spear (the dedicated reach weapon); this just makes the fast blade
        // connect where enemies actually stand.
        rects: {
            [DIR.LEFT]: { x: -16, y: 11, w: 28, h: 20 },
            [DIR.UP]: { x: 6, y: -12, w: 20, h: 28 },
            [DIR.DOWN]: { x: 6, y: 24, w: 20, h: 28 },
            [DIR.RIGHT]: { x: 20, y: 11, w: 28, h: 20 },
        },
    },
    amberwakeSpear: {
        id: 'amberwakeSpear',
        name: 'AMBERWAKE SPEAR',
        slot: 2,
        type: 'melee',
        damage: 2,
        cooldown: 0.46,
        attackDuration: 0.30,
        critChance: 0.18,
        damageType: 'physical',
        drawSlash: true,
        rects: {
            [DIR.LEFT]: { x: -30, y: 14, w: 42, h: 12 },
            [DIR.UP]: { x: 10, y: -28, w: 12, h: 44 },
            [DIR.DOWN]: { x: 10, y: 24, w: 12, h: 44 },
            [DIR.RIGHT]: { x: 20, y: 14, w: 42, h: 12 },
        },
    },
    aetherStaff: {
        id: 'aetherStaff',
        name: 'AETHER STAFF',
        slot: 3,
        type: 'projectile',
        damage: 2,
        cooldown: 0.62,
        attackDuration: 0.24,
        critChance: 0.04,
        damageType: 'magic',
        drawSlash: false,
        manaCost: 1,
        projectileSpeed: 172,
        projectileLife: 1.25,
        // Generous radius (10 px) so the bolt forgives small vertical
        // alignment differences between the player muzzle and varied
        // enemy hitbox Y offsets. Without this the bolt slipped over
        // shorter enemies' hitboxes when fired straight along an axis.
        projectileRadius: 10,
        projectileKind: 'playerAetherBolt',
    },
    voidGreatsword: {
        id: 'voidGreatsword',
        name: 'VOID GREATSWORD',
        slot: 4,
        type: 'melee',
        damage: 4,
        cooldown: 0.92,
        attackDuration: 0.42,
        critChance: 0.06,
        damageType: 'physical',
        drawSlash: true,
        rects: {
            [DIR.LEFT]: { x: -24, y: 8, w: 36, h: 28 },
            [DIR.UP]: { x: 3, y: -22, w: 26, h: 38 },
            [DIR.DOWN]: { x: 3, y: 24, w: 26, h: 38 },
            [DIR.RIGHT]: { x: 20, y: 8, w: 36, h: 28 },
        },
    },
};

export const PLAYER_WEAPON_UPGRADES = {
    echoShardfang: {
        id: 'echoShardfang',
        baseId: 'shardfang',
        name: 'ECHO SHARDFANG',
        damage: 2,
        cooldown: 0.38,
        attackDuration: 0.26,
        critChance: 0.08,
        damageType: 'physical',
        rects: {
            [DIR.LEFT]: { x: -14, y: 11, w: 26, h: 19 },
            [DIR.UP]: { x: 7, y: -10, w: 18, h: 26 },
            [DIR.DOWN]: { x: 7, y: 24, w: 18, h: 26 },
            [DIR.RIGHT]: { x: 20, y: 11, w: 26, h: 19 },
        },
    },
};

export const PLAYER_WEAPON_ORDER = ['shardfang', 'amberwakeSpear', 'aetherStaff', 'voidGreatsword'];

function normalizeWeaponId(id) {
    return PLAYER_WEAPONS[id] ? id : 'shardfang';
}

function normalizeWeaponUpgradeId(id) {
    return PLAYER_WEAPON_UPGRADES[id] ? id : null;
}

function applyWeaponUpgrades(baseWeapon, upgrades = {}) {
    if (baseWeapon.id === 'shardfang' && upgrades.echoShardfang) {
        const upgrade = PLAYER_WEAPON_UPGRADES.echoShardfang;
        return {
            ...baseWeapon,
            ...upgrade,
            slot: baseWeapon.slot,
            type: baseWeapon.type,
            drawSlash: baseWeapon.drawSlash,
            rects: upgrade.rects || baseWeapon.rects,
        };
    }
    return baseWeapon;
}

export class Player {
    constructor(x, y, assets) {
        this.x = x;
        this.y = y;
        this.w = PLAYER_FRAME_W;
        this.h = PLAYER_FRAME_H;

        this.baseSpeed = PLAYER_SPEED;
        this.speed = PLAYER_SPEED;
        this.direction = DIR.RIGHT;
        this.facingLeft = false;
        this.moving = false;

        this.hitbox = { ox: 11, oy: 26, w: 10, h: 10 };

        this.playerSheet = assets.playerSheet;
        this.slashSheet = assets.slashSheet;

        this.unlockedWeapons = { shardfang: true };
        this.weaponUpgrades = {};
        this.currentWeaponId = 'shardfang';
        this.maxMana = 5;
        this.mana = 5;
        this.manaRegen = 0.72;
        this.pendingCast = null;
        this._weaponJustChanged = null;
        this._attackDenied = null;

        this.walkTimer = 0;
        this.walkFrame = 0;
        this.echoTrail = [];
        this.echoTimer = 0;

        this.baseMaxHealth = 5;
        this.maxHealth = 5;
        this.health = 5;
        this.invulnTimer = 0;
        this.damagePush = { x: 0, y: 0, timer: 0 };

        this.attackDuration = PLAYER_WEAPONS.shardfang.attackDuration;
        this.baseAttackCooldown = PLAYER_WEAPONS.shardfang.cooldown;
        this.attackCooldown = PLAYER_WEAPONS.shardfang.cooldown;
        this.attackTimer = 0;
        this.attackCooldownTimer = 0;
        this.attackDirection = DIR.RIGHT;
        this.attackVictims = new Set();

        this.baseAttackDamage = 1;
        this.attackDamage = 1;
        this.level = 1;
        this.xp = 0;
        this.xpToNext = xpToNextLevel(this.level);

        // Dash ability: Shift or F triggers a short high-speed burst with i-frames.
        this.dashDuration = 0.16;
        this.dashCooldown = 0.85;
        this.dashSpeed = 260;
        this.dashTimer = 0;
        this.dashCooldownTimer = 0;
        this.dashDir = { x: 1, y: 0 };
        this._dashJustStarted = false;

        this.skills = {};
        this.skillPoints = 0;
        this.xpMultiplier = 1;
        this.regenPerSec = 0;
        this._regenAcc = 0;

        // Expanded bonus fields (populated by applySkillEffects).
        this.critChance = 0;
        this.lifestealChance = 0;
        this.wardAbsorb = 0;
        this.pickupRadius = 32;
        this.maxDashCharges = 1;
        this.dashCharges = 1;
        this.dashRechargeTimer = 0;
        this.hasAmberwake = false;
        this.hasWormHeart = false;
        this.hasAmberEcho = false;
        this.wormHeartReady = false;
        this.wormHeartCooldown = 0;

        // Combat flow trackers (combo, amberwake cleave counter, kill-haste buff).
        this.comboCount = 0;
        this.comboTimer = 0;
        this.comboPulse = 0;
        this.comboTier = 0;
        this.comboTierPulse = 0;
        this.swingCount = 0;
        this.pendingAmberwakeCleave = false;
        this.killHasteTimer = 0;
        this.slashTrail = [];
        this._lastSlashTrailPhase = -1;
        // Game enables this when the world renderer owns a dedicated post-
        // entity attack layer. Standalone sprite previews keep the legacy
        // self-contained draw path.
        this.externalAttackOverlay = false;
        this.attackOverlayDrawCount = 0;
        this.lastAttackOverlayProgress = null;
        this.justTookDamage = false;

        // Shrine buff timers (granted by BuffShrine entities). Each decays to 0
        // and then re-runs applySkillEffects so stat multipliers revert cleanly.
        this.buffMightTimer = 0;
        this.buffSwiftTimer = 0;
        this.buffWardTimer = 0;

        this.applySkillEffects({ heal: false });
    }

    grantShrineBuff(kind, duration = 25) {
        if (kind === 'might') this.buffMightTimer = Math.max(this.buffMightTimer, duration);
        else if (kind === 'swift') this.buffSwiftTimer = Math.max(this.buffSwiftTimer, duration);
        else if (kind === 'ward') this.buffWardTimer = Math.max(this.buffWardTimer, duration);
        this.applySkillEffects({ heal: false });
    }

    hasBuff(kind) {
        if (kind === 'might') return this.buffMightTimer > 0;
        if (kind === 'swift') return this.buffSwiftTimer > 0;
        if (kind === 'ward') return this.buffWardTimer > 0;
        return false;
    }

    currentWeapon() {
        const id = normalizeWeaponId(this.currentWeaponId);
        if (!this.hasWeapon(id)) this.currentWeaponId = 'shardfang';
        const baseWeapon = PLAYER_WEAPONS[normalizeWeaponId(this.currentWeaponId)];
        return applyWeaponUpgrades(baseWeapon, this.weaponUpgrades);
    }

    hasWeapon(id) {
        const resolved = normalizeWeaponId(id);
        return resolved === 'shardfang' || !!this.unlockedWeapons?.[resolved];
    }

    hasWeaponUpgrade(id) {
        const resolved = normalizeWeaponUpgradeId(id);
        return !!(resolved && this.weaponUpgrades?.[resolved]);
    }

    grantWeaponUpgrade(id, { select = true } = {}) {
        const resolved = normalizeWeaponUpgradeId(id);
        if (!resolved) return false;
        if (!this.weaponUpgrades) this.weaponUpgrades = {};
        const wasNew = !this.weaponUpgrades[resolved];
        this.weaponUpgrades[resolved] = true;
        const upgrade = PLAYER_WEAPON_UPGRADES[resolved];
        if (select) {
            this.currentWeaponId = upgrade.baseId || 'shardfang';
            this._weaponJustChanged = upgrade.name || 'WEAPON';
        }
        this.applySkillEffects({ heal: false });
        return wasNew;
    }

    grantWeapon(id, { select = true } = {}) {
        const resolved = normalizeWeaponId(id);
        if (!this.unlockedWeapons) this.unlockedWeapons = { shardfang: true };
        const wasNew = !this.unlockedWeapons[resolved];
        this.unlockedWeapons[resolved] = true;
        if (resolved === 'aetherStaff') this.mana = Math.max(this.mana || 0, Math.min(this.maxMana, 2));
        if (select) {
            this.currentWeaponId = resolved;
            this._weaponJustChanged = PLAYER_WEAPONS[resolved]?.name || 'WEAPON';
        }
        this.applySkillEffects({ heal: false });
        return wasNew;
    }

    selectWeapon(id) {
        const resolved = normalizeWeaponId(id);
        if (!this.hasWeapon(resolved)) return false;
        if (this.currentWeaponId === resolved) return true;
        this.currentWeaponId = resolved;
        this.applySkillEffects({ heal: false });
        this._weaponJustChanged = this.currentWeapon().name;
        return true;
    }

    cycleWeapon(step = 1) {
        const unlocked = PLAYER_WEAPON_ORDER.filter((id) => this.hasWeapon(id));
        if (unlocked.length <= 1) return false;
        const currentIndex = Math.max(0, unlocked.indexOf(normalizeWeaponId(this.currentWeaponId)));
        const nextIndex = (currentIndex + step + unlocked.length) % unlocked.length;
        return this.selectWeapon(unlocked[nextIndex]);
    }

    serializeWeaponState() {
        return {
            currentWeaponId: normalizeWeaponId(this.currentWeaponId),
            unlockedWeapons: { ...this.unlockedWeapons, shardfang: true },
            weaponUpgrades: { ...(this.weaponUpgrades || {}) },
            mana: Math.max(0, Math.min(this.maxMana, this.mana)),
            maxMana: this.maxMana,
        };
    }

    restoreWeaponState(state = {}) {
        this.unlockedWeapons = { shardfang: true };
        this.weaponUpgrades = {};
        const unlocked = state.unlockedWeapons && typeof state.unlockedWeapons === 'object'
            ? state.unlockedWeapons
            : {};
        for (const id of PLAYER_WEAPON_ORDER) {
            if (id === 'shardfang' || unlocked[id] === true) this.unlockedWeapons[id] = true;
        }
        const upgrades = state.weaponUpgrades && typeof state.weaponUpgrades === 'object'
            ? state.weaponUpgrades
            : {};
        for (const id of Object.keys(PLAYER_WEAPON_UPGRADES)) {
            if (upgrades[id] === true) this.weaponUpgrades[id] = true;
        }
        const selected = normalizeWeaponId(state.currentWeaponId);
        this.currentWeaponId = this.hasWeapon(selected) ? selected : 'shardfang';
        if (typeof state.maxMana === 'number') this.maxMana = Math.max(1, Math.min(12, state.maxMana));
        if (typeof state.mana === 'number') this.mana = Math.max(0, Math.min(this.maxMana, state.mana));
        else this.mana = this.maxMana;
        this.pendingCast = null;
        this.applySkillEffects({ heal: false });
    }

    consumeCastRequest() {
        const request = this.pendingCast;
        this.pendingCast = null;
        return request;
    }

    consumeWeaponChanged() {
        const label = this._weaponJustChanged;
        this._weaponJustChanged = null;
        return label;
    }

    consumeAttackDenied() {
        const reason = this._attackDenied;
        this._attackDenied = null;
        return reason;
    }

    applySkillEffects({ heal = false } = {}) {
        const b = computeSkillBonuses(this.skills);
        const weapon = this.currentWeapon();
        const prevMax = this.maxHealth;
        this.maxHealth = this.baseMaxHealth + b.maxHealthBonus;
        const maxDelta = this.maxHealth - prevMax;
        if (maxDelta > 0) this.health += maxDelta;
        this.health = Math.max(0, Math.min(this.maxHealth, this.health));
        if (heal) this.health = this.maxHealth;

        const mightBonus = this.buffMightTimer > 0 ? 1 : 0;
        const swiftMult = this.buffSwiftTimer > 0 ? 1.25 : 1;
        this.attackDamage = Math.max(1, (weapon.damage || this.baseAttackDamage) + b.attackDamageBonus + mightBonus);
        this.speed = this.baseSpeed * b.speedMult * swiftMult;
        this.attackCooldown = (weapon.cooldown || this.baseAttackCooldown) * b.cooldownMult;
        this.attackDuration = weapon.attackDuration || 0.28;
        this.xpMultiplier = b.xpMult;
        this.regenPerSec = b.regenPerSec;

        this.critChance = Math.min(0.75, b.critChance + (weapon.critChance || 0));
        this.lifestealChance = b.lifestealChance;
        this.wardAbsorb = b.wardAbsorb;
        this.pickupRadius = b.pickupRadius;
        const prevMaxDash = this.maxDashCharges;
        this.maxDashCharges = b.maxDashCharges;
        if (this.maxDashCharges > prevMaxDash) {
            this.dashCharges = Math.min(this.maxDashCharges, this.dashCharges + (this.maxDashCharges - prevMaxDash));
        } else {
            this.dashCharges = Math.min(this.maxDashCharges, this.dashCharges);
        }
        this.hasAmberwake = b.amberwake;
        this.hasWormHeart = b.wormHeart;
        this.hasAmberEcho = b.amberEcho;
        if (this.hasWormHeart && this.wormHeartCooldown <= 0) this.wormHeartReady = true;
    }

    getSkillRank(id) {
        return this.skills[id] || 0;
    }

    canSpend(id, bossDefeated = null) {
        const def = SKILL_BY_ID[id];
        if (!def) return false;
        if (this.skillPoints <= 0) return false;
        if (this.getSkillRank(id) >= def.maxRank) return false;
        if (def.requires && !(bossDefeated && bossDefeated[def.requires])) return false;
        return true;
    }

    spendSkillPoint(id, bossDefeated = null) {
        if (!this.canSpend(id, bossDefeated)) return false;
        this.skills[id] = (this.skills[id] || 0) + 1;
        this.skillPoints -= 1;
        this.applySkillEffects();
        return true;
    }

    /**
     * Mnemoforge respec — wipes all spent skill ranks and refunds the points.
     * Caller is responsible for any XP tax (Mnemoforge feeds on memory).
     * Returns the number of points refunded.
     */
    resetSkills() {
        let refunded = 0;
        for (const id of Object.keys(this.skills)) {
            // Guard against non-numeric values from malformed/legacy save state.
            const rank = Number(this.skills[id]);
            if (Number.isFinite(rank) && rank > 0) refunded += rank;
        }
        this.skills = {};
        this.skillPoints += refunded;
        // Clear transient skill-derived state that might linger.
        this.pendingAmberwakeCleave = false;
        this.amberwakeCounter = 0;
        this.killHasteTimer = 0;
        this.wormHeartReady = true;
        this.wormHeartCooldown = 0;
        this.applySkillEffects({ heal: false });
        return refunded;
    }

    gainXp(amount) {
        if (amount <= 0 || this.level >= MAX_PLAYER_LEVEL) return { levelsGained: 0, pointsGained: 0 };

        this.xp += amount;
        let levelsGained = 0;
        while (this.level < MAX_PLAYER_LEVEL && this.xp >= this.xpToNext) {
            this.xp -= this.xpToNext;
            this.level += 1;
            this.skillPoints += 1;
            this.health = this.maxHealth;
            this.xpToNext = xpToNextLevel(this.level);
            levelsGained += 1;
        }
        if (this.level >= MAX_PLAYER_LEVEL) {
            this.xp = 0;
            this.xpToNext = 1;
        }
        return { levelsGained, pointsGained: levelsGained };
    }

    get cx() { return this.x + this.w / 2; }
    get cy() { return this.y + this.h / 2; }

    getHitbox() {
        return {
            x: this.x + this.hitbox.ox,
            y: this.y + this.hitbox.oy,
            w: this.hitbox.w,
            h: this.hitbox.h,
        };
    }

    update(dt, input, world) {
        this.invulnTimer = Math.max(0, this.invulnTimer - dt);
        this.attackCooldownTimer = Math.max(0, this.attackCooldownTimer - dt);
        this.dashCooldownTimer = Math.max(0, this.dashCooldownTimer - dt);
        if (this.hasWeapon('aetherStaff')) {
            this.mana = Math.min(this.maxMana, this.mana + this.manaRegen * dt);
        } else {
            this.mana = Math.min(this.maxMana, this.mana);
        }
        this._handleWeaponHotkeys(input);

        // Combo decay: any gap longer than 2.5s after a hit resets the streak.
        if (this.comboTimer > 0) {
            this.comboTimer = Math.max(0, this.comboTimer - dt);
            if (this.comboTimer === 0) {
                this.comboCount = 0;
                this.comboTier = 0;
            }
        }
        if (this.comboPulse > 0) this.comboPulse = Math.max(0, this.comboPulse - dt * 5);
        if (this.comboTierPulse > 0) this.comboTierPulse = Math.max(0, this.comboTierPulse - dt * 1.6);

        if (this.killHasteTimer > 0) this.killHasteTimer = Math.max(0, this.killHasteTimer - dt);

        // Shrine buffs: tick down and recompute stats the instant a buff expires.
        let buffExpired = false;
        if (this.buffMightTimer > 0) {
            this.buffMightTimer = Math.max(0, this.buffMightTimer - dt);
            if (this.buffMightTimer === 0) buffExpired = true;
        }
        if (this.buffSwiftTimer > 0) {
            this.buffSwiftTimer = Math.max(0, this.buffSwiftTimer - dt);
            if (this.buffSwiftTimer === 0) buffExpired = true;
        }
        if (this.buffWardTimer > 0) {
            this.buffWardTimer = Math.max(0, this.buffWardTimer - dt);
        }
        if (buffExpired) this.applySkillEffects({ heal: false });

        if (this.wormHeartCooldown > 0) {
            this.wormHeartCooldown = Math.max(0, this.wormHeartCooldown - dt);
            if (this.wormHeartCooldown === 0 && this.hasWormHeart) this.wormHeartReady = true;
        }

        // Recharge extra dash charges (twinstep). Charge comes back over dashCooldown
        // once the player has stopped dashing.
        if (this.dashCharges < this.maxDashCharges && this.dashTimer <= 0) {
            this.dashRechargeTimer += dt;
            if (this.dashRechargeTimer >= this.dashCooldown) {
                this.dashCharges = Math.min(this.maxDashCharges, this.dashCharges + 1);
                this.dashRechargeTimer = 0;
            }
        } else if (this.dashCharges >= this.maxDashCharges) {
            this.dashRechargeTimer = 0;
        }

        if (!this.healingBlocked && this.regenPerSec > 0 && this.health > 0 && this.health < this.maxHealth) {
            this._regenAcc += dt * this.regenPerSec;
            while (this._regenAcc >= 1) {
                this._regenAcc -= 1;
                this.health = Math.min(this.maxHealth, this.health + 1);
            }
        } else {
            this._regenAcc = 0;
        }

        if (this.damagePush.timer > 0) {
            this._move(this.damagePush.x * dt, this.damagePush.y * dt, world);
            this.damagePush.timer = Math.max(0, this.damagePush.timer - dt);
        }

        const move = input.getMovement();
        this.moving = move.x !== 0 || move.y !== 0;

        if (this.moving) {
            if (Math.abs(move.x) >= Math.abs(move.y) && move.x !== 0) {
                this.direction = move.x < 0 ? DIR.LEFT : DIR.RIGHT;
                this.facingLeft = move.x < 0;
            } else if (move.y !== 0) {
                this.direction = move.y < 0 ? DIR.UP : DIR.DOWN;
            }
        }

        // While riding the boat the player IS the boat — no dashes or sword swings.
        const ridingBoat = this.collisionMode === 'boat';

        // Dash input: ShiftLeft / ShiftRight / KeyF. Queues a dash in the current
        // movement direction, or the facing direction if standing still.
        const dashRequested = !ridingBoat && (
            input.wasPressed('ShiftLeft') ||
            input.wasPressed('ShiftRight') ||
            input.wasPressed('KeyF'));
        if (dashRequested && this.dashCharges > 0 && this.dashCooldownTimer <= 0 && this.dashTimer <= 0 && this.attackTimer <= 0) {
            this.dashCharges = Math.max(0, this.dashCharges - 1);
            this.dashRechargeTimer = 0;
            let ddx = move.x;
            let ddy = move.y;
            if (ddx === 0 && ddy === 0) {
                switch (this.direction) {
                    case DIR.LEFT: ddx = -1; break;
                    case DIR.RIGHT: ddx = 1; break;
                    case DIR.UP: ddy = -1; break;
                    case DIR.DOWN: ddy = 1; break;
                    default: ddx = 1; break;
                }
            }
            const mag = Math.hypot(ddx, ddy) || 1;
            this.dashDir = { x: ddx / mag, y: ddy / mag };
            this.dashTimer = this.dashDuration;
            this.dashCooldownTimer = this.dashCooldown;
            this.invulnTimer = Math.max(this.invulnTimer, this.dashDuration + 0.1);
            this._dashJustStarted = true;
            if (this.dashDir.x < -0.05) this.facingLeft = true;
            else if (this.dashDir.x > 0.05) this.facingLeft = false;
        }

        if ((input.wasPressed('Space') || input.wasPressed('KeyJ') || input.wasLeftClicked()) && this.attackCooldownTimer <= 0 && this.dashTimer <= 0 && !ridingBoat) {
            this._startAttack();
        }

        // Dash overrides normal movement for its duration, leaves a rapid echo trail,
        // and keeps granting i-frames.
        if (this.dashTimer > 0) {
            this.dashTimer = Math.max(0, this.dashTimer - dt);
            const dx = this.dashDir.x * this.dashSpeed * dt;
            const dy = this.dashDir.y * this.dashSpeed * dt;
            this._move(dx, dy, world);

            this.echoTimer += dt;
            if (this.echoTimer >= 0.025) {
                this.echoTimer = 0;
                this.echoTrail.push({
                    x: this.x,
                    y: this.y,
                    frame: this._currentFrame(),
                    facingLeft: this.facingLeft,
                    alpha: 0.5,
                });
                if (this.echoTrail.length > 10) this.echoTrail.shift();
            }
        } else {
            const haste = this.killHasteTimer > 0 ? 1.25 : 1;
            const movementScale = (this.attackTimer > 0 ? 0.72 : 1) * haste;
            // Per-tap impulse: a brushed keydown should produce a visible
            // displacement even if the key is released within a frame. The
            // velocity-only model leaks small inputs because they translate
            // to ~1 px/frame at 60 fps. Adding a small one-frame nudge on
            // each fresh keydown keeps held-key behavior (constant velocity)
            // intact while making taps feel alive.
            //
            // Reduced from 5 px to 2 px in 2026-04-28 round 4: Aishani
            // reported "a little glichy when moving" -- a 5 px instant
            // teleport at 60 fps was visible as a hop, especially on tap-
            // heavy input or high-refresh displays. 2 px still rescues the
            // tap response (an unboosted single-frame held key only moves
            // ~1.2 px) but is below visible-jump threshold for pixel art.
            // Source: P1-4 from playtest meta-analysis (Round 2), refined
            // in Round 4 movement-glitch report.
            const TAP_IMPULSE_PX = 2;
            let tapDx = 0;
            let tapDy = 0;
            if (input.wasPressed('ArrowLeft') || input.wasPressed('KeyA')) tapDx -= 1;
            if (input.wasPressed('ArrowRight') || input.wasPressed('KeyD')) tapDx += 1;
            if (input.wasPressed('ArrowUp') || input.wasPressed('KeyW')) tapDy -= 1;
            if (input.wasPressed('ArrowDown') || input.wasPressed('KeyS')) tapDy += 1;
            if (tapDx !== 0 || tapDy !== 0) {
                const mag = Math.hypot(tapDx, tapDy) || 1;
                this._move(
                    (tapDx / mag) * TAP_IMPULSE_PX * movementScale,
                    (tapDy / mag) * TAP_IMPULSE_PX * movementScale,
                    world,
                );
            }
            if (this.moving) {
                const dx = move.x * this.speed * movementScale * dt;
                const dy = move.y * this.speed * movementScale * dt;
                this._move(dx, dy, world);

                this.echoTimer += dt;
                if (this.echoTimer >= 0.08) {
                    this.echoTimer = 0;
                    this.echoTrail.push({
                        x: this.x,
                        y: this.y,
                        frame: this._currentFrame(),
                        facingLeft: this.facingLeft,
                        alpha: 0.16,
                    });
                    if (this.echoTrail.length > 6) this.echoTrail.shift();
                }

                this.walkTimer += dt * 10;
                // Columns 1-3 are the three locomotion frames. Column 4 is
                // the dedicated attack pose; including it in this loop made
                // every fourth walking step flash a sword-swing silhouette.
                this.walkFrame = PLAYER_WALK_FRAME_SEQUENCE[
                    Math.floor(this.walkTimer) % PLAYER_WALK_FRAME_SEQUENCE.length
                ];
            } else {
                this.echoTimer = 0;
                this.walkTimer = 0;
                this.walkFrame = 0;
            }
        }

        if (this.attackTimer > 0) {
            const weapon = this.currentWeapon();
            if (weapon.type === 'melee') {
                const progress = 1 - this.attackTimer / this.attackDuration;
                const trailPhase = Math.min(7, Math.floor(progress * 8));
                if (trailPhase !== this._lastSlashTrailPhase
                    && progress >= PLAYER_ATTACK_BODY_PHASES.windupEnd
                    && progress <= PLAYER_ATTACK_BODY_PHASES.recoveryEnd) {
                    const metrics = this._attackReachMetrics(this.attackDirection, weapon);
                    this.slashTrail.push({
                        x: metrics.cx,
                        y: metrics.cy,
                        angle: metrics.angle,
                        direction: this.attackDirection,
                        dirX: metrics.forwardX,
                        dirY: metrics.forwardY,
                        alpha: 0.74,
                        life: PLAYER_SLASH_TRAIL_STYLE.persistence,
                        progress,
                        reachRadius: metrics.reachRadius,
                        crossRadius: metrics.crossRadius,
                        weaponId: this.currentWeaponId,
                    });
                    this._lastSlashTrailPhase = trailPhase;
                    while (this.slashTrail.length > PLAYER_SLASH_TRAIL_STYLE.maxSamples) {
                        this.slashTrail.shift();
                    }
                }
            }
            this.attackTimer = Math.max(0, this.attackTimer - dt);
            if (this.attackTimer <= 0) {
                this.attackVictims.clear();
                this._lastSlashTrailPhase = -1;
            }
        }

        for (let i = this.echoTrail.length - 1; i >= 0; i--) {
            this.echoTrail[i].alpha -= dt * 0.65;
            if (this.echoTrail[i].alpha <= 0) this.echoTrail.splice(i, 1);
        }

        if (this.slashTrail) {
            for (let i = this.slashTrail.length - 1; i >= 0; i--) {
                const trail = this.slashTrail[i];
                trail.life = Math.max(0, (trail.life ?? PLAYER_SLASH_TRAIL_STYLE.persistence) - dt);
                trail.alpha = 0.74 * (trail.life / PLAYER_SLASH_TRAIL_STYLE.persistence);
                if (trail.life <= 0) this.slashTrail.splice(i, 1);
            }
        }
    }

    draw(ctx, nightFactor = 0) {
        // The code-native hero now uses the same 32x40 silhouette contract as
        // ambient NPCs, so the logical frame can render at a crisp integer 1x.
        const visualScale = 1;
        const visualOriginX = this.w / 2;
        const visualOriginY = this.h;
        // Looksmaxx (Agent 3, R12): tint echo trail cyan during dash for a
        // motion-streak read. Regular walking echoes (alpha ~0.16) stay
        // unstyled. We re-draw the trail with the existing sprite call but
        // overlay an additive cyan re-blit when this is a dash echo
        // (detected by alpha > 0.3 which only dash-trail uses).
        for (const echo of this.echoTrail) {
            const frame = typeof echo.frame === 'object'
                ? echo.frame
                : { col: echo.frame || 0, row: 0 };
            this.playerSheet.drawFrame(ctx, frame.col, frame.row, echo.x, echo.y, {
                alpha: echo.alpha,
                originX: visualOriginX,
                originY: visualOriginY,
                scaleX: visualScale,
                scaleY: visualScale,
            });
            // Dash echoes: a restrained normal-blended sea-glass stamp keeps
            // the body hue intact instead of bleaching it into a white card.
            if (echo.alpha > 0.3) {
                ctx.save();
                ctx.globalCompositeOperation = 'source-over';
                ctx.globalAlpha = echo.alpha * 0.28;
                ctx.filter = 'brightness(0) saturate(100%) invert(77%) sepia(31%) saturate(760%) hue-rotate(121deg) brightness(96%) contrast(91%)';
                this.playerSheet.drawFrame(ctx, frame.col, frame.row, echo.x, echo.y, {
                    flipX: echo.facingLeft,
                    originX: visualOriginX,
                    originY: visualOriginY,
                    scaleX: visualScale,
                    scaleY: visualScale,
                });
                ctx.restore();
            }
        }

        // Shardfang inner glow at night: a small cyan radial halo behind the
        // player so the sword reads as "catching the night air". Subtle by
        // design -- never bright enough to outshine the sprite. Source:
        // vibe-code session day/night cycle juicy-extras.
        if (nightFactor > 0.05) {
            const breathe = Math.sin((this.echoTimer + this.walkTimer) * 0.6) * 0.5 + 0.5;
            const haloAlpha = (0.10 + breathe * 0.06) * nightFactor;
            const cx = this.x + this.w / 2;
            const cy = this.y + this.h / 2 + 2;
            const radius = 14 + nightFactor * 4;
            const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, radius);
            grad.addColorStop(0, `rgba(140, 220, 255, ${haloAlpha.toFixed(3)})`);
            grad.addColorStop(0.6, `rgba(120, 180, 255, ${(haloAlpha * 0.45).toFixed(3)})`);
            grad.addColorStop(1, 'rgba(120, 180, 255, 0)');
            ctx.save();
            // Preserve weapon hue over bright salt/sand. Additive stacking of
            // the three concentric arcs saturated Shardfang to a white card,
            // even though each individual layer was cyan.
            ctx.globalCompositeOperation = PLAYER_SLASH_TRAIL_STYLE.composite;
            ctx.fillStyle = grad;
            ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
            ctx.restore();

            // Looksmaxx (Agent 3, R12): firefly motes orbit the player at
            // deep night (factor > 0.45). Two motes on independent phases,
            // additive cyan dot + occasional 1px white core flicker.
            if (nightFactor > 0.45) {
                const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
                ctx.save();
                ctx.globalCompositeOperation = 'source-over';
                for (let m = 0; m < 2; m++) {
                    const phase = now * (0.8 + m * 0.3) + m * Math.PI * 0.7;
                    const orbitR = 14 + Math.sin(now * 1.4 + m) * 4;
                    const ox = cx + Math.cos(phase) * orbitR;
                    const oy = cy + Math.sin(phase) * orbitR * 0.55;
                    const a = (0.6 + Math.sin(now * 4 + m * 2) * 0.4) * nightFactor;
                    ctx.fillStyle = `rgba(180, 240, 255, ${a.toFixed(3)})`;
                    ctx.fillRect(Math.round(ox - 1), Math.round(oy - 1), 2, 2);
                    if (Math.sin(now * 6 + m) > 0.7) {
                        ctx.fillStyle = '#ffffff';
                        ctx.fillRect(Math.round(ox), Math.round(oy), 1, 1);
                    }
                }
                ctx.restore();
            }
        }

        // Upward swings belong behind the hero. Front-facing trails are owned
        // by Game's post-entity overlay so the contacted enemy cannot erase
        // the cyan crescent at the exact moment it should read most clearly.
        if (!this.externalAttackOverlay
            || PLAYER_ATTACK_PRESENTATION[this.attackDirection]?.layer === 'behind') {
            this._drawSlashTrail(ctx);
        }

        const bodyFrame = this._currentFrame();
        const attackProgress = this.attackTimer > 0
            ? 1 - this.attackTimer / this.attackDuration
            : 0;
        const attackBodyPose = this.attackTimer > 0
            ? getPlayerAttackBodyPose(this.attackDirection, attackProgress)
            : null;
        const blinkOff = this.invulnTimer > 0 && Math.floor(this.invulnTimer * 18) % 2 === 0;

        // Looksmaxx (Agent 3, R12): subtle walk-bob. Player rises ~1px every
        // half walk-cycle and the shadow scales counter to it — sells the
        // weight of each step without breaking the pixel grid (rounded
        // before final draw). Skipped during attack / dash since those have
        // their own anims.
        let bobY = 0;
        let locomotionOffsetX = 0;
        let locomotionScaleX = 1;
        let locomotionScaleY = 1;
        let shadowScale = 1;
        let shadowOffsetX = 0;
        let shadowOffsetY = 0;
        if (this.moving && this.attackTimer <= 0 && (this.dashTimer == null || this.dashTimer <= 0)) {
            const locomotion = getPlayerLocomotionPose(this.direction, this.walkTimer);
            locomotionOffsetX = locomotion.bodyOffset.x;
            bobY = locomotion.bodyOffset.y;
            locomotionScaleX = locomotion.bodyScaleX;
            locomotionScaleY = locomotion.bodyScaleY;
            shadowScale = locomotion.shadowScale;
            shadowOffsetX = Math.round(locomotion.forward.x * locomotion.drive * 0.5);
            shadowOffsetY = Math.round(locomotion.forward.y * locomotion.drive * 0.25);
            this.lastLocomotionPose = locomotion;
        } else if (this.attackTimer <= 0 && (this.dashTimer == null || this.dashTimer <= 0)) {
            // Looksmaxx (Agent 3, R12): idle breath bob — very subtle ±1px
            // wobble + matching shadow expand/contract when standing still.
            // Reads as a breathing character instead of a frozen sprite.
            // Skipped during combat / dash so it doesn't fight those anims.
            const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
            const breathPhase = Math.sin(now * 1.8);
            bobY = -Math.round(Math.max(0, breathPhase) * 0.7);
            shadowScale = 1 + 0.05 * breathPhase;
        }

        if (attackBodyPose) {
            shadowScale = attackBodyPose.shadowScale;
            const attackForward = directionToVector(this.attackDirection);
            shadowOffsetX = Math.round(attackForward.x * attackBodyPose.groundDrive * 0.5);
            shadowOffsetY = Math.round(attackForward.y * attackBodyPose.groundDrive * 0.25);
        }

        // Shadow — width modulated by walk-bob for ground-contact feel.
        const baseShadowW = 13;
        const shadowW = Math.max(8, Math.round(baseShadowW * shadowScale));
        const shadowOff = Math.round((baseShadowW - shadowW) / 2);
        ctx.fillStyle = `rgba(0, 0, 0, ${0.24 + (shadowScale - 1) * 0.6})`;
        ctx.fillRect(
            Math.round(this.x + 9.5 + shadowOff + shadowOffsetX),
            Math.round(this.y + 35 + shadowOffsetY),
            shadowW,
            3,
        );

        if (attackBodyPose) this._drawAttackGrounding(ctx, attackBodyPose);

        const weapon = this.currentWeapon();
        const drawsSlash = weapon.drawSlash !== false;
        const attackPresentation = PLAYER_ATTACK_PRESENTATION[this.attackDirection];
        if (drawsSlash && this.attackTimer > 0 && attackPresentation.layer === 'behind') {
            this._drawSlash(ctx);
        }

        if (!blinkOff) {
            ctx.save();
            ctx.globalCompositeOperation = PLAYER_ATTACK_POSE_STYLE.composite;
            ctx.filter = 'none';
            ctx.imageSmoothingEnabled = false;
            this.playerSheet.drawFrame(
                ctx,
                bodyFrame.col,
                bodyFrame.row,
                this.x + locomotionOffsetX + (attackBodyPose?.bodyOffset.x || 0),
                this.y + bobY + (attackBodyPose?.bodyOffset.y || 0),
                {
                    originX: visualOriginX,
                    originY: visualOriginY,
                    scaleX: visualScale * (attackBodyPose?.bodyScaleX || locomotionScaleX),
                    scaleY: visualScale * (attackBodyPose?.bodyScaleY || locomotionScaleY),
                },
            );
            ctx.restore();
        }

        if (!this.externalAttackOverlay
            && drawsSlash && this.attackTimer > 0 && attackPresentation.layer === 'front') {
            this._drawSlash(ctx);
        }
    }

    _drawAttackGrounding(ctx, pose) {
        if (!pose || typeof ctx?.fillRect !== 'function') return;
        const forward = directionToVector(this.attackDirection);
        const side = { x: -forward.y, y: forward.x };
        const groundX = Math.round(this.x + this.w / 2 + forward.x * pose.groundDrive * 0.5);
        const groundY = Math.round(this.y + 36 + forward.y * pose.groundDrive * 0.25);
        const ink = PLAYER_ATTACK_POSE_STYLE.groundInk.join(', ');
        const tide = PLAYER_ATTACK_POSE_STYLE.groundTide.join(', ');
        const active = pose.contact || pose.overshoot;
        const recovery = pose.recovery && pose.phase !== 'settle';

        ctx.save();
        ctx.globalCompositeOperation = PLAYER_ATTACK_POSE_STYLE.composite;
        ctx.imageSmoothingEnabled = false;

        // The feet carry each action beat independently of the underlying
        // terrain: a wide heel brace on the coil, a short directional skid on
        // contact, then one receding recovery pin. All marks stay beneath the
        // 32x40 actor and never suggest extra weapon reach.
        const braceHalf = pose.anticipation ? 5 : active ? 4 : 3;
        const braceX = Math.round(groundX - side.x * braceHalf);
        const braceY = Math.round(groundY - side.y * braceHalf);
        ctx.fillStyle = `rgba(${ink}, ${pose.anticipation ? 0.76 : 0.64})`;
        for (let i = 0; i <= braceHalf * 2; i++) {
            if (i % 2 !== 0 && !active) continue;
            ctx.fillRect(
                Math.round(braceX + side.x * i),
                Math.round(braceY + side.y * i),
                1,
                1,
            );
        }

        if (active) {
            const skidLength = pose.overshoot ? 7 : 5;
            for (let i = 1; i <= skidLength; i += 2) {
                const x = Math.round(groundX - forward.x * i);
                const y = Math.round(groundY - forward.y * Math.max(1, Math.round(i * 0.4)));
                ctx.fillStyle = `rgba(${ink}, ${0.72 - i * 0.045})`;
                ctx.fillRect(x - 1, y, 3, 1);
                if (i <= 3) {
                    ctx.fillStyle = `rgba(${tide}, ${0.66 - i * 0.06})`;
                    ctx.fillRect(x, y, 1, 1);
                }
            }
        } else if (recovery) {
            ctx.fillStyle = `rgba(${ink}, 0.54)`;
            ctx.fillRect(
                Math.round(groundX - forward.x * 3 - 1),
                Math.round(groundY - forward.y - 1),
                3,
                1,
            );
        }

        this.lastAttackGrounding = Object.freeze({
            phase: pose.phase,
            x: groundX,
            y: groundY,
            active,
            braceWidth: braceHalf * 2 + 1,
            skidLength: active ? (pose.overshoot ? 7 : 5) : 0,
            composite: PLAYER_ATTACK_POSE_STYLE.composite,
        });
        ctx.restore();
    }

    drawAttackOverlay(ctx) {
        const weapon = this.currentWeapon();
        const presentation = PLAYER_ATTACK_PRESENTATION[this.attackDirection];
        if (!this.externalAttackOverlay
            || weapon.drawSlash === false
            || this.attackTimer <= 0
            || presentation.layer !== 'front') return;
        this.attackOverlayDrawCount += 1;
        this.lastAttackOverlayProgress = 1 - this.attackTimer / this.attackDuration;
        this.lastAttackOverlayContext = {
            alpha: Number.isFinite(ctx?.globalAlpha) ? ctx.globalAlpha : null,
            composite: ctx?.globalCompositeOperation || null,
            filter: ctx?.filter || null,
        };
        const canIsolate = typeof ctx?.save === 'function' && typeof ctx?.restore === 'function';
        if (canIsolate) {
            ctx.save();
            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = 'source-over';
            ctx.filter = 'none';
            ctx.imageSmoothingEnabled = false;
        }
        this._drawSlash(ctx);
        this._drawSlashTrail(ctx);
        if (canIsolate) ctx.restore();
    }

    _drawSlashTrail(ctx) {
        if (!this.slashTrail || this.slashTrail.length === 0 || typeof ctx?.fillRect !== 'function') return;

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalCompositeOperation = PLAYER_SLASH_TRAIL_STYLE.composite;
        for (const t of this.slashTrail) {
            // Pixel samples, rather than a canvas stroke, keep the afterimage
            // on the same grid as the body. The ellipse is oriented by the
            // locked attack vector and capped by the live weapon rectangle.
            let colors;
            const normWeapon = t.weaponId;
            if (normWeapon === 'amberwakeSpear') {
                colors = [[140, 62, 20], [255, 180, 70], [255, 240, 200]];
            } else if (normWeapon === 'voidGreatsword') {
                colors = [[72, 28, 126], [180, 80, 255], [230, 180, 255]];
            } else if (normWeapon === 'echoShardfang') {
                colors = [[26, 112, 102], [100, 255, 220], [220, 255, 240]];
            } else {
                const style = PLAYER_SLASH_TRAIL_STYLE.shardfang;
                colors = [style.outer, style.mid, style.core];
            }
            const forwardX = Number.isFinite(t.dirX) ? t.dirX : Math.cos(t.angle);
            const forwardY = Number.isFinite(t.dirY) ? t.dirY : Math.sin(t.angle);
            const sideX = -forwardY;
            const sideY = forwardX;
            const axialRadius = Math.max(8, (t.reachRadius || 24) - 5);
            const crossRadius = Math.max(7, t.crossRadius || axialRadius * 0.55);
            const samples = 11;
            for (let i = 0; i < samples; i++) {
                const u = i / (samples - 1);
                const theta = (u - 0.5) * Math.PI * 0.72;
                const forward = Math.cos(theta) * axialRadius;
                const side = Math.sin(theta) * crossRadius;
                const px = Math.round(t.x + forwardX * forward + sideX * side);
                const py = Math.round(t.y + forwardY * forward + sideY * side);
                const taper = 0.6 + Math.sin(u * Math.PI) * 0.4;
                ctx.fillStyle = `rgba(${colors[0].join(', ')}, ${(t.alpha * 0.44 * taper).toFixed(3)})`;
                ctx.fillRect(px - 1, py - 1, 3, 3);
                ctx.fillStyle = `rgba(${colors[1].join(', ')}, ${(t.alpha * 0.76 * taper).toFixed(3)})`;
                ctx.fillRect(px, py - 1, 2, 2);
                if ((i + Math.round(t.progress * 8)) % 3 === 0) {
                    ctx.fillStyle = `rgba(${colors[2].join(', ')}, ${(t.alpha * 0.9 * taper).toFixed(3)})`;
                    ctx.fillRect(px, py, 1, 1);
                }
            }
        }
        ctx.restore();
    }

    takeDamage(amount, knockback = { x: 0, y: 0 }) {
        if (this.invulnTimer > 0) return false;

        const absorbed = Math.min(amount, this.wardAbsorb);
        const taken = Math.max(0, amount - absorbed);
        const wouldBeFatal = taken >= this.health;

        // Worm Heart: one-time fatal negate per 30s cooldown.
        if (wouldBeFatal && this.hasWormHeart && this.wormHeartReady) {
            this.wormHeartReady = false;
            this.wormHeartCooldown = 30;
            this.health = Math.min(this.maxHealth, 2);
            this.invulnTimer = 1.4;
            this.damagePush = { x: knockback.x * 0.5, y: knockback.y * 0.5, timer: 0.16 };
            this.wormHeartJustTriggered = true;
            this.justTookDamage = true;
            // Reset combo when rescued.
            this.comboCount = 0;
            this.comboTimer = 0;
            this.comboTier = 0;
            return true;
        }

        this.health = Math.max(0, this.health - taken);
        this.invulnTimer = this.buffWardTimer > 0 ? 1.4 : 1.0;
        // Keep the bigger knockback if one is still in flight — a Goliath AOE
        // followed by a Blightworm bite shouldn't have the bite cancel the
        // heavier shove.
        const incomingMag = Math.hypot(knockback.x, knockback.y);
        const prev = this.damagePush;
        const prevMag = prev ? Math.hypot(prev.x || 0, prev.y || 0) * Math.max(prev.timer || 0, 0) : 0;
        if (prevMag > incomingMag) {
            prev.timer = Math.max(prev.timer || 0, 0.14);
        } else {
            this.damagePush = {
                x: knockback.x,
                y: knockback.y,
                timer: 0.14,
            };
        }
        // Any incoming damage resets the combo chain.
        this.comboCount = 0;
        this.comboTimer = 0;
        this.justTookDamage = true;

        return true;
    }

    getAttackRect() {
        if (this.attackTimer <= 0) return null;
        const weapon = this.currentWeapon();
        if (weapon.type !== 'melee') return null;

        const progress = 1 - this.attackTimer / this.attackDuration;
        if (progress < PLAYER_ATTACK_BODY_PHASES.anticipationEnd
            || progress > PLAYER_ATTACK_BODY_PHASES.impactEnd) return null;

        const rect = weapon.rects?.[this.attackDirection] || PLAYER_WEAPONS.shardfang.rects[DIR.RIGHT];
        return {
            x: this.x + rect.x,
            y: this.y + rect.y,
            w: rect.w,
            h: rect.h,
        };
    }

    canHitEnemy(enemyId) {
        return !this.attackVictims.has(enemyId);
    }

    registerAttackHit(enemyId) {
        this.attackVictims.add(enemyId);
    }

    _handleWeaponHotkeys(input) {
        if (input.wasPressed('Digit1')) this.selectWeapon('shardfang');
        if (input.wasPressed('Digit2')) this.selectWeapon('amberwakeSpear');
        if (input.wasPressed('Digit3')) this.selectWeapon('aetherStaff');
        if (input.wasPressed('Digit4')) this.selectWeapon('voidGreatsword');
        if (input.wasPressed('KeyQ')) this.cycleWeapon(1);
    }

    _startAttack() {
        const haste = this.killHasteTimer > 0 ? 0.8 : 1;
        const weapon = this.currentWeapon();
        this.attackDirection = this.direction;
        if (this.attackDirection === DIR.LEFT) this.facingLeft = true;
        if (this.attackDirection === DIR.RIGHT) this.facingLeft = false;

        const manaCost = weapon.manaCost || 0;
        if (manaCost > 0 && this.mana < manaCost) {
            this._attackDenied = 'mana';
            this.attackCooldownTimer = Math.max(this.attackCooldownTimer, 0.12);
            return false;
        }
        if (manaCost > 0) this.mana = Math.max(0, this.mana - manaCost);

        this.attackTimer = this.attackDuration * haste;
        this.attackCooldownTimer = this.attackCooldown * haste;
        this.attackVictims.clear();
        this._attackJustStarted = true;
        this._lastSlashTrailPhase = -1;

        this.swingCount = (this.swingCount || 0) + 1;
        this.pendingAmberwakeCleave = weapon.type === 'melee' && this.hasAmberwake && (this.swingCount % 5 === 0);

        if (weapon.type === 'projectile') {
            const dir = directionToVector(this.attackDirection);
            // Aether bolt spawns at the player's hitbox center so its
            // ground-plane height matches enemy hitbox heights as closely
            // as possible. The earlier chest-height origin missed even
            // point-blank targets because the bolt flew over their
            // footprint. Combined with the generous projectile radius
            // (10 px), this gives reliable hits on all enemy types.
            const playerHb = this.getHitbox();
            const muzzleY = playerHb.y + playerHb.h / 2 + 6;
            this.pendingCast = {
                weaponId: weapon.id,
                kind: weapon.projectileKind || 'playerBolt',
                damage: this.attackDamage,
                damageType: weapon.damageType || 'magic',
                critChance: this.critChance || 0,
                originX: this.cx + dir.x * 10,
                originY: muzzleY + dir.y * 8,
                dirX: dir.x,
                dirY: dir.y,
                speed: weapon.projectileSpeed || 150,
                radius: weapon.projectileRadius || 5,
                life: weapon.projectileLife || 1.2,
                direction: this.attackDirection,
            };
        } else {
            this.pendingCast = null;
        }
        return true;
    }

    // Called by game.js on every registered hit. Extends combo streak for 2.5s.
    // Returns the tier that was newly reached, or -1 if no tier change.
    registerComboHit() {
        const prevTier = this.comboTier;
        this.comboCount = Math.min(99, (this.comboCount || 0) + 1);
        this.comboTimer = 2.5;
        this.comboPulse = 1;
        const c = this.comboCount;
        const newTier = c >= 50 ? 3 : c >= 25 ? 2 : c >= 10 ? 1 : 0;
        this.comboTier = newTier;
        if (newTier > prevTier) {
            this.comboTierPulse = 1;
            return newTier;
        }
        return -1;
    }

    comboDamageMult() {
        const c = this.comboCount || 0;
        if (c >= 50) return 1.15;
        if (c >= 25) return 1.10;
        if (c >= 10) return 1.05;
        return 1;
    }

    comboXpMult() {
        // Scales XP gained with current combo so long streaks feel rewarding.
        switch (this.comboTier) {
            case 3: return 1.6;
            case 2: return 1.35;
            case 1: return 1.15;
            default: return 1;
        }
    }

    // Called when an enemy is slain. Triggers amber echo haste if unlocked.
    onEnemySlain() {
        if (this.hasAmberEcho) {
            this.killHasteTimer = Math.min(2.5, this.killHasteTimer + 1.2);
        }
    }

    _drawSlash(ctx) {
        const progress = 1 - this.attackTimer / this.attackDuration;
        // Source order is IMPACT, LARGE, MEDIUM, SMALL. Reverse it so the
        // blade grows through the swing and ends on impact; the previous
        // forward order began with a starburst and visibly shrank.
        const frameIndex = Math.max(0, Math.min(
            PLAYER_SLASH_FRAME_SEQUENCE.length - 1,
            Math.floor(progress * PLAYER_SLASH_FRAME_SEQUENCE.length),
        ));
        const frame = PLAYER_SLASH_FRAME_SEQUENCE[frameIndex];
        const angle = PLAYER_ATTACK_PRESENTATION[this.attackDirection].angle;
        const offset = this._slashOffset();
        const impactFrame = frame === 0;

        this.slashSheet.drawFrame(
            ctx,
            frame,
            0,
            this.x + offset.x - 24,
            this.y + offset.y - 24,
            {
                // The source frames are 48px effects around a 32px actor.
                // Scale around their symmetric center so the cyan crescent
                // stays inside Shardfang's real hitbox envelope; attenuate
                // the solid-white impact frame so it never erases the hero.
                alpha: impactFrame ? 0.56 : 0.72,
                rotation: angle,
                originX: 24,
                originY: 24,
                scaleX: PLAYER_SLASH_VISUAL_SCALE,
                scaleY: PLAYER_SLASH_VISUAL_SCALE,
            },
        );
        // The texture supplies soft motion, while this quantized edge keeps
        // the contact side readable against sand, salt, foliage, and the
        // target itself. It is intentionally normal-blended and grid-snapped
        // so Shardfang stays cyan instead of blooming into a white blur.
        if (typeof ctx?.fillRect === 'function') {
            this._drawPixelAttackCrescent(ctx, progress);
        }
    }

    _drawPixelAttackCrescent(ctx, progress) {
        const phaseAlpha = progress < PLAYER_ATTACK_BODY_PHASES.anticipationEnd
            ? Math.max(0.24, progress / PLAYER_ATTACK_BODY_PHASES.anticipationEnd)
            : progress > PLAYER_ATTACK_BODY_PHASES.impactEnd
                ? Math.max(0, (1 - progress) / (1 - PLAYER_ATTACK_BODY_PHASES.impactEnd))
                : 1;
        if (phaseAlpha <= 0.02) return;

        const weapon = this.currentWeapon();
        const metrics = this._attackReachMetrics(this.attackDirection, weapon);
        const { angle, reachRadius, crossRadius, cx, cy } = metrics;
        const axialRadius = Math.max(10, reachRadius - 6);
        this.pixelCrescentDrawCount = (this.pixelCrescentDrawCount || 0) + 1;
        this.lastPixelCrescent = {
            cx, cy, axialRadius, crossRadius, reachRadius, angle, progress, phaseAlpha,
        };
        const weaponId = this.currentWeaponId;
        let colors;
        if (weaponId === 'amberwakeSpear') {
            colors = [[140, 62, 20], [238, 132, 42], [255, 221, 138]];
        } else if (weaponId === 'voidGreatsword') {
            colors = [[72, 28, 126], [157, 73, 221], [224, 175, 255]];
        } else if (weaponId === 'echoShardfang') {
            colors = [[26, 112, 102], [78, 212, 181], [184, 255, 230]];
        } else {
            const style = PLAYER_SLASH_TRAIL_STYLE.shardfang;
            colors = [style.outer, style.mid, style.core];
        }

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalCompositeOperation = PLAYER_SLASH_TRAIL_STYLE.composite;
        const samples = 13;
        const forwardX = Math.cos(angle);
        const forwardY = Math.sin(angle);
        const sideX = -forwardY;
        const sideY = forwardX;
        const ink = PLAYER_SLASH_TRAIL_STYLE.ink;
        for (let i = 0; i < samples; i++) {
            const u = i / (samples - 1);
            const theta = (u - 0.5) * Math.PI * 0.66;
            const forward = Math.cos(theta) * axialRadius;
            const side = Math.sin(theta) * crossRadius;
            const px = Math.round(cx + forwardX * forward + sideX * side);
            const py = Math.round(cy + forwardY * forward + sideY * side);
            const endWeight = 0.72 + Math.sin(u * Math.PI) * 0.28;

            // An ink under-key makes Shardfang equally readable over salt,
            // surf, grass and enemy silhouettes. It is only one pixel beyond
            // the cyan body of the arc and follows the exact same hitbox-
            // derived sample path, so it cannot advertise false reach.
            ctx.fillStyle = `rgba(${ink.join(', ')}, ${(phaseAlpha * 0.36 * endWeight).toFixed(3)})`;
            ctx.fillRect(px - 2, py - 2, 5, 5);
            ctx.fillStyle = `rgba(${colors[0].join(', ')}, ${(phaseAlpha * 0.78 * endWeight).toFixed(3)})`;
            ctx.fillRect(px - 1, py - 1, 3, 3);
            ctx.fillStyle = `rgba(${colors[1].join(', ')}, ${(phaseAlpha * 0.94 * endWeight).toFixed(3)})`;
            ctx.fillRect(px, py - 1, 2, 2);
            if (i % 2 === 0 || i === Math.floor(samples / 2)) {
                ctx.fillStyle = `rgba(${colors[2].join(', ')}, ${(phaseAlpha * endWeight).toFixed(3)})`;
                ctx.fillRect(px, py, 1, 1);
            }
        }

        // A compact diamond at the leading edge separates the strike point
        // from the target rim. It sits on the real reach boundary and gives
        // the eye an unambiguous contact beat without a screen-filling flash.
        // Bridge the near-body crescent to the true contact point. Separating
        // the two shapes prevents the arc from masquerading as an enemy rim,
        // while every bridge pixel remains inside the live hitbox reach.
        for (let distance = axialRadius + 1; distance <= reachRadius - 3; distance += 2) {
            const bridgeX = Math.round(cx + Math.cos(angle) * distance);
            const bridgeY = Math.round(cy + Math.sin(angle) * distance);
            ctx.fillStyle = `rgba(${colors[0].join(', ')}, ${(phaseAlpha * 0.88).toFixed(3)})`;
            ctx.fillRect(bridgeX - 1, bridgeY - 1, 3, 3);
            ctx.fillStyle = `rgba(${colors[1].join(', ')}, ${phaseAlpha.toFixed(3)})`;
            ctx.fillRect(bridgeX, bridgeY - 1, 2, 2);
        }

        // Centre the 9px contact key four pixels inside the rectangle's reach
        // so even its leading ink pixel lands exactly on, never beyond, the
        // authoritative melee boundary.
        const tipDistance = Math.max(axialRadius, reachRadius - 3);
        const tipX = Math.round(cx + Math.cos(angle) * tipDistance);
        const tipY = Math.round(cy + Math.sin(angle) * tipDistance);
        this.lastPixelCrescent.tipDistance = tipDistance;
        this.lastPixelCrescent.tipX = tipX;
        this.lastPixelCrescent.tipY = tipY;
        this.lastPixelCrescent.tipInkRadius = 3;
        ctx.fillStyle = `rgba(${ink.join(', ')}, ${(phaseAlpha * 0.62).toFixed(3)})`;
        ctx.fillRect(tipX - 3, tipY - 1, 7, 3);
        ctx.fillRect(tipX - 1, tipY - 3, 3, 7);
        ctx.fillStyle = `rgba(${colors[0].join(', ')}, ${(phaseAlpha * 0.92).toFixed(3)})`;
        ctx.fillRect(tipX - 3, tipY, 7, 1);
        ctx.fillRect(tipX, tipY - 3, 1, 7);
        ctx.fillRect(tipX - 1, tipY - 1, 3, 3);
        ctx.fillStyle = `rgba(${colors[1].join(', ')}, ${phaseAlpha.toFixed(3)})`;
        ctx.fillRect(tipX - 2, tipY, 5, 1);
        ctx.fillRect(tipX, tipY - 2, 1, 5);
        ctx.fillStyle = `rgba(${colors[2].join(', ')}, ${phaseAlpha.toFixed(3)})`;
        ctx.fillRect(tipX, tipY, 1, 1);
        ctx.restore();
    }

    _slashOffset() {
        const origin = PLAYER_ATTACK_PRESENTATION[this.attackDirection]?.slashOrigin
            || PLAYER_ATTACK_PRESENTATION[DIR.RIGHT].slashOrigin;
        return { x: origin.x, y: origin.y };
    }

    _attackReachMetrics(direction = this.attackDirection, weapon = this.currentWeapon()) {
        const rect = weapon.rects?.[direction]
            || PLAYER_WEAPONS.shardfang.rects[DIR.RIGHT];
        const angle = PLAYER_ATTACK_PRESENTATION[direction]?.angle
            ?? PLAYER_ATTACK_PRESENTATION[DIR.RIGHT].angle;
        const reachRadius = direction === DIR.LEFT
            ? this.w / 2 - rect.x
            : direction === DIR.RIGHT
                ? rect.x + rect.w - this.w / 2
                : direction === DIR.UP
                    ? this.h / 2 - rect.y
                    : rect.y + rect.h - this.h / 2;
        return Object.freeze({
            direction,
            rect,
            angle,
            reachRadius,
            crossRadius: Math.min(18, Math.max(10, reachRadius * 0.58)),
            cx: this.x + this.w / 2,
            cy: this.y + this.h / 2,
            forwardX: Math.cos(angle),
            forwardY: Math.sin(angle),
        });
    }

    _currentFrame() {
        const row = this.attackTimer > 0 ? this.attackDirection : this.direction;
        let col = this.moving ? this.walkFrame : 0;
        if (this.attackTimer > 0) {
            const progress = 1 - this.attackTimer / this.attackDuration;
            col = getPlayerAttackBodyPose(this.attackDirection, progress).column;
        }
        return { col, row };
    }

    _move(dx, dy, world) {
        const mode = this.collisionMode || 'walker';
        const hitbox = this.getHitbox();
        if (!world.collides(hitbox.x + dx, hitbox.y, hitbox.w, hitbox.h, mode)) {
            this.x += dx;
        }

        const movedHitbox = this.getHitbox();
        if (!world.collides(movedHitbox.x, movedHitbox.y + dy, movedHitbox.w, movedHitbox.h, mode)) {
            this.y += dy;
        }
    }
}
