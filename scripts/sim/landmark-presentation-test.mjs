// Runtime prop-presentation contract. This covers the visual hierarchy math
// without taking over world placement/collision, while the Playwright visual
// harness verifies the finished pixels and camera-safe compositions.
import { Game } from '../../js/game.js';
import { WORLD_PIXEL_PALETTE } from '../../js/pixelArtNormalize.js';

let passed = 0;
let failed = 0;
const assert = (condition, message, details = null) => {
    if (condition) {
        passed++;
        return;
    }
    failed++;
    console.error(`FAIL: ${message}`, details || '');
};

const focal = {
    key: 'starfallCrystalShrine', discovery: { id: 'starfall-shrine' },
    x: 130, y: 62, w: 82, h: 92, baseX: 171, baseY: 154,
    footprintW: 34, footprintH: 12, blocking: true,
};
const support = {
    key: 'driftmereTravelPack', x: 278, y: 130, w: 24, h: 22,
    baseX: 290, baseY: 152, footprintW: 12, footprintH: 6,
    blocking: false,
};
const secondary = {
    key: 'aethercapGrove', discovery: { id: 'aethercap-hollow' },
    x: 14, y: 68, w: 76, h: 86, baseX: 52, baseY: 154,
    footprintW: 44, footprintH: 11, blocking: true,
};

const fullFocus = Game.prototype._propPresentation.call({}, focal, focal, 0, 0, 384, 216);
assert(fullFocus.hierarchy === 'focus', 'focal landmark owns the focus hierarchy', fullFocus);
assert(fullFocus.alpha === 1 && fullFocus.visibleRatio === 1, 'fully visible focus remains crisp and opaque', fullFocus);

const recessed = Game.prototype._propPresentation.call({}, secondary, focal, 0, 0, 384, 216);
assert(recessed.hierarchy === 'secondary-landmark', 'other discoveries become secondary landmarks', recessed);
assert(recessed.alpha < fullFocus.alpha && recessed.alpha >= 0.46,
    'secondary solid landmark recedes but remains a readable blocker', recessed);

const clippedDecor = {
    ...support, x: -23, y: 20, w: 24, h: 40, baseX: -11, baseY: 60,
};
const clippedDecorPresentation = Game.prototype._propPresentation.call(
    {}, clippedDecor, focal, 0, 0, 384, 216,
);
assert(clippedDecorPresentation.alpha === 0,
    'tiny nonblocking edge slivers are removed from the composition', clippedDecorPresentation);

const clippedSolid = { ...clippedDecor, baseX: 2, blocking: true };
const clippedSolidPresentation = Game.prototype._propPresentation.call(
    {}, clippedSolid, focal, 0, 0, 384, 216,
);
assert(clippedSolidPresentation.alpha >= 0.46,
    'visible solid footprints never become invisible collision', clippedSolidPresentation);

const harmlessSolidSliver = { ...clippedSolid, baseX: -18 };
const harmlessSolidPresentation = Game.prototype._propPresentation.call(
    {}, harmlessSolidSliver, focal, 0, 0, 384, 216,
);
assert(harmlessSolidPresentation.alpha === 0 && !harmlessSolidPresentation.footprintVisible,
    'offscreen collision footprints do not preserve harmless art slivers', harmlessSolidPresentation);

const profiles = [
    focal, secondary,
    { ...focal, key: 'windHarpSanctuary' },
    { ...focal, key: 'tidelightOrrery' },
    { ...focal, key: 'moonLotusSanctuary' },
    { ...focal, key: 'tropicsRuins', w: 136, h: 88, colliderW: 96, colliderH: 14 },
    { ...focal, key: 'tropicsPalmGlow', w: 54, h: 76, colliderW: 14, colliderH: 6 },
].map((prop) => Game.prototype._landmarkSceneProfile.call({}, prop));
assert(profiles.every((profile) => profile && profile.footprintScale >= 1.1),
    'hero landmarks share authored site-footprint profiles', profiles);
assert(profiles.at(-1).focal === false,
    'large palms receive grounding without competing as camera focal landmarks', profiles.at(-1));

