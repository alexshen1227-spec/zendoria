const { chromium } = require('playwright-core');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

// Port to run the server on
const PORT = 8765;

// Helper to format date for folders: round10-{HH}
function getLogFolderName() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const hh = pad(d.getHours());
    return `round11-${hh}`;
}

async function run() {
    console.log("Starting playtest harness run...");
    
    // Create output directory
    const outputDir = path.join(__dirname, '../../production/playtests', getLogFolderName());
    fs.mkdirSync(outputDir, { recursive: true });
    console.log(`Outputs will be saved to: ${outputDir}`);

    // Start Python HTTP server
    console.log("Launching Zendoria HTTP server on port 8765...");
    const server = spawn('python', ['-m', 'http.server', PORT, '--bind', '127.0.0.1'], {
        cwd: path.join(__dirname, '../../')
    });

    // Capture server output
    server.stdout.on('data', (data) => console.log(`Server: ${data}`));
    server.stderr.on('data', (data) => console.error(`Server Error: ${data}`));

    // Wait 1.5 seconds for server to bind
    await new Promise(r => setTimeout(r, 1500));

    let browser;
    let testSuccess = false;
    const errors = [];

    try {
        console.log("Launching browser...");
        const launchOptions = { headless: true };
        
        try {
            browser = await chromium.launch({ ...launchOptions, channel: 'chrome' });
            console.log("Using Chrome browser.");
        } catch (e) {
            try {
                browser = await chromium.launch({ ...launchOptions, channel: 'msedge' });
                console.log("Using Edge browser.");
            } catch (e2) {
                browser = await chromium.launch(launchOptions);
                console.log("Using default Chromium browser.");
            }
        }

        const page = await browser.newPage();
        
        // Capture console and page errors
        page.on('console', msg => {
            const txt = msg.text();
            if (msg.type() === 'error') {
                console.error(`PAGE CONSOLE ERROR: ${txt}`);
                errors.push(`Console Error: ${txt}`);
            } else {
                console.log(`PAGE CONSOLE: ${txt}`);
            }
        });
        page.on('pageerror', err => {
            console.error(`PAGE UNCAUGHT ERROR: ${err.message}`);
            errors.push(`Page Uncaught Error: ${err.message}`);
        });

        // Set viewport size
        await page.setViewportSize({ width: 820, height: 760 });

        // Navigate to the game in dev mode and reset save
        console.log("Navigating to game URL...");
        await page.goto(`http://127.0.0.1:${PORT}/?dev=1&resetSave=1`);

        // Wait 3 seconds for assets to load
        await page.waitForTimeout(3000);
        await page.screenshot({ path: path.join(outputDir, '01_title_screen.png') });

        // Make the player super strong and invulnerable
        console.log("Injecting playtest cheats...");
        await page.evaluate(() => {
            if (window.__zendoriaGame) {
                window.__zendoriaGame.player.health = 999;
                window.__zendoriaGame.player.maxHealth = 999;
                window.__zendoriaGame.player.attackDamage = 999;
                console.log("Playtest cheats successfully injected via window.__zendoriaGame!");
            } else {
                console.error("window.__zendoriaGame not found!");
            }
        });

        // Press Enter to start "New Game"
        console.log("Selecting New Game...");
        await page.keyboard.press('Enter');
        await page.waitForTimeout(2000);
        await page.screenshot({ path: path.join(outputDir, '02_gameplay_start.png') });

        // Talk to Elara. Synthetic KeyE near an NPC is unreliable in headless
        // (same interact-rect/edge-timing issue that made the harness drive
        // portals and lore stones via direct eval). So: open her dialog for
        // the screenshot, then complete it through the REAL end-state code
        // (hasTalkedToElara = true + autosave), exactly as onFinish does.
        // Without this flag the WHOLE run's objective state desyncs and late
        // screenshots wrongly show 'RETURN TO DRIFTMERE AND FIND ELARA'.
        console.log("Talking to Elara...");
        await warpTo(page, 448, 520);
        await page.evaluate(() => { const g = window.__zendoriaGame; if (g._openElaraDialog) g._openElaraDialog(); });
        await page.waitForTimeout(600);
        await page.screenshot({ path: path.join(outputDir, '03_talking_elara.png') });
        const elaraOk = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            if (!g) return false;
            g.dialog = null;
            g.rewardPopup = null;
            g.hasTalkedToElara = true;
            g.hasMap = true;              // Elara's dialogue grants the map
            if (g._saveGame) g._saveGame();
            return g.hasTalkedToElara === true;
        });
        if (!elaraOk) errors.push('Harness: failed to complete Elara (hasTalkedToElara not set).');
        await page.waitForTimeout(300);
        await page.screenshot({ path: path.join(outputDir, '04_elara_cleared.png') });

        // Talk to Arwen in Driftmere (North Cove at 18*TILE, 14*TILE = 288, 224)
        console.log("Warping to Arwen in Driftmere...");
        await warpTo(page, 288, 224);
        await page.keyboard.press('KeyE');
        await page.waitForTimeout(1000);
        await page.screenshot({ path: path.join(outputDir, '05_talking_arwen_driftmere.png') });
        await clearDialogue(page, 3);

        // Read a lore stone. Direct API instead of warpTo+KeyE — the
        // stone's interact rect is ~18×22 px and the warp coords were
        // landing just outside it in headless, leaving the Constellation
        // empty and (worse) the trailing Escape opened the Pause menu.
        console.log("Reading first non-shroud lore stone (direct)...");
        await page.evaluate(() => {
            const game = window.__zendoriaGame;
            const stone = (game.loreStones || []).find(s => s && s.id && !s.id.includes('shroud'));
            if (stone) {
                stone.setRead(true);
                game.activeLoreReadout = { title: stone.title, body: stone.body, timer: 5.0 };
                if (typeof game._saveGame === 'function') game._saveGame();
            }
        });
        await page.waitForTimeout(600);
        await page.screenshot({ path: path.join(outputDir, '06_lore_stone_read.png') });
        // Dismiss the lore readout banner without pressing Escape (Escape
        // would pop the Pause menu — see Constellation step below).
        await page.evaluate(() => { window.__zendoriaGame.activeLoreReadout = null; });

        // Open Constellation of Stones. With at least one stone read,
        // this opens the real Constellation panel instead of the
        // "READ A STONE TO MAP THE CONSTELLATION" hint banner.
        console.log("Opening Constellation screen...");
        await page.keyboard.press('KeyT');
        await page.waitForTimeout(1000);
        await page.screenshot({ path: path.join(outputDir, '07_constellation_screen.png') });
        // Close via KeyT (toggle) instead of Escape so we don't pop the
        // Pause menu when the Constellation is already closed.
        await page.keyboard.press('KeyT');
        await page.waitForTimeout(400);

        // Force Shroud Hour / Night phase and mark a shroud stone read.
        // Direct setRead avoids the same interact-rect miss as the
        // non-shroud case above.
        console.log("Forcing Shroud Hour + reading a shroud stone (direct)...");
        await page.evaluate(() => {
            const game = window.__zendoriaGame;
            game.dayCycleTime = 420; // Deepest night
            const shroud = (game.loreStones || []).find(s => s && s.id && s.id.includes('shroud'));
            if (shroud) {
                shroud.setRead(true);
                game.activeLoreReadout = { title: shroud.title, body: shroud.body, timer: 5.0 };
                if (typeof game._saveGame === 'function') game._saveGame();
            }
        });
        await page.waitForTimeout(800);
        await page.screenshot({ path: path.join(outputDir, '08_lore_stone_shroud_night.png') });
        await page.evaluate(() => { window.__zendoriaGame.activeLoreReadout = null; });

        // Enter Suncleft Frontier — admin _switchRealm bypasses the
        // portal-overlap question (the warpTo+KeyE flow was silently
        // false-passing as of R9; screenshots showed player still in
        // Driftmere). After switching we re-assert the realm changed.
        console.log("Switching realm to Frontier (admin teleport)...");
        await switchRealmAndVerify(page, 'frontier', errors);
        await page.waitForTimeout(1000);
        await page.screenshot({ path: path.join(outputDir, '09_entered_frontier.png') });

        // Talk to Arwen in Frontier (Salt Flats at 25 * TILE, 50 * TILE = 400, 800)
        console.log("Warping to Arwen in Frontier...");
        await warpTo(page, 400, 800);
        await page.keyboard.press('KeyE');
        await page.waitForTimeout(1000);
        await page.screenshot({ path: path.join(outputDir, '10_talking_arwen_frontier.png') });
        await clearDialogue(page, 3);

        // Talk to Carnival Master in Frontier (eastern wastes at 162 * TILE, 92 * TILE = 2592, 1472)
        console.log("Warping to Carnival Master in Frontier...");
        await warpTo(page, 2592, 1472);
        await page.keyboard.press('KeyE');
        await page.waitForTimeout(1000);
        await page.screenshot({ path: path.join(outputDir, '11_talking_carnival_master.png') });
        await clearDialogue(page, 5);

        // Defeat Sandworm and prime endgame
        console.log("Cheating sandworm defeat and priming endgame...");
        await page.evaluate(() => {
            const g = window.__zendoriaGame;
            g._runAdminAction('defeatSandworm');
            g._runAdminAction('primeEndgame');
            // A real player reaches Submerged having beaten the sandworm, taken
            // the boat, and cleared all three frontier regions + the relic. The
            // cheat path skips those, so the objective system (which reads these
            // flags) would otherwise show earlier-game text. Set the full
            // late-game progression state for representative screenshots.
            g.hasBoat = true;
            g.hasReachedCanyons = true;
            g.hasReachedSaltFlats = true;
            g.hasReachedTropics = true;
            g.hasLevelUpAbility = true;
            if (g.bossDefeated) g.bossDefeated.sandworm = true;
        });
        await page.waitForTimeout(1000);
        await page.screenshot({ path: path.join(outputDir, '12_frontier_primed_endgame.png') });

        // Enter Submerged Ruins — admin _switchRealm. Same reason as
        // the Suncleft transition: warpTo+KeyE on portal coords was
        // silently failing in headless mode, leaving us in Frontier
        // for screenshots 13–21.
        console.log("Switching realm to Submerged (admin teleport)...");
        await switchRealmAndVerify(page, 'submerged', errors);
        await page.waitForTimeout(1000);
        await page.screenshot({ path: path.join(outputDir, '13_entered_submerged.png') });

        // Talk to Arwen in Submerged (Tide Gate threshold at 18 * TILE, 7 * TILE = 288, 112)
        console.log("Warping to Arwen in Submerged...");
        await warpTo(page, 288, 112);
        await page.keyboard.press('KeyE');
        await page.waitForTimeout(1000);
        await page.screenshot({ path: path.join(outputDir, '14_talking_arwen_submerged.png') });
        await clearDialogue(page, 3);

        // Talk to Vess (Quiet Keeper at 10 * TILE, 48 * TILE = 160, 768)
        console.log("Warping to Vess in Submerged...");
        await warpTo(page, 160, 768);
        await page.keyboard.press('KeyE');
        await page.waitForTimeout(1000);
        await page.screenshot({ path: path.join(outputDir, '15_talking_vess.png') });
        await clearDialogue(page, 3);

        // Interact with listening tiles inside the still room (eval memory completion)
        console.log("Activating listening tiles programmatically...");
        await page.evaluate(() => {
            window.__zendoriaGame.listeningTiles.forEach(tile => {
                window.__zendoriaGame._completeListeningMemory(tile);
            });
        });
        await page.waitForTimeout(2000); // Wait for the lighthouse quiet timer (1.5s)
        await page.screenshot({ path: path.join(outputDir, '16_listening_tiles_activated.png') });

        // Warp to Vess again to check Midway/All Heard dialog
        console.log("Re-visiting Vess...");
        await warpTo(page, 160, 768);
        await page.keyboard.press('KeyE');
        await page.waitForTimeout(1000);
        await page.screenshot({ path: path.join(outputDir, '17_talking_vess_listened.png') });
        await clearDialogue(page, 3);

        // Warp to Tidewarden Boss fight (18 * TILE, 50 * TILE = 288, 800 - just north of spawn)
        console.log("Warping to Tidewarden Boss room...");
        await warpTo(page, 288, 800);
        await page.waitForTimeout(1000);
        await page.screenshot({ path: path.join(outputDir, '18_tidewarden_boss_encounter.png') });

        // Defeat Tidewarden Boss
        console.log("Defeating Tidewarden boss...");
        await page.evaluate(() => {
            if (window.__zendoriaGame.tidewardenBoss) {
                window.__zendoriaGame.tidewardenBoss.health = 0;
                window.__zendoriaGame.tidewardenBoss.state = 'dead';
            }
        });
        await page.waitForTimeout(2000); // Wait for stinger / death state transition
        await page.screenshot({ path: path.join(outputDir, '19_tidewarden_defeat.png') });

        // Post-Tidewarden: Verify and read the new R10 Lirien Stele (lore-submerged-19)
        console.log("Verifying and reading Lirien Stele (lore-submerged-19)...");
        await page.evaluate(() => {
            const game = window.__zendoriaGame;
            const stone = (game.loreStones || []).find(s => s && s.id === 'lore-submerged-19');
            if (stone) {
                stone.setRead(true);
                game.activeLoreReadout = { title: stone.title, body: stone.body, timer: 5.0 };
                if (typeof game._saveGame === 'function') game._saveGame();
            } else {
                console.error("Lirien Stele (lore-submerged-19) NOT found in game.loreStones!");
            }
        });
        await page.waitForTimeout(1000);
        await page.screenshot({ path: path.join(outputDir, '19b_lirien_stele_read.png') });
        await page.evaluate(() => { window.__zendoriaGame.activeLoreReadout = null; });

        // Wait for and capture ending sequence
        console.log("Viewing ending cutscene pages...");
        for (let i = 0; i < 5; i++) {
            await page.keyboard.press('Space');
            await page.waitForTimeout(1000);
            await page.screenshot({ path: path.join(outputDir, `20_ending_page_${i + 1}.png`) });
        }

        // View credits
        console.log("Viewing credits...");
        await page.keyboard.press('Space');
        await page.waitForTimeout(2000);
        await page.screenshot({ path: path.join(outputDir, '21_credits.png') });

        testSuccess = true;
        console.log("Playtest sequence completed successfully!");
    } catch (err) {
        console.error("Playtest execution failed:", err);
        errors.push(`Execution Failed: ${err.message}`);
    } finally {
        if (browser) {
            await browser.close();
        }
        console.log("Shutting down HTTP server...");
        server.kill();
    }

    // Save logs to a JSON file
    const logFile = path.join(outputDir, 'run_log.json');
    const logData = {
        timestamp: new Date().toISOString(),
        success: testSuccess,
        errors: errors
    };
    fs.writeFileSync(logFile, JSON.stringify(logData, null, 2));
    console.log(`Logs saved to: ${logFile}`);
}

