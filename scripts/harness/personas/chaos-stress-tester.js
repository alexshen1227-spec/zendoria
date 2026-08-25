// CHAOS STRESS TESTER persona v2 — tries to break Zendoria with hostile input.
// v1 lesson: the Esc in the opening mash opened the PAUSE menu OVER the opening
// cinematic, freezing it; every later scenario then silently no-op'd because
// _update() early-returns while cinematic.active. v2 verifies the cinematic is
// done before running gameplay scenarios.
// Server must already be running at http://127.0.0.1:8765 (NOT spawned here).
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');

const OUT_DIR = path.join(__dirname, '../../../production/playtests/personas/2026-06-11-m1/chaos-stress-tester');
fs.mkdirSync(OUT_DIR, { recursive: true });

const TIMEBOX_MS = 7.5 * 60 * 1000;
const killer = setTimeout(() => {
    console.error('TIMEBOX HIT — force exiting');
    try { fs.writeFileSync(path.join(OUT_DIR, 'TIMEBOX_HIT.txt'), new Date().toISOString()); } catch (e) {}
    process.exit(2);
}, TIMEBOX_MS);
killer.unref && killer.unref();

const log = [];
const consoleErrors = [];
let currentScenario = 'startup';
let shotIndex = 20; // continue numbering after v1's screenshots

function note(msg, extra) {
    log.push({ scenario: currentScenario, t: new Date().toISOString(), msg, extra: extra || null });
    console.log(`[${currentScenario}] ${msg}` + (extra ? ' ' + JSON.stringify(extra) : ''));
}

async function shot(page, label) {
    shotIndex += 1;
    const file = `${String(shotIndex).padStart(2, '0')}_${label}.png`;
    try {
        await page.screenshot({ path: path.join(OUT_DIR, file) });
        note(`screenshot ${file}`);
    } catch (e) { note(`screenshot FAILED ${file}: ${e.message}`); }
    return file;
}

async function snap(page) {
    try {
        return await page.evaluate(() => {
            const g = window.__zendoriaGame;
            const pauseEl = document.getElementById('pause-overlay');
            const deathEl = document.getElementById('death-overlay');
            const dialogEl = document.getElementById('dialog-overlay');
            const visOverlays = Array.from(document.querySelectorAll('.overlay:not(.hidden), .pause-overlay:not(.hidden), .death-overlay:not(.hidden), .dialog-overlay:not(.hidden)'))
                .map(e => e.id || e.className.split(' ')[0]);
            if (!g) return { noGame: true, visOverlays };
            return {
                started: !!g.started,
                cine: !!(g.cinematic && g.cinematic.active),
                paused: !!g.paused,
                dialog: !!g.dialog,
                reward: !!g.rewardPopup,
                skillTreeOpen: !!g.skillTreeOpen,
                worldMapOpen: !!g.worldMapOpen,
                death: g.deathState ? { phase: g.deathState.phase, sel: g.deathState.selection, list: !!g.deathState.showReloadList } : null,
                realmFade: g.realmFade ? { phase: g.realmFade.phase } : null,
                realm: g.currentRealmId,
                hp: g.player ? g.player.health : null,
                maxHp: g.player ? g.player.maxHealth : null,
                x: g.player ? Math.round(g.player.x) : null,
                y: g.player ? Math.round(g.player.y) : null,
                posFinite: g.player ? (Number.isFinite(g.player.x) && Number.isFinite(g.player.y)) : null,
                switchCount: g.__switchCount || 0,
                visOverlays,
                pauseDisplay: pauseEl ? getComputedStyle(pauseEl).display : 'missing',
                deathDisplay: deathEl ? getComputedStyle(deathEl).display : 'missing',
                saveKey: !!localStorage.getItem('zendoria-save-v1'),
            };
        });
    } catch (e) { return { snapError: e.message }; }
}

async function mash(page, keys, durationMs) {
    const end = Date.now() + durationMs;
    let cycles = 0;
    while (Date.now() < end) {
        for (const k of keys) { try { await page.keyboard.down(k); } catch (e) {} }
        for (const k of keys) { try { await page.keyboard.up(k); } catch (e) {} }
        cycles++;
    }
    note(`mashed [${keys.join('+')}] for ${durationMs}ms (${cycles} cycles)`);
}