const metricCases = [
    focal,
    { ...focal, key: 'windHarpSanctuary', w: 100, h: 76, colliderW: 48, colliderH: 11 },
    { ...focal, key: 'tidelightOrrery', w: 104, h: 84, colliderW: 54, colliderH: 12 },
    { ...focal, key: 'tropicsRuins', w: 136, h: 88, footprintW: 96, colliderW: 96, colliderH: 14 },
    { ...focal, key: 'tropicsPalmGlow', w: 54, h: 76, footprintW: 14, colliderW: 14, colliderH: 6 },
];
const groundingMetrics = metricCases.map((prop) => Game.prototype._landmarkGroundingMetrics.call(
    {}, prop, Game.prototype._landmarkSceneProfile.call({}, prop),
));
assert(groundingMetrics.every((metric) => metric.collisionHonest),
    'every large authored prop has a foundation larger than its real collider', groundingMetrics);
assert(groundingMetrics.every((metric) =>
    metric.contactW >= metric.colliderW && metric.contactW <= metric.foundationW),
    'contact shadows bridge collider and foundation without inventing extra reach', groundingMetrics);

const nonFocalHarness = {
    camera: { x: 0, y: 0, scale: 1 },
    player: { cx: 170, cy: 154 },
    cinematic: null,
    _landmarkSceneProfile: Game.prototype._landmarkSceneProfile,
};
const palmOnly = { ...focal, key: 'tropicsPalmGlow', discovery: null };
assert(Game.prototype._selectSceneLandmark.call(nonFocalHarness, [palmOnly]) === null,
    'context palms never steal scene focus from authored destinations');

const stageCtx = {
    globalAlpha: 1,
    fillStyle: '#000000',
    calls: [],
    stack: [],
    save() { this.stack.push({ globalAlpha: this.globalAlpha, fillStyle: this.fillStyle }); },
    restore() { Object.assign(this, this.stack.pop() || {}); },
    fillRect(x, y, w, h) {
        this.calls.push({ x, y, w, h, color: this.fillStyle, alpha: this.globalAlpha });
    },
};
const stageHarness = {
    camera: { x: 0, y: 0, scale: 1 },
    world: { getBiomeInfoAtWorld: () => ({ key: 'driftmere' }) },
    _landmarkSceneProfile: Game.prototype._landmarkSceneProfile,
    _landmarkGroundingMetrics: Game.prototype._landmarkGroundingMetrics,
    _landmarkSitePalette: Game.prototype._landmarkSitePalette,
    _drawSteppedGroundOval: Game.prototype._drawSteppedGroundOval,
    _propPresentation: Game.prototype._propPresentation,
};
Game.prototype._drawLandmarkSiteStaging.call(stageHarness, stageCtx, [{ ...focal, glow: true }], focal);
const stagedColors = new Set(stageCtx.calls.map((call) => call.color));
assert(stageCtx.calls.length >= 45,
    'landmark staging builds a substantial pixel foundation and contextual cluster', stageCtx.calls.length);
assert([...stagedColors].every((color) => WORLD_PIXEL_PALETTE.includes(color)),
    'runtime foundations use only the shared 32-colour material palette', [...stagedColors]);
assert(stageCtx.calls.some((call) => call.color === '#78a96b' && call.w >= 6 && call.h === 1)
    && stageCtx.calls.some((call) => call.color === '#193a2e' && call.w >= 7 && call.h === 1),
    'foundation exposes a bright north-west rim and dark south-east weight');

const beforeContact = stageCtx.calls.length;
Game.prototype._drawLandmarkContact.call(stageHarness, stageCtx, focal, fullFocus, 'under');
Game.prototype._drawLandmarkContact.call(stageHarness, stageCtx, focal, fullFocus, 'over');
const contactCalls = stageCtx.calls.slice(beforeContact);
assert(contactCalls.length >= 5 && contactCalls.some((call) => call.alpha >= 0.5),
    'landmark art receives both a load-bearing shadow and foreground terrain lip', contactCalls);

const cameraHarness = {
    player: { cx: 100, cy: 110, x: 84, y: 88, w: 32, h: 40 },
};
const composition = Game.prototype._landmarkDiscoveryCompositionPoint.call(cameraHarness, {
    focusX: 220, focusY: 70,
    propX: 185, propY: 30, propW: 100, propH: 124, propBaseY: 154,
});
assert(Math.abs(composition.x - cameraHarness.player.cx) <= 54,
    'discovery framing never strands the hero horizontally', composition);
assert(Math.abs(composition.y - cameraHarness.player.cy) <= 32,
    'discovery framing never strands the hero vertically', composition);

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
