// Regression guard for the ambient NPC sprite contract.
// Run: node scripts/sim/npc-sprite-family-test.mjs
import fs from 'node:fs';

let passed = 0;
let failed = 0;
function check(name, condition, detail = '') {
    if (condition) passed++;
    else {
        failed++;
        console.error(`  FAIL: ${name}${detail ? ` — ${detail}` : ''}`);
    }
}

function parseHex(color) {
    const hex = String(color).replace('#', '');
    if (hex.length !== 6) throw new Error(`Unsupported test color: ${color}`);
    return [
        Number.parseInt(hex.slice(0, 2), 16),
        Number.parseInt(hex.slice(2, 4), 16),
        Number.parseInt(hex.slice(4, 6), 16),
        255,
    ];
}

class FakeCanvasContext {
    constructor(canvas) {
        this.canvas = canvas;
        this.fillStyle = '#000000';
        this.imageSmoothingEnabled = true;
        this.data = new Uint8ClampedArray(canvas.width * canvas.height * 4);
    }

    fillRect(x, y, width, height) {
        const rgba = parseHex(this.fillStyle);
        const x0 = Math.max(0, Math.floor(x));
        const y0 = Math.max(0, Math.floor(y));
        const x1 = Math.min(this.canvas.width, Math.ceil(x + width));
        const y1 = Math.min(this.canvas.height, Math.ceil(y + height));
        for (let py = y0; py < y1; py++) {
            for (let px = x0; px < x1; px++) {
                const i = (py * this.canvas.width + px) * 4;
                this.data.set(rgba, i);
            }
        }
    }

    getImageData() {
        return { data: this.data, width: this.canvas.width, height: this.canvas.height };
    }

    putImageData(imageData) {
        this.data.set(imageData.data);
    }

    drawImage(image, dx = 0, dy = 0) {
        const source = image.getContext('2d').getImageData();
        for (let y = 0; y < image.height; y++) {
            for (let x = 0; x < image.width; x++) {
                const sourceI = (y * image.width + x) * 4;
                const targetI = ((y + dy) * this.canvas.width + x + dx) * 4;
                this.data.set(source.data.subarray(sourceI, sourceI + 4), targetI);
            }
        }
    }
}

class FakeCanvas {
    constructor() {
        this.width = 0;
        this.height = 0;
        this.context = null;
    }

    getContext(kind) {
        if (kind !== '2d') return null;
        if (!this.context) this.context = new FakeCanvasContext(this);
        return this.context;
    }
}

globalThis.document = {
    createElement: (tag) => {
        if (tag !== 'canvas') throw new Error(`Unexpected element in NPC test: ${tag}`);
        return new FakeCanvas();
    },
};

const {
    NPC_SPRITE_STANDARD,
    PLAYER_SPRITE_STANDARD,
    PLAYER_SLASH_COLOR_STANDARD,
    createUnifiedPlayerSpriteSheet,
    createUnifiedNpcVariant,
    preparePlayerSlashEffect,
} = await import('../../js/assets.js?npc-sprite-family-test');

check('standard is 32x40', NPC_SPRITE_STANDARD.width === 32 && NPC_SPRITE_STANDARD.height === 40);
check('standard requires a four-beat grounded cycle', NPC_SPRITE_STANDARD.frameCount === 4);
check('NPC cycle declares settle, two plants and a passing gesture',
    NPC_SPRITE_STANDARD.frameSemantics.join(',') === 'settle,plant-left,passing-gesture,plant-right');
check('hero and NPCs share the same hard-alpha character grammar',
    PLAYER_SPRITE_STANDARD.width === NPC_SPRITE_STANDARD.width
    && PLAYER_SPRITE_STANDARD.height === NPC_SPRITE_STANDARD.height
    && PLAYER_SPRITE_STANDARD.baselineY === NPC_SPRITE_STANDARD.baselineY
    && PLAYER_SPRITE_STANDARD.outlinePx === NPC_SPRITE_STANDARD.outlinePx
    && PLAYER_SPRITE_STANDARD.outlineColor === NPC_SPRITE_STANDARD.outlineColor
    && PLAYER_SPRITE_STANDARD.lightDirection === NPC_SPRITE_STANDARD.lightDirection
    && PLAYER_SPRITE_STANDARD.alphaMode === NPC_SPRITE_STANDARD.alphaMode);
check('hero and NPCs share the actor size class and compact contact shadow',
    PLAYER_SPRITE_STANDARD.sizeClass === 'actor'
    && NPC_SPRITE_STANDARD.sizeClass === 'actor'
    && PLAYER_SPRITE_STANDARD.contactShadow === NPC_SPRITE_STANDARD.contactShadow
    && NPC_SPRITE_STANDARD.contactShadow.width === 14
    && NPC_SPRITE_STANDARD.contactShadow.height === 2);
