// Placement validation for all three realms (js/world.js). Run: node scripts/sim/placement-test.mjs
//
// Permanent guard for the user-reported bug class "props covering paths /
// objects floating in the ocean / unreachable interactables". World gen is
// deterministic, so these are real assertions, not snapshots.
//
// Tile legend (see World._buildDriftmereMap): 0 deep water, 1 shallow water,
// 2 sand, 3 grass, 4 highland, 5 path, 6-8 solid (cliff/wall/structure).
import { AUTHORED_SITE_CONTRACTS, TROPICS_ROUTE_WAYPOINTS, World } from '../../js/world.js';
import { TILE } from '../../js/constants.js';
import { ENEMY_CONFIGS } from '../../js/enemy.js';

let passed = 0, failed = 0;
function check(name, cond, detail = '') {
    if (cond) passed++;
    else { failed++; console.error(`  FAIL: ${name}${detail ? ' — ' + detail : ''}`); }
}

// Stub assets so _buildDecorProps runs headless. The tropical composites use
// their real post-crop dimensions because visual-route overlap depends on the
// entire drawn rectangle, not merely the anchor tile.
const fakeImg = { width: 48, height: 64 };
const environmentSizes = {
    tropicsLilyCluster: { width: 845, height: 410 },
    tropicsRuins: { width: 800, height: 554 },
    tropicsRuinWall: { width: 465, height: 471 },
    tropicsPalmGlow: { width: 390, height: 582 },
    tropicsVines: { width: 780, height: 225 },
    starfallCrystalShrine: { width: 72, height: 72 },
    driftwoodLanternArch: { width: 80, height: 62 },
    mossyTideObelisk: { width: 54, height: 72 },
    seaGlassClusterPremium: { width: 64, height: 58 },
    keeperStatuePremium: { width: 56, height: 72 },
    aethercapGrove: { width: 72, height: 64 },
    lanternCampPremium: { width: 80, height: 62 },
    windHarpSanctuary: { width: 104, height: 82 },
    moonLotusSanctuary: { width: 112, height: 96 },
    tidelightOrrery: { width: 112, height: 92 },
    sunkenMangroveRootClump: { width: 70, height: 72 },
    sunkenMoonLotusCluster: { width: 55, height: 52 },
    sunkenGlowReeds: { width: 49, height: 64 },
    sunkenColumnFragment: { width: 61, height: 60 },
    sunkenDriftwoodLanternPost: { width: 47, height: 68 },
    sunkenAethercapMushrooms: { width: 46, height: 58 },
    sunkenMossySteppingStone: { width: 42, height: 34 },
    sunkenWaterStarFlowers: { width: 44, height: 46 },
    sunkenBrokenCompassPlinth: { width: 56, height: 60 },
    sunkenCoralGateFragment: { width: 64, height: 66 },
    sunkenHangingVineClump: { width: 60, height: 66 },
    sunkenRelicUrn: { width: 56, height: 51 },
};
const stubAssets = {
    environmentProps: new Proxy({}, { get: (_target, key) => environmentSizes[key] || fakeImg }),
    // Production switched to semantic AI-decor keys. A Proxy ensures every
    // named placement is still constructed and validated by this test.
    aiDecorProps: new Proxy({}, { get: () => ({ width: 32, height: 40 }) }),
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

function rectEntirelyOnLand(world, x, y, w, h) {
    const c0 = Math.floor(x / TILE);
    const r0 = Math.floor(y / TILE);
    const c1 = Math.floor((x + w - 1) / TILE);
    const r1 = Math.floor((y + h - 1) / TILE);
    for (let row = r0; row <= r1; row++) {
        for (let col = c0; col <= c1; col++) {
            if (!LAND.has(world.tileAt(col, row))) return false;
        }
    }
    return true;
}

// Realms with a rowboat can cross water (0,1); without one, only walkable
// tiles (2-5) connect. Driftmere has the boat; frontier + submerged do NOT,
// so an entity reachable only across open water there is a real soft-lock.
const HAS_BOAT = new Set(['driftmere']);

// Reachable region from the player spawn via real movement rules. SOLID set
// (0,1,6,7,8) blocks walking; in boat realms water (0,1) is also traversable.
function reachableSet(world) {
    const boat = HAS_BOAT.has(world.realmId);
    const passable = (t) => boat ? (t < 6) : LAND.has(t);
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
            if (!passable(world.tileAt(nc, nr))) continue;
            seen.add(key);
            queue.push([nc, nr]);
        }
    }
    return seen;
}

