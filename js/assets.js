import { PixelFont } from './pixelText.js?v=20260525-r11-followup';
import { loadImage, SpriteSheet } from './sprite.js?v=20260525-r11-followup';
import { ENEMY_CONFIGS } from './enemy.js?v=20260611-m3-dist';

const ENVIRONMENT_PROP_FILES = {
    pineTall: 'assets/sprites/environment/foliage_prop_00.png',
    oakLarge: 'assets/sprites/environment/foliage_prop_01.png',
    pineMid: 'assets/sprites/environment/foliage_prop_02.png',
    goldTree: 'assets/sprites/environment/foliage_prop_03.png',
    birch: 'assets/sprites/environment/foliage_prop_04.png',
    pineSlim: 'assets/sprites/environment/foliage_prop_05.png',
    lanternTree: 'assets/sprites/environment/foliage_prop_06.png',
    snowPineTall: 'assets/sprites/environment/foliage_prop_07.png',
    autumnOak: 'assets/sprites/environment/foliage_prop_08.png',
    autumnMaple: 'assets/sprites/environment/foliage_prop_09.png',
    snowPineMid: 'assets/sprites/environment/foliage_prop_10.png',
    deadTree: 'assets/sprites/environment/foliage_prop_11.png',
    snowPineSlim: 'assets/sprites/environment/foliage_prop_12.png',
    crystalCluster: 'assets/sprites/environment/foliage_prop_13.png',
    reeds: 'assets/sprites/environment/foliage_prop_14.png',
    roundBush: 'assets/sprites/environment/foliage_prop_15.png',
    berryBush: 'assets/sprites/environment/foliage_prop_16.png',
    flowerBush: 'assets/sprites/environment/foliage_prop_17.png',
    blueBush: 'assets/sprites/environment/foliage_prop_18.png',
    glowBush: 'assets/sprites/environment/foliage_prop_19.png',
    canyonMesa: 'assets/sprites/biomes/canyon_mesa.png',
    canyonCave: 'assets/sprites/biomes/canyon_cave.png',
    saltCrystalCluster: 'assets/sprites/biomes/salt_crystal_cluster.png',
    saltCrystalTall: 'assets/sprites/biomes/salt_crystal_tall.png',
    saltCrystalSpire: 'assets/sprites/biomes/salt_crystal_spire.png',
    tropicsVines: 'assets/sprites/biomes/tropics_vines.png',
    tropicsLilyCluster: 'assets/sprites/biomes/tropics_lily_cluster.png',
    tropicsRuins: 'assets/sprites/biomes/tropics_ruins.png',
    tropicsRuinWall: 'assets/sprites/biomes/tropics_ruin_wall.png',
    tropicsPalmGlow: 'assets/sprites/biomes/tropics_palm_glow.png',
    carnivalTent: 'assets/sprites/environment/carnival_tent.png',
    listeningTileGlyph: 'assets/sprites/environment/listening_tile_glyph.png',
};

const NPC_VARIANT_CONFIGS = {
    'drift-scout': {
        base: 'elara',
        tint: '#6fd3ff',
        accent: '#dffbff',
        tintStrength: 0.16,
    },
    'tide-medic': {
        base: 'elara',
        tint: '#57d7c3',
        accent: '#f2ffcc',
        tintStrength: 0.18,
        flipX: true,
    },
    'ember-guide': {
        base: 'elara',
        tint: '#ffb169',
        accent: '#fff0bf',
        tintStrength: 0.16,
    },
    'salt-scribe': {
        base: 'elara',
        tint: '#b8d9ff',
        accent: '#ffffff',
        tintStrength: 0.18,
        flipX: true,
    },
    'glow-warden': {
        base: 'elara',
        tint: '#8bed91',
        accent: '#f8ffd4',
        tintStrength: 0.16,
    },
    'lantern-keeper': {
        base: 'boatman',
        tint: '#ffb56f',
        accent: '#fff0ab',
        tintStrength: 0.14,
    },
    'dusk-guard': {
        base: 'boatman',
        tint: '#96a7ff',
        accent: '#edf0ff',
        tintStrength: 0.14,
        flipX: true,
    },
    'road-smith': {
        base: 'boatman',
        tint: '#d6a05f',
        accent: '#fff0c5',
        tintStrength: 0.12,
    },
    'moss-fisher': {
        base: 'boatman',
        tint: '#76c79f',
        accent: '#e4fff0',
        tintStrength: 0.12,
        flipX: true,
    },
    'salt-quartermaster': {
        base: 'boatman',
        tint: '#8fd8ff',
        accent: '#ffffff',
        tintStrength: 0.12,
    },
};

