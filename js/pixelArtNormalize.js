// Runtime material unifier for world-space sprites.
//
// Zendoria inherited foliage and biome cut-outs from several art passes. They
// used compatible silhouettes, but hundreds of subtly different painterly
// colours and soft edge pixels made them feel pasted over the native terrain.
// This module converts those images to one deliberately small world palette at
// load time. It does not resize or blur; every source pixel remains aligned to
// the game's native grid.

export const WORLD_PIXEL_PALETTE = Object.freeze([
    '#07121b', '#0d2633', '#13262e', '#18323b', '#2e4851', '#355b62',
    '#3e7c72', '#66d7c4', '#7fe8f2', '#d8fff5',
    '#193a2e', '#285342', '#3f6d4d', '#557a4e', '#78a96b', '#92d69f',
    '#3c2520', '#5d372d', '#8c4f3d', '#c66a2b', '#e79a52', '#f4c66a',
    '#d8c7a2', '#f3e8c8', '#e86a8d', '#9b67d8', '#57427b',
    '#10233f', '#1c4f72', '#2f7ea2', '#68777c', '#9eaaa9',
]);

function parseHex(hex) {
    const value = hex.slice(1);
    return [0, 2, 4].map((offset) => Number.parseInt(value.slice(offset, offset + 2), 16));
}

export const WORLD_PIXEL_RGB = Object.freeze(WORLD_PIXEL_PALETTE.map(parseHex));

// One contract for everything that occupies world space.  The game is drawn
// at a 384x216 native canvas, so a runtime texel is a real canvas pixel.  The
// old premium build doubled every material texel while characters kept 1px
// facial/weapon features; at 3x display scale that became an obvious 6px/3px
// density seam.  Macro shapes still favour 2px clusters, but highlights,
// contours and animation joints are allowed to resolve on the native grid.
export const RUNTIME_WORLD_ART_CONTRACT = Object.freeze({
    id: 'tideworn-world-v4',
    paletteId: 'tideworn-32',
    nativePixelUnit: 1,
    macroCluster: 2,
    outlineWidth: 1,
    outlineColor: '#07121b',
    outlineMode: 'external-silhouette-plus-sparse-structural-ink',
    lightDirection: 'north-west',
    projection: 'three-quarter',
    alphaMode: 'hard',
    maxMaterialColors: 14,
    contactAnchor: 'bottom-center',
    actorContactShadow: Object.freeze({ width: 14, height: 2, color: '#0d2633' }),
    sizeClasses: Object.freeze({
        actor: Object.freeze({ minWidth: 20, maxWidth: 32, minHeight: 32, maxHeight: 39 }),
        support: Object.freeze({ minWidth: 22, maxWidth: 46, minHeight: 20, maxHeight: 46 }),
        feature: Object.freeze({ minWidth: 46, maxWidth: 82, minHeight: 38, maxHeight: 80 }),
        sanctuary: Object.freeze({ minWidth: 84, maxWidth: 108, minHeight: 72, maxHeight: 94 }),
    }),
});

// A small perceptual bias keeps green/cyan material families separated even
// when their raw RGB distance is close. The weights are intentionally integer
// and deterministic so the same source always produces the same runtime art.
export function nearestWorldColor(red, green, blue) {
    let best = WORLD_PIXEL_RGB[0];
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const candidate of WORLD_PIXEL_RGB) {
        const dr = red - candidate[0];
        const dg = green - candidate[1];
        const db = blue - candidate[2];
        const distance = dr * dr * 3 + dg * dg * 4 + db * db * 2;
        if (distance < bestDistance) {
            bestDistance = distance;
            best = candidate;
        }
    }
    return best;
}

function paletteKey(red, green, blue) {
    return `${red},${green},${blue}`;
}

const EMISSIVE_WORLD_COLORS = new Set([
    '#66d7c4', '#7fe8f2', '#d8fff5', '#f4c66a', '#e86a8d', '#9b67d8',
].map((color) => {
    const [red, green, blue] = parseHex(color);
    return paletteKey(red, green, blue);
}));

export function sourcePixelUnitForScale(presentationScale = 1) {
    if (!Number.isFinite(presentationScale) || presentationScale <= 0) return 1;
    return Math.max(1, Math.min(9, Math.ceil(1 / presentationScale)));
}