// Reachable AND standable: at least one of the 3x3 around the point is in the
// reachable region AND is a walkable tile (so a stone on a solid shallow-water
// tile next to reachable land still FAILS — you can't stand on it to read it).
function isReachable(world, region, x, y) {
    const c = Math.floor(x / TILE), r = Math.floor(y / TILE);
    for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
            const key = (c + dc) + ',' + (r + dr);
            if (region.has(key) && LAND.has(world.tileAt(c + dc, r + dr))) return true;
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

    // Enemy spawns must resolve their FULL collision footprint onto dry,
    // non-blocked ground. The former adjacency-only check approved a seed in
    // water whenever one neighbouring tile happened to be land.
    const enemySeeds = [...(world.fixedEnemySpawns || []), ...(world.enemySpawnNodes || [])];
    for (const e of enemySeeds) {
        const id = e.id || e.type || `${Math.round(e.x)},${Math.round(e.y)}`;
        const config = ENEMY_CONFIGS[e.kind] || ENEMY_CONFIGS.blightworm;
        const hb = config.hitbox;
        const search = config.spawnSearch;
        const resolved = world.findOpenEntityPosition(
            e.x, e.y, hb.x, hb.y, hb.w, hb.h, search.maxRadius, search.step,
        );
        const rx = resolved.x + hb.x;
        const ry = resolved.y + hb.y;
        check(`${label} enemy spawn '${id}' resolves without terrain/prop collision`,
            !world.collidesStatic(rx, ry, hb.w, hb.h),
            `seed=(${e.x},${e.y}) resolved=(${resolved.x},${resolved.y})`);
        check(`${label} enemy spawn '${id}' full hitbox is on dry land`,
            rectEntirelyOnLand(world, rx, ry, hb.w, hb.h),
            `resolved hitbox=(${rx},${ry},${hb.w},${hb.h})`);
    }

    // Adversarial legacy-save seeds from open water exercise the resolver's
    // exhaustive fallback. Every enemy kind used in this realm must still end
    // on dry land; this permanently guards the reported "monsters in sea" bug.
    const waterSeeds = [];
    const stride = Math.max(1, Math.floor((world.cols * world.rows) / 13));
    for (let flat = 0; flat < world.cols * world.rows && waterSeeds.length < 6; flat += stride) {
        const col = flat % world.cols;
        const row = Math.floor(flat / world.cols);
        if (WATER.has(world.tileAt(col, row))) {
            waterSeeds.push({ x: col * TILE + 1, y: row * TILE + 1 });
        }
    }
    const realmKinds = [...new Set(enemySeeds.map((e) => e.kind))];
    for (const kind of realmKinds) {
        const config = ENEMY_CONFIGS[kind] || ENEMY_CONFIGS.blightworm;
        const hb = config.hitbox;
        const search = config.spawnSearch;
        for (const seed of waterSeeds) {
            const resolved = world.findOpenEntityPosition(
                seed.x, seed.y, hb.x, hb.y, hb.w, hb.h, search.maxRadius, search.step,
            );
            const rx = resolved.x + hb.x;
            const ry = resolved.y + hb.y;
            check(`${label} '${kind}' legacy water seed relocates to dry open ground`,
                !world.collidesStatic(rx, ry, hb.w, hb.h)
                    && rectEntirelyOnLand(world, rx, ry, hb.w, hb.h),
                `seed=(${seed.x},${seed.y}) resolved=(${resolved.x},${resolved.y})`);
        }
    }

    // decor props: base must sit on/adjacent land unless aquatic by design
    for (const prop of world.decorProps || []) {
        if (prop.aquatic) continue;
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
        check(`${label} blocking prop '${prop.key}' footprint is fully on dry land`,
            rectEntirelyOnLand(
                world,
                prop.baseX - prop.footprintW / 2,
                prop.baseY - prop.footprintH,
                prop.footprintW,
                prop.footprintH,
            ),
            `base=(${prop.baseX},${prop.baseY}) footprint=${prop.footprintW}x${prop.footprintH}`);
        const colliderW = prop.colliderW ?? Math.max(6, Math.min(prop.footprintW, 12));
        const colliderH = prop.colliderH ?? 4;
        const expectedCollider = {
            x: Math.round(prop.baseX - colliderW / 2),
            y: Math.round(prop.baseY - colliderH),
            w: colliderW,
            h: colliderH,
        };
        check(`${label} blocking prop '${prop.key}' registers its full intended collider`,
            world.propColliders.some((collider) =>
                collider.x === expectedCollider.x && collider.y === expectedCollider.y
                && collider.w === expectedCollider.w && collider.h === expectedCollider.h),
            `expected=${JSON.stringify(expectedCollider)}`);
        for (const fraction of [0.08, 0.5, 0.92]) {
            const probeX = expectedCollider.x + expectedCollider.w * fraction;
            const probeY = expectedCollider.y + expectedCollider.h / 2;
            check(`${label} blocking prop '${prop.key}' collider covers ${Math.round(fraction * 100)}% width`,
                world.collidesStatic(probeX - 1, probeY - 1, 2, 2),
                `probe=(${Math.round(probeX)},${Math.round(probeY)}) collider=${JSON.stringify(expectedCollider)}`);
        }
    }

    // Hero art must stay anchored to the authored precinct that supplies its
    // dais and approach. Sample the full lane with an actor-sized footprint:
    // visual staging is not allowed to hide a blocker in the negative space.
    for (const site of AUTHORED_SITE_CONTRACTS[realmId] || []) {
        const [centerCol, centerRow] = site.center;
        const hero = (world.decorProps || []).find((prop) => prop.key === site.propKey);
        check(`${label} site '${site.id}' has its contracted hero prop`, !!hero);
        if (hero) {
            check(`${label} site '${site.id}' hero is anchored to its precinct`,
                hero.baseX === centerCol * TILE + 8 && hero.baseY === centerRow * TILE + 14,
                `base=(${hero.baseX},${hero.baseY}) center=${site.center.join(',')}`);
        }
        check(`${label} site '${site.id}' load-bearing center inherits dry terrain`,
            site.precinct.elevationPolicy === 'inherit'
                && LAND.has(world.tileAt(centerCol, centerRow)));

        const lane = [];
        for (let step = 0; step <= 8; step++) {
            const t = step / 8;
            const x = (site.approach.from[0]
                + (site.approach.to[0] - site.approach.from[0]) * t) * TILE + TILE / 2;
            const y = (site.approach.from[1]
                + (site.approach.to[1] - site.approach.from[1]) * t) * TILE + TILE / 2;
            lane.push({ x, y, tile: tileOf(world, x, y) });
        }
        check(`${label} site '${site.id}' approach remains dry`,
            lane.every((point) => LAND.has(point.tile)),
            `tiles=${lane.map((point) => point.tile).join(',')}`);
        check(`${label} site '${site.id}' approach preserves actor-scale negative space`,
            lane.every((point) => !world.collidesStatic(point.x - 3, point.y - 3, 6, 6)),
            `blocked=${lane.filter((point) => world.collidesStatic(point.x - 3, point.y - 3, 6, 6)).length}`);
    }

    if (realmId === 'frontier') {
        // Sample the whole authored route, not only its seven waypoints. No
        // large ruin/lily composite may visually cover a required step.
        const routeSamples = [];
        for (let i = 1; i < TROPICS_ROUTE_WAYPOINTS.length; i++) {
            const [x0, y0] = TROPICS_ROUTE_WAYPOINTS[i - 1];
            const [x1, y1] = TROPICS_ROUTE_WAYPOINTS[i];
            const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 4);
            for (let step = 0; step <= steps; step++) {
                const t = step / steps;
                routeSamples.push({
                    x: (x0 + (x1 - x0) * t) * TILE + TILE / 2,
                    y: (y0 + (y1 - y0) * t) * TILE + TILE / 2,
                });
            }
        }
        const largeTropicsProps = (world.decorProps || []).filter((prop) =>
            /tropicsRuins|tropicsRuinWall|tropicsLilyCluster/.test(prop.key));
        for (const prop of largeTropicsProps) {
            const covered = routeSamples.filter((point) =>
                point.x >= prop.x && point.x <= prop.x + prop.w
                && point.y >= prop.y && point.y <= prop.y + prop.h);
            check(`${label} '${prop.key}' does not visually cover the lily route`,
                covered.length === 0,
                `draw=(${prop.x},${prop.y},${prop.w},${prop.h}) coveredSamples=${covered.length}`);
        }
        // Diagonal route lines intentionally cross water between stepping
        // pads, so collision is checked at the authored pad tiles themselves.
        // This catches a blocking prop placed on the route without falsely
        // treating the water gaps as walkable ground.
        const routePadTiles = [];
        for (let row = 55; row <= 77; row++) {
            for (let col = 60; col <= 78; col++) {
                if (world.tileAt(col, row) !== 5) continue;
                const nearRoute = routeSamples.some((point) =>
                    Math.hypot(point.x - (col * TILE + TILE / 2), point.y - (row * TILE + TILE / 2)) <= TILE * 1.45);
                if (nearRoute) routePadTiles.push({ col, row });
            }
        }
        for (const { col, row } of routePadTiles) {
            const x = col * TILE + TILE / 2;
            const y = row * TILE + TILE / 2;
            check(`${label} lily route pad ${col},${row} remains physically open`,
                !world.collidesStatic(x - 4, y - 4, 8, 8),
                `center=(${x},${y})`);
        }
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