check('all named NPC IDs are represented', NPC_SPRITE_STANDARD.generatedIds.length === 25,
    `count=${NPC_SPRITE_STANDARD.generatedIds.length}`);

const slashSource = document.createElement('canvas');
slashSource.width = 2;
slashSource.height = 1;
const slashSourceCtx = slashSource.getContext('2d');
slashSourceCtx.fillStyle = '#ffffff';
slashSourceCtx.fillRect(0, 0, 1, 1);
slashSourceCtx.fillStyle = '#787878';
slashSourceCtx.fillRect(1, 0, 1, 1);
const preparedSlash = preparePlayerSlashEffect(slashSource).getContext('2d').getImageData().data;
check('bright neutral slash core is remapped to unmistakable sea-glass blue',
    preparedSlash[0] === PLAYER_SLASH_COLOR_STANDARD.targetRgb[0]
    && preparedSlash[1] === PLAYER_SLASH_COLOR_STANDARD.targetRgb[1]
    && preparedSlash[2] === PLAYER_SLASH_COLOR_STANDARD.targetRgb[2]
    && preparedSlash[2] > preparedSlash[1]
    && preparedSlash[1] > preparedSlash[0]);
check('bright slash core alpha is capped instead of becoming a white card',
    preparedSlash[3] === PLAYER_SLASH_COLOR_STANDARD.brightestAlpha);
check('dark neutral slash details survive recoloring unchanged',
    preparedSlash[4] === 120 && preparedSlash[5] === 120
    && preparedSlash[6] === 120 && preparedSlash[7] === 255);

function analyze(frame) {
    const { data } = frame.getContext('2d').getImageData();
    let opaque = 0;
    let partial = 0;
    let minY = frame.height;
    let maxY = -1;
    let minX = frame.width;
    let maxX = -1;
    for (let i = 0; i < data.length; i += 4) {
        const alpha = data[i + 3];
        if (alpha > 0 && alpha < 255) partial++;
        if (alpha === 0) continue;
        opaque++;
        const y = Math.floor((i / 4) / frame.width);
        const x = (i / 4) % frame.width;
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
    }
    return { data, opaque, partial, minX, maxX, minY, maxY };
}

function fingerprint(data) {
    let hash = 2166136261;
    for (const value of data) {
        hash ^= value;
        hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(16);
}

function analyzeRegion(canvas, cellX, cellY, width, height) {
    const source = canvas.getContext('2d').getImageData().data;
    const data = new Uint8ClampedArray(width * height * 4);
    let opaque = 0;
    let partial = 0;
    let minY = height;
    let maxY = -1;
    let minX = width;
    let maxX = -1;
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const sourceI = ((cellY + y) * canvas.width + cellX + x) * 4;
            const targetI = (y * width + x) * 4;
            data.set(source.subarray(sourceI, sourceI + 4), targetI);
            const alpha = source[sourceI + 3];
            if (alpha > 0 && alpha < 255) partial++;
            if (alpha === 0) continue;
            opaque++;
            minX = Math.min(minX, x);
            maxX = Math.max(maxX, x);
            minY = Math.min(minY, y);
            maxY = Math.max(maxY, y);
        }
    }
    return { data, opaque, partial, minX, maxX, minY, maxY };
}

function differingPixels(a, b) {
    let changed = 0;
    for (let i = 0; i < a.length; i += 4) {
        if (a[i] !== b[i]
            || a[i + 1] !== b[i + 1]
            || a[i + 2] !== b[i + 2]
            || a[i + 3] !== b[i + 3]) changed++;
    }
    return changed;
}

function matchingPixels(data, acceptedColors) {
    const pixels = [];
    for (let i = 0; i < data.length; i += 4) {
        const key = `${data[i]},${data[i + 1]},${data[i + 2]},${data[i + 3]}`;
        if (!acceptedColors.has(key)) continue;
        const pixel = i / 4;
        pixels.push({ x: pixel % 32, y: Math.floor(pixel / 32) });
    }
    return pixels;
}

const playerSheet = createUnifiedPlayerSpriteSheet();
check('hero sheet is a deterministic 7x4 frame atlas with authored action phases',
    playerSheet.width === 32 * 7 && playerSheet.height === 40 * 4,
    `size=${playerSheet.width}x${playerSheet.height}`);

