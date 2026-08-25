import { PixelFont } from './pixelText.js?v=20260525-r11-followup';
import { loadImage, SpriteSheet } from './sprite.js?v=20260525-r11-followup';
import { ENEMY_CONFIGS } from './enemy.js?v=20260824-visual-r25';
import {
    normalizeWorldSprite,
    RUNTIME_WORLD_ART_CONTRACT,
} from './pixelArtNormalize.js?v=20260824-visual-r25';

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
    starfallCrystalShrine: 'assets/sprites/premium/runtime/starfall_crystal_shrine.png',
    driftwoodLanternArch: 'assets/sprites/premium/runtime/driftwood_lantern_arch.png',
    mossyTideObelisk: 'assets/sprites/premium/runtime/mossy_tide_obelisk.png',
    seaStoneGazebo: 'assets/sprites/premium/runtime/sea_stone_gazebo.png',
    seaGlassClusterPremium: 'assets/sprites/premium/runtime/sea_glass_cluster.png',
    lanternWaystonePremium: 'assets/sprites/premium/runtime/lantern_waystone.png',
    crescentTidepoolShrine: 'assets/sprites/premium/runtime/crescent_tidepool_shrine.png',
    tidebreakFisherRack: 'assets/sprites/premium/runtime/tidebreak_fisher_rack.png',
    keeperStatuePremium: 'assets/sprites/premium/runtime/keeper_statue.png',
    aethercapGrove: 'assets/sprites/premium/runtime/aethercap_grove.png',
    lanternCampPremium: 'assets/sprites/premium/runtime/lantern_camp.png',
    coralTideGatePremium: 'assets/sprites/premium/runtime/coral_tide_gate.png',
    windHarpSanctuary: 'assets/sprites/premium/runtime/wind_harp_sanctuary.png',
    moonLotusSanctuary: 'assets/sprites/premium/runtime/moon_lotus_sanctuary.png',
    tidelightOrrery: 'assets/sprites/premium/runtime/tidelight_orrery.png',
    sunkenMangroveRootClump: 'assets/sprites/premium/runtime/sunken_mangrove_root_clump.png',
    sunkenMoonLotusCluster: 'assets/sprites/premium/runtime/sunken_moon_lotus_cluster.png',
    sunkenGlowReeds: 'assets/sprites/premium/runtime/sunken_glow_reeds.png',
    sunkenColumnFragment: 'assets/sprites/premium/runtime/sunken_column_fragment.png',
    sunkenDriftwoodLanternPost: 'assets/sprites/premium/runtime/sunken_driftwood_lantern_post.png',
    sunkenAethercapMushrooms: 'assets/sprites/premium/runtime/sunken_aethercap_mushrooms.png',
    sunkenMossySteppingStone: 'assets/sprites/premium/runtime/sunken_mossy_stepping_stone.png',
    sunkenWaterStarFlowers: 'assets/sprites/premium/runtime/sunken_water_star_flowers.png',
    sunkenBrokenCompassPlinth: 'assets/sprites/premium/runtime/sunken_broken_compass_plinth.png',
    sunkenCoralGateFragment: 'assets/sprites/premium/runtime/sunken_coral_gate_fragment.png',
    sunkenHangingVineClump: 'assets/sprites/premium/runtime/sunken_hanging_vine_clump.png',
    sunkenRelicUrn: 'assets/sprites/premium/runtime/sunken_relic_urn.png',
    driftmereRopeFence: 'assets/sprites/premium/runtime/driftmere_rope_fence.png',
    driftmereWildflowerVerge: 'assets/sprites/premium/runtime/driftmere_wildflower_verge.png',
    driftmereSeaglassWaylamp: 'assets/sprites/premium/runtime/driftmere_seaglass_waylamp.png',
    driftmereRainPuddle: 'assets/sprites/premium/runtime/driftmere_rain_puddle.png',
    driftmereFisherCrates: 'assets/sprites/premium/runtime/driftmere_fisher_crates.png',
    driftmereDriftwoodShells: 'assets/sprites/premium/runtime/driftmere_driftwood_shells.png',
    driftmereStarMarker: 'assets/sprites/premium/runtime/driftmere_star_marker.png',
    driftmereMeadowTufts: 'assets/sprites/premium/runtime/driftmere_meadow_tufts.png',
    driftmereSkiffRibs: 'assets/sprites/premium/runtime/driftmere_skiff_ribs.png',
    driftmereMemorialStake: 'assets/sprites/premium/runtime/driftmere_memorial_stake.png',
    driftmereRopeBaitPot: 'assets/sprites/premium/runtime/driftmere_rope_bait_pot.png',
    driftmereStoneEdging: 'assets/sprites/premium/runtime/driftmere_stone_edging.png',
    frontierDrygrass: 'assets/sprites/premium/runtime/frontier_drygrass.png',
    frontierSevenSpokeCairn: 'assets/sprites/premium/runtime/frontier_seven_spoke_cairn.png',
    frontierWindsockMast: 'assets/sprites/premium/runtime/frontier_windsock_mast.png',
    frontierRibFence: 'assets/sprites/premium/runtime/frontier_rib_fence.png',
    frontierEmberglass: 'assets/sprites/premium/runtime/frontier_emberglass.png',
    frontierSaltstoneSlabs: 'assets/sprites/premium/runtime/frontier_saltstone_slabs.png',
    frontierTravelPack: 'assets/sprites/premium/runtime/frontier_travel_pack.png',
    frontierThornbrush: 'assets/sprites/premium/runtime/frontier_thornbrush.png',
    frontierAstrolabeFragment: 'assets/sprites/premium/runtime/frontier_astrolabe_fragment.png',
    frontierRockShelf: 'assets/sprites/premium/runtime/frontier_rock_shelf.png',
    frontierShadePennant: 'assets/sprites/premium/runtime/frontier_shade_pennant.png',
    frontierChimeTubes: 'assets/sprites/premium/runtime/frontier_chime_tubes.png',
};

// Source-to-runtime density bridge for inherited cutouts. The world keeps
// legacy placement scales for backwards-compatible map geometry, so large
// source renders are block-authored here at the reciprocal unit: after their
// runtime draw scale, one material texel and one ink contour both occupy one
// native 384x216 canvas pixel.
const LEGACY_PROP_PRESENTATION_SCALE = Object.freeze({
    pineTall: 0.72, oakLarge: 0.68, pineMid: 0.72, goldTree: 0.72,
    birch: 0.78, pineSlim: 0.74, lanternTree: 0.72, snowPineTall: 0.72,
    autumnOak: 0.70, autumnMaple: 0.70, snowPineMid: 0.72,
    deadTree: 0.76, snowPineSlim: 0.74, crystalCluster: 0.72,
    reeds: 0.86, roundBush: 0.78, berryBush: 0.78, flowerBush: 0.78,
    blueBush: 0.80, glowBush: 0.80,
    canyonMesa: 0.18, canyonCave: 0.18,
    saltCrystalCluster: 0.13, saltCrystalTall: 0.14, saltCrystalSpire: 0.12,
    // The three lagoon composites retain a source crop-boundary component;
    // quantize/palette-normalize them, but do not magnify that hairline into
    // a runtime block. Clean vines/palms still use reciprocal density.
    tropicsVines: 0.17, tropicsLilyCluster: 1, tropicsRuins: 1,
    tropicsRuinWall: 1, tropicsPalmGlow: 0.14,
    carnivalTent: 1, listeningTileGlyph: 1,
});

// Ambient NPCs share one deliberately small, code-native pixel vocabulary.
// These role specs vary readable silhouettes and equipment instead of tinting
// the same pale source figure. Named/generated NPC IDs use the same grammar,
// so a source portrait can never leak a matte, soft alpha, or mismatched scale
// into the world sprite or runtime dialogue portrait.
const NPC_VARIANT_CONFIGS = {
    'drift-scout': { outfit: 'tide', skin: 'warm', hair: 'ink', hairStyle: 'short', hat: 'cap', accessory: 'compass' },
    'tide-medic': { outfit: 'tide', skin: 'deep', hair: 'umber', hairStyle: 'braid', accessory: 'medic' },
    'ember-guide': { outfit: 'ember', skin: 'warm', hair: 'auburn', hairStyle: 'spiky', accessory: 'torch' },
    'salt-scribe': { outfit: 'salt', skin: 'cool', hair: 'silver', hairStyle: 'long', accessory: 'scroll' },
    'glow-warden': { outfit: 'moss', skin: 'deep', hair: 'ink', hairStyle: 'bob', accessory: 'starStaff' },
    'lantern-keeper': { outfit: 'lantern', skin: 'warm', hair: 'umber', hairStyle: 'short', hat: 'hood', accessory: 'lantern' },
    'dusk-guard': { outfit: 'storm', skin: 'deep', hair: 'ink', hairStyle: 'short', hat: 'helm', accessory: 'spear', build: 'broad' },
    'road-smith': { outfit: 'ember', skin: 'deep', hair: 'umber', hairStyle: 'short', accessory: 'hammer', build: 'broad' },
    'moss-fisher': { outfit: 'moss', skin: 'warm', hair: 'auburn', hairStyle: 'short', hat: 'cap', accessory: 'basket' },
    'salt-quartermaster': { outfit: 'salt', skin: 'cool', hair: 'silver', hairStyle: 'bob', accessory: 'tablet', build: 'broad' },
};

const GENERATED_NPC_SPECS = {
    'mira-tide-medic': { outfit: 'tide', skin: 'deep', hair: 'umber', hairStyle: 'braid', accessory: 'medic' },
    'cadrin-lantern-keeper': { outfit: 'lantern', skin: 'warm', hair: 'silver', hairStyle: 'short', hat: 'hood', accessory: 'lantern' },
    'nyra-wayfinder': { outfit: 'storm', skin: 'deep', hair: 'ink', hairStyle: 'spiky', hat: 'cap', accessory: 'compass' },
    'eamon-wreck-diver': { outfit: 'tide', skin: 'warm', hair: 'umber', hairStyle: 'short', hat: 'diver', accessory: 'tank', build: 'broad' },
    'suri-stone-reader': { outfit: 'violet', skin: 'cool', hair: 'ink', hairStyle: 'long', hat: 'hood', accessory: 'tablet' },
    'dax-canyon-lookout': { outfit: 'ember', skin: 'deep', hair: 'umber', hairStyle: 'short', hat: 'wide', accessory: 'binoculars' },
    'veya-salt-scribe': { outfit: 'salt', skin: 'warm', hair: 'silver', hairStyle: 'bob', accessory: 'scroll' },
    'ila-herbalist': { outfit: 'moss', skin: 'deep', hair: 'auburn', hairStyle: 'braid', hat: 'leaf', accessory: 'basket' },
    'bronn-road-smith': { outfit: 'ember', skin: 'deep', hair: 'umber', hairStyle: 'short', accessory: 'hammer', build: 'broad' },
    'orra-watch-captain': { outfit: 'storm', skin: 'warm', hair: 'ink', hairStyle: 'long', hat: 'helm', accessory: 'spear', build: 'broad' },
    'kael-burnt-guide': { outfit: 'char', skin: 'deep', hair: 'auburn', hairStyle: 'spiky', accessory: 'torch', scarf: true },
    'tovin-tide-cartographer': { outfit: 'tide', skin: 'warm', hair: 'silver', hairStyle: 'short', hat: 'cap', accessory: 'map' },
    'luma-shell-courier': { outfit: 'coral', skin: 'deep', hair: 'ink', hairStyle: 'bob', hat: 'shell', accessory: 'shellPack', build: 'slim' },
    'fenn-moon-ferrier': { outfit: 'violet', skin: 'cool', hair: 'silver', hairStyle: 'long', hat: 'hood', accessory: 'lantern' },
    'qira-salt-glasswright': { outfit: 'salt', skin: 'deep', hair: 'ink', hairStyle: 'braid', hat: 'goggles', accessory: 'tongs' },
    'tamas-cinder-runner': { outfit: 'ember', skin: 'warm', hair: 'auburn', hairStyle: 'spiky', accessory: 'runner', build: 'slim' },
    'neve-root-singer': { outfit: 'moss', skin: 'cool', hair: 'umber', hairStyle: 'long', hat: 'antlers', accessory: 'flora' },
    'halden-starherd': { outfit: 'storm', skin: 'deep', hair: 'silver', hairStyle: 'short', hat: 'wide', accessory: 'starStaff' },
    'arwen-cartographer-driftmere': { outfit: 'tide', skin: 'warm', hair: 'ink', hairStyle: 'long', hat: 'cap', accessory: 'map' },
    'arwen-cartographer-frontier': { outfit: 'ember', skin: 'warm', hair: 'ink', hairStyle: 'long', hat: 'cap', accessory: 'map' },
    'arwen-cartographer-submerged': { outfit: 'violet', skin: 'warm', hair: 'ink', hairStyle: 'long', hat: 'cap', accessory: 'map' },
    'vess-quiet-keeper': { outfit: 'char', skin: 'cool', hair: 'silver', hairStyle: 'long', hat: 'hood', accessory: 'chime' },
    'carnival-master-fortune': { outfit: 'coral', skin: 'deep', hair: 'ink', hairStyle: 'bob', hat: 'top', accessory: 'cards' },
    'osric-pearl-keeper': { outfit: 'tide', skin: 'deep', hair: 'silver', hairStyle: 'short', hat: 'crown', accessory: 'pearls', build: 'broad' },
    'sable-coral-warden': { outfit: 'coral', skin: 'warm', hair: 'ink', hairStyle: 'braid', hat: 'coral', accessory: 'trident', build: 'broad' },
};

