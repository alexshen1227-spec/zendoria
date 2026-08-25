const { chromium } = require('playwright-core');
const fs = require('fs');
const http = require('http');
const path = require('path');

// Port to run the server on. An override lets concurrent/local audit runs use
// an isolated origin instead of silently attaching to another process.
const PORT = Number(process.env.ZENDORIA_PORT || 8765);

// A per-run timestamp prevents a second run in the same hour from overwriting
// screenshots and logs from the first.
function getLogFolderName() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const time = `${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}-${String(d.getMilliseconds()).padStart(3, '0')}`;
    return process.env.ZENDORIA_PLAYTEST_RUN || `stability-${date}-${time}`;
}

async function run() {
    console.log("Starting playtest harness run...");
    
    // Create output directory
    const outputDir = path.join(__dirname, '../../production/playtests', getLogFolderName());
    fs.mkdirSync(outputDir, { recursive: true });
    console.log(`Outputs will be saved to: ${outputDir}`);

    let server;
    let browser;
    let testSuccess = false;
    const errors = [];

    try {
        console.log(`Launching Zendoria HTTP server on port ${PORT}...`);
        // Keep the server in this process. A bind failure now rejects before
        // navigation, so the harness cannot silently attach to an unrelated
        // server on the same port. It also avoids flaky connection bursts
        // observed with the legacy Python helper on Windows.
        server = await startStaticServer(path.join(__dirname, '../../'), PORT);

        console.log("Launching browser...");
        const launchOptions = {
            headless: true,
            // Long canvas runs can be classified as background/occluded by
            // desktop Chrome, dropping requestAnimationFrame to ~1 Hz. Keep
            // the QA clock at foreground cadence so animation checks measure
            // the game rather than browser power-saving behavior.
            args: [
                '--disable-background-timer-throttling',
                '--disable-renderer-backgrounding',
                '--disable-backgrounding-occluded-windows',
                '--mute-audio',
            ],
        };
        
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
        await page.bringToFront();
        
        // Capture console and page errors
        page.on('console', msg => {
            const txt = msg.text();
            if (msg.type() === 'error') {
                // Some Windows headless Chrome builds have no audio render
                // device. The browser reports this renderer-level diagnostic
                // even with --mute-audio; the same WebAudio path is exercised
                // separately in the foreground browser, where it is clean.
                if (txt === 'The AudioContext encountered an error from the audio device or the WebAudio renderer.') {
                    console.log(`PAGE HEADLESS-AUDIO NOTICE: ${txt}`);
                    return;
                }
                console.error(`PAGE CONSOLE ERROR: ${txt}`);
                errors.push(`Console Error: ${txt}`);
            } else if (msg.type() === 'warning' && txt.includes('optional generated NPC art failed')) {
                // Generated NPC art has a fallback so production can boot,
                // but a stability run must not silently approve missing art.
                console.error(`PAGE REQUIRED-ASSET WARNING: ${txt}`);
                errors.push(`Required Asset Warning: ${txt}`);
            } else {
                console.log(`PAGE CONSOLE: ${txt}`);
            }
        });
        page.on('pageerror', err => {
            console.error(`PAGE UNCAUGHT ERROR: ${err.message}`);
            errors.push(`Page Uncaught Error: ${err.message}`);
        });
        page.on('requestfailed', request => {
            const failure = request.failure();
            const detail = failure ? failure.errorText : 'unknown failure';
            // Chromium routinely aborts speculative/preloaded media requests
            // when the game pauses, rewinds, or switches realm music. A later
            // 200 response proves the asset exists; this is not a load fault.
            if (detail === 'net::ERR_ABORTED' && request.resourceType() === 'media') return;
            const message = `Request Failed: ${request.url()} (${detail})`;
            console.error(message);
            errors.push(message);
        });
        page.on('response', response => {
            if (response.status() < 400) return;
            const message = `HTTP ${response.status()}: ${response.url()}`;
            console.error(message);
            errors.push(message);
        });

        // Set viewport size
        await page.setViewportSize({ width: 820, height: 760 });

        // Navigate to the game in dev mode and reset save
        console.log("Navigating to game URL...");
        await page.goto(`http://127.0.0.1:${PORT}/?dev=1&resetSave=1`, {
            // Module-heavy cold loads can delay DOMContentLoaded until every
            // dependency has arrived. Return once navigation commits, then
            // wait on the game hook that actually defines readiness.
            waitUntil: 'commit',
            timeout: 60000,
        });

        await waitForValue(
            page,
            () => !!window.__zendoriaGame,
            value => value === true,
            // A cold Windows/antivirus pass over the legacy 60+ MiB image
            // bundle can take several minutes even though requests continue
            // succeeding. Keep this above that observed worst case; readiness
            // still depends on the real game hook, not an arbitrary sleep.
            360000,
            'game assets and runtime to initialize',
        );

        // Give the first title frame and optional audio preloads a short
        // settling window after runtime initialization.
        await page.waitForTimeout(500);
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

        // Press Enter to start "New Game" and prove the opening cinematic is
        // really present before exercising its public skip input. Older
        // harness runs left it active for the first nine milestones, so their
        // dialog/lore screenshots were false positives beneath SPACE SKIP.
        console.log("Selecting New Game...");
        await page.keyboard.press('Enter');
        await waitForValue(
            page,
            () => {
                const g = window.__zendoriaGame;
                return !!(g && g.started && g.cinematic && g.cinematic.active && g.cinematic.id === 'opening');
            },
            value => value === true,
            5000,
            'opening cinematic to start',
        );
        await page.screenshot({ path: path.join(outputDir, '02_opening_cinematic.png') });

        await page.keyboard.press('Escape');
        await page.waitForTimeout(250);
        const openingAfterEscape = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            return !!(g && g.cinematic?.active && g.cinematic.id === 'opening' && !g.paused);
        });
        if (!openingAfterEscape) throw new Error('Escape stacked Pause over or dismissed the opening cinematic.');

        // The label says SKIP, singular: one public keypress must dismiss the
        // whole presentation, not advance one shot and require repeated taps.
        await page.keyboard.press('Space');
        await page.waitForTimeout(180);
        const openingStillActive = await page.evaluate(() => !!window.__zendoriaGame?.cinematic?.active);
        if (openingStillActive) {
            throw new Error('Opening cinematic did not finish after one public Space skip input.');
        }
        await page.waitForTimeout(500);
        await page.screenshot({ path: path.join(outputDir, '02b_gameplay_start.png') });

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
        await waitForValue(
            page,
            () => !!window.__zendoriaGame?.dialog,
            value => value === true,
            1500,
            'Elara dialog to open',
        );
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

        // Exercise one of the two source-cropped generated portraits in its
        // real world/dialog path so edge contamination cannot regress unseen.
        console.log("Checking Luma generated NPC art...");
        await warpToNpc(page, 'luma-shell-courier');
        await page.keyboard.press('KeyE');
        await assertNpcDialog(page, 'luma-shell-courier', 'Luma');
        await page.screenshot({ path: path.join(outputDir, '04a_talking_luma.png') });
        await clearDialogue(page, 4);

        // Exercise the full death UI with real input. Escape on the idle
        // choice screen must not silently quit to title, and the default
        // Reload path must recover the latest autosave with full health.
        console.log("Testing death screen and autosave reload...");
        await page.evaluate(() => { window.__zendoriaGame.player.health = 0; });
        await waitForValue(
            page,
            () => window.__zendoriaGame?.deathState?.phase || null,
            value => value === 'fade-in',
            2500,
            'death fade-in',
        );
        await page.keyboard.press('Space');
        await waitForValue(
            page,
            () => window.__zendoriaGame?.deathState?.phase || null,
            value => value === 'idle',
            1500,
            'death choice screen',
        );
        await page.screenshot({ path: path.join(outputDir, '04b_death_choices.png') });
        await page.keyboard.press('Escape');
        await page.waitForTimeout(250);
        const afterDeathEscape = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            return g ? {
                started: g.started,
                phase: g.deathState?.phase || null,
                selection: g.deathState?.selection,
            } : null;
        });
        if (!afterDeathEscape?.started || afterDeathEscape.phase !== 'idle' || afterDeathEscape.selection !== 1) {
            throw new Error(`Escape escaped the death choice unexpectedly: ${JSON.stringify(afterDeathEscape)}`);
        }
        await page.keyboard.press('Enter');
        await waitForValue(
            page,
            () => window.__zendoriaGame?.deathState?.showReloadList === true,
            value => value === true,
            1500,
            'death reload list',
        );
        await page.screenshot({ path: path.join(outputDir, '04c_death_reload_list.png') });
        await page.keyboard.press('Enter');
        await waitForValue(
            page,
            () => {
                const g = window.__zendoriaGame;
                return g ? {
                    phase: g.deathState?.phase || null,
                    target: g.deathState?.transitionTarget?.kind || null,
                } : null;
            },
            value => value && value.phase === 'fade-out' && value.target === 'reload',
            2500,
            'death reload transition',
        );
        // Headless desktop Chrome may throttle an occluded rAF loop to 1 Hz.
        // The public input path above is real; finish through the production
        // transition method so QA does not wait 10 wall-clock seconds for a
        // 0.5-second clamped game-time fade.
        await page.evaluate(() => window.__zendoriaGame._updateDeathState(1));
        const deathReloaded = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            return !!(g && g.deathState === null && g.started && g.player.health === g.player.maxHealth);
        });
        if (!deathReloaded) throw new Error('Death autosave reload did not restore full-health gameplay.');

        // Talk to Arwen in Driftmere (North Cove at 18*TILE, 14*TILE = 288, 224)
        console.log("Warping to Arwen in Driftmere...");
        await warpToNpc(page, 'arwen-cartographer-driftmere');
        await page.keyboard.press('KeyE');
        await assertNpcDialog(page, 'arwen-cartographer-driftmere', 'Driftmere Arwen');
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
        await waitForValue(
            page,
            () => window.__zendoriaGame?.constellationOpen === true,
            value => value === true,
            1500,
            'Constellation screen to open',
        );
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

        console.log("Checking Neve generated NPC art...");
        await warpToNpc(page, 'neve-root-singer');
        await page.keyboard.press('KeyE');
        await assertNpcDialog(page, 'neve-root-singer', 'Neve');
        await page.screenshot({ path: path.join(outputDir, '09b_talking_neve.png') });
        await clearDialogue(page, 4);

        // Talk to Arwen in Frontier (Salt Flats at 25 * TILE, 50 * TILE = 400, 800)
        console.log("Warping to Arwen in Frontier...");
        await warpToNpc(page, 'arwen-cartographer-frontier');
        await page.keyboard.press('KeyE');
        await assertNpcDialog(page, 'arwen-cartographer-frontier', 'Frontier Arwen');
        await page.screenshot({ path: path.join(outputDir, '10_talking_arwen_frontier.png') });
        await clearDialogue(page, 3);

        // Talk to Carnival Master in Frontier (eastern wastes at 162 * TILE, 92 * TILE = 2592, 1472)
        console.log("Warping to Carnival Master in Frontier...");
        await warpToNpc(page, 'carnival-master-fortune');
        const carnivalPortraitPixels = await page.evaluate(() => {
            const game = window.__zendoriaGame;
            const npc = (game.npcs || []).find(n => n && n.id === 'carnival-master-fortune');
            const portrait = npc?.portraitFrame;
            if (!portrait || !portrait.width || !portrait.height) return 0;
            const probe = document.createElement('canvas');
            probe.width = portrait.width;
            probe.height = portrait.height;
            const ctx = probe.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(portrait, 0, 0);
            const pixels = ctx.getImageData(0, 0, probe.width, probe.height).data;
            let opaque = 0;
            for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 24) opaque++;
            return opaque;
        });
        if (carnivalPortraitPixels < 50) {
            errors.push(`Carnival Master portrait is empty (${carnivalPortraitPixels} opaque pixels).`);
        }
        await page.keyboard.press('KeyE');
        await assertNpcDialog(page, 'carnival-master-fortune', 'Carnival Master');
        await page.screenshot({ path: path.join(outputDir, '11_talking_carnival_master.png') });
        await clearDialogue(page, 5);

        // Defeat Sandworm and prime endgame
        console.log("Cheating sandworm defeat and priming endgame...");
        await page.evaluate(() => {
            const g = window.__zendoriaGame;
            g._runAdminAction('defeatSandworm');
            g._runAdminAction('primeEndgame');
            if (g.bossState !== 'defeated') {
                throw new Error(`Endgame admin state is inconsistent: ${g.bossState}`);
            }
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

        // Skill-tree Escape belongs to the skill tree; it must not open the
        // global pause overlay on top of it.
        await page.keyboard.press('KeyK');
        await waitForValue(
            page,
            () => window.__zendoriaGame?.skillTreeOpen === true,
            value => value === true,
            1500,
            'skill tree open',
        );
        await page.keyboard.press('Escape');
        await page.waitForTimeout(250);
        const skillTreeAfterEscape = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            return !!(g && !g.skillTreeOpen && !g.paused);
        });
        if (!skillTreeAfterEscape) throw new Error('Escape stacked Pause over the skill tree.');

        await page.evaluate(() => {
            const g = window.__zendoriaGame;
            g._openRewardPopup('QA REWARD ROUTING', g.assets.mapScrollImage);
        });
        await page.keyboard.press('Escape');
        await page.waitForTimeout(250);
        const rewardAfterEscape = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            return !!(g && g.rewardPopup === null && !g.paused);
        });
        if (!rewardAfterEscape) throw new Error('Escape stacked Pause over a reward popup.');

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
        await warpToNpc(page, 'arwen-cartographer-submerged');
        await page.keyboard.press('KeyE');
        await assertNpcDialog(page, 'arwen-cartographer-submerged', 'Submerged Arwen');
        await page.screenshot({ path: path.join(outputDir, '14_talking_arwen_submerged.png') });
        await clearDialogue(page, 3);

        // Talk to Vess (Quiet Keeper at 10 * TILE, 48 * TILE = 160, 768)
        console.log("Warping to Vess in Submerged...");
        await warpToNpc(page, 'vess-quiet-keeper');
        await page.keyboard.press('KeyE');
        await assertNpcDialog(page, 'vess-quiet-keeper', 'Vess');
        await page.screenshot({ path: path.join(outputDir, '15_talking_vess.png') });
        await clearDialogue(page, 3);

        // Hold the real E key on every listening tile. The production updater
        // is stepped explicitly while the key is down so an occluded headless
        // tab cannot turn a 1.5-second gesture into a minute-long wait.
        console.log("Activating listening tiles through held input...");
        await listenToAllTilesViaInput(page);
        await page.waitForTimeout(2000); // Wait for the lighthouse quiet timer (1.5s)
        await page.screenshot({ path: path.join(outputDir, '16_listening_tiles_activated.png') });

        // Warp to Vess again to check Midway/All Heard dialog
        console.log("Re-visiting Vess...");
        await warpToNpc(page, 'vess-quiet-keeper');
        await page.keyboard.press('KeyE');
        await assertNpcDialog(page, 'vess-quiet-keeper', 'Vess after listening');
        await page.screenshot({ path: path.join(outputDir, '17_talking_vess_listened.png') });
        await clearDialogue(page, 3);

        // Warp to Tidewarden Boss fight (18 * TILE, 50 * TILE = 288, 800 - just north of spawn)
        console.log("Warping to Tidewarden Boss room...");
        await warpTo(page, 288, 800);
        await page.waitForTimeout(1000);
        await page.screenshot({ path: path.join(outputDir, '18_tidewarden_boss_encounter.png') });

        // Defeat Tidewarden Boss and wait for the actual ending state. The old
        // harness pressed ahead after a fixed delay and never verified that
        // the ending had begun.
        console.log("Defeating Tidewarden boss...");
        await page.evaluate(() => {
            if (window.__zendoriaGame.tidewardenBoss) {
                window.__zendoriaGame.tidewardenBoss.health = 0;
                window.__zendoriaGame.tidewardenBoss.state = 'dead';
            }
        });
        await waitForValue(
            page,
            () => {
                const g = window.__zendoriaGame;
                return g ? { state: g.endingState, page: g.endingPage } : null;
            },
            value => value && value.state === 'cutscene' && value.page === 0,
            6000,
            'Tidewarden defeat to enter ending page 1',
        );

        // Capture every real ending page, asserting the state/page before each
        // image. Repeated edge-input attempts make this robust to rAF timing
        // without mutating the game state directly.
        console.log("Viewing ending cutscene pages...");
        const endingPageCount = await page.evaluate(() => window.__zendoriaGame._endingCutscenePages().length);
        for (let i = 0; i < endingPageCount; i++) {
            await waitForValue(
                page,
                () => {
                    const g = window.__zendoriaGame;
                    return g ? { state: g.endingState, page: g.endingPage } : null;
                },
                value => value && value.state === 'cutscene' && value.page === i,
                3500,
                `ending page ${i + 1}`,
            );
            if (i === 0) {
                await page.keyboard.press('Escape');
                await page.waitForTimeout(250);
                const endingAfterEscape = await page.evaluate(() => {
                    const g = window.__zendoriaGame;
                    return !!(g && g.endingState === 'cutscene' && g.endingPage === 0 && !g.paused);
                });
                if (!endingAfterEscape) throw new Error('Escape stacked Pause over or dismissed the ending sequence.');
            }
            // Advance one second through the production ending updater. This
            // is deterministic even when an occluded headless tab is reduced
            // to ~1 rAF/second; foreground cadence is checked separately in
            // the in-app browser.
            const endingVisualState = await page.evaluate(() => {
                const g = window.__zendoriaGame;
                g._updateEndingSequence(1);
                g._render();
                return g ? {
                    state: g.endingState,
                    page: g.endingPage,
                    timer: g.endingPageTimer,
                    fade: g.endingFadeIn,
                } : null;
            });
            if (!endingVisualState || endingVisualState.state !== 'cutscene' ||
                endingVisualState.page !== i || endingVisualState.fade < 0.8) {
                throw new Error(`Ending page ${i + 1} did not fade in cleanly: ${JSON.stringify(endingVisualState)}`);
            }
            await page.screenshot({ path: path.join(outputDir, `20_ending_page_${i + 1}.png`) });
            await advanceEndingInput(page, { state: 'cutscene', page: i });
        }

        // View and assert the actual scrolling credits, then use their real
        // return input and prove the title screen comes back.
        console.log("Viewing credits...");
        await waitForValue(
            page,
            () => window.__zendoriaGame?.endingState || null,
            value => value === 'credits',
            3500,
            'credits state',
        );
        await page.waitForTimeout(1800);
        await page.evaluate(() => {
            const g = window.__zendoriaGame;
            if (g?.endingState === 'credits' && g.endingPageTimer <= 1) {
                g._updateEndingSequence(1.1 - g.endingPageTimer);
                g._render();
            }
        });
        await page.screenshot({ path: path.join(outputDir, '21_credits.png') });

        await advanceEndingInput(page, { state: 'credits', page: 0 });
        await waitForValue(
            page,
            () => ({
                ending: window.__zendoriaGame?.endingState || null,
                overlayHidden: document.getElementById('game-overlay')?.classList.contains('hidden'),
                selected: document.querySelector('[data-title-row].is-selected')?.getAttribute('data-title-row'),
            }),
            value => value && value.ending === null && value.overlayHidden === false && value.selected === 'load',
            5000,
            'credits return to title with Load selected',
        );
        await page.screenshot({ path: path.join(outputDir, '22_returned_to_title.png') });

        // Load the autosave created on Tidewarden defeat and verify the
        // post-ending world is genuinely reachable before reading its stele.
        console.log("Loading post-ending autosave and reading Lirien Stele...");
        await page.keyboard.press('Enter');
        await waitForValue(
            page,
            () => {
                const g = window.__zendoriaGame;
                return g ? {
                    started: g.started,
                    ending: g.endingState,
                    tidewarden: g.bossDefeated?.tidewarden === true,
                } : null;
            },
            value => value && value.started && value.ending === null && value.tidewarden,
            6000,
            'post-ending autosave load',
        );
        await page.waitForTimeout(500);
        await page.screenshot({ path: path.join(outputDir, '23_postending_reload.png') });

        const lirienFound = await page.evaluate(() => {
            const game = window.__zendoriaGame;
            const stone = (game.loreStones || []).find(s => s && s.id === 'lore-submerged-19');
            if (!stone) return false;
            stone.setRead(true);
            game.activeLoreReadout = { title: stone.title, body: stone.body, timer: 5.0 };
            if (typeof game._saveGame === 'function') game._saveGame();
            return true;
        });
        if (!lirienFound) throw new Error('Lirien Stele (lore-submerged-19) was not present after post-ending load.');
        await page.waitForTimeout(700);
        await page.screenshot({ path: path.join(outputDir, '24_lirien_stele_read.png') });

        testSuccess = errors.length === 0;
        if (testSuccess) {
            console.log("Playtest sequence completed successfully!");
        } else {
            console.error(`Playtest sequence completed with ${errors.length} captured error(s).`);
        }
    } catch (err) {
        console.error("Playtest execution failed:", err);
        errors.push(`Execution Failed: ${err.message}`);
    } finally {
        if (browser) {
            await browser.close();
        }
        if (server) {
            console.log("Shutting down HTTP server...");
            await stopStaticServer(server);
        }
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
    return testSuccess;
}