const GENERATED_NPC_FILES = {
    'mira-tide-medic': 'assets/sprites/npcs/generated/mira-tide-medic.png',
    'cadrin-lantern-keeper': 'assets/sprites/npcs/generated/cadrin-lantern-keeper.png',
    'nyra-wayfinder': 'assets/sprites/npcs/generated/nyra-wayfinder.png',
    'eamon-wreck-diver': 'assets/sprites/npcs/generated/eamon-wreck-diver.png',
    'suri-stone-reader': 'assets/sprites/npcs/generated/suri-stone-reader.png',
    'dax-canyon-lookout': 'assets/sprites/npcs/generated/dax-canyon-lookout.png',
    'veya-salt-scribe': 'assets/sprites/npcs/generated/veya-salt-scribe.png',
    'ila-herbalist': 'assets/sprites/npcs/generated/ila-herbalist.png',
    'bronn-road-smith': 'assets/sprites/npcs/generated/bronn-road-smith.png',
    'orra-watch-captain': 'assets/sprites/npcs/generated/orra-watch-captain.png',
    'kael-burnt-guide': 'assets/sprites/npcs/generated/kael-burnt-guide.png',
    'tovin-tide-cartographer': 'assets/sprites/npcs/generated/tovin-tide-cartographer.png',
    'luma-shell-courier': 'assets/sprites/npcs/generated/luma-shell-courier.png',
    'fenn-moon-ferrier': 'assets/sprites/npcs/generated/fenn-moon-ferrier.png',
    'qira-salt-glasswright': 'assets/sprites/npcs/generated/qira-salt-glasswright.png',
    'tamas-cinder-runner': 'assets/sprites/npcs/generated/tamas-cinder-runner.png',
    'neve-root-singer': 'assets/sprites/npcs/generated/neve-root-singer.png',
    'halden-starherd': 'assets/sprites/npcs/generated/halden-starherd.png',
    'arwen-cartographer-driftmere': 'assets/sprites/npcs/generated/arwen-cartographer_idle_strip.png',
    'arwen-cartographer-frontier': 'assets/sprites/npcs/generated/arwen-cartographer_idle_strip.png',
    'arwen-cartographer-submerged': 'assets/sprites/npcs/generated/arwen-cartographer_idle_strip.png',
    'vess-quiet-keeper': 'assets/sprites/npcs/generated/vess-quiet-keeper_idle_strip.png',
    'carnival-master-fortune': 'assets/sprites/npcs/generated/carnival-master.png',
    'osric-pearl-keeper': 'assets/sprites/npcs/generated/osric-pearl-keeper_idle_strip.png',
    'sable-coral-warden': 'assets/sprites/npcs/generated/sable-coral-warden_idle_strip.png',
};

// Round 5 — snap partial-alpha edge pixels to either 0 or 255 alpha.
// Pixel-art props should not have anti-aliased halos; the soft rim is a
// rendering hack from upscaling or chroma-key passes that leaves
// transition pixels at alpha 24..200. Without this, the rim reads as a
// visible matte against contrasty biomes (lagoon water vs. palm).
function gateAlphaEdges(image, threshold = 96) {
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(image, 0, 0);
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = data.data;
    for (let i = 3; i < pixels.length; i += 4) {
        const a = pixels[i];
        if (a === 0 || a === 255) continue;
        pixels[i] = a < threshold ? 0 : 255;
    }
    ctx.putImageData(data, 0, 0);
    return canvas;
}

function removeEdgeMatte(image, options = {}) {
    const {
        mode = 'auto',
        threshold = 32,
        // When true, after the edge flood we scan for any remaining
        // matte-matching pixels (interior pockets the edge flood couldn't
        // reach because anti-aliased boundary pixels formed a wall) and
        // erase any blob whose connected-component size is >=
        // minIsolatedBlobSize. Default is conservative to protect 1-3px
        // artist highlights. Used for boatman_dialogue_3 where the artist
        // painted disconnected white pockets the edge flood misses.
        // Source: P0-3 from 2026-04-26 playtest meta-analysis.
        stripIsolatedBlobs = false,
        minIsolatedBlobSize = 10,
    } = options;

    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(image, 0, 0);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const { data, width, height } = imageData;

    let resolvedMode = mode;
    if (resolvedMode === 'auto') {
        const corners = [
            [0, 0],
            [width - 1, 0],
            [0, height - 1],
            [width - 1, height - 1],
        ];
        let bright = 0;
        for (const [cx, cy] of corners) {
            const i = (cy * width + cx) * 4;
            const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
            if (avg > 180) bright += 1;
        }
        resolvedMode = bright >= 2 ? 'light' : 'dark';
    }

    const matches = (i) => {
        if (data[i + 3] === 0) return true;
        if (resolvedMode === 'light') {
            return (
                data[i] > 255 - threshold &&
                data[i + 1] > 255 - threshold &&
                data[i + 2] > 255 - threshold
            );
        }
        return (
            data[i] < threshold &&
            data[i + 1] < threshold &&
            data[i + 2] < threshold
        );
    };

    const visited = new Uint8Array(width * height);
    const queue = [];

    const enqueue = (x, y) => {
        if (x < 0 || x >= width || y < 0 || y >= height) return;

        const pixelIndex = y * width + x;
        if (visited[pixelIndex]) return;

        const i = pixelIndex * 4;
        if (!matches(i)) return;

        visited[pixelIndex] = 1;
        queue.push(pixelIndex);
    };

    for (let x = 0; x < width; x++) {
        enqueue(x, 0);
        enqueue(x, height - 1);
    }
    for (let y = 0; y < height; y++) {
        enqueue(0, y);
        enqueue(width - 1, y);
    }

    while (queue.length > 0) {
        const pixelIndex = queue.pop();
        const x = pixelIndex % width;
        const y = Math.floor(pixelIndex / width);
        const i = pixelIndex * 4;

        data[i + 3] = 0;

        enqueue(x - 1, y);
        enqueue(x + 1, y);
        enqueue(x, y - 1);
        enqueue(x, y + 1);
    }

    if (stripIsolatedBlobs) {
        // Second pass: any pixel still matching the matte rule with non-zero
        // alpha is in an interior pocket the edge flood couldn't reach.
        // Flood-fill it; if the blob is >= minIsolatedBlobSize, zero its alpha.
        // Smaller blobs are likely artist highlights and are preserved.
        const blobVisited = new Uint8Array(width * height);
        const blobQueue = [];
        for (let py = 0; py < height; py++) {
            for (let px = 0; px < width; px++) {
                const pIdx = py * width + px;
                if (visited[pIdx] || blobVisited[pIdx]) continue;
                const p4 = pIdx * 4;
                if (data[p4 + 3] === 0) continue;
                if (!matches(p4)) continue;

                const blobPixels = [];
                blobQueue.length = 0;
                blobQueue.push(pIdx);
                blobVisited[pIdx] = 1;
                while (blobQueue.length > 0) {
                    const k = blobQueue.pop();
                    blobPixels.push(k);
                    const kx = k % width;
                    const ky = Math.floor(k / width);
                    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
                        const nx = kx + dx;
                        const ny = ky + dy;
                        if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
                        const nIdx = ny * width + nx;
                        if (blobVisited[nIdx] || visited[nIdx]) continue;
                        const n4 = nIdx * 4;
                        if (data[n4 + 3] === 0) continue;
                        if (!matches(n4)) continue;
                        blobVisited[nIdx] = 1;
                        blobQueue.push(nIdx);
                    }
                }
                if (blobPixels.length >= minIsolatedBlobSize) {
                    for (const k of blobPixels) data[k * 4 + 3] = 0;
                }
            }
        }
    }

    ctx.putImageData(imageData, 0, 0);
    return canvas;
}

