// Render-only regression coverage for js/world.js terrain presentation.
// Run: node scripts/sim/terrain-render-test.mjs
import { AUTHORED_SITE_CONTRACTS, World } from '../../js/world.js';
import { TILE } from '../../js/constants.js';

let passed = 0;
let failed = 0;
function check(name, condition, detail = '') {
    if (condition) passed++;
    else {
        failed++;
        console.error(`  FAIL: ${name}${detail ? ` — ${detail}` : ''}`);
    }
}

class RecordingContext {
    constructor() {
        this.calls = [];
        this.fillStyle = '#000000';
        this.strokeStyle = '#000000';
        this.globalAlpha = 1;
        this.globalCompositeOperation = 'source-over';
        this.lineWidth = 1;
    }

    fillRect(x, y, w, h) {
        this.calls.push({ kind: 'fillRect', x, y, w, h, style: this.fillStyle });
    }

    drawImage(...args) { this.calls.push({ kind: 'drawImage', args }); }
    save() { this.calls.push({ kind: 'save' }); }
    restore() { this.calls.push({ kind: 'restore' }); }
    beginPath() {}
    closePath() {}
    moveTo() {}
    lineTo() {}
    arc() {}
    stroke() {}
    fill() {}
    createRadialGradient() { return { addColorStop() {} }; }
    createLinearGradient() { return { addColorStop() {} }; }
}

const fakeImage = { width: 32, height: 40 };
const stubAssets = {
    environmentProps: new Proxy({}, { get: () => fakeImage }),
    aiDecorProps: {},
};

function makeMicroWorld(size = 12, tile = 3) {
    const world = new World(stubAssets, 'driftmere');
    world.cols = size;
    world.rows = size;
    world.pixelW = size * TILE;
    world.pixelH = size * TILE;
    world.map = Array.from({ length: size }, () => Array(size).fill(tile));
    world.noise = Array.from({ length: size }, (_, row) =>
        Array.from({ length: size }, (_unused, col) => world._hash(col, row)));
    world.decorProps = [];
    world.structures = [];
    world.propColliders = [];
    return world;
}

// The render pipeline must remain a pure presentation layer. In particular,
// organic-looking shores cannot be implemented by mutating walkability.
{
    const world = new World(stubAssets, 'driftmere');
    const mapBefore = JSON.stringify(world.map);
    const noiseBefore = JSON.stringify(world.noise);
    const collisionProbes = [
        [world.playerSpawn.x, world.playerSpawn.y, 8, 8],
        [0, 0, 8, 8],
        [42 * TILE, 22 * TILE, 10, 8],
    ];
    const collisionsBefore = collisionProbes.map((probe) => world.collidesStatic(...probe));
    const ctx = new RecordingContext();
    world.drawGround(ctx, 0, 0, 384, 216, 12.5);
    const collisionsAfter = collisionProbes.map((probe) => world.collidesStatic(...probe));

    check('drawGround does not mutate authored map tiles', JSON.stringify(world.map) === mapBefore);
    check('drawGround does not mutate deterministic noise', JSON.stringify(world.noise) === noiseBefore);
    check('drawGround does not change collision answers',
        JSON.stringify(collisionsAfter) === JSON.stringify(collisionsBefore));
    const rectangles = ctx.calls.filter((call) => call.kind === 'fillRect');
    check('ground rendering keeps pixel rectangles on integer coordinates',
        rectangles.every((call) => [call.x, call.y, call.w, call.h].every(Number.isInteger)));
}

// Diagonal water contacts need a corner treatment even when all four cardinal
// neighbors are land; this is the stair-step shoreline case.
{
    const world = makeMicroWorld(3, 3);
    world.map[0][0] = 0;
    check('diagonal-only water marks a land tile as shoreline', world._isShoreTile(1, 1));
    const ctx = new RecordingContext();
    world._drawFoam(ctx, TILE, TILE, 1, 1, 3.25, 'driftmere');
    const rectangles = ctx.calls.filter((call) => call.kind === 'fillRect');
    check('diagonal-only shoreline draws a rounded corner inlet', rectangles.length >= 4,
        `rectangles=${rectangles.length}`);
    check('shore profile has no rigid full-tile foam bar',
        rectangles.every((call) => call.w < TILE - 2 && call.h < TILE - 2));
}