const CONTENT_TYPES = {
    '.css': 'text/css; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.mp3': 'audio/mpeg',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.wav': 'audio/wav',
    '.webp': 'image/webp',
};

async function startStaticServer(rootDir, port) {
    const root = path.resolve(rootDir);
    const server = http.createServer((request, response) => {
        let pathname;
        try {
            pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
        } catch {
            response.writeHead(400).end('Bad request');
            return;
        }
        const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
        const filePath = path.resolve(root, relative);
        if (filePath !== root && !filePath.startsWith(`${root}${path.sep}`)) {
            response.writeHead(403).end('Forbidden');
            return;
        }
        fs.stat(filePath, (statError, stat) => {
            if (statError || !stat.isFile()) {
                response.writeHead(404).end('Not found');
                return;
            }
            response.writeHead(200, {
                'Content-Type': CONTENT_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
                'Content-Length': stat.size,
                'Cache-Control': 'no-store',
            });
            if (request.method === 'HEAD') {
                response.end();
                return;
            }
            const stream = fs.createReadStream(filePath);
            stream.once('error', () => response.destroy());
            stream.pipe(response);
        });
    });
    server.on('clientError', (_error, socket) => socket.destroy());
    await new Promise((resolve, reject) => {
        const onError = (error) => {
            reject(new Error(`Playtest port ${port} is unavailable: ${error.message}`));
        };
        server.once('error', onError);
        server.listen(port, '127.0.0.1', () => {
            server.off('error', onError);
            resolve();
        });
    });
    return server;
}

