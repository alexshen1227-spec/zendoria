// js/items.js — open, data-driven item & inventory framework.
//
// Zendoria shipped without a general item system (weapons are unlocked via
// chests and live on the Player; there is no inventory/loot/consumable layer).
// This module adds that layer ADDITIVELY and self-contained:
//   * ITEM_DEFS    — data-driven item registry (add an entry = add an item)
//   * Inventory    — stackable slot inventory with capacity + change events
//   * ItemPickup   — a world entity (duck-typed like other props) for drops
//   * useItem()    — applies an item's effect to a {player, worldState} context
//   * drawItemIcon — PROCEDURAL placeholder icon (rarity-tinted, type glyph),
//                    so items render immediately with zero art assets and never
//                    crash on a missing texture. Real pixel-art icons can drop
//                    into assets/items/<id>.png later (see ITEM_PROMPTS.md).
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
// Procedural placeholder icon. Pixel-crisp; rarity-tinted body + a type glyph.
// Replace by dropping assets/items/<id>.png (32x32) and passing it as `image`.
// ---------------------------------------------------------------------------
export function drawItemIcon(ctx, def, x, y, size = 16, image = null) {
    if (!def) return;
    if (image) { ctx.drawImage(image, Math.round(x), Math.round(y), size, size); return; }
    const r = ITEM_RARITY[def.rarity] || ITEM_RARITY.common;
    const px = Math.round(x), py = Math.round(y), s = Math.round(size);
    ctx.save();
    // body
    ctx.fillStyle = r.edge;
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = r.color;
    ctx.fillRect(px + 1, py + 1, s - 2, s - 2);
    // type glyph (drawn in the edge color, centered)
    ctx.fillStyle = r.edge;
    const cx = px + s / 2, cy = py + s / 2;
    const u = s / 8; // glyph unit
    switch (def.type) {
        case 'consumable': // potion: neck + flask
            ctx.fillRect(Math.round(cx - u), Math.round(py + 1.5 * u), Math.round(2 * u), Math.round(u));
            ctx.fillRect(Math.round(cx - 1.8 * u), Math.round(cy - 0.2 * u), Math.round(3.6 * u), Math.round(3 * u));
            break;
        case 'material': // gem: diamond
            ctx.beginPath();
            ctx.moveTo(cx, cy - 2.4 * u); ctx.lineTo(cx + 2.2 * u, cy); ctx.lineTo(cx, cy + 2.4 * u); ctx.lineTo(cx - 2.2 * u, cy);
            ctx.closePath(); ctx.fill();
            break;
        case 'key': // key: ring + shaft
            ctx.beginPath(); ctx.arc(cx - u, cy - u, 1.6 * u, 0, Math.PI * 2); ctx.fill();
            ctx.fillRect(Math.round(cx - 0.3 * u), Math.round(cy - 0.3 * u), Math.round(2.6 * u), Math.round(u));
            ctx.fillRect(Math.round(cx + 1.6 * u), Math.round(cy + 0.5 * u), Math.round(u), Math.round(1.4 * u));
            break;
        case 'relic': // star
        default: {
            const spikes = 4;
            ctx.beginPath();
            for (let i = 0; i < spikes * 2; i++) {
                const rad = i % 2 === 0 ? 3 * u : 1.2 * u;
                const ang = (Math.PI / spikes) * i - Math.PI / 2;
                const fn = i === 0 ? 'moveTo' : 'lineTo';
                ctx[fn](cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
            }
            ctx.closePath(); ctx.fill();
            break;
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
