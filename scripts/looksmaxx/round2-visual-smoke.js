const fs = require('fs');
const path = require('path');
const { chromium } = require('../harness/node_modules/playwright-core');

const URL = 'http://127.0.0.1:8876/?dev=1&resetSave=1';
const ROOT = path.resolve(__dirname, '..', '..');
const TMP_DIR = path.join(ROOT, 'tmp');
const RUN_ID = new Date().toISOString().replace(/[:.]/g, '-');

function fail(message) {
    throw new Error(message);
}

async function launchLocalBrowser() {
    const launchOptions = { headless: true };
    const attempts = [
        ['msedge', 'Edge'],
        ['chrome', 'Chrome'],
    ];

    const failures = [];
    for (const [channel, name] of attempts) {
        try {
            const browser = await chromium.launch({ ...launchOptions, channel });
            return { browser, browserName: name, channel };
        } catch (error) {
            failures.push(`${name}: ${error.message}`);
        }
    }

    fail(`Could not launch local Edge or Chrome. ${failures.join(' | ')}`);
}

async function canvasStats(page) {
    return page.evaluate(() => {
        const canvas = document.getElementById('game-canvas');
        if (!canvas) return { exists: false };
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return { exists: true, readable: false };

        const { width, height } = canvas;
        const step = 8;
        const data = ctx.getImageData(0, 0, width, height).data;
        let sampled = 0;
        let visible = 0;
        let nonBlack = 0;
        const seen = new Set();

        for (let y = 0; y < height; y += step) {
            for (let x = 0; x < width; x += step) {
                const i = (y * width + x) * 4;
                const r = data[i];
                const g = data[i + 1];
                const b = data[i + 2];
                const a = data[i + 3];
                sampled += 1;
                if (a > 0) visible += 1;
                if (a > 0 && r + g + b > 24) nonBlack += 1;
                seen.add(`${r},${g},${b},${a}`);
            }
        }

        return {
            exists: true,
            readable: true,
            width,
            height,
            sampled,
            visible,
            nonBlack,
            uniqueColors: seen.size,
        };
    });
}

async function run() {
    fs.mkdirSync(TMP_DIR, { recursive: true });

    const errors = [];
    const consoleErrors = [];
    const pageErrors = [];
    const screenshots = {
        title: path.join(TMP_DIR, `looksmaxx-round2-title-${RUN_ID}.png`),
        freshGame: path.join(TMP_DIR, `looksmaxx-round2-fresh-game-${RUN_ID}.png`),
    };

    let browser;
    let browserName = null;
    let channel = null;
    let title = '';
    let overlayHidden = false;
    let gameStarted = false;
    let stats = null;

    try {
        const launched = await launchLocalBrowser();
        browser = launched.browser;
        browserName = launched.browserName;
        channel = launched.channel;

        const page = await browser.newPage({ viewport: { width: 820, height: 760 } });
        page.on('console', (message) => {
            if (message.type() === 'error') consoleErrors.push(message.text());
        });
        page.on('pageerror', (error) => {
            pageErrors.push(error.message);
        });

        await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await page.waitForFunction(() => !!window.__zendoriaGame, null, { timeout: 30000 });
        await page.waitForTimeout(500);

        title = await page.title();
        await page.screenshot({ path: screenshots.title, fullPage: true });

        await page.keyboard.press('Enter');
        await page.waitForTimeout(1800);

        await page.waitForFunction(() => {
            const game = window.__zendoriaGame;
            const overlay = document.getElementById('game-overlay');
            return !!game && game.started === true && !!overlay && overlay.classList.contains('hidden');
        }, null, { timeout: 5000 });

        await page.screenshot({ path: screenshots.freshGame, fullPage: true });

        overlayHidden = await page.evaluate(() => {
            const overlay = document.getElementById('game-overlay');
            if (!overlay) return false;
            const style = window.getComputedStyle(overlay);
            return overlay.classList.contains('hidden') || style.display === 'none' || style.visibility === 'hidden';
        });
        gameStarted = await page.evaluate(() => window.__zendoriaGame?.started === true);

        stats = await canvasStats(page);
        if (!stats.exists) fail('#game-canvas not found');
        if (!stats.readable) fail('#game-canvas was not readable');
        if (!stats.width || !stats.height) fail('#game-canvas has no drawable size');
        if (stats.nonBlack < Math.max(4, Math.floor(stats.sampled * 0.01)) || stats.uniqueColors < 3) {
            fail(`canvas appears blank: ${JSON.stringify(stats)}`);
        }
        if (!overlayHidden) fail('title overlay is not hidden');
        if (!gameStarted) fail('game did not start');
        if (consoleErrors.length) fail(`console errors: ${consoleErrors.join(' | ')}`);
        if (pageErrors.length) fail(`page errors: ${pageErrors.join(' | ')}`);
    } catch (error) {
        errors.push(error.message);
    } finally {
        if (browser) await browser.close();
    }

    const result = {
        ok: errors.length === 0,
        url: URL,
        browser: browserName,
        channel,
        title,
        screenshots,
        assertions: {
            devHookPresent: true,
            noConsoleErrors: consoleErrors.length === 0,
            noPageErrors: pageErrors.length === 0,
            overlayHidden,
            gameStarted,
            canvasNonblank: !!stats && stats.nonBlack >= Math.max(4, Math.floor(stats.sampled * 0.01)) && stats.uniqueColors >= 3,
        },
        canvas: stats,
        errors,
    };

    console.log(JSON.stringify(result, null, 2));
    if (!result.ok) process.exitCode = 1;
}

run();