async function stopStaticServer(server) {
    server.closeAllConnections?.();
    await new Promise(resolve => server.close(resolve));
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

async function warpToNpc(page, npcId) {
    const result = await page.evaluate((id) => {
        const g = window.__zendoriaGame;
        const npc = (g?.npcs || []).find(entry => entry?.id === id);
        if (!g || !npc || !g.player) return { found: false };
        const interact = npc.getInteractRect();
        let best = null;
        const placeFeet = (targetX, targetY) => {
            const hitbox = g.player.getHitbox();
            const feetX = hitbox.x + hitbox.w / 2;
            const feetY = hitbox.y + hitbox.h - 2;
            g.player.x += targetX - feetX;
            g.player.y += targetY - feetY;
            g.player.cx = g.player.x + 16;
            g.player.cy = g.player.y + 20;
            g._refreshEntityColliders();
        };
        // Pick a real talk position inside the NPC's live interaction area
        // that is farthest from unread listening tiles. This matters for Vess,
        // whose radius intentionally overlaps the first tile: standing on the
        // tile should listen, while approaching her from the other side talks.
        for (let y = interact.y + 2; y <= interact.y + interact.h - 2; y += 4) {
            for (let x = interact.x + 2; x <= interact.x + interact.w - 2; x += 4) {
                placeFeet(x, y);
                if (g._getNearbyNpc()?.id !== id) continue;
                const minTileDist = (g.listeningTiles || [])
                    .filter(tile => !tile.read)
                    .reduce((min, tile) => Math.min(min, (x - tile.cx) ** 2 + (y - tile.cy) ** 2), Number.POSITIVE_INFINITY);
                if (!best || minTileDist > best.minTileDist) best = { x, y, minTileDist };
            }
        }
        if (best) placeFeet(best.x, best.y);
        return {
            found: true,
            nearby: g._getNearbyNpc()?.id || null,
            clearOfListeningTile: !(g.listeningTiles || []).some(tile => (
                !tile.read && g._isPlayerNearListeningTile(tile, 12)
            )),
            x: npc.x,
            y: npc.y,
        };
    }, npcId);
    if (!result?.found || result.nearby !== npcId || !result.clearOfListeningTile) {
        throw new Error(`Could not position at NPC '${npcId}': ${JSON.stringify(result)}`);
    }
    await page.waitForTimeout(100);
}

// Cross-realm switch through the public E key and production portal routing.
// Position from the portal's actual interact rect instead of brittle authored
// coordinates, then explicitly step the short fade to avoid headless rAF
// throttling. Any failure is also recorded in the aggregate run log.
async function switchRealmAndVerify(page, realmId, errors) {
    const before = await page.evaluate(() => window.__zendoriaGame && window.__zendoriaGame.currentRealmId);
    const placement = await page.evaluate((rid) => {
        const g = window.__zendoriaGame;
        const portal = (g?.portals || []).find(entry => entry?.targetRealmId === rid);
        if (!g || !portal || !g.player) return { found: false };
        const rect = portal.getInteractRect();
        const hitbox = g.player.getHitbox();
        const targetX = rect.x + rect.w / 2;
        const targetY = rect.y + rect.h / 2;
        g.player.x += targetX - (hitbox.x + hitbox.w / 2);
        g.player.y += targetY - (hitbox.y + hitbox.h / 2);
        g.player.cx = g.player.x + 16;
        g.player.cy = g.player.y + 20;
        g._refreshEntityColliders();
        return {
            found: true,
            nearby: g._getNearbyPortal()?.id || null,
            lockReason: g._portalLockReason(portal),
        };
    }, realmId);
    if (!placement?.found || !placement.nearby || placement.lockReason) {
        throw new Error(`Portal to '${realmId}' was not publicly usable: ${JSON.stringify(placement)}`);
    }

    await page.keyboard.down('KeyE');
    await page.waitForTimeout(30);
    const activated = await page.evaluate((rid) => {
        const g = window.__zendoriaGame;
        if (!g) return null;
        // If the regular frame has not consumed the key yet, route the same
        // public key state through the production interaction updater now.
        if (!g.realmFade) g._updateNpcInteraction();
        return g.realmFade ? {
            target: g.realmFade.targetRealmId,
            phase: g.realmFade.phase,
        } : null;
    }, realmId);
    await page.keyboard.up('KeyE');
    if (!activated || activated.target !== realmId) {
        throw new Error(`E did not activate portal to '${realmId}': ${JSON.stringify(activated)}`);
    }

    await page.evaluate(() => {
        const g = window.__zendoriaGame;
        g._updateRealmFade(1);
        g._updateRealmFade(1);
    });
    const after = await page.evaluate(() => window.__zendoriaGame && window.__zendoriaGame.currentRealmId);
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
        const active = await page.evaluate(() => !!window.__zendoriaGame?.dialog);
        if (!active) return;
        await page.keyboard.press('Space');
        await page.waitForTimeout(300);
    }
    const stillActive = await page.evaluate(() => !!window.__zendoriaGame?.dialog);
    if (stillActive) throw new Error(`Dialog remained open after ${presses} advance inputs.`);
}

