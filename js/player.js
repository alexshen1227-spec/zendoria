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

function directionToAngle(direction) {
    switch (direction) {
        case DIR.LEFT: return Math.PI;
        case DIR.UP: return -Math.PI / 2;
        case DIR.DOWN: return Math.PI / 2;
        default: return 0;
    }
}

function directionToVector(direction) {
    switch (direction) {
        case DIR.LEFT: return { x: -1, y: 0 };
        case DIR.UP: return { x: 0, y: -1 };
        case DIR.DOWN: return { x: 0, y: 1 };
        default: return { x: 1, y: 0 };
    }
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
            [DIR.LEFT]: { x: -18, y: 12, w: 28, h: 18 },
            [DIR.UP]: { x: 7, y: -16, w: 18, h: 28 },
            [DIR.DOWN]: { x: 7, y: 18, w: 18, h: 26 },
            [DIR.RIGHT]: { x: 16, y: 12, w: 30, h: 18 },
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
            [DIR.LEFT]: { x: -30, y: 15, w: 40, h: 12 },
            [DIR.UP]: { x: 11, y: -28, w: 10, h: 40 },
            [DIR.DOWN]: { x: 11, y: 22, w: 10, h: 40 },
            [DIR.RIGHT]: { x: 22, y: 15, w: 40, h: 12 },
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
            [DIR.LEFT]: { x: -24, y: 8, w: 34, h: 28 },
            [DIR.UP]: { x: 3, y: -22, w: 26, h: 34 },
            [DIR.DOWN]: { x: 2, y: 18, w: 28, h: 34 },
            [DIR.RIGHT]: { x: 20, y: 8, w: 34, h: 28 },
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
            [DIR.LEFT]: { x: -16, y: 11, w: 26, h: 19 },
            [DIR.UP]: { x: 7, y: -14, w: 18, h: 26 },
            [DIR.DOWN]: { x: 7, y: 18, w: 18, h: 24 },
            [DIR.RIGHT]: { x: 18, y: 11, w: 26, h: 19 },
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
                this.walkFrame = 1 + (Math.floor(this.walkTimer) % 4);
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
                const angle = directionToAngle(this.attackDirection);
                const offset = this._slashOffset();
                this.slashTrail.push({
                    x: this.x + offset.x,
                    y: this.y + offset.y,
                    angle,
                    alpha: 0.65,
                    progress,
                    weaponId: this.currentWeaponId,
                });
            }
            this.attackTimer = Math.max(0, this.attackTimer - dt);
            if (this.attackTimer <= 0) {
                this.attackVictims.clear();
            }
        }

        for (let i = this.echoTrail.length - 1; i >= 0; i--) {
            this.echoTrail[i].alpha -= dt * 0.65;
            if (this.echoTrail[i].alpha <= 0) this.echoTrail.splice(i, 1);
        }

        if (this.slashTrail) {
            for (let i = this.slashTrail.length - 1; i >= 0; i--) {
                this.slashTrail[i].alpha -= dt * 3.5;
                if (this.slashTrail[i].alpha <= 0) this.slashTrail.splice(i, 1);
            }
        }
    }

    draw(ctx, nightFactor = 0) {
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
                originX: this.w / 2,
                originY: this.h / 2,
            });
            // Dash echoes: stamp an additive cyan overlay for motion streak.
            if (echo.alpha > 0.3) {
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                ctx.globalAlpha = echo.alpha * 0.6;
                this.playerSheet.drawFrame(ctx, frame.col, frame.row, echo.x, echo.y, {
                    flipX: echo.facingLeft,
                    originX: this.w / 2,
                    originY: this.h / 2,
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
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = grad;
            ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
            ctx.restore();

            // Looksmaxx (Agent 3, R12): firefly motes orbit the player at
            // deep night (factor > 0.45). Two motes on independent phases,
            // additive cyan dot + occasional 1px white core flicker.
            if (nightFactor > 0.45) {
                const now = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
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

        if (this.slashTrail && this.slashTrail.length > 0) {
            // Looksmaxx (Agent 3, R12): slash trail now draws THREE layered
            // arcs per trail entry — outer wide soft glow + mid bright arc +
            // inner white-hot core — for a much richer afterimage. Each
            // arc lines up so the trail reads as a glowing crescent rather
            // than a single thin curve.
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (const t of this.slashTrail) {
                const radius = 16 + t.progress * 16;
                const baseAngle = t.angle - Math.PI / 2;
                const startAngle = baseAngle - Math.PI * 0.42;
                const endAngle = baseAngle + Math.PI * 0.42;

                let outerColor, midColor, coreColor;
                const normWeapon = t.weaponId;
                if (normWeapon === 'amberwakeSpear') {
                    outerColor = `rgba(255, 130, 30, ${t.alpha * 0.32})`;
                    midColor = `rgba(255, 180, 70, ${t.alpha * 0.85})`;
                    coreColor = `rgba(255, 240, 200, ${t.alpha * 0.95})`;
                } else if (normWeapon === 'voidGreatsword') {
                    outerColor = `rgba(120, 30, 200, ${t.alpha * 0.32})`;
                    midColor = `rgba(180, 80, 255, ${t.alpha * 0.8})`;
                    coreColor = `rgba(230, 180, 255, ${t.alpha * 0.95})`;
                } else if (normWeapon === 'echoShardfang') {
                    outerColor = `rgba(40, 200, 160, ${t.alpha * 0.32})`;
                    midColor = `rgba(100, 255, 220, ${t.alpha * 0.85})`;
                    coreColor = `rgba(220, 255, 240, ${t.alpha * 0.95})`;
                } else { // shardfang
                    outerColor = `rgba(40, 140, 220, ${t.alpha * 0.32})`;
                    midColor = `rgba(120, 200, 255, ${t.alpha * 0.85})`;
                    coreColor = `rgba(220, 240, 255, ${t.alpha * 0.95})`;
                }

                const baseWidth = normWeapon === 'voidGreatsword' ? 4 : 2;

                // Outer soft glow (widest, dimmest).
                ctx.strokeStyle = outerColor;
                ctx.lineWidth = baseWidth + 4;
                ctx.beginPath();
                ctx.arc(t.x, t.y, radius, startAngle, endAngle);
                ctx.stroke();

                // Mid colored arc.
                ctx.strokeStyle = midColor;
                ctx.lineWidth = baseWidth + 1.5;
                ctx.beginPath();
                ctx.arc(t.x, t.y, radius, startAngle + 0.04, endAngle - 0.04);
                ctx.stroke();

                // Core white-hot tip.
                ctx.strokeStyle = coreColor;
                ctx.lineWidth = Math.max(1, baseWidth - 0.5);
                ctx.beginPath();
                ctx.arc(t.x, t.y, radius, startAngle + 0.10, endAngle - 0.10);
                ctx.stroke();
            }
            ctx.restore();
        }

        const bodyFrame = this._currentFrame();
        const blinkOff = this.invulnTimer > 0 && Math.floor(this.invulnTimer * 18) % 2 === 0;

        // Looksmaxx (Agent 3, R12): subtle walk-bob. Player rises ~1px every
        // half walk-cycle and the shadow scales counter to it — sells the
        // weight of each step without breaking the pixel grid (rounded
        // before final draw). Skipped during attack / dash since those have
        // their own anims.
        let bobY = 0;
        let shadowScale = 1;
        if (this.moving && this.attackTimer <= 0 && (this.dashTimer == null || this.dashTimer <= 0)) {
            const bobPhase = Math.sin(this.walkTimer * Math.PI * 2);
            bobY = -Math.round(Math.max(0, bobPhase) * 1.3);
            // Shadow grows slightly when sprite is "down" (heel struck),
            // shrinks when sprite is up (mid-stride). Reads as ground contact.
            shadowScale = 1 + 0.10 * bobPhase;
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

        // Shadow — width modulated by walk-bob for ground-contact feel.
        const baseShadowW = 16;
        const shadowW = Math.max(8, Math.round(baseShadowW * shadowScale));
        const shadowOff = Math.round((baseShadowW - shadowW) / 2);
        ctx.fillStyle = `rgba(0, 0, 0, ${0.24 + (shadowScale - 1) * 0.6})`;
        ctx.fillRect(Math.round(this.x + 8 + shadowOff), Math.round(this.y + 33), shadowW, 4);

        const weapon = this.currentWeapon();
        const drawsSlash = weapon.drawSlash !== false;
        if (drawsSlash && this.attackTimer > 0 && this.attackDirection === DIR.UP) {
            this._drawSlash(ctx);
        }

        if (!blinkOff) {
            this.playerSheet.drawFrame(ctx, bodyFrame.col, bodyFrame.row, this.x, this.y + bobY, {
                originX: this.w / 2,
                originY: this.h / 2,
            });
        }

        if (drawsSlash && this.attackTimer > 0 && this.attackDirection !== DIR.UP) {
            this._drawSlash(ctx);
        }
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
        if (progress < 0.18 || progress > 0.72) return null;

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
        const frame = Math.min(3, Math.floor(progress * 4));
        const angle = directionToAngle(this.attackDirection);
        const offset = this._slashOffset();

        this.slashSheet.drawFrame(
            ctx,
            frame,
            0,
            this.x + offset.x - 24,
            this.y + offset.y - 24,
            {
                alpha: 0.92,
                rotation: angle,
                originX: 24,
                originY: 24,
            },
        );
    }

    _slashOffset() {
        switch (this.attackDirection) {
            case DIR.LEFT:
                return { x: 8, y: 19 };
            case DIR.UP:
                return { x: 17, y: 10 };
            case DIR.DOWN:
                return { x: 16, y: 28 };
            default:
                return { x: 24, y: 19 };
        }
    }

    _currentFrame() {
        const row = this.attackTimer > 0 ? this.attackDirection : this.direction;
        const col = this.attackTimer > 0 ? 4 : (this.moving ? this.walkFrame : 0);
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
