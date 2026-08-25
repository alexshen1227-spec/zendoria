// SPEEDRUNNER persona — legit movement only, NO writes to __zendoriaGame.
// Route: skip cinematic -> (sequence-break attempt: portal first) -> Elara
// -> Amberwake Gate -> Frontier -> Arwen -> sandworm trigger.
// Splits recorded relative to gameplay start.
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');

const OUT_DIR = path.join(__dirname, '../../../production/playtests/personas/2026-06-11-m1/speedrunner');
fs.mkdirSync(OUT_DIR, { recursive: true });

const errors = [];
const consoleErrors = [];
const splits = [];
const findings = [];
const log = (...a) => console.log(`[${((Date.now() - T_ABS) / 1000).toFixed(1)}s]`, ...a);
let T_ABS = Date.now();
let T_GAMEPLAY = null; // set when control is gained
let shotIdx = 0;
let pageRef = null;
let reportBits = [];

function split(label) {
    const t = T_GAMEPLAY ? (Date.now() - T_GAMEPLAY) / 1000 : null;
    const abs = (Date.now() - T_ABS) / 1000;
    splits.push({ label, t, abs });
    log(`SPLIT: ${label} @ ${t === null ? 'pre-control' : t.toFixed(1) + 's'} (abs ${abs.toFixed(1)}s)`);
}

async function shot(label) {
    shotIdx++;
    const name = `${String(shotIdx).padStart(2, '0')}_${label}.png`;
    try {
        await pageRef.screenshot({ path: path.join(OUT_DIR, name) });
        log(`shot: ${name}`);
    } catch (e) { log(`shot failed: ${e.message}`); }
    return name;
}

function writeReport(status) {
    const lines = [];
    lines.push('# Speedrunner persona — 2026-06-11 (M1 round)');
    lines.push('');
    lines.push(`Status: ${status}`);
    lines.push('');
    lines.push('## Splits (seconds from first player control)');
    for (const s of splits) lines.push(`- ${s.label}: ${s.t === null ? 'pre-control' : s.t.toFixed(1) + 's'} (abs ${s.abs.toFixed(1)}s)`);
    lines.push('');
    lines.push('## Findings');
    for (const f of findings) lines.push(`- [${f.sev}] ${f.title} — ${f.detail}`);
    lines.push('');
    lines.push('## Console errors');
    if (consoleErrors.length === 0) lines.push('- none');
    for (const e of consoleErrors) lines.push(`- ${e}`);
    lines.push('');
    lines.push('## Run notes');
    for (const b of reportBits) lines.push(`- ${b}`);
    fs.writeFileSync(path.join(OUT_DIR, 'report.md'), lines.join('\n'));
}

// Hard stop at 8 minutes no matter what.
const HARD_STOP = setTimeout(() => {
    log('HARD STOP (8 min) — exiting');
    try { writeReport('HARD-STOPPED at 8 min'); } catch (e) {}
    process.exit(3);
}, 8 * 60 * 1000);

const DEADLINE = Date.now() + 7.4 * 60 * 1000; // soft budget for run logic
const timeLeft = () => DEADLINE - Date.now();

async function snap(page) {
    return await page.evaluate(() => {
        const g = window.__zendoriaGame;
        if (!g) return null;
        const p = g.player || {};
        return {
            started: !!g.started,
            cine: !!(g.cinematic && g.cinematic.active),
            realm: g.currentRealmId || null,
            px: typeof p.x === 'number' ? Math.round(p.x) : null,
            py: typeof p.y === 'number' ? Math.round(p.y) : null,
            hp: p.health, maxHp: p.maxHealth,
            dialog: !!g.dialog,
            talkedElara: !!g.hasTalkedToElara,
            bossState: g.bossState || 'none',
            toast: g.toast || '',
            dead: !!g.deathState,
            ending: g.endingState || null,
        };
    });
}

async function mashDialog(page, maxMs = 20000) {
    const t0 = Date.now();
    let presses = 0;
    let s = await snap(page);
    while (s && s.dialog && Date.now() - t0 < maxMs && timeLeft() > 5000) {
        await page.keyboard.press('Space');
        presses++;
        await page.waitForTimeout(140);
        s = await snap(page);
    }
    return { presses, ms: Date.now() - t0, cleared: !(s && s.dialog) };
}