async function assertNpcDialog(page, expectedId, description) {
    return waitForValue(
        page,
        () => {
            const dialog = window.__zendoriaGame?.dialog;
            return dialog ? { kind: dialog.kind, id: dialog.npc?.id || null } : null;
        },
        value => value?.kind === 'npc' && value.id === expectedId,
        2000,
        `${description} dialog (${expectedId})`,
    );
}

async function listenToAllTilesViaInput(page) {
    const tileIds = await page.evaluate(() => (
        (window.__zendoriaGame?.listeningTiles || []).filter(tile => !tile.read).map(tile => tile.id)
    ));
    if (!tileIds.length) throw new Error('No unread listening tiles were available for held-input coverage.');

    for (const tileId of tileIds) {
        const placed = await page.evaluate((id) => {
            const g = window.__zendoriaGame;
            const tile = (g?.listeningTiles || []).find(entry => entry.id === id);
            if (!g || !tile || !g.player) return false;
            const hitbox = g.player.getHitbox();
            const feetX = hitbox.x + hitbox.w / 2;
            const feetY = hitbox.y + hitbox.h - 2;
            g.player.x += tile.cx - feetX;
            g.player.y += tile.cy - feetY;
            g.player.cx = g.player.x + 16;
            g.player.cy = g.player.y + 20;
            g._refreshEntityColliders();
            return g._isPlayerNearListeningTile(tile, 12);
        }, tileId);
        if (!placed) throw new Error(`Could not stand on listening tile '${tileId}'.`);

        await page.keyboard.down('KeyE');
        await page.waitForTimeout(30);
        const heard = await page.evaluate((id) => {
            const g = window.__zendoriaGame;
            const tile = (g?.listeningTiles || []).find(entry => entry.id === id);
            if (!g || !tile) return false;
            if (!tile.read) g._updateListeningHold(tile.holdDuration + 0.05);
            return tile.read;
        }, tileId);
        await page.keyboard.up('KeyE');
        if (!heard) throw new Error(`Held E did not complete listening tile '${tileId}'.`);
        // Let the memory banner begin, then dismiss it without changing the
        // read state before testing the next tile.
        await page.waitForTimeout(100);
        await page.evaluate(() => { window.__zendoriaGame.activeLoreReadout = null; });
    }
}

