// SPEEDRUNNER persona — RUN 2. Deep route: sequence-break portal ->
// Sunken Relic chest -> destroy all pillars -> sandworm fight (legit).
// NO writes to __zendoriaGame; reads only.
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');

const OUT_DIR = path.join(__dirname, '../../../production/playtests/personas/2026-06-11-m1/speedrunner');
fs.mkdirSync(OUT_DIR, { recursive: true });

const consoleErrors = [];
const splits = [];
const findings = [];
const reportBits = [];
let T_ABS = Date.now();
let T_GAMEPLAY = null;
let shotIdx = 0;
let pageRef = null;
const log = (...a) => console.log(`[${((Date.now() - T_ABS) / 1000).toFixed(1)}s]`, ...a);

function split(label) {
    const t = T_GAMEPLAY ? (Date.now() - T_GAMEPLAY) / 1000 : null;
    splits.push({ label, t, abs: (Date.now() - T_ABS) / 1000 });
    log(`SPLIT: ${label} @ ${t === null ? 'pre' : t.toFixed(1) + 's'}`);
}
async function shot(label) {
    shotIdx++;
    const name = `r2_${String(shotIdx).padStart(2, '0')}_${label}.png`;
    try { await pageRef.screenshot({ path: path.join(OUT_DIR, name) }); log('shot:', name); } catch (e) {}
    return name;
}
function writeReport(status) {
    const lines = [`# Speedrunner RUN 2 — deep route`, '', `Status: ${status}`, '', '## Splits'];
    for (const s of splits) lines.push(`- ${s.label}: ${s.t === null ? 'pre' : s.t.toFixed(1) + 's'} (abs ${s.abs.toFixed(1)}s)`);
    lines.push('', '## Findings');
    for (const f of findings) lines.push(`- [${f.sev}] ${f.title} — ${f.detail}`);
    lines.push('', '## Console errors');
    if (!consoleErrors.length) lines.push('- none');
    for (const e of consoleErrors) lines.push(`- ${e}`);
    lines.push('', '## Notes');
    for (const b of reportBits) lines.push(`- ${b}`);
    fs.writeFileSync(path.join(OUT_DIR, 'report-run2.md'), lines.join('\n'));
}
const HARD_STOP = setTimeout(() => {
    log('HARD STOP'); try { writeReport('HARD-STOPPED at 8 min'); } catch (e) {}
    process.exit(3);
}, 8 * 60 * 1000);
const DEADLINE = Date.now() + 7.5 * 60 * 1000;
const timeLeft = () => DEADLINE - Date.now();