function removeEdgeBlackMatte(image, threshold = 20) {
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(image, 0, 0);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const { data, width, height } = imageData;
    const visited = new Uint8Array(width * height);
    const queue = [];

    const enqueue = (x, y) => {
        if (x < 0 || x >= width || y < 0 || y >= height) return;

        const pixelIndex = y * width + x;
        if (visited[pixelIndex]) return;

        const i = pixelIndex * 4;
        if (
            data[i + 3] === 0 ||
            data[i] > threshold ||
            data[i + 1] > threshold ||
            data[i + 2] > threshold
        ) {
            return;
        }

        visited[pixelIndex] = 1;
        queue.push(pixelIndex);
    };

    for (let x = 0; x < width; x++) {
        enqueue(x, 0);
        enqueue(x, height - 1);
    }

    for (let y = 0; y < height; y++) {
        enqueue(0, y);
        enqueue(width - 1, y);
    }

    while (queue.length > 0) {
        const pixelIndex = queue.pop();
        const x = pixelIndex % width;
        const y = Math.floor(pixelIndex / width);
        const i = pixelIndex * 4;

        data[i + 3] = 0;

        enqueue(x - 1, y);
        enqueue(x + 1, y);
        enqueue(x, y - 1);
        enqueue(x, y + 1);
    }

    ctx.putImageData(imageData, 0, 0);
    return canvas;
}

function extractLeftmostSprite(image, { gap = 6, matteMode = 'light', matteThreshold = 36 } = {}) {
    const mattedCanvas = removeEdgeMatte(image, { mode: matteMode, threshold: matteThreshold });
    const trimmed = trimTransparentBounds(mattedCanvas, 0);
    const srcCanvas = trimmed.getContext ? trimmed : (() => { const c = document.createElement('canvas'); c.width = trimmed.width; c.height = trimmed.height; c.getContext('2d').drawImage(trimmed, 0, 0); return c; })();
    const ctx = srcCanvas.getContext('2d');
    const { data, width, height } = ctx.getImageData(0, 0, srcCanvas.width, srcCanvas.height);
    const colHasAlpha = new Uint8Array(width);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            if (data[(y * width + x) * 4 + 3] > 24) {
                colHasAlpha[x] = 1;
            }
        }
    }
    let start = 0;
    while (start < width && !colHasAlpha[start]) start++;
    let end = start;
    let consecutiveGap = 0;
    while (end < width) {
        if (colHasAlpha[end]) {
            consecutiveGap = 0;
            end++;
        } else {
            consecutiveGap++;
            if (consecutiveGap >= gap) break;
            end++;
        }
    }
    end -= consecutiveGap;
    const sliceW = Math.max(1, end - start);
    const slice = document.createElement('canvas');
    slice.width = sliceW;
    slice.height = height;
    const sliceCtx = slice.getContext('2d');
    sliceCtx.imageSmoothingEnabled = false;
    sliceCtx.drawImage(srcCanvas, start, 0, sliceW, height, 0, 0, sliceW, height);
    return trimTransparentBounds(slice, 0);
}

function cloneToCanvas(source) {
    const canvas = document.createElement('canvas');
    canvas.width = source.width;
    canvas.height = source.height;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(source, 0, 0);
    return canvas;
}

function extractFramesFromStrip(image, frameW, frameH, row = 0) {
    const cols = Math.max(1, Math.floor(image.width / frameW));
    const frames = [];
    for (let col = 0; col < cols; col++) {
        const frame = document.createElement('canvas');
        frame.width = frameW;
        frame.height = frameH;
        const ctx = frame.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
            image,
            col * frameW,
            row * frameH,
            frameW,
            frameH,
            0,
            0,
            frameW,
            frameH,
        );
        frames.push(frame);
    }
    return frames;
}

function flipSprite(source) {
    const canvas = document.createElement('canvas');
    canvas.width = source.width;
    canvas.height = source.height;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(source, 0, 0);
    return canvas;
}

function tintSprite(source, color, opacity = 0.16) {
    const canvas = cloneToCanvas(source);
    const ctx = canvas.getContext('2d');
    ctx.globalCompositeOperation = 'source-atop';
    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = opacity * 0.35;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    return canvas;
}