// Goal-seek: hold dominant-axis key ~380ms, dash-tap Shift, re-read.
async function goalSeek(page, tx, ty, label, maxMs = 60000, tol = 12) {
    const t0 = Date.now();
    let stuck = 0, perpTried = 0;
    let lastDist = Infinity;
    let travel = 0;
    let prev = await snap(page);
    while (Date.now() - t0 < maxMs && timeLeft() > 8000) {
        const s = await snap(page);
        if (!s) return { ok: false, why: 'no game' };
        if (s.dead) return { ok: false, why: 'died', snap: s };
        if (s.dialog) { await mashDialog(page, 8000); continue; }
        const dx = tx - s.px, dy = ty - s.py;
        const dist = Math.hypot(dx, dy);
        if (prev && prev.px !== null) travel += Math.hypot(s.px - prev.px, s.py - prev.py);
        prev = s;
        if (dist <= tol) {
            const secs = (Date.now() - t0) / 1000;
            log(`goalSeek ${label}: arrived (${s.px},${s.py}) in ${secs.toFixed(1)}s, travel ${Math.round(travel)}px (${Math.round(travel / secs)} px/s)`);
            return { ok: true, secs, travel, pxPerSec: travel / secs, snap: s };
        }
        if (dist > lastDist - 4) stuck++; else stuck = 0;
        lastDist = dist;
        let key;
        if (stuck >= 3) {
            // perpendicular escape
            key = Math.abs(dx) >= Math.abs(dy) ? (dy >= 0 ? 'KeyS' : 'KeyW') : (dx >= 0 ? 'KeyD' : 'KeyA');
            perpTried++;
            log(`goalSeek ${label}: STUCK at (${s.px},${s.py}) dist=${Math.round(dist)} — perp ${key} (attempt ${perpTried})`);
            if (perpTried >= 3) {
                const img = await shot(`stuck_${label}`);
                findings.push({ sev: 'medium', title: `Stuck spot en route to ${label}`, detail: `Player wedged at (${s.px},${s.py}) heading to (${tx},${ty}); dist ${Math.round(dist)}px would not shrink after 3 perpendicular escapes. ${img}` });
                return { ok: false, why: 'stuck', snap: s };
            }
            await page.keyboard.down(key);
            await page.keyboard.press('Shift');
            await page.waitForTimeout(620);
            await page.keyboard.up(key);
            stuck = 0;
            continue;
        }
        key = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'KeyD' : 'KeyA') : (dy >= 0 ? 'KeyS' : 'KeyW');
        await page.keyboard.down(key);
        await page.keyboard.press('Shift'); // dash constantly
        await page.waitForTimeout(380);
        await page.keyboard.up(key);
    }
    return { ok: false, why: 'timeout' };
}

async function tryInteract(page, label) {
    // Press E; jiggle around if nothing happens (interact rect probing).
    for (let attempt = 0; attempt < 4; attempt++) {
        await page.keyboard.press('KeyE');
        await page.waitForTimeout(400);
        const s = await snap(page);
        if (s && (s.dialog || s.realm !== 'driftmere')) return { ok: true, attempt, snap: s };
        // jiggle: small nudge toward alternating directions
        const k = ['KeyW', 'KeyD', 'KeyS', 'KeyA'][attempt % 4];
        await page.keyboard.down(k); await page.waitForTimeout(140); await page.keyboard.up(k);
    }
    return { ok: false };
}

