// PERSONA: Genuine first-time player. Fresh save, no game knowledge.
// Follows ONLY what the game shows: objective text, the arrow, NPC dialogue.
// NO admin writes. Reads window.__zendoriaGame strictly for observation
// (player pos/hp, the arrow target the game itself draws, npc names).
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '../../../production/playtests/personas/2026-06-11-m1/first-timer');
fs.mkdirSync(OUT, { recursive: true });

const START = Date.now();
const HARD_STOP_MS = 8.5 * 60 * 1000;     // absolute kill
const PLAY_BUDGET_MS = 7.8 * 60 * 1000;   // stop initiating new actions
const elapsed = () => Date.now() - START;
const es = () => (elapsed() / 1000).toFixed(0);

const events = [];
const consoleErrors = [];
let shotIdx = 0;

function log(msg) {
    const line = `[${es()}s] ${msg}`;
    console.log(line);
    events.push(line);
}

function flushNotes() {
    fs.writeFileSync(path.join(OUT, 'notes.json'), JSON.stringify({
        finishedAt: new Date().toISOString(),
        elapsedSec: Number(es()),
        events, consoleErrors,
    }, null, 2));
}

// Hard-stop guard so we never hang.
const killer = setTimeout(() => {
    log('HARD STOP reached (8.5 min). Exiting.');
    flushNotes();
    process.exit(2);
}, HARD_STOP_MS);

const SHOT_CAP = 80;
async function shot(page, label) {
    if (shotIdx >= SHOT_CAP) { log(`screenshot SKIPPED (cap ${SHOT_CAP}): ${label}`); return null; }
    shotIdx++;
    const name = `${String(shotIdx).padStart(2, '0')}_${label}.png`;
    try {
        await page.screenshot({ path: path.join(OUT, name) });
        log(`screenshot ${name}`);
    } catch (e) {
        log(`screenshot FAILED ${name}: ${e.message}`);
    }
    return name;
}

// Read-only observation of game state. No mutation.
async function readState(page) {
    return page.evaluate(() => {
        const g = window.__zendoriaGame;
        if (!g) return null;
        const p = g.player || {};
        let arrow = null;
        try {
            const t = typeof g._currentObjectiveTarget === 'function' ? g._currentObjectiveTarget() : null;
            if (t) arrow = { x: t.x, y: t.y };
        } catch (e) { /* observation only */ }
        let objective = null;
        try { objective = typeof g._currentObjectiveText === 'function' ? g._currentObjectiveText() : null; } catch (e) {}
        return {
            started: !!g.started,
            cinematic: !!(g.cinematic && g.cinematic.active),
            paused: !!g.paused,
            dialog: !!g.dialog,
            dead: !!g.deathState,
            realm: g.currentRealmId || null,
            hp: p.health, maxHp: p.maxHealth,
            x: p.cx, y: p.cy,
            objective, arrow,
            loreReadout: g.activeLoreReadout ? (g.activeLoreReadout.title || true) : null,
            elara: g.elara ? { x: g.elara.x + (g.elara.w || 0) / 2, y: g.elara.y + (g.elara.h || 0) / 2 } : null,
            npcs: (g.npcs || []).slice(0, 24).map(n => ({
                name: n.name || null,
                x: (n.x || 0) + (n.w || 0) / 2,
                y: (n.y || 0) + (n.h || 0) / 2,
            })),
            enemies: (g.enemies || [])
                .filter(e => e && (typeof e.isAlive !== 'function' || e.isAlive()))
                .slice(0, 16)
                .map(e => ({ kind: e.kind || '?', x: e.cx ?? e.x, y: e.cy ?? e.y, hp: e.health })),
            stones: (g.loreStones || []).slice(0, 40).map(s => ({
                id: s.id || null, read: !!s.read,
                x: (s.x || 0) + (s.w || 0) / 2,
                y: (s.y || 0) + (s.h || 0) / 2,
            })),
        };
    });
}

async function hold(page, key, ms) {
    await page.keyboard.down(key);
    await page.waitForTimeout(ms);
    await page.keyboard.up(key);
}

