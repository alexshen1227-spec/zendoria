// Read-only tile probe: prints ASCII maps of the regions under test so the
// completionist run can pick legal warp-in points and detect real water gaps.
const { chromium } = require('playwright-core');

const killer = setTimeout(() => { console.error('TIMEBOX'); process.exit(2); }, 3 * 60 * 1000);

async function run() {
    let browser;
    try { browser = await chromium.launch({ headless: true, channel: 'chrome' }); }
    catch (e) {
        try { browser = await chromium.launch({ headless: true, channel: 'msedge' }); }
        catch (e2) { browser = await chromium.launch({ headless: true }); }
    }
    const page = await browser.newPage();
    await page.setViewportSize({ width: 820, height: 760 });
    await page.goto('http://127.0.0.1:8765/?dev=1&resetSave=1');
    await page.waitForTimeout(3000);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1500);
    for (let i = 0; i < 6; i++) { await page.keyboard.press('Space'); await page.waitForTimeout(350); }

    async function dump(realm, c0, r0, c1, r1, label) {
        await page.evaluate((rid) => window.__zendoriaGame._switchRealm(rid, 'start'), realm);
        await page.waitForTimeout(500);
        const grid = await page.evaluate(({ c0, r0, c1, r1 }) => {
            const w = window.__zendoriaGame.world;
            const rows = [];
            for (let r = r0; r <= r1; r++) {
                let line = '';
                for (let c = c0; c <= c1; c++) line += String(w.tileAt(c, r));
                rows.push(line);
            }
            return rows;
        }, { c0, r0, c1, r1 });
        console.log(`\n=== ${label} (${realm}) cols ${c0}-${c1}, rows ${r0}-${r1} ===`);
        console.log('     ' + Array.from({ length: c1 - c0 + 1 }, (_, i) => (c0 + i) % 10).join(''));
        grid.forEach((line, i) => console.log(String(r0 + i).padStart(3) + '  ' + line));
    }

    // Driftmere failed stones: 03 (51,19), 04 (72,24), 05 (50,46), 07 (86.5,37)
    await dump('driftmere', 46, 14, 58, 24, 'lore-03 pad');
    await dump('driftmere', 67, 20, 77, 28, 'lore-04 pad');
    await dump('driftmere', 45, 42, 55, 50, 'lore-05 pad');
    await dump('driftmere', 81, 32, 91, 41, 'lore-07 pad');
    // Frontier lagoon: shore->causeway->islets->shrine
    await dump('frontier', 108, 100, 135, 120, 'Tidereach lagoon');
    // Frontier lily route to Ila
    await dump('frontier', 62, 60, 80, 72, 'lily route to Ila');
    // Submerged entry hall (NPC block diagnosis is separate; tiles here)
    await dump('submerged', 4, 2, 31, 30, 'entry->sanctum->choir');
    await browser.close();
    clearTimeout(killer);
    process.exit(0);
}
run().catch(e => { console.error(e); process.exit(1); });
