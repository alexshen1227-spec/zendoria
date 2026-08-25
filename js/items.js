// js/items.js — open, data-driven item & inventory framework.
//
// Zendoria shipped without a general item system (weapons are unlocked via
// chests and live on the Player; there is no inventory/loot/consumable layer).
// This module adds that layer ADDITIVELY and self-contained:
//   * ITEM_DEFS    — data-driven item registry (add an entry = add an item)
//   * Inventory    — stackable slot inventory with capacity + change events
//   * ItemPickup   — a world entity (duck-typed like other props) for drops
//   * useItem()    — applies an item's effect to a {player, worldState} context
//   * drawItemIcon — code-native pixel-art icons with a resilient fallback, so
//                    items render immediately with zero external art assets and
//                    never crash on a missing texture.
//
// No engine imports — unit-testable under Node, safe to import in-browser.

export const ITEM_RARITY = {
    common:    { label: 'COMMON',    color: '#b8c0c8', edge: '#6b7480' },
    uncommon:  { label: 'UNCOMMON',  color: '#6fcf6f', edge: '#2f7a32' },
    rare:      { label: 'RARE',      color: '#5aa9ff', edge: '#2b5fa8' },
    epic:      { label: 'EPIC',      color: '#c77dff', edge: '#7a3fb0' },
    legendary: { label: 'LEGENDARY', color: '#ffb347', edge: '#b06a1c' },
};

// item.type drives the procedural glyph + default behaviour.
// item.effect is a data descriptor applied by useItem(): any of
//   { heal:n }  { mana:n }  { gold:n }  { flag:'id' }  { counter:'id', add:n }
export const ITEM_DEFS = {
    // --- consumables ---
    foamBread:    { id: 'foamBread',    name: 'FOAM BREAD',     type: 'consumable', rarity: 'common',    stackable: true,  maxStack: 9, value: 3,  desc: 'A salty loaf from the isle. Restores 1 HP.',              effect: { heal: 1 } },
    tideHerb:     { id: 'tideHerb',     name: 'TIDE HERB',      type: 'consumable', rarity: 'uncommon',  stackable: true,  maxStack: 9, value: 10, desc: 'Bioluminescent leaf. Restores 2 HP.',                     effect: { heal: 2 } },
    emberDraught: { id: 'emberDraught', name: 'EMBER DRAUGHT',  type: 'consumable', rarity: 'uncommon',  stackable: true,  maxStack: 5, value: 14, desc: 'Warm aether tonic. Restores 3 mana.',                     effect: { mana: 3 } },
    goldPouch:    { id: 'goldPouch',    name: 'GOLD POUCH',     type: 'consumable', rarity: 'common',    stackable: true,  maxStack: 99,value: 0,  desc: 'A small purse. Yields 25 gold when opened.',              effect: { gold: 25 } },

    // --- materials (economy goods — feed merchant supply/demand, Task 10) ---
    saltCrystal:  { id: 'saltCrystal',  name: 'SALT CRYSTAL',   type: 'material',   rarity: 'common',    stackable: true,  maxStack: 99,value: 4,  desc: 'A shard of the salt flats. Traded by frontier merchants.' },
    rustScrap:    { id: 'rustScrap',    name: 'RUST SCRAP',     type: 'material',   rarity: 'common',    stackable: true,  maxStack: 99,value: 3,  desc: 'Corroded metal from old wrecks.' },
    driftPearl:   { id: 'driftPearl',   name: 'DRIFT PEARL',    type: 'material',   rarity: 'rare',      stackable: true,  maxStack: 50,value: 30, desc: 'A pearl that hums faintly. Prized in trade.' },
    amberChunk:   { id: 'amberChunk',   name: 'AMBER CHUNK',    type: 'material',   rarity: 'rare',      stackable: true,  maxStack: 50,value: 26, desc: 'Hardened sap holding a trapped spark.' },

    // --- key / relic items ---
    wardenSigil:  { id: 'wardenSigil',  name: 'WARDEN SIGIL',   type: 'key',        rarity: 'epic',      stackable: false, maxStack: 1, value: 0,  desc: 'A sigil of the Tidewarden. Opens sealed ways.',           effect: { flag: 'hasWardenSigil' } },
    echoFragment: { id: 'echoFragment', name: 'ECHO FRAGMENT',  type: 'relic',      rarity: 'legendary', stackable: false, maxStack: 1, value: 0,  desc: 'A fragment of the Rain of Echoes. It remembers you.',     effect: { flag: 'hasEchoFragment' } },
};