const NPC_PIXEL_PALETTE = Object.freeze({
    outline: '#07121b',
    ink: '#0d2633',
    umber: '#5d372d',
    auburn: '#8c4f3d',
    silver: '#9eaaa9',
    paper: '#d8c7a2',
    metal: '#68777c',
    pearl: '#d8fff5',
    flame: '#f4c66a',
    flameCore: '#f3e8c8',
});

const NPC_SKIN_PALETTES = Object.freeze({
    warm: { base: '#c66a2b', shadow: '#8c4f3d', light: '#f3e8c8' },
    deep: { base: '#8c4f3d', shadow: '#5d372d', light: '#c66a2b' },
    cool: { base: '#9eaaa9', shadow: '#68777c', light: '#d8c7a2' },
});

const NPC_OUTFIT_PALETTES = Object.freeze({
    tide: { base: '#3e7c72', shadow: '#1c4f72', light: '#66d7c4', accent: '#d8fff5' },
    lantern: { base: '#8c4f3d', shadow: '#3c2520', light: '#c66a2b', accent: '#f4c66a' },
    storm: { base: '#57427b', shadow: '#10233f', light: '#9b67d8', accent: '#7fe8f2' },
    moss: { base: '#557a4e', shadow: '#193a2e', light: '#78a96b', accent: '#92d69f' },
    salt: { base: '#68777c', shadow: '#2e4851', light: '#9eaaa9', accent: '#d8fff5' },
    violet: { base: '#57427b', shadow: '#10233f', light: '#9b67d8', accent: '#e86a8d' },
    coral: { base: '#8c4f3d', shadow: '#3c2520', light: '#e86a8d', accent: '#f3e8c8' },
    ember: { base: '#8c4f3d', shadow: '#3c2520', light: '#c66a2b', accent: '#f4c66a' },
    char: { base: '#2e4851', shadow: '#07121b', light: '#68777c', accent: '#d8c7a2' },
});

// The hero and ambient cast deliberately share the same frame, outline and
// lighting rules. The runtime sheet is code-native so every directional pose
// has a known baseline and the sword cannot silently inherit a mismatched
// orientation from an imported strip.
export const PLAYER_SPRITE_STANDARD = Object.freeze({
    id: 'zendoria-driftwalker-v4-action-staging',
    width: 32,
    height: 40,
    columns: Object.freeze([
        'idle',
        'step-left',
        'passing',
        'step-right',
        'attack-impact',
        'attack-anticipation',
        'attack-recovery',
    ]),
    directions: Object.freeze(['down', 'left', 'right', 'up']),
    baselineY: 38,
    sizeClass: 'actor',
    pixelUnit: RUNTIME_WORLD_ART_CONTRACT.nativePixelUnit,
    macroCluster: RUNTIME_WORLD_ART_CONTRACT.macroCluster,
    outlinePx: RUNTIME_WORLD_ART_CONTRACT.outlineWidth,
    outlineColor: RUNTIME_WORLD_ART_CONTRACT.outlineColor,
    bladeColors: Object.freeze(['#7fe8f2', '#d8fff5']),
    keyLightColors: Object.freeze(['#c66a2b', '#f3e8c8', '#78a96b', '#d8c7a2']),
    lightDirection: RUNTIME_WORLD_ART_CONTRACT.lightDirection,
    projection: RUNTIME_WORLD_ART_CONTRACT.projection,
    alphaMode: RUNTIME_WORLD_ART_CONTRACT.alphaMode,
    contactShadow: RUNTIME_WORLD_ART_CONTRACT.actorContactShadow,
});

const PLAYER_PIXEL_PALETTE = Object.freeze({
    outline: NPC_PIXEL_PALETTE.outline,
    hairShadow: '#3c2520',
    hair: '#5d372d',
    hairLight: '#c66a2b',
    skinShadow: '#8c4f3d',
    skin: '#c66a2b',
    skinLight: '#f3e8c8',
    cloakDeep: '#193a2e',
    cloakShadow: '#285342',
    cloak: '#557a4e',
    cloakLight: '#78a96b',
    leatherShadow: '#3c2520',
    leather: '#5d372d',
    leatherLight: '#d8c7a2',
    cloth: '#2e4851',
    clothLight: '#68777c',
    bootShadow: '#07121b',
    boot: '#3c2520',
    bootLight: '#8c4f3d',
    metal: '#2f7ea2',
    blade: '#7fe8f2',
    bladeLight: '#d8fff5',
    fungus: '#66d7c4',
    fungusLight: '#d8fff5',
    eye: '#d8fff5',
    buckle: '#f4c66a',
});

export const PLAYER_SLASH_COLOR_STANDARD = Object.freeze({
    family: 'sea-glass-blue',
    targetRgb: Object.freeze([127, 232, 242]),
    neutralThreshold: 138,
    maxNeutralChroma: 88,
    brightestAlpha: 138,
});

function spriteRect(ctx, color, originX, originY, x, y, width, height) {
    if (width <= 0 || height <= 0) return;
    ctx.fillStyle = color;
    ctx.fillRect(
        Math.round(originX + x),
        Math.round(originY + y),
        Math.round(width),
        Math.round(height),
    );
}

function drawActorContactShadow(ctx, originX = 0, originY = 0) {
    const shadow = RUNTIME_WORLD_ART_CONTRACT.actorContactShadow;
    const left = Math.round((PLAYER_SPRITE_STANDARD.width - shadow.width) / 2);
    // A broken, hard-alpha two-row footprint is readable at native scale but
    // never turns into a soft floating ellipse. Boots overwrite its centre,
    // leaving the same small contact wedge beneath hero and ambient cast.
    spriteRect(ctx, shadow.color, originX, originY, left + 2, 37, shadow.width - 4, 1);
    spriteRect(ctx, shadow.color, originX, originY, left, 38, shadow.width, shadow.height - 1);
}

function drawActorContactLip(ctx, originX = 0, originY = 0) {
    const shadow = RUNTIME_WORLD_ART_CONTRACT.actorContactShadow;
    const left = Math.round((PLAYER_SPRITE_STANDARD.width - shadow.width) / 2);
    // Reassert only the centre of the lowest row after the boots are painted.
    // It reads as terrain occluding the soles, never as a stripe over the leg.
    spriteRect(ctx, shadow.color, originX, originY, left + 3, 38, shadow.width - 6, 1);
}

function softenActorInteriorInk(canvas) {
    // Keep the exact one-pixel exterior silhouette, eyes and single-pixel
    // articulation marks. Only a genuinely thick interior ink run (two or
    // more neighbouring ink pixels, fully enclosed by the body) is converted
    // to its dominant adjacent material. This removes the old black "brick"
    // joints without making actors soft or anti-aliased.
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const source = new Uint8ClampedArray(pixels.data);
    const inkHex = RUNTIME_WORLD_ART_CONTRACT.outlineColor.slice(1);
    const ink = [0, 2, 4].map((offset) => Number.parseInt(inkHex.slice(offset, offset + 2), 16));
    const sameInk = (offset) => source[offset + 3] === 255
        && source[offset] === ink[0]
        && source[offset + 1] === ink[1]
        && source[offset + 2] === ink[2];
    for (let y = 1; y < canvas.height - 1; y++) {
        for (let x = 1; x < canvas.width - 1; x++) {
            const offset = (y * canvas.width + x) * 4;
            if (!sameInk(offset)) continue;
            const neighbours = [];
            let enclosed = true;
            let inkNeighbours = 0;
            for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                    if (!dx && !dy) continue;
                    const neighbour = ((y + dy) * canvas.width + x + dx) * 4;
                    if (source[neighbour + 3] === 0) {
                        enclosed = false;
                        continue;
                    }
                    if (sameInk(neighbour)) inkNeighbours++;
                    else neighbours.push(neighbour);
                }
            }
            if (!enclosed || inkNeighbours < 2 || neighbours.length < 3) continue;
            const colors = new Map();
            for (const neighbour of neighbours) {
                const key = `${source[neighbour]},${source[neighbour + 1]},${source[neighbour + 2]}`;
                const candidate = colors.get(key) || { count: 0, offset: neighbour };
                candidate.count++;
                colors.set(key, candidate);
            }
            const replacement = [...colors.values()].sort((a, b) => b.count - a.count)[0];
            if (!replacement || replacement.count < 2) continue;
            pixels.data[offset] = source[replacement.offset];
            pixels.data[offset + 1] = source[replacement.offset + 1];
            pixels.data[offset + 2] = source[replacement.offset + 2];
        }
    }
    ctx.putImageData(pixels, 0, 0);
    return canvas;
}

function createTidewornCarnivalTent() {
    // The inherited 32x32 file was a minimap-like icon, not a world prop. Its
    // visible tent occupied just sixteen pixels and looked smaller than the
    // hero. Rebuild the pavilion at the authored feature size with the same
    // north-west key, three-quarter footing and Tideworn palette as the cast.
    const canvas = document.createElement('canvas');
    canvas.width = 72;
    canvas.height = 58;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const r = (color, x, y, w, h) => spriteRect(ctx, color, 0, 0, x, y, w, h);
    const ink = RUNTIME_WORLD_ART_CONTRACT.outlineColor;

    r('#0d2633', 12, 54, 48, 2);
    r('#0d2633', 17, 56, 38, 1);
    // Back posts and shadowed interior establish the 3/4 footprint first.
    r(ink, 10, 22, 4, 33); r('#5d372d', 11, 23, 2, 31);
    r(ink, 58, 22, 4, 33); r('#8c4f3d', 59, 23, 2, 31);
    r(ink, 15, 29, 42, 26); r('#10233f', 16, 30, 40, 24);
    r('#57427b', 18, 31, 36, 6);
    r('#9b67d8', 18, 32, 3, 4);
    // Stepped asymmetrical canopy; the missing NE pennant echoes the compass.
    r(ink, 32, 2, 8, 4); r('#f4c66a', 33, 3, 6, 2);
    r(ink, 27, 5, 18, 4); r('#8c4f3d', 28, 6, 16, 2);
    r(ink, 21, 8, 30, 4); r('#c66a2b', 22, 9, 28, 2);
    r(ink, 16, 11, 40, 5); r('#8c4f3d', 17, 12, 38, 3);
    r(ink, 11, 15, 50, 5); r('#c66a2b', 12, 16, 48, 3);
    r(ink, 7, 19, 58, 5); r('#8c4f3d', 8, 20, 56, 3);
    r('#f4c66a', 11, 20, 6, 2); r('#e86a8d', 24, 20, 7, 2);
    r('#f4c66a', 39, 20, 7, 2); r('#e86a8d', 55, 20, 6, 2);
    // Front curtains frame a walkable, visibly grounded entrance.
    r(ink, 14, 24, 13, 31); r('#8c4f3d', 15, 25, 11, 29);
    r('#c66a2b', 16, 25, 3, 25); r('#e86a8d', 22, 28, 3, 21);
    r(ink, 45, 24, 13, 31); r('#5d372d', 46, 25, 11, 29);
    r('#c66a2b', 47, 25, 3, 25); r('#e86a8d', 53, 28, 3, 21);
    r('#07121b', 26, 36, 20, 19); r('#0d2633', 28, 38, 16, 17);
    r('#66d7c4', 28, 38, 2, 13); r('#f4c66a', 42, 39, 2, 10);
    // Small code-native lanterns, kept to 1px/2px clusters.
    for (const x of [12, 60]) {
        r(ink, x - 2, 25, 5, 7);
        r('#f4c66a', x - 1, 27, 3, 4);
        r('#f3e8c8', x, 27, 1, 2);
    }
    return canvas;
}