async function waitForValue(page, evaluateValue, predicate, timeoutMs, description) {
    const started = Date.now();
    let value;
    while (Date.now() - started < timeoutMs) {
        value = await page.evaluate(evaluateValue);
        if (predicate(value)) return value;
        await page.waitForTimeout(75);
    }
    throw new Error(`Timed out waiting for ${description}; last value=${JSON.stringify(value)}`);
}

async function advanceEndingInput(page, before) {
    const started = Date.now();
    while (Date.now() - started < 3500) {
        const state = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            return g ? { state: g.endingState, page: g.endingPage, timer: g.endingPageTimer } : null;
        });
        if (!state || state.state !== before.state || state.page !== before.page) return state;
        await page.keyboard.down('Space');
        await page.waitForTimeout(30);
        const stepped = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            if (!g) return null;
            // Consume the browser key through the production ending updater
            // immediately if an occluded rAF has not already done so.
            g._updateEndingSequence(0);
            return { state: g.endingState, page: g.endingPage };
        });
        await page.keyboard.up('Space');
        if (!stepped || stepped.state !== before.state || stepped.page !== before.page) return stepped;
        await page.waitForTimeout(90);
    }
    throw new Error(`Ending input did not advance from ${before.state} page ${before.page}.`);
}

if (require.main === module) {
    run()
        .then((success) => {
            if (!success) process.exitCode = 1;
        })
        .catch((error) => {
            console.error('Playtest harness crashed:', error);
            process.exitCode = 1;
        });
}