// Same-biome material changes blend on both sides of their mathematical seam.
{
    const world = makeMicroWorld(12, 3);
    for (let row = 1; row < world.rows - 1; row++) world.map[row][3] = 4;
    const ctx = new RecordingContext();
    for (let row = 1; row < world.rows - 1; row++) {
        world._drawTerrainTransition(ctx, 2, row, 3, 'driftmere', world.noise[row][2]);
    }
    const rectangles = ctx.calls.filter((call) => call.kind === 'fillRect');
    const seamX = 3 * TILE;
    check('material transition scatters neighbor color into the source tile',
        rectangles.some((call) => call.style === '#579d70'
            && call.x < seamX && call.x + call.w <= seamX));
    check('material transition scatters source color into the neighbor tile',
        rectangles.some((call) => call.style === '#5daa73' && call.x >= seamX));
    check('material transition uses both terrain palettes',
        new Set(rectangles.map((call) => call.style)).size >= 2);
}

// Macro marks must actually span cells and be placed by local hash ranking,
// rather than falling back to row/column modulo repetition.
{
    const world = makeMicroWorld(15, 3);
    const sameLand = (col, row) => world.tileAt(col, row) >= 2 && world.tileAt(col, row) <= 5;
    let anchor = null;
    for (let row = 2; row < world.rows - 3 && !anchor; row++) {
        for (let col = 2; col < world.cols - 3; col++) {
            if (world._isMacroMaterialAnchor(col, row, sameLand)) {
                anchor = { col, row };
                break;
            }
        }
    }
    check('large material cluster finds an irregular local-hash anchor', !!anchor);
    if (anchor) {
        const ctx = new RecordingContext();
        world._drawMaterialCluster(
            ctx, anchor.col, anchor.row,
            world.noise[anchor.row][anchor.col], 'driftmere', 2.5,
        );
        const tileRight = (anchor.col + 1) * TILE;
        check('large material cluster crosses at least one tile boundary',
            ctx.calls.some((call) => call.kind === 'fillRect' && call.x + call.w > tileRight));
    }
}

// Base water cells only contribute sparse flecks; long ripples belong to the
// macro pass and therefore do not repeat every 16 px.
{
    const world = makeMicroWorld(6, 0);
    const ctx = new RecordingContext();
    for (let col = 1; col <= 4; col++) {
        world._drawOceanWater(ctx, col * TILE, TILE, 1, col, 4.5, false, 'driftmere');
    }
    const detailRects = ctx.calls.filter((call) =>
        call.kind === 'fillRect' && !(call.w === TILE && call.h === TILE));
    check('per-tile ocean detail never draws a near-full-width streak',
        detailRects.every((call) => call.w < TILE - 2));
}

// Deep/shallow water is one continuous contoured surface. The presentation
// pass must pull both colors across the logical tile seam without creating a
// new full-cell bar, and identical inputs must emit identical geometry.
{
    const world = makeMicroWorld(12, 0);
    for (let row = 1; row < world.rows - 1; row++) world.map[row][3] = 1;
    const draw = () => {
        const ctx = new RecordingContext();
        for (let row = 1; row < world.rows - 1; row++) {
            world._drawWaterTransition(
                ctx, 2, row, 0, 'driftmere', world.noise[row][2], 4.75,
            );
        }
        return ctx.calls.filter((call) => call.kind === 'fillRect');
    };
    const rectangles = draw();
    const seamX = 3 * TILE;
    check('water depth contour pulls deep color into the shallow cell',
        rectangles.some((call) => call.style === '#10233f' && call.x >= seamX));
    check('water depth contour pulls shallow color into the deep cell',
        rectangles.some((call) => call.style === '#2f7ea2' && call.x < seamX));
    check('water depth contour never draws a full tile-sized transition bar',
        rectangles.every((call) => call.w < TILE && call.h < TILE));
    check('water depth contour is deterministic for the same time and map',
        JSON.stringify(draw()) === JSON.stringify(rectangles));
}