function limitMaterialPalette(data, maxColors) {
    const inkKey = paletteKey(...WORLD_PIXEL_RGB[0]);
    const counts = new Map();
    for (let offset = 0; offset < data.length; offset += 4) {
        if (!data[offset + 3]) continue;
        const key = paletteKey(data[offset], data[offset + 1], data[offset + 2]);
        if (key === inkKey) continue;
        counts.set(key, (counts.get(key) || 0) + 1);
    }
    if (counts.size <= maxColors - 1) return;
    const retained = [...counts.entries()]
        .sort((left, right) => {
            const leftScore = left[1] * (EMISSIVE_WORLD_COLORS.has(left[0]) ? 4 : 1);
            const rightScore = right[1] * (EMISSIVE_WORLD_COLORS.has(right[0]) ? 4 : 1);
            return rightScore - leftScore || left[0].localeCompare(right[0]);
        })
        .slice(0, maxColors - 1)
        .map(([key]) => key.split(',').map(Number));
    for (let offset = 0; offset < data.length; offset += 4) {
        if (!data[offset + 3]) continue;
        const own = [data[offset], data[offset + 1], data[offset + 2]];
        const key = paletteKey(...own);
        if (key === inkKey || retained.some((color) => color.every((channel, i) => channel === own[i]))) continue;
        let best = retained[0];
        let distance = Number.POSITIVE_INFINITY;
        for (const candidate of retained) {
            const dr = own[0] - candidate[0];
            const dg = own[1] - candidate[1];
            const db = own[2] - candidate[2];
            const score = dr * dr * 3 + dg * dg * 4 + db * db * 2;
            if (score < distance) {
                distance = score;
                best = candidate;
            }
        }
        data[offset] = best[0];
        data[offset + 1] = best[1];
        data[offset + 2] = best[2];
    }
}

function coherentMaterialFields(data, width, height, passes = 2) {
    // Replace single-pixel colour freckles with the local majority while
    // retaining 1px silhouette turns and intentional highlights.  This is a
    // colour-field operation only: alpha/size/anchors never change.
    for (let pass = 0; pass < passes; pass++) {
        const source = new Uint8ClampedArray(data);
        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
            const offset = (y * width + x) * 4;
            if (source[offset + 3] === 0) continue;
            const own = paletteKey(source[offset], source[offset + 1], source[offset + 2]);
            if (EMISSIVE_WORLD_COLORS.has(own)) continue;
            const counts = new Map();
            let same = 0;
            for (const [dx, dy] of [
                [-1, -1], [0, -1], [1, -1],
                [-1, 0], [1, 0],
                [-1, 1], [0, 1], [1, 1],
            ]) {
                const neighbour = ((y + dy) * width + x + dx) * 4;
                if (source[neighbour + 3] === 0) continue;
                const key = paletteKey(
                    source[neighbour], source[neighbour + 1], source[neighbour + 2],
                );
                if (key === own) same++;
                counts.set(key, (counts.get(key) || 0) + 1);
            }
            if (same > 0 || counts.size === 0) continue;
            const replacement = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
            if (!replacement || replacement[1] < (pass ? 3 : 2)) continue;
            const rgb = replacement[0].split(',').map(Number);
            data[offset] = rgb[0];
            data[offset + 1] = rgb[1];
            data[offset + 2] = rgb[2];
            }
        }
    }
}

function applyNorthWestKey(data, width, height) {
    const source = new Uint8ClampedArray(data);
    const ink = WORLD_PIXEL_RGB[0];
    for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
            const offset = (y * width + x) * 4;
            if (!source[offset + 3]) continue;
            const own = [source[offset], source[offset + 1], source[offset + 2]];
            if (own.every((channel, index) => channel === ink[index])) continue;
            const openLeft = source[(y * width + x - 1) * 4 + 3] === 0;
            const openTop = source[((y - 1) * width + x) * 4 + 3] === 0;
            const openRight = source[(y * width + x + 1) * 4 + 3] === 0;
            const openBottom = source[((y + 1) * width + x) * 4 + 3] === 0;
            const northWest = Number(openLeft) + Number(openTop);
            const southEast = Number(openRight) + Number(openBottom);
            if (northWest === southEast) continue;
            const factor = northWest > southEast ? 1.18 : 0.76;
            const mapped = nearestWorldColor(
                Math.round(own[0] * factor),
                Math.round(own[1] * factor),
                Math.round(own[2] * factor),
            );
            data[offset] = mapped[0];
            data[offset + 1] = mapped[1];
            data[offset + 2] = mapped[2];
        }
    }
}