async function spamKey(page, key, times, gapMs) {
    for (let i = 0; i < times; i++) {
        await page.keyboard.press(key);
        if (gapMs) await page.waitForTimeout(gapMs);
    }
    note(`spammed ${key} x${times}`);
}

async function warpTo(page, tx, ty) {
    await page.evaluate(({ x, y }) => {
        const g = window.__zendoriaGame;
        if (g && g.player) {
            g.player.x = x; g.player.y = y;
            g.player.cx = x + 16; g.player.cy = y + 20;
            if (g._refreshEntityColliders) g._refreshEntityColliders();
        }
    }, { x: tx, y: ty });
    await page.waitForTimeout(250);
}

async function waitFor(page, fnSrc, timeoutMs) {
    const end = Date.now() + timeoutMs;
    while (Date.now() < end) {
        const ok = await page.evaluate(fnSrc).catch(() => false);
        if (ok) return true;
        await page.waitForTimeout(150);
    }
    return false;
}

async function moveProbe(page) {
    const before = await snap(page);
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(500);
    await page.keyboard.up('KeyD');
    const after = await snap(page);
    const moved = before.x !== null && after.x !== null
        && (Math.abs(after.x - before.x) > 2 || Math.abs(after.y - before.y) > 2);
    note(`move probe: ${before.x},${before.y} -> ${after.x},${after.y} moved=${moved}`);
    return moved;
}

// Press Space until the opening cinematic is fully over (or give up).
async function finishCinematic(page) {
    for (let i = 0; i < 30; i++) {
        const s = await snap(page);
        if (s.started && !s.cine) return true;
        await page.keyboard.press('Space');
        await page.waitForTimeout(350);
    }
    return !(await snap(page)).cine;
}

// Unwind any open UI state back to plain gameplay.
async function unwindAll(page) {
    for (let i = 0; i < 10; i++) {
        const s = await snap(page);
        if (s.cine) { await page.keyboard.press('Space'); await page.waitForTimeout(300); continue; }
        if (s.dialog || s.reward) { await page.keyboard.press('Space'); await page.waitForTimeout(300); continue; }
        if (s.skillTreeOpen) { await page.keyboard.press('KeyK'); await page.waitForTimeout(250); continue; }
        if (s.worldMapOpen) { await page.keyboard.press('KeyM'); await page.waitForTimeout(250); continue; }
        if (s.paused) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); continue; }
        return s;
    }
    return await snap(page);
}

// Drive the death screen to a Latest-Autosave reload and back to gameplay.
async function reloadFromDeath(page) {
    await page.waitForTimeout(2800); // DEATH_FADE_DURATION 2.4s -> idle
    const sel = await page.evaluate(() => window.__zendoriaGame.deathState ? window.__zendoriaGame.deathState.selection : -1);
    if (sel === 0) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(250); }
    await page.keyboard.press('Space'); // open reload list
    await page.waitForTimeout(450);
    await page.evaluate(() => { const d = window.__zendoriaGame.deathState; if (d) d.reloadIndex = 0; });
    await page.keyboard.press('Space'); // reload Latest Autosave
    await page.waitForTimeout(3500);    // 0.8s outfade + load + respawn grace start
    return await snap(page);
}