// Coast profiles sample absolute world pixels. Depth changes are gradual even
// where two logical tiles meet, and the profile carries authored bank/wet/foam
// tones instead of a solid rectangular outline.
{
    const world = makeMicroWorld(5, 3);
    const normal = 2;
    const depths = Array.from({ length: TILE * 10 }, (_unused, along) =>
        world._smoothShoreDepth(along, normal, 181));
    check('shore contour stays continuous across a logical tile boundary',
        depths.slice(1).every((depth, index) => Math.abs(depth - depths[index]) <= 1));
    check('shore contour varies instead of tracing a straight tile edge',
        new Set(depths).size >= 2);

    const ctx = new RecordingContext();
    for (let col = 0; col < 8; col++) {
        world._drawShoreProfile(
            ctx, col * TILE, TILE, 'north',
            '#10233f', '#bank', '#wet', '#foam',
        );
    }
    const rectangles = ctx.calls.filter((call) => call.kind === 'fillRect');
    check('shore profile includes bank, wet edge, and broken foam',
        ['#bank', '#wet', '#foam'].every((style) =>
            rectangles.some((call) => call.style === style)));
    check('shore profile remains pixel-grained at gameplay scale',
        rectangles.every((call) => call.w === 1 || call.h === 1));
}

// A diagonal-only material contact is the visible square corner of a terrain
// staircase. It receives an opposing-material wedge without changing tiles.
{
    const world = makeMicroWorld(5, 3);
    world.map[1][1] = 4;
    const ctx = new RecordingContext();
    world._drawTerrainTransition(ctx, 2, 2, 3, 'driftmere', world.noise[2][2]);
    const cornerColor = world._terrainPalette('driftmere', 4);
    check('diagonal terrain contact receives a rounded corner blend',
        ctx.calls.some((call) => call.kind === 'fillRect'
            && call.style === cornerColor
            && call.x < 2 * TILE + 3 && call.y < 2 * TILE + 3));
}

// Contact shadows are tapered one-pixel rows and structure art is emitted
// after its local grounding pass.
{
    const world = makeMicroWorld();
    const ctx = new RecordingContext();
    world._drawPixelContactShadow(ctx, 40, 40, 20, 5, 0.25, 42);
    const rows = ctx.calls.filter((call) => call.kind === 'fillRect');
    check('contact shadow is a stepped pixel ellipse',
        rows.length === 5 && rows.every((call) => call.h === 1)
            && new Set(rows.map((call) => call.w)).size > 1);

    const orderCtx = new RecordingContext();
    world.drawStructure(orderCtx, {
        type: 'lighthouse', x: 48, y: 48,
        draw: (drawCtx) => drawCtx.calls.push({ kind: 'structure-art' }),
    }, 1.25);
    const artIndex = orderCtx.calls.findIndex((call) => call.kind === 'structure-art');
    const groundingIndex = orderCtx.calls.findIndex((call) => call.kind === 'fillRect');
    check('structure grounding renders before structure art',
        groundingIndex >= 0 && artIndex > groundingIndex);
}

