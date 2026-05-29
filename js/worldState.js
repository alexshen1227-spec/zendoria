// js/worldState.js — central world-state flag/counter/quest manager + dialogue
// variable substitution.
//
// WHY: Zendoria's story progress currently lives as ~30 loose boolean fields on
// the Game instance (hasMap, hasBoat, tidewardenEcho, hasReachedCanyons, …) plus
// a few counter maps. That works but there is no single place to (a) query state
// for conditional content, (b) parse {tokens} like {playerName}/{gold} into
// dialogue, or (c) author data-driven conditional dialogue nodes. WorldState is
// an ADDITIVE layer providing exactly that. It does NOT replace the existing
// flags — Game can mirror whichever flags it wants into here, and new content can
// be authored against this clean API.
//
// Zero engine dependencies — safe to unit-test under Node and import in-browser.

/**
 * @typedef {Object} DialogueNode
 * @property {*} [when]   Optional condition (see evalCondition grammar). Omit = always.
 * @property {string[]} [lines]  Dialogue lines (preferred).
 * @property {string} [body]     Single body string (alternative to lines).
 * @property {string} [id]       Optional node id for debugging.
 */

export class WorldState {
    constructor(initial = {}) {
        /** @type {Object<string, boolean>} story/world booleans */
        this.flags = {};
        /** @type {Object<string, number>} counters (kills, gold, lore read, …) */
        this.counters = {};
        /** @type {Object<string, string>} string vars for substitution (playerName, …) */
        this.vars = {};
        /** @type {Object<string, {state: string, data?: object}>} quest registry */
        this.quests = {};
        /** @type {Set<Function>} change listeners (id, value) => void */
        this._listeners = new Set();

        // Canonical defaults. playerName has no in-game entry screen yet, so it
        // defaults to the lore-neutral "WANDERER" (UI is all-caps). gold is a
        // counter seeded at 0, ready for the town economy (overhaul Task 10).
        this.vars.playerName = 'WANDERER';
        this.counters.gold = 0;

        if (initial.flags) Object.assign(this.flags, initial.flags);
        if (initial.counters) Object.assign(this.counters, initial.counters);
        if (initial.vars) Object.assign(this.vars, initial.vars);
        if (initial.quests) Object.assign(this.quests, initial.quests);
    }

    // ---- listeners (optional; lets reactive systems respond to state) ----
    onChange(fn) { this._listeners.add(fn); return () => this._listeners.delete(fn); }
    _emit(key, value) { for (const fn of this._listeners) { try { fn(key, value); } catch (_) {} } }

    // ---- flags ----
    setFlag(id, value = true) {
        const v = !!value;
        if (this.flags[id] === v) return v;
        this.flags[id] = v;
        this._emit(`flag:${id}`, v);
        return v;
    }
    clearFlag(id) { this.setFlag(id, false); }
    getFlag(id) { return !!this.flags[id]; }
    hasFlag(id) { return !!this.flags[id]; }

    // ---- counters ----
    setCounter(id, n) {
        const v = Number(n) || 0;
        this.counters[id] = v;
        this._emit(`counter:${id}`, v);
        return v;
    }
    addCounter(id, delta = 1) {
        return this.setCounter(id, (this.counters[id] || 0) + (Number(delta) || 0));
    }
    getCounter(id) { return this.counters[id] || 0; }

    // Convenience for the most common counter — currency.
    get gold() { return this.getCounter('gold'); }
    addGold(n) { return this.addCounter('gold', n); }
    spendGold(n) {
        const cost = Number(n) || 0;
        if (this.getCounter('gold') < cost) return false;
        this.addCounter('gold', -cost);
        return true;
    }

    // ---- vars (strings) ----
    setVar(id, str) { this.vars[id] = String(str); this._emit(`var:${id}`, this.vars[id]); return this.vars[id]; }
    getVar(id) { return this.vars[id]; }

