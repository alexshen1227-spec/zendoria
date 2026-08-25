const { chromium } = require('playwright-core');
const fs = require('fs');
const http = require('http');
const path = require('path');

const PORT = Number(process.env.ZENDORIA_VISUAL_PORT || 8786);
const ROOT = path.resolve(__dirname, '../..');

function stamp() {
    const d = new Date();
    const pad = (n, width = 2) => String(n).padStart(width, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}-${pad(d.getMilliseconds(), 3)}`;
}

const RUN_NAME = process.env.ZENDORIA_VISUAL_RUN || `visual-regression-${stamp()}`;
const OUTPUT_DIR = path.join(ROOT, 'production', 'playtests', RUN_NAME);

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

async function startStaticServer() {
    const server = http.createServer((request, response) => {
        let pathname;
        try {
            pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
        } catch {
            response.writeHead(400).end('Bad request');
            return;
        }
        const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
        const filePath = path.resolve(ROOT, relative);
        if (filePath !== ROOT && !filePath.startsWith(`${ROOT}${path.sep}`)) {
            response.writeHead(403).end('Forbidden');
            return;
        }
        fs.stat(filePath, (error, stat) => {
            if (error || !stat.isFile()) {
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
        const onError = (error) => reject(new Error(`Visual-regression port ${PORT} is unavailable: ${error.message}`));
        server.once('error', onError);
        server.listen(PORT, '127.0.0.1', () => {
            server.off('error', onError);
            resolve();
        });
    });
    return server;
}

async function stopStaticServer(server) {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
}

async function launchBrowser() {
    const options = {
        headless: true,
        args: [
            '--disable-background-timer-throttling',
            '--disable-renderer-backgrounding',
            '--disable-backgrounding-occluded-windows',
            '--mute-audio',
        ],
    };
    for (const channel of ['chrome', 'msedge', null]) {
        try {
            return await chromium.launch(channel ? { ...options, channel } : options);
        } catch (error) {
            if (channel === null) throw error;
        }
    }
    throw new Error('No supported browser was available.');
}

async function run() {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    const errors = [];
    const assertions = [];
    const artifacts = [];
    let server;
    let browser;

    const check = (condition, name, details = null) => {
        const result = { name, pass: !!condition, details };
        assertions.push(result);
        if (!condition) errors.push(`${name}${details ? `: ${JSON.stringify(details)}` : ''}`);
    };

    const capture = async (page, selector, name) => {
        const filename = `${name}.png`;
        if (selector) {
            await page.locator(selector).screenshot({ path: path.join(OUTPUT_DIR, filename) });
        } else {
            await page.screenshot({ path: path.join(OUTPUT_DIR, filename), fullPage: false });
        }
        artifacts.push(filename);
    };

    try {
        server = await startStaticServer();
        browser = await launchBrowser();
        const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });

        page.on('pageerror', (error) => errors.push(`Page error: ${error.message}`));
        page.on('requestfailed', (request) => {
            const failure = request.failure()?.errorText || 'unknown';
            const pathname = new URL(request.url()).pathname.toLowerCase();
            const mediaAbort = failure.includes('ERR_ABORTED') && /\.(mp3|wav|ogg|m4a)$/.test(pathname);
            if (!mediaAbort) errors.push(`Request failed: ${request.url()} (${failure})`);
        });
        page.on('response', (response) => {
            if (response.status() >= 400) errors.push(`HTTP ${response.status()}: ${response.url()}`);
        });
        page.on('console', (message) => {
            const text = message.text();
            if (message.type() === 'error' && !text.includes('AudioContext encountered an error')) {
                errors.push(`Console error: ${text}`);
            }
            if (message.type() === 'warning' && text.includes('optional generated NPC art failed')) {
                errors.push(`Required NPC asset warning: ${text}`);
            }
        });

        await page.goto(`http://127.0.0.1:${PORT}/?dev=1&resetSave=1&qa=${encodeURIComponent(RUN_NAME)}`, {
            waitUntil: 'domcontentloaded',
            timeout: 30000,
        });
        await page.waitForFunction(() => !!window.__zendoriaGame?.assets?.playerSheet, null, { timeout: 30000 });
        await page.waitForTimeout(350);
        await capture(page, null, '01_title');

        // Exercise the production title input. The activation key must start
        // the opening but must not leak through and instantly skip it.
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => window.__zendoriaGame?.cinematic?.active === true, null, { timeout: 3000 });
        await page.waitForTimeout(180);
        const earlyOpening = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            return {
                active: g.cinematic.active,
                shot: g.cinematic.currentShot,
                scale: g.camera.scale,
                x: g.camera.x,
                y: g.camera.y,
                props: (g._lastPropPresentationStats || []).map((entry) => ({ ...entry })),
            };
        });
        check(earlyOpening.active, 'title activation does not skip opening', earlyOpening);
        const openingFocus = earlyOpening.props.filter((entry) => entry.hierarchy === 'focus');
        const openingSecondaries = earlyOpening.props.filter((entry) => entry.hierarchy === 'secondary-landmark');
        check(
            openingFocus.length === 1
            && openingFocus[0].grounded
            && openingFocus[0].visibleRatio >= 0.90
            && openingFocus[0].alpha >= 0.90,
            'opening establishes one fully grounded primary landmark',
            { focus: openingFocus, props: earlyOpening.props },
        );
        check(
            openingSecondaries.every((entry) => entry.alpha < openingFocus[0]?.alpha),
            'opening secondary landmarks recede behind the primary place',
            openingSecondaries,
        );
        check(
            earlyOpening.props.filter((entry) => entry.blocking && entry.footprintVisible && entry.visibleRatio > 0.04)
                .every((entry) => entry.alpha >= 0.46),
            'opening never fades a solid prop into an invisible blocker',
            earlyOpening.props.filter((entry) => entry.blocking),
        );
        await capture(page, '#game-canvas', '02_opening_early');

        await page.waitForFunction(() => window.__zendoriaGame?.cinematic?.currentShot === 2, null, { timeout: 12000 });
        // Capture the player-and-guide reveal. The former atlas overview was
        // intentionally removed; this regression now proves that every shot
        // remains player-scale, in bounds, and still inside the cinematic.
        await page.waitForTimeout(360);
        const reveal = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            const viewW = g.camera.getViewWidth();
            const viewH = g.camera.getViewHeight();
            return {
                active: g.cinematic.active,
                shot: g.cinematic.currentShot,
                scale: g.camera.scale,
                x: g.camera.x,
                y: g.camera.y,
                viewW,
                viewH,
                worldW: g.world.pixelW,
                worldH: g.world.pixelH,
            };
        });
        check(
            reveal.active && reveal.shot === 2 &&
            reveal.scale >= 0.9 && reveal.scale <= 1.15 &&
            reveal.x >= -0.01 && reveal.y >= -0.01 &&
            reveal.x + reveal.viewW <= reveal.worldW + 0.01 &&
            reveal.y + reveal.viewH <= reveal.worldH + 0.01,
            'opening reveal stays player-scale and inside the map',
            reveal,
        );
        await capture(page, '#game-canvas', '03_opening_player_reveal');

        await page.keyboard.press('Space');
        await page.waitForFunction(() => window.__zendoriaGame?.cinematic?.active === false, null, { timeout: 2500 });
        await page.waitForTimeout(120);
        const skipped = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            return {
                active: g.cinematic.active,
                scale: g.camera.scale,
                mode: g.camera._mode,
                started: g.started,
                hud: g.lastTidewornHudPresentation,
            };
        });
        check(!skipped.active && skipped.started && Math.abs(skipped.scale - 1) < 0.001, 'one Space skips the whole opening', skipped);
        check(
            skipped.hud?.persistent?.w <= 72
            && skipped.hud?.persistent?.h <= 17
            && skipped.hud?.viewportShare < 0.016
            && skipped.hud?.weaponNameRendered === false,
            'always-on HUD stays peripheral and omits redundant weapon-name chrome',
            skipped.hud,
        );
        await capture(page, '#game-canvas', '04_opening_skipped_gameplay');

        // The item framework must be a real player-facing system, not hidden
        // save data. Seed representative rarities, open it through production
        // input, and keep a permanent visual regression frame.
        await page.evaluate(() => {
            const g = window.__zendoriaGame;
            g.grantItem('emberDraught', 2);
            g.grantItem('saltCrystal', 7);
            g.grantItem('driftPearl', 1);
            g.grantItem('wardenSigil', 1);
            g.worldState.addGold(84);
        });
        await page.keyboard.press('i');
        await page.waitForFunction(() => window.__zendoriaGame?.inventoryOpen === true, null, { timeout: 2000 });
        await page.waitForTimeout(120);
        const inventoryState = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            return {
                open: g.inventoryOpen,
                slots: g.inventory.list().length,
                totalItems: g.inventory.totalItems(),
                gold: g.worldState.gold,
            };
        });
        check(
            inventoryState.open && inventoryState.slots >= 6 && inventoryState.totalItems >= 14 && inventoryState.gold === 84,
            'Tideworn Satchel exposes representative loot and currency',
            inventoryState,
        );
        await capture(page, '#game-canvas', '04b_tideworn_satchel');
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => window.__zendoriaGame?.inventoryOpen === false, null, { timeout: 2000 });

        // Runtime settings must remain peripheral instead of replacing most
        // of the playfield with an unrelated illustrated banner. Exercise the
        // production Escape path, assert a compact native-style panel, and
        // preserve the DOM overlay as a visual-regression frame.
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => window.__zendoriaGame?.paused === true, null, { timeout: 2000 });
        await page.waitForTimeout(100);
        const pausePresentation = await page.evaluate(() => {
            const panel = document.querySelector('.pause-panel');
            const brand = panel?.querySelector('.pause-brand');
            const rect = panel?.getBoundingClientRect();
            return {
                paused: window.__zendoriaGame?.paused === true,
                widthRatio: rect ? rect.width / window.innerWidth : 1,
                heightRatio: rect ? rect.height / window.innerHeight : 1,
                nativeBrand: !!brand,
                illustratedBanner: !!panel?.querySelector('.panel-banner'),
            };
        });
        check(
            pausePresentation.paused
            && pausePresentation.nativeBrand
            && !pausePresentation.illustratedBanner
            && pausePresentation.widthRatio <= 0.52
            && pausePresentation.heightRatio <= 0.86,
            'pause menu stays compact and uses the native Tideworn art contract',
            pausePresentation,
        );
        await capture(page, null, '04c_tideworn_pause');
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => window.__zendoriaGame?.paused === false, null, { timeout: 2000 });

        const npcReport = await page.evaluate(() => {
            const game = window.__zendoriaGame;
            const assets = game.assets;
            const entries = [];
            for (const [id, variant] of Object.entries(assets.npcGeneratedVariants || {})) {
                entries.push({ id, group: 'generated', family: variant?.family || 'unique', frames: variant?.frames || [] });
            }
            for (const [id, variant] of Object.entries(assets.npcVariants || {})) {
                entries.push({ id, group: 'derived', family: variant?.family || 'unknown', frames: variant?.frames || [] });
            }

            const cols = 5;
            const cellW = 210;
            const cellH = 150;
            const rows = Math.ceil(entries.length / cols);
            const canvas = document.createElement('canvas');
            canvas.id = 'qa-npc-atlas';
            canvas.width = cols * cellW;
            canvas.height = 28 + rows * cellH;
            canvas.style.cssText = 'position:absolute;left:0;top:0;z-index:99999;background:#111827';
            document.body.appendChild(canvas);
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            ctx.imageSmoothingEnabled = false;
            ctx.fillStyle = '#101827';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#eefcff';
            ctx.font = 'bold 16px monospace';
            ctx.fillText('RUNTIME NPC SIZE / FRAME ATLAS', 10, 19);

            const metrics = [];
            const analyze = (frame) => {
                const probe = document.createElement('canvas');
                probe.width = frame.width;
                probe.height = frame.height;
                const pctx = probe.getContext('2d', { willReadFrequently: true });
                pctx.drawImage(frame, 0, 0);
                const data = pctx.getImageData(0, 0, probe.width, probe.height).data;
                let alphaPixels = 0;
                let magentaPixels = 0;
                for (let p = 0; p < data.length; p += 4) {
                    if (data[p + 3] > 8) alphaPixels++;
                    if (data[p] > 245 && data[p + 1] < 12 && data[p + 2] > 245 && data[p + 3] > 200) magentaPixels++;
                }
                return { width: frame.width, height: frame.height, alphaPixels, magentaPixels };
            };

            entries.forEach((entry, index) => {
                const col = index % cols;
                const row = Math.floor(index / cols);
                const x = col * cellW;
                const y = 28 + row * cellH;
                for (let yy = 0; yy < cellH; yy += 10) {
                    for (let xx = 0; xx < cellW; xx += 10) {
                        ctx.fillStyle = ((xx / 10 + yy / 10) % 2) ? '#283447' : '#1c2636';
                        ctx.fillRect(x + xx, y + yy, 10, 10);
                    }
                }
                ctx.fillStyle = 'rgba(2,7,14,.82)';
                ctx.fillRect(x + 4, y + 4, cellW - 8, 31);
                ctx.fillStyle = '#bdefff';
                ctx.font = '12px monospace';
                ctx.fillText(entry.id.slice(0, 28), x + 8, y + 17);
                ctx.fillStyle = entry.group === 'generated' ? '#9effc9' : '#ffd58a';
                ctx.fillText(`${entry.group} / ${entry.frames.length} frame(s)`, x + 8, y + 30);

                const scale = entry.frames.length >= 3 ? 2 : 2.5;
                const totalW = entry.frames.length * 32 * scale;
                let drawX = x + Math.max(8, (cellW - totalW) / 2);
                for (const frame of entry.frames) {
                    ctx.drawImage(frame, drawX, y + 41, frame.width * scale, frame.height * scale);
                    drawX += 32 * scale;
                }
                metrics.push({ id: entry.id, group: entry.group, family: entry.family, frames: entry.frames.map(analyze) });
            });
            return metrics;
        });
        const npcFrames = npcReport.flatMap((entry) => entry.frames.map((frame) => ({ id: entry.id, ...frame })));
        check(npcReport.length >= 30, 'all runtime NPC variants are present', { count: npcReport.length });
        check(npcFrames.every((frame) => frame.width <= 32 && frame.height <= 40), 'NPC world frames are capped at 32x40', npcFrames.filter((f) => f.width > 32 || f.height > 40));
        check(npcFrames.every((frame) => frame.alphaPixels >= 24), 'NPC world frames are nonblank', npcFrames.filter((f) => f.alphaPixels < 24));
        check(npcFrames.every((frame) => frame.alphaPixels < frame.width * frame.height),
            'NPC world frames preserve transparent cutout backgrounds',
            npcFrames.filter((frame) => frame.alphaPixels >= frame.width * frame.height));
        check(npcReport.filter((entry) => entry.group === 'derived' && entry.family === 'boatman')
            .every((entry) => entry.frames.length === 1),
            'boatman-derived NPCs use a coherent idle pose rather than cycling into the paddling action pose',
            npcReport.filter((entry) => entry.group === 'derived' && entry.family === 'boatman' && entry.frames.length !== 1));
        check(npcFrames.every((frame) => frame.magentaPixels === 0), 'NPC world frames contain no missing-texture pixels', npcFrames.filter((f) => f.magentaPixels));
        await capture(page, '#qa-npc-atlas', '05_npc_runtime_atlas');
        await page.locator('#qa-npc-atlas').evaluate((element) => element.remove());

        const playerReport = await page.evaluate(() => {
            const game = window.__zendoriaGame;
            const player = game.player;
            const canvas = document.createElement('canvas');
            canvas.id = 'qa-player-atlas';
            const cellW = 180;
            const cellH = 145;
            const columns = ['IDLE', 'WALK 1', 'WALK 2', 'WALK 3', 'ATTACK + HITBOX'];
            const directions = [
                { name: 'DOWN', value: 0, angle: Math.PI / 2 },
                { name: 'LEFT', value: 1, angle: Math.PI },
                { name: 'RIGHT', value: 2, angle: 0 },
                { name: 'UP', value: 3, angle: -Math.PI / 2 },
            ];
            canvas.width = columns.length * cellW;
            canvas.height = 34 + directions.length * cellH;
            canvas.style.cssText = 'position:absolute;left:0;top:0;z-index:99999;background:#101827';
            document.body.appendChild(canvas);
            const ctx = canvas.getContext('2d');
            ctx.imageSmoothingEnabled = false;
            ctx.fillStyle = '#101827';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.font = 'bold 12px monospace';
            columns.forEach((label, i) => {
                ctx.fillStyle = '#e7f8ff';
                ctx.fillText(label, i * cellW + 8, 21);
            });

            const original = {
                x: player.x, y: player.y, direction: player.direction,
                attackDirection: player.attackDirection, moving: player.moving,
                walkFrame: player.walkFrame, walkTimer: player.walkTimer,
                attackTimer: player.attackTimer, slashTrail: player.slashTrail,
                currentWeaponId: player.currentWeaponId,
            };
            player.currentWeaponId = 'shardfang';
            const rects = [];
            directions.forEach((direction, row) => {
                for (let col = 0; col < columns.length; col++) {
                    const x = col * cellW;
                    const y = 34 + row * cellH;
                    for (let yy = 0; yy < cellH; yy += 10) {
                        for (let xx = 0; xx < cellW; xx += 10) {
                            ctx.fillStyle = ((xx / 10 + yy / 10) % 2) ? '#263349' : '#1a2536';
                            ctx.fillRect(x + xx, y + yy, 10, 10);
                        }
                    }
                    ctx.fillStyle = 'rgba(4,8,15,.8)';
                    ctx.fillRect(x + 4, y + 4, 58, 18);
                    ctx.fillStyle = '#8fffe1';
                    ctx.fillText(direction.name, x + 9, y + 17);

                    ctx.save();
                    ctx.translate(x + 42, y + 24);
                    ctx.scale(2, 2);
                    player.x = 18;
                    player.y = 16;
                    player.direction = direction.value;
                    player.attackDirection = direction.value;
                    player.moving = col >= 1 && col <= 3;
                    player.walkFrame = player.moving ? col : 0;
                    player.walkTimer = player.moving ? col * 0.25 : 0;
                    player.attackTimer = col === 4 ? player.attackDuration * 0.5 : 0;
                    player.slashTrail = [];
                    if (col === 4) {
                        const offset = player._slashOffset();
                        player.slashTrail = [{
                            x: player.x + offset.x,
                            y: player.y + offset.y,
                            angle: direction.angle,
                            alpha: 0.75,
                            progress: 0.5,
                            weaponId: 'shardfang',
                        }];
                    }
                    player.draw(ctx, 0);
                    if (col === 4) {
                        const hitbox = player.getAttackRect();
                        if (hitbox) {
                            ctx.fillStyle = 'rgba(255,72,72,.22)';
                            ctx.fillRect(hitbox.x, hitbox.y, hitbox.w, hitbox.h);
                            ctx.strokeStyle = '#ff5555';
                            ctx.lineWidth = 1;
                            ctx.strokeRect(hitbox.x + 0.5, hitbox.y + 0.5, hitbox.w - 1, hitbox.h - 1);
                            rects.push({ direction: direction.name, ...hitbox, playerX: player.x, playerY: player.y });
                        }
                    }
                    ctx.restore();
                }
            });
            Object.assign(player, original);
            return rects;
        });
        check(playerReport.length === 4, 'sword attack atlas exposes four active hitboxes', playerReport);
        const byDirection = Object.fromEntries(playerReport.map((entry) => [entry.direction, entry]));
        check(byDirection.LEFT?.x + byDirection.LEFT?.w <= byDirection.LEFT?.playerX + 16, 'left sword hitbox stays on the left side', byDirection.LEFT);
        check(byDirection.RIGHT?.x >= byDirection.RIGHT?.playerX + 16, 'right sword hitbox stays on the right side', byDirection.RIGHT);
        check(byDirection.UP?.y + byDirection.UP?.h <= byDirection.UP?.playerY + 26, 'up sword hitbox stays above the feet', byDirection.UP);
        check(byDirection.DOWN?.y >= byDirection.DOWN?.playerY + 20, 'down sword hitbox stays below the body', byDirection.DOWN);
        await capture(page, '#qa-player-atlas', '06_player_walk_attack_atlas');
        await page.locator('#qa-player-atlas').evaluate((element) => element.remove());

        const propReport = await page.evaluate(() => {
            const game = window.__zendoriaGame;
            const analyze = (source) => {
                const canvas = document.createElement('canvas');
                canvas.width = source.width;
                canvas.height = source.height;
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                ctx.drawImage(source, 0, 0);
                const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
                let alphaPixels = 0;
                let minX = canvas.width, minY = canvas.height, maxX = -1, maxY = -1;
                for (let y = 0; y < canvas.height; y++) {
                    for (let x = 0; x < canvas.width; x++) {
                        const alpha = data[(y * canvas.width + x) * 4 + 3];
                        if (alpha <= 8) continue;
                        alphaPixels++;
                        minX = Math.min(minX, x); minY = Math.min(minY, y);
                        maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
                    }
                }
                const cornerAlpha = [
                    data[3],
                    data[(canvas.width - 1) * 4 + 3],
                    data[((canvas.height - 1) * canvas.width) * 4 + 3],
                    data[((canvas.height * canvas.width) - 1) * 4 + 3],
                ];
                const bboxW = maxX >= minX ? maxX - minX + 1 : 0;
                const bboxH = maxY >= minY ? maxY - minY + 1 : 0;
                return {
                    width: canvas.width,
                    height: canvas.height,
                    alphaPixels,
                    fill: bboxW && bboxH ? alphaPixels / (bboxW * bboxH) : 0,
                    bboxW,
                    bboxH,
                    opaqueCorners: cornerAlpha.filter((alpha) => alpha > 200).length,
                };
            };
            const drawAtlas = (id, entries, cols, cellW, cellH) => {
                const rows = Math.ceil(entries.length / cols);
                const canvas = document.createElement('canvas');
                canvas.id = id;
                canvas.width = cols * cellW;
                canvas.height = 28 + rows * cellH;
                canvas.style.cssText = 'position:absolute;left:0;top:0;z-index:99999;background:#101827';
                document.body.appendChild(canvas);
                const ctx = canvas.getContext('2d');
                ctx.imageSmoothingEnabled = false;
                ctx.fillStyle = '#101827';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.fillStyle = '#e7f8ff';
                ctx.font = 'bold 15px monospace';
                ctx.fillText(id === 'qa-environment-atlas' ? 'RUNTIME ENVIRONMENT CUTOUTS' : 'FILTERED AI DECOR CUTOUTS', 10, 19);
                entries.forEach(([label, source], index) => {
                    const col = index % cols;
                    const row = Math.floor(index / cols);
                    const x = col * cellW;
                    const y = 28 + row * cellH;
                    for (let yy = 0; yy < cellH; yy += 10) {
                        for (let xx = 0; xx < cellW; xx += 10) {
                            ctx.fillStyle = ((xx / 10 + yy / 10) % 2) ? '#d2d7dd' : '#8f99a5';
                            ctx.fillRect(x + xx, y + yy, 10, 10);
                        }
                    }
                    const maxW = cellW - 20;
                    const maxH = cellH - 40;
                    const scale = Math.min(maxW / source.width, maxH / source.height, id === 'qa-ai-atlas' ? 3 : 1);
                    const w = Math.max(1, Math.round(source.width * scale));
                    const h = Math.max(1, Math.round(source.height * scale));
                    ctx.drawImage(source, x + Math.round((cellW - w) / 2), y + 8 + Math.round((maxH - h) / 2), w, h);
                    ctx.fillStyle = 'rgba(3,8,14,.88)';
                    ctx.fillRect(x + 3, y + cellH - 25, cellW - 6, 22);
                    ctx.fillStyle = '#f4fbff';
                    ctx.font = '11px monospace';
                    ctx.fillText(label.slice(0, 25), x + 7, y + cellH - 10);
                });
            };

            const environment = Object.entries(game.assets.environmentProps || {});
            const ai = Object.entries(game.assets.aiDecorProps || {});
            drawAtlas('qa-environment-atlas', environment, 6, 190, 155);
            drawAtlas('qa-ai-atlas', ai, 10, 100, 100);
            return {
                environment: environment.map(([key, source]) => ({ key, ...analyze(source) })),
                ai: ai.map(([key, source]) => ({ key, ...analyze(source) })),
            };
        });
        check(propReport.ai.length >= 20, 'AI decor extraction retains a useful object set', { count: propReport.ai.length });
        check(propReport.ai.every((entry) => entry.alphaPixels > 12), 'AI decor contains no blank sprites', propReport.ai.filter((entry) => entry.alphaPixels <= 12));
        check(propReport.ai.every((entry) => entry.opaqueCorners < 4), 'AI decor contains no opaque rectangular tile swatches', propReport.ai.filter((entry) => entry.opaqueCorners === 4));
        const tropics = propReport.environment.filter((entry) => entry.key.startsWith('tropics'));
        const matteCleanedTropics = tropics.filter((entry) => ['tropicsLilyCluster', 'tropicsRuins', 'tropicsRuinWall'].includes(entry.key));
        check(tropics.every((entry) => entry.opaqueCorners < 4), 'tropical props contain no full rectangular matte', tropics);
        check(matteCleanedTropics.every((entry) => entry.opaqueCorners === 0), 'matte-cleaned tropical props have transparent corners', matteCleanedTropics);
        await page.locator('#qa-ai-atlas').evaluate((element) => { element.style.display = 'none'; });
        await capture(page, '#qa-environment-atlas', '07_environment_prop_atlas');
        await page.locator('#qa-environment-atlas').evaluate((element) => element.remove());
        await page.locator('#qa-ai-atlas').evaluate((element) => { element.style.display = 'block'; });
        await capture(page, '#qa-ai-atlas', '08_ai_decor_atlas');
        await page.locator('#qa-ai-atlas').evaluate((element) => element.remove());

        const worldReport = await page.evaluate(() => {
            const game = window.__zendoriaGame;
            game.cinematic.cancel();
            const realms = ['driftmere', 'frontier', 'submerged'];
            const canvas = document.createElement('canvas');
            canvas.id = 'qa-world-atlas';
            canvas.width = 1240;
            canvas.height = 1120;
            canvas.style.cssText = 'position:absolute;left:0;top:0;z-index:99999;background:#09111f';
            document.body.appendChild(canvas);
            const ctx = canvas.getContext('2d');
            ctx.imageSmoothingEnabled = false;
            ctx.fillStyle = '#09111f';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#eefcff';
            ctx.font = 'bold 18px monospace';
            ctx.fillText('FULL REALM RENDER ATLAS', 12, 24);
            const slots = [
                { x: 15, y: 50, w: 590, h: 480 },
                { x: 625, y: 50, w: 600, h: 480 },
                { x: 365, y: 575, w: 510, h: 520 },
            ];
            const metrics = [];
            realms.forEach((realmId, index) => {
                game._loadRealm(realmId);
                const source = game._getWorldMapCache();
                const slot = slots[index];
                const scale = Math.min(slot.w / source.width, (slot.h - 28) / source.height);
                const w = Math.max(1, Math.floor(source.width * scale));
                const h = Math.max(1, Math.floor(source.height * scale));
                const x = slot.x + Math.floor((slot.w - w) / 2);
                const y = slot.y + 26 + Math.floor((slot.h - 28 - h) / 2);
                ctx.fillStyle = '#8fffe1';
                ctx.font = 'bold 15px monospace';
                ctx.fillText(`${realmId.toUpperCase()}  ${game.world.cols}x${game.world.rows}`, slot.x + 4, slot.y + 17);
                ctx.drawImage(source, x, y, w, h);
                ctx.strokeStyle = '#526d83';
                ctx.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1);
                metrics.push({ realmId, cols: game.world.cols, rows: game.world.rows, props: game.world.decorProps.length, structures: game.world.structures.length });
            });
            return metrics;
        });
        check(worldReport.length === 3 && worldReport.every((realm) => realm.cols > 0 && realm.rows > 0), 'all realm map renders were generated', worldReport);
        await capture(page, '#qa-world-atlas', '09_full_realm_atlas');
        await page.locator('#qa-world-atlas').evaluate((element) => element.remove());

        const focusRealm = async (realmId, tileX, tileY, name) => {
            const placement = await page.evaluate(({ realmId: targetRealm, tileX: tx, tileY: ty }) => {
                const g = window.__zendoriaGame;
                if (g.currentRealmId !== targetRealm) g._loadRealm(targetRealm);
                g.started = true;
                g.paused = false;
                g.openingOverlayAlpha = 0;
                g.cinematic.cancel();
                // These are late-game art-composition captures. Prevent the
                // synthetic teleport from inheriting minute-zero onboarding,
                // save flashes, or discovery banners that a real arrival at
                // this point in progression would already have cleared.
                g.gameTime = Math.max(g.gameTime, 20);
                g.biomeArrivalTime = g.gameTime - 10;
                g.landmarkDiscovery = null;
                g.saveFlashTimer = 0;
                g._suppressSaveFlash = true;
                for (const prop of (g.world.decorProps || [])) {
                    if (prop.discovery?.id) g.worldState.setFlag(`landmark:${prop.discovery.id}`, true);
                }
                g.player.x = tx * 16 - 16;
                g.player.y = ty * 16 - 20;
                g.player.cx = g.player.x + 16;
                g.player.cy = g.player.y + 20;
                const focusedBiome = g.world.getBiomeInfoAtWorld(g.player.cx, g.player.cy);
                g._hudBiomeKey = focusedBiome.key;
                g._hudBiomeArrivedAt = g.gameTime - 10;
                g.lastObjectiveText = g._currentObjectiveText();
                g.objectivePulseTimer = 0;
                g.camera.snap(g.player, g.world.pixelW, g.world.pixelH);
                return { realm: g.currentRealmId, x: g.player.x, y: g.player.y };
            }, { realmId, tileX, tileY });
            await page.waitForTimeout(250);
            await page.evaluate(() => {
                const g = window.__zendoriaGame;
                g.landmarkDiscovery = null;
                g.saveFlashTimer = 0;
                g.lastObjectiveText = g._currentObjectiveText();
                g.objectivePulseTimer = 0;
            });
            check(placement.realm === realmId, `${name} focus loaded ${realmId}`, placement);
            await capture(page, '#game-canvas', name);
        };

        const focusProp = async (realmId, propKey, name, playerSide = -1) => {
            const placement = await page.evaluate(({ realmId: targetRealm, propKey: key, side }) => {
                const g = window.__zendoriaGame;
                if (g.currentRealmId !== targetRealm) g._loadRealm(targetRealm);
                g.started = true;
                g.paused = false;
                g.cinematic.cancel();
                g.gameTime = Math.max(g.gameTime, 20);
                g.biomeArrivalTime = g.gameTime - 10;
                g.landmarkDiscovery = null;
                g.saveFlashTimer = 0;
                g._suppressSaveFlash = true;
                g.damageNumbers.length = 0;
                g.particles.length = 0;
                for (const candidate of (g.world.decorProps || [])) {
                    if (candidate.discovery?.id) g.worldState.setFlag(`landmark:${candidate.discovery.id}`, true);
                }
                const matches = (g.world.decorProps || []).filter((candidate) => candidate.key === key);
                const prop = matches[0];
                if (!prop) return null;

                // These captures validate terrain/landmark composition. Keep
                // one real player for scale but move unrelated actors outside
                // the frame; their animation and combat presentation have
                // dedicated release captures below.
                for (const actor of [g.elara, g.boatman, ...(g.npcs || []), ...(g.enemies || [])]) {
                    if (!actor) continue;
                    actor.x = -4096;
                    actor.y = -4096;
                    if ('nameplateAlpha' in actor) actor.nameplateAlpha = 0;
                }

                // Compose the hero prop in the right third and the player on
                // its clear approach side.  Using the prop's actual runtime
                // bounds keeps this regression meaningful when art is revised.
                const visualCx = prop.baseX;
                const visualCy = prop.baseY - prop.h * 0.5;
                const approach = Math.max(48, Math.min(78, prop.w * 0.68));
                g.player.x = prop.baseX + side * approach - g.player.w * 0.5;
                g.player.y = prop.baseY - 24 - g.player.h;
                g.player.cx = g.player.x + g.player.w * 0.5;
                g.player.cy = g.player.y + g.player.h * 0.5;
                g.player.direction = side < 0 ? 2 : 1;
                for (const npc of [g.elara, g.boatman, ...(g.npcs || [])]) {
                    if (npc) npc.nameplateAlpha = 0;
                }
                const cameraProxy = {
                    // With the player on the left (side=-1), bias the camera
                    // left so the landmark lands in the right visual third.
                    cx: visualCx + side * 38,
                    cy: visualCy + 7,
                    moving: false,
                    direction: g.player.direction,
                };
                g.camera.snap(cameraProxy, g.world.pixelW, g.world.pixelH);
                const screen = {
                    left: prop.x - g.camera.x,
                    top: prop.y - g.camera.y,
                    right: prop.x + prop.w - g.camera.x,
                    bottom: prop.y + prop.h - g.camera.y,
                };
                const focusedBiome = g.world.getBiomeInfoAtWorld(g.player.cx, g.player.cy);
                g._hudBiomeKey = focusedBiome.key;
                g._hudBiomeArrivedAt = g.gameTime - 10;
                g.lastObjectiveText = g._currentObjectiveText();
                g.objectivePulseTimer = 0;
                return { realm: g.currentRealmId, key: prop.key, screen, playerX: g.player.cx - g.camera.x };
            }, { realmId, propKey, side: playerSide });
            check(!!placement, `${name} found ${propKey}`, placement);
            if (!placement) return;
            check(
                placement.screen.left >= 2 && placement.screen.right <= 382
                && placement.screen.top >= 27 && placement.screen.bottom <= 212,
                `${name} keeps hero art inside HUD-safe camera bounds`,
                placement,
            );
            check(
                placement.playerX >= 42 && placement.playerX <= 342,
                `${name} keeps the player in the readable middle field`,
                placement,
            );
            await page.waitForTimeout(160);
            const presentation = await page.evaluate((key) => {
                const g = window.__zendoriaGame;
                const prop = (g.world.decorProps || []).find((candidate) => candidate.key === key);
                const stats = (g._lastPropPresentationStats || []).map((entry) => ({ ...entry }));
                const target = stats.find((entry) => entry.key === key && entry.hierarchy === 'focus')
                    || stats.find((entry) => entry.key === key);
                const profile = prop ? g._landmarkSceneProfile(prop) : null;
                return {
                    target,
                    profile,
                    visibleCount: stats.filter((entry) => entry.visibleRatio > 0.08).length,
                    solidVisibility: stats
                        .filter((entry) => entry.blocking && entry.footprintVisible && entry.visibleRatio > 0.04)
                        .map((entry) => ({
                            key: entry.key,
                            alpha: entry.alpha,
                            visibleRatio: entry.visibleRatio,
                            footprintVisible: entry.footprintVisible,
                        })),
                };
            }, propKey);
            check(
                !!presentation.target
                && presentation.target.hierarchy === 'focus'
                && presentation.target.grounded
                && presentation.target.visibleRatio >= 0.90
                && presentation.target.alpha >= 0.90,
                `${name} renders a fully visible grounded focal landmark`,
                presentation,
            );
            check(
                !!presentation.profile
                && Number.isFinite(presentation.profile.footprintScale)
                && presentation.profile.footprintScale >= 1.1,
                `${name} owns an authored site-footprint profile`,
                presentation.profile,
            );
            check(
                presentation.solidVisibility.every((entry) => entry.alpha >= 0.46),
                `${name} keeps every visible solid prop readable`,
                presentation.solidVisibility,
            );
            await capture(page, '#game-canvas', name);
        };
        // Use a real carved causeway cell.  The former 69,69 staging point is
        // open lagoon water; direct teleporting there made a collision-safe
        // route look like the hero could stand at sea.
        await focusRealm('frontier', 68, 68, '10_swamp_route_focus');
        await focusProp('frontier', 'tropicsRuins', '11_swamp_west_ruins_focus', -1);
        await focusProp('frontier', 'tropicsRuinWall', '12_swamp_east_wall_focus', -1);
        await focusProp('frontier', 'moonLotusSanctuary', '13_swamp_palms_focus', -1);
        await focusProp('driftmere', 'starfallCrystalShrine', '14_starfall_shrine_focus', -1);
        await focusProp('frontier', 'windHarpSanctuary', '15_wind_harp_focus', -1);
        await focusProp('submerged', 'tidelightOrrery', '16_tidelight_orrery_focus', -1);
        await focusProp('driftmere', 'driftwoodLanternArch', '17_driftmere_support_route_focus', -1);

        // Exercise the real discovery path rather than only staging static
        // gallery captures. The camera must frame hero + complete landmark,
        // while the compact discovery card chooses the opposite screen side.
        const discoveryStart = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            g._loadRealm('driftmere');
            g.started = true;
            g.paused = false;
            g.cinematic.cancel();
            g.gameTime = Math.max(g.gameTime, 32);
            g.biomeArrivalTime = g.gameTime - 10;
            g._hudBiomeArrivedAt = g.gameTime - 10;
            g.saveFlashTimer = 0;
            g._suppressSaveFlash = true;
            const prop = (g.world.decorProps || []).find((candidate) => candidate.key === 'starfallCrystalShrine');
            if (!prop?.discovery) return null;
            for (const candidate of (g.world.decorProps || [])) {
                if (candidate.discovery?.id) g.worldState.setFlag(`landmark:${candidate.discovery.id}`, true);
            }
            g.worldState.setFlag(`landmark:${prop.discovery.id}`, false);
            g.player.x = prop.baseX - 42 - g.player.w * 0.5;
            g.player.y = prop.baseY - g.player.h;
            g.player.cx = g.player.x + g.player.w * 0.5;
            g.player.cy = g.player.y + g.player.h * 0.5;
            g.player.direction = 2;
            g.player.moving = false;
            g.camera.snap(g.player, g.world.pixelW, g.world.pixelH);
            g._updateLandmarkDiscoveries();
            return {
                key: prop.key,
                discovered: g.landmarkDiscovery?.landmarkKey,
                playerCx: g.player.cx,
                propBaseX: prop.baseX,
            };
        });
        check(
            discoveryStart?.discovered === 'starfallCrystalShrine',
            'real proximity path triggers the Starfall landmark discovery',
            discoveryStart,
        );
        await page.waitForTimeout(620);
        const discoveryFraming = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            const prop = (g.world.decorProps || []).find((candidate) => candidate.key === 'starfallCrystalShrine');
            if (!prop || !g.landmarkDiscovery) return null;
            return {
                key: g.landmarkDiscovery.landmarkKey,
                age: g.gameTime - g.landmarkDiscovery.startedAt,
                screen: {
                    left: prop.x - g.camera.x,
                    top: prop.y - g.camera.y,
                    right: prop.x + prop.w - g.camera.x,
                    bottom: prop.y + prop.h - g.camera.y,
                },
                player: {
                    x: g.player.cx - g.camera.x,
                    y: g.player.cy - g.camera.y,
                },
                camera: { x: g.camera.x, y: g.camera.y },
            };
        });
        check(
            !!discoveryFraming
            && discoveryFraming.screen.left >= 2
            && discoveryFraming.screen.right <= 382
            && discoveryFraming.screen.top >= 27
            && discoveryFraming.screen.bottom <= 212,
            'landmark discovery camera keeps the complete hero art in HUD-safe bounds',
            discoveryFraming,
        );
        check(
            !!discoveryFraming
            && discoveryFraming.player.x >= 34 && discoveryFraming.player.x <= 350
            && discoveryFraming.player.y >= 36 && discoveryFraming.player.y <= 202,
            'landmark discovery camera retains the controllable hero in the readable field',
            discoveryFraming,
        );
        await capture(page, '#game-canvas', '17b_landmark_discovery_framing');

        // Release-facing combat evidence. Static atlases prove direction and
        // hitbox math, but they cannot reveal whether combat reads as a whole
        // scene. Stage deterministic, close-range encounters with the enemy,
        // player, telegraph/impact, and HUD all inside the safe camera area.
        const combatImpact = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            g._loadRealm('frontier');
            g.started = true;
            g.paused = false;
            g.cinematic.cancel();
            g.gameTime = Math.max(g.gameTime, 28);
            g._suppressSaveFlash = true;
            g.saveFlashTimer = 0;
            g.landmarkDiscovery = null;
            const enemy = g.enemies.find((candidate) => candidate.kind === 'rusher')
                || g.enemies.find((candidate) => candidate.kind === 'sunscarab')
                || g.enemies.find((candidate) => candidate.kind === 'duneWarden')
                || g.enemies.find((candidate) => candidate.isAlive());
            if (!enemy) return null;
            // Stage the impact on the authored approach to the Wind Harp:
            // clear fighting room on the left, complete landmark silhouette
            // on the right, and no climate/coast seam beneath the actors.
            g.player.x = 64 * 16;
            g.player.y = 46 * 16;
            g.player.direction = 2;
            g.player.attackDirection = 2;
            g.player.attackCooldownTimer = 0;
            g.player._startAttack();
            g.player.attackTimer = g.player.attackDuration * 0.66;
            // Playwright's element screenshot can take longer than the
            // remaining ~180 ms swing. Freeze this already-valid live state
            // so the captured pixels cannot race into the following idle
            // frame after the timing/hitbox assertions have sampled it.
            g.player.update = () => {};
            // Rusher's contact box begins six pixels inside its art. Offset
            // the sprite by 41 so that hidden inset still overlaps the
            // live Shardfang rectangle by one pixel at the contact diamond.
            enemy.x = g.player.x + 41;
            enemy.y = g.player.y + 6;
            enemy.homeX = enemy.x;
            enemy.homeY = enemy.y;
            enemy.stunTimer = 1.5;
            enemy.update = () => {};
            // Keep a short real hurt response without freezing an opaque tint
            // over the weapon arc. The old staged particle fan formed a pale
            // counterfeit crescent, so the capture now relies on live weapon
            // rendering and the enemy's restrained native flash only.
            enemy.flashTimer = 0.04;
            enemy.health = Math.max(2, Math.ceil(enemy.maxHealth * 0.56));
            g.player.health = g.player.maxHealth;
            g.player.invulnTimer = 0;
            // The screenshot is a deterministic presentation frame, not a
            // second random damage roll. Mark this swing as already resolved
            // so the live update loop cannot add a random crit star/toast on
            // top of the staged hit reaction.
            g.player.registerAttackHit(enemy.id);
            g._spawnDamageNumber(enemy.cx, enemy.y - 3, g.player.attackDamage, { crit: false });
            const biome = g.world.getBiomeInfoAtWorld(g.player.cx, g.player.cy);
            g._hudBiomeKey = biome.key;
            g._hudBiomeArrivedAt = g.gameTime - 10;
            g.lastObjectiveText = g._currentObjectiveText();
            g.objectivePulseTimer = 0;
            g.camera.snap(g.player, g.world.pixelW, g.world.pixelH);
            const attackRect = g.player.getAttackRect();
            const enemyRect = enemy.getHitbox?.() || { x: enemy.x, y: enemy.y, w: enemy.w, h: enemy.h };
            const overlapsRealHitbox = !!attackRect
                && attackRect.x < enemyRect.x + enemyRect.w
                && attackRect.x + attackRect.w > enemyRect.x
                && attackRect.y < enemyRect.y + enemyRect.h
                && attackRect.y + attackRect.h > enemyRect.y;
            return {
                kind: enemy.kind,
                playerX: g.player.x,
                enemyX: enemy.x,
                externalAttackOverlay: g.player.externalAttackOverlay,
                attackTimer: g.player.attackTimer,
                attackRect,
                enemyRect,
                overlapsRealHitbox,
            };
        });
        check(!!combatImpact, 'combat impact scene contains a visible target', combatImpact);
        check(
            combatImpact?.overlapsRealHitbox === true,
            'combat impact target overlaps the live directional Shardfang hitbox',
            combatImpact,
        );
        check(
            combatImpact?.externalAttackOverlay === true && combatImpact?.attackTimer > 0,
            'combat impact uses the live post-entity weapon-effect layer',
            combatImpact,
        );
        await page.waitForTimeout(35);
        const combatOverlayEvidence = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            const canvas = document.querySelector('#game-canvas');
            const ctx = canvas.getContext('2d');
            const left = Math.max(0, Math.floor(g.player.x + 18 - g.camera.x));
            const top = Math.max(0, Math.floor(g.player.y + 1 - g.camera.y));
            const right = Math.min(canvas.width, Math.ceil(g.player.x + 52 - g.camera.x));
            const bottom = Math.min(canvas.height, Math.ceil(g.player.y + 43 - g.camera.y));
            const data = ctx.getImageData(left, top, Math.max(1, right - left), Math.max(1, bottom - top)).data;
            let cyanPixels = 0;
            for (let i = 0; i < data.length; i += 4) {
                const r = data[i];
                const green = data[i + 1];
                const blue = data[i + 2];
                if (blue >= 150 && blue - r >= 34 && green - r >= 22) cyanPixels += 1;
            }
            return {
                drawCount: g.player.attackOverlayDrawCount,
                progress: g.player.lastAttackOverlayProgress,
                context: g.player.lastAttackOverlayContext,
                pixelCrescentDrawCount: g.player.pixelCrescentDrawCount || 0,
                pixelCrescent: g.player.lastPixelCrescent || null,
                attackTimer: g.player.attackTimer,
                trailEntries: g.player.slashTrail?.length || 0,
                cyanPixels,
                probe: { left, top, right, bottom },
            };
        });
        check(
            combatOverlayEvidence.drawCount > 0 && combatOverlayEvidence.attackTimer > 0,
            'combat impact actually renders the post-entity overlay before capture',
            combatOverlayEvidence,
        );
        check(
            combatOverlayEvidence.cyanPixels >= 8,
            'combat impact retains a visible cyan Shardfang crescent at contact',
            combatOverlayEvidence,
        );
        await capture(page, '#game-canvas', '18_combat_impact_focus');

        const telegraphScene = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            const enemy = g.enemies.find((candidate) => candidate.kind === 'tacticalArcher')
                || g.enemies.find((candidate) => candidate.isAlive());
            if (!enemy) return null;
            g.damageNumbers.length = 0;
            g.particles.length = 0;
            g.toast = '';
            g.toastTimer = 0;
            g.player.attackTimer = 0;
            // Stage the anticipation frame in the open salt interior, away
            // from both coast and salt/desert contour seams.
            g.player.x = 25 * 16;
            g.player.y = 37 * 16;
            enemy.x = g.player.x + 76;
            enemy.y = g.player.y + 8;
            enemy.homeX = enemy.x;
            enemy.homeY = enemy.y;
            enemy.stunTimer = 0;
            enemy.state = 'chase';
            // Give the QA capture enough clock headroom to survive a clamped
            // browser frame while remaining in the near-release pose.
            enemy.attackTotal = 2.0;
            enemy.attackTimer = 0.72;
            enemy.firedThisAttack = false;
            enemy._aimDirX = -1;
            enemy._aimDirY = 0;
            enemy.facingLeft = true;
            enemy.update = () => {};
            const biome = g.world.getBiomeInfoAtWorld(g.player.cx, g.player.cy);
            g._hudBiomeKey = biome.key;
            g._hudBiomeArrivedAt = g.gameTime - 10;
            g.lastObjectiveText = g._currentObjectiveText();
            g.objectivePulseTimer = 0;
            g.camera.snap(g.player, g.world.pixelW, g.world.pixelH);
            return { kind: enemy.kind, attackTimer: enemy.attackTimer };
        });
        check(!!telegraphScene, 'combat telegraph scene contains a ranged threat', telegraphScene);
        await page.waitForTimeout(35);
        await capture(page, '#game-canvas', '19_combat_telegraph_focus');
        await page.evaluate(() => window.__zendoriaGame._loadRealm('frontier'));

        const finalState = await page.evaluate(() => {
            const g = window.__zendoriaGame;
            return {
                realm: g.currentRealmId,
                npcGenerated: Object.keys(g.assets.npcGeneratedVariants || {}).length,
                npcDerived: Object.keys(g.assets.npcVariants || {}).length,
                aiDecor: Object.keys(g.assets.aiDecorProps || {}).length,
                environmentProps: Object.keys(g.assets.environmentProps || {}).length,
            };
        });
        check(finalState.realm === 'frontier', 'visual runner completed in the requested swamp realm', finalState);

        const report = {
            timestamp: new Date().toISOString(),
            success: errors.length === 0,
            errors,
            assertions,
            artifacts,
            opening: { early: earlyOpening, reveal, skipped },
            npcMetrics: npcReport,
            playerAttackRects: playerReport,
            propMetrics: propReport,
            worldMetrics: worldReport,
            finalState,
        };
        fs.writeFileSync(path.join(OUTPUT_DIR, 'visual_report.json'), JSON.stringify(report, null, 2));
        console.log(`Visual regression ${report.success ? 'PASSED' : 'FAILED'}: ${OUTPUT_DIR}`);
        if (!report.success) console.error(errors.join('\n'));
        return report.success;
    } catch (error) {
        errors.push(`Visual runner crashed: ${error.stack || error.message}`);
        fs.writeFileSync(path.join(OUTPUT_DIR, 'visual_report.json'), JSON.stringify({
            timestamp: new Date().toISOString(),
            success: false,
            errors,
            assertions,
            artifacts,
        }, null, 2));
        console.error(error);
        return false;
    } finally {
        if (browser) await browser.close();
        if (server) await stopStaticServer(server);
    }
}

if (require.main === module) {
    run().then((success) => {
        if (!success) process.exitCode = 1;
    }).catch((error) => {
        console.error(error);
        process.exitCode = 1;
    });
}

module.exports = { run };