// Frontier regions should retain their recognizable anchors without falling
// back to ruler-straight paint-bucket borders in the world atlas.
{
    const world = new World(stubAssets, 'frontier');
    check('frontier biome anchors remain stable',
        world.getBiomeKeyAt(20, 55) === 'salt'
        && world.getBiomeKeyAt(90, 18) === 'canyon'
        && world.getBiomeKeyAt(70, 66) === 'tropics'
        && world.getBiomeKeyAt(150, 50) === 'burnt'
        && world.getBiomeKeyAt(90, 108) === 'steppe'
        && world.getBiomeKeyAt(88, 46) === 'desert');

    const saltEdges = [];
    for (let row = 34; row <= 78; row += 2) {
        let lastSalt = -1;
        for (let col = 0; col < 48; col++) {
            if (world.getBiomeKeyAt(col, row) === 'salt') lastSalt = col;
        }
        saltEdges.push(lastSalt);
    }
    check('salt flats border follows a varied coastline contour',
        Math.max(...saltEdges) - Math.min(...saltEdges) >= 7);

    const steppeEdges = [];
    for (let col = 44; col <= 124; col += 4) {
        let firstSteppe = world.rows;
        for (let row = 72; row < world.rows; row++) {
            if (world.getBiomeKeyAt(col, row) === 'steppe') {
                firstSteppe = row;
                break;
            }
        }
        steppeEdges.push(firstSteppe);
    }
    check('duststeppe border rises and falls instead of forming a horizontal stripe',
        Math.max(...steppeEdges) - Math.min(...steppeEdges) >= 8);

    check('tropics mantle grounds both western and eastern ruin sites',
        world.getBiomeKeyAt(48, 66) === 'tropics'
        && world.getBiomeKeyAt(92, 66) === 'tropics');
}

// Broad material fields are continuous world-space signals, not per-cell
// random swatches. Their generated scan bands stay deterministic and pixel
// aligned, and the underlying value field changes gradually through tile
// seams.
{
    const world = makeMicroWorld(8, 3);
    const samples = Array.from({ length: TILE * 8 }, (_unused, x) =>
        world._terrainValueNoise2D(x, 37, 13, 58));
    check('authored surface field varies at screen scale',
        Math.max(...samples) - Math.min(...samples) > 0.35);
    check('authored surface field is continuous through logical tile seams',
        samples.slice(1).every((value, index) => Math.abs(value - samples[index]) < 0.16));

    const draw = () => {
        const ctx = new RecordingContext();
        for (let col = 1; col <= 5; col++) world._drawSurfaceField(ctx, col, 2, 3, 'driftmere');
        return ctx.calls.filter((call) => call.kind === 'fillRect');
    };
    const rectangles = draw();
    const fieldPalette = new Set(world._surfacePalette('driftmere', 3));
    const fieldBands = rectangles.filter((call) => fieldPalette.has(call.style));
    check('authored surface field emits two-pixel pixel-art scan bands',
        fieldBands.length > 0 && fieldBands.every((call) => call.h === 2));
    check('surface field remains integer-aligned',
        rectangles.every((call) => [call.x, call.y, call.w, call.h].every(Number.isInteger)));
    check('authored surface field geometry is deterministic',
        JSON.stringify(draw()) === JSON.stringify(rectangles));
}

// Biome identity is protected at the meso scale: each formation must span a
// tile seam and produce a distinct authored silhouette rather than the same
// geometry with a palette swap.
{
    const world = makeMicroWorld(8, 3);
    const biomes = ['driftmere', 'desert', 'canyon', 'salt', 'tropics', 'burnt', 'steppe', 'ruins'];
    const signatures = [];
    for (let index = 0; index < biomes.length; index++) {
        const ctx = new RecordingContext();
        world._drawBiomeFormation(ctx, TILE, TILE, 1, 1, 0x123456 + index * 131, biomes[index]);
        const rectangles = ctx.calls.filter((call) => call.kind === 'fillRect');
        check(`${biomes[index]} formation crosses a logical tile boundary`,
            rectangles.some((call) => call.x + call.w > TILE * 2
                || call.y + call.h > TILE * 2));
        signatures.push(JSON.stringify(rectangles.map((call) => [
            call.x - TILE, call.y - TILE, call.w, call.h,
        ])));
    }
    check('biomes own distinct meso-scale formation silhouettes',
        new Set(signatures).size === biomes.length);
}

