// Placement validation for all three realms (js/world.js). Run: node scripts/sim/placement-test.mjs
//
// Permanent guard for the user-reported bug class "props covering paths /
// objects floating in the ocean / unreachable interactables". World gen is
// deterministic, so these are real assertions, not snapshots.
//
// Tile legend (see World._buildDriftmereMap): 0 deep water, 1 shallow water,
// 2 sand, 3 grass, 4 highland, 5 path, 6-8 solid (cliff/wall/structure).
import { World } from '../../js/world.js';
import { TILE } from '../../js/constants.js';

let passed = 0, failed = 0;
function check(name, cond, detail = '') {
    if (cond) passed++;
    else { failed++; console.error(`  FAIL: ${name}${detail ? ' — ' + detail : ''}`); }
}

// Stub assets so _buildDecorProps runs headless: every prop key resolves to a
// plausible image-shaped object. Sizes don't matter for tile checks (we test
// the anchor/base tile, not the footprint).
const fakeImg = { width: 48, height: 64 };
const stubAssets = {
    environmentProps: new Proxy({}, { get: () => fakeImg }),
    aiDecorProps: Array.from({ length: 25 }, () => ({ width: 32, height: 40 })),
};

const LAND = new Set([2, 3, 4, 5]);
const WATER = new Set([0, 1]);

function tileOf(world, x, y) {
    return world.tileAt(Math.floor(x / TILE), Math.floor(y / TILE));
}

function onOrAdjacentLand(world, x, y) {
    const c = Math.floor(x / TILE), r = Math.floor(y / TILE);
    for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
            if (LAND.has(world.tileAt(c + dc, r + dr))) return true;
        }
    }
    return false;
}

// Reachable region from the player spawn. Walk on land (2-5); the rowboat
// crosses water (0-1); only 6-8 (solid) are impassable. This is deliberately
// lenient — it catches "sealed inside a wall / off the map", not soft gating.
function reachableSet(world) {
    const seen = new Set();
    const sc = Math.floor(world.playerSpawn.x / TILE);
    const sr = Math.floor(world.playerSpawn.y / TILE);
    const queue = [[sc, sr]];
    seen.add(sc + ',' + sr);
    while (queue.length) {
        const [c, r] = queue.pop();
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nc = c + dc, nr = r + dr;
            if (nc < 0 || nr < 0 || nc >= world.cols || nr >= world.rows) continue;
            const key = nc + ',' + nr;
            if (seen.has(key)) continue;
            const t = world.tileAt(nc, nr);
            if (t >= 6) continue;
            seen.add(key);
            queue.push([nc, nr]);
        }
    }
    return seen;
}

function isReachable(world, region, x, y) {
    const c = Math.floor(x / TILE), r = Math.floor(y / TILE);
    for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
            if (region.has((c + dc) + ',' + (r + dr))) return true;
        }
    }
    return false;
}