const playerFingerprints = new Set();
const playerIdleHeights = [];
const outlineRgba = new Set([`${parseHex(PLAYER_SPRITE_STANDARD.outlineColor).join(',')}`]);
const contactShadowRgba = new Set([`${parseHex(PLAYER_SPRITE_STANDARD.contactShadow.color).join(',')}`]);
for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 7; col++) {
        const frame = analyzeRegion(playerSheet, col * 32, row * 40, 32, 40);
        check(`hero frame ${col},${row} uses hard alpha`, frame.partial === 0);
        check(`hero frame ${col},${row} shares the grounded baseline`,
            frame.maxY === PLAYER_SPRITE_STANDARD.baselineY,
            `maxY=${frame.maxY}`);
        check(`hero frame ${col},${row} keeps transparent atlas corners`,
            frame.data[3] === 0
            && frame.data[(31 * 4) + 3] === 0
            && frame.data[(39 * 32 * 4) + 3] === 0
            && frame.data[((40 * 32 - 1) * 4) + 3] === 0);
        check(`hero frame ${col},${row} has a readable one-pixel outline`,
            matchingPixels(frame.data, outlineRgba).length >= 45);
        check(`hero frame ${col},${row} retains the shared hard contact wedge`,
            matchingPixels(frame.data, contactShadowRgba).filter((pixel) => pixel.y >= 37).length >= 2);
        const heroInkRatio = matchingPixels(frame.data, outlineRgba).length / frame.opaque;
        check(`hero frame ${col},${row} stays inside the sparse structural-ink budget`,
            heroInkRatio >= 0.10 && heroInkRatio <= 0.48,
            `ratio=${heroInkRatio.toFixed(3)}`);
        check(`hero frame ${col},${row} stays within the shared authored scale`,
            frame.maxX - frame.minX + 1 >= 20
            && frame.maxX - frame.minX + 1 <= 31
            && frame.maxY - frame.minY + 1 >= 34
            && frame.maxY - frame.minY + 1 <= 38,
            `bounds=${frame.minX},${frame.minY}..${frame.maxX},${frame.maxY}`);
        if (col === 0) playerIdleHeights.push(frame.maxY - frame.minY + 1);
        playerFingerprints.add(fingerprint(frame.data));
    }
}
check('all twenty-eight hero direction/action silhouettes are distinct',
    playerFingerprints.size === 28,
    `unique=${playerFingerprints.size}/28`);

for (let row = 0; row < 4; row++) {
    const actionFingerprints = [5, 4, 6].map((col) => fingerprint(
        analyzeRegion(playerSheet, col * 32, row * 40, 32, 40).data,
    ));
    check(`hero row ${row} has distinct anticipation/contact/follow-through silhouettes`,
        new Set(actionFingerprints).size === 3,
        actionFingerprints.join('/'));
}

// Cyan sword pixels must occupy the same half-plane advertised by each
// attack row. This catches accidental row swaps even when the frame count and
// body animation remain valid.
// Directionality is measured from the unique sea-glass blade core. The pale
// tip color is intentionally shared with eyes/fungus highlights elsewhere on
// the hero, so including it would measure the whole character rather than
// the sword half-plane.
const bladeRgba = new Set([parseHex(PLAYER_SPRITE_STANDARD.bladeColors[0]).join(',')]);
const attackBladePixels = Array.from({ length: 4 }, (_, row) => matchingPixels(
    analyzeRegion(playerSheet, 4 * 32, row * 40, 32, 40).data,
    bladeRgba,
));
const mean = (values) => values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
check('DOWN attack blade points below the body', mean(attackBladePixels[0].map((p) => p.y)) > 28);
check('LEFT attack blade points left of the body', mean(attackBladePixels[1].map((p) => p.x)) < 9);
check('RIGHT attack blade points right of the body', mean(attackBladePixels[2].map((p) => p.x)) > 23);
check('UP attack blade points above the body', mean(attackBladePixels[3].map((p) => p.y)) < 10);

const lightingRgba = new Set(PLAYER_SPRITE_STANDARD.keyLightColors.map((color) => parseHex(color).join(',')));
for (let row = 0; row < 4; row++) {
    const idle = analyzeRegion(playerSheet, 0, row * 40, 32, 40);
    const lights = matchingPixels(idle.data, lightingRgba);
    check(`hero row ${row} preserves upper-left key lighting`,
        lights.filter((pixel) => pixel.x < 16).length > lights.filter((pixel) => pixel.x >= 16).length);
}