    // ---- quests ----
    defineQuest(id, data = {}) {
        if (!this.quests[id]) this.quests[id] = { state: 'inactive', data: {} };
        Object.assign(this.quests[id].data, data);
        return this.quests[id];
    }
    startQuest(id) { this.defineQuest(id); this.quests[id].state = 'active'; this._emit(`quest:${id}`, 'active'); }
    completeQuest(id) { this.defineQuest(id); this.quests[id].state = 'complete'; this._emit(`quest:${id}`, 'complete'); }
    questState(id) { return this.quests[id] ? this.quests[id].state : 'inactive'; }
    isQuestActive(id) { return this.questState(id) === 'active'; }
    isQuestComplete(id) { return this.questState(id) === 'complete'; }

    // ---- condition evaluation ----
    // Grammar (all optional, composable):
    //   true / undefined          -> always passes
    //   { flag: 'x' }             -> flag x is set
    //   { notFlag: 'x' }          -> flag x is NOT set
    //   { counter: 'x', gte: n }  -> counter x >= n (also lte / eq / gt / lt)
    //   { quest: 'id', is: 'active'|'complete'|'inactive' }
    //   { all: [c, …] }           -> every sub-condition passes
    //   { any: [c, …] }           -> at least one passes
    //   { not: c }                -> negation
    //   (function)                -> called with (this) -> boolean
    evalCondition(cond) {
        if (cond == null || cond === true) return true;
        if (cond === false) return false;
        if (typeof cond === 'function') return !!cond(this);
        if (Array.isArray(cond)) return cond.every((c) => this.evalCondition(c)); // array = AND

        if ('all' in cond) return cond.all.every((c) => this.evalCondition(c));
        if ('any' in cond) return cond.any.some((c) => this.evalCondition(c));
        if ('not' in cond) return !this.evalCondition(cond.not);

        if ('flag' in cond) { if (!this.getFlag(cond.flag)) return false; }
        if ('notFlag' in cond) { if (this.getFlag(cond.notFlag)) return false; }
        if ('quest' in cond) { if (this.questState(cond.quest) !== (cond.is || 'complete')) return false; }
        if ('counter' in cond) {
            const v = this.getCounter(cond.counter);
            if ('gte' in cond && !(v >= cond.gte)) return false;
            if ('lte' in cond && !(v <= cond.lte)) return false;
            if ('gt' in cond && !(v > cond.gt)) return false;
            if ('lt' in cond && !(v < cond.lt)) return false;
            if ('eq' in cond && !(v === cond.eq)) return false;
        }
        return true;
    }

    /**
     * Pick the first dialogue node whose `when` condition passes. Lets content be
     * authored as ordered conditional nodes instead of hard-coded if/else chains.
     * @param {DialogueNode[]} nodes
     * @returns {DialogueNode|null}
     */
    selectDialogueNode(nodes) {
        if (!Array.isArray(nodes)) return null;
        for (const node of nodes) {
            if (this.evalCondition(node.when)) return node;
        }
        return null;
    }

    // ---- token substitution ----
    // Returns the flat token map used for {placeholder} substitution. Vars first,
    // then counters (so a counter named the same as a var would win — avoid that).
    getTokens(extra = {}) {
        return { ...this.vars, ...this.counters, ...extra };
    }

    /**
     * Replace {token} placeholders in `template` from vars + counters + `extra`.
     * UNKNOWN tokens are left intact — so this never corrupts placeholders owned
     * by other systems (e.g. the game's {cooldown}/{progress}).
     */
    format(template, extra = {}) {
        const tokens = this.getTokens(extra);
        return String(template == null ? '' : template).replace(/\{(\w+)\}/g, (match, key) => (
            Object.prototype.hasOwnProperty.call(tokens, key) ? String(tokens[key]) : match
        ));
    }

    // ---- save integration ----
    serialize() {
        return {
            flags: { ...this.flags },
            counters: { ...this.counters },
            vars: { ...this.vars },
            quests: JSON.parse(JSON.stringify(this.quests)),
        };
    }
    restore(data) {
        if (!data || typeof data !== 'object') return;
        if (data.flags) Object.assign(this.flags, data.flags);
        if (data.counters) Object.assign(this.counters, data.counters);
        if (data.vars) Object.assign(this.vars, data.vars);
        if (data.quests) Object.assign(this.quests, data.quests);
    }
}

export default WorldState;