export function preparePlayerSlashEffect(image) {
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < pixels.data.length; i += 4) {
        const red = pixels.data[i];
        const green = pixels.data[i + 1];
        const blue = pixels.data[i + 2];
        const alpha = pixels.data[i + 3];
        if (alpha === 0) continue;
        const white = Math.min(red, green, blue);
        const chroma = Math.max(red, green, blue) - white;
        if (white <= PLAYER_SLASH_COLOR_STANDARD.neutralThreshold
            || chroma >= PLAYER_SLASH_COLOR_STANDARD.maxNeutralChroma) continue;
        const mix = Math.min(1, (white - PLAYER_SLASH_COLOR_STANDARD.neutralThreshold) / 82);
        // The source impact frame has a broad neutral core which used to
        // survive as an almost-solid white card.  Pull every pale neutral
        // pixel into Shardfang's sea-glass family and cap the brightest alpha
        // so the effect stays visibly blue even over salt/sand terrain.
        pixels.data[i] = Math.round(red + (PLAYER_SLASH_COLOR_STANDARD.targetRgb[0] - red) * mix);
        pixels.data[i + 1] = Math.round(green + (PLAYER_SLASH_COLOR_STANDARD.targetRgb[1] - green) * mix);
        pixels.data[i + 2] = Math.round(blue + (PLAYER_SLASH_COLOR_STANDARD.targetRgb[2] - blue) * mix);
        pixels.data[i + 3] = Math.min(
            alpha,
            Math.round(224 - (224 - PLAYER_SLASH_COLOR_STANDARD.brightestAlpha) * mix),
        );
    }
    ctx.putImageData(pixels, 0, 0);
    return canvas;
}

function drawPlayerLegs(rect, direction, phase, attackPhase) {
    const p = PLAYER_PIXEL_PALETTE;
    const attacking = Boolean(attackPhase);
    const profile = direction === 1 || direction === 2;
    const stride = attacking
        ? attackPhase === 'anticipation' ? -2 : attackPhase === 'recovery' ? 0 : (profile ? 2 : 1)
        : phase;
    if (profile) {
        const mirror = direction === 1;
        const rearX = stride > 0 ? 8 : 10;
        const frontX = stride < 0 ? 18 : 17;
        const mapX = (x, width) => mirror ? 32 - x - width : x;

        // Rear leg bends at the knee; front leg plants with an elongated toe.
        rect(p.outline, mapX(rearX + 2, 5), 28, 5, 6);
        rect(p.cloth, mapX(rearX + 3, 3), 29, 3, 4);
        rect(p.outline, mapX(rearX, 6), 32, 6, 6);
        rect(p.bootShadow, mapX(rearX + 1, 4), 33, 4, 4);
        rect(p.outline, mapX(rearX - 2, 8), 36, 8, 3);
        rect(p.boot, mapX(rearX - 1, 6), 36, 6, 2);

        rect(p.outline, mapX(frontX, 6), 28, 6, 8);
        rect(p.cloth, mapX(frontX + 1, 4), 29, 4, 4);
        rect(p.boot, mapX(frontX + 1, 4), 33, 4, 3);
        rect(p.outline, mapX(frontX, 9), 36, 9, 3);
        rect(p.boot, mapX(frontX + 1, 7), 36, 7, 2);
        rect(p.bootLight, mapX(frontX + 1, 3), 33, 3, 1);
        return;
    }

    const leftX = stride < 0 ? 8 : 10;
    const rightX = stride > 0 ? 19 : 17;
    const liftedLeft = !attacking && phase > 0;
    const liftedRight = !attacking && phase < 0;

    // Layered trousers, knee patches and stepped boots create real joints at
    // 1x; one heel lifts while the opposite foot keeps the shared baseline.
    rect(p.outline, leftX + 1, 28, 6, 7);
    rect(p.cloth, leftX + 2, 29, 4, 5);
    rect(p.clothLight, leftX + 2, 30, 3, 2);
    rect(p.outline, leftX, 33, 7, liftedLeft ? 5 : 6);
    rect(p.boot, leftX + 1, 34, 5, liftedLeft ? 3 : 4);
    rect(p.bootLight, leftX + 1, 34, 3, 1);
    rect(p.outline, leftX - 2, liftedLeft ? 36 : 37, 9, liftedLeft ? 2 : 2);
    rect(p.boot, leftX - 1, liftedLeft ? 36 : 37, 7, 1);

    rect(p.outline, rightX, 28, 6, 7);
    rect(p.cloth, rightX + 1, 29, 4, 5);
    rect(p.outline, rightX, 33, 7, liftedRight ? 5 : 6);
    rect(p.bootShadow, rightX + 1, 34, 5, liftedRight ? 3 : 4);
    rect(p.outline, rightX, liftedRight ? 36 : 37, 9, 2);
    rect(p.boot, rightX + 1, liftedRight ? 36 : 37, 7, 1);
}

function drawPlayerBackpack(rect, direction, lift, phase) {
    const p = PLAYER_PIXEL_PALETTE;
    const leftSide = direction !== 1;
    const packX = leftSide ? 3 : 22;
    const mushroomX = leftSide ? 3 : 24;
    const sway = phase === 0 ? 0 : (leftSide ? -phase : phase);

    rect(p.outline, packX + sway, 15 + lift, 8, 14 - lift);
    rect(p.leatherShadow, packX + 1 + sway, 16 + lift, 6, 12 - lift);
    rect(p.leather, packX + 2 + sway, 17 + lift, 4, 8);
    rect(p.leatherLight, packX + 2 + sway, 17 + lift, 2, 5);
    rect(p.outline, packX + 1 + sway, 21 + lift, 6, 2);
    rect(p.buckle, packX + 3 + sway, 21 + lift, 2, 2);

    // Aethercap sprig is the Driftwalker's iconic read at gameplay scale.
    rect(p.outline, mushroomX + sway, 9 + lift, 6, 3);
    rect(p.outline, mushroomX + 1 + sway, 8 + lift, 4, 1);
    rect(p.fungus, mushroomX + 1 + sway, 9 + lift, 4, 2);
    rect(p.fungusLight, mushroomX + 2 + sway, 9 + lift, 2, 1);
    rect(p.outline, mushroomX + 2 + sway, 12 + lift, 2, 5);
    rect(p.cloakLight, mushroomX + 3 + sway, 12 + lift, 1, 4);
}

function drawPlayerCloak(rect, direction, lift, phase, attacking) {
    const p = PLAYER_PIXEL_PALETTE;
    const profile = direction === 1 || direction === 2;
    if (profile) {
        const facesLeft = direction === 1;
        const hemSway = !attacking ? phase : (facesLeft ? 1 : -1);
        const trailX = (facesLeft ? 18 : 5) + hemSway;
        const innerX = facesLeft ? 16 : 8;
        rect(p.outline, trailX, 17 + lift, 9, 16 - lift);
        rect(p.outline, (facesLeft ? 20 : 3) + hemSway, 24 + lift, 8, 9 - lift);
        rect(p.cloak, innerX, 18 + lift, 9, 13 - lift);
        rect(p.cloakShadow, facesLeft ? 21 : 7, 21 + lift, 4, 11 - lift);
        rect(p.cloakLight, facesLeft ? 17 : 8, 18 + lift, 2, 10);
        rect(p.cloakDeep, facesLeft ? 22 : 7, 25 + lift, 2, 7 - lift);
        if (phase !== 0 && !attacking) {
            rect(p.outline, (facesLeft ? 24 : 2) + hemSway, 30, 3, 4);
            rect(p.cloak, (facesLeft ? 24 : 3) + hemSway, 30, 2, 3);
        }
        return;
    }

    // Front/back capes use a stepped hem rather than a rectangular skirt.
    rect(p.outline, 7, 17 + lift, 18, 15 - lift);
    rect(p.outline, 8, 15 + lift, 16, 19 - lift);
    rect(p.outline, 6, 26 + lift, 20, 6 - lift);
    rect(p.cloak, 8, 18 + lift, 16, 13 - lift);
    rect(p.cloak, 9, 16 + lift, 14, 17 - lift);
    rect(p.cloakLight, 9, 17 + lift, 3, 12);
    rect(p.cloakShadow, 21, 18 + lift, 3, 13 - lift);
    rect(p.cloakDeep, 21, 22 + lift, 2, 9 - lift);
    const leftHem = phase < 0 && !attacking ? 7 : 8;
    const centerHem = phase !== 0 && !attacking ? 15 : 14;
    const rightHem = phase > 0 && !attacking ? 22 : 21;
    rect(p.outline, leftHem, 32, 4, phase < 0 ? 3 : 2);
    rect(p.outline, centerHem, 32, 4, phase === 0 ? 3 : 4);
    rect(p.outline, rightHem, 32, 3, phase > 0 ? 3 : 2);
    rect(p.cloak, leftHem + 1, 31, 3, phase < 0 ? 3 : 2);
    rect(p.cloak, centerHem + 1, 31, 3, phase === 0 ? 3 : 4);
    rect(p.cloakShadow, rightHem, 31, 2, phase > 0 ? 3 : 2);
}

function drawPlayerCloakFront(rect, direction, lift, phase, attacking) {
    const p = PLAYER_PIXEL_PALETTE;
    if (direction === 3) {
        // Back view: strong central fold and shoulder seam.
        rect(p.outline, 8, 16 + lift, 16, 3);
        rect(p.cloak, 9, 17 + lift, 14, 2);
        rect(p.cloakLight, 10, 18 + lift, 4, 1);
        rect(p.cloakDeep, 17 + (phase > 0 ? 1 : 0), 19 + lift, 2, 12 - lift);
        return;
    }

    if (direction === 1 || direction === 2) {
        const facesLeft = direction === 1;
        const shoulderX = facesLeft ? 14 : 8;
        rect(p.outline, shoulderX, 14 + lift, 11, 5);
        rect(p.cloak, shoulderX + 1, 15 + lift, 9, 3);
        rect(p.cloakLight, shoulderX + 1, 15 + lift, 4, 1);
        // Diagonal scarf point moves one pixel with planted-foot phase.
        const pointX = (facesLeft ? 11 : 18) + (phase > 0 ? 1 : 0);
        rect(p.outline, pointX, 18 + lift, 5, 5);
        rect(p.cloak, pointX + 1, 18 + lift, 3, 4);
        rect(p.cloakDeep, facesLeft ? pointX + 3 : pointX, 20 + lift, 2, 3);
        return;
    }

    // Front view: hood collar plus a stepped diagonal mantle. This green
    // slash across the amber tunic is the hero's strongest identity cue.
    rect(p.outline, 8, 14 + lift, 16, 5);
    rect(p.cloak, 9, 15 + lift, 14, 3);
    rect(p.cloakLight, 9, 15 + lift, 5, 1);
    const sway = attacking ? 1 : phase;
    const steps = [
        [8 + sway, 18 + lift],
        [10 + sway, 20 + lift],
        [12 + sway, 22 + lift],
        [14 + sway, 24 + lift],
    ];
    for (const [x, y] of steps) rect(p.outline, x, y, 6, 4);
    for (const [x, y] of steps) {
        rect(p.cloak, x + 1, y, 4, 3);
        rect(p.cloakLight, x + 1, y, 2, 1);
    }
    rect(p.cloakDeep, 17 + sway, 25 + lift, 3, 3);
}

