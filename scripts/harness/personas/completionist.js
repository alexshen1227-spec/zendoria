// COMPLETIONIST persona — reachability audit of recently-grounded content.
// Teleports NEAR each site (allowed for coverage), then does the final
// approach ON FOOT with real key presses and real E interactions.
// Run: node scripts/harness/personas/completionist.js
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '../../../production/playtests/personas/2026-06-11-m1/completionist');
fs.mkdirSync(OUT, { recursive: true });

// Hard time-box: 8 minutes.
const TIMEBOX_MS = 8 * 60 * 1000;
const killer = setTimeout(() => {
    console.error('TIMEBOX EXCEEDED — hard stop.');
    try { fs.writeFileSync(path.join(OUT, 'TIMEBOX.txt'), 'hard stop at 8min'); } catch (e) {}
    process.exit(2);
}, TIMEBOX_MS);

const consoleErrors = [];
const findings = [];   // { site, verdict, note }
const transcript = []; // dialogue lines captured
let shotIdx = 0;

function pad2(n) { return String(n).padStart(2, '0'); }

async function shot(page, label) {
    shotIdx += 1;
    const file = `${pad2(shotIdx)}_${label}.png`;
    await page.screenshot({ path: path.join(OUT, file) });
    console.log(`[shot] ${file}`);
    return file;
}

async function getState(page) {
    return page.evaluate(() => {
        const g = window.__zendoriaGame;
        if (!g || !g.player) return null;
        return {
            realm: g.currentRealmId,
            x: g.player.x, y: g.player.y,
            cx: g.player.cx, cy: g.player.cy,
            hp: g.player.health,
            dead: !!g.deathState,
            dialog: !!g.dialog,
            lore: g.activeLoreReadout ? (g.activeLoreReadout.title || true) : null,
            started: !!g.started,
        };
    });
}

// Teleport (allowed for coverage). Sets the player CENTER at (cx, cy).
async function warpCenter(page, cx, cy) {
    await page.evaluate(({ cx, cy }) => {
        const g = window.__zendoriaGame;
        const p = g.player;
        p.x = cx - 16; p.y = cy - 20;
        p.cx = cx; p.cy = cy;
        g._refreshEntityColliders();
    }, { cx, cy });
    await page.waitForTimeout(350);
}

async function switchRealm(page, realmId) {
    await page.evaluate((rid) => window.__zendoriaGame._switchRealm(rid, 'start'), realmId);
    await page.waitForTimeout(600);
    const st = await getState(page);
    if (!st || st.realm !== realmId) {
        findings.push({ site: `switchRealm(${realmId})`, verdict: 'FAIL', note: `realm is '${st && st.realm}'` });
        return false;
    }
    console.log(`[realm] now in ${realmId} at (${Math.round(st.cx)},${Math.round(st.cy)})`);
    return true;
}

// Walk ON FOOT toward target player-center (tx, ty) with real keys.
// Dominant-axis hold ~380ms; stuck => perpendicular nudge; returns result.
async function walkTo(page, tx, ty, label, tol = 12, maxIter = 26) {
    let stuckCount = 0;
    let lastDist = Infinity;
    for (let i = 0; i < maxIter; i++) {
        const st = await getState(page);
        if (!st) return { ok: false, reason: 'no-state' };
        if (st.dead) return { ok: false, reason: 'died', at: st };
        const dx = tx - st.cx;
        const dy = ty - st.cy;
        const dist = Math.hypot(dx, dy);
        if (dist <= tol) return { ok: true, at: st, iters: i };
        if (dist >= lastDist - 3) stuckCount += 1; else stuckCount = 0;
        lastDist = dist;
        if (stuckCount >= 3) {
            // Try perpendicular axis for 600ms.
            const perp = Math.abs(dx) >= Math.abs(dy)
                ? (dy >= 0 ? 'KeyS' : 'KeyW')
                : (dx >= 0 ? 'KeyD' : 'KeyA');
            await page.keyboard.down(perp);
            await page.waitForTimeout(600);
            await page.keyboard.up(perp);
            const st2 = await getState(page);
            const dist2 = Math.hypot(tx - st2.cx, ty - st2.cy);
            if (dist2 >= lastDist - 3) {
                const file = await shot(page, `STUCK_${label}`);
                return { ok: false, reason: 'stuck', at: st2, shot: file };
            }
            stuckCount = 0;
            continue;
        }
        const key = Math.abs(dx) >= Math.abs(dy)
            ? (dx >= 0 ? 'KeyD' : 'KeyA')
            : (dy >= 0 ? 'KeyS' : 'KeyW');
        // Shorter holds when close for precision.
        const hold = dist > 90 ? 380 : (dist > 35 ? 200 : 90);
        await page.keyboard.down(key);
        await page.waitForTimeout(hold);
        await page.keyboard.up(key);
        await page.waitForTimeout(60);
    }
    const st = await getState(page);
    const file = await shot(page, `STUCK_${label}`);
    return { ok: false, reason: 'maxIter', at: st, shot: file };
}