async function run() {
    let browser;
    try {
        const launchOptions = { headless: true };
        try { browser = await chromium.launch({ ...launchOptions, channel: 'chrome' }); }
        catch (e) {
            try { browser = await chromium.launch({ ...launchOptions, channel: 'msedge' }); }
            catch (e2) { browser = await chromium.launch(launchOptions); }
        }
        const page = await browser.newPage();
        page.on('console', msg => {
            if (msg.type() === 'error') {
                consoleErrors.push({ scenario: currentScenario, type: 'console', text: msg.text() });
                console.error(`CONSOLE ERROR [${currentScenario}]: ${msg.text()}`);
            }
        });
        page.on('pageerror', err => {
            consoleErrors.push({ scenario: currentScenario, type: 'pageerror', text: err.message });
            console.error(`PAGEERROR [${currentScenario}]: ${err.message}`);
        });
        await page.setViewportSize({ width: 820, height: 760 });
        await page.goto('http://127.0.0.1:8765/?dev=1&resetSave=1');
        await waitFor(page, '!!window.__zendoriaGame', 12000);
        await page.waitForTimeout(1500);
        // instrument _switchRealm to count realm transitions caused by E-spam
        await page.evaluate(() => {
            const g = window.__zendoriaGame;
            const orig = g._switchRealm.bind(g);
            g.__switchCount = 0;
            g._switchRealm = (a, b) => { g.__switchCount++; return orig(a, b); };
        });

        // ---------- SCENARIO 1: mash Esc+Space+E+M+K during the opening cinematic ----------
        currentScenario = 's1_cinematic_mash';
        await page.keyboard.press('Enter'); // New Game (starts opening cinematic)
        await page.waitForTimeout(200);
        note('pre-mash', await snap(page));
        await mash(page, ['Escape', 'Space', 'KeyE', 'KeyM', 'KeyK'], 3000);
        const s1 = await snap(page);
        note('post-mash (v1 found: pause+settings opens OVER the cinematic)', s1);
        await shot(page, 's1_post_mash');
        const s1clean = await unwindAll(page);
        note('after unwind', s1clean);
        const cineDone = await finishCinematic(page);
        note(`cinematic finished: ${cineDone}`, await snap(page));
        await shot(page, 's1_gameplay_reached');
        const probe1 = await moveProbe(page);
        note(`responsive after cinematic mash: ${probe1}`);

        // ---------- SCENARIO 2: Esc during Elara dialogue, K while paused, Esc out ----------
        currentScenario = 's2_nested_menus';
        const elaraPos = await page.evaluate(() => {
            const e = window.__zendoriaGame.elara;
            return e ? { x: Math.round(e.x), y: Math.round(e.y) } : null;
        });
        note('elara pos', elaraPos);
        if (elaraPos) await warpTo(page, elaraPos.x, elaraPos.y + 18);
        await page.keyboard.press('KeyE');
        await page.waitForTimeout(700);
        let s2a = await snap(page);
        note('after E near Elara (dialog expected TRUE)', s2a);
        await shot(page, 's2_elara_dialog');
        await page.keyboard.press('Escape');
        await page.waitForTimeout(400);
        note('after Esc during dialog', await snap(page));
        await page.keyboard.press('KeyK');
        await page.waitForTimeout(400);
        note('after K in that state', await snap(page));
        await shot(page, 's2_nested_state');
        const s2d = await unwindAll(page);
        note('after unwind', s2d);
        const probe2 = await moveProbe(page);
        note(`responsive after nested menus: ${probe2}`);

        // ---------- SCENARIO 3a: death while a dialogue is open ----------
        currentScenario = 's3a_death_during_dialog';
        if (elaraPos) await warpTo(page, elaraPos.x, elaraPos.y + 18);
        await page.keyboard.press('KeyE');
        await page.waitForTimeout(700);
        note('dialog open?', await snap(page));
        await page.evaluate(() => { window.__zendoriaGame.player.health = 0; });
        await page.waitForTimeout(2000);
        let s3a = await snap(page);
        note('2s after hp=0 with dialog open (death deferred expected)', s3a);
        await shot(page, 's3a_hp0_dialog_open');
        for (let i = 0; i < 8 && (await snap(page)).dialog; i++) { await page.keyboard.press('Space'); await page.waitForTimeout(300); }
        // a reward popup may follow Elara's first dialog — clear that too
        for (let i = 0; i < 4 && (await snap(page)).reward; i++) { await page.keyboard.press('Space'); await page.waitForTimeout(300); }
        await page.waitForTimeout(1200);
        s3a = await snap(page);
        note('after dialog closed (death expected NOW)', s3a);
        await shot(page, 's3a_death_fired');
        if (s3a.death) {
            const back = await reloadFromDeath(page);
            note('after autosave reload', back);
            await shot(page, 's3a_after_reload');
        }

        // ---------- SCENARIO 3b: death while pause menu open ----------
        currentScenario = 's3b_death_while_paused';
        await unwindAll(page);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(400);
        note('paused?', await snap(page));
        await page.evaluate(() => { window.__zendoriaGame.player.health = 0; });
        await page.waitForTimeout(2000);
        let s3b = await snap(page);
        note('2s after hp=0 while paused (death deferred expected)', s3b);
        await shot(page, 's3b_hp0_while_paused');
        await page.keyboard.press('Escape'); // unpause
        await page.waitForTimeout(1500);
        s3b = await snap(page);
        note('after unpause (death expected NOW)', s3b);
        await shot(page, 's3b_death_after_unpause');

        // ---------- SCENARIO 4: death screen abuse ----------
        currentScenario = 's4_death_screen_abuse';
        if (s3b.death) {
            await page.waitForTimeout(2800); // to idle
            await mash(page, ['KeyQ', 'KeyZ', 'KeyX', 'KeyM', 'KeyK', 'KeyT', 'KeyE', 'KeyF', 'Digit1', 'Digit4', 'ShiftLeft', 'KeyP', 'ArrowUp', 'ArrowDown'], 2500);
            const s4a = await snap(page);
            note('after key spam on death screen (nothing should have opened)', s4a);
            await shot(page, 's4_death_key_spam');
            const sel = await page.evaluate(() => window.__zendoriaGame.deathState ? window.__zendoriaGame.deathState.selection : -1);
            if (sel === 0) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(250); }
            await page.keyboard.press('Space'); // open reload list
            await page.waitForTimeout(450);
            const labels = await page.evaluate(() => (window.__zendoriaGame.deathState && window.__zendoriaGame.deathState.checkpoints || []).map(c => c.label));
            note('reload list open', { snap: await snap(page), labels });
            await shot(page, 's4_reload_list');
            await page.keyboard.press('Escape'); // back out (in-list Esc = close list, NOT quit)
            await page.waitForTimeout(400);
            note('after Esc out of list (should still be on death screen)', await snap(page));
            await page.keyboard.press('Space'); // reopen
            await page.waitForTimeout(400);
            note('after reopen', await snap(page));
            await page.evaluate(() => { const d = window.__zendoriaGame.deathState; if (d) d.reloadIndex = 0; });
            await page.keyboard.press('Space'); // reload Latest Autosave
            await page.waitForTimeout(3500);
            const s4c = await snap(page);
            note('after autosave reload — ghost overlay check', s4c);
            await shot(page, 's4_after_reload');
            const probe4 = await moveProbe(page);
            note(`responsive after death-screen abuse: ${probe4}`);
        } else {
            note('SKIPPED — death not active');
        }

        // ---------- SCENARIO 5: spam M x20, K x20, Esc x20 ----------
        currentScenario = 's5_toggle_spam';
        await unwindAll(page);
        await spamKey(page, 'KeyM', 20, 40);
        await page.waitForTimeout(400);
        note('after M x20', await snap(page));
        await shot(page, 's5_after_map_spam');
        await unwindAll(page);
        await spamKey(page, 'KeyK', 20, 40);
        await page.waitForTimeout(400);
        note('after K x20', await snap(page));
        await shot(page, 's5_after_skilltree_spam');
        await unwindAll(page);
        await spamKey(page, 'Escape', 20, 40);
        await page.waitForTimeout(400);
        note('after Esc x20', await snap(page));
        await shot(page, 's5_after_esc_spam');
        await unwindAll(page);
        const probe5 = await moveProbe(page);
        note(`responsive after toggle spam: ${probe5}`);

        // ---------- SCENARIO 6: portal E-spam during realm fade + Esc mid-fade ----------
        currentScenario = 's6_portal_spam';
        await page.evaluate(() => {
            const g = window.__zendoriaGame;
            g.player.health = g.player.maxHealth; // make sure we're alive
            g._runAdminAction('grantRelic');
            g._runAdminAction('defeatSandworm');
        });
        const portalInfo = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            const p = (g.portals || [])[0];
            if (!p) return null;
            const r = p.getInteractRect();
            return { target: p.targetRealmId, x: r.x + r.w / 2 - 16, y: r.y + r.h / 2 - 20, realm: g.currentRealmId, count: g.__switchCount };
        });
        note('portal info', portalInfo);
        if (portalInfo) {
            await warpTo(page, portalInfo.x, portalInfo.y);
            await page.keyboard.press('KeyE'); // start the fade
            await page.waitForTimeout(120);
            note('fade started?', await snap(page));
            for (let i = 0; i < 10; i++) {
                await page.keyboard.press('KeyE');
                if (i === 4) await page.keyboard.press('Escape'); // Esc mid-fade
                await page.waitForTimeout(60);
            }
            await page.waitForTimeout(2000);
            const s6 = await snap(page);
            note('after portal E-spam + Esc mid-fade', s6);
            note(`_switchRealm call count during spam: ${s6.switchCount - (portalInfo.count || 0)}`);
            await shot(page, 's6_after_portal_spam');
            const s6c = await unwindAll(page);
            note('settled', s6c);
            const probe6 = await moveProbe(page);
            note(`responsive after portal chaos: ${probe6}`);
            await shot(page, 's6_settled');
        }

        // ---------- SCENARIO 7: delete the save key mid-play ----------
        currentScenario = 's7_save_scum';
        await unwindAll(page);
        const pre7 = await snap(page);
        note('pre-deletion state (must be plain gameplay)', pre7);
        await page.evaluate(() => localStorage.removeItem('zendoria-save-v1'));
        note('save key deleted');
        for (let i = 0; i < 5; i++) {
            await page.keyboard.down('KeyW'); await page.waitForTimeout(300); await page.keyboard.up('KeyW');
            await page.keyboard.press('KeyJ'); // attack (avoid Space: it confirms menus)
            await page.keyboard.down('KeyD'); await page.waitForTimeout(300); await page.keyboard.up('KeyD');
            await page.keyboard.press('KeyJ');
            await page.waitForTimeout(800);
        }
        const s7 = await snap(page);
        note('~7s after save deletion', s7);
        note(`save key resurrected by autosave: ${s7.saveKey}`);
        await shot(page, 's7_after_save_delete');

        // ---------- SCENARIO 8: hold W+A+S+D + attack + dash for 10s near enemies ----------
        currentScenario = 's8_all_keys_held';
        await unwindAll(page);
        // beef up hp so a real combat death doesn't cut the hold short (setup cheat)
        await page.evaluate(() => { const p = window.__zendoriaGame.player; p.maxHealth = Math.max(p.maxHealth, 99); p.health = p.maxHealth; });
        const enemyPos = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            const e = (g.enemies || []).find(en => en.isAlive && en.isAlive());
            return e ? { x: Math.round(e.x), y: Math.round(e.y), kind: e.kind } : null;
        });
        note('target enemy', enemyPos);
        if (enemyPos) await warpTo(page, enemyPos.x + 24, enemyPos.y + 8);
        for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft']) await page.keyboard.down(k);
        const holdEnd = Date.now() + 10000;
        let midShot = false;
        while (Date.now() < holdEnd) {
            await page.keyboard.press('KeyJ');
            await page.keyboard.press('KeyF');
            await page.waitForTimeout(120);
            if (!midShot && Date.now() > holdEnd - 5000) { midShot = true; await shot(page, 's8_mid_hold'); }
        }
        for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft']) await page.keyboard.up(k);
        await page.waitForTimeout(600);
        const s8 = await snap(page);
        note('after 10s all-keys hold', s8);
        await shot(page, 's8_after_hold');

        // ---------- FINAL: verify playable ----------
        currentScenario = 'final_verify';
        let fin = await unwindAll(page);
        if (fin.death) { fin = await reloadFromDeath(page); note('recovered from death', fin); }
        const probeF = await moveProbe(page);
        fin = await snap(page);
        note('FINAL state', fin);
        note(`FINAL playable: moved=${probeF} overlays=${JSON.stringify(fin.visOverlays)} pauseDisplay=${fin.pauseDisplay} posFinite=${fin.posFinite}`);
        await shot(page, 'final_state');
    } catch (err) {
        note(`FATAL: ${err.message}\n${err.stack}`);
    } finally {
        try {
            fs.writeFileSync(path.join(OUT_DIR, 'run_log_v2.json'), JSON.stringify({
                finished: new Date().toISOString(), consoleErrors, log,
            }, null, 2));
            console.log(`\n==== CONSOLE/PAGE ERRORS: ${consoleErrors.length} ====`);
            for (const e of consoleErrors) console.log(`  [${e.scenario}] (${e.type}) ${e.text}`);
        } catch (e) { console.error('log write failed', e); }
        if (browser) await browser.close().catch(() => {});
        process.exit(0);
    }
}

run();