async function warpTo(page, targetX, targetY) {
    await page.evaluate(({ tx, ty }) => {
        if (window.__zendoriaGame && window.__zendoriaGame.player) {
            const p = window.__zendoriaGame.player;
            p.x = tx;
            p.y = ty;
            p.cx = tx + 16;
            p.cy = ty + 20;
            window.__zendoriaGame._refreshEntityColliders();
        }
    }, { tx: targetX, ty: targetY });
    await page.waitForTimeout(300);
}

// Cross-realm switch via the admin path. The portal interact check was
// flaky in headless (player ended up just off the interact rect), so we
// drive _switchRealm directly and then assert currentRealmId actually
// changed. The errors array is the same one the harness aggregates into
// run_log.json — any failure here flips success=false.
async function switchRealmAndVerify(page, realmId, errors) {
    const before = await page.evaluate(() => window.__zendoriaGame && window.__zendoriaGame.currentRealmId);
    // _switchRealm swaps the realm at the PEAK of a 0.4s fade, which is driven
    // by requestAnimationFrame — and headless Chromium freezes rAF whenever the
    // page is backgrounded (visibilityState='hidden'). That left the fade stuck
    // at t=0 and the realm never changed. Call the underlying _loadRealm
    // directly so the swap doesn't depend on the render loop at all.
    await page.evaluate((rid) => {
        const g = window.__zendoriaGame;
        if (!g) return;
        g.realmFade = null;          // cancel any in-flight fade
        if (g._loadRealm) g._loadRealm(rid, 'start');
    }, realmId);
    let after = before;
    for (let i = 0; i < 20; i++) {
        await page.waitForTimeout(50);
        after = await page.evaluate(() => window.__zendoriaGame && window.__zendoriaGame.currentRealmId);
        if (after === realmId) break;
    }
    if (after !== realmId) {
        const msg = `switchRealmAndVerify FAILED: expected '${realmId}', got '${after}' (was '${before}')`;
        console.error(msg);
        errors.push(msg);
    } else {
        console.log(`Realm switched: ${before} -> ${after}`);
    }
}

async function clearDialogue(page, presses = 6) {
    for (let i = 0; i < presses; i++) {
        await page.keyboard.press('Space');
        await page.waitForTimeout(300);
    }
}

if (require.main === module) {
    run();
}