function validateRealm(realmId) {
    const world = new World(stubAssets, realmId);
    const region = reachableSet(world);
    const label = `[${realmId}]`;

    // player spawn + arrivals stand on real land
    check(`${label} player spawn on land`, LAND.has(tileOf(world, world.playerSpawn.x, world.playerSpawn.y)),
        `tile=${tileOf(world, world.playerSpawn.x, world.playerSpawn.y)}`);
    for (const [key, pt] of Object.entries(world.arrivalPoints || {})) {
        check(`${label} arrival '${key}' on land`, LAND.has(tileOf(world, pt.x, pt.y)),
            `(${pt.x},${pt.y}) tile=${tileOf(world, pt.x, pt.y)}`);
    }

    // NPCs: on/adjacent to land, reachable, and never wedged into the spawn
    for (const npc of world.npcSpawns || []) {
        check(`${label} npc '${npc.id}' on/adjacent land`, onOrAdjacentLand(world, npc.x, npc.y),
            `(${npc.x},${npc.y}) tile=${tileOf(world, npc.x, npc.y)}`);
        check(`${label} npc '${npc.id}' reachable`, isReachable(world, region, npc.x, npc.y), `(${npc.x},${npc.y})`);
        const d = Math.hypot(npc.x - world.playerSpawn.x, npc.y - world.playerSpawn.y);
        check(`${label} npc '${npc.id}' clear of spawn`, d >= 24, `${Math.round(d)}px from player spawn`);
    }

    // interactables: lore stones, shrines, fonts, forges, listening tiles, crystals
    const groups = {
        loreStone: world.loreStoneSpawns,
        shrine: world.shrineSpawns,
        aetherFont: world.aetherFontSpawns,
        mnemoforge: world.mnemoforgeSpawns,
        listeningTile: world.listeningTileSpawns,
        crystal: world.crystalSpawns,
    };
    for (const [kind, list] of Object.entries(groups)) {
        for (const e of list || []) {
            const id = e.id || e.kind || `${Math.round(e.x)},${Math.round(e.y)}`;
            check(`${label} ${kind} '${id}' on/adjacent land`, onOrAdjacentLand(world, e.x, e.y),
                `(${e.x},${e.y}) tile=${tileOf(world, e.x, e.y)}`);
            check(`${label} ${kind} '${id}' reachable`, isReachable(world, region, e.x, e.y), `(${e.x},${e.y})`);
        }
    }

    // portals + pillars: must be reachable (critical path)
    for (const p of world.portalDefs || []) {
        check(`${label} portal '${p.id}' reachable`, isReachable(world, region, p.x, p.y), `(${p.x},${p.y})`);
    }
    for (const p of world.pillarSpawns || []) {
        const id = p.id || `${p.x},${p.y}`;
        check(`${label} pillar '${id}' reachable`, isReachable(world, region, p.x, p.y), `(${p.x},${p.y})`);
    }

    // enemy spawns on walkable land (enemies have no boat)
    for (const e of [...(world.fixedEnemySpawns || []), ...(world.enemySpawnNodes || [])]) {
        const id = e.id || e.type || `${Math.round(e.x)},${Math.round(e.y)}`;
        check(`${label} enemy spawn '${id}' on/adjacent land`, onOrAdjacentLand(world, e.x, e.y),
            `(${e.x},${e.y}) tile=${tileOf(world, e.x, e.y)}`);
    }

    // decor props: base must sit on/adjacent land unless aquatic by design
    for (const prop of world.decorProps || []) {
        if (/reeds|lily|tropicsVines/i.test(prop.key)) continue; // aquatic/overhang by design
        check(`${label} prop '${prop.key}' base on/adjacent land`, onOrAdjacentLand(world, prop.baseX, prop.baseY),
            `base=(${prop.baseX},${prop.baseY}) tile=${tileOf(world, prop.baseX, prop.baseY)}`);
    }

    // blocking props must not sit ON a path tile (cover the road = user report)
    for (const prop of world.decorProps || []) {
        if (!prop.blocking) continue;
        check(`${label} blocking prop '${prop.key}' not on a path tile`,
            tileOf(world, prop.baseX, prop.baseY) !== 5,
            `base=(${prop.baseX},${prop.baseY})`);
    }

    return world;
}

const drift = validateRealm('driftmere');
validateRealm('frontier');
validateRealm('submerged');

// Driftmere boat: must exist and float on water
check('[driftmere] boatSpawn exists', !!drift.boatSpawn, 'boatSpawn is null — offshore isles unreachable');
if (drift.boatSpawn) {
    check('[driftmere] boatSpawn on water', WATER.has(tileOf(drift, drift.boatSpawn.x, drift.boatSpawn.y)),
        `(${drift.boatSpawn.x},${drift.boatSpawn.y}) tile=${tileOf(drift, drift.boatSpawn.x, drift.boatSpawn.y)}`);
}
check('[driftmere] elara on land', LAND.has(tileOf(drift, drift.elaraSpawn.x, drift.elaraSpawn.y)));
check('[driftmere] tombstone on land', LAND.has(tileOf(drift, drift.tombstoneSpawn.x, drift.tombstoneSpawn.y)));
const elaraDist = Math.hypot(drift.elaraSpawn.x - drift.playerSpawn.x, drift.elaraSpawn.y - drift.playerSpawn.y);
check('[driftmere] elara clear of player spawn', elaraDist >= 48, `${Math.round(elaraDist)}px`);

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