function drawPlayerActionArms(rect, direction, lift, attackPhase) {
    const p = PLAYER_PIXEL_PALETTE;
    const facesLeft = direction === 1;
    const profile = direction === 1 || direction === 2;
    const mapX = (x, width) => facesLeft ? 32 - x - width : x;

    if (profile) {
        if (attackPhase === 'anticipation') {
            // Both hands coil behind the chest. The high rear elbow and open
            // space ahead of the face make this unmistakably pre-contact.
            rect(p.outline, mapX(8, 5), 17 + lift, 5, 8);
            rect(p.leatherShadow, mapX(9, 3), 18 + lift, 3, 5);
            rect(p.outline, mapX(11, 6), 15 + lift, 6, 5);
            rect(p.leather, mapX(12, 4), 16 + lift, 4, 3);
            rect(p.outline, mapX(15, 5), 16 + lift, 5, 5);
            rect(p.skinLight, mapX(16, 3), 17 + lift, 3, 3);
            rect(p.outline, mapX(18, 4), 20 + lift, 4, 7);
            rect(p.leather, mapX(19, 2), 21 + lift, 2, 5);
            return;
        }

        // Recovery lowers the wrists past the belt while the rear shoulder
        // remains high; this is a follow-through, not an idle reset.
        rect(p.outline, mapX(8, 5), 18 + lift, 5, 8);
        rect(p.leatherShadow, mapX(9, 3), 19 + lift, 3, 6);
        rect(p.outline, mapX(12, 6), 23 + lift, 6, 5);
        rect(p.leather, mapX(13, 4), 24 + lift, 4, 3);
        rect(p.outline, mapX(17, 5), 24 + lift, 5, 5);
        rect(p.skinLight, mapX(18, 3), 25 + lift, 3, 3);
        rect(p.outline, mapX(20, 4), 18 + lift, 4, 9);
        rect(p.leatherShadow, mapX(21, 2), 19 + lift, 2, 7);
        return;
    }

    if (attackPhase === 'anticipation') {
        const backView = direction === 3;
        // A diagonal two-hand coil is readable in both front and back views.
        rect(p.outline, 5, 17 + lift, 5, 8);
        rect(p.leather, 6, 18 + lift, 3, 6);
        rect(p.outline, 9, (backView ? 15 : 20) + lift, 8, 5);
        rect(p.leatherLight, 10, (backView ? 16 : 21) + lift, 6, 3);
        rect(p.outline, 15, (backView ? 14 : 18) + lift, 5, 5);
        rect(p.skinLight, 16, (backView ? 15 : 19) + lift, 3, 3);
        rect(p.outline, 22, 18 + lift, 5, 8);
        rect(p.leatherShadow, 23, 19 + lift, 3, 6);
        return;
    }

    // Recovery finishes across the opposite hip with elbows at two visibly
    // different heights, retaining a diagonal action line after contact.
    rect(p.outline, 6, 18 + lift, 5, 9);
    rect(p.leather, 7, 19 + lift, 3, 7);
    rect(p.outline, 9, 24 + lift, 8, 5);
    rect(p.leatherLight, 10, 25 + lift, 6, 3);
    rect(p.outline, 15, 23 + lift, 5, 5);
    rect(p.skinLight, 16, 24 + lift, 3, 3);
    rect(p.outline, 21, 17 + lift, 5, 8);
    rect(p.leatherShadow, 22, 18 + lift, 3, 6);
}

function drawPlayerTorso(rect, direction, lift, phase, attackPhase) {
    const p = PLAYER_PIXEL_PALETTE;
    const attacking = Boolean(attackPhase);
    const profile = direction === 1 || direction === 2;
    const leanX = attacking ? (direction === 1 ? -1 : direction === 2 ? 1 : 0) : 0;
    const left = (profile ? 10 : 9) + leanX;
    const width = profile ? 13 : 15;
    const armSwing = attacking ? 2 : phase;

    // Arms break the torso silhouette at the elbow. Narrow limbs and exposed
    // negative space keep this readable as a person instead of one large box.
    if (attacking && attackPhase !== 'impact') {
        drawPlayerActionArms(rect, direction, lift, attackPhase);
    } else if (profile) {
        const forwardLeft = direction === 1;
        const backArmX = forwardLeft ? left + width - 2 : left - 2;
        const frontArmX = forwardLeft ? left - (attacking ? 5 : 3) : left + width - 1;
        rect(p.outline, backArmX, 18 + lift, 4, 10);
        rect(p.leatherShadow, backArmX + 1, 19 + lift, 2, 7);
        rect(p.outline, frontArmX, 19 + lift, attacking ? 6 : 4, 5);
        rect(p.leather, frontArmX + 1, 20 + lift, attacking ? 4 : 2, 3);
        rect(p.outline, forwardLeft ? frontArmX - 1 : frontArmX + (attacking ? 4 : 2), 23 + lift, 4, 4);
        rect(p.skin, forwardLeft ? frontArmX : frontArmX + (attacking ? 5 : 3), 24 + lift, 2, 2);
    } else if (attacking && direction === 3) {
        // UP impact: both shoulders rise and the hands close around the high
        // grip. The previous front-facing arm pose left the sword floating
        // several pixels above an unrelated sideward hand silhouette.
        rect(p.outline, 6, 17 + lift, 5, 8);
        rect(p.leather, 7, 18 + lift, 3, 5);
        rect(p.outline, 9, 15 + lift, 7, 5);
        rect(p.leatherLight, 10, 16 + lift, 5, 3);
        rect(p.outline, 14, 13 + lift, 5, 5);
        rect(p.skinLight, 15, 14 + lift, 3, 3);

        rect(p.outline, 21, 17 + lift, 5, 8);
        rect(p.leatherShadow, 22, 18 + lift, 3, 5);
        rect(p.outline, 17, 14 + lift, 7, 5);
        rect(p.leather, 18, 15 + lift, 5, 3);
        rect(p.outline, 16, 13 + lift, 5, 5);
        rect(p.skinShadow, 17, 14 + lift, 3, 3);
    } else if (attacking) {
        // DOWN impact: a low two-handed brace connects the torso to the sword
        // grip and plants the silhouette over the forward foot.
        rect(p.outline, 6, 18 + lift, 5, 8);
        rect(p.leather, 7, 19 + lift, 3, 6);
        rect(p.outline, 9, 23 + lift, 8, 5);
        rect(p.leatherLight, 10, 24 + lift, 6, 3);
        rect(p.outline, 15, 22 + lift, 5, 5);
        rect(p.skinLight, 16, 23 + lift, 3, 3);

        rect(p.outline, 21, 18 + lift, 5, 8);
        rect(p.leatherShadow, 22, 19 + lift, 3, 6);
        rect(p.outline, 17, 22 + lift, 7, 5);
        rect(p.leather, 18, 23 + lift, 5, 3);
        rect(p.outline, 16, 22 + lift, 5, 5);
        rect(p.skinShadow, 17, 23 + lift, 3, 3);
    } else {
        const leftArmY = 18 + lift + (armSwing > 0 ? 1 : 0);
        const rightArmY = 18 + lift + (armSwing < 0 ? 1 : 0);
        rect(p.outline, 6, leftArmY, 5, attacking ? 7 : 10);
        rect(p.leather, 7, leftArmY + 1, 3, attacking ? 5 : 7);
        rect(p.outline, 6, leftArmY + (attacking ? 5 : 8), 4, 4);
        rect(p.skinLight, 7, leftArmY + (attacking ? 6 : 9), 2, 2);
        rect(p.outline, 21, rightArmY, attacking ? 7 : 5, attacking ? 6 : 10);
        rect(p.leatherShadow, 22, rightArmY + 1, attacking ? 5 : 3, attacking ? 4 : 7);
        rect(p.outline, attacking ? 26 : 22, rightArmY + (attacking ? 4 : 8), 4, 4);
        rect(p.skinShadow, attacking ? 27 : 23, rightArmY + (attacking ? 5 : 9), 2, 2);
    }

    // Stepped collar -> shoulders -> chest -> waist creates an adventurer's
    // tapered silhouette and leaves the green cape readable at both sides.
    rect(p.outline, left + 4, 14 + lift, width - 8, 2);
    rect(p.outline, left + 1, 16 + lift, width - 2, 5);
    rect(p.outline, left + 2, 21 + lift, width - 4, 8 - lift);
    rect(p.outline, left + 3, 29, width - 6, 3);
    rect(p.leather, left + 2, 17 + lift, width - 4, 4);
    rect(p.leather, left + 3, 21 + lift, width - 6, 7 - lift);
    rect(p.leather, left + 4, 28, width - 8, 3);
    rect(p.leatherLight, left + 2, 17 + lift, 3, 9);
    rect(p.leatherShadow, left + width - 5, 18 + lift, 3, 10 - lift);
    rect(p.cloakShadow, left + 4, 16 + lift, 2, 12 - lift);
    rect(p.buckle, left + Math.floor(width / 2), 26, 2, 2);
    rect(p.outline, left + 3, 28, width - 6, 2);
    rect(p.leatherLight, left + 4, 29, 3, 1);
}

function drawPlayerHead(rect, direction, lift) {
    const p = PLAYER_PIXEL_PALETTE;
    if (direction === 3) {
        rect(p.outline, 12, 4 + lift, 8, 1);
        rect(p.outline, 10, 5 + lift, 12, 3);
        rect(p.outline, 9, 8 + lift, 14, 5);
        rect(p.outline, 10, 13 + lift, 12, 3);
        rect(p.hair, 11, 6 + lift, 10, 3);
        rect(p.hair, 10, 9 + lift, 12, 4);
        rect(p.hair, 11, 13 + lift, 10, 2);
        rect(p.hairLight, 11, 6 + lift, 3, 6);
        rect(p.hairShadow, 19, 8 + lift, 3, 6);
        rect(p.outline, 12, 15 + lift, 8, 2);
        rect(p.cloakLight, 13, 15 + lift, 3, 1);
        return;
    }

    if (direction === 1 || direction === 2) {
        const leftFacing = direction === 1;
        rect(p.outline, 12, 4 + lift, 8, 1);
        rect(p.outline, 10, 5 + lift, 12, 3);
        rect(p.outline, 9, 8 + lift, 13, 5);
        rect(p.outline, 10, 13 + lift, 11, 3);
        rect(p.outline, leftFacing ? 8 : 21, 9 + lift, 3, 3);
        rect(p.skin, 10, 8 + lift, 11, 6);
        rect(p.skin, 11, 13 + lift, 9, 2);
        rect(p.skinLight, 10, 8 + lift, 3, 5);
        rect(p.skinShadow, 19, 9 + lift, 2, 5);
        rect(p.hair, 10, 5 + lift, 12, 4);
        rect(p.hair, leftFacing ? 19 : 9, 8 + lift, 3, 5);
        rect(p.hairLight, 11, 5 + lift, 3, 2);
        rect(p.hairShadow, 19, 6 + lift, 3, 3);
        // Brow, pale eye and stepped beard survive the 3x gameplay scale.
        rect(p.hairShadow, leftFacing ? 10 : 17, 9 + lift, 4, 1);
        rect(p.eye, leftFacing ? 11 : 18, 10 + lift, 2, 1);
        rect(p.outline, leftFacing ? 11 : 19, 10 + lift, 1, 1);
        rect(p.hairShadow, 11, 12 + lift, 10, 3);
        rect(p.hair, leftFacing ? 10 : 18, 11 + lift, 3, 3);
        rect(p.hair, 13, 14 + lift, 6, 2);
        rect(p.skinLight, leftFacing ? 8 : 22, 10 + lift, 2, 1);
        return;
    }

    rect(p.outline, 12, 4 + lift, 8, 1);
    rect(p.outline, 10, 5 + lift, 12, 3);
    rect(p.outline, 9, 8 + lift, 14, 5);
    rect(p.outline, 10, 13 + lift, 12, 3);
    rect(p.skin, 10, 8 + lift, 12, 6);
    rect(p.skin, 11, 13 + lift, 10, 2);
    rect(p.skinLight, 10, 8 + lift, 3, 5);
    rect(p.skinShadow, 20, 9 + lift, 2, 5);
    rect(p.hair, 10, 5 + lift, 12, 4);
    rect(p.hair, 9, 8 + lift, 3, 5);
    rect(p.hairShadow, 20, 7 + lift, 3, 5);
    rect(p.hairLight, 11, 5 + lift, 3, 2);
    rect(p.hairShadow, 11, 9 + lift, 4, 1);
    rect(p.hairShadow, 17, 9 + lift, 4, 1);
    rect(p.eye, 12, 10 + lift, 2, 1);
    rect(p.eye, 18, 10 + lift, 2, 1);
    rect(p.outline, 13, 10 + lift, 1, 1);
    rect(p.outline, 18, 10 + lift, 1, 1);
    rect(p.hairShadow, 10, 12 + lift, 3, 3);
    rect(p.hairShadow, 19, 12 + lift, 3, 3);
    rect(p.hair, 12, 14 + lift, 8, 2);
    rect(p.hairShadow, 14, 13 + lift, 4, 1);
}