// Two authored land heights project differently: broad tile-3 shelves make a
// short middle terrace and tile-4 high ground makes the full escarpment. A
// lone material cell must remain flat, and both defer to cove rendering.
{
    const world = makeMicroWorld(6, 3);
    world.map[2][2] = 4;
    world.map[3][2] = 3;
    const ctx = new RecordingContext();
    world._drawElevationFace(ctx, 2, 2, 4, 'driftmere', world.noise[2][2]);
    const columns = ctx.calls.filter((call) => call.kind === 'fillRect' && call.w === 1);
    check('raised terrain emits a full pixel-column wall face', columns.length >= TILE);
    check('raised terrain cap varies organically instead of forming a ruler line',
        new Set(columns.map((call) => call.y)).size >= 2);

    world.map[3][2] = 0;
    const shoreCtx = new RecordingContext();
    world._drawElevationFace(shoreCtx, 2, 2, 4, 'driftmere', world.noise[2][2]);
    check('generic elevation face never double-renders under a cove bank',
        shoreCtx.calls.filter((call) => call.kind === 'fillRect').length === 0);

    const terraceCtx = new RecordingContext();
    world.map[2][2] = 3;
    world.map[3][2] = 2;
    world.map[1][2] = 3;
    world.map[2][1] = 3;
    world._drawElevationFace(terraceCtx, 2, 2, 3, 'driftmere', world.noise[2][2]);
    const terraceColumns = terraceCtx.calls.filter((call) => call.kind === 'fillRect' && call.w === 1);
    check('coherent tile-3 shelf emits a short middle terrace', terraceColumns.length >= TILE);
    check('high escarpment projects deeper than middle terrace',
        Math.max(...columns.map((call) => call.h)) > Math.max(...terraceColumns.map((call) => call.h)));

    const isolatedCtx = new RecordingContext();
    world.map[1][2] = 2;
    world.map[2][1] = 2;
    world.map[2][3] = 2;
    world._drawElevationFace(isolatedCtx, 2, 2, 3, 'driftmere', world.noise[2][2]);
    check('isolated tile-3 material never becomes a false mini-cliff',
        isolatedCtx.calls.filter((call) => call.kind === 'fillRect').length === 0);
}

// Base-material lower edges are only sparse grounding flecks. Projection is
// owned by the explicit tile-4 elevation pass, preventing a pseudo-cliff at
// every grass/dune/path paint change.
{
    const world = makeMicroWorld();
    const ctx = new RecordingContext();
    world._drawOrganicLowerEdge(ctx, 16, 16, 9, 7, '#edge', 0x12345678);
    const rectangles = ctx.calls.filter((call) => call.kind === 'fillRect');
    check('material lower edge emits exactly three irregular grounding flecks',
        rectangles.length === 3);
    check('material lower edge cannot form a long horizontal bar',
        rectangles.every((call) => call.w <= 2 && call.h <= 2));
}

// Wide biome seams carry a deterministic, pair-aware ecotone on both sides
// of the mathematical join. Compact punctuation is separated by irregular
// multi-cell gaps, so it cannot become the former necklace of scallops.
{
    const world = makeMicroWorld(20, 3);
    const draw = () => {
        const ctx = new RecordingContext();
        for (let row = 1; row <= 12; row++) {
            world._drawBiomeEcotone(
                ctx, 6 * TILE, row * TILE, 'vertical',
                'tropics', 'desert', world.noise[row][5],
            );
        }
        return ctx.calls.filter((call) => call.kind === 'fillRect');
    };
    const rectangles = draw();
    const seamX = 6 * TILE;
    const palette = new Set(world._biomeEcotonePalette('tropics', 'desert'));
    check('biome ecotone preserves both neighboring material identities',
        new Set(rectangles.filter((call) => palette.has(call.style)).map((call) => call.style)).size === 4);
    check('biome ecotone reaches materially into both sides of the join',
        rectangles.some((call) => call.x <= seamX - 7)
        && rectangles.some((call) => call.x >= seamX + 7));
    check('biome ecotone punctuation stays compact at gameplay scale',
        rectangles.every((call) => call.w <= 8 && call.h <= 8));
    check('biome ecotone never paints a source-cell-height transition slab',
        rectangles.every((call) => call.h < TILE));
    check('biome ecotone geometry is deterministic',
        JSON.stringify(draw()) === JSON.stringify(rectangles));

    const anchors = [];
    for (let worldAlong = 0; worldAlong < 1600; worldAlong++) {
        if (world._isBoundaryClusterAnchor(worldAlong, 6, 4211)) anchors.push(worldAlong);
    }
    const gaps = anchors.slice(1).map((value, index) => value - anchors[index]);
    check('ecotone punctuation has multi-cell breathing room',
        gaps.length > 4 && Math.min(...gaps) >= 28, `gaps=${gaps.slice(0, 12).join(',')}`);
    check('ecotone punctuation does not repeat at one fixed interval',
        new Set(gaps).size >= 4, `unique gaps=${new Set(gaps).size}`);
}