const fingerprints = new Set();
const npcHeights = [];
const allNpcIds = [...NPC_SPRITE_STANDARD.generatedIds, ...NPC_SPRITE_STANDARD.variantIds];
for (const id of allNpcIds) {
    const variant = createUnifiedNpcVariant(id);
    check(`${id} uses the unified family`, variant?.spriteStandard === NPC_SPRITE_STANDARD.id);
    check(`${id} keeps the 32x40 contact box`, variant?.w === 32 && variant?.h === 40);
    check(`${id} has the authored four-frame motion cycle`,
        variant?.frames?.length === NPC_SPRITE_STANDARD.frameCount);
    check(`${id} uses its first coherent frame as portrait`, variant?.portrait === variant?.frames?.[0]);

    const frames = variant.frames.map(analyze);
    const first = frames[0];
    check(`${id} has hard alpha across every motion beat`,
        frames.every((frame) => frame.partial === 0),
        `partial=${frames.reduce((sum, frame) => sum + frame.partial, 0)}`);
    check(`${id} has no rectangular matte`, frames.every((frame) => frame.opaque < 32 * 40 * 0.60
        && frame.data[3] === 0
        && frame.data[(32 - 1) * 4 + 3] === 0
        && frame.data[((40 - 1) * 32) * 4 + 3] === 0
        && frame.data[(40 * 32 - 1) * 4 + 3] === 0));
    check(`${id} shares the grounded baseline in all four poses`,
        frames.every((frame) => frame.maxY === NPC_SPRITE_STANDARD.baselineY),
        `maxY=${frames.map((frame) => frame.maxY).join('/')}`);
    check(`${id} keeps human-scale authored bounds`, frames.every((frame) => {
        const width = frame.maxX - frame.minX + 1;
        const height = frame.maxY - frame.minY + 1;
        // Tall role-defining hats may touch y=0 in the passing pose, but no
        // character may fill the 40px cell or exceed the shared footprint.
        return width >= 20 && width <= 32 && height >= 32 && height <= 39;
    }), `bounds=${frames.map((frame) => `${frame.maxX - frame.minX + 1}x${frame.maxY - frame.minY + 1}`).join('/')}`);
    check(`${id} has four individually authored silhouettes`,
        new Set(frames.map((frame) => fingerprint(frame.data))).size === 4);
    check(`${id} changes enough pixels between adjacent beats to read at 1x`,
        frames.every((frame, index) => differingPixels(
            frame.data,
            frames[(index + 1) % frames.length].data,
        ) >= 20),
        `delta=${frames.map((frame, index) => differingPixels(
            frame.data,
            frames[(index + 1) % frames.length].data,
        )).join('/')}`);
    const baselineStart = NPC_SPRITE_STANDARD.baselineY * 32 * 4;
    const contacts = frames.map((frame) => frame.data.slice(baselineStart, baselineStart + 32 * 4));
    check(`${id} shifts its planted stance instead of floating rigidly`,
        new Set(contacts.map(fingerprint)).size === 4);
    check(`${id} always leaves a substantial planted contact`, contacts.every((contact) => {
        let opaque = 0;
        for (let i = 3; i < contact.length; i += 4) if (contact[i] === 255) opaque++;
        return opaque >= 6;
    }));
    check(`${id} retains the shared hard contact wedge`, frames.every((frame) =>
        matchingPixels(frame.data, contactShadowRgba).filter((pixel) => pixel.y >= 37).length >= 2));
    check(`${id} stays inside the sparse structural-ink budget`, frames.every((frame) => {
        const ratio = matchingPixels(frame.data, outlineRgba).length / frame.opaque;
        return ratio >= 0.10 && ratio <= 0.52;
    }));
    npcHeights.push(first.maxY - first.minY + 1);
    fingerprints.add(fingerprint(first.data));
}

check('generated and derived NPC appearances remain individually distinct',
    fingerprints.size === allNpcIds.length,
    `unique=${fingerprints.size}/${allNpcIds.length}`);

const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
check('hero and NPC median rendered heights stay scale-coherent',
    Math.abs(median(npcHeights) - median(playerIdleHeights)) <= 3,
    `hero=${median(playerIdleHeights)}, npc=${median(npcHeights)}`);

const source = fs.readFileSync(new URL('../../js/assets.js', import.meta.url), 'utf8');
check('runtime no longer loads generated portrait cutouts',
    !source.includes("loadImage('assets/sprites/npcs/generated/")
    && !source.includes('prepareGeneratedNpcSprite'));
check('runtime hero atlas is code-native rather than source-strip dependent',
    !source.includes("loadImage('assets/sprites/player/driftwalker_walk_strip.png')")
    && source.includes('createUnifiedPlayerSpriteSheet()'));

console.log(`NPC sprite family test: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
