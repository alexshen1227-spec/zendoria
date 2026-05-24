const { chromium } = require('playwright-core');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

// Port to run the server on
const PORT = 8765;

// Helper to format date for folders: round4-YYYY-MM-DD-HH
function getLogFolderName() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const yyyy = d.getFullYear();
    const mm = pad(d.getMonth() + 1);
    const dd = pad(d.getDate());
    const hh = pad(d.getHours());
    return `round5-${yyyy}-${mm}-${dd}-${hh}`;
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
        // Try Chrome first, then Edge, then default Chromium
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
                // Inf health, inf damage, dev mode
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

        // Walk to Elara
        // Player starts at (384, 608)
        // Walk east to (448, 608) then north to (448, 512)
        console.log("Walking to Elara...");
        await walkTo(page, 448, 608);
        await walkTo(page, 448, 520);
        await page.screenshot({ path: path.join(outputDir, '03_reached_elara.png') });

        // Talk to Elara
        console.log("Interacting with Elara...");
        await page.keyboard.press('KeyE');
        await page.waitForTimeout(1000);
        await page.screenshot({ path: path.join(outputDir, '04_talking_elara.png') });

        // Press space multiple times to clear dialogue
        console.log("Clearing dialogue...");
        for (let i = 0; i < 5; i++) {
            await page.keyboard.press('Space');
            await page.waitForTimeout(500);
        }
        await page.screenshot({ path: path.join(outputDir, '05_dialogue_cleared.png') });

        // Walk to portal at (1048, 526)
        console.log("Walking to portal causeway...");
        await walkTo(page, 448, 526);
        await walkTo(page, 1030, 526);
        await page.screenshot({ path: path.join(outputDir, '06_portal_reached.png') });

        // Enter portal
        console.log("Entering portal...");
        await page.keyboard.press('KeyE');
        await page.waitForTimeout(2000);
        await page.screenshot({ path: path.join(outputDir, '07_entered_frontier.png') });

        // Walk west to meet sandworm boss
        console.log("Walking to boss...");
        await walkTo(page, 1425, 736);
        await page.screenshot({ path: path.join(outputDir, '08_boss_encounter.png') });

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

async function walkTo(page, targetX, targetY) {
    let steps = 0;
    const maxSteps = 150; // Safety cap to avoid infinite loops

    while (steps < maxSteps) {
        const playerPos = await page.evaluate(() => {
            if (!window.__zendoriaGame || !window.__zendoriaGame.player) return null;
            const p = window.__zendoriaGame.player;
            return { x: p.x, y: p.y };
        });

        if (!playerPos) {
            console.error("Unable to read player position!");
            break;
        }

        const dx = targetX - playerPos.x;
        const dy = targetY - playerPos.y;

        if (Math.hypot(dx, dy) < 8) {
            break;
        }

        // Apply cheats again in case of reload/level transition
        await page.evaluate(() => {
            if (window.__zendoriaGame && window.__zendoriaGame.player) {
                window.__zendoriaGame.player.health = 999;
                window.__zendoriaGame.player.attackDamage = 999;
            }
        });

        if (Math.abs(dx) > Math.abs(dy)) {
            const key = dx > 0 ? 'KeyD' : 'KeyA';
            await page.keyboard.down(key);
            await page.waitForTimeout(80);
            await page.keyboard.up(key);
        } else {
            const key = dy > 0 ? 'KeyS' : 'KeyW';
            await page.keyboard.down(key);
            await page.waitForTimeout(80);
            await page.keyboard.up(key);
        }
        
        steps++;
    }
}

if (require.main === module) {
    run();
}
