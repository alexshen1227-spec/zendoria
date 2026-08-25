// Focused topology/presentation regressions for the authored Submerged Ruins.
// Run: node scripts/sim/submerged-map-test.mjs
import { World } from '../../js/world.js';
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

const stubAssets = {
    environmentProps: new Proxy({}, {
        get: (_target, key) => key === 'tidelightOrrery'
            ? { width: 112, height: 92 }
            : { width: 48, height: 64 },
    }),
    aiDecorProps: {},
};
const world = new World(stubAssets, 'submerged');
const walkable = (tile) => tile >= 2 && tile <= 5;

// Flood real six-pixel entity probes through the map, including authored prop
// and structure colliders. This catches a visually open but physically sealed
// arch, pillar pair, or hero-prop footprint.
function reachableOpenTiles() {
    const startCol = Math.floor(world.playerSpawn.x / TILE);
    const startRow = Math.floor(world.playerSpawn.y / TILE);
    const open = (col, row) => (
        col >= 0 && row >= 0 && col < world.cols && row < world.rows
        && walkable(world.tileAt(col, row))
        && !world.collidesStatic(col * TILE + 5, row * TILE + 5, 6, 6)
    );
    const seen = new Set();
    const queue = [[startCol, startRow]];
    if (open(startCol, startRow)) seen.add(`${startCol},${startRow}`);
    while (queue.length) {
        const [col, row] = queue.shift();
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nextCol = col + dc;
            const nextRow = row + dr;
            const key = `${nextCol},${nextRow}`;
            if (seen.has(key) || !open(nextCol, nextRow)) continue;
            seen.add(key);
            queue.push([nextCol, nextRow]);
        }
    }
    return seen;
}

const reachable = reachableOpenTiles();
function canInteractWith(point) {
    const col = Math.floor(point.x / TILE);
    const row = Math.floor(point.y / TILE);
    for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
            if (reachable.has(`${col + dc},${row + dr}`)) return true;
        }
    }
    return false;
}

const criticalGroups = {
    portal: world.portalDefs,
    npc: world.npcSpawns,
    postEndingNpc: world.postEndingNpcSpawns,
    lore: world.loreStoneSpawns,
    hiddenLore: world.hiddenLoreStoneSpawns,
    listeningTile: world.listeningTileSpawns,
    shrine: world.shrineSpawns,
    aetherFont: world.aetherFontSpawns,
    crystal: world.crystalSpawns,
    chest: [
        world.aetherStaffChestSpawn,
        world.voidGreatswordChestSpawn,
        world.echoShardfangChestSpawn,
    ],
    landmark: Object.values(world.landmarks),
    encounter: [
        { id: 'tidewarden', ...world.tidewardenSpawn },
        { id: 'last-hope-tombstone', ...world.tombstoneSpawn },
    ],
};
for (const [kind, points] of Object.entries(criticalGroups)) {
    for (const point of points.filter(Boolean)) {
        const id = point.id || point.label || point.name || kind;
        check(`${kind} '${id}' retains a collision-open approach`, canInteractWith(point),
            `tile=${Math.floor(point.x / TILE)},${Math.floor(point.y / TILE)}`);
    }
}

// Critical authored content remains at its established coordinates. These are
// save-independent world definitions, but moving one changes encounter and
// interaction composition just as surely as changing the map beneath it.
const fixedCoordinates = [
    ['exit portal', world.portalDefs[0], 18.5, 3.875],
    ['player arrival', world.arrivalPoints.start, 18, 5],
    ['Tidewarden', world.tidewardenSpawn, 18, 56],
    ['last-hope tombstone', world.tombstoneSpawn, 7.5, 52],
    ['Aether Staff chest', world.aetherStaffChestSpawn, 18.5, 41.875],
    ['Void Greatsword chest', world.voidGreatswordChestSpawn, 32.5, 31.875],
    ['Echo Shardfang chest', world.echoShardfangChestSpawn, 28.5, 62.875],
];
for (const [name, point, tileX, tileY] of fixedCoordinates) {
    check(`${name} keeps its authored x coordinate`, point.x === tileX * TILE,
        `actual=${point.x / TILE}, expected=${tileX}`);
    check(`${name} keeps its authored y coordinate`, point.y === tileY * TILE,
        `actual=${point.y / TILE}, expected=${tileY}`);
}