async function snap(page) {
    return await page.evaluate(() => {
        const g = window.__zendoriaGame;
        if (!g) return null;
        const p = g.player || {};
        return {
            started: !!g.started, cine: !!(g.cinematic && g.cinematic.active),
            realm: g.currentRealmId || null,
            px: Math.round(p.x || 0), py: Math.round(p.y || 0),
            hp: p.health, maxHp: p.maxHealth, level: p.level, xp: p.xp,
            dialog: !!g.dialog, popup: !!g.rewardPopup,
            relic: !!g.hasLevelUpAbility, hasMap: !!g.hasMap,
            bossState: g.bossState || 'none', toast: g.toast || '',
            dead: !!g.deathState, ending: g.endingState || null,
            pillarsLeft: (g.pillars || []).filter((x) => x && !x.destroyed).length,
            pillarsTotal: (g.pillars || []).length,
        };
    });
}
async function mashConfirm(page, maxMs = 15000) {
    const t0 = Date.now(); let n = 0;
    let s = await snap(page);
    while (s && (s.dialog || s.popup) && Date.now() - t0 < maxMs && timeLeft() > 5000) {
        await page.keyboard.press('Space'); n++;
        await page.waitForTimeout(150);
        s = await snap(page);
    }
    return { n, ms: Date.now() - t0 };
}
async function goalSeek(page, tx, ty, label, maxMs = 90000, tol = 14) {
    const t0 = Date.now(); let stuck = 0, perp = 0, lastDist = Infinity;
    while (Date.now() - t0 < maxMs && timeLeft() > 8000) {
        const s = await snap(page);
        if (!s) return { ok: false, why: 'no game' };
        if (s.dead) return { ok: false, why: 'died', snap: s };
        if (s.dialog || s.popup) { await mashConfirm(page); continue; }
        const dx = tx - s.px, dy = ty - s.py;
        const dist = Math.hypot(dx, dy);
        if (dist <= tol) return { ok: true, secs: (Date.now() - t0) / 1000, snap: s };
        if (dist > lastDist - 4) stuck++; else stuck = 0;
        lastDist = dist;
        let key;
        if (stuck >= 3) {
            key = Math.abs(dx) >= Math.abs(dy) ? (dy >= 0 ? 'KeyS' : 'KeyW') : (dx >= 0 ? 'KeyD' : 'KeyA');
            perp++;
            if (perp >= 4) {
                const img = await shot(`stuck_${label}`);
                findings.push({ sev: 'medium', title: `Stuck spot en route to ${label}`, detail: `Wedged at (${s.px},${s.py}) heading to (${tx},${ty}), dist ${Math.round(dist)}. ${img}` });
                return { ok: false, why: 'stuck', snap: s };
            }
            await page.keyboard.down(key); await page.keyboard.press('Shift');
            await page.waitForTimeout(650); await page.keyboard.up(key);
            stuck = 0; continue;
        }
        key = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'KeyD' : 'KeyA') : (dy >= 0 ? 'KeyS' : 'KeyW');
        await page.keyboard.down(key);
        await page.keyboard.press('Shift');
        await page.waitForTimeout(380);
        await page.keyboard.up(key);
    }
    return { ok: false, why: 'timeout' };
}
async function handleDeath(page, label) {
    split(`DIED (${label})`);
    await page.waitForTimeout(2600); // death fade
    await shot(`death_${label}`);
    const t0 = Date.now();
    await page.keyboard.press('Space');
    await page.waitForTimeout(1600);
    let s = await snap(page);
    if (s && s.dead) { await page.keyboard.press('Enter'); await page.waitForTimeout(1600); s = await snap(page); }
    await shot(`respawn_${label}`);
    if (s && !s.dead) {
        const ms = Date.now() - t0;
        split(`respawned after ${label} (${(ms / 1000).toFixed(1)}s) at (${s.px},${s.py}) ${s.realm}`);
        reportBits.push(`Death(${label}) -> reload ${(ms / 1000).toFixed(1)}s; respawn (${s.px},${s.py}) ${s.realm} hp=${s.hp}/${s.maxHp} relic=${s.relic} pillarsLeft=${s.pillarsLeft}`);
        return s;
    }
    findings.push({ sev: 'high', title: 'Death screen did not reload on Space/Enter', detail: `After dying (${label}), Space then Enter left deathState set.` });
    return s;
}