// A one-axis contact is a straight material boundary, not a corner. It must
// not receive a repeated quarter-circle per tile: the continuous edge profile
// owns straight seams, while corner lobes are reserved for true turns.
{
    const world = makeMicroWorld(6, 3);
    world.map[1][1] = 4;
    world.map[1][2] = 4;
    const ctx = new RecordingContext();
    world._drawLandCornerTransition(ctx, 2, 2, 3, 'driftmere', world.noise[2][2]);
    const cornerColor = world._terrainPalette('driftmere', 4);
    const cornerRects = ctx.calls.filter((call) => call.kind === 'fillRect' && call.style === cornerColor);
    check('straight one-axis material seam does not receive a repeated corner lobe',
        cornerRects.length === 0, `corner rectangles=${cornerRects.length}`);
}

// A straight shoreline owns one continuous profile; diagonal water belonging
// to that same edge must not add two periodic triangular teeth per tile.
{
    const world = makeMicroWorld(6, 3);
    for (let col = 0; col < world.cols; col++) world.map[1][col] = 0;
    world._drawShoreProfile = () => {};
    world._drawCoastShelfAccent = () => {};
    const ctx = new RecordingContext();
    world._drawFoam(ctx, 2 * TILE, 2 * TILE, 2, 2, 2.5, 'driftmere');
    check('straight shore skips redundant one-cardinal corner wedges',
        ctx.calls.filter((call) => call.kind === 'fillRect').length === 0);
}

// Road shoulders pull neighboring terrain into the route, while directional
// wear stays in short phrases and never exposes a full-cell grid rail.
{
    const world = makeMicroWorld(6, 3);
    world.map[1][2] = 5;
    world.map[2][2] = 5;
    world.map[3][2] = 5;
    const ctx = new RecordingContext();
    world._drawPathContour(ctx, 2, 2, world.noise[2][2], 'driftmere');
    const rectangles = ctx.calls.filter((call) => call.kind === 'fillRect');
    check('path shoulder uses a continuous organic land intrusion',
        rectangles.filter((call) => call.style === '#5daa73').length >= TILE * 2);
    check('connected path wear stays below the ruler-line threshold',
        rectangles.every((call) => !(call.w === 1 && call.h > 6)
            && !(call.h === 1 && call.w > 8)));
    check('connected path still carries multiple directional wear phrases',
        rectangles.filter((call) => call.w === 1 && call.h >= 4 && call.h <= 6).length >= 2);
}

// Lagoon traversal needs a centered, connected material footprint beneath
// actors; decorative leaves may meander, but the actual walkable route must
// never read as unsupported open water.
{
    const world = makeMicroWorld(6, 0);
    world.map[2][1] = 5;
    world.map[2][2] = 5;
    world.map[2][3] = 5;
    const ctx = new RecordingContext();
    world._drawLilyPadTile(ctx, 2 * TILE, 2 * TILE, world.noise[2][2], 2.25);
    const footing = ctx.calls.filter((call) => call.kind === 'fillRect'
        && call.style === '#347d66');
    check('lagoon route draws a centered solid footing',
        footing.some((call) => call.w >= 8 && call.h >= 7));
    check('lagoon footing connects through the full traversable cell',
        footing.some((call) => call.x === 2 * TILE && call.w === TILE));
}