// Walk a series of waypoints (player-center coords).
async function walkPath(page, points, label, tol = 14) {
    for (let i = 0; i < points.length; i++) {
        const [px, py] = points[i];
        const finalLeg = i === points.length - 1;
        const r = await walkTo(page, px, py, `${label}_wp${i}`, finalLeg ? tol : 18);
        if (!r.ok) return r;
    }
    return { ok: true };
}

// Read live lore stone info by id.
async function stoneInfo(page, id) {
    return page.evaluate((sid) => {
        const g = window.__zendoriaGame;
        const s = (g.loreStones || []).find(st => st && st.id === sid);
        return s ? { id: s.id, x: s.x, y: s.y, read: !!s.read, title: s.title } : null;
    }, id);
}

// Real-key E interaction with a lore stone. Player must already be adjacent.
async function pressEAndCheckLore(page, id) {
    await page.keyboard.press('KeyE');
    await page.waitForTimeout(450);
    const st = await getState(page);
    const info = await stoneInfo(page, id);
    return { loreOpen: !!(st && st.lore), read: !!(info && info.read), loreTitle: st && st.lore };
}

// Dismiss any open lore readout / dialog by waiting + Space.
async function settleUI(page) {
    for (let i = 0; i < 14; i++) {
        const st = await getState(page);
        if (!st || (!st.dialog && !st.lore)) return;
        await page.keyboard.press('Space');
        await page.waitForTimeout(350);
    }
}

// Talk to a live NPC (found by name fragment): walk to its live position
// on foot, press E, capture dialogue pages with Space.
async function talkTo(page, nameFrag, label) {
    const npc = await page.evaluate((frag) => {
        const g = window.__zendoriaGame;
        const n = (g.npcs || []).find(n => n && ((n.name || '').toLowerCase().includes(frag) || (n.id || '').toLowerCase().includes(frag)));
        return n ? { id: n.id, name: n.name, x: n.x, y: n.y } : null;
    }, nameFrag.toLowerCase());
    if (!npc) return { ok: false, reason: 'npc-not-found' };
    // Approach to just below the NPC center.
    const targets = [[npc.x + 16, npc.y + 42], [npc.x - 8, npc.y + 20], [npc.x + 40, npc.y + 20]];
    let lastWalk = null;
    for (const [txp, typ] of targets) {
        lastWalk = await walkTo(page, txp, typ, `${label}_approach`, 14);
        await page.keyboard.press('KeyE');
        await page.waitForTimeout(500);
        const st = await getState(page);
        if (st && st.dialog) {
            // Capture dialogue pages.
            const lines = [];
            for (let i = 0; i < 8; i++) {
                const d = await page.evaluate(() => {
                    const g = window.__zendoriaGame;
                    if (!g.dialog) return null;
                    try { return JSON.stringify(g.dialog).slice(0, 600); } catch (e) { return 'unserializable'; }
                });
                if (!d) break;
                lines.push(d);
                await page.keyboard.press('Space');
                await page.waitForTimeout(320);
            }
            transcript.push({ npc: npc.name, label, lines });
            return { ok: true, npc, lines, walk: lastWalk };
        }
        if (lastWalk && !lastWalk.ok) break; // can't reach; don't spin
    }
    return { ok: false, reason: lastWalk && !lastWalk.ok ? `walk-${lastWalk.reason}` : 'no-dialog', npc, walk: lastWalk };
}