function addNpcAccentMarks(source, accent, family = 'elara') {
    const canvas = cloneToCanvas(source);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = accent;

    if (family === 'boatman') {
        ctx.fillRect(Math.max(1, Math.floor(canvas.width * 0.34)), Math.floor(canvas.height * 0.34), 3, 2);
        ctx.fillRect(Math.max(1, Math.floor(canvas.width * 0.47)), Math.floor(canvas.height * 0.72), 4, 1);
    } else {
        ctx.fillRect(Math.max(1, Math.floor(canvas.width * 0.56)), Math.floor(canvas.height * 0.42), 2, 2);
        ctx.fillRect(Math.max(1, Math.floor(canvas.width * 0.38)), Math.floor(canvas.height * 0.66), 3, 1);
    }
    return canvas;
}

function buildNpcVariant(baseFrames, {
    base = 'elara',
    tint = null,
    accent = '#8effec',
    tintStrength = 0.16,
    flipX: shouldFlip = false,
} = {}) {
    const family = base === 'boatman' ? 'boatman' : 'elara';
    const frames = baseFrames.map((frame) => {
        let next = cloneToCanvas(frame);
        if (tint) next = tintSprite(next, tint, tintStrength);
        next = addNpcAccentMarks(next, accent, family);
        if (shouldFlip) next = flipSprite(next);
        return next;
    });
    return {
        family,
        accent,
        frameDuration: family === 'boatman' ? 0.42 : 0.22,
        floatAmplitude: family === 'boatman' ? 0.6 : 0.3,
        floatSpeed: family === 'boatman' ? 1.6 : 2.1,
        frames,
    };
}

function extractSpriteGridDetailed(image, {
    whiteCutoff = 220,
    minSpriteW = 24,
    minSpriteH = 24,
    minSize = 200,
    maxSpriteW = 160,
    maxSpriteH = 200,
} = {}) {
    const width = image.width;
    const height = image.height;
    const source = document.createElement('canvas');
    source.width = width;
    source.height = height;
    const ctx = source.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(image, 0, 0);
    const imageData = ctx.getImageData(0, 0, width, height);
    const { data } = imageData;

    const total = width * height;
    const mask = new Uint8Array(total);
    for (let i = 0; i < total; i++) {
        const p = i * 4;
        if (data[p + 3] === 0) continue;
        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        if (r >= whiteCutoff && g >= whiteCutoff && b >= whiteCutoff) {
            data[p + 3] = 0;
            continue;
        }
        mask[i] = 1;
    }
    ctx.putImageData(imageData, 0, 0);

    const comp = new Int32Array(total);
    const stack = [];
    const bboxes = [];
    let compId = 0;
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const idx = y * width + x;
            if (!mask[idx] || comp[idx]) continue;
            compId++;
            comp[idx] = compId;
            stack.push(idx);
            let minX = x, minY = y, maxX = x, maxY = y, size = 0;
            while (stack.length) {
                const k = stack.pop();
                const kx = k % width;
                const ky = (k - kx) / width;
                size++;
                if (kx < minX) minX = kx;
                if (kx > maxX) maxX = kx;
                if (ky < minY) minY = ky;
                if (ky > maxY) maxY = ky;
                for (let dy = -1; dy <= 1; dy++) {
                    for (let dx = -1; dx <= 1; dx++) {
                        if (!dy && !dx) continue;
                        const nx = kx + dx;
                        const ny = ky + dy;
                        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
                        const nk = ny * width + nx;
                        if (mask[nk] && !comp[nk]) {
                            comp[nk] = compId;
                            stack.push(nk);
                        }
                    }
                }
            }
            bboxes.push({ x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, size });
        }
    }

    const sprites = [];
    for (const b of bboxes) {
        if (b.size < minSize) continue;
        if (b.w < minSpriteW || b.h < minSpriteH) continue;
        if (b.w > maxSpriteW || b.h > maxSpriteH) continue;
        const cell = document.createElement('canvas');
        cell.width = b.w;
        cell.height = b.h;
        const cellCtx = cell.getContext('2d');
        cellCtx.imageSmoothingEnabled = false;
        cellCtx.drawImage(source, b.x, b.y, b.w, b.h, 0, 0, b.w, b.h);
        sprites.push({
            ...b,
            canvas: trimTransparentBounds(cell, 0),
        });
    }
    return sprites;
}

function extractSpriteGrid(image, options = {}) {
    return extractSpriteGridDetailed(image, options).map((entry) => entry.canvas);
}

function extractBoatmanFrames(image) {
    const sprites = extractSpriteGridDetailed(image, {
        whiteCutoff: 238,
        minSpriteW: 120,
        minSpriteH: 220,
        minSize: 8000,
        maxSpriteW: 640,
        maxSpriteH: 900,
    });
    const figures = sprites
        .sort((a, b) => (b.w * b.h) - (a.w * a.h))
        .slice(0, 2)
        .sort((a, b) => a.x - b.x)
        .map((entry) => fitSpriteToBox(entry.canvas, 32, 40));
    return figures.length ? figures : [fitSpriteToBox(extractLeftmostSprite(image), 32, 40)];
}

