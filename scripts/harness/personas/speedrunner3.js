// SPEEDRUNNER persona — RUN 3. BFS waypoint navigation (read-only world
// probes via collidesStatic/tileAt = route knowledge). Real keyboard input
// only; NO state writes.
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
    const name = `r3_${String(shotIdx).padStart(2, '0')}_${label}.png`;
    try { await pageRef.screenshot({ path: path.join(OUT_DIR, name) }); log('shot:', name); } catch (e) {}
    return name;
}
function writeReport(status) {
    const lines = [`# Speedrunner RUN 3 — BFS routed`, '', `Status: ${status}`, '', '## Splits'];
    for (const s of splits) lines.push(`- ${s.label}: ${s.t === null ? 'pre' : s.t.toFixed(1) + 's'} (abs ${s.abs.toFixed(1)}s)`);
    lines.push('', '## Findings');
    for (const f of findings) lines.push(`- [${f.sev}] ${f.title} — ${f.detail}`);
    lines.push('', '## Console errors');
    if (!consoleErrors.length) lines.push('- none');
    for (const e of consoleErrors) lines.push(`- ${e}`);
    lines.push('', '## Notes');
    for (const b of reportBits) lines.push(`- ${b}`);
    fs.writeFileSync(path.join(OUT_DIR, 'report-run3.md'), lines.join('\n'));
}
const HARD_STOP = setTimeout(() => {
    log('HARD STOP'); try { writeReport('HARD-STOPPED at 8 min'); } catch (e) {}
    process.exit(3);
}, 8 * 60 * 1000);
const DEADLINE = Date.now() + 7.6 * 60 * 1000;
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
            hp: p.health, maxHp: p.maxHealth, level: p.level,
            dialog: !!g.dialog, popup: !!g.rewardPopup,
            relic: !!g.hasLevelUpAbility,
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

// Read-only BFS over the tile grid. Returns world-coord waypoints or null.
async function planPath(page, tx, ty, allowShallow) {
    return await page.evaluate(({ tx, ty, allowShallow }) => {
        const g = window.__zendoriaGame;
        const w = g.world;
        const T = 16;
        const cols = w.cols, rows = w.rows;
        const walkable = (c, r) => {
            if (c < 0 || r < 0 || c >= cols || r >= rows) return false;
            const t = w.tileAt(c, r);
            if (t === 0) return false; // deep water: drowning
            if (t === 1 && !allowShallow) return false;
            return !w.collidesStatic(c * T + 3, r * T + 6, 10, 8);
        };
        const sc = Math.floor(g.player.cx / T), sr = Math.floor(g.player.cy / T);
        let gc = Math.floor(tx / T), gr = Math.floor(ty / T);
        // if goal tile blocked, find nearest walkable within radius 4
        if (!walkable(gc, gr)) {
            let best = null, bestD = Infinity;
            for (let dr = -4; dr <= 4; dr++) for (let dc = -4; dc <= 4; dc++) {
                if (walkable(gc + dc, gr + dr)) {
                    const d = dc * dc + dr * dr;
                    if (d < bestD) { bestD = d; best = [gc + dc, gr + dr]; }
                }
            }
            if (!best) return null;
            gc = best[0]; gr = best[1];
        }
        if (!walkable(sc, sr)) {
            // player may stand on an edge tile; accept and BFS from neighbors
        }
        const key = (c, r) => r * cols + c;
        const prev = new Map();
        const q = [[sc, sr]];
        const seen = new Set([key(sc, sr)]);
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        let found = false;
        while (q.length) {
            const [c, r] = q.shift();
            if (c === gc && r === gr) { found = true; break; }
            for (const [dc, dr] of dirs) {
                const nc = c + dc, nr = r + dr;
                const k = key(nc, nr);
                if (seen.has(k)) continue;
                if (!walkable(nc, nr)) continue;
                seen.add(k);
                prev.set(k, key(c, r));
                q.push([nc, nr]);
            }
        }
        if (!found) return null;
        // reconstruct
        const tiles = [];
        let k = key(gc, gr);
        while (k !== undefined && k !== key(sc, sr)) {
            tiles.push([k % cols, Math.floor(k / cols)]);
            k = prev.get(k);
        }
        tiles.reverse();
        // compress: every 4th tile + final
        const wps = [];
        for (let i = 3; i < tiles.length; i += 4) wps.push({ x: tiles[i][0] * T + 8, y: tiles[i][1] * T + 8 });
        const last = tiles[tiles.length - 1];
        if (last) wps.push({ x: last[0] * T + 8, y: last[1] * T + 8 });
        return wps;
    }, { tx, ty, allowShallow });
}