function record(site, verdict, note) {
    findings.push({ site, verdict, note });
    console.log(`[${verdict}] ${site} — ${note}`);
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
        page.on('console', (msg) => {
            if (msg.type() === 'error') { consoleErrors.push(msg.text()); console.error(`PAGE ERR: ${msg.text()}`); }
        });
        page.on('pageerror', (err) => { consoleErrors.push(`UNCAUGHT: ${err.message}`); console.error(`PAGE UNCAUGHT: ${err.message}`); });
        await page.setViewportSize({ width: 820, height: 760 });
        await page.goto('http://127.0.0.1:8765/?dev=1&resetSave=1');
        await page.waitForTimeout(3000);
        await shot(page, 'title');

        // Start new game, skip cinematic.
        await page.keyboard.press('Enter');
        await page.waitForTimeout(1500);
        for (let i = 0; i < 5; i++) { await page.keyboard.press('Space'); await page.waitForTimeout(450); }
        let st = await getState(page);
        for (let i = 0; i < 10 && (!st || !st.started); i++) {
            await page.keyboard.press('Space');
            await page.waitForTimeout(600);
            st = await getState(page);
        }
        if (!st) { record('boot', 'FAIL', 'game object never appeared'); throw new Error('no game'); }
        console.log(`[boot] started=${st.started} realm=${st.realm} at (${Math.round(st.cx)},${Math.round(st.cy)})`);

        // Persona-allowed: survivability only.
        await page.evaluate(() => { const g = window.__zendoriaGame; g.player.maxHealth = 999; g.player.health = 999; });
        await shot(page, 'game_started');

        // ---- SITE 1: Driftmere reef lore stones --------------------------
        const reefStones = [
            ['lore-driftmere-03', 824, 318],
            ['lore-driftmere-04', 1160, 398],
            ['lore-driftmere-05', 808, 750],
            ['lore-driftmere-07', 1384, 590],
            ['lore-driftmere-15', 1256, 718],
            ['lore-driftmere-20', 904, 1086],
        ];
        for (const [id, sx, sy] of reefStones) {
            const info = await stoneInfo(page, id);
            if (!info) { record(id, 'FAIL', 'stone not present in game.loreStones'); continue; }
            // Warp onto the shoal ~26px west of the stone, walk the rest.
            await warpCenter(page, info.x - 26, info.y + 8);
            await page.waitForTimeout(250);
            let s2 = await getState(page);
            if (s2.dead) { record(id, 'FAIL', `DROWNED on warp-in at (${info.x - 26},${info.y + 8}) — shoal pad missing?`); await recoverFromDeath(page); continue; }
            await shot(page, `${id}_before`);
            const w = await walkTo(page, info.x + 9, info.y + 10, id, 12);
            if (!w.ok) {
                record(id, 'FAIL', `final approach failed (${w.reason}) at (${Math.round(w.at ? w.at.cx : -1)},${Math.round(w.at ? w.at.cy : -1)})`);
                continue;
            }
            const r = await pressEAndCheckLore(page, id);
            await shot(page, `${id}_after`);
            if (r.read || r.loreOpen) record(id, 'PASS', `lore panel opened (title=${r.loreTitle}), read=${r.read}, walked ${w.iters} steps on shoal`);
            else record(id, 'FAIL', 'stood at stone, pressed E, no lore panel and stone not marked read');
            await settleUI(page);
        }

        // ---- SITE 2: Frontier Tidereach Lagoon ---------------------------
        if (await switchRealm(page, 'frontier')) {
            await page.evaluate(() => { const g = window.__zendoriaGame; g.player.maxHealth = 999; g.player.health = 999; });
            // Report crystal kinds (pearl-crystal known issue).
            const kinds = await page.evaluate(() => (window.__zendoriaGame.crystals || []).map(c => c.kind));
            const kindSet = [...new Set(kinds)];
            record('frontier-crystal-kinds', kindSet.includes('pearl') ? 'PASS' : 'INFO', `kinds present: [${kindSet.join(', ')}] (count=${kinds.length}); 'pearl' kind ${kindSet.includes('pearl') ? 'EXISTS' : 'DOES NOT EXIST'}`);

            // Duststeppe shore start.
            await warpCenter(page, 114 * 16 + 8, 104 * 16 + 8);
            let s3 = await getState(page);
            if (s3.dead) { record('lagoon-shore-start', 'FAIL', 'drowned at causeway start (114,104)'); await recoverFromDeath(page); }
            await shot(page, 'lagoon_shore_start');

            // Leg A: causeway to Osric (entirely on foot).
            const osric = await talkTo(page, 'osric', 'osric');
            await shot(page, 'osric_after');
            if (osric.ok) record('causeway-to-osric + Osric talk', 'PASS', `walked causeway, dialog opened. NPC at (${osric.npc.x},${osric.npc.y})`);
            else record('causeway-to-osric + Osric talk', 'FAIL', `${osric.reason}${osric.walk && osric.walk.at ? ` at (${Math.round(osric.walk.at.cx)},${Math.round(osric.walk.at.cy)})` : ''}`);
            await settleUI(page);

            // Leg B: lore-frontier-16 (on the way south).
            const f16 = await stoneInfo(page, 'lore-frontier-16');
            if (f16) {
                await shot(page, 'f16_before');
                const w16 = await walkTo(page, f16.x + 9, f16.y + 10, 'f16', 12);
                if (w16.ok) {
                    const r16 = await pressEAndCheckLore(page, 'lore-frontier-16');
                    await shot(page, 'f16_after');
                    record('lore-frontier-16', (r16.read || r16.loreOpen) ? 'PASS' : 'FAIL', `loreOpen=${r16.loreOpen} read=${r16.read}`);
                } else record('lore-frontier-16', 'FAIL', `walk ${w16.reason} at (${Math.round(w16.at.cx)},${Math.round(w16.at.cy)}) — possible water gap`);
                await settleUI(page);
            } else record('lore-frontier-16', 'FAIL', 'not in loreStones');

            // Leg C: second causeway south to Sable.
            const sableLeg = await walkPath(page, [[1968, 1728], [2010, 1770]], 'to_sable', 20);
            const sable = await talkTo(page, 'sable', 'sable');
            await shot(page, 'sable_after');
            if (sable.ok && sableLeg.ok) record('causeway-to-sable + Sable talk', 'PASS', 'second causeway walkable, dialog opened');
            else record('causeway-to-sable + Sable talk', sable.ok ? 'WARN' : 'FAIL', `causewayLeg=${sableLeg.ok ? 'ok' : sableLeg.reason}, talk=${sable.ok ? 'ok' : sable.reason}`);
            await settleUI(page);

            // Leg D: lore-frontier-17 on the south islet edge.
            const f17 = await stoneInfo(page, 'lore-frontier-17');
            if (f17) {
                await shot(page, 'f17_before');
                const w17 = await walkTo(page, f17.x + 9, f17.y + 10, 'f17', 12);
                if (w17.ok) {
                    const r17 = await pressEAndCheckLore(page, 'lore-frontier-17');
                    await shot(page, 'f17_after');
                    record('lore-frontier-17', (r17.read || r17.loreOpen) ? 'PASS' : 'FAIL', `loreOpen=${r17.loreOpen} read=${r17.read}`);
                } else record('lore-frontier-17', 'FAIL', `walk ${w17.reason} at (${Math.round(w17.at.cx)},${Math.round(w17.at.cy)}) — possible water gap`);
                await settleUI(page);
            } else record('lore-frontier-17', 'FAIL', 'not in loreStones');

            // Leg E: pearl-bed shrine (walk from Sable islet to the shoal).
            await shot(page, 'shrine_before');
            const wsh = await walkTo(page, 122 * 16 + 17, 116 * 16 + 24, 'pearl_shrine', 14);
            if (wsh.ok) {
                await page.keyboard.press('KeyE');
                await page.waitForTimeout(500);
                await shot(page, 'shrine_after');
                const shrineState = await page.evaluate(() => {
                    const g = window.__zendoriaGame;
                    const s = (g.shrines || []).find(s => s.id === 'shrine-frontier-pearl-bed');
                    return s ? JSON.stringify({ used: s.used, cooldown: s.cooldown }).slice(0, 200) : 'shrine-not-found';
                });
                record('pearl-bed-shrine', 'PASS', `reached on foot, E pressed, shrine=${shrineState}`);
            } else {
                record('pearl-bed-shrine', 'FAIL', `walk ${wsh.reason} at (${Math.round(wsh.at.cx)},${Math.round(wsh.at.cy)}) — water gap between Sable islet and shrine shoal?`);
            }
            await settleUI(page);

            // ---- SITE 3: Carnival islet ----------------------------------
            await warpCenter(page, 158 * 16 + 8, 84 * 16 + 8);
            let s4 = await getState(page);
            if (s4.dead) { record('carnival-spur-start', 'FAIL', 'drowned at road spur (158,84)'); await recoverFromDeath(page); }
            await shot(page, 'carnival_spur_start');
            const carn = await talkTo(page, 'carnival', 'carnival');
            await shot(page, 'carnival_after');
            if (carn.ok) record('carnival-islet + master talk', 'PASS', `walked spur, dialog opened. NPC at (${carn.npc.x},${carn.npc.y})`);
            else record('carnival-islet + master talk', 'FAIL', `${carn.reason}${carn.walk && carn.walk.at ? ` stopped at (${Math.round(carn.walk.at.cx)},${Math.round(carn.walk.at.cy)})` : ''}`);
            await settleUI(page);

            // ---- SITE 4: Ila the herbalist -------------------------------
            await warpCenter(page, 69 * 16 + 8, 67 * 16 + 8); // lily-route pad
            let s5 = await getState(page);
            if (s5.dead) { record('ila-lily-start', 'FAIL', 'drowned at lily pad (69,67)'); await recoverFromDeath(page); }
            await shot(page, 'ila_before');
            const ila = await talkTo(page, 'ila', 'ila');
            await shot(page, 'ila_after');
            if (ila.ok) record('Ila herbalist (lily route)', 'PASS', `reached on foot from lily pad, dialog opened. NPC at (${ila.npc.x},${ila.npc.y})`);
            else record('Ila herbalist (lily route)', 'FAIL', `${ila.reason}${ila.walk && ila.walk.at ? ` stopped at (${Math.round(ila.walk.at.cx)},${Math.round(ila.walk.at.cy)})` : ''} — water gap on lily route?`);
            await settleUI(page);
        }

        // ---- SITE 5: Submerged DROWNED CHOIR STONE -----------------------
        if (await switchRealm(page, 'submerged')) {
            await page.evaluate(() => { const g = window.__zendoriaGame; g.player.maxHealth = 999; g.player.health = 999; });
            const s14 = await stoneInfo(page, 'lore-submerged-14');
            if (!s14) record('lore-submerged-14', 'FAIL', 'not in loreStones');
            else {
                await shot(page, 'submerged_start');
                // Waypoints: entry hall -> corridor -> sanctum -> corridor -> choir -> east.
                const route = [
                    [280, 160],   // entry hall, corridor mouth
                    [280, 300],   // through corridor into sanctum
                    [280, 368],   // sanctum south, second corridor mouth
                    [280, 440],   // through corridor into choir
                    [s14.x + 9, s14.y + 12], // east along choir top row to the stone
                ];
                const wsub = await walkPath(page, route, 'choir_stone', 12);
                if (wsub.ok) {
                    await shot(page, 'sub14_before');
                    const r14 = await pressEAndCheckLore(page, 'lore-submerged-14');
                    await shot(page, 'sub14_after');
                    record('lore-submerged-14 DROWNED CHOIR STONE', (r14.read || r14.loreOpen) ? 'PASS' : 'FAIL',
                        `loreOpen=${r14.loreOpen} read=${r14.read} (stone at ${s14.x},${s14.y})`);
                } else {
                    record('lore-submerged-14 DROWNED CHOIR STONE', 'FAIL', `walk ${wsub.reason} at (${Math.round(wsub.at.cx)},${Math.round(wsub.at.cy)}) — still sealed/unreachable?`);
                }
                await settleUI(page);
            }
        }
    } catch (err) {
        console.error('RUN FAILED:', err);
        findings.push({ site: 'run', verdict: 'FAIL', note: `script error: ${err.message}` });
    } finally {
        if (browser) await browser.close().catch(() => {});
    }

    // Write report.
    const lines = [];
    lines.push('# Completionist persona — reachability audit (2026-06-11, M1)');
    lines.push('');
    lines.push('## Site results');
    lines.push('');
    for (const f of findings) lines.push(`- **${f.verdict}** — ${f.site}: ${f.note}`);
    lines.push('');
    lines.push('## Dialogue transcript (raw)');
    lines.push('');
    for (const t of transcript) {
        lines.push(`### ${t.npc} (${t.label})`);
        for (const l of t.lines) lines.push(`- \`${l}\``);
        lines.push('');
    }
    lines.push('## Console errors');
    lines.push('');
    if (consoleErrors.length === 0) lines.push('- none captured');
    for (const e of consoleErrors) lines.push(`- ${e}`);
    fs.writeFileSync(path.join(OUT, 'report.md'), lines.join('\n'));
    fs.writeFileSync(path.join(OUT, 'run_log.json'), JSON.stringify({ findings, consoleErrors, transcript }, null, 2));
    console.log('REPORT WRITTEN:', path.join(OUT, 'report.md'));
    clearTimeout(killer);
    process.exit(0);
}

// Death-screen recovery: Reload is pre-selected; confirm with Space/Enter.
async function recoverFromDeath(page) {
    for (let i = 0; i < 6; i++) {
        await page.keyboard.press('Space');
        await page.waitForTimeout(800);
        const st = await getState(page);
        if (st && !st.dead) {
            await page.evaluate(() => { const g = window.__zendoriaGame; g.player.maxHealth = 999; g.player.health = 999; });
            return true;
        }
    }
    return false;
}

run();