function fitSpriteToBox(source, boxW, boxH) {
    const scale = Math.min(boxW / source.width, boxH / source.height);
    const targetW = Math.max(1, Math.round(source.width * scale));
    const targetH = Math.max(1, Math.round(source.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = boxW;
    canvas.height = boxH;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const dx = Math.floor((boxW - targetW) / 2);
    const dy = boxH - targetH;
    ctx.drawImage(source, 0, 0, source.width, source.height, dx, dy, targetW, targetH);
    return canvas;
}

function prepareGeneratedNpcSprite(image) {
    if (!image) return null;
    if (image.width > 32) {
        const frameW = 32;
        const frameH = 40;
        const frames = extractFramesFromStrip(image, frameW, frameH);
        const portrait = frames[0];
        return {
            family: 'unique',
            w: 32,
            h: 40,
            frames: frames,
            portrait: portrait,
            frameDuration: 0.34,
            floatAmplitude: 0.18,
            floatSpeed: 1.8,
        };
    }
    const cleaned = trimTransparentBounds(image, 1);
    return {
        family: 'unique',
        w: 32,
        h: 40,
        frames: [fitSpriteToBox(cleaned, 32, 40)],
        portrait: cleaned,
        frameDuration: 0.34,
        floatAmplitude: 0.18,
        floatSpeed: 1.8,
    };
}

// Placeholder image factory. Used by loadGameAssets when an optional sprite
// file is missing on disk so the game still boots. The canvas is intentionally
// painted as a checkered magenta/black pattern (the classic "missing texture"
// signal) plus a printed kind label so the gap is visible in playtest.
function makePlaceholderImage(w, h, label = '???') {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(8, w);
    canvas.height = Math.max(8, h);
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const cell = 4;
    for (let y = 0; y < canvas.height; y += cell) {
        for (let x = 0; x < canvas.width; x += cell) {
            const checker = ((x / cell) + (y / cell)) % 2 === 0;
            ctx.fillStyle = checker ? '#ff00ff' : '#1a0a1a';
            ctx.fillRect(x, y, cell, cell);
        }
    }
    // Faint border so the placeholder reads as a rectangular agent.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.fillRect(0, 0, canvas.width, 1);
    ctx.fillRect(0, canvas.height - 1, canvas.width, 1);
    ctx.fillRect(0, 0, 1, canvas.height);
    ctx.fillRect(canvas.width - 1, 0, 1, canvas.height);
    return canvas;
}

function trimTransparentBounds(image, padding = 0) {
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(image, 0, 0);

    const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);

    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const alpha = data[(y * width + x) * 4 + 3];
            if (alpha === 0) continue;
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
        }
    }

    if (maxX < minX || maxY < minY) {
        return image;
    }

    minX = Math.max(0, minX - padding);
    minY = Math.max(0, minY - padding);
    maxX = Math.min(width - 1, maxX + padding);
    maxY = Math.min(height - 1, maxY + padding);

    const trimmed = document.createElement('canvas');
    trimmed.width = maxX - minX + 1;
    trimmed.height = maxY - minY + 1;

    const trimmedCtx = trimmed.getContext('2d');
    trimmedCtx.drawImage(
        canvas,
        minX,
        minY,
        trimmed.width,
        trimmed.height,
        0,
        0,
        trimmed.width,
        trimmed.height,
    );
    return trimmed;
}

