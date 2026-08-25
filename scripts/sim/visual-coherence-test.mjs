import {
    WORLD_PIXEL_PALETTE,
    WORLD_PIXEL_RGB,
    RUNTIME_WORLD_ART_CONTRACT,
    nearestWorldColor,
    measureCropFrame,
    sourcePixelUnitForScale,
} from '../../js/pixelArtNormalize.js';

let passed = 0;
let failed = 0;
function check(name, condition, detail = '') {
    if (condition) passed += 1;
    else {
        failed += 1;
        console.error(`FAIL: ${name}${detail ? ` (${detail})` : ''}`);
    }
}

check('world palette remains intentionally compact', WORLD_PIXEL_PALETTE.length === 32);
check('world palette entries are unique', new Set(WORLD_PIXEL_PALETTE).size === WORLD_PIXEL_PALETTE.length);
check('parsed RGB palette mirrors authored palette', WORLD_PIXEL_RGB.length === WORLD_PIXEL_PALETTE.length);
check('near-ink maps to ink family', nearestWorldColor(8, 20, 29)[0] < 24);
check('sea-glass cyan maps to cyan family', nearestWorldColor(100, 220, 205)[1] >= 190);
check('moss maps to a green material', nearestWorldColor(92, 126, 74)[1] > nearestWorldColor(92, 126, 74)[0]);
check('warm sand maps to bone/gold family', nearestWorldColor(220, 190, 135)[0] >= 200);
check('mapping is deterministic', nearestWorldColor(123, 87, 201) === nearestWorldColor(123, 87, 201));
check('runtime contract uses a hard one-pixel native grid',
    RUNTIME_WORLD_ART_CONTRACT.nativePixelUnit === 1
    && RUNTIME_WORLD_ART_CONTRACT.macroCluster === 2
    && RUNTIME_WORLD_ART_CONTRACT.alphaMode === 'hard');
check('runtime contract fixes a one-pixel external ink silhouette',
    RUNTIME_WORLD_ART_CONTRACT.outlineWidth === 1
    && RUNTIME_WORLD_ART_CONTRACT.outlineColor === '#07121b'
    && RUNTIME_WORLD_ART_CONTRACT.outlineMode.startsWith('external-silhouette'));
check('runtime contract fixes north-west three-quarter world lighting',
    RUNTIME_WORLD_ART_CONTRACT.lightDirection === 'north-west'
    && RUNTIME_WORLD_ART_CONTRACT.projection === 'three-quarter');
check('runtime contract defines ordered actor/support/feature/sanctuary scale classes', (() => {
    const sizes = RUNTIME_WORLD_ART_CONTRACT.sizeClasses;
    return sizes.actor.maxHeight < sizes.support.maxHeight
        && sizes.support.maxWidth < sizes.feature.maxWidth
        && sizes.feature.maxWidth < sizes.sanctuary.maxWidth;
})());
check('runtime actor shadow is hard, compact, and subordinate to the 32px frame',
    RUNTIME_WORLD_ART_CONTRACT.actorContactShadow.width === 14
    && RUNTIME_WORLD_ART_CONTRACT.actorContactShadow.height === 2
    && WORLD_PIXEL_PALETTE.includes(RUNTIME_WORLD_ART_CONTRACT.actorContactShadow.color));
check('legacy source density resolves to one native runtime texel',
    sourcePixelUnitForScale(0.72) === 2
    && sourcePixelUnitForScale(0.18) === 6
    && sourcePixelUnitForScale(0.13) === 8
    && sourcePixelUnitForScale(0.11) === 9);
check('native code-authored props never receive an artificial density multiplier',
    sourcePixelUnitForScale(1) === 1);

const framed = new Uint8ClampedArray(24 * 24 * 4);
const setOpaque = (buffer, x, y, width = 24) => { buffer[(y * width + x) * 4 + 3] = 255; };
for (let x = 2; x <= 21; x++) setOpaque(framed, x, 21);
for (let y = 2; y <= 21; y++) {
    setOpaque(framed, 2, y);
    setOpaque(framed, 21, y);
}
check('crop-frame detector rejects a three-sided 20px source rectangle',
    measureCropFrame(framed, 24, 24, 12).hasFrame);

const lFrame = new Uint8ClampedArray(24 * 24 * 4);
for (let x = 2; x <= 21; x++) setOpaque(lFrame, x, 21);
for (let y = 2; y <= 21; y++) setOpaque(lFrame, 2, y);
check('crop-frame detector rejects an adjacent two-sided lagoon L-frame',
    measureCropFrame(lFrame, 24, 24, 12).hasFrame);

const ledge = new Uint8ClampedArray(24 * 24 * 4);
for (let x = 2; x <= 21; x++) setOpaque(ledge, x, 21);
for (let y = 12; y <= 20; y++) for (let x = 7; x <= 16; x++) setOpaque(ledge, x, y);
check('crop-frame detector preserves a valid long horizontal terrain ledge',
    !measureCropFrame(ledge, 24, 24, 12).hasFrame);

console.log(`visual-coherence-test: ${passed} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