export function getItemDef(id) { return ITEM_DEFS[id] || null; }
export function allItemIds() { return Object.keys(ITEM_DEFS); }

// ---------------------------------------------------------------------------
// Inventory — stackable slots with capacity.
// ---------------------------------------------------------------------------
export class Inventory {
    constructor(capacity = 24) {
        this.capacity = capacity;
        /** @type {{id:string, qty:number}[]} */
        this.slots = [];
        this._listeners = new Set();
    }

    onChange(fn) { this._listeners.add(fn); return () => this._listeners.delete(fn); }
    _emit() { for (const fn of this._listeners) { try { fn(this); } catch (_) {} } }

    /** Add up to `qty` of `id`. Returns the number actually added (capacity/stack limited). */
    add(id, qty = 1) {
        const def = getItemDef(id);
        if (!def || qty <= 0) return 0;
        const maxStack = def.stackable ? (def.maxStack || 99) : 1;
        let remaining = Math.floor(qty);
        let added = 0;

        if (def.stackable) {
            for (const slot of this.slots) {
                if (slot.id !== id) continue;
                const room = maxStack - slot.qty;
                if (room <= 0) continue;
                const take = Math.min(room, remaining);
                slot.qty += take; remaining -= take; added += take;
                if (remaining <= 0) break;
            }
        }
        while (remaining > 0 && this.slots.length < this.capacity) {
            const take = Math.min(maxStack, remaining);
            this.slots.push({ id, qty: take });
            remaining -= take; added += take;
        }
        if (added > 0) this._emit();
        return added;
    }

    /** Remove up to `qty` of `id`. Returns the number actually removed. */
    remove(id, qty = 1) {
        let remaining = Math.floor(qty);
        let removed = 0;
        for (let i = this.slots.length - 1; i >= 0 && remaining > 0; i--) {
            const slot = this.slots[i];
            if (slot.id !== id) continue;
            const take = Math.min(slot.qty, remaining);
            slot.qty -= take; remaining -= take; removed += take;
            if (slot.qty <= 0) this.slots.splice(i, 1);
        }
        if (removed > 0) this._emit();
        return removed;
    }

    count(id) {
        let n = 0;
        for (const s of this.slots) if (s.id === id) n += s.qty;
        return n;
    }
    has(id, qty = 1) { return this.count(id) >= qty; }
    isFull() { return this.slots.length >= this.capacity; }
    totalItems() { return this.slots.reduce((a, s) => a + s.qty, 0); }
    /** Flat list with resolved defs for UI. */
    list() { return this.slots.map((s) => ({ ...s, def: getItemDef(s.id) })); }
    clear() { this.slots = []; this._emit(); }

    serialize() { return { capacity: this.capacity, slots: this.slots.map((s) => ({ id: s.id, qty: s.qty })) }; }
    restore(data) {
        if (!data || typeof data !== 'object') return;
        if (Number.isFinite(data.capacity)) this.capacity = data.capacity;
        if (Array.isArray(data.slots)) {
            // Drop any items no longer defined (defensive against content changes).
            this.slots = data.slots
                .filter((s) => s && getItemDef(s.id) && Number.isFinite(s.qty) && s.qty > 0)
                .map((s) => ({ id: s.id, qty: Math.floor(s.qty) }));
        }
        this._emit();
    }
}