async function handleDeathIfNeeded(page, s) {
    if (!s || !s.dead) return false;
    log(`DIED at (${Math.round(s.x)}, ${Math.round(s.y)}) hp=${s.hp} realm=${s.realm}`);
    await page.waitForTimeout(1800);
    await shot(page, 'death_screen');
    // Reload is pre-selected; Enter confirms.
    await page.keyboard.press('Enter');
    await page.waitForTimeout(900);
    await shot(page, 'death_reload_list');
    // 'Latest Autosave' should be at top of the checkpoint list.
    await page.keyboard.press('Enter');
    await page.waitForTimeout(2500);
    await shot(page, 'after_reload');
    return true;
}

async function advanceDialog(page, label, maxPresses = 14, shotsWanted = 2) {
    let shots = 0;
    for (let i = 0; i < maxPresses; i++) {
        const s = await readState(page);
        if (!s || !s.dialog) return i;
        if (shots < shotsWanted) { await shot(page, `${label}_page${i + 1}`); shots++; }
        await page.keyboard.press('Space');
        await page.waitForTimeout(550);
    }
    return maxPresses;
}

let firstCombatDone = false;
async function maybeFight(page, s) {
    if (firstCombatDone || !s || !s.enemies || !s.enemies.length) return;
    let nearest = null, nd = Infinity;
    for (const e of s.enemies) {
        const d = Math.hypot(e.x - s.x, e.y - s.y);
        if (d < nd) { nd = d; nearest = e; }
    }
    if (!nearest || nd > 85) return;
    firstCombatDone = true;
    log(`FIRST COMBAT: ${nearest.kind} at dist ${Math.round(nd)}, my hp=${s.hp}/${s.maxHp}`);
    await shot(page, `first_combat_${nearest.kind}_approach`);
    const fightEnd = Date.now() + 14000;
    while (Date.now() < fightEnd && elapsed() < PLAY_BUDGET_MS) {
        const cs = await readState(page);
        if (!cs) break;
        if (cs.dead) { await handleDeathIfNeeded(page, cs); return; }
        if (cs.hp !== undefined && cs.hp <= 1) {
            log('hp critical (<=1): dashing away from combat');
            await page.keyboard.press('Shift');
            await hold(page, 'KeyW', 500);
            break;
        }
        let en = null, ed = Infinity;
        for (const e of cs.enemies || []) {
            const d = Math.hypot(e.x - cs.x, e.y - cs.y);
            if (d < ed) { ed = d; en = e; }
        }
        if (!en || ed > 140) { log('enemy gone/dead — combat over'); break; }
        if (ed > 28) {
            const dx = en.x - cs.x, dy = en.y - cs.y;
            const key = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'KeyD' : 'KeyA') : (dy > 0 ? 'KeyS' : 'KeyW');
            await hold(page, key, 220);
        }
        await page.keyboard.press('Space');
        await page.waitForTimeout(180);
        await page.keyboard.press('Space');
        await page.waitForTimeout(250);
    }
    const after = await readState(page);
    if (after) log(`combat ended: hp ${after.hp}/${after.maxHp}, enemies near: ${(after.enemies || []).length}`);
    await shot(page, 'first_combat_after');
}

// Close the last few pixels and press E, retrying from different angles.
// NPC interaction needs hitbox overlap (much tighter than the walk radius).
// Returns 'dialog' | 'realm' | 'objective-changed' | 'lore' | 'failed'
async function approachAndInteract(page, getTarget, label) {
    const before = await readState(page);
    if (!before) return 'failed';
    const nudgeDirs = ['KeyS', 'KeyD', 'KeyA', 'KeyW', 'KeyS', 'KeyD'];
    let tries = 0;
    for (let i = 0; i < 18 && elapsed() < PLAY_BUDGET_MS; i++) {
        const s = await readState(page);
        if (!s) return 'failed';
        if (s.dialog) return 'dialog';
        if (s.dead) { await handleDeathIfNeeded(page, s); continue; }
        const t = getTarget(s);
        if (!t) return 'failed';
        const dx = t.x - s.x, dy = t.y - s.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 20) {
            const key = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'KeyD' : 'KeyA') : (dy > 0 ? 'KeyS' : 'KeyW');
            await hold(page, key, 160);
            continue;
        }
        await page.keyboard.press('KeyE');
        await page.waitForTimeout(750);
        const s2 = await readState(page);
        if (!s2) return 'failed';
        if (s2.dialog) return 'dialog';
        if (s2.realm !== before.realm) return 'realm';
        if (s2.loreReadout) return 'lore';
        if (s2.objective !== before.objective) return 'objective-changed';
        // Nudge to a different angle and retry.
        log(`interact try ${tries + 1} at ${label} (dist ${Math.round(dist)}) — no response, nudging`);
        await hold(page, nudgeDirs[tries % nudgeDirs.length], 170);
        tries++;
        if (tries >= 6) return 'failed';
    }
    return 'failed';
}