export async function loadGameAssets() {
    const environmentEntries = Object.entries(ENVIRONMENT_PROP_FILES);
    const enemyEntries = Object.entries(ENEMY_CONFIGS);
    const generatedNpcEntries = Object.entries(GENERATED_NPC_FILES);
    const [
        playerImage,
        swordImage,
        slashImage,
        amberwakeSpearIcon,
        aetherStaffIcon,
        voidGreatswordIcon,
        echoShardfangIcon,
        amberwakeSpearItem,
        aetherStaffItem,
        voidGreatswordItem,
        echoShardfangItem,
        fontImage,
        settingsBanner,
        menuBase,
        menuNewGame,
        menuLoad,
        menuOptions,
        menuExit,
        titlePointer,
        elaraIdleImage,
        elaraDialog1,
        elaraDialog2,
        boatmanIdleImage,
        boatmanDialog1,
        boatmanDialog2,
        boatmanDialog3,
        rowboatSheetImage,
        aiSheet1Image,
        aiSheet2Image,
        mapScrollImage,
        treasureChestClosedImage,
        treasureChestOpenImage,
        levelUpAbilityImage,
        portalImage,
        tombstoneRaw,
        deathQuitRaw,
        deathReloadRaw,
        pillarSheetImage,
        sandwormSheetImage,
        
        // Round 11 assets
        loreSparkleImage,
        shroudWispDissipateImage,
        boneShardBurstImage,
        deathDustImage,
        driftmereBiolumeMotesImage,
        frontierDustMotesImage,
        submergedCausticMotesImage,
        sunkenCoralMotesImage,
        aetherStaffMotesImage,
        pickupGlowImage,
        saveFlashIconImage,
        
        shardfangTrailImage,
        amberwakeThrustFlareImage,
        voidGreatswordSweepImage,
        echoShardfangResonanceImage,
        tidewardenP1WindupImage,
        tidewardenVolleyWindupImage,
        tidewardenAwakeningImage,
        sandwormTailWhipWindupImage,
        
        chestOpenImage,
        loreStoneGlowImage,
        driftmereWaterFlowImage,
        sunkenWaterFlowImage,
        foliageSwayOverlayImage,
        glassreachShimmerImage,
        cinderwasteHeatShimmerImage,
        constellationAtmosphereImage,
        rewardAtmosphereImage,
        
        ...runtimeImages
    ] = await Promise.all([
        loadImage('assets/sprites/player/driftwalker_walk_strip.png'),
        loadImage('assets/sprites/weapons/shardfang_icon.png'),
        loadImage('assets/sprites/weapons/shardfang_slash_strip.png'),
        loadImage('assets/sprites/weapons/amberwake_spear_icon.png'),
        loadImage('assets/sprites/weapons/aether_staff_icon.png'),
        loadImage('assets/sprites/weapons/void_greatsword_icon.png'),
        loadImage('assets/sprites/weapons/echo_shardfang_icon.png'),
        loadImage('assets/sprites/weapons/amberwake_spear_item.png'),
        loadImage('assets/sprites/weapons/aether_staff_item.png'),
        loadImage('assets/sprites/weapons/void_greatsword_item.png'),
        loadImage('assets/sprites/weapons/echo_shardfang_item.png'),
        loadImage('assets/ui/fonts/pixel-font.png'),
        loadImage('assets/ui/panels/settings-banner.png'),
        loadImage('assets/ui/menu_states/title-menu-base.png'),
        loadImage('assets/ui/menu_states/title-menu-new-game.png'),
        loadImage('assets/ui/menu_states/title-menu-load.png'),
        loadImage('assets/ui/menu_states/title-menu-options.png'),
        loadImage('assets/ui/menu_states/title-menu-exit.png'),
        loadImage('assets/ui/title_menu/pointer.png'),
        loadImage('assets/sprites/npcs/elara_idle_strip.png'),
        loadImage('assets/ui/dialog/elara_dialogue_1.png'),
        loadImage('assets/ui/dialog/elara_dialogue_2.png'),
        loadImage('assets/sprites/npcs/boatman_idle.png'),
        loadImage('assets/ui/dialog/boatman_dialogue_1.png'),
        loadImage('assets/ui/dialog/boatman_dialogue_2.png'),
        loadImage('assets/ui/dialog/boatman_dialogue_3.png'),
        loadImage('assets/sprites/environment/rowboat_sheet.png'),
        loadImage('assets/sprites/environment/ai_sheet_1.png'),
        loadImage('assets/sprites/environment/ai_sheet_2.png'),
        loadImage('assets/ui/map/map_scroll.png'),
        loadImage('assets/sprites/environment/treasure-chest-closed.png'),
        loadImage('assets/sprites/environment/treasure-chest-open.png'),
        loadImage('assets/ui/rewards/level-up-ability.png'),
        loadImage('assets/sprites/environment/index_portal.png'),
        loadImage('assets/sprites/environment/tombstone_idle_strip.png'),
        loadImage('assets/reference/provided_pixel_art/You_Died%20(Quit).png'),
        loadImage('assets/reference/provided_pixel_art/You_Died%20(Reload).png'),
        loadImage('assets/sprites/pillars/pillar_sheet.png'),
        loadImage('assets/sprites/boss/sandworm_sheet.png'),
        
        // Round 11 assets
        loadImage('assets/sprites/particles/codex_round11_lore_sparkle_strip.png'),
        loadImage('assets/sprites/particles/codex_round11_shroud_wisp_dissipate_strip.png'),
        loadImage('assets/sprites/particles/codex_round11_bone_shard_burst_strip.png'),
        loadImage('assets/sprites/particles/codex_round11_death_dust_strip.png'),
        loadImage('assets/sprites/particles/codex_round11_driftmere_biolume_motes_strip.png'),
        loadImage('assets/sprites/particles/codex_round11_frontier_dust_motes_strip.png'),
        loadImage('assets/sprites/particles/codex_round11_submerged_caustic_motes_strip.png'),
        loadImage('assets/sprites/particles/codex_round11_sunken_coral_motes_strip.png'),
        loadImage('assets/sprites/particles/codex_round11_aether_staff_motes_strip.png'),
        loadImage('assets/sprites/particles/codex_round11_pickup_glow_strip.png'),
        loadImage('assets/sprites/particles/codex_round11_save_flash_icon_strip.png'),
        
        loadImage('assets/sprites/effects/codex_round11_shardfang_trail_strip.png'),
        loadImage('assets/sprites/effects/codex_round11_amberwake_thrust_flare_strip.png'),
        loadImage('assets/sprites/effects/codex_round11_void_greatsword_sweep_strip.png'),
        loadImage('assets/sprites/effects/codex_round11_echo_shardfang_resonance_strip.png'),
        loadImage('assets/sprites/effects/codex_round11_tidewarden_p1_windup_strip.png'),
        loadImage('assets/sprites/effects/codex_round11_tidewarden_volley_windup_strip.png'),
        loadImage('assets/sprites/effects/codex_round11_tidewarden_awakening_strip.png'),
        loadImage('assets/sprites/effects/codex_round11_sandworm_tail_whip_windup_strip.png'),
        
        loadImage('assets/sprites/environment/codex_round11_chest_open_strip.png'),
        loadImage('assets/sprites/environment/codex_round11_lore_stone_glow_strip.png'),
        loadImage('assets/sprites/environment/codex_round11_driftmere_water_flow_strip.png'),
        loadImage('assets/sprites/environment/codex_round11_sunken_water_flow_strip.png'),
        loadImage('assets/sprites/environment/codex_round11_foliage_sway_overlay_strip.png'),
        loadImage('assets/sprites/environment/codex_round11_glassreach_shimmer_strip.png'),
        loadImage('assets/sprites/environment/codex_round11_cinderwaste_heat_shimmer_strip.png'),
        loadImage('assets/ui/looksmaxx/constellation-atmosphere-round2.png?v=20260528-r2-constellation'),
        loadImage('assets/ui/looksmaxx/reward-atmosphere-round2.png?v=20260528-r2-reward'),
        
        ...enemyEntries.map(([kind, config]) => loadImage(config.src).catch((error) => {
            // New enemy kinds (e.g. coralCrawler, deepveilSpecter) may not have
            // generated sprites yet; let the game boot without them by handing
            // back a tiny placeholder rather than crashing the whole load step.
            // Their spawns sit in unreleased realms and are gated behind data.
            console.warn(`Zendoria: enemy sprite missing for ${kind}; using placeholder`, error);
            return makePlaceholderImage(config.frameW || 32, config.frameH || 32, config.kind || kind);
        })),
        ...generatedNpcEntries.map(([id, src]) => loadImage(src).catch((error) => {
            console.warn(`Zendoria: optional generated NPC art failed for ${id}`, error);
            return null;
        })),
        ...environmentEntries.map(([, src]) => loadImage(src)),
    ]);

    const enemyImages = runtimeImages.slice(0, enemyEntries.length);
    const generatedNpcImages = runtimeImages.slice(enemyEntries.length, enemyEntries.length + generatedNpcEntries.length);
    const environmentImages = runtimeImages.slice(enemyEntries.length + generatedNpcEntries.length);
    const enemySheets = Object.fromEntries(
        enemyEntries.map(([kind, config], index) => [
            kind,
            new SpriteSheet(enemyImages[index], config.frameW, config.frameH),
        ]),
    );
    const npcGeneratedVariants = Object.fromEntries(
        generatedNpcEntries.map(([id], index) => [id, prepareGeneratedNpcSprite(generatedNpcImages[index])]),
    );
    const environmentProps = Object.fromEntries(
        environmentEntries.map(([key], index) => {
            const img = environmentImages[index];
            // Round 5 — known-bug #10 (Tropics matte edge). Tropics props
            // (palms/lilies/ruins) shipped with a soft anti-aliased rim
            // that read as a halo against the lagoon. Pixel art shouldn't
            // have AA edges, so snap any alpha < ALPHA_GATE_THRESHOLD to 0
            // for the tropics sprites only — leaves other props (which may
            // genuinely use partial alpha for shadows) untouched.
            if (key.startsWith('tropics')) {
                return [key, gateAlphaEdges(img, 96)];
            }
            return [key, img];
        }),
    );
    const trimmedPortalImage = trimTransparentBounds(portalImage, 6);

    const tombstoneSheet = new SpriteSheet(
        tombstoneRaw,
        Math.floor(tombstoneRaw.width / 2),
        tombstoneRaw.height,
    );
    const elaraIdleFrames = extractFramesFromStrip(elaraIdleImage, 24, 32);
    const boatmanIdleFrames = extractBoatmanFrames(boatmanIdleImage);
    const npcVariantBases = {
        elara: elaraIdleFrames,
        boatman: boatmanIdleFrames,
    };
    const npcVariants = Object.fromEntries(
        Object.entries(NPC_VARIANT_CONFIGS).map(([key, config]) => [
            key,
            buildNpcVariant(npcVariantBases[config.base] || elaraIdleFrames, config),
        ]),
    );

    return {
        playerSheet: new SpriteSheet(playerImage, 32, 40),
        enemySheets,
        blightwormSheet: enemySheets.blightworm,
        swordIcon: swordImage,
        weaponIcons: {
            shardfang: swordImage,
            amberwakeSpear: amberwakeSpearIcon,
            aetherStaff: aetherStaffIcon,
            voidGreatsword: voidGreatswordIcon,
            echoShardfang: echoShardfangIcon,
        },
        weaponItemSprites: {
            amberwakeSpear: amberwakeSpearItem,
            aetherStaff: aetherStaffItem,
            voidGreatsword: voidGreatswordItem,
            echoShardfang: echoShardfangItem,
        },
        slashSheet: new SpriteSheet(slashImage, 48, 48),
        pixelFont: new PixelFont(fontImage),
        elaraIdleSheet: new SpriteSheet(elaraIdleImage, 24, 32),
        elaraIdleFrames,
        elaraDialog1: removeEdgeBlackMatte(elaraDialog1),
        elaraDialog2: removeEdgeBlackMatte(elaraDialog2),
        boatmanSprite: boatmanIdleFrames[0],
        boatmanIdleFrames,
        boatmanDialog1: removeEdgeMatte(boatmanDialog1, { mode: 'light', threshold: 28 }),
        boatmanDialog2: removeEdgeMatte(boatmanDialog2, { mode: 'light', threshold: 28 }),
        // Panel 3 has 3-4x more isolated interior white pockets than 1/2.
        // Strip those blobs after the edge flood; min size 10 protects
        // small artist highlights. Source: P0-3 from playtest meta.
        boatmanDialog3: removeEdgeMatte(boatmanDialog3, {
            mode: 'light',
            threshold: 28,
            stripIsolatedBlobs: true,
            minIsolatedBlobSize: 10,
        }),
        npcGeneratedVariants,
        npcVariants,
        rowboatSprite: fitSpriteToBox(
            extractSpriteGrid(rowboatSheetImage, { minSpriteW: 40, minSpriteH: 20, maxSpriteW: 400, maxSpriteH: 400, minSize: 500 })
                .sort((a, b) => (b.width * b.height) - (a.width * a.height))[0] ?? rowboatSheetImage,
            28, 20,
        ),
        aiDecorProps: [
            ...extractSpriteGrid(aiSheet1Image).map((sprite) => fitSpriteToBox(sprite, 28, 28)),
            ...extractSpriteGrid(aiSheet2Image).map((sprite) => fitSpriteToBox(sprite, 28, 28)),
        ],
        environmentProps,
        mapScrollImage: trimTransparentBounds(removeEdgeMatte(mapScrollImage, { mode: 'auto', threshold: 48 }), 2),
        treasureChestClosedImage: trimTransparentBounds(treasureChestClosedImage, 2),
        treasureChestOpenImage: trimTransparentBounds(treasureChestOpenImage, 2),
        levelUpAbilityImage: trimTransparentBounds(levelUpAbilityImage, 2),
        portalImage: trimmedPortalImage,
        tombstoneSheet,
        deathQuitImage: deathQuitRaw,
        deathReloadImage: deathReloadRaw,
        pillarSheet: new SpriteSheet(pillarSheetImage, 47, 48),
        sandwormSheet: new SpriteSheet(sandwormSheetImage, 182, 96),
        
        // Round 11 sheets
        loreSparkleStrip: new SpriteSheet(loreSparkleImage, 32, 32),
        shroudWispDissipateStrip: new SpriteSheet(shroudWispDissipateImage, 32, 32),
        boneShardBurstStrip: new SpriteSheet(boneShardBurstImage, 32, 32),
        deathDustStrip: new SpriteSheet(deathDustImage, 16, 16),
        driftmereBiolumeMotesStrip: new SpriteSheet(driftmereBiolumeMotesImage, 16, 16),
        frontierDustMotesStrip: new SpriteSheet(frontierDustMotesImage, 16, 16),
        submergedCausticMotesStrip: new SpriteSheet(submergedCausticMotesImage, 16, 16),
        sunkenCoralMotesStrip: new SpriteSheet(sunkenCoralMotesImage, 16, 16),
        aetherStaffMotesStrip: new SpriteSheet(aetherStaffMotesImage, 32, 32),
        pickupGlowStrip: new SpriteSheet(pickupGlowImage, 16, 16),
        saveFlashIconStrip: new SpriteSheet(saveFlashIconImage, 16, 16),
        shardfangTrailStrip: new SpriteSheet(shardfangTrailImage, 48, 48),
        amberwakeThrustFlareStrip: new SpriteSheet(amberwakeThrustFlareImage, 48, 32),
        voidGreatswordSweepStrip: new SpriteSheet(voidGreatswordSweepImage, 48, 48),
        echoShardfangResonanceStrip: new SpriteSheet(echoShardfangResonanceImage, 48, 48),
        tidewardenP1WindupStrip: new SpriteSheet(tidewardenP1WindupImage, 48, 56),
        tidewardenVolleyWindupStrip: new SpriteSheet(tidewardenVolleyWindupImage, 48, 56),
        tidewardenAwakeningStrip: new SpriteSheet(tidewardenAwakeningImage, 48, 56),
        sandwormTailWhipWindupStrip: new SpriteSheet(sandwormTailWhipWindupImage, 64, 48),
        chestOpenStrip: new SpriteSheet(chestOpenImage, 48, 40),
        loreStoneGlowStrip: new SpriteSheet(loreStoneGlowImage, 16, 16),
        driftmereWaterFlowStrip: new SpriteSheet(driftmereWaterFlowImage, 16, 16),
        sunkenWaterFlowStrip: new SpriteSheet(sunkenWaterFlowImage, 16, 16),
        foliageSwayOverlayStrip: new SpriteSheet(foliageSwayOverlayImage, 16, 16),
        glassreachShimmerStrip: new SpriteSheet(glassreachShimmerImage, 16, 16),
        cinderwasteHeatShimmerStrip: new SpriteSheet(cinderwasteHeatShimmerImage, 16, 16),
        constellationAtmosphereImage,
        rewardAtmosphereImage,
        titleVoiceSrc: 'assets/audio/voice/title-intro-cornelius.mp3',
        gameMusicSrc: 'assets/audio/music/driftmere-battle-loop.mp3',
        titleMusicSrc: 'assets/audio/music/View_from_the_World_Map.mp3',
        // Soft synthesized dialog blip (SNES-style low-mid ticks). Replaces
        // text-sound.mp3 whose 3k/6kHz resonance hurt ears on headphones even
        // at volume 0.03 — the fix is spectral, not gain (P0, 3 playtest rounds).
        textSoundSrc: 'assets/audio/voice/text_blip_loop.wav',
        deathSoundSrc: 'assets/audio/music/Death screen sound.mp3',
        desertMusicSrc: 'assets/audio/music/Desert sound track.mp3',
        swordSlashSoundSrc: 'assets/audio/music/Sword_Slashing.mp3',
        // Synthesized combat SFX (low-mid biased to stay clear of the 3-6kHz
        // ear-pain band this project has a history with). Combat previously
        // had a swing slash but NO impact sound — these give every hit/kill/
        // pickup a felt percussive cue. Played via SfxManager (pooled).
        hitFleshSrc: 'assets/audio/sfx/hit_flesh.wav',
        hitCritSrc: 'assets/audio/sfx/hit_crit.wav',
        enemyPurgeSrc: 'assets/audio/sfx/enemy_purge.wav',
        pickupSrc: 'assets/audio/sfx/pickup.wav',
        uiPreload: {
            settingsBanner,
            titlePointer,
            menuStates: {
                base: menuBase,
                'new-game': menuNewGame,
                load: menuLoad,
                options: menuOptions,
                exit: menuExit,
            },
        },
    };
}