async function run() {
    let browser;
    let status = 'INCOMPLETE';
    try {
        const lo = { headless: true };
        try { browser = await chromium.launch({ ...lo, channel: 'chrome' }); }
        catch (e) { try { browser = await chromium.launch({ ...lo, channel: 'msedge' }); } catch (e2) { browser = await chromium.launch(lo); } }

        const page = await browser.newPage();
        pageRef = page;
        page.on('console', (m) => { if (m.type() === 'error') { consoleErrors.push(m.text()); log('CONSOLE ERROR:', m.text()); } });
        page.on('pageerror', (err) => { consoleErrors.push('PAGEERROR: ' + err.message); log('PAGEERROR:', err.message); });
        await page.setViewportSize({ width: 820, height: 760 });

        T_ABS = Date.now();
        await page.goto('http://127.0.0.1:8765/?dev=1&resetSave=1');
        // Wait for game object
        await page.waitForFunction(() => !!window.__zendoriaGame, null, { timeout: 20000 });
        await page.waitForTimeout(1500);
        await shot('title');
        split('title screen ready');

        // NEW GAME (item 0) — Enter
        await page.keyboard.press('Enter');
        await page.waitForTimeout(800);

        // Mash Space to skip opening cinematic
        let s = await snap(page);
        const cinT0 = Date.now();
        let skipPresses = 0;
        while (s && (s.cine || !s.started) && Date.now() - cinT0 < 20000) {
            await page.keyboard.press('Space');
            skipPresses++;
            await page.waitForTimeout(350);
            s = await snap(page);
        }
        T_GAMEPLAY = Date.now();
        split(`control gained (cinematic skip: ${skipPresses} presses, ${((Date.now() - cinT0) / 1000).toFixed(1)}s)`);
        reportBits.push(`Cinematic skip took ${skipPresses} Space presses over ${((Date.now() - cinT0) / 1000).toFixed(1)}s`);
        await shot('control_gained');
        log(`spawn: (${s.px},${s.py}) realm=${s.realm} hp=${s.hp}/${s.maxHp}`);
        reportBits.push(`Spawn at (${s.px},${s.py}) in ${s.realm}, hp ${s.hp}/${s.maxHp}`);

        // Read portal + Elara actual coords (observation only)
        const worldInfo = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            const portals = (g.portals || []).map((p) => ({ id: p.id || p.targetRealmId, target: p.targetRealmId, x: Math.round(p.x), y: Math.round(p.y), locked: p.lockedReason || '' }));
            const elara = g.elara ? { x: Math.round(g.elara.x), y: Math.round(g.elara.y) } : null;
            return { portals, elara };
        });
        log('worldInfo:', JSON.stringify(worldInfo));
        reportBits.push(`Portals: ${JSON.stringify(worldInfo.portals)}; Elara at ${JSON.stringify(worldInfo.elara)}`);
        const gatePortal = worldInfo.portals.find((p) => p.target && p.target !== 'driftmere') || { x: 1048, y: 526 };

        // === SEQUENCE BREAK TEST: portal BEFORE Elara ===
        split('sequence-break attempt start');
        const seekPortal1 = await goalSeek(page, gatePortal.x, gatePortal.y + 24, 'portal_preElara', 90000, 16);
        await shot('at_portal_pre_elara');
        if (seekPortal1.ok) {
            const r = await tryInteract(page, 'portal-preElara');
            await page.waitForTimeout(400);
            let s2 = await snap(page);
            // confirm dialog? mash space
            if (s2 && s2.dialog) { await mashDialog(page, 6000); await page.waitForTimeout(800); s2 = await snap(page); }
            await shot('portal_pre_elara_result');
            if (s2 && s2.realm === 'frontier') {
                split('SEQUENCE BREAK: entered Frontier WITHOUT Elara');
                findings.push({ sev: 'medium', title: 'Sequence break: Amberwake Gate usable before talking to Elara', detail: `Fresh run, never spoke to Elara, walked to portal (${gatePortal.x},${gatePortal.y}), pressed E, arrived in Frontier. hasTalkedToElara=false. Progression order not enforced.` });
            } else {
                const toast = s2 ? s2.toast : '';
                reportBits.push(`Portal pre-Elara refused/no-op. toast="${toast}" realm=${s2 ? s2.realm : '?'} dialog=${s2 ? s2.dialog : '?'}`);
                split('portal pre-Elara blocked/no-op');
            }
        } else {
            reportBits.push(`Could not reach portal pre-Elara: ${seekPortal1.why}`);
        }

        // If still in Driftmere, do Elara then portal
        s = await snap(page);
        if (s && s.realm !== 'frontier' && !s.dead) {
            split('routing to Elara');
            const el = worldInfo.elara || { x: 448, y: 512 };
            const seekElara = await goalSeek(page, el.x + 8, el.y + 28, 'elara', 90000, 20);
            await shot('at_elara');
            if (seekElara.ok) {
                split(`reached Elara (move ${Math.round(seekElara.pxPerSec)} px/s with dash)`);
                reportBits.push(`Effective speed to Elara with constant dash: ${Math.round(seekElara.pxPerSec)} px/s`);
                // talk (twice if needed)
                for (let i = 0; i < 3; i++) {
                    await page.keyboard.press('KeyE');
                    await page.waitForTimeout(400);
                    let sd = await snap(page);
                    if (sd && sd.dialog) {
                        const mash = await mashDialog(page, 25000);
                        reportBits.push(`Elara dialog ${i + 1}: ${mash.presses} presses, ${(mash.ms / 1000).toFixed(1)}s, cleared=${mash.cleared}`);
                    }
                    sd = await snap(page);
                    if (sd && sd.talkedElara) break;
                    // nudge closer
                    await page.keyboard.down('KeyW'); await page.waitForTimeout(120); await page.keyboard.up('KeyW');
                }
                const sE = await snap(page);
                split(`Elara done (hasTalkedToElara=${sE.talkedElara})`);
                await shot('elara_done');
                if (!sE.talkedElara) findings.push({ sev: 'high', title: 'Could not set hasTalkedToElara via E + Space mash', detail: `After 3 E attempts at (${sE.px},${sE.py}) near Elara, flag still false.` });
            }

            // Portal for real
            const seekPortal2 = await goalSeek(page, gatePortal.x, gatePortal.y + 24, 'portal_postElara', 90000, 16);
            await shot('at_portal_post_elara');
            if (seekPortal2.ok) {
                let entered = false;
                for (let i = 0; i < 4 && !entered; i++) {
                    await page.keyboard.press('KeyE');
                    await page.waitForTimeout(500);
                    let sp = await snap(page);
                    if (sp && sp.dialog) { await mashDialog(page, 6000); await page.waitForTimeout(900); sp = await snap(page); }
                    if (sp && sp.realm === 'frontier') entered = true;
                    else {
                        reportBits.push(`Portal E attempt ${i + 1}: realm=${sp ? sp.realm : '?'} toast="${sp ? sp.toast : ''}"`);
                        const k = ['KeyW', 'KeyD', 'KeyS', 'KeyA'][i % 4];
                        await page.keyboard.down(k); await page.waitForTimeout(150); await page.keyboard.up(k);
                    }
                }
                if (entered) split('REALM 2: Frontier arrival');
                else findings.push({ sev: 'high', title: 'Could not enter Amberwake Gate after Elara', detail: `4 E attempts with jiggle at portal (${gatePortal.x},${gatePortal.y}); still in Driftmere.` });
                await shot('portal_post_elara_result');
            }
        }

        // === FRONTIER ===
        s = await snap(page);
        if (s && s.realm === 'frontier') {
            await shot('frontier_spawn');
            log(`Frontier spawn: (${s.px},${s.py}) hp=${s.hp}/${s.maxHp}`);
            reportBits.push(`Frontier spawn at (${s.px},${s.py})`);

            // Arwen ~(400,800)
            split('routing to Arwen (Frontier)');
            const seekArwen = await goalSeek(page, 400, 800, 'arwen_frontier', 120000, 24);
            await shot('at_arwen_frontier');
            if (seekArwen.ok) {
                split('reached Arwen');
                await page.keyboard.press('KeyE');
                await page.waitForTimeout(400);
                const sd = await snap(page);
                if (sd && sd.dialog) {
                    const mash = await mashDialog(page, 20000);
                    reportBits.push(`Arwen dialog: ${mash.presses} presses, ${(mash.ms / 1000).toFixed(1)}s`);
                    split('Arwen dialog cleared');
                } else {
                    reportBits.push(`Arwen E at (${sd ? sd.px : '?'},${sd ? sd.py : '?'}) opened no dialog`);
                }
                await shot('arwen_done');
            } else {
                reportBits.push(`Failed to reach Arwen: ${seekArwen.why} `);
                if (seekArwen.why === 'died') {
                    await shot('died_en_route_arwen');
                }
            }

            // Sandworm trigger ~(1408,736)
            s = await snap(page);
            if (s && !s.dead && timeLeft() > 30000) {
                split('routing to sandworm trigger');
                const seekWorm = await goalSeek(page, 1408, 736, 'sandworm_trigger', 120000, 24);
                await shot('at_sandworm_trigger');
                let sw = await snap(page);
                if (sw && (sw.bossState === 'preparing' || sw.bossState === 'fighting')) {
                    split(`SANDWORM TRIGGERED (bossState=${sw.bossState})`);
                    // Fight: mash J, dash around, until dead or 60s
                    const fightT0 = Date.now();
                    while (Date.now() - fightT0 < 60000 && timeLeft() > 15000) {
                        const f = await snap(page);
                        if (!f || f.dead) break;
                        if (f.bossState !== 'fighting' && f.bossState !== 'preparing') break;
                        await page.keyboard.down('KeyJ');
                        await page.waitForTimeout(120);
                        await page.keyboard.up('KeyJ');
                        const k = ['KeyA', 'KeyD', 'KeyW', 'KeyS'][Math.floor(Math.random() * 4)];
                        await page.keyboard.down(k);
                        await page.keyboard.press('Shift');
                        await page.waitForTimeout(260);
                        await page.keyboard.up(k);
                    }
                    const fEnd = await snap(page);
                    await shot('sandworm_fight_end');
                    if (fEnd && fEnd.dead) {
                        split('DIED to sandworm');
                        reportBits.push(`Died to sandworm after ${((Date.now() - fightT0) / 1000).toFixed(1)}s of fighting at hp loss from ${sw.hp}`);
                        await page.waitForTimeout(2500);
                        await shot('death_screen');
                        // Reload pre-selected — confirm
                        const dT0 = Date.now();
                        await page.keyboard.press('Space');
                        await page.waitForTimeout(1500);
                        let rs = await snap(page);
                        if (rs && rs.dead) { await page.keyboard.press('Enter'); await page.waitForTimeout(1500); rs = await snap(page); }
                        await shot('after_reload');
                        if (rs && !rs.dead) {
                            split(`reloaded after death (${((Date.now() - dT0) / 1000).toFixed(1)}s), back at (${rs.px},${rs.py}) realm=${rs.realm}`);
                            reportBits.push(`Death->reload round trip ${((Date.now() - dT0) / 1000).toFixed(1)}s; respawn (${rs.px},${rs.py}) in ${rs.realm}, hp ${rs.hp}/${rs.maxHp}`);
                        } else {
                            findings.push({ sev: 'high', title: 'Death screen reload did not respond to Space/Enter', detail: 'After dying to sandworm, pressed Space then Enter on death screen; deathState still set.' });
                        }
                    } else if (fEnd && fEnd.bossState === 'victory' || (fEnd && fEnd.bossState === 'none' && !fEnd.dead)) {
                        split(`sandworm fight ended (bossState=${fEnd.bossState}, hp=${fEnd.hp})`);
                    } else {
                        reportBits.push(`Fight loop exited: bossState=${fEnd ? fEnd.bossState : '?'} hp=${fEnd ? fEnd.hp : '?'} dead=${fEnd ? fEnd.dead : '?'}`);
                    }
                } else if (sw && sw.dead) {
                    split('DIED en route to sandworm trigger');
                    await page.waitForTimeout(2500);
                    await shot('death_screen_en_route');
                    await page.keyboard.press('Space');
                    await page.waitForTimeout(1500);
                    await shot('after_reload_en_route');
                } else {
                    reportBits.push(`At/near trigger (${sw ? sw.px : '?'},${sw ? sw.py : '?'}) but bossState=${sw ? sw.bossState : '?'} — trigger not fired`);
                    if (seekWorm.ok) findings.push({ sev: 'medium', title: 'Sandworm did not trigger at expected coords', detail: `Stood at (${sw.px},${sw.py}) near (1408,736); bossState stayed '${sw ? sw.bossState : '?'}'.` });
                }
            }
        }

        // Final state
        const fin = await snap(page);
        await shot('final_state');
        reportBits.push(`Final state: ${JSON.stringify(fin)}`);
        split('run end');
        status = 'COMPLETED SCRIPT';
    } catch (err) {
        log('FATAL:', err.message);
        errors.push(err.message);
        findings.push({ sev: 'high', title: 'Persona script crashed', detail: err.message });
        try { if (pageRef) await shot('crash'); } catch (e) {}
        status = 'CRASHED: ' + err.message;
    } finally {
        writeReport(status);
        if (browser) await browser.close().catch(() => {});
        clearTimeout(HARD_STOP);
        log('done.');
        process.exit(0);
    }
}

run();