// Each major room must change width repeatedly through its depth. This guards
// against regression to the former five rectangular carve() calls.
function rowExtent(row) {
    const occupied = [];
    for (let col = 0; col < world.cols; col++) {
        if (world.tileAt(col, row) !== 7) occupied.push(col);
    }
    return occupied.length ? `${occupied[0]}:${occupied.at(-1)}` : 'closed';
}
for (const [name, firstRow, lastRow, minimumProfiles] of [
    ['Entry Hall', 2, 12, 7],
    ['Tidelight Sanctum', 14, 23, 7],
    ['Drowned Choir', 26, 36, 7],
    ['Aether Vault', 39, 47, 6],
    ['Warden Hall', 50, 64, 8],
]) {
    const profiles = new Set();
    for (let row = firstRow; row <= lastRow; row++) profiles.add(rowExtent(row));
    check(`${name} retains a distinct authored silhouette`, profiles.size >= minimumProfiles,
        `profiles=${[...profiles].join(', ')}`);
}

for (const [name, col, row, expectedOpen] of [
    ['Entry north apse crown', 17, 2, true],
    ['Entry apse chamfer', 14, 2, false],
    ['Sanctum west transept', 6, 19, true],
    ['Sanctum recessed shoulder', 6, 18, false],
    ['Choir east cantor apse', 28, 26, true],
    ['Choir broken apse gap', 23, 26, false],
    ['Vault octagon shoulder', 12, 40, true],
    ['Vault chamfer', 11, 40, false],
    ['Warden south apse', 14, 64, true],
    ['Warden apse chamfer', 13, 64, false],
]) {
    check(name, (world.tileAt(col, row) !== 7) === expectedOpen,
        `tile=${world.tileAt(col, row)}`);
}

class RecordingContext {
    constructor() {
        this.calls = [];
        this.fillStyle = '#000';
    }
    fillRect(x, y, w, h) {
        this.calls.push({ x, y, w, h, style: this.fillStyle });
    }
}

// A six-cell wall run spans more than one three-tile architectural bay; its
// draw signatures must vary instead of repeating one perimeter stamp.
const wallSignatures = [];
for (let col = 15; col <= 20; col++) {
    const ctx = new RecordingContext();
    world._drawBiomeRock(ctx, col * TILE, 38 * TILE, world._hash(col, 38), 'ruins');
    wallSignatures.push(ctx.calls.map((call) => `${call.x - col * TILE},${call.y - 38 * TILE},${call.w},${call.h},${call.style}`).join('|'));
}
check('cathedral perimeter uses multiple joined wall-bay treatments',
    new Set(wallSignatures).size >= 3, `signatures=${new Set(wallSignatures).size}`);

// Circuit strokes must follow topology: the entry spine is vertical and its
// tide ward is horizontal. This prevents a return to one horizontal stripe in
// every lit tile regardless of the authored inlay direction.
{
    const vertical = new RecordingContext();
    world._drawRuinsPath(vertical, 17 * TILE, 10 * TILE, world._hash(17, 10), 2.5);
    check('entry circuit spine draws a vertical continuation',
        vertical.calls.some((call) => call.h >= 8 && call.w <= 2));

    const horizontal = new RecordingContext();
    world._drawRuinsPath(horizontal, 10 * TILE, 8 * TILE, world._hash(10, 8), 2.5);
    check('entry tide ward draws a horizontal continuation',
        horizontal.calls.some((call) => call.w >= 8 && call.h <= 2));
}

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