function snapToPresentationPixelUnit(sourceCanvas, sourcePixelUnit) {
    if (sourcePixelUnit <= 1) return sourceCanvas;
    const ctx = sourceCanvas.getContext('2d', { willReadFrequently: true });
    const pixels = ctx.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height);
    const source = new Uint8ClampedArray(pixels.data);
    for (let top = 0; top < sourceCanvas.height; top += sourcePixelUnit) {
        for (let left = 0; left < sourceCanvas.width; left += sourcePixelUnit) {
            const right = Math.min(sourceCanvas.width, left + sourcePixelUnit);
            const bottom = Math.min(sourceCanvas.height, top + sourcePixelUnit);
            const counts = new Map();
            for (let y = top; y < bottom; y++) {
                for (let x = left; x < right; x++) {
                    const offset = (y * sourceCanvas.width + x) * 4;
                    if (!source[offset + 3]) continue;
                    const key = paletteKey(source[offset], source[offset + 1], source[offset + 2]);
                    counts.set(key, (counts.get(key) || 0) + 1);
                }
            }
            if (!counts.size) continue;
            const [key] = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
            const rgb = key.split(',').map(Number);
            for (let y = top; y < bottom; y++) {
                for (let x = left; x < right; x++) {
                    const offset = (y * sourceCanvas.width + x) * 4;
                    pixels.data[offset] = rgb[0];
                    pixels.data[offset + 1] = rgb[1];
                    pixels.data[offset + 2] = rgb[2];
                    pixels.data[offset + 3] = 255;
                }
            }
        }
    }
    ctx.putImageData(pixels, 0, 0);
    return sourceCanvas;
}

function longestOpaqueRun(data, width, points) {
    let longest = 0;
    let run = 0;
    for (const [x, y] of points) {
        const alpha = data[(y * width + x) * 4 + 3];
        run = alpha ? run + 1 : 0;
        longest = Math.max(longest, run);
    }
    return longest;
}

export function measureCropFrame(data, width, height, threshold = 12) {
    let left = width;
    let top = height;
    let right = -1;
    let bottom = -1;
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            if (!data[(y * width + x) * 4 + 3]) continue;
            left = Math.min(left, x);
            top = Math.min(top, y);
            right = Math.max(right, x);
            bottom = Math.max(bottom, y);
        }
    }
    if (right < left || bottom < top) {
        return { hasFrame: false, sideCount: 0, runs: { top: 0, right: 0, bottom: 0, left: 0 } };
    }
    const horizontal = (y) => Array.from({ length: right - left + 1 }, (_, i) => [left + i, y]);
    const vertical = (x) => Array.from({ length: bottom - top + 1 }, (_, i) => [x, top + i]);
    const runs = {
        top: longestOpaqueRun(data, width, horizontal(top)),
        right: longestOpaqueRun(data, width, vertical(right)),
        bottom: longestOpaqueRun(data, width, horizontal(bottom)),
        left: longestOpaqueRun(data, width, vertical(left)),
    };
    const boxWidth = right - left + 1;
    const boxHeight = bottom - top + 1;
    // A valid cave, wall, or platform may have one long structural edge. A
    // crop frame occupies most of at least three bbox sides; short straight
    // architectural segments do not count just because they exceed 12px.
    const longSides = {
        top: runs.top > threshold && runs.top >= boxWidth * 0.55,
        right: runs.right > threshold && runs.right >= boxHeight * 0.55,
        bottom: runs.bottom > threshold && runs.bottom >= boxWidth * 0.55,
        left: runs.left > threshold && runs.left >= boxHeight * 0.55,
    };
    const sideCount = Object.values(longSides).filter(Boolean).length;
    const adjacentPair = (longSides.top && (longSides.left || longSides.right))
        || (longSides.bottom && (longSides.left || longSides.right));
    return {
        hasFrame: sideCount >= 3 || adjacentPair,
        sideCount,
        longSides,
        runs,
        bounds: { left, top, right, bottom },
    };
}

function suppressCropFrame(canvas, sourcePixelUnit, threshold = 12) {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    // A snapped crop edge can be sourcePixelUnit pixels thick. Peel one
    // measured perimeter at a time, but only when at least three long sides
    // prove it is a rectangular source artifact rather than a valid ledge.
    for (let pass = 0; pass < sourcePixelUnit + 2; pass++) {
        const measured = measureCropFrame(pixels.data, canvas.width, canvas.height, threshold);
        if (!measured.hasFrame || !measured.bounds) break;
        const { left, top, right, bottom } = measured.bounds;
        const clear = (x, y) => {
            const offset = (y * canvas.width + x) * 4;
            pixels.data[offset] = 0;
            pixels.data[offset + 1] = 0;
            pixels.data[offset + 2] = 0;
            pixels.data[offset + 3] = 0;
        };
        if (measured.runs.top > threshold) for (let x = left; x <= right; x++) clear(x, top);
        if (measured.runs.bottom > threshold) for (let x = left; x <= right; x++) clear(x, bottom);
        if (measured.runs.left > threshold) for (let y = top; y <= bottom; y++) clear(left, y);
        if (measured.runs.right > threshold) for (let y = top; y <= bottom; y++) clear(right, y);
    }
    ctx.putImageData(pixels, 0, 0);
    return canvas;
}