// Walk toward a world position using only movement keys.
// Returns 'arrived' | 'stuck' | 'timeout' | 'interrupted'
async function walkTo(page, getTarget, arriveRadius, label, maxMs) {
    const deadline = Date.now() + maxMs;
    let lastDist = Infinity, noProgress = 0, stuckEvents = 0;
    while (Date.now() < deadline && elapsed() < PLAY_BUDGET_MS) {
        const s = await readState(page);
        if (!s) return 'interrupted';
        if (s.dead) { await handleDeathIfNeeded(page, s); lastDist = Infinity; noProgress = 0; continue; }
        if (s.cinematic) { await page.keyboard.press('Space'); await page.waitForTimeout(400); continue; }
        if (s.dialog) {
            log(`dialog appeared while walking to ${label} — reading it`);
            await shot(page, `unexpected_dialog_${label}`);
            await advanceDialog(page, `walkdialog_${label}`, 10, 1);
            continue;
        }
        await maybeFight(page, s);
        const target = getTarget(s);
        if (!target) { log(`no target while walking to ${label}`); return 'interrupted'; }
        const dx = target.x - s.x, dy = target.y - s.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= arriveRadius) { log(`arrived at ${label} (dist ${Math.round(dist)})`); return 'arrived'; }
        if (dist > lastDist - 3) noProgress++; else noProgress = 0;
        lastDist = dist;
        if (noProgress >= 3) {
            stuckEvents++;
            log(`STUCK #${stuckEvents} heading to ${label} at (${Math.round(s.x)}, ${Math.round(s.y)}), target (${Math.round(target.x)}, ${Math.round(target.y)}), dist ${Math.round(dist)}`);
            await shot(page, `stuck${stuckEvents}_${label}`);
            // Try perpendicular axis, alternate direction each time.
            const horizDominant = Math.abs(dx) > Math.abs(dy);
            const perp = horizDominant
                ? (stuckEvents % 2 ? 'KeyS' : 'KeyW')
                : (stuckEvents % 2 ? 'KeyD' : 'KeyA');
            await hold(page, perp, 700);
            noProgress = 0; lastDist = Infinity;
            if (stuckEvents >= 8) { log(`giving up on ${label} after 8 stuck events`); return 'stuck'; }
            continue;
        }
        const key = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'KeyD' : 'KeyA') : (dy > 0 ? 'KeyS' : 'KeyW');
        await hold(page, key, 400);
    }
    return 'timeout';
}