async function run() {
    let browser; let status = 'INCOMPLETE';
    try {
        const lo = { headless: true };
        try { browser = await chromium.launch({ ...lo, channel: 'chrome' }); }
        catch (e) { try { browser = await chromium.launch({ ...lo, channel: 'msedge' }); } catch (e2) { browser = await chromium.launch(lo); } }
        const page = await browser.newPage();
        pageRef = page;
        page.on('console', (m) => { if (m.type() === 'error') { consoleErrors.push(m.text()); log('CONSOLE ERROR:', m.text()); } });
        page.on('pageerror', (e) => { consoleErrors.push('PAGEERROR: ' + e.message); log('PAGEERROR:', e.message); });
        await page.setViewportSize({ width: 820, height: 760 });
        T_ABS = Date.now();
        await page.goto('http://127.0.0.1:8765/?dev=1&resetSave=1');
        await page.waitForFunction(() => !!window.__zendoriaGame, null, { timeout: 20000 });
        await page.waitForTimeout(1200);
        await page.keyboard.press('Enter');
        await page.waitForTimeout(700);
        let s = await snap(page);
        const cinT0 = Date.now();
        while (s && (s.cine || !s.started) && Date.now() - cinT0 < 20000) {
            await page.keyboard.press('Space');
            await page.waitForTimeout(330);
            s = await snap(page);
        }
        T_GAMEPLAY = Date.now();
        split('control gained');

        // Sequence break: straight to portal (fastest confirmed route)
        const sk = await goalSeek(page, 1007, 472, 'portal', 60000, 16);
        if (!sk.ok) throw new Error('could not reach portal: ' + sk.why);
        for (let i = 0; i < 4; i++) {
            await page.keyboard.press('KeyE');
            await page.waitForTimeout(450);
            s = await snap(page);
            if (s.dialog) { await mashConfirm(page); await page.waitForTimeout(700); s = await snap(page); }
            if (s.realm === 'frontier') break;
            const k = ['KeyW', 'KeyD', 'KeyS', 'KeyA'][i % 4];
            await page.keyboard.down(k); await page.waitForTimeout(140); await page.keyboard.up(k);
        }
        if (s.realm !== 'frontier') throw new Error('portal entry failed');
        split('Frontier (sequence break route)');

        // Quick probe: does M open the map without Elara's grant?
        await page.keyboard.press('KeyM');
        await page.waitForTimeout(450);
        const mapProbe = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            return { open: !!g.worldMapOpen, hasMap: !!g.hasMap, toast: g.toast || '' };
        });
        await shot('map_probe_no_elara');
        reportBits.push(`Map probe without Elara: worldMapOpen=${mapProbe.open} hasMap=${mapProbe.hasMap} toast="${mapProbe.toast}"`);
        if (mapProbe.open) await page.keyboard.press('KeyM');
        await page.waitForTimeout(250);

        // Read frontier targets (observation)
        const targets = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            return {
                chest: g.treasureChest ? { x: Math.round(g.treasureChest.x), y: Math.round(g.treasureChest.y), opened: !!g.treasureChest.opened } : null,
                pillars: (g.pillars || []).map((p) => ({ x: Math.round(p.x), y: Math.round(p.y), destroyed: !!p.destroyed, hp: p.health })),
                wormSpawn: g.world && g.world.sandwormSpawn ? g.world.sandwormSpawn : null,
                spawn: { x: Math.round(g.player.x), y: Math.round(g.player.y) },
            };
        });
        log('targets:', JSON.stringify(targets));
        reportBits.push(`Frontier targets: chest=${JSON.stringify(targets.chest)} pillars=${JSON.stringify(targets.pillars)} wormSpawn=${JSON.stringify(targets.wormSpawn)}`);

        // === Sunken Relic chest ===
        if (targets.chest && !targets.chest.opened) {
            split('routing to Sunken Relic chest');
            const r = await goalSeek(page, targets.chest.x, targets.chest.y + 20, 'relic_chest', 150000, 18);
            await shot('at_relic_chest');
            if (r.ok) {
                for (let i = 0; i < 5; i++) {
                    await page.keyboard.press('KeyE');
                    await page.waitForTimeout(450);
                    s = await snap(page);
                    if (s.popup || s.relic) break;
                    const k = ['KeyW', 'KeyD', 'KeyS', 'KeyA'][i % 4];
                    await page.keyboard.down(k); await page.waitForTimeout(140); await page.keyboard.up(k);
                }
                const m = await mashConfirm(page);
                s = await snap(page);
                await shot('relic_claimed');
                if (s.relic) { split('SUNKEN RELIC claimed'); reportBits.push(`Relic popup dismissed with ${m.n} presses`); }
                else findings.push({ sev: 'high', title: 'Could not claim relic at chest', detail: `At (${s.px},${s.py}) near chest (${targets.chest.x},${targets.chest.y}); 5 E attempts, relic flag still false.` });
            } else if (r.why === 'died') {
                s = await handleDeath(page, 'route_to_chest');
            } else {
                reportBits.push(`Chest route failed: ${r.why}`);
            }
        }

        // === Pillars ===
        s = await snap(page);
        let guard = 0;
        while (s && s.pillarsLeft > 0 && timeLeft() > 60000 && guard < 6) {
            guard++;
            const ps = await page.evaluate(() => (window.__zendoriaGame.pillars || [])
                .filter((p) => !p.destroyed)
                .map((p) => ({ x: Math.round(p.x), y: Math.round(p.y), hp: p.health })));
            if (!ps.length) break;
            // nearest pillar
            ps.sort((a, b) => Math.hypot(a.x - s.px, a.y - s.py) - Math.hypot(b.x - s.px, b.y - s.py));
            const t = ps[0];
            split(`routing to pillar at (${t.x},${t.y}) [${s.pillarsLeft} left]`);
            const r = await goalSeek(page, t.x, t.y + 24, `pillar_${guard}`, 90000, 22);
            if (r.why === 'died') { s = await handleDeath(page, `route_pillar_${guard}`); continue; }
            if (!r.ok) { reportBits.push(`Pillar route ${guard} failed: ${r.why}`); break; }
            await shot(`at_pillar_${guard}`);
            // attack until destroyed
            const aT0 = Date.now(); let destroyed = false; let swings = 0;
            while (Date.now() - aT0 < 45000 && timeLeft() > 45000) {
                const st = await snap(page);
                if (st.dead) { s = await handleDeath(page, `pillar_fight_${guard}`); break; }
                const left = await page.evaluate((tt) => {
                    const g = window.__zendoriaGame;
                    const p = (g.pillars || []).find((pp) => Math.round(pp.x) === tt.x && Math.round(pp.y) === tt.y);
                    return p ? { destroyed: !!p.destroyed, hp: p.health } : null;
                }, t);
                if (!left || left.destroyed) { destroyed = true; break; }
                // nudge toward pillar to stay in melee reach + face it
                const dxp = t.x - st.px, dyp = t.y + 10 - st.py;
                const k = Math.abs(dxp) >= Math.abs(dyp) ? (dxp >= 0 ? 'KeyD' : 'KeyA') : (dyp >= 0 ? 'KeyS' : 'KeyW');
                await page.keyboard.down(k); await page.waitForTimeout(90); await page.keyboard.up(k);
                await page.keyboard.press('KeyJ'); swings++;
                await page.waitForTimeout(180);
            }
            if (destroyed) { split(`pillar ${guard} destroyed (${swings} swings, ${((Date.now() - aT0) / 1000).toFixed(1)}s)`); await shot(`pillar_${guard}_down`); }
            else reportBits.push(`Pillar ${guard} NOT destroyed after ${swings} swings / ${((Date.now() - aT0) / 1000).toFixed(1)}s`);
            s = await snap(page);
        }
        s = await snap(page);
        reportBits.push(`After pillar phase: pillarsLeft=${s.pillarsLeft}/${s.pillarsTotal} relic=${s.relic} hp=${s.hp} level=${s.level} bossState=${s.bossState}`);

        // === Sandworm ===
        if (s.relic && s.pillarsLeft === 0) {
            // boss should auto-trigger
            const bT0 = Date.now();
            while (Date.now() - bT0 < 8000) {
                s = await snap(page);
                if (s.bossState !== 'none') break;
                await page.waitForTimeout(400);
            }
            await shot('boss_trigger_state');
            split(`bossState=${s.bossState} after pillars+relic`);
            if (s.bossState === 'preparing' || s.bossState === 'fighting') {
                // fight legit until dead / victory / 90s
                const fT0 = Date.now();
                while (Date.now() - fT0 < 90000 && timeLeft() > 12000) {
                    const f = await snap(page);
                    if (!f || f.dead) { await shot('worm_death_moment'); s = await handleDeath(page, 'sandworm'); break; }
                    if (f.bossState !== 'fighting' && f.bossState !== 'preparing') { split(`sandworm fight over: bossState=${f.bossState}`); break; }
                    const worm = await page.evaluate(() => {
                        const g = window.__zendoriaGame;
                        const b = g.sandwormBoss;
                        return b ? { x: Math.round(b.x), y: Math.round(b.y), hp: b.health, state: b.state } : null;
                    });
                    if (worm && worm.state !== 'dead') {
                        const dxw = worm.x - f.px, dyw = worm.y - f.py;
                        const dw = Math.hypot(dxw, dyw);
                        if (dw > 60) {
                            const k = Math.abs(dxw) >= Math.abs(dyw) ? (dxw >= 0 ? 'KeyD' : 'KeyA') : (dyw >= 0 ? 'KeyS' : 'KeyW');
                            await page.keyboard.down(k); await page.keyboard.press('Shift'); await page.waitForTimeout(280); await page.keyboard.up(k);
                        } else {
                            await page.keyboard.press('KeyJ');
                            await page.waitForTimeout(140);
                            const k = ['KeyA', 'KeyD', 'KeyW', 'KeyS'][Math.floor(Math.random() * 4)];
                            await page.keyboard.down(k); await page.keyboard.press('Shift'); await page.waitForTimeout(220); await page.keyboard.up(k);
                        }
                    } else { await page.waitForTimeout(300); }
                }
                await shot('after_sandworm_phase');
            }
        } else {
            reportBits.push(`Sandworm preconditions not met: relic=${s.relic} pillarsLeft=${s.pillarsLeft}`);
        }

        const fin = await snap(page);
        await shot('final');
        reportBits.push(`Final: ${JSON.stringify(fin)}`);
        split('run 2 end');
        status = 'COMPLETED SCRIPT';
    } catch (err) {
        log('FATAL:', err.message);
        findings.push({ sev: 'high', title: 'Run 2 script crashed', detail: err.message });
        try { if (pageRef) await shot('crash'); } catch (e) {}
        status = 'CRASHED: ' + err.message;
    } finally {
        writeReport(status);
        if (browser) await browser.close().catch(() => {});
        clearTimeout(HARD_STOP);
        process.exit(0);
    }
}
run();