// ---------------------------------------------------------------------------
// useItem — apply an item's effect to a context. Pure-ish: it mutates the
// supplied player/worldState but the rules live in the data (def.effect).
// Returns { consumed, message }. `consumed` items should be removed by caller.
// ---------------------------------------------------------------------------
export function useItem(idOrDef, ctx = {}) {
    const def = typeof idOrDef === 'string' ? getItemDef(idOrDef) : idOrDef;
    if (!def) return { consumed: false, message: 'NOTHING HAPPENS.' };
    const { player, worldState } = ctx;
    const eff = def.effect;
    if (!eff) return { consumed: false, message: `${def.name} CANNOT BE USED.` };

    let consumed = false;
    let message = '';
    if (typeof eff.heal === 'number' && player) {
        const before = player.health;
        player.health = Math.min(player.maxHealth, player.health + eff.heal);
        if (player.health > before) { consumed = true; message = `+${player.health - before} HP`; }
        else message = 'ALREADY AT FULL HEALTH.';
    }
    if (typeof eff.mana === 'number' && player && typeof player.mana === 'number') {
        const before = player.mana;
        player.mana = Math.min(player.maxMana, player.mana + eff.mana);
        if (player.mana > before) { consumed = true; message = `+${Math.round(player.mana - before)} MANA`; }
        else if (!message) message = 'MANA ALREADY FULL.';
    }
    if (typeof eff.gold === 'number' && worldState) {
        worldState.addGold(eff.gold); consumed = true; message = `+${eff.gold} GOLD`;
    }
    if (eff.flag && worldState) { worldState.setFlag(eff.flag, true); consumed = def.type !== 'key' && def.type !== 'relic'; message = message || 'A SIGIL GLOWS.'; }
    if (eff.counter && worldState) { worldState.addCounter(eff.counter, eff.add || 1); consumed = true; }

    return { consumed, message: message || `USED ${def.name}.` };
}