function addExternalSilhouetteInk(sourceCanvas, sourcePixelUnit = 1) {
    // Inherited props used to have their coloured edge pixels repainted in
    // place. That made reeds collapse to black while broad leaves kept random
    // gaps in their outline. Add the one-pixel contour *outside* the authored
    // silhouette instead, matching the premium build and preserving all
    // material pixels. The second guard pixel prevents atlas/card edges.
    const outlineWidth = RUNTIME_WORLD_ART_CONTRACT.outlineWidth * sourcePixelUnit;
    const guard = outlineWidth + sourcePixelUnit;
    const canvas = document.createElement('canvas');
    canvas.width = sourceCanvas.width + guard * 2;
    canvas.height = sourceCanvas.height + guard * 2;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sourceCanvas, guard, guard);

    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const source = new Uint8ClampedArray(pixels.data);
    const ink = WORLD_PIXEL_RGB[0];
    let mask = new Uint8Array(canvas.width * canvas.height);
    for (let offset = 0; offset < source.length; offset += 4) mask[offset / 4] = Number(source[offset + 3] > 0);
    for (let pass = 0; pass < outlineWidth; pass++) {
        const expanded = new Uint8Array(mask);
        for (let y = 1; y < canvas.height - 1; y++) {
            for (let x = 1; x < canvas.width - 1; x++) {
                const index = y * canvas.width + x;
                if (mask[index]) continue;
                if (mask[index - 1] || mask[index + 1]
                    || mask[index - canvas.width] || mask[index + canvas.width]) {
                    expanded[index] = 1;
                }
            }
        }
        mask = expanded;
    }
    for (let index = 0; index < mask.length; index++) {
        const offset = index * 4;
        if (!mask[index] || source[offset + 3]) continue;
        pixels.data[offset] = ink[0];
        pixels.data[offset + 1] = ink[1];
        pixels.data[offset + 2] = ink[2];
        pixels.data[offset + 3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
    return canvas;
}

export function normalizeWorldSprite(image, {
    alphaGate = 80,
    unifyFields = true,
    silhouetteInk = true,
    presentationScale = 1,
    enforceLighting = true,
    maxMaterialColors = RUNTIME_WORLD_ART_CONTRACT.maxMaterialColors,
    rejectCropFrames = false,
    assetId = 'world-sprite',
} = {}) {
    if (!image || !image.width || !image.height || typeof document === 'undefined') return image;

    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, 0, 0);

    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const cache = new Map();
    for (let offset = 0; offset < pixels.data.length; offset += 4) {
        const alpha = pixels.data[offset + 3];
        if (alpha < alphaGate) {
            pixels.data[offset] = 0;
            pixels.data[offset + 1] = 0;
            pixels.data[offset + 2] = 0;
            pixels.data[offset + 3] = 0;
            continue;
        }

        const red = pixels.data[offset];
        const green = pixels.data[offset + 1];
        const blue = pixels.data[offset + 2];
        // Cache on a 5-bit/channel key. This keeps load-time work tiny without
        // changing the selected authored colour in any visually meaningful way.
        const key = ((red >> 3) << 10) | ((green >> 3) << 5) | (blue >> 3);
        let mapped = cache.get(key);
        if (!mapped) {
            // Map from the bucket centre rather than whichever source pixel
            // happened to appear first. This keeps conversion independent of
            // scan order while retaining the load-time cache.
            mapped = nearestWorldColor(
                Math.min(255, (red & 0xf8) + 4),
                Math.min(255, (green & 0xf8) + 4),
                Math.min(255, (blue & 0xf8) + 4),
            );
            cache.set(key, mapped);
        }
        pixels.data[offset] = mapped[0];
        pixels.data[offset + 1] = mapped[1];
        pixels.data[offset + 2] = mapped[2];
        pixels.data[offset + 3] = 255;
    }
    limitMaterialPalette(pixels.data, maxMaterialColors);
    if (unifyFields) coherentMaterialFields(pixels.data, canvas.width, canvas.height);
    if (enforceLighting) applyNorthWestKey(pixels.data, canvas.width, canvas.height);
    limitMaterialPalette(pixels.data, maxMaterialColors);
    ctx.putImageData(pixels, 0, 0);
    const sourcePixelUnit = sourcePixelUnitForScale(presentationScale);
    snapToPresentationPixelUnit(canvas, sourcePixelUnit);
    if (rejectCropFrames) suppressCropFrame(canvas, sourcePixelUnit);
    const result = silhouetteInk ? addExternalSilhouetteInk(canvas, sourcePixelUnit) : canvas;
    if (rejectCropFrames) {
        const resultCtx = result.getContext('2d', { willReadFrequently: true });
        const finalPixels = resultCtx.getImageData(0, 0, result.width, result.height);
        const frame = measureCropFrame(finalPixels.data, result.width, result.height, 12 * sourcePixelUnit);
        if (frame.hasFrame) {
            throw new Error(`${assetId} runtime crop-frame invariant failed: ${JSON.stringify(frame.runs)}`);
        }
    }
    return result;
}