function drawPlayerBlade(rect, direction, attackPhase) {
    const p = PLAYER_PIXEL_PALETTE;
    const attacking = Boolean(attackPhase);
    const centers = [];
    if (attackPhase === 'anticipation' && direction === 1) {
        centers.push([17, 18], [19, 16], [21, 14], [23, 12], [25, 10]);
    } else if (attackPhase === 'anticipation' && direction === 2) {
        centers.push([14, 18], [12, 16], [10, 14], [8, 12], [6, 10]);
    } else if (attackPhase === 'anticipation' && direction === 3) {
        centers.push([17, 17], [19, 17], [21, 16], [23, 15], [25, 14]);
    } else if (attackPhase === 'anticipation') {
        centers.push([17, 21], [19, 19], [21, 17], [23, 15], [25, 13]);
    } else if (attackPhase === 'recovery' && direction === 1) {
        centers.push([12, 24], [10, 25], [8, 26], [6, 27], [4, 28]);
    } else if (attackPhase === 'recovery' && direction === 2) {
        centers.push([19, 24], [21, 25], [23, 26], [25, 27], [27, 28]);
    } else if (attackPhase === 'recovery' && direction === 3) {
        centers.push([18, 19], [20, 21], [22, 23], [24, 25], [26, 27]);
    } else if (attackPhase === 'recovery') {
        centers.push([16, 24], [14, 26], [12, 28], [10, 30], [8, 32]);
    } else if (attacking && direction === 1) {
        centers.push([2, 20], [4, 20], [6, 21], [8, 21], [10, 22]);
    } else if (attacking && direction === 2) {
        centers.push([21, 22], [23, 21], [25, 21], [27, 20], [29, 20]);
    } else if (attacking && direction === 3) {
        centers.push([19, 13], [20, 11], [20, 9], [21, 7], [21, 5], [22, 3]);
    } else if (attacking) {
        centers.push([19, 25], [20, 27], [20, 29], [21, 31], [21, 33], [22, 35]);
    } else if (direction === 1) {
        centers.push([7, 22], [9, 21], [11, 20], [13, 19]);
    } else if (direction === 2) {
        centers.push([20, 21], [22, 20], [24, 19], [26, 18], [28, 17]);
    } else if (direction === 3) {
        centers.push([22, 23], [24, 21], [25, 19], [27, 17]);
    } else {
        centers.push([21, 23], [23, 22], [25, 20], [27, 19], [29, 17]);
    }

    for (const [x, y] of centers) rect(p.outline, x - 1, y - 1, 3, 3);
    for (const [x, y] of centers) rect(p.blade, x, y, 1, 1);
    const [tipX, tipY] = centers[centers.length - 1];
    rect(p.bladeLight, tipX, tipY, 1, 1);
    const grip = attackPhase === 'anticipation'
        ? direction === 1 ? [15, 17] : direction === 2 ? [13, 17] : direction === 3 ? [15, 16] : [15, 19]
        : attackPhase === 'recovery'
            ? direction === 1 ? [13, 23] : direction === 2 ? [16, 23] : direction === 3 ? [16, 18] : [15, 23]
            : attacking
                ? direction === 1 ? [12, 21] : direction === 2 ? [19, 21] : direction === 3 ? [18, 14] : [18, 23]
        : direction === 1 ? [13, 20] : direction === 2 ? [19, 20] : [20, 22];
    rect(p.outline, grip[0], grip[1], 4, 4);
    rect(p.buckle, grip[0] + 1, grip[1] + 1, 2, 2);
}

function drawUnifiedPlayerFrame(ctx, col, direction, originX, originY) {
    const attackPhase = col === 4 ? 'impact' : col === 5 ? 'anticipation' : col === 6 ? 'recovery' : null;
    const attacking = Boolean(attackPhase);
    const phase = col === 1 ? -1 : col === 3 ? 1 : 0;
    const lift = !attacking && col === 2 ? -1 : 0;
    const rect = (color, x, y, width, height) => spriteRect(
        ctx, color, originX, originY, x, y, width, height,
    );

    drawActorContactShadow(ctx, originX, originY);

    // Blade and cape order changes by direction, preserving the simple
    // top-down rule that UP attacks pass behind the body and DOWN attacks in
    // front. Side attacks keep the blade hand readable at the leading edge.
    if (direction === 3) drawPlayerBlade(rect, direction, attackPhase);
    drawPlayerLegs(rect, direction, phase, attackPhase);
    drawPlayerBackpack(rect, direction, lift, phase);
    drawPlayerCloak(rect, direction, lift, phase, attacking);
    drawPlayerTorso(rect, direction, lift, phase, attackPhase);
    drawPlayerCloakFront(rect, direction, lift, phase, attacking);
    drawPlayerHead(rect, direction, lift);
    if (direction !== 3) drawPlayerBlade(rect, direction, attackPhase);
    drawActorContactLip(ctx, originX, originY);
}

export function createUnifiedPlayerSpriteSheet() {
    const canvas = document.createElement('canvas');
    canvas.width = PLAYER_SPRITE_STANDARD.width * PLAYER_SPRITE_STANDARD.columns.length;
    canvas.height = PLAYER_SPRITE_STANDARD.height * PLAYER_SPRITE_STANDARD.directions.length;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (let row = 0; row < PLAYER_SPRITE_STANDARD.directions.length; row++) {
        for (let col = 0; col < PLAYER_SPRITE_STANDARD.columns.length; col++) {
            drawUnifiedPlayerFrame(
                ctx,
                col,
                row,
                col * PLAYER_SPRITE_STANDARD.width,
                row * PLAYER_SPRITE_STANDARD.height,
            );
        }
    }
    return softenActorInteriorInk(canvas);
}

export const NPC_SPRITE_STANDARD = Object.freeze({
    id: 'zendoria-ambient-npc-v4-grounded',
    width: 32,
    height: 40,
    frameCount: 4,
    frameSemantics: Object.freeze(['settle', 'plant-left', 'passing-gesture', 'plant-right']),
    baselineY: 38,
    sizeClass: 'actor',
    pixelUnit: RUNTIME_WORLD_ART_CONTRACT.nativePixelUnit,
    macroCluster: RUNTIME_WORLD_ART_CONTRACT.macroCluster,
    outlinePx: RUNTIME_WORLD_ART_CONTRACT.outlineWidth,
    outlineColor: RUNTIME_WORLD_ART_CONTRACT.outlineColor,
    lightDirection: RUNTIME_WORLD_ART_CONTRACT.lightDirection,
    projection: RUNTIME_WORLD_ART_CONTRACT.projection,
    alphaMode: RUNTIME_WORLD_ART_CONTRACT.alphaMode,
    contactShadow: RUNTIME_WORLD_ART_CONTRACT.actorContactShadow,
    generatedIds: Object.freeze(Object.keys(GENERATED_NPC_SPECS)),
    variantIds: Object.freeze(Object.keys(NPC_VARIANT_CONFIGS)),
});

function npcRect(ctx, color, x, y, width, height) {
    if (width <= 0 || height <= 0) return;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
}

function npcColors(spec) {
    const outfit = NPC_OUTFIT_PALETTES[spec.outfit] || NPC_OUTFIT_PALETTES.tide;
    const skin = NPC_SKIN_PALETTES[spec.skin] || NPC_SKIN_PALETTES.warm;
    return {
        ...outfit,
        skin: skin.base,
        skinShadow: skin.shadow,
        skinLight: skin.light,
        hair: NPC_PIXEL_PALETTE[spec.hair] || NPC_PIXEL_PALETTE.ink,
        outline: NPC_PIXEL_PALETTE.outline,
    };
}

function drawNpcBackLayer(ctx, spec, colors, lift, phase) {
    const { outline } = colors;
    const sway = phase === 1 ? -1 : phase === 3 ? 1 : 0;

    if (spec.hairStyle === 'long') {
        npcRect(ctx, outline, 8 + sway, 8 + lift, 5, 15);
        npcRect(ctx, outline, 19 + sway, 8 + lift, 5, 15);
        npcRect(ctx, colors.hair, 9 + sway, 9 + lift, 3, 13);
        npcRect(ctx, colors.hair, 20 + sway, 9 + lift, 3, 13);
    } else if (spec.hairStyle === 'braid') {
        const braidSway = phase === 1 ? -1 : phase === 3 ? 1 : 0;
        npcRect(ctx, outline, 21, 10 + lift, 4, 14);
        npcRect(ctx, colors.hair, 22, 11 + lift, 2, 13);
        npcRect(ctx, outline, 22 + braidSway, 23 + lift, 3, 5);
        npcRect(ctx, colors.hair, 23 + braidSway, 24 + lift, 1, 3);
    }

    if (spec.scarf || spec.accessory === 'runner') {
        const scarfSway = phase === 1 ? -1 : phase === 3 ? 1 : 0;
        npcRect(ctx, outline, 3 + scarfSway, 17 + lift, 8, 5);
        npcRect(ctx, colors.accent, 4 + scarfSway, 18 + lift, 7, 3);
        npcRect(ctx, outline, 1 + scarfSway, 20 + lift, 6, 4);
        npcRect(ctx, colors.light, 2 + scarfSway, 21 + lift, 5, 2);
    }

    if (spec.accessory === 'tank') {
        npcRect(ctx, outline, 5, 17 + lift, 7, 15);
        npcRect(ctx, NPC_PIXEL_PALETTE.metal, 6, 18 + lift, 5, 12);
        npcRect(ctx, colors.shadow, 7, 20 + lift, 4, 9);
    } else if (spec.accessory === 'shellPack') {
        npcRect(ctx, outline, 4, 18 + lift, 9, 12);
        npcRect(ctx, colors.accent, 5, 19 + lift, 7, 9);
        npcRect(ctx, colors.shadow, 6, 21 + lift, 5, 5);
        npcRect(ctx, colors.light, 7, 22 + lift, 3, 3);
    } else if (spec.accessory === 'hammer') {
        npcRect(ctx, outline, 25, 15 + lift, 3, 22);
        npcRect(ctx, NPC_PIXEL_PALETTE.paper, 26, 17 + lift, 1, 19);
        npcRect(ctx, outline, 23, 12 + lift, 7, 6);
        npcRect(ctx, NPC_PIXEL_PALETTE.metal, 24, 13 + lift, 5, 4);
    } else if (['spear', 'starStaff', 'trident', 'torch'].includes(spec.accessory)) {
        const x = spec.accessory === 'trident' ? 27 : 26;
        const top = spec.accessory === 'torch' ? 12 + lift : 7 + lift;
        npcRect(ctx, outline, x, top, 3, 31 - top + 6);
        npcRect(ctx, NPC_PIXEL_PALETTE.paper, x + 1, top + 2, 1, 32 - top + 2);
        if (spec.accessory === 'spear') {
            npcRect(ctx, NPC_PIXEL_PALETTE.metal, x - 1, top, 5, 3);
            npcRect(ctx, NPC_PIXEL_PALETTE.pearl, x, top - 2, 3, 3);
        } else if (spec.accessory === 'trident') {
            npcRect(ctx, colors.accent, x - 2, top, 7, 2);
            npcRect(ctx, colors.accent, x - 2, top - 3, 2, 4);
            npcRect(ctx, colors.accent, x + 1, top - 4, 1, 4);
            npcRect(ctx, colors.accent, x + 3, top - 3, 2, 4);
        } else if (spec.accessory === 'starStaff') {
            npcRect(ctx, outline, x - 2, top - 2, 7, 7);
            npcRect(ctx, colors.accent, x, top - 1, 3, 5);
            npcRect(ctx, colors.accent, x - 1, top, 5, 3);
        } else {
            npcRect(ctx, outline, x - 1, top - 4, 5, 6);
            npcRect(ctx, NPC_PIXEL_PALETTE.flame, x, top - 3, 3, 4);
            npcRect(ctx, NPC_PIXEL_PALETTE.flameCore, x + 1, top - 2, 1, 2);
        }
    }
}