// ---------------------------------------------------------------------------
// Code-native item art. The 12x12 logical grid is deliberate: pickups are drawn
// at 12px in-world, while inventory/detail views scale the exact same pixels up.
// A shared ink color and sea-lit highlights keep the set cohesive without the
// old rarity-colored square backgrounds. External art can still be supplied via
// `image`, preserving the original drop-in asset API.
// ---------------------------------------------------------------------------
const ITEM_ICON_SPRITES = Object.freeze({
    foamBread: {
        palette: { i: '#26313a', c: '#9a573b', b: '#d89457', h: '#ffe0a0', f: '#dff7df' },
        pixels: [
            '............',
            '............',
            '....iiii....',
            '..iiccccii..',
            '.icbbbbbbci.',
            'icbbhbhbbbci',
            'icbbbbbbbbci',
            'icbffbfbbbci',
            '.icbbbbbbci.',
            '..iiccccii..',
            '............',
            '............',
        ],
    },
    tideHerb: {
        palette: { i: '#19323b', d: '#236b68', l: '#39aaa0', h: '#8cf5d2', g: '#d8fff0' },
        pixels: [
            '.....g......',
            '....ihi.....',
            '..iihhli....',
            '.idhhlli....',
            '..idlli.ihi.',
            '....iliihhdi',
            '.i..illlhdi.',
            'ihiiiilli...',
            'idhlili.....',
            '.idliili....',
            '..ii..ili...',
            '.......i....',
        ],
    },
    emberDraught: {
        palette: { i: '#242839', c: '#9ccbd0', w: '#e9ffff', o: '#b94d38', a: '#ef8b43', h: '#ffd96a', k: '#7c4a33' },
        pixels: [
            '....ikki....',
            '....ikki....',
            '...iccci....',
            '..icwwwcci..',
            '..iccoocci..',
            '.icoaaaacci.',
            '.icoahhacci.',
            '.icoaaaacci.',
            '..icooooci..',
            '...iiiii....',
            '............',
            '............',
        ],
    },
    goldPouch: {
        palette: { i: '#2c2931', d: '#704337', l: '#a96945', h: '#dc9a58', g: '#f5c64f', s: '#fff09a' },
        pixels: [
            '............',
            '...iillii...',
            '..ilidddli..',
            '...iillii...',
            '..iillllii..',
            '.ildllllldi.',
            '.idlhlllldi.',
            '.idlllllldi.',
            '..idddddi.gg',
            '...iiii..igi',
            '..........ii',
            '............',
        ],
    },
    saltCrystal: {
        palette: { i: '#243847', d: '#7395a3', l: '#acd0d2', h: '#ecfff1', b: '#79cbd0' },
        pixels: [
            '......i.....',
            '.....ihi....',
            '..i..ihli...',
            '.ihi.ilhli..',
            '.ili.ilhli..',
            '.illiidhli..',
            '..illldhli..',
            '..idlllhli..',
            '...idllli...',
            '..iiddllii..',
            '.iiiiiiiiii.',
            '............',
        ],
    },
    rustScrap: {
        palette: { i: '#292b31', d: '#6c3930', r: '#a94c32', o: '#dc743d', m: '#778087', h: '#b6bbb7' },
        pixels: [
            '............',
            '..ii.....ii.',
            '..imi...irdi',
            '..ihmiirrodi',
            '...immrordi.',
            '..iimmmrri..',
            '.imhimdmmi..',
            'imhmmiddmi..',
            '.immdiiimi..',
            '..iii...ii..',
            '............',
            '............',
        ],
    },
    driftPearl: {
        palette: { i: '#213340', d: '#648c9d', b: '#8fc9ca', p: '#b8b7dc', h: '#f1fff0', g: '#76e3dd' },
        pixels: [
            '....gg......',
            '..g....g....',
            '....iiii....',
            '...idbpi....',
            '..idbhhpi...',
            '..ibhhhhdi..',
            '..iphhhddi..',
            '...ipdddi...',
            '....iiii....',
            '.g........g.',
            '...gg..gg...',
            '............',
        ],
    },
    amberChunk: {
        palette: { i: '#352d35', d: '#9b4d2b', a: '#df7930', l: '#f3ad3f', h: '#ffe57c', s: '#fff4bd' },
        pixels: [
            '.....ii.....',
            '....ilai....',
            '...ilhhai...',
            '..ildsladi..',
            '.iilshlaadi.',
            '.idalhlladi.',
            '..iadlaadi..',
            '..idaaaddi..',
            '...idaadi...',
            '....iiii....',
            '............',
            '............',
        ],
    },
    wardenSigil: {
        palette: { i: '#23273a', v: '#68488e', p: '#a46bd0', t: '#48b9ad', h: '#a8f1db', s: '#c7b1dc' },
        pixels: [
            '....itti....',
            '..iivvvvii..',
            '.ivppssppvi.',
            '.ivsitttivi.',
            'ivpvitivpvi.',
            'ivptihtipvi.',
            'ivpittitpvi.',
            '.ivpitipvi..',
            '.ivptttpvi..',
            '..ivpppvi...',
            '...iivii....',
            '.....i......',
        ],
    },
    echoFragment: {
        palette: { i: '#2e3044', a: '#bd6b36', l: '#f3a947', w: '#fff2ae', c: '#a7f0e5', v: '#b49bdd' },
        pixels: [
            '..c.....c...',
            '.....ii.....',
            '.c..iwli....',
            '...iwvvli...',
            '...ilwcai...',
            '..ilwcaai...',
            '..iwcaaai.c.',
            '.ilcaaaai...',
            '.icaaaai....',
            '..iaaii..c..',
            'c..ii.......',
            '......c.....',
        ],
    },
});