// Hero landmarks own world-generation contracts, not only draw-time contact
// shadows. Every precinct has a two-level material hierarchy, a dry approach,
// and a native-pixel motif with deterministic geometry.
{
    const assets = {
        environmentProps: new Proxy({}, { get: () => ({ width: 48, height: 64 }) }),
        aiDecorProps: {},
    };
    const motifSignatures = [];
    for (const [realmId, sites] of Object.entries(AUTHORED_SITE_CONTRACTS)) {
        const world = new World(assets, realmId);
        const topologyBefore = JSON.stringify(world.map);
        world._applyAuthoredSitePrecincts(world.map);
        check(`${realmId} site authoring preserves terrain elevation topology`,
            JSON.stringify(world.map) === topologyBefore);
        for (const site of sites) {
            const [cx, cy] = site.center;
            const p = site.precinct;
            check(`${site.id} center remains on inherited dry terrain`,
                world.tileAt(cx, cy) >= 2 && world.tileAt(cx, cy) <= 5,
                `tile=${world.tileAt(cx, cy)}`);
            check(`${site.id} explicitly inherits terrain elevation`,
                p.elevationPolicy === 'inherit' && typeof p.material === 'string');

            const precinctTiles = new Set();
            for (let row = Math.floor(cy - p.ry); row <= Math.ceil(cy + p.ry); row++) {
                for (let col = Math.floor(cx - p.rx); col <= Math.ceil(cx + p.rx); col++) {
                    const dx = (col + 0.5 - cx) / p.rx;
                    const dy = (row + 0.5 - cy) / p.ry;
                    if (dx * dx + dy * dy <= 1) precinctTiles.add(world.tileAt(col, row));
                }
            }
            check(`${site.id} precinct sits over authored dry map material`,
                [...precinctTiles].some((tile) => tile >= 2 && tile <= 5),
                `tiles=${[...precinctTiles].join(',')}`);

            const approachTiles = [];
            for (let step = 0; step <= 8; step++) {
                const t = step / 8;
                const col = Math.round(site.approach.from[0]
                    + (site.approach.to[0] - site.approach.from[0]) * t);
                const row = Math.round(site.approach.from[1]
                    + (site.approach.to[1] - site.approach.from[1]) * t);
                approachTiles.push(world.tileAt(col, row));
            }
            check(`${site.id} approach is a deliberate dry material lane`,
                approachTiles.every((tile) => tile >= 2 && tile <= 5)
                    && typeof site.approach.material === 'string',
                `tiles=${approachTiles.join(',')}`);

            const draw = () => {
                const ctx = new RecordingContext();
                const previous = world._getAuthoredSiteContracts;
                world._getAuthoredSiteContracts = () => [site];
                world._drawAuthoredSitePrecincts(
                    ctx,
                    Math.floor(cx - p.rx - 2), Math.floor(cy - p.ry - 2),
                    Math.ceil(cx + p.rx + 2), Math.ceil(cy + p.ry + 2),
                    2.25,
                );
                world._getAuthoredSiteContracts = previous;
                return ctx.calls.filter((call) => call.kind === 'fillRect');
            };
            const rectangles = draw();
            check(`${site.id} floor motif is substantial but pixel-native`,
                rectangles.length >= 20
                    && rectangles.every((call) => [call.x, call.y, call.w, call.h].every(Number.isInteger))
                    && rectangles.every((call) => call.w > 0 && call.h > 0 && call.h <= 4),
                `rectangles=${rectangles.length}`);
            check(`${site.id} floor motif geometry is deterministic`,
                JSON.stringify(draw()) === JSON.stringify(rectangles));
            motifSignatures.push(`${site.motif}:${JSON.stringify(rectangles.map((call) => [
                call.x - cx * TILE, call.y - cy * TILE, call.w, call.h,
            ]))}`);
        }
    }
    check('authored sites do not reuse one palette-swapped floor stamp',
        new Set(motifSignatures).size === motifSignatures.length);
}

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