function drawNpcLegs(ctx, spec, colors, phase) {
    const broad = spec.build === 'broad';
    const baseLeft = broad ? 8 : 9;
    const baseRight = broad ? 19 : 18;
    const leftX = phase === 1 ? baseLeft - 2
        : phase === 2 ? baseLeft + 1
            : phase === 3 ? baseLeft + 1
                : baseLeft;
    const rightX = phase === 1 ? baseRight - 1
        : phase === 2 ? baseRight - 1
            : phase === 3 ? baseRight + 2
                : baseRight;
    const leftLift = phase === 3;
    const rightLift = phase === 1;

    // Separate trouser, knee and boot materials make the weight shift read
    // as articulated legs instead of two identical vertical bars.
    npcRect(ctx, colors.outline, leftX + 1, 28, 5, 7);
    npcRect(ctx, colors.shadow, leftX + 2, 29, 3, 5);
    npcRect(ctx, colors.light, leftX + 2, 30, 2, 2);
    npcRect(ctx, colors.outline, leftX, 33, 7, leftLift ? 5 : 6);
    npcRect(ctx, NPC_PIXEL_PALETTE.umber, leftX + 1, 34, 5, leftLift ? 3 : 4);
    npcRect(ctx, colors.outline, leftX - 2, leftLift ? 36 : 37, 9, 2);
    npcRect(ctx, NPC_PIXEL_PALETTE.umber, leftX - 1, leftLift ? 36 : 37, 7, 1);

    npcRect(ctx, colors.outline, rightX, 28, 5, 7);
    npcRect(ctx, colors.shadow, rightX + 1, 29, 3, 5);
    npcRect(ctx, colors.outline, rightX - 1, 33, 7, rightLift ? 5 : 6);
    npcRect(ctx, NPC_PIXEL_PALETTE.ink, rightX, 34, 5, rightLift ? 3 : 4);
    npcRect(ctx, colors.outline, rightX - 1, rightLift ? 36 : 37, 9, 2);
    npcRect(ctx, NPC_PIXEL_PALETTE.umber, rightX, rightLift ? 36 : 37, 7, 1);
}

function drawNpcBody(ctx, spec, colors, lift, phase) {
    const bodyLeft = spec.build === 'broad' ? 8 : spec.build === 'slim' ? 10 : 9;
    const bodyRight = 32 - bodyLeft;
    const shoulderLeft = bodyLeft - 2;
    const shoulderRight = bodyRight + 2;
    const top = 15 + lift;
    const gesture = phase === 2;
    const leftPlant = phase === 1;
    const rightPlant = phase === 3;

    // Jointed upper arm / forearm shapes. Frame two raises the lit hand while
    // the shadow-side elbow counterbalances, producing an actual gesture.
    if (gesture) {
        npcRect(ctx, colors.outline, shoulderLeft - 1, 18 + lift, 5, 6);
        npcRect(ctx, colors.base, shoulderLeft, 19 + lift, 3, 4);
        npcRect(ctx, colors.outline, shoulderLeft - 3, 15 + lift, 4, 7);
        npcRect(ctx, colors.light, shoulderLeft - 2, 16 + lift, 2, 5);
        npcRect(ctx, colors.outline, shoulderLeft - 3, 13 + lift, 4, 4);
        npcRect(ctx, colors.skinLight, shoulderLeft - 2, 14 + lift, 2, 2);
        npcRect(ctx, colors.outline, shoulderRight - 3, 19 + lift, 5, 7);
        npcRect(ctx, colors.shadow, shoulderRight - 2, 20 + lift, 3, 5);
        npcRect(ctx, colors.outline, shoulderRight - 1, 24 + lift, 4, 4);
        npcRect(ctx, colors.skinShadow, shoulderRight, 25 + lift, 2, 2);
    } else if (leftPlant) {
        npcRect(ctx, colors.outline, shoulderLeft - 1, 19 + lift, 5, 8);
        npcRect(ctx, colors.base, shoulderLeft, 20 + lift, 3, 6);
        npcRect(ctx, colors.outline, shoulderLeft - 2, 25 + lift, 4, 5);
        npcRect(ctx, colors.skinLight, shoulderLeft - 1, 28 + lift, 2, 2);
        npcRect(ctx, colors.outline, shoulderRight - 3, 17 + lift, 5, 8);
        npcRect(ctx, colors.shadow, shoulderRight - 2, 18 + lift, 3, 6);
        npcRect(ctx, colors.outline, shoulderRight - 1, 23 + lift, 4, 5);
        npcRect(ctx, colors.skinShadow, shoulderRight, 26 + lift, 2, 2);
    } else if (rightPlant) {
        npcRect(ctx, colors.outline, shoulderLeft - 1, 17 + lift, 5, 8);
        npcRect(ctx, colors.base, shoulderLeft, 18 + lift, 3, 6);
        npcRect(ctx, colors.outline, shoulderLeft - 2, 23 + lift, 4, 5);
        npcRect(ctx, colors.skinLight, shoulderLeft - 1, 26 + lift, 2, 2);
        npcRect(ctx, colors.outline, shoulderRight - 3, 19 + lift, 5, 8);
        npcRect(ctx, colors.shadow, shoulderRight - 2, 20 + lift, 3, 6);
        npcRect(ctx, colors.outline, shoulderRight - 1, 25 + lift, 4, 5);
        npcRect(ctx, colors.skinShadow, shoulderRight, 28 + lift, 2, 2);
    } else {
        npcRect(ctx, colors.outline, shoulderLeft - 1, 18 + lift, 5, 8);
        npcRect(ctx, colors.base, shoulderLeft, 19 + lift, 3, 6);
        npcRect(ctx, colors.outline, shoulderLeft - 2, 24 + lift, 4, 6);
        npcRect(ctx, colors.light, shoulderLeft - 1, 25 + lift, 2, 3);
        npcRect(ctx, colors.outline, shoulderLeft - 2, 28 + lift, 4, 3);
        npcRect(ctx, colors.skinLight, shoulderLeft - 1, 28 + lift, 2, 2);
        npcRect(ctx, colors.outline, shoulderRight - 3, 18 + lift, 5, 8);
        npcRect(ctx, colors.shadow, shoulderRight - 2, 19 + lift, 3, 6);
        npcRect(ctx, colors.outline, shoulderRight - 1, 24 + lift, 4, 6);
        npcRect(ctx, colors.shadow, shoulderRight, 25 + lift, 2, 3);
        npcRect(ctx, colors.outline, shoulderRight - 1, 28 + lift, 4, 3);
        npcRect(ctx, colors.skinShadow, shoulderRight, 28 + lift, 2, 2);
    }

    // Stepped collar -> shoulders -> chest -> waist avoids the previous
    // rectangular tunic. The diagonal sash makes the torso direction legible
    // even when a tablet or pack covers its center.
    npcRect(ctx, colors.outline, bodyLeft + 4, top, bodyRight - bodyLeft - 8, 2);
    npcRect(ctx, colors.outline, bodyLeft, top + 2, bodyRight - bodyLeft, 5);
    npcRect(ctx, colors.outline, bodyLeft + 1, top + 7, bodyRight - bodyLeft - 2, 7 - lift);
    npcRect(ctx, colors.outline, bodyLeft + 2, top + 14, bodyRight - bodyLeft - 4, 3 - lift);
    npcRect(ctx, colors.base, bodyLeft + 1, top + 3, bodyRight - bodyLeft - 2, 4);
    npcRect(ctx, colors.base, bodyLeft + 2, top + 7, bodyRight - bodyLeft - 4, 7 - lift);
    npcRect(ctx, colors.base, bodyLeft + 3, top + 14, bodyRight - bodyLeft - 6, 2 - lift);
    npcRect(ctx, colors.light, bodyLeft + 1, top + 3, 3, 9);
    npcRect(ctx, colors.shadow, bodyRight - 4, top + 4, 3, 10 - lift);
    // Collar, shoulder seam and narrow sash add material layers without
    // turning the torso into one high-contrast block.
    npcRect(ctx, colors.outline, bodyLeft + 4, top + 2, bodyRight - bodyLeft - 8, 3);
    npcRect(ctx, colors.accent, bodyLeft + 5, top + 3, bodyRight - bodyLeft - 10, 1);
    npcRect(ctx, colors.accent, bodyLeft + 3, 21 + lift, 3, 1);
    npcRect(ctx, colors.accent, bodyLeft + 5, 22 + lift, 3, 1);
    npcRect(ctx, colors.accent, bodyLeft + 7, 23 + lift, 3, 1);
    npcRect(ctx, colors.outline, bodyLeft + 2, 26, bodyRight - bodyLeft - 4, 3);
    npcRect(ctx, colors.accent, bodyLeft + 3, 27, bodyRight - bodyLeft - 6, 1);
    npcRect(ctx, colors.outline, bodyLeft + 2, 29, bodyRight - bodyLeft - 4, 2);
    npcRect(ctx, NPC_PIXEL_PALETTE.paper, 15, 27, 2, 2);

    // Every named identity gets a tiny fixed clasp/rivet placement. It keeps
    // duplicated occupations recognisable as the same role without making
    // named people literal palette-swapped clones.
    const identitySeed = spec.identitySeed || 0;
    const claspX = bodyLeft + 4 + (identitySeed % Math.max(1, bodyRight - bodyLeft - 9));
    npcRect(ctx, identitySeed % 2 ? colors.accent : NPC_PIXEL_PALETTE.paper, claspX, 25, 1, 1);

    if (spec.build === 'broad') {
        npcRect(ctx, colors.outline, shoulderLeft - 1, top + 2, 6, 3);
        npcRect(ctx, colors.light, shoulderLeft, top + 3, 4, 1);
        npcRect(ctx, colors.outline, shoulderRight - 4, top + 2, 6, 3);
        npcRect(ctx, colors.shadow, shoulderRight - 3, top + 3, 4, 1);
    }
}