// Follow one waypoint with dominant-axis holds + dash.
async function seekPoint(page, tx, ty, tol, maxMs) {
    const t0 = Date.now();
    let stuck = 0, lastDist = Infinity;
    while (Date.now() - t0 < maxMs && timeLeft() > 8000) {
        const s = await snap(page);
        if (!s) return { ok: false, why: 'no game' };
        if (s.dead) return { ok: false, why: 'died', snap: s };
        if (s.dialog || s.popup) { await mashConfirm(page); continue; }
        const cx = s.px + 16, cy = s.py + 20; // approx player center/feet
        const dx = tx - cx, dy = ty - cy;
        const dist = Math.hypot(dx, dy);
        if (dist <= tol) return { ok: true, snap: s };
        if (dist > lastDist - 4) stuck++; else stuck = 0;
        lastDist = dist;
        if (stuck >= 4) return { ok: false, why: 'stuck', snap: s };
        // diagonal movement: hold both axes if both meaningful
        const keys = [];
        if (Math.abs(dx) > 6) keys.push(dx >= 0 ? 'KeyD' : 'KeyA');
        if (Math.abs(dy) > 6) keys.push(dy >= 0 ? 'KeyS' : 'KeyW');
        for (const k of keys) await page.keyboard.down(k);
        await page.keyboard.press('Shift');
        await page.waitForTimeout(300);
        for (const k of keys) await page.keyboard.up(k);
    }
    return { ok: false, why: 'timeout' };
}

// Route to (tx,ty) via BFS waypoints; replan on stuck (up to 3 replans).
async function routeTo(page, tx, ty, label, tol = 18) {
    const t0 = Date.now();
    for (let plan = 0; plan < 3; plan++) {
        let wps = await planPath(page, tx, ty, false);
        if (!wps) wps = await planPath(page, tx, ty, true);
        if (!wps) {
            findings.push({ sev: 'medium', title: `No walkable path to ${label}`, detail: `BFS (even allowing shallow water) found no route to (${tx},${ty}).` });
            return { ok: false, why: 'no path' };
        }
        log(`routeTo ${label}: plan ${plan} with ${wps.length} waypoints`);
        let bad = 0;
        for (let i = 0; i < wps.length; i++) {
            const wp = wps[i];
            const isLast = i === wps.length - 1;
            const r = await seekPoint(page, wp.x, wp.y, isLast ? tol : 22, 12000);
            if (r.why === 'died') return r;
            if (!r.ok) {
                bad++;
                if (bad >= 3) break; // replan
            } else bad = 0;
        }
        const s = await snap(page);
        if (s && Math.hypot(tx - (s.px + 16), ty - (s.py + 20)) <= tol + 8) {
            return { ok: true, secs: (Date.now() - t0) / 1000, snap: s };
        }
    }
    const s = await snap(page);
    const img = await shot(`stuck_${label}`);
    findings.push({ sev: 'medium', title: `Routing failed to ${label} after 3 replans`, detail: `Player at (${s ? s.px : '?'},${s ? s.py : '?'}) target (${tx},${ty}). ${img}` });
    return { ok: false, why: 'stuck', snap: s };
}