async function run() {
    let browser;
    try {
        const lo = { headless: true };
        try { browser = await chromium.launch({ ...lo, channel: 'chrome' }); log('browser: chrome'); }
        catch (e) {
            try { browser = await chromium.launch({ ...lo, channel: 'msedge' }); log('browser: msedge'); }
            catch (e2) { browser = await chromium.launch(lo); log('browser: chromium'); }
        }
        const page = await browser.newPage();
        page.on('console', m => {
            if (m.type() === 'error') { consoleErrors.push(m.text()); log(`CONSOLE ERROR: ${m.text()}`); }
        });
        page.on('pageerror', err => { consoleErrors.push(`PAGEERROR: ${err.message}`); log(`PAGE ERROR: ${err.message}`); });
        await page.setViewportSize({ width: 820, height: 760 });

        log('navigating (fresh save)');
        await page.goto('http://127.0.0.1:8765/?dev=1&resetSave=1');
        await page.waitForTimeout(3500);
        await shot(page, 'title_screen');

        // New Game is pre-selected. Confirm with Space.
        log('pressing Space on title (New Game)');
        await page.keyboard.press('Space');
        await page.waitForTimeout(2000);
        await shot(page, 'after_newgame');

        // Watch the opening cinematic like a real first-timer: up to ~35s.
        let cinSeen = false;
        for (let i = 0; i < 12; i++) {
            const s = await readState(page);
            if (!s) { await page.waitForTimeout(1000); continue; }
            if (s.cinematic) {
                cinSeen = true;
                if (i === 1 || i === 6) await shot(page, `cinematic_${i}`);
                await page.waitForTimeout(3000);
            } else if (s.started) break;
            else await page.waitForTimeout(1000);
        }
        let s0 = await readState(page);
        if (s0 && s0.cinematic) {
            log('cinematic still running after ~35s — skipping with Space');
            await page.keyboard.press('Space');
            await page.waitForTimeout(1500);
        }
        if (cinSeen) log('opening cinematic observed');

        // Some intros end in a dialog — read it.
        s0 = await readState(page);
        if (s0 && s0.dialog) {
            await shot(page, 'intro_dialog');
            await advanceDialog(page, 'intro', 12, 2);
        }
        await page.waitForTimeout(800);
        s0 = await readState(page);
        if (!s0 || !s0.started) {
            log('game not started yet — pressing Space once more');
            await page.keyboard.press('Space');
            await page.waitForTimeout(2000);
            s0 = await readState(page);
        }
        await shot(page, 'first_control');
        if (s0) log(`in world: realm=${s0.realm} pos=(${Math.round(s0.x)}, ${Math.round(s0.y)}) hp=${s0.hp}/${s0.maxHp} objective="${s0.objective}" arrow=${s0.arrow ? `(${Math.round(s0.arrow.x)},${Math.round(s0.arrow.y)})` : 'none'}`);

        // GOAL 1: follow the arrow / objective to Elara. The game draws an
        // arrow at the objective target — that's what we follow.
        const elaraTarget = (s) => s.arrow || s.elara
            || (s.npcs || []).filter(n => (n.name || '').toLowerCase().includes('elara'))
                .map(n => ({ x: n.x, y: n.y }))[0] || null;
        const r1 = await walkTo(page, elaraTarget, 38, 'elara', 150000);
        await shot(page, `reached_elara_${r1}`);
        if (r1 === 'arrived') {
            const ir = await approachAndInteract(page, elaraTarget, 'elara');
            log(`Elara interact result: ${ir}`);
            if (ir === 'dialog') {
                await shot(page, 'elara_dialog_open');
                const pages = await advanceDialog(page, 'elara', 16, 3);
                log(`Elara dialog: ${pages} pages advanced`);
            } else {
                await shot(page, 'elara_interact_failed');
            }
        }
        const sAfterElara = await readState(page);
        if (sAfterElara) log(`after Elara: objective="${sAfterElara.objective}" arrow=${sAfterElara.arrow ? `(${Math.round(sAfterElara.arrow.x)},${Math.round(sAfterElara.arrow.y)})` : 'none'}`);
        await shot(page, 'after_elara_objective');

        // GOAL: open the pause menu once (curious new player checks the menu).
        log('opening pause menu');
        await page.keyboard.press('Escape');
        await page.waitForTimeout(700);
        await shot(page, 'pause_menu');
        await page.keyboard.press('Escape');
        await page.waitForTimeout(500);

        // GOAL: read one lore stone if one is reasonably nearby (a glowing
        // stone a wandering player would notice).
        const sStones = await readState(page);
        if (sStones && sStones.stones && sStones.stones.length) {
            let best = null, bd = Infinity;
            for (const st of sStones.stones) {
                if (st.read) continue;
                const d = Math.hypot(st.x - sStones.x, st.y - sStones.y);
                if (d < bd) { bd = d; best = st; }
            }
            if (best && bd < 900) {
                log(`heading to nearest lore stone ${best.id} (dist ${Math.round(bd)})`);
                const rs = await walkTo(page, () => ({ x: best.x, y: best.y }), 24, 'lorestone', 90000);
                if (rs === 'arrived') {
                    for (let attempt = 0; attempt < 4; attempt++) {
                        await page.keyboard.press('KeyE');
                        await page.waitForTimeout(600);
                        const lr = await readState(page);
                        if (lr && lr.loreReadout) {
                            log(`lore stone read: "${lr.loreReadout}"`);
                            await shot(page, 'lore_stone_readout');
                            await page.waitForTimeout(2500);
                            break;
                        }
                        const nudges = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
                        await hold(page, nudges[attempt], 140);
                        if (attempt === 3) { log('could not trigger lore stone readout after 4 tries'); await shot(page, 'lore_stone_no_readout'); }
                    }
                } else {
                    await shot(page, `lorestone_${rs}`);
                }
            } else {
                log('no unread lore stone within 900px — skipping detour');
            }
        }

        // GOAL: keep following the objective (arrow) until time runs out.
        // No-progress breaker: if the objective text never changes across
        // several arrive+interact cycles, that's a finding — stop banging
        // on it and explore instead of flooding screenshots.
        let lastObjective = null;
        let objectiveFails = 0;
        while (elapsed() < PLAY_BUDGET_MS) {
            const s = await readState(page);
            if (!s) break;
            if (s.dead) { await handleDeathIfNeeded(page, s); continue; }
            if (s.objective !== lastObjective) { objectiveFails = 0; lastObjective = s.objective; }
            log(`following objective: "${s.objective}" arrow=${s.arrow ? `(${Math.round(s.arrow.x)},${Math.round(s.arrow.y)})` : 'none'} realm=${s.realm}`);
            if (s.arrow) {
                const realmBefore = s.realm;
                const r = await walkTo(page, (st) => st.arrow, 38, 'objective', 130000);
                if (r === 'arrived') {
                    const ir = await approachAndInteract(page, (st) => st.arrow, 'objective');
                    log(`objective interact result: ${ir}`);
                    if (ir === 'dialog') {
                        await shot(page, 'objective_dialog');
                        await advanceDialog(page, 'objective', 12, 2);
                    }
                    const s2 = await readState(page);
                    if (s2 && s2.realm !== realmBefore) {
                        log(`realm changed: ${realmBefore} -> ${s2.realm}`);
                        await page.waitForTimeout(1500);
                        await shot(page, `entered_${s2.realm}`);
                    }
                    if (s2 && s2.objective === lastObjective) {
                        objectiveFails++;
                        log(`objective unchanged after interact (fail ${objectiveFails}/3)`);
                        if (objectiveFails === 1) await shot(page, 'objective_no_progress');
                        if (objectiveFails >= 3) {
                            log(`FINDING: objective "${lastObjective}" did not progress after 3 arrive+interact cycles — switching to free exploration`);
                            await shot(page, 'objective_blocked_giving_up');
                            break;
                        }
                    } else {
                        await shot(page, 'objective_progressed');
                    }
                } else {
                    await shot(page, `objective_${r}`);
                    if (r === 'stuck') {
                        log('objective walk fully stuck — wandering briefly then retrying');
                        await hold(page, 'KeyA', 800);
                        await hold(page, 'KeyW', 800);
                        objectiveFails++;
                        if (objectiveFails >= 3) {
                            log('FINDING: repeatedly stuck en route to objective — switching to free exploration');
                            break;
                        }
                    }
                }
            } else {
                // No arrow: explore a little, looking for whatever the
                // objective text suggests.
                log('no arrow — exploring');
                await hold(page, 'KeyD', 900);
                await hold(page, 'KeyW', 900);
                await shot(page, 'exploring');
                await page.waitForTimeout(400);
            }
        }

        // Free exploration for any remaining time: wander, fight if
        // approached, screenshot once a minute.
        let lastWanderShot = 0;
        const wanderKeys = ['KeyD', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyS'];
        let wi = 0;
        while (elapsed() < PLAY_BUDGET_MS) {
            const s = await readState(page);
            if (!s) break;
            if (s.dead) { await handleDeathIfNeeded(page, s); continue; }
            if (s.dialog) { await advanceDialog(page, 'wander', 10, 1); continue; }
            await maybeFight(page, s);
            await hold(page, wanderKeys[wi++ % wanderKeys.length], 700);
            if (elapsed() - lastWanderShot > 60000) {
                lastWanderShot = elapsed();
                await shot(page, 'wandering');
                log(`wandering: pos=(${Math.round(s.x)}, ${Math.round(s.y)}) hp=${s.hp}/${s.maxHp} objective="${s.objective}"`);
            }
        }

        const sEnd = await readState(page);
        if (sEnd) log(`SESSION END: realm=${sEnd.realm} pos=(${Math.round(sEnd.x)}, ${Math.round(sEnd.y)}) hp=${sEnd.hp}/${sEnd.maxHp} objective="${sEnd.objective}"`);
        await shot(page, 'session_end');
        log(`console errors total: ${consoleErrors.length}`);
    } catch (err) {
        log(`SCRIPT ERROR: ${err.message}\n${err.stack}`);
    } finally {
        flushNotes();
        if (browser) await browser.close().catch(() => {});
        clearTimeout(killer);
        log('done');
        process.exit(0);
    }
}

run();