function drawNpcHead(ctx, spec, colors, lift, phase) {
    const y = 5 + lift;
    npcRect(ctx, colors.outline, 12, y, 8, 1);
    npcRect(ctx, colors.outline, 10, y + 1, 12, 3);
    npcRect(ctx, colors.outline, 9, y + 4, 14, 3);
    npcRect(ctx, colors.outline, 10, y + 7, 12, 3);
    npcRect(ctx, colors.outline, 8, y + 5, 2, 4);
    npcRect(ctx, colors.outline, 22, y + 5, 2, 4);
    npcRect(ctx, colors.outline, 11, y + 10, 10, 2);
    npcRect(ctx, colors.skin, 11, y + 2, 10, 3);
    npcRect(ctx, colors.skin, 10, y + 5, 12, 4);
    npcRect(ctx, colors.skin, 11, y + 9, 10, 2);
    npcRect(ctx, colors.skinLight, 10, y + 3, 3, 5);
    npcRect(ctx, colors.skinShadow, 20, y + 4, 2, 6);
    npcRect(ctx, colors.hair, 11, y + 4, 4, 1);
    npcRect(ctx, colors.hair, 17, y + 4, 4, 1);
    npcRect(ctx, NPC_PIXEL_PALETTE.pearl, 12, y + (phase === 2 ? 5 : 6), 2, 1);
    npcRect(ctx, NPC_PIXEL_PALETTE.pearl, 19, y + 6, 1, 1);
    npcRect(ctx, colors.outline, 13, y + (phase === 2 ? 5 : 6), 1, 1);
    npcRect(ctx, colors.outline, 19, y + 6, 1, 1);
    npcRect(ctx, colors.skinShadow, 16, y + (phase === 2 ? 9 : 8), 2, 1);
    if (phase === 2) npcRect(ctx, colors.skinLight, 13, y + 9, 2, 1);

    if (spec.hairStyle === 'short' || spec.hairStyle === 'spiky') {
        npcRect(ctx, colors.hair, 10, y + 1, 12, 3);
        npcRect(ctx, colors.hair, 9, y + 4, 3, 3);
        npcRect(ctx, colors.hair, 20, y + 3, 3, 2);
        npcRect(ctx, colors.skinLight, 11, y + 4, 3, 1);
        if (spec.hairStyle === 'spiky') {
            npcRect(ctx, colors.hair, 10, y - 2, 3, 3);
            npcRect(ctx, colors.hair, 15, y - 3, 3, 4);
            npcRect(ctx, colors.hair, 20, y - 1, 3, 3);
        }
    } else if (spec.hairStyle === 'bob' || spec.hairStyle === 'long' || spec.hairStyle === 'braid') {
        npcRect(ctx, colors.hair, 10, y + 1, 12, 3);
        npcRect(ctx, colors.hair, 9, y + 3, 3, 7);
        npcRect(ctx, colors.hair, 21, y + 3, 2, 7);
        npcRect(ctx, colors.skinLight, 11, y + 4, 3, 1);
    }

    if (spec.build === 'broad' && !['helm', 'diver'].includes(spec.hat)) {
        npcRect(ctx, colors.hair, 11, y + 9, 3, 2);
        npcRect(ctx, colors.hair, 18, y + 9, 3, 2);
        npcRect(ctx, colors.hair, 13, y + 10, 6, 2);
    }

    drawNpcHat(ctx, spec, colors, y);
}

function drawNpcHat(ctx, spec, colors, headY) {
    const { hat } = spec;
    if (!hat) return;
    if (hat === 'cap') {
        npcRect(ctx, colors.outline, 9, headY - 1, 14, 4);
        npcRect(ctx, colors.base, 10, headY, 12, 2);
        npcRect(ctx, colors.accent, 8, headY + 2, 16, 2);
    } else if (hat === 'hood') {
        npcRect(ctx, colors.outline, 8, headY - 1, 16, 5);
        npcRect(ctx, colors.outline, 8, headY + 3, 4, 10);
        npcRect(ctx, colors.outline, 21, headY + 3, 3, 10);
        npcRect(ctx, colors.base, 9, headY, 14, 3);
        npcRect(ctx, colors.shadow, 9, headY + 3, 2, 8);
        npcRect(ctx, colors.light, 22, headY + 3, 1, 8);
    } else if (hat === 'wide') {
        npcRect(ctx, colors.outline, 7, headY, 18, 3);
        npcRect(ctx, colors.accent, 8, headY + 1, 16, 1);
        npcRect(ctx, colors.outline, 11, headY - 4, 10, 5);
        npcRect(ctx, colors.base, 12, headY - 3, 8, 3);
    } else if (hat === 'helm') {
        npcRect(ctx, colors.outline, 8, headY - 2, 16, 7);
        npcRect(ctx, NPC_PIXEL_PALETTE.metal, 9, headY - 1, 14, 5);
        npcRect(ctx, colors.light, 10, headY, 3, 3);
        npcRect(ctx, colors.outline, 15, headY - 4, 3, 5);
        npcRect(ctx, colors.accent, 16, headY - 3, 1, 3);
    } else if (hat === 'diver') {
        npcRect(ctx, colors.outline, 7, headY - 2, 18, 16);
        npcRect(ctx, NPC_PIXEL_PALETTE.metal, 8, headY - 1, 16, 14);
        npcRect(ctx, colors.outline, 10, headY + 2, 12, 8);
        npcRect(ctx, colors.accent, 11, headY + 3, 10, 6);
        npcRect(ctx, colors.shadow, 20, headY + 4, 1, 4);
    } else if (hat === 'leaf') {
        npcRect(ctx, colors.outline, 9, headY - 1, 14, 4);
        npcRect(ctx, colors.base, 10, headY, 12, 2);
        npcRect(ctx, colors.accent, 8, headY - 3, 4, 3);
        npcRect(ctx, colors.light, 20, headY - 4, 4, 4);
    } else if (hat === 'shell') {
        npcRect(ctx, colors.outline, 9, headY - 3, 14, 6);
        npcRect(ctx, colors.accent, 10, headY - 2, 12, 4);
        npcRect(ctx, colors.shadow, 12, headY - 2, 1, 4);
        npcRect(ctx, colors.shadow, 16, headY - 2, 1, 4);
        npcRect(ctx, colors.shadow, 20, headY - 1, 1, 3);
    } else if (hat === 'goggles') {
        npcRect(ctx, colors.outline, 9, headY + 4, 14, 4);
        npcRect(ctx, colors.accent, 10, headY + 5, 4, 2);
        npcRect(ctx, colors.accent, 18, headY + 5, 4, 2);
    } else if (hat === 'antlers') {
        npcRect(ctx, colors.outline, 10, headY - 4, 2, 6);
        npcRect(ctx, colors.outline, 21, headY - 4, 2, 6);
        npcRect(ctx, colors.accent, 8, headY - 4, 4, 2);
        npcRect(ctx, colors.accent, 21, headY - 4, 4, 2);
    } else if (hat === 'top') {
        npcRect(ctx, colors.outline, 8, headY, 16, 3);
        npcRect(ctx, colors.outline, 11, headY - 4, 10, 5);
        npcRect(ctx, colors.base, 12, headY - 3, 8, 2);
        npcRect(ctx, colors.accent, 12, headY - 1, 8, 1);
    } else if (hat === 'crown') {
        npcRect(ctx, colors.outline, 9, headY - 3, 14, 6);
        npcRect(ctx, colors.accent, 10, headY - 2, 12, 4);
        npcRect(ctx, colors.outline, 11, headY - 4, 3, 3);
        npcRect(ctx, colors.outline, 18, headY - 4, 3, 3);
        npcRect(ctx, NPC_PIXEL_PALETTE.pearl, 12, headY - 3, 1, 1);
        npcRect(ctx, NPC_PIXEL_PALETTE.pearl, 19, headY - 3, 1, 1);
    } else if (hat === 'coral') {
        npcRect(ctx, colors.outline, 9, headY - 2, 14, 5);
        npcRect(ctx, colors.base, 10, headY - 1, 12, 3);
        npcRect(ctx, colors.accent, 9, headY - 4, 2, 3);
        npcRect(ctx, colors.accent, 14, headY - 3, 2, 2);
        npcRect(ctx, colors.accent, 21, headY - 4, 2, 3);
    }
}

function drawNpcFrontAccessory(ctx, spec, colors, lift, phase) {
    const y = 20 + lift;
    switch (spec.accessory) {
        case 'medic':
            npcRect(ctx, colors.accent, 14, y, 5, 5);
            npcRect(ctx, colors.base, 16, y, 1, 5);
            npcRect(ctx, colors.base, 14, y + 2, 5, 1);
            npcRect(ctx, colors.outline, 21, y + 5, 6, 7);
            npcRect(ctx, colors.shadow, 22, y + 6, 4, 5);
            break;
        case 'compass':
            npcRect(ctx, colors.outline, 14, y, 6, 6);
            npcRect(ctx, colors.accent, 15, y + 1, 4, 4);
            npcRect(ctx, colors.outline, phase === 1 ? 16 : phase === 3 ? 18 : 17, y + 1, 1, 3);
            break;
        case 'tank':
            npcRect(ctx, NPC_PIXEL_PALETTE.metal, 13, y + 2, 6, 3);
            npcRect(ctx, colors.accent, 15, y + 3, 2, 1);
            break;
        case 'tablet':
        case 'scroll':
        case 'map': {
            const paper = spec.accessory === 'tablet' ? NPC_PIXEL_PALETTE.metal : NPC_PIXEL_PALETTE.paper;
            npcRect(ctx, colors.outline, 11, y + 2, 11, 8);
            npcRect(ctx, paper, 12, y + 3, 9, 6);
            npcRect(ctx, colors.shadow, 14, y + 4, 5, 1);
            npcRect(ctx, colors.shadow, 13, y + 6, 6, 1);
            break;
        }
        case 'binoculars':
            npcRect(ctx, colors.outline, 10, 10 + lift, 13, 4);
            npcRect(ctx, colors.accent, 11, 11 + lift, 4, 2);
            npcRect(ctx, colors.accent, 18, 11 + lift, 4, 2);
            break;
        case 'basket':
            npcRect(ctx, colors.outline, 22, y + 5, 7, 8);
            npcRect(ctx, NPC_PIXEL_PALETTE.paper, 23, y + 7, 5, 5);
            npcRect(ctx, colors.accent, 24, y + 4, 3, 3);
            break;
        case 'lantern':
            npcRect(ctx, colors.outline, 23, y + 2, 7, 10);
            npcRect(ctx, NPC_PIXEL_PALETTE.flame, 24, y + 5, 5, 5);
            npcRect(ctx, NPC_PIXEL_PALETTE.flameCore, phase === 1 ? 25 : 26, y + 6, 1, 3);
            npcRect(ctx, colors.outline, 25, y, 3, 3);
            break;
        case 'tongs':
            npcRect(ctx, NPC_PIXEL_PALETTE.metal, 22, y + 2, 2, 10);
            npcRect(ctx, NPC_PIXEL_PALETTE.metal, 26, y + 2, 2, 10);
            npcRect(ctx, colors.outline, 23, y + 9, 4, 2);
            npcRect(ctx, colors.accent, 24, y + 1, 3, 3);
            break;
        case 'flora':
            npcRect(ctx, colors.outline, 23, y, 3, 12);
            npcRect(ctx, NPC_PIXEL_PALETTE.paper, 24, y + 1, 1, 10);
            npcRect(ctx, colors.accent, 20, y + 1, 5, 3);
            npcRect(ctx, colors.light, 24, y + 4, 5, 3);
            break;
        case 'chime':
            npcRect(ctx, colors.accent, 23, y, 6, 2);
            npcRect(ctx, NPC_PIXEL_PALETTE.metal, 24, y + 2, 1, 8);
            npcRect(ctx, NPC_PIXEL_PALETTE.metal, 27, y + 2, 1, 10);
            break;
        case 'cards':
            npcRect(ctx, colors.outline, 12, y + 2, 5, 7);
            npcRect(ctx, NPC_PIXEL_PALETTE.paper, 13, y + 3, 3, 5);
            npcRect(ctx, colors.outline, 18, y + 1, 5, 7);
            npcRect(ctx, colors.accent, 19, y + 2, 3, 5);
            break;
        case 'pearls':
            for (let x = 11; x <= 20; x += 3) npcRect(ctx, NPC_PIXEL_PALETTE.pearl, x, y, 2, 2);
            break;
        case 'runner':
            npcRect(ctx, colors.accent, 10, y + 7, 12, 2);
            npcRect(ctx, NPC_PIXEL_PALETTE.metal, 15, y + 6, 3, 4);
            break;
        default:
            break;
    }

    if (['spear', 'starStaff', 'trident', 'torch', 'hammer'].includes(spec.accessory)) {
        npcRect(ctx, colors.skin, 24, y + 4, 3, 3);
    }
}

function drawUnifiedNpcFrame(spec, phase) {
    const canvas = document.createElement('canvas');
    canvas.width = NPC_SPRITE_STANDARD.width;
    canvas.height = NPC_SPRITE_STANDARD.height;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const colors = npcColors(spec);
    const lift = phase === 2 ? -1 : 0;

    drawActorContactShadow(ctx);
    drawNpcBackLayer(ctx, spec, colors, lift, phase);
    drawNpcLegs(ctx, spec, colors, phase);
    drawNpcBody(ctx, spec, colors, lift, phase);
    drawNpcHead(ctx, spec, colors, lift, phase);
    drawNpcFrontAccessory(ctx, spec, colors, lift, phase);
    drawActorContactLip(ctx);
    return softenActorInteriorInk(canvas);
}