// Future data-only items still get a readable, non-square tide-stone silhouette.
const FALLBACK_ICON = {
    pixels: [
        '............', '.....ii.....', '....icci....', '...icrrci...',
        '..icrrrrci..', '..irrrrrri..', '..irrrrrri..', '..icrrrrci..',
        '...icrrci...', '....icci....', '.....ii.....', '............',
    ],
};

export function drawItemIcon(ctx, def, x, y, size = 16, image = null) {
    if (!def) return;
    if (image) { ctx.drawImage(image, Math.round(x), Math.round(y), size, size); return; }
    const r = ITEM_RARITY[def.rarity] || ITEM_RARITY.common;
    const sprite = ITEM_ICON_SPRITES[def.id] || FALLBACK_ICON;
    const palette = sprite.palette || { i: '#26313a', c: r.edge, r: r.color };
    const px = Math.round(x), py = Math.round(y), s = Math.round(size);
    if (s <= 0) return;
    const grid = sprite.pixels.length;
    ctx.save();
    // Coalesce horizontal runs: still pixel-exact, with fewer canvas calls.
    for (let row = 0; row < grid; row++) {
        const line = sprite.pixels[row];
        for (let col = 0; col < line.length;) {
            const key = line[col];
            let end = col + 1;
            while (end < line.length && line[end] === key) end++;
            if (key !== '.') {
                const left = px + Math.floor(col * s / grid);
                const right = px + Math.floor(end * s / grid);
                const top = py + Math.floor(row * s / grid);
                const bottom = py + Math.floor((row + 1) * s / grid);
                if (right > left && bottom > top && palette[key]) {
                    ctx.fillStyle = palette[key];
                    ctx.fillRect(left, top, right - left, bottom - top);
                }
            }
            col = end;
        }
    }
    ctx.restore();
}

// ---------------------------------------------------------------------------
// ItemPickup — a droppable world entity. Follows the project's duck-typed prop
// interface (x, y, w, h, sortY, update(dt), draw(ctx), getCollider/InteractRect)
// so it can be added to the Game's entity arrays and y-sort draw path. Auto-
// collected when the player's center is within `pickupRadius`.
// ---------------------------------------------------------------------------
export class ItemPickup {
    constructor(id, x, y, qty = 1) {
        this.id = id;
        this.def = getItemDef(id);
        this.x = x; this.y = y;
        this.w = 12; this.h = 12;
        this.qty = qty;
        this.bob = Math.random() * Math.PI * 2; // visual only; cosmetic phase
        this.age = 0;
        this.collected = false;
        this.pickupRadius = 16;
        this.image = null; // optional loaded icon
    }
    get cx() { return this.x + this.w / 2; }
    get cy() { return this.y + this.h / 2; }
    get sortY() { return this.y + this.h; }

    update(dt) {
        this.age += dt;
        this.bob += dt * 3;
    }

    /** Returns true if collected this frame. */
    tryCollect(player, inventory) {
        if (this.collected || !player) return false;
        const dx = (player.cx ?? player.x) - this.cx;
        const dy = (player.cy ?? player.y) - this.cy;
        const reach = this.pickupRadius + (player.pickupRadius || 0);
        if (dx * dx + dy * dy <= reach * reach) {
            const added = inventory.add(this.id, this.qty);
            if (added > 0) { this.collected = true; return true; }
        }
        return false;
    }

    getCollider() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }
    getInteractRect() { return { x: this.x - 6, y: this.y - 6, w: this.w + 12, h: this.h + 12 }; }

    draw(ctx) {
        if (this.collected || !this.def) return;
        const bobY = Math.sin(this.bob) * 2;
        // shadow
        ctx.save();
        ctx.globalAlpha = 0.3;
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.ellipse(this.cx, this.y + this.h, this.w * 0.5, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        drawItemIcon(ctx, this.def, this.x, this.y - 4 + bobY, this.w, this.image);
    }
}

export default { ITEM_DEFS, ITEM_RARITY, Inventory, ItemPickup, useItem, getItemDef, allItemIds, drawItemIcon };