async function handleDeath(page, label) {
    split(`DIED (${label})`);
    await page.waitForTimeout(2600);
    await shot(`death_${label}`);
    const t0 = Date.now();
    await page.keyboard.press('Space');
    await page.waitForTimeout(1600);
    let s = await snap(page);
    if (s && s.dead) { await page.keyboard.press('Enter'); await page.waitForTimeout(1600); s = await snap(page); }
    await shot(`respawn_${label}`);
    if (s && !s.dead) {
        split(`respawned (${((Date.now() - t0) / 1000).toFixed(1)}s) at (${s.px},${s.py}) ${s.realm}`);
        reportBits.push(`Death(${label}): reload ${(((Date.now() - t0)) / 1000).toFixed(1)}s; respawn (${s.px},${s.py}) ${s.realm} hp=${s.hp}/${s.maxHp} relic=${s.relic} pillarsLeft=${s.pillarsLeft}`);
    } else {
        findings.push({ sev: 'high', title: 'Death screen did not reload on Space/Enter', detail: `Death (${label}); Space+Enter left deathState set.` });
    }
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

        // Portal (sequence break)
        const rp = await routeTo(page, 1007 + 8, 448 + 40, 'portal', 20);
        if (!rp.ok) throw new Error('portal route failed: ' + rp.why);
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
        split('Frontier arrival');

        const targets = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            return {
                chest: g.treasureChest ? { x: Math.round(g.treasureChest.x), y: Math.round(g.treasureChest.y), opened: !!g.treasureChest.opened } : null,
                pillars: (g.pillars || []).map((p) => ({ x: Math.round(p.x), y: Math.round(p.y), destroyed: !!p.destroyed })),
                wormSpawn: g.world && g.world.sandwormSpawn ? g.world.sandwormSpawn : null,
            };
        });
        log('targets:', JSON.stringify(targets));

        // === Relic chest ===
        if (targets.chest && !targets.chest.opened) {
            const r = await routeTo(page, targets.chest.x + 8, targets.chest.y + 28, 'relic_chest', 22);
            if (r.why === 'died') { s = await handleDeath(page, 'route_chest'); }
            await shot('at_relic_chest');
            if (r.ok) {
                split(`reached relic chest (${r.secs.toFixed(1)}s route)`);
                for (let i = 0; i < 5; i++) {
                    await page.keyboard.press('KeyE');
                    await page.waitForTimeout(450);
                    s = await snap(page);
                    if (s.popup || s.relic) break;
                    const k = ['KeyW', 'KeyA', 'KeyS', 'KeyD'][i % 4];
                    await page.keyboard.down(k); await page.waitForTimeout(140); await page.keyboard.up(k);
                }
                await shot('relic_popup');
                const m = await mashConfirm(page);
                s = await snap(page);
                if (s.relic) { split('SUNKEN RELIC claimed'); reportBits.push(`Relic popup: ${m.n} presses to dismiss`); }
                else findings.push({ sev: 'high', title: 'Relic chest E interaction failed', detail: `At (${s.px},${s.py}) by chest (${targets.chest.x},${targets.chest.y}); relic still false after 5 E presses.` });
            }
        }

        // === Pillars (nearest-first) ===
        s = await snap(page);
        let guard = 0;
        while (s && s.pillarsLeft > 0 && timeLeft() > 50000 && guard < 8) {
            guard++;
            const ps = await page.evaluate(() => (window.__zendoriaGame.pillars || [])
                .filter((p) => !p.destroyed)
                .map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) })));
            if (!ps.length) break;
            ps.sort((a, b) => Math.hypot(a.x - s.px, a.y - s.py) - Math.hypot(b.x - s.px, b.y - s.py));
            const t = ps[0];
            split(`routing to pillar (${t.x},${t.y}) [${s.pillarsLeft} left]`);
            const r = await routeTo(page, t.x + 8, t.y + 30, `pillar_${guard}`, 26);
            if (r.why === 'died') { s = await handleDeath(page, `route_pillar_${guard}`); continue; }
            if (!r.ok) { s = await snap(page); continue; }
            await shot(`at_pillar_${guard}`);
            const aT0 = Date.now(); let destroyed = false; let swings = 0;
            while (Date.now() - aT0 < 40000 && timeLeft() > 40000) {
                const st = await snap(page);
                if (st.dead) { s = await handleDeath(page, `pillar_${guard}`); break; }
                const info = await page.evaluate((tt) => {
                    const g = window.__zendoriaGame;
                    const p = (g.pillars || []).find((pp) => Math.round(pp.x) === tt.x && Math.round(pp.y) === tt.y);
                    return p ? { destroyed: !!p.destroyed, hp: p.health } : { destroyed: true };
                }, t);
                if (info.destroyed) { destroyed = true; break; }
                const dxp = t.x + 8 - (st.px + 16), dyp = t.y + 16 - (st.py + 20);
                if (Math.hypot(dxp, dyp) > 34) {
                    const k = Math.abs(dxp) >= Math.abs(dyp) ? (dxp >= 0 ? 'KeyD' : 'KeyA') : (dyp >= 0 ? 'KeyS' : 'KeyW');
                    await page.keyboard.down(k); await page.waitForTimeout(120); await page.keyboard.up(k);
                } else {
                    const k = Math.abs(dxp) >= Math.abs(dyp) ? (dxp >= 0 ? 'KeyD' : 'KeyA') : (dyp >= 0 ? 'KeyS' : 'KeyW');
                    await page.keyboard.down(k); await page.waitForTimeout(60); await page.keyboard.up(k);
                    await page.keyboard.press('KeyJ'); swings++;
                    await page.waitForTimeout(260);
                }
            }
            if (destroyed) { split(`pillar down (${swings} swings)`); await shot(`pillar_${guard}_down`); }
            s = await snap(page);
        }
        s = await snap(page);
        reportBits.push(`After pillars: left=${s.pillarsLeft}/${s.pillarsTotal} relic=${s.relic} hp=${s.hp} level=${s.level} boss=${s.bossState}`);

        // === Sandworm ===
        if (s.relic && s.pillarsLeft === 0) {
            const bT0 = Date.now();
            while (Date.now() - bT0 < 8000) {
                s = await snap(page);
                if (s.bossState !== 'none') break;
                await page.waitForTimeout(400);
            }
            split(`boss trigger: ${s.bossState}`);
            await shot('boss_triggered');
            if (s.bossState === 'preparing' || s.bossState === 'fighting') {
                const fT0 = Date.now();
                let fightOutcome = 'timeout';
                while (Date.now() - fT0 < 100000 && timeLeft() > 12000) {
                    const f = await snap(page);
                    if (!f) break;
                    if (f.dead) {
                        await shot('worm_killed_me');
                        fightOutcome = 'died';
                        s = await handleDeath(page, 'sandworm');
                        break;
                    }
                    if (f.bossState !== 'fighting' && f.bossState !== 'preparing') { fightOutcome = f.bossState; break; }
                    const worm = await page.evaluate(() => {
                        const b = window.__zendoriaGame.sandwormBoss;
                        return b ? { x: Math.round(b.x), y: Math.round(b.y), hp: b.health, state: b.state } : null;
                    });
                    if (worm && worm.state !== 'dead') {
                        const dxw = worm.x - (f.px + 16), dyw = worm.y - (f.py + 20);
                        const dw = Math.hypot(dxw, dyw);
                        if (dw > 70) {
                            const k = Math.abs(dxw) >= Math.abs(dyw) ? (dxw >= 0 ? 'KeyD' : 'KeyA') : (dyw >= 0 ? 'KeyS' : 'KeyW');
                            await page.keyboard.down(k); await page.keyboard.press('Shift'); await page.waitForTimeout(280); await page.keyboard.up(k);
                        } else {
                            await page.keyboard.press('KeyJ');
                            await page.waitForTimeout(120);
                            const k = ['KeyA', 'KeyD', 'KeyW', 'KeyS'][Math.floor(Math.random() * 4)];
                            await page.keyboard.down(k); await page.keyboard.press('Shift'); await page.waitForTimeout(200); await page.keyboard.up(k);
                        }
                    } else { await page.waitForTimeout(300); }
                }
                reportBits.push(`Sandworm fight outcome: ${fightOutcome} after ${(((Date.now()) - fT0) / 1000).toFixed(1)}s`);
                await shot('after_worm_fight');
                if (fightOutcome === 'victory' || fightOutcome === 'none') split('SANDWORM DOWN?');
            }
        }

        const fin = await snap(page);
        await shot('final');
        reportBits.push(`Final: ${JSON.stringify(fin)}`);
        split('run 3 end');
        status = 'COMPLETED SCRIPT';
    } catch (err) {
        log('FATAL:', err.message);
        findings.push({ sev: 'high', title: 'Run 3 script crashed', detail: err.message });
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