function npcIdentitySeed(id) {
    const identity = String(id || 'custom-npc');
    let seed = 0;
    for (let i = 0; i < identity.length; i++) {
        seed = (seed * 31 + identity.charCodeAt(i)) >>> 0;
    }
    return seed;
}

export function createUnifiedNpcVariant(id, overrideSpec = null) {
    const baseSpec = overrideSpec || GENERATED_NPC_SPECS[id] || NPC_VARIANT_CONFIGS[id];
    if (!baseSpec) return null;
    const spec = { ...baseSpec, identitySeed: npcIdentitySeed(id) };
    const colors = npcColors(spec);
    const frames = Array.from(
        { length: NPC_SPRITE_STANDARD.frameCount },
        (_, phase) => drawUnifiedNpcFrame(spec, phase),
    );
    return {
        family: 'unique',
        spriteStandard: NPC_SPRITE_STANDARD.id,
        accent: colors.accent,
        w: NPC_SPRITE_STANDARD.width,
        h: NPC_SPRITE_STANDARD.height,
        frames,
        portrait: frames[0],
        frameDuration: 0.28,
        floatAmplitude: 0,
        floatSpeed: 1.8,
    };
}

// The original tropical sources are composite scene renders, not clean prop
// cut-outs. They contain neighbouring art at the sheet edges and broad opaque
// lagoon-colour rectangles. Crop the unrelated neighbours, then chroma-key the
// water so the production prop sits naturally on World._drawLagoonWater.
const TROPICS_PROP_SOURCE_CROPS = {
    tropicsLilyCluster: { left: 55, right: 110, bottom: 20 },
    tropicsRuins: { right: 40 },
    tropicsRuinWall: { left: 285, right: 125, bottom: 8 },
};
const TROPICS_LAGOON_MATTE_KEYS = new Set([
    'tropicsLilyCluster',
    'tropicsRuins',
    'tropicsRuinWall',
]);

// The first generated sheet mixes terrain examples with individual objects.
// After component extraction and terrain-swatch filtering, these stable
// semantic names describe the small decor silhouettes actually authored into
// the world. World placement refers to names, not incidental array offsets.
const AI_DECOR_SOURCE_INDICES = {
    purpleCrystal: 0,
    cyanCrystal: 1,
    roseCrystal: 2,
    violetCrystal: 3,
    handcart: 4,
    tallMushrooms: 5,
    mushroomCluster: 6,
    vineCurtain: 7,
    vineSprigA: 8,
    vineSprigB: 9,
    vineSprigC: 10,
    supplyStand: 11,
    barrel: 12,
    brokenCart: 13,
    darkBarrel: 14,
    treasurePair: 15,
    roundTree: 16,
    orchardTree: 17,
    basket: 18,
    stoneWell: 19,
    wideBarrel: 20,
    chestPair: 21,
    fruitBasket: 22,
    marketShelf: 23,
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

function removeLagoonColorMatte(image) {
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(image, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imageData.data;
    const removedLagoon = new Uint8Array(canvas.width * canvas.height);

    // Calibrated against the three authored lagoon composites. This removes
    // only their blue-green water range; greens, stone, pink accents, dark
    // outlines, reflections, roots and cyan highlight rims remain intact.
    for (let i = 0; i < pixels.length; i += 4) {
        const r = pixels[i];
        const g = pixels[i + 1];
        const b = pixels[i + 2];
        const a = pixels[i + 3];
        const lagoonPixel = a > 0
            && r <= 45
            && g >= 70 && g <= 190
            && b >= 80 && b <= 205
            && g > r * 1.8
            && b > r * 1.8
            && b - g >= -55 && b - g <= 80;
        if (lagoonPixel) {
            pixels[i + 3] = 0;
            removedLagoon[i / 4] = 1;
        }
    }

    // The lagoon panels carry a one-pixel cyan/white keyline around the
    // removed water rectangle. Outlining the remaining alpha faithfully
    // turned that keyline into the huge L/U frame visible in the swamp. Erase
    // the complete two-pixel edge-connected halo around the detected matte;
    // the later external-contour pass then rebuilds only real prop edges.
    const sourceAlpha = new Uint8Array(canvas.width * canvas.height);
    for (let index = 0; index < sourceAlpha.length; index++) {
        sourceAlpha[index] = pixels[index * 4 + 3];
    }
    for (let y = 0; y < canvas.height; y++) {
        for (let x = 0; x < canvas.width; x++) {
            const index = y * canvas.width + x;
            if (!sourceAlpha[index]) continue;
            let touchesLagoon = false;
            for (let dy = -2; dy <= 2 && !touchesLagoon; dy++) {
                for (let dx = -2; dx <= 2; dx++) {
                    const nx = x + dx;
                    const ny = y + dy;
                    if (nx < 0 || ny < 0 || nx >= canvas.width || ny >= canvas.height) continue;
                    if (removedLagoon[ny * canvas.width + nx]) {
                        touchesLagoon = true;
                        break;
                    }
                }
            }
            if (!touchesLagoon) continue;
            const offset = index * 4;
            pixels[offset] = 0;
            pixels[offset + 1] = 0;
            pixels[offset + 2] = 0;
            pixels[offset + 3] = 0;
        }
    }

    ctx.putImageData(imageData, 0, 0);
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
            bboxes.push({ id: compId, x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, size });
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
        const cellCtx = cell.getContext('2d', { willReadFrequently: true });
        cellCtx.imageSmoothingEnabled = false;
        const cellData = cellCtx.createImageData(b.w, b.h);
        for (let y = 0; y < b.h; y++) {
            for (let x = 0; x < b.w; x++) {
                const sourceIndex = (b.y + y) * width + (b.x + x);
                if (comp[sourceIndex] !== b.id) continue;
                const sourcePixel = sourceIndex * 4;
                const targetPixel = (y * b.w + x) * 4;
                cellData.data[targetPixel] = data[sourcePixel];
                cellData.data[targetPixel + 1] = data[sourcePixel + 1];
                cellData.data[targetPixel + 2] = data[sourcePixel + 2];
                cellData.data[targetPixel + 3] = data[sourcePixel + 3];
            }
        }
        cellCtx.putImageData(cellData, 0, 0);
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

function extractAiDecorSprites(image) {
    return extractSpriteGridDetailed(image).filter((entry) => {
        const aspect = entry.w / Math.max(1, entry.h);
        const fill = entry.size / Math.max(1, entry.w * entry.h);

        // Both generated environment sheets contain full square terrain
        // samples alongside real object silhouettes. Treating those samples
        // as props produced conspicuous 28x28 stone/water squares in the
        // world (including one beside Elara). Keep compact objects such as
        // chests and barrels, but reject large, nearly-solid tile swatches.
        const isTerrainSwatch =
            entry.w >= 64 &&
            entry.h >= 64 &&
            aspect >= 0.76 &&
            aspect <= 1.32 &&
            fill >= 0.82;
        return !isTerrainSwatch;
    }).map((entry) => fitSpriteToBox(entry.canvas, 28, 28));
}

function buildAiDecorCatalog(...images) {
    const pool = images.flatMap((image) => extractAiDecorSprites(image));
    return Object.fromEntries(
        Object.entries(AI_DECOR_SOURCE_INDICES)
            .filter(([, index]) => !!pool[index])
            .map(([key, index]) => [key, normalizeWorldSprite(pool[index], {
                alphaGate: 80,
                presentationScale: 1,
            })]),
    );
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

function cropSourceMargins(image, margins = null) {
    if (!image || !margins) return image;
    const left = Math.max(0, Math.floor(margins.left || 0));
    const top = Math.max(0, Math.floor(margins.top || 0));
    const right = Math.max(0, Math.floor(margins.right || 0));
    const bottom = Math.max(0, Math.floor(margins.bottom || 0));
    const width = Math.max(1, image.width - left - right);
    const height = Math.max(1, image.height - top - bottom);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d').drawImage(image, left, top, width, height, 0, 0, width, height);
    return canvas;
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
    const generatedNpcEntries = Object.entries(GENERATED_NPC_SPECS);
    const [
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
        ...environmentEntries.map(([, src]) => loadImage(src)),
    ]);

    const enemyImages = runtimeImages.slice(0, enemyEntries.length);
    const environmentImages = runtimeImages.slice(enemyEntries.length);
    const enemySheets = Object.fromEntries(
        enemyEntries.map(([kind, config], index) => [
            kind,
            new SpriteSheet(enemyImages[index], config.frameW, config.frameH),
        ]),
    );
    const npcGeneratedVariants = Object.fromEntries(
        generatedNpcEntries.map(([id]) => [
            id,
            createUnifiedNpcVariant(id),
        ]),
    );
    const environmentProps = Object.fromEntries(
        environmentEntries.map(([key], index) => {
            let img = environmentImages[index];
            if (key === 'carnivalTent') {
                img = createTidewornCarnivalTent();
            }
            // Round 5 — known-bug #10 (Tropics matte edge). Tropics props
            // (palms/lilies/ruins) shipped with a soft anti-aliased rim
            // that read as a halo against the lagoon. Pixel art shouldn't
            // have AA edges, so snap any alpha < ALPHA_GATE_THRESHOLD to 0
            // for the tropics sprites only — leaves other props (which may
            // genuinely use partial alpha for shadows) untouched.
            if (key.startsWith('tropics')) {
                img = cropSourceMargins(img, TROPICS_PROP_SOURCE_CROPS[key]);
                if (TROPICS_LAGOON_MATTE_KEYS.has(key)) {
                    img = removeLagoonColorMatte(img);
                    // Generated composites also carry a hairline pale crop
                    // frame. It was almost invisible at source resolution,
                    // but reciprocal pixel snapping correctly made that line
                    // a full native texel. Flood only the edge-connected light
                    // matte before density normalization; interior bone/cyan
                    // highlights remain authored material.
                    img = removeEdgeMatte(img, { mode: 'light', threshold: 50 });
                }
                img = gateAlphaEdges(img, 96);
            }
            // Generated premium landmarks already use the authored palette on
            // disk. Normalize inherited foliage/biome cut-outs at runtime so
            // every world prop shares hard alpha and the same 32-colour
            // material language as terrain, characters, and landmarks.
            if (!environmentEntries[index][1].includes('/premium/runtime/')) {
                const presentationScale = LEGACY_PROP_PRESENTATION_SCALE[key] ?? 1;
                img = normalizeWorldSprite(img, {
                    alphaGate: key === 'carnivalTent' ? 1 : 80,
                    unifyFields: key !== 'carnivalTent',
                    presentationScale,
                    // Canyon caves are valid U-shaped silhouettes, so the
                    // three-sided source-frame invariant is reserved for the
                    // known lagoon composites that actually carried crop
                    // rectangles. Other legacy families are still visually
                    // audited by the atlas at their reciprocal density.
                    rejectCropFrames: TROPICS_LAGOON_MATTE_KEYS.has(key),
                    assetId: key,
                });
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
    const boatmanSourceFrames = extractBoatmanFrames(boatmanIdleImage);
    // The source's second figure is a paddling/action pose, not an adjacent
    // idle frame. Cycling between it and the upright pose made every boatman
    // fallback snap between incompatible silhouettes twice a second. Keep
    // the grounded upright figure for world NPCs; subtle bobbing still gives
    // them motion without inventing a broken two-frame animation.
    const boatmanIdleFrames = boatmanSourceFrames.slice(0, 1);
    const npcVariants = Object.fromEntries(
        Object.entries(NPC_VARIANT_CONFIGS).map(([key]) => [
            key,
            createUnifiedNpcVariant(key),
        ]),
    );

    return {
        playerSheet: new SpriteSheet(
            createUnifiedPlayerSpriteSheet(),
            PLAYER_SPRITE_STANDARD.width,
            PLAYER_SPRITE_STANDARD.height,
        ),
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
        slashSheet: new SpriteSheet(preparePlayerSlashEffect(slashImage), 48, 48),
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
        aiDecorProps: buildAiDecorCatalog(aiSheet1Image),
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
