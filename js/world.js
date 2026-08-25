import { TILE } from './constants.js?v=20260525-r10-codex-echo';

const SOLID = new Set([0, 1, 6, 7, 8]);
const SOLID_BOAT = new Set([2, 3, 4, 5, 6, 7, 8]);

// Single source of truth for the traversable stepping-pad route through the
// Sunken Tropics. Exported so placement QA can prove that large foreground
// art never hides the route.
export const TROPICS_ROUTE_WAYPOINTS = Object.freeze([
    [76, 57],
    [75, 59],
    [74, 62],
    [72, 63],
    [69, 67],
    [66, 70],
    [63, 74],
]);

// World-authored hero sites. These are deliberately map contracts rather
// than camera-side decorations: each landmark owns a dry precinct, a readable
// approach lane and a biome-specific floor motif. Keeping the data here lets
// placement QA prove that a future prop shuffle cannot turn a sanctuary back
// into an asset pasted onto arbitrary terrain.
const freezeSite = (site) => Object.freeze({
    ...site,
    center: Object.freeze(site.center),
    precinct: Object.freeze(site.precinct),
    approach: Object.freeze({
        ...site.approach,
        from: Object.freeze(site.approach.from),
        to: Object.freeze(site.approach.to),
    }),
});

export const AUTHORED_SITE_CONTRACTS = Object.freeze({
    driftmere: Object.freeze([
        freezeSite({
            id: 'starfall-shrine', propKey: 'starfallCrystalShrine',
            center: [28, 29], motif: 'starfall-court',
            precinct: { rx: 5.5, ry: 4.2, elevationPolicy: 'inherit', material: 'sea-glass-star-pavers' },
            approach: { from: [28, 36], to: [28, 33], material: 'keeper-stone', width: 0.82 },
        }),
        freezeSite({
            id: 'driftwood-lantern-arch', propKey: 'driftwoodLanternArch',
            center: [42, 34], motif: 'driftwood-threshold',
            precinct: { rx: 5.7, ry: 3.8, elevationPolicy: 'inherit', material: 'tidewood-threshold' },
            approach: { from: [42, 39], to: [42, 37], material: 'tidewood-planks', width: 0.78 },
        }),
    ]),
    frontier: Object.freeze([
        freezeSite({
            id: 'tropics-west-ruins', propKey: 'tropicsRuins',
            center: [52, 66], motif: 'moss-ruin-court',
            precinct: { rx: 7.5, ry: 4.6, elevationPolicy: 'inherit', material: 'moss-ruin-pavers' },
            approach: { from: [47, 59], to: [50, 62], material: 'moss-pavers', width: 1.05 },
        }),
        freezeSite({
            id: 'tropics-east-wall', propKey: 'tropicsRuinWall',
            center: [88, 66], motif: 'moss-ruin-court',
            precinct: { rx: 5.8, ry: 4.2, elevationPolicy: 'inherit', material: 'moss-ruin-pavers' },
            approach: { from: [96, 60], to: [92, 63], material: 'moss-pavers', width: 1.0 },
        }),
        freezeSite({
            id: 'moon-lotus-sanctuary', propKey: 'moonLotusSanctuary',
            center: [58, 58], motif: 'moon-lotus-court',
            precinct: { rx: 5.4, ry: 4.0, elevationPolicy: 'inherit', material: 'moon-tide-inlay' },
            approach: { from: [49, 58], to: [54, 58], material: 'lotus-stones', width: 1.05 },
        }),
        freezeSite({
            id: 'amberwake-wind-harp', propKey: 'windHarpSanctuary',
            center: [70, 50], motif: 'wind-compass-court',
            precinct: { rx: 6.2, ry: 4.3, elevationPolicy: 'inherit', material: 'wind-compass-scrape' },
            approach: { from: [62, 50], to: [66, 50], material: 'windworn-stones', width: 1.0 },
        }),
    ]),
    submerged: Object.freeze([
        freezeSite({
            id: 'tidelight-orrery', propKey: 'tidelightOrrery',
            center: [18, 40], motif: 'orrery-vault-floor',
            precinct: { rx: 5.2, ry: 3.6, elevationPolicy: 'inherit', material: 'aether-circuit-masonry' },
            approach: { from: [18, 35], to: [18, 37], material: 'aether-circuit', width: 0.72 },
        }),
    ]),
});

const BIOMES = Object.freeze({
    driftmere: {
        key: 'driftmere',
        label: 'DRIFTMERE ISLE',
        hudLabel: 'DRIFTMERE',
        accent: '#8effec',
    },
    desert: {
        key: 'desert',
        label: 'AMBERWAKE DESERT',
        hudLabel: 'AMBERWAKE',
        accent: '#ffd27b',
    },
    canyon: {
        key: 'canyon',
        label: 'RUST-ROCK CANYONS',
        hudLabel: 'RUST-ROCK',
        accent: '#ff9a70',
    },
    salt: {
        key: 'salt',
        label: 'SHIMMERING SALT FLATS',
        hudLabel: 'SALT FLATS',
        accent: '#dff6ff',
    },
    tropics: {
        key: 'tropics',
        label: 'SUNKEN TROPICS',
        hudLabel: 'TROPICS',
        accent: '#6fffd5',
    },
    burnt: {
        key: 'burnt',
        label: 'BURNT PLAINS',
        hudLabel: 'BURNT PLAINS',
        accent: '#ff7a4a',
    },
    steppe: {
        key: 'steppe',
        label: 'DUSTSTEPPE WILDS',
        hudLabel: 'DUSTSTEPPE',
        accent: '#c8b06a',
    },
    // Submerged Ruins endgame realm — drowned cathedral built by the Four
    // Masters, gated behind the three pillars + the Sunken Relic. Deep
    // teal palette with aether-cyan accents. Solitary, sacred, claustrophobic.
    ruins: {
        key: 'ruins',
        label: 'SUBMERGED RUINS',
        hudLabel: 'SUBMERGED',
        accent: '#7fe5ff',
    },
});

function rectsOverlap(a, b) {
    return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
    );
}

function pointInEllipse(x, y, cx, cy, rx, ry) {
    const dx = (x - cx) / rx;
    const dy = (y - cy) / ry;
    return dx * dx + dy * dy <= 1;
}

function ellipseDistance(x, y, cx, cy, rx, ry) {
    const dx = (x - cx) / rx;
    const dy = (y - cy) / ry;
    return Math.sqrt(dx * dx + dy * dy);
}

export class World {
    constructor(assets, realmId = 'driftmere') {
        this.assets = assets;
        this.entityColliders = [];
        // Three valid realms now: driftmere (opening), frontier (mid), and
        // submerged (endgame). Anything else falls back to driftmere.
        this.realmId = (realmId === 'frontier' || realmId === 'submerged')
            ? realmId
            : 'driftmere';

        if (this.realmId === 'frontier') {
            this._setupFrontier();
        } else if (this.realmId === 'submerged') {
            this._setupSubmerged();
        } else {
            this._setupDriftmere();
        }

        this.pixelW = this.cols * TILE;
        this.pixelH = this.rows * TILE;

        this.map = this._buildMap();
        this.decorProps = this._buildDecorProps();
        this.structures = this._buildStructures();
        this.propColliders = this._buildPropColliders();

        this.noise = [];
        for (let row = 0; row < this.rows; row++) {
            this.noise[row] = [];
            for (let col = 0; col < this.cols; col++) {
                this.noise[row][col] = this._hash(col, row);
            }
        }
    }

    _setupDriftmere() {
        this.realmLabel = 'DRIFTMERE ISLE';
        this.mapTitle = 'DRIFTMERE ISLE';

        this.rows = 72;
        this.cols = 104;

        // Player must spawn far enough from Elara that they have clear walking
        // space in any cardinal direction. Elara stands at (28*TILE, 32*TILE),
        // so the start arrival sits 4 tiles south + same column -- ~96 px clear
        // both south and east. Earlier (24*TILE, 34*TILE) felt wedged because
        // Elara was directly NE of the spawn at ~71 px and blocked walking up.
        this.arrivalPoints = {
            start: { x: 24 * TILE, y: 38 * TILE },
            fromFrontier: { x: 58 * TILE, y: 32 * TILE },
        };
        this.playerSpawn = { ...this.arrivalPoints.start };
        this.elaraSpawn = { x: 28 * TILE, y: 32 * TILE };
        this.boatmanSpawn = { x: 46 * TILE, y: 59 * TILE };
        this.boatSpawn = { x: 44 * TILE, y: 63 * TILE };
        this.tombstoneSpawn = { x: 22 * TILE, y: 36 * TILE };
        this.treasureChestSpawn = null;
        this.pillarSpawns = [];
        this.sandwormSpawn = null;

        this.bridgeFocus = { x: 65 * TILE + 8, y: 32 * TILE + 8 };
        this.scoutFocus = { x: 24 * TILE + 8, y: 34 * TILE + 8 };
        this.portalDefs = [
            {
                id: 'amberwake-gate',
                x: 65 * TILE + 8,
                y: 32 * TILE + 14,
                targetRealmId: 'frontier',
                arrivalKey: 'fromDriftmere',
                prompt: 'E: ENTER AMBERWAKE GATE',
                markerType: 'portal',
            },
        ];
        this.portalFocus = { x: 65 * TILE + 8, y: 32 * TILE + 8 };
        this.eastIsleThreshold = Number.POSITIVE_INFINITY;

        this.landmarks = {
            camp: { x: 24 * TILE + 8, y: 34 * TILE + 8, label: 'STARFALL CAMP' },
            portal: { x: 65 * TILE + 8, y: 32 * TILE + 8, label: 'AMBERWAKE GATE' },
            lighthouse: { x: 78 * TILE + 8, y: 46 * TILE + 8, label: 'DRIFT LANTERN' },
            southCamp: { x: 48 * TILE + 8, y: 60 * TILE + 8, label: 'TIDEBREAK CAMP' },
            wreck: { x: 86 * TILE + 8, y: 36 * TILE + 8, label: 'NORTHWIND WRECK' },
            // Round 5 — North Cove (CC-38) + Memorial Alcove (CC-42).
            // These read as small named destinations on the fullscreen
            // map without requiring new terrain — they sit on existing
            // procedural tiles and act as story anchors.
            northCove: { x: 18 * TILE + 8, y: 14 * TILE + 8, label: 'NORTH COVE' },
            memorial: { x: 26 * TILE + 8, y: 40 * TILE + 8, label: 'KEEPERS ALCOVE' },
        };

        this.fixedEnemySpawns = [
            { kind: 'blightworm', x: 43 * TILE + 2, y: 21 * TILE + 2 },
            { kind: 'blightworm', x: 48 * TILE + 2, y: 42 * TILE + 2 },
            { kind: 'blightworm', x: 62 * TILE + 2, y: 24 * TILE + 2 },
            { kind: 'blightworm', x: 65 * TILE + 2, y: 37 * TILE + 2 },
        ];

        this.enemySpawnNodes = [
            { kind: 'blightworm', x: 47 * TILE + 8, y: 22 * TILE + 8, interval: 11, maxAlive: 3, leashRadius: 80, activationRadius: 260 },
            { kind: 'blightworm', x: 62 * TILE + 8, y: 38 * TILE + 8, interval: 10, maxAlive: 3, leashRadius: 80, activationRadius: 260 },
            { kind: 'blightworm', x: 36 * TILE + 8, y: 18 * TILE + 8, interval: 12, maxAlive: 2, leashRadius: 72, activationRadius: 240 },
            { kind: 'blightworm', x: 52 * TILE + 8, y: 46 * TILE + 8, interval: 12, maxAlive: 2, leashRadius: 72, activationRadius: 240 },
            // Southern peninsula wilds
            { kind: 'blightworm', x: 30 * TILE + 8, y: 58 * TILE + 8, interval: 12, maxAlive: 2, leashRadius: 76, activationRadius: 250 },
            { kind: 'blightworm', x: 52 * TILE + 8, y: 62 * TILE + 8, interval: 11, maxAlive: 3, leashRadius: 80, activationRadius: 260 },
            // Eastern archipelago stragglers
            { kind: 'blightworm', x: 83 * TILE + 8, y: 40 * TILE + 8, interval: 14, maxAlive: 2, leashRadius: 72, activationRadius: 240 },
        ];

        this.loreStoneSpawns = [
            { id: 'lore-driftmere-01', x: 18 * TILE + 8, y: 28 * TILE + 14, title: 'WEATHERED STELE', body: 'FIRST KEEPERS LIT THE DRIFT LANTERNS HERE. THE ISLE REMEMBERS EVERY LOSS.' },
            { id: 'lore-driftmere-02', x: 36 * TILE + 8, y: 17 * TILE + 14, title: 'MOSSY STONE', body: 'ELARA WAS BORN BENEATH STARFALL SKY. SHE SAW THE AMBERWAKE RISE AS A CHILD.' },
            { id: 'lore-driftmere-03', x: 51 * TILE + 8, y: 19 * TILE + 14, title: 'CRACKED RUNE', body: 'WHERE THE SEA MEETS THE SAND, OLD MAGIC STILL WALKS. TREAD QUIET OR BE SEEN.' },
            { id: 'lore-driftmere-04', x: 72 * TILE + 8, y: 24 * TILE + 14, title: 'WORN MARKER', body: 'THE SANDWORM WAS ONCE A GUARDIAN. NOW IT HUNGERS FOR THE LIGHT IT LOST.' },
            { id: 'lore-driftmere-05', x: 50 * TILE + 8, y: 46 * TILE + 14, title: 'SALT-BLEACHED SHARD', body: 'A PILGRIM FELL HERE. THEIR BLADE BECAME YOUR INHERITANCE.' },
            { id: 'lore-driftmere-06', x: 32 * TILE + 8, y: 56 * TILE + 14, title: 'CIRCLE STONE', body: 'THE OLD KEEPERS DANCED HERE BY STAR-LIGHT. THE TIDE REMEMBERS THEIR STEPS.' },
            { id: 'lore-driftmere-07', x: 86 * TILE + 8, y: 36 * TILE + 14, title: 'WRECKED HULL PLANK', body: 'HER NAME WAS THE NORTHWIND. SHE CARRIED TWELVE SOULS AND ONE STARFIRE LANTERN.' },
            { id: 'lore-driftmere-08', x: 62 * TILE + 8, y: 56 * TILE + 14, title: 'BROKEN FINGER PILLAR', body: 'SOUTH OF HERE THE ISLE DROPS INTO UNMAPPED DEPTHS. FEW RETURN FROM BELOW.' },
            // Round 4 — Aether-origin threading across Driftmere.
            { id: 'lore-driftmere-09', x: 41 * TILE + 8, y: 27 * TILE + 14, title: 'STAR-FALL MARKER',
              body: 'THE RAIN OF ECHOES STARTED HERE. SAILORS SAW IT AS GOLD WATER. CHILDREN SAW THEIR DREAMS WALKING.' },
            { id: 'lore-driftmere-10', x: 70 * TILE + 8, y: 60 * TILE + 14, title: 'SUNKEN BELL EPITAPH',
              body: 'A BELL OF AMBERWAKE ALLOY RESTS BELOW THESE TIDES. IT RINGS FOR EVERY KEEPER WHO STILL REMEMBERS THEIR NAME.' },
            { id: 'lore-driftmere-11', x: 19 * TILE + 8, y: 33 * TILE + 14, title: 'KEEPERS WHISPER',
              body: 'THE FOUR MASTERS WALKED HERE ONCE. ONE LEFT A BLADE. ONE LEFT A SONG. TWO LEFT WARNINGS.' },
            { id: 'lore-driftmere-12', x: 78 * TILE + 8, y: 51 * TILE + 14, title: 'ISLE-BORN STELE',
              body: 'DRIFTMERE WAS A SPLINTER OF ZENKORAH WHEN SHE BROKE. WHAT GROWS HERE STILL CARRIES HER WEATHER.' },
            // Round 5 — earnest, character-anchored additions. Compound
            // existing canon: Wormps + Four Masters + Rain of Echoes
            // + Northwind wreck. Tone Zelda / Earthbound / Mana.
            { id: 'lore-driftmere-13', x: 84 * TILE + 8, y: 38 * TILE + 14, title: 'NORTHWIND WIDOW STONE',
              body: 'ELARA WAS SEVEN WHEN THE NORTHWIND DID NOT COME BACK. HER MOTHER STEERED IT. THE LANTERN STILL BURNS BECAUSE OF HER.' },
            { id: 'lore-driftmere-14', x: 56 * TILE + 8, y: 26 * TILE + 14, title: 'WORMP-LINEAGE STONE',
              body: 'WORMPS AND THE FOUR MASTERS BOTH WOKE FROM THE RAIN OF ECHOES. ONE LEARNED TO SHAPE. ONE LEARNED TO REMEMBER.' },
            { id: 'lore-driftmere-15', x: 78 * TILE + 8, y: 44 * TILE + 14, title: 'DRIFT LANTERN VOW',
              body: 'EIGHTY YEARS THE LANTERN HAS NOT GONE OUT. KEEPERS COME AND GO. THE FLAME ASKS NOTHING BUT COMPANY.' },
            { id: 'lore-driftmere-16', x: 26 * TILE + 8, y: 40 * TILE + 14, title: 'MEMORIAL ALCOVE STONE',
              body: 'KEEPERS WHO FELL: TAREN. ROISIN. KAEL THE ELDER. MARENA OF THE NORTHWIND. ELARAS MOTHER. AND THOSE BEFORE WHO LEFT NO NAME.' },
            { id: 'lore-driftmere-17', x: 18 * TILE + 8, y: 14 * TILE + 14, title: 'NORTH COVE MARKER',
              body: 'WHERE THE TIDE TURNS GENTLE A FISHERS PATH USED TO RUN. FOLLOW THE FOAM. IT KNOWS THE WAY HOME.' },
            { id: 'lore-driftmere-18', x: 50 * TILE + 8, y: 36 * TILE + 14, title: 'KEEPERS RHYME',
              body: 'LIGHT THE LANTERN. CLOSE THE GATE. SING UNTIL THE TIDE FORGETS YOUR HURRY.' },
            // Round 5 cycle 2 — thin-zone fillers. Southern peninsula
            // had only a tide-medic + boatman; needed earnest texture.
            { id: 'lore-driftmere-19', x: 38 * TILE + 8, y: 65 * TILE + 14, title: 'FISHWIFE STONE',
              body: 'OLD JEZA SALTED HER NETS HERE FOR FORTY YEARS. THE FOG STILL TASTES LIKE HER COOKING.' },
            { id: 'lore-driftmere-20', x: 56 * TILE + 8, y: 67 * TILE + 14, title: 'SHELL CIRCLE STONE',
              body: 'CHILDREN BURY SECRETS HERE UNDER COCKLESHELLS. THE ISLE KEEPS THEM. THE ISLE NEVER TELLS.' },
            // Round 10 — Architect cycle 4. THE NAMING ECHOES. Lirien
            // biography across realms. R8 named her in Submerged; R10
            // cycle 2 gave her a response stele in Warden Hall; cycle 4
            // tells where she came from. This Driftmere stone establishes
            // origin: she washed up on this island as a child, was sent
            // to the Masters by the keepers. Compounds with the existing
            // canon (Fourth Master = Tidewarden was the one who received
            // her). Quiet west-shore placement — the foam stones are not
            // monuments, they are footnotes.
            { id: 'lore-driftmere-21', x: 14 * TILE + 8, y: 50 * TILE + 14, title: 'CHILD OF FOAM STONE',
              body: 'A CHILD WAS FOUND IN THE FOAM HERE. THE KEEPERS SENT HER SOUTH. THE FOURTH MASTER MET HER AT THE TIDE GATE. THIS WAS LONG BEFORE NAMES.' },
        ];

        this.shrineSpawns = [
            { id: 'shrine-driftmere-might', kind: 'might', x: 28 * TILE + 8, y: 30 * TILE + 14 },
            { id: 'shrine-driftmere-swift', kind: 'swift', x: 58 * TILE + 8, y: 34 * TILE + 14 },
            { id: 'shrine-driftmere-ward', kind: 'ward', x: 48 * TILE + 8, y: 58 * TILE + 14 },
        ];

        // Aether Font — a crystalline tide-shrine. Visible from spawn, placed
        // just east of Starfall Camp so the player bumps into it on the way
        // to everything else.
        this.aetherFontSpawns = [
            { id: 'aether-font-drift-01', x: 32 * TILE + 8, y: 30 * TILE + 14 },
        ];

        // Mnemoforge — a Zen'Korah respec altar. Tucked into the southern
        // beach where the existing Shardfang path naturally leads, so no new
        // traversal route is required.
        this.mnemoforgeSpawns = [
            { id: 'mnemoforge-drift-01', x: 24 * TILE + 8, y: 54 * TILE + 14 },
        ];

        this.crystalSpawns = [
            { id: 'crystal-drift-01', kind: 'tidestone', x: 14 * TILE + 8, y: 22 * TILE + 14 },
            { id: 'crystal-drift-02', kind: 'tidestone', x: 69 * TILE + 8, y: 41 * TILE + 14 },
            { id: 'crystal-drift-03', kind: 'tidestone', x: 17 * TILE + 8, y: 41 * TILE + 14 },
            { id: 'crystal-drift-04', kind: 'tidestone', x: 44 * TILE + 8, y: 60 * TILE + 14 },
            { id: 'crystal-drift-05', kind: 'tidestone', x: 58 * TILE + 8, y: 58 * TILE + 14 },
        ];

        // Round 8 — Pit Turn 4. SHROUD HOUR HIDDEN STONE. Only interactable
        // when the day-night cycle is in night phase (nightFactor > 0.5).
        // game.js skips drawing + interaction when it's day. Constellation
        // counts these in totalStones — raising the Lighthouse's "all read"
        // gate from 69 to 72.
        this.hiddenLoreStoneSpawns = [
            { id: 'lore-drift-shroud-01', x: 48 * TILE + 8, y: 18 * TILE + 14, title: 'NIGHT-FACING STELE',
              body: 'THE FIRST KEEPERS WAITED FOR DARK BEFORE SPEAKING. THEY SAID THE ISLE LISTENS LOUDER WHEN NO SUN IS WATCHING.' },
        ];

        this.npcSpawns = [
            {
                id: 'mira-tide-medic',
                name: 'Mira',
                title: 'Tide Medic',
                promptLabel: 'MIRA',
                variant: 'tide-medic',
                x: 51 * TILE,
                y: 59 * TILE,
                effect: { type: 'heal', cooldown: 42, toast: 'TIDE MEDIC PATCHED YOU UP' },
                dialog: {
                    ready: [
                        'Sit still. Driftmere salt keeps wounds honest, but I can keep them closed.',
                        'Breathe deep. I will stitch the worst of it and send you back out standing.',
                    ],
                    cooldown: [
                        'I already burned through my sea-thread on you. Give me {cooldown} seconds and I will be ready again.',
                    ],
                },
            },
            {
                id: 'cadrin-lantern-keeper',
                name: 'Cadrin',
                title: 'Lantern Keeper',
                promptLabel: 'CADRIN',
                variant: 'lantern-keeper',
                x: 75 * TILE,
                y: 46 * TILE,
                effect: {
                    type: 'buff',
                    buffId: 'ward',
                    buffName: 'LANTERN WARD',
                    duration: 55,
                    cooldown: 70,
                },
                dialog: {
                    ready: [
                        'The lighthouse is not just for ships. I feed it old ward-fire so the dark looks elsewhere.',
                        'Stand in the glow a moment. It will take the edge off the next hard hit.',
                    ],
                    cooldown: [
                        'The ward-flame is still gathering itself. Come back in {cooldown} seconds.',
                    ],
                },
            },
            {
                id: 'nyra-wayfinder',
                name: 'Nyra',
                title: 'Wayfinder',
                promptLabel: 'NYRA',
                variant: 'ember-guide',
                // Round 10 hotfix — was (61, 30), 4 tiles west / 2 tiles north
                // of the Amberwake Gate portal at (65, 32). Too close;
                // blocked the portal approach. Moved well west into open
                // ground so the gate vicinity reads as a portal, not an NPC
                // staging area.
                x: 54 * TILE,
                y: 28 * TILE,
                effect: {
                    type: 'buff',
                    buffId: 'swift',
                    buffName: 'WAYFINDER STEP',
                    duration: 45,
                    cooldown: 64,
                },
                dialog: {
                    ready: [
                        'The old courier road still snakes past this gate even if the sand pretends otherwise.',
                        'Take this wind-mark. It lightens your step when the dunes start lying.',
                    ],
                    cooldown: [
                        'Keep the pace I gave you. I can freshen it again in {cooldown} seconds.',
                    ],
                },
            },
            {
                id: 'eamon-wreck-diver',
                name: 'Eamon',
                title: 'Wreck Diver',
                promptLabel: 'EAMON',
                variant: 'moss-fisher',
                x: 84 * TILE,
                y: 37 * TILE,
                effect: {
                    type: 'xp',
                    amount: 40,
                    toast: 'NORTHWIND NOTES SHARED',
                    once: true,
                    requireAbility: true,
                },
                dialog: {
                    ready: [
                        'Pulled these route notes from the Northwind wreck. Currents, shoals, ambush coves.',
                        'Take them. Knowing where not to drown is worth more than coin out here.',
                    ],
                    locked: [
                        'I can give you the notes, but they will only matter once the relic wakes your memory for them.',
                    ],
                    used: [
                        'Already gave you every note that was not rotten. The rest belongs to the sea.',
                    ],
                },
            },
            {
                id: 'suri-stone-reader',
                name: 'Suri',
                title: 'Stone Reader',
                promptLabel: 'SURI',
                variant: 'glow-warden',
                x: 33 * TILE,
                y: 55 * TILE,
                effect: {
                    type: 'buff',
                    buffId: 'might',
                    buffName: 'KEEPER RHYTHM',
                    duration: 45,
                    cooldown: 64,
                },
                dialog: {
                    ready: [
                        'These stones remember the keepers battle-hymns.',
                        'Touch the circle and let the old rhythm harden your swing.',
                    ],
                    cooldown: [
                        'The circle is still ringing through your arms. Return in {cooldown} seconds.',
                    ],
                },
            },
            {
                id: 'tovin-tide-cartographer',
                name: 'Tovin',
                title: 'Tide Cartographer',
                promptLabel: 'TOVIN',
                variant: 'drift-scout',
                // Round 10 hotfix — was (67, 31), only 2 tiles east + 1 north
                // of the Amberwake Gate portal at (65, 32). His collider sat
                // inside the portal interaction ring. Moved south-east so he
                // still reads as "the cartographer who waits at the gate"
                // but the portal itself is clear.
                x: 69 * TILE,
                y: 36 * TILE,
                effect: {
                    type: 'quest',
                    once: true,
                    require: {
                        flags: { hasMap: 'ELARAS MAP' },
                    },
                    reward: {
                        buffId: 'ward',
                        buffName: 'ROUTE WARD',
                        duration: 52,
                        color: '#8effec',
                    },
                    toast: 'TOVINS ROUTE WARD SET',
                    progressToast: 'TOVIN NEEDS ELARAS MAP',
                },
                dialog: {
                    active: [
                        'I read tide-roads for a living. The chart Elara carries shows me where this gate really sits.',
                        'Bring me her chart and I will trace a ward on your bones so your feet always know north.',
                    ],
                    repeat: [
                        'No chart yet. Find Elara at Starfall Camp, then bring her map here.',
                    ],
                    ready: [
                        'There it is. Elara keeps cleaner lines than any sailor I know.',
                        'Hold still while I stitch a route ward into your bones. It keeps your sense of direction true even when the void scrambles it.',
                    ],
                    used: [
                        'My ward is humming through your boots. If the road bends, your gut will know first.',
                    ],
                },
            },
            {
                id: 'luma-shell-courier',
                name: 'Luma',
                title: 'Shell Courier',
                promptLabel: 'LUMA',
                variant: 'glow-warden',
                x: 57 * TILE,
                y: 57 * TILE,
                effect: {
                    type: 'quest',
                    once: true,
                    require: {
                        crystals: { kind: 'tidestone', count: 3, label: 'TIDESTONES' },
                    },
                    reward: {
                        buffId: 'swift',
                        buffName: 'COURIER STEP',
                        duration: 58,
                        heal: 1,
                        color: '#f6a7ff',
                    },
                    toast: 'SHELL COURIER ROUTE OPENED',
                    progressToast: 'LUMA LISTENS FOR THREE TIDESTONES',
                },
                dialog: {
                    active: [
                        'My shell-bag only sings when tidestones crack open nearby.',
                        'Break three of them around Driftmere. I will hear the route wake up. Progress: {progress}.',
                    ],
                    repeat: [
                        'The shells are still quiet. I have heard {progress}. Three will be enough.',
                    ],
                    ready: [
                        'There. The bag is humming like stormwater in a cave.',
                        'Take the courier step. It is quick, light, and a little rude to gravity.',
                    ],
                    used: [
                        'Route is open and the shells are pleased. Try not to outrun your own boots.',
                    ],
                },
            },
            // Round 5 additions — earnest companions on the periphery
            // of Driftmere. Vael forages on the south peninsula; the
            // Wandering Wizard quietly answers if you've already heard
            // the title intro voice; Halden watches the gate.
            {
                id: 'vael-drift-forager',
                name: 'Vael',
                title: 'Drift-Forager',
                promptLabel: 'VAEL',
                variant: 'moss-fisher',
                x: 34 * TILE,
                y: 60 * TILE,
                effect: {
                    type: 'heal',
                    amount: 1,
                    cooldown: 70,
                    toast: 'TONIC: A LITTLE LIGHT RETURNS',
                },
                dialog: {
                    ready: [
                        'Sea-thistle steeped slow, mushroom shaved fine. It will not save you. But it remembers how.',
                        'Drink. The isle gives more than it takes if you know where to look.',
                    ],
                    cooldown: [
                        'No tonic ready. Walk the cove a while. The water teaches patience. {cooldown} seconds.',
                    ],
                },
            },
            {
                id: 'cornelius-wanderer',
                name: 'Cornelius',
                title: 'Wandering Lorekeeper',
                promptLabel: 'CORNELIUS',
                variant: 'lantern-keeper',
                x: 21 * TILE,
                y: 26 * TILE,
                effect: {
                    type: 'xp',
                    amount: 25,
                    toast: 'LOREKEEPER SHARED A STORY',
                    cooldown: 90,
                },
                dialog: {
                    ready: [
                        'You heard my voice once, at the beginning. I do not always remember which beginning.',
                        'Sit a moment. I have a small story. Most of the world is small stories. They add up.',
                    ],
                    cooldown: [
                        'Words spent. I will think of another in {cooldown} seconds. Walk the lantern road.',
                    ],
                },
            },
            // Round 10 hotfix — Marn (gate-watcher, drift-scout variant) DELETED.
            // No generated NPC PNG existed for marn-gate-watcher in
            // assets.js GENERATED_NPC_FILES, so the sprite fell back to the
            // Elara idle base + a drift-scout tint — visually a blue Elara
            // clone standing 2 tiles from the Amberwake Gate. Watchers Ward
            // buff was redundant with Suri (might) + Eamon (xp) + Tovin's
            // route ward, so removing him loses no unique mechanic. If a
            // future round wants a gate-watcher NPC here, generate a proper
            // sprite first.
            {
                id: 'fenn-moon-ferrier',
                name: 'Fenn',
                title: 'Moon Ferrier',
                promptLabel: 'FENN',
                variant: 'moss-fisher',
                x: 88 * TILE,
                y: 36 * TILE,
                effect: {
                    type: 'quest',
                    once: true,
                    require: {
                        requireAbility: true,
                        flags: { hasBoat: 'ROWBOAT' },
                    },
                    reward: {
                        xp: 90,
                        skillPoints: 1,
                        color: '#dff6ff',
                    },
                    toast: 'MOON FERRY ROUTE REMEMBERED',
                    progressToast: 'FENN WAITS FOR A PROPER BOAT',
                },
                dialog: {
                    active: [
                        'The Northwind wreck still pulls at the moon-tide. I need a rowboat before I can read it.',
                        'Earn one from the Boatman, then come back when the relic in you can remember the route.',
                    ],
                    repeat: [
                        'No boat, no moon-route. Defeat the worm, speak with the Boatman, and return.',
                    ],
                    ready: [
                        'Good. You smell of oarwood and impossible water.',
                        'I ferried dreams by these reefs once. Take the memory before the tide eats it.',
                    ],
                    used: [
                        'You carry the moon-route now. The wreck will not fool you twice.',
                    ],
                },
            },
            // Round 8 — Pit Turn 2. Arwen of the Three Tides, the
            // Cartographer of Echoes. First of three appearances; she
            // shows up in Frontier and Submerged too. Her dialog is
            // selected by stones-read count in the *current realm* via
            // a special-case in game.js _buildNpcDialogPages. The
            // conditional-secret lines (Mosaic) override the realm state
            // when their triggers fire.
            {
                id: 'arwen-cartographer-driftmere',
                name: 'Arwen',
                title: 'Cartographer of Echoes',
                promptLabel: 'ARWEN',
                variant: 'lantern-keeper',
                x: 19 * TILE,
                y: 14 * TILE,
                effect: null,
                dialog: {
                    realmEarly: [
                        'A READER. THE ISLAND ALWAYS KNOWS THEM FIRST.',
                        'I CHART THE PATHS BETWEEN VOICES, NOT THE EARTH BENEATH THEM.',
                    ],
                    realmMid: [
                        'YOU ARE BUILDING A CONSTELLATION. EACH STONE A STAR.',
                        'THE WORLD HAS PATTERNS. MOST RUN PAST THEM. YOU DO NOT.',
                    ],
                    realmLate: [
                        'YOU KNOW SOMETHING MOST WHO WALK THESE REALMS NEVER LEARN: THE STONES REMEMBER.',
                        'WHEN YOU REACH THE DEEP PLACES, YOU WILL UNDERSTAND WHY I SPENT MY LIFE MAPPING THEM.',
                    ],
                    listened: [
                        'YOU LISTENED TO THE DEEP VOICES BEFORE YOU DARED TO FIGHT. THAT IS NOT CAUTION. THAT IS WISDOM.',
                    ],
                    afterWarden: [
                        'YOU FACED HER AND DID NOT BREAK. NOT ALL VICTORIES SOUND LIKE SONG.',
                    ],
                    allRead: [
                        'YOU HAVE MAPPED WHAT I SPENT A LIFETIME LEARNING. THE CONSTELLATION IS WHOLE.',
                        'THERE IS NO ENDING. ONLY ECHOES THAT SING BACK.',
                    ],
                    deepOneRealm: [
                        'YOU WENT DEEP IN ONE PLACE. YOU DID NOT SPREAD YOURSELF THIN.',
                        'SOME WALK EVERY ROAD. SOME DIG TO BEDROCK. BOTH ARE LEARNING.',
                    ],
                    // Round 8 — Pit Turn 4. Night dialog. Takes priority
                    // over realmEarly/Mid/Late when the day-night cycle
                    // is in shroud hour (nightFactor > 0.5).
                    night: [
                        'THE ISLE BREATHES DIFFERENT WHEN THE SUN IS GONE.',
                        'LISTEN FOR THE STONES THAT WAITED FOR DARK.',
                    ],
                },
            },
        ];

        this.mapMarkers = [
            { type: 'camp', x: this.landmarks.camp.x, y: this.landmarks.camp.y, label: this.landmarks.camp.label },
            { type: 'portal', x: this.landmarks.portal.x, y: this.landmarks.portal.y, label: this.landmarks.portal.label },
            { type: 'lighthouse', x: this.landmarks.lighthouse.x, y: this.landmarks.lighthouse.y, label: this.landmarks.lighthouse.label },
            { type: 'camp', x: this.landmarks.southCamp.x, y: this.landmarks.southCamp.y, label: this.landmarks.southCamp.label },
            { type: 'wreck', x: this.landmarks.wreck.x, y: this.landmarks.wreck.y, label: this.landmarks.wreck.label },
            { type: 'camp', x: this.landmarks.northCove.x, y: this.landmarks.northCove.y, label: this.landmarks.northCove.label },
            { type: 'stones', x: this.landmarks.memorial.x, y: this.landmarks.memorial.y, label: this.landmarks.memorial.label },
        ];

        // Round 5 (CC-12) — Tovin's tide-road waypoints. These render
        // ONLY when the player has completed Tovin's quest. Tovin lives
        // in the Frontier, but his ward chart is about the Driftmere
        // → Frontier tide-road, so the waypoints are anchored on the
        // Driftmere side near the Amberwake Gate. game.js can read
        // `tovinRouteWaypoints` and conditionally render them on
        // minimap/fullscreen map IFF `npcStates['tovin-tide-cartographer'].used`
        // is true (Tovin marks `used` when his quest completes).
        this.tovinRouteWaypoints = [
            { id: 'tovin-wp-1', x: 30 * TILE + 8, y: 32 * TILE + 8, label: 'TIDE-ROAD ENTRY' },
            { id: 'tovin-wp-2', x: 46 * TILE + 8, y: 32 * TILE + 8, label: 'TIDE-ROAD CROSSING' },
            { id: 'tovin-wp-3', x: 60 * TILE + 8, y: 32 * TILE + 8, label: 'TIDE-ROAD GATE' },
        ];
    }

    _setupFrontier() {
        this.realmLabel = 'SUNCLEFT FRONTIER';
        this.mapTitle = 'SUNCLEFT FRONTIER';

        this.rows = 124;
        this.cols = 180;

        this.arrivalPoints = {
            start: { x: 88 * TILE, y: 46 * TILE },
            fromDriftmere: { x: 92 * TILE, y: 46 * TILE },
        };
        this.playerSpawn = { ...this.arrivalPoints.start };
        this.elaraSpawn = null;
        this.boatmanSpawn = null;
        this.boatSpawn = null;
        this.tombstoneSpawn = { x: 91 * TILE, y: 50 * TILE };
        this.treasureChestSpawn = {
            id: 'sunken-relic-chest',
            x: 63 * TILE + 8,
            y: 74 * TILE + 14,
            prompt: 'E: CLAIM RELIC',
        };
        // Amberwake Spear — Codex's thrust+crit melee weapon. Placed at the
        // Pilgrim Stones in the burnt plains so it reads as "left here by
        // someone who didn't make it home." game.js wires the pickup once
        // Codex's weapon system has a payload handler for 'amberwakeSpear'.
        this.amberwakeSpearChestSpawn = {
            id: 'amberwake-spear-chest',
            x: 149 * TILE + 8,
            y: 23 * TILE + 14,
            prompt: 'E: TAKE THE AMBERWAKE SPEAR',
            payload: 'amberwakeSpear',
        };

        this.bridgeFocus = { x: 79 * TILE + 8, y: 18 * TILE + 8 };
        this.scoutFocus = { x: 24 * TILE + 8, y: 50 * TILE + 8 };
        this.portalDefs = [
            {
                id: 'driftmere-return-gate',
                x: 92 * TILE + 8,
                y: 45 * TILE + 14,
                targetRealmId: 'driftmere',
                arrivalKey: 'fromFrontier',
                prompt: 'E: RETURN TO DRIFTMERE',
                markerType: 'portal',
            },
            // Tide Gate — gated entry to the Submerged Ruins endgame realm.
            // game.js _activatePortal checks `requiresPillars` and
            // `requiresRelic` before allowing the swap; if either fails the
            // attempt surfaces a toast and bounces the player back.
            {
                id: 'submerged-tide-gate',
                x: 63 * TILE + 8,
                y: 76 * TILE + 14,
                targetRealmId: 'submerged',
                arrivalKey: 'fromFrontier',
                prompt: 'E: DESCEND INTO THE RUINS',
                markerType: 'portal',
                requiresPillars: true,
                requiresRelic: true,
            },
        ];
        this.portalFocus = {
            x: this.treasureChestSpawn.x,
            y: this.treasureChestSpawn.y - 10,
        };

        this.pillarSpawns = [
            {
                id: 'pillar-canyon',
                biome: 'canyon',
                x: 90 * TILE + 8,
                y: 21 * TILE + 14,
                accent: '#ff9a70',
            },
            {
                id: 'pillar-salt',
                biome: 'salt',
                x: 25 * TILE + 8,
                y: 53 * TILE + 14,
                accent: '#dff6ff',
            },
            {
                id: 'pillar-tropics',
                biome: 'tropics',
                x: 67 * TILE + 8,
                y: 67 * TILE + 14,
                accent: '#6fffd5',
            },
        ];

        this.sandwormSpawn = {
            x: 88 * TILE + 8,
            y: 46 * TILE + 8,
        };
        this.eastIsleThreshold = Number.POSITIVE_INFINITY;

        this.landmarks = {
            camp: { x: 88 * TILE + 8, y: 47 * TILE + 8, label: 'DUSTWAKE CAMP' },
            portal: { x: 92 * TILE + 8, y: 45 * TILE + 8, label: 'DRIFTMERE GATE' },
            canyons: { x: 79 * TILE + 8, y: 18 * TILE + 8, label: BIOMES.canyon.label },
            salt: { x: 24 * TILE + 8, y: 50 * TILE + 8, label: BIOMES.salt.label },
            tropics: { x: 72 * TILE + 8, y: 63 * TILE + 8, label: BIOMES.tropics.label },
            relic: { x: 63 * TILE + 8, y: 74 * TILE + 8, label: 'SUBMERGED RUINS' },
            burntPlain: { x: 150 * TILE + 8, y: 44 * TILE + 8, label: BIOMES.burnt.label },
            watchtower: { x: 162 * TILE + 8, y: 62 * TILE + 8, label: 'LAST WATCHTOWER' },
            stoneCircle: { x: 148 * TILE + 8, y: 22 * TILE + 8, label: 'PILGRIM STONES' },
            steppe: { x: 85 * TILE + 8, y: 105 * TILE + 8, label: BIOMES.steppe.label },
            southCamp: { x: 98 * TILE + 8, y: 105 * TILE + 8, label: 'ROADEND CAMP' },
            wreck: { x: 36 * TILE + 8, y: 92 * TILE + 8, label: 'SALT-WRECK' },
            brokenArch: { x: 135 * TILE + 8, y: 95 * TILE + 8, label: 'BROKEN ARCH' },
            tidereach: { x: 120 * TILE + 8, y: 108 * TILE + 8, label: 'TIDEREACH LAGOON' },
            tideGate: { x: 63 * TILE + 8, y: 76 * TILE + 8, label: 'TIDE GATE' },
            // Round 5 — Salt-pilgrim outpost site (CC-39) and pearl bed
            // mark for Tidereach (CC-40). Both already have shrines
            // shipped above; landmarks give them names on the map.
            saltPilgrim: { x: 26 * TILE + 8, y: 80 * TILE + 8, label: 'PILGRIM OUTPOST' },
            pearlBed: { x: 122 * TILE + 8, y: 116 * TILE + 8, label: 'PEARL BED' },
        };

        this.fixedEnemySpawns = [
            // Original desert-base enemies (kept as ambient threats)
            { kind: 'blightworm', x: 69 * TILE + 2, y: 42 * TILE + 2 },
            { kind: 'duneWarden', x: 59 * TILE + 2, y: 34 * TILE + 2 },
            { kind: 'duneWarden', x: 101 * TILE + 2, y: 32 * TILE + 2 },
            { kind: 'sunscarab', x: 26 * TILE + 2, y: 50 * TILE + 2 },
            { kind: 'sunscarab', x: 70 * TILE + 2, y: 21 * TILE + 2 },
            { kind: 'duneWarden', x: 88 * TILE + 2, y: 20 * TILE + 2 },
            { kind: 'blightworm', x: 83 * TILE + 2, y: 66 * TILE + 2 },

            // Rushers — canyon biome (rocky/cave)
            { kind: 'rusher', x: 78 * TILE + 2, y: 18 * TILE + 2 },
            { kind: 'rusher', x: 84 * TILE + 2, y: 22 * TILE + 2 },
            { kind: 'rusher', x: 92 * TILE + 2, y: 16 * TILE + 2 },
            { kind: 'rusher', x: 100 * TILE + 2, y: 24 * TILE + 2 },

            // Tactical Archers — salt flats (open sightlines for ranged)
            { kind: 'tacticalArcher', x: 22 * TILE + 2, y: 48 * TILE + 2 },
            { kind: 'tacticalArcher', x: 28 * TILE + 2, y: 56 * TILE + 2 },
            // (moved 18,60 -> 20,57: stood on open water off the salt coast)
            { kind: 'tacticalArcher', x: 20 * TILE + 2, y: 57 * TILE + 2 },

            // Goliath — tropics ruins (heavy boss-tier near submerged ruins)
            { kind: 'goliath', x: 57 * TILE + 2, y: 64 * TILE + 2 },
            { kind: 'goliath', x: 79 * TILE + 2, y: 58 * TILE + 2 },

            // Tidereach lagoon picket (fixed introductions for the new
            // coral crawler and deepveil specter; players meeting them
            // for the first time spot a static pair before the spawn
            // nodes start producing waves).
            { kind: 'coralCrawler', x: 115 * TILE + 2, y: 104 * TILE + 2 },
            { kind: 'deepveilSpecter', x: 121 * TILE + 2, y: 109 * TILE + 2 },
        ];

        this.enemySpawnNodes = [
            // Original — tightened for livelier desert traffic
            { kind: 'sunscarab', x: 30 * TILE + 8, y: 58 * TILE + 8, interval: 10, maxAlive: 3, leashRadius: 80, activationRadius: 280 },
            { kind: 'duneWarden', x: 94 * TILE + 8, y: 22 * TILE + 8, interval: 14, maxAlive: 2, leashRadius: 86, activationRadius: 280 },
            { kind: 'blightworm', x: 82 * TILE + 8, y: 63 * TILE + 8, interval: 10, maxAlive: 3, leashRadius: 82, activationRadius: 280 },
            { kind: 'sunscarab', x: 68 * TILE + 8, y: 44 * TILE + 8, interval: 11, maxAlive: 3, leashRadius: 84, activationRadius: 280 },
            { kind: 'duneWarden', x: 58 * TILE + 8, y: 36 * TILE + 8, interval: 15, maxAlive: 2, leashRadius: 80, activationRadius: 260 },

            // Rusher swarms in the canyons — fast, low HP, frequent
            { kind: 'rusher', x: 86 * TILE + 8, y: 20 * TILE + 8, interval: 7, maxAlive: 4, leashRadius: 96, activationRadius: 280 },
            { kind: 'rusher', x: 96 * TILE + 8, y: 18 * TILE + 8, interval: 7, maxAlive: 4, leashRadius: 96, activationRadius: 280 },
            { kind: 'rusher', x: 78 * TILE + 8, y: 22 * TILE + 8, interval: 9, maxAlive: 3, leashRadius: 90, activationRadius: 260 },

            // Archer pickets in the salt flats
            { kind: 'tacticalArcher', x: 25 * TILE + 8, y: 52 * TILE + 8, interval: 15, maxAlive: 2, leashRadius: 108, activationRadius: 320 },
            { kind: 'tacticalArcher', x: 32 * TILE + 8, y: 60 * TILE + 8, interval: 16, maxAlive: 2, leashRadius: 108, activationRadius: 320 },
            { kind: 'tacticalArcher', x: 20 * TILE + 8, y: 45 * TILE + 8, interval: 18, maxAlive: 2, leashRadius: 104, activationRadius: 320 },

            // Goliath guarding the lily-pad descent (was 72,66 — the carved
            // lake center; it spawned in open water)
            { kind: 'goliath', x: 57 * TILE + 8, y: 64 * TILE + 8, interval: 40, maxAlive: 1, leashRadius: 120, activationRadius: 280 },

            // Expanded frontier — eastern wasteland
            { kind: 'duneWarden', x: 140 * TILE + 8, y: 40 * TILE + 8, interval: 13, maxAlive: 2, leashRadius: 96, activationRadius: 300 },
            { kind: 'sunscarab', x: 152 * TILE + 8, y: 50 * TILE + 8, interval: 10, maxAlive: 3, leashRadius: 90, activationRadius: 280 },
            { kind: 'rusher', x: 148 * TILE + 8, y: 22 * TILE + 8, interval: 8, maxAlive: 3, leashRadius: 96, activationRadius: 260 },
            { kind: 'blightworm', x: 160 * TILE + 8, y: 68 * TILE + 8, interval: 12, maxAlive: 2, leashRadius: 80, activationRadius: 260 },
            { kind: 'tacticalArcher', x: 162 * TILE + 8, y: 62 * TILE + 8, interval: 18, maxAlive: 2, leashRadius: 120, activationRadius: 340 },

            // Expanded frontier — deep-south wildlands
            { kind: 'blightworm', x: 80 * TILE + 8, y: 100 * TILE + 8, interval: 11, maxAlive: 3, leashRadius: 84, activationRadius: 280 },
            { kind: 'duneWarden', x: 98 * TILE + 8, y: 108 * TILE + 8, interval: 15, maxAlive: 2, leashRadius: 86, activationRadius: 280 },
            { kind: 'sunscarab', x: 58 * TILE + 8, y: 102 * TILE + 8, interval: 11, maxAlive: 3, leashRadius: 88, activationRadius: 280 },
            { kind: 'rusher', x: 130 * TILE + 8, y: 95 * TILE + 8, interval: 9, maxAlive: 3, leashRadius: 90, activationRadius: 260 },
            { kind: 'goliath', x: 115 * TILE + 8, y: 88 * TILE + 8, interval: 45, maxAlive: 1, leashRadius: 120, activationRadius: 280 },

            // Salt flats southern extension
            { kind: 'tacticalArcher', x: 28 * TILE + 8, y: 90 * TILE + 8, interval: 17, maxAlive: 2, leashRadius: 108, activationRadius: 320 },

            // Tidereach lagoon — coral crawlers + deepveil specters cluster
            // around the southern wetland. New enemy variants gated behind the
            // Sunken Relic so first-time players don't meet them too early.
            { kind: 'coralCrawler', x: 110 * TILE + 8, y: 100 * TILE + 8, interval: 11, maxAlive: 3, leashRadius: 84, activationRadius: 280 },
            { kind: 'coralCrawler', x: 124 * TILE + 8, y: 108 * TILE + 8, interval: 12, maxAlive: 3, leashRadius: 86, activationRadius: 280 },
            // (moved 118,112 -> 120,109: open lagoon water; now haunts the pearl islet shore)
            { kind: 'deepveilSpecter', x: 120 * TILE + 8, y: 109 * TILE + 8, interval: 14, maxAlive: 2, leashRadius: 96, activationRadius: 300 },
            { kind: 'deepveilSpecter', x: 132 * TILE + 8, y: 102 * TILE + 8, interval: 16, maxAlive: 2, leashRadius: 96, activationRadius: 300 },
        ];

        this.loreStoneSpawns = [
            { id: 'lore-frontier-01', x: 78 * TILE + 8, y: 45 * TILE + 14, title: 'DUSTWAKE MARKER', body: 'THE FRONTIER WAS FARMLAND ONCE. THE AMBERWAKE SWALLOWED IT IN A SINGLE DUSK.' },
            { id: 'lore-frontier-02', x: 90 * TILE + 8, y: 19 * TILE + 14, title: 'RUST-ROCK OBELISK', body: 'CANYONS WERE CARVED BY A RIVER THAT REFUSED TO DIE. IT STILL WHISPERS AT NIGHT.' },
            { id: 'lore-frontier-03', x: 28 * TILE + 8, y: 56 * TILE + 14, title: 'SALT-ETCHED PLINTH', body: 'CROSS THE FLATS IN SILENCE. THE CRYSTALS LISTEN FOR FOOTSTEPS.' },
            { id: 'lore-frontier-04', x: 66 * TILE + 8, y: 68 * TILE + 14, title: 'SUNKEN RELIQUARY', body: 'THE TROPICS WERE A CITADEL. NOW ITS GUARDIANS STAND AS GOLEMS IN GREEN WATER.' },
            { id: 'lore-frontier-05', x: 50 * TILE + 8, y: 50 * TILE + 14, title: 'CROSSROADS STELE', body: 'FOUR WINDS MEET HERE. EACH CARRIES A DIFFERENT END.' },
            { id: 'lore-frontier-06', x: 101 * TILE + 8, y: 34 * TILE + 14, title: 'DUNE-BLED CAIRN', body: 'A SCOUT DIED MAPPING THIS ROUTE. HIS COMPASS STILL POINTS TRUE.' },
            // Expanded frontier lore
            { id: 'lore-frontier-07', x: 140 * TILE + 8, y: 42 * TILE + 14, title: 'BURNT-PLAIN CAIRN', body: 'EASTWARD LIES THE BURNT PLAIN. SUN SETS TWICE HERE. ONCE AT DUSK, ONCE BENEATH THE SAND.' },
            { id: 'lore-frontier-08', x: 158 * TILE + 8, y: 48 * TILE + 14, title: 'OBELISK OF CRACKED SKY', body: 'THE SIXTH PILLAR STOOD HERE. IT FELL WHEN THE WORM WOKE.' },
            { id: 'lore-frontier-09', x: 148 * TILE + 8, y: 24 * TILE + 14, title: 'STONE CIRCLE MARKER', body: 'PILGRIMS LEFT OFFERINGS AT EACH STONE. TIME TOOK ALL BUT THE STONES.' },
            { id: 'lore-frontier-10', x: 162 * TILE + 8, y: 60 * TILE + 14, title: 'WATCHTOWER STELE', body: 'THE LAST WATCHER SAW THREE BANNERS ADVANCE. HE RANG THE BELL ANYWAY.' },
            { id: 'lore-frontier-11', x: 98 * TILE + 8, y: 104 * TILE + 14, title: 'TRAVELERS STONE', body: 'SOUTH OF DUSTWAKE, ROADS FORGET THEMSELVES. TRAVELER, REMEMBER YOURS.' },
            { id: 'lore-frontier-12', x: 80 * TILE + 8, y: 98 * TILE + 14, title: 'WELL-STONE EPITAPH', body: 'THIS WELL WAS DRY BEFORE I WAS BORN. IT STILL DRINKS WHAT FALLS INTO IT.' },
            { id: 'lore-frontier-13', x: 135 * TILE + 8, y: 93 * TILE + 14, title: 'BROKEN-ARCH RUNE', body: 'WHERE THE GATE STOOD, NO GATEKEEPERS REMAIN. THE WAY IS OPEN. WALK IT KNOWING.' },
            { id: 'lore-frontier-14', x: 36 * TILE + 8, y: 90 * TILE + 14, title: 'SALT-WRECK EPITAPH', body: 'THIS SHIP SAILED SAND, NOT SEA. ITS CREW BELIEVED THE DUNES WOULD CARRY THEM HOME.' },
            // Tidereach lagoon stones — set up the new biome's identity
            { id: 'lore-frontier-15', x: 112 * TILE + 8, y: 102 * TILE + 14, title: 'TIDESTAINED MARKER', body: 'A LAGOON WHERE SUNCLEFT MEETS UNDERSEA. CORAL GROWS WHERE SAND WAS, AND THE DEAD LISTEN.' },
            // (was 126,108 — a shallow-water tile, which is SOLID; the stone
            // stood unreadable on water. Moved to the reachable shoal at 125,107.)
            { id: 'lore-frontier-16', x: 125 * TILE + 8, y: 107 * TILE + 14, title: 'BLACK PEARL PLINTH', body: 'PEARL DIVERS LEFT NAMES HERE. SOMETHING ELSE LEFT TEETH MARKS.' },
            { id: 'lore-frontier-17', x: 130 * TILE + 8, y: 116 * TILE + 14, title: 'DEEPVEIL EPITAPH', body: 'THE SPECTERS WERE PEOPLE ONCE. THEY DROWNED CHASING A LIGHT THAT WAS NEVER THERE.' },
            // Round 4 — Aether-origin threading across the Frontier, gating
            // the Submerged Ruins endgame with mythic context.
            { id: 'lore-frontier-18', x: 62 * TILE + 8, y: 79 * TILE + 14, title: 'TIDE-GATE STELE',
              body: 'THREE PILLARS WAKE THE SEAL. THE RELIC OPENS IT. WHAT WAITS BELOW IS NOT A MONSTER.' },
            { id: 'lore-frontier-19', x: 88 * TILE + 8, y: 28 * TILE + 14, title: 'FOUR-MASTERS MARKER',
              body: 'FIRST STOLE THE BREATH. SECOND TOLD THE LIE. THIRD CARVED THE STAFF. FOURTH STAYED TO HOLD THE DOOR.' },
            { id: 'lore-frontier-20', x: 24 * TILE + 8, y: 78 * TILE + 14, title: 'SALT-PILGRIM EPITAPH',
              body: 'WE WALKED TO READ THE TIDE-WORDS. THE WORDS READ US INSTEAD. NONE OF US LEFT THE SAME.' },
            { id: 'lore-frontier-21', x: 109 * TILE + 8, y: 96 * TILE + 14, title: 'ROADEND CAIRN',
              body: 'PAST THIS STONE THE WORLD FORGETS HOW TO BE A WORLD. WALK BRAVE OR WALK BACK.' },
            { id: 'lore-frontier-22', x: 158 * TILE + 8, y: 78 * TILE + 14, title: 'WATCHERS LAST NOTE',
              body: 'IF THE TIDEWARDEN WAKES, RING THE BELL. THERE IS NO BELL ANYMORE. RING IT ANYWAY.' },
            // Amberwake Spear flavor — frame the pickup with a small story.
            { id: 'lore-frontier-23', x: 146 * TILE + 8, y: 23 * TILE + 14, title: 'PILGRIMS LAST OFFERING',
              body: 'SHE LEFT THE SPEAR AT THE CIRCLE AND WALKED INTO THE DUNES. THE STONES KEPT IT WARM FOR YOU.' },
            { id: 'lore-frontier-24', x: 151 * TILE + 8, y: 21 * TILE + 14, title: 'AMBERWAKE FORGE EPITAPH',
              body: 'TWO MASTERS FORGED THIS SPEAR. ONE FOR THE THRUST. ONE FOR THE LITTLE STAR INSIDE THE STRIKE.' },
            // Round 5 — character-anchored compoundings.
            { id: 'lore-frontier-25', x: 32 * TILE + 8, y: 62 * TILE + 14, title: 'BURIED EGG WARNING',
              body: 'DO NOT DIG HERE. SOMETHING IS STILL DREAMING. WORMPS NEVER FORGOT HOW TO BE BORN.' },
            { id: 'lore-frontier-26', x: 116 * TILE + 8, y: 100 * TILE + 14, title: 'WYVERN ARIA STONE',
              body: 'THE SHARDWING WYVERN SANG ONCE OVER THIS LAGOON. THE TIDEWARDEN STOPPED MOVING TO LISTEN. SHE WAS NEVER STILL AGAIN.' },
            { id: 'lore-frontier-27', x: 70 * TILE + 8, y: 50 * TILE + 14, title: 'SANDWORM ORIGIN STONE',
              body: 'THE WORM WAS PROMISED A NAME BY ZENKORAH. THE NAME WAS NEVER GIVEN. IT EATS THE LIGHT WHERE NAMES ARE KEPT.' },
            { id: 'lore-frontier-28', x: 100 * TILE + 8, y: 30 * TILE + 14, title: 'PILGRIMS THIRD STONE',
              body: 'WE LEARNED THE NAMES OF THE FOUR. WE LEARNED THE NAME OF THE FIFTH. WE LEARNED THE FIFTH WAS NEVER BORN.' },
            { id: 'lore-frontier-29', x: 144 * TILE + 8, y: 100 * TILE + 14, title: 'BURNT-PLAINS HEARTH STONE',
              body: 'TAMAS KEEPS THE COUNT. HE BURNS WHAT NEEDS BURNING. THE PLAIN REMEMBERS WHO HE LOST.' },
            { id: 'lore-frontier-30', x: 60 * TILE + 8, y: 110 * TILE + 14, title: 'DUSTSTEPPE WAYSTONE',
              body: 'STARLIGHT PILGRIMS WALKED THIS LINE BEFORE THE WORLD HAD A NAME FOR IT. THEIR FEET STILL ECHO ON STILL NIGHTS.' },
            // Round 10 — Architect cycle 4. THE NAMING ECHOES (Frontier
            // half). Compounds with lore-frontier-28 (PILGRIMS THIRD
            // STONE) which states the Fifth was "never born" — pilgrims
            // were wrong. She walked here. She would not speak. This
            // stone is the player's discovery that the pilgrims missed
            // the Fifth not because she was absent but because she had
            // chosen the silence the Masters would never teach her.
            // Lore loop closure across Pit + Lighthouse + Architect.
            { id: 'lore-frontier-32', x: 74 * TILE + 8, y: 36 * TILE + 14, title: 'QUIET STUDENT STONE',
              body: 'ONE OF THEM WALKED THE DUSTSTEPPE ALONE. SHE WOULD NOT SPEAK FOR A YEAR. THE WIND TAUGHT HER WHAT THE MASTERS COULD NOT. THE QUIET WAS HERS BEFORE IT WAS HERS BY NAME.' },
            { id: 'lore-frontier-31', x: 92 * TILE + 8, y: 116 * TILE + 14, title: 'ROADEND BENCH STONE',
              body: 'A GOOD PLACE TO SIT. IF YOU GOT THIS FAR, YOU EARNED IT. WATCH THE STEPPE BREATHE. GO BACK WHEN YOU ARE READY.' },
        ];

        this.shrineSpawns = [
            { id: 'shrine-frontier-might', kind: 'might', x: 60 * TILE + 8, y: 30 * TILE + 14 },
            { id: 'shrine-frontier-swift', kind: 'swift', x: 36 * TILE + 8, y: 54 * TILE + 14 },
            { id: 'shrine-frontier-ward', kind: 'ward', x: 75 * TILE + 8, y: 60 * TILE + 14 },
            { id: 'shrine-frontier-might-east', kind: 'might', x: 148 * TILE + 8, y: 44 * TILE + 14 },
            { id: 'shrine-frontier-swift-south', kind: 'swift', x: 98 * TILE + 8, y: 102 * TILE + 14 },
            { id: 'shrine-frontier-ward-east', kind: 'ward', x: 162 * TILE + 8, y: 66 * TILE + 14 },
            // Round 5 — Salt-Pilgrim outpost shrine (CC-39). Tucked into
            // the deep salt flats where lore-frontier-20 stands, so the
            // pilgrim's epitaph and the shrine read as one site.
            { id: 'shrine-frontier-salt-pilgrim', kind: 'ward', x: 26 * TILE + 8, y: 80 * TILE + 14 },
            // Round 5 — Tidereach pearl-bed ward shrine (CC-40 partial).
            // Marks the southern bed Osric's quest references.
            { id: 'shrine-frontier-pearl-bed', kind: 'might', x: 122 * TILE + 8, y: 116 * TILE + 14 },
        ];

        // Frontier has no Aether Font yet — reserved for future expansion.
        this.aetherFontSpawns = [];
        this.mnemoforgeSpawns = [];

        this.crystalSpawns = [
            { id: 'crystal-front-01', kind: 'salt', x: 22 * TILE + 8, y: 58 * TILE + 14 },
            { id: 'crystal-front-02', kind: 'salt', x: 30 * TILE + 8, y: 42 * TILE + 14 },
            { id: 'crystal-front-03', kind: 'amber', x: 55 * TILE + 8, y: 42 * TILE + 14 },
            { id: 'crystal-front-04', kind: 'amber', x: 77 * TILE + 8, y: 52 * TILE + 14 },
            { id: 'crystal-front-05', kind: 'rust', x: 92 * TILE + 8, y: 26 * TILE + 14 },
            // Expanded frontier crystals
            { id: 'crystal-front-06', kind: 'rust', x: 150 * TILE + 8, y: 24 * TILE + 14 },
            { id: 'crystal-front-07', kind: 'amber', x: 156 * TILE + 8, y: 52 * TILE + 14 },
            // (was 142,68 — an isolated water skerry; moved to the reachable
            // eastern wasteland shore at 147,67)
            { id: 'crystal-front-08', kind: 'amber', x: 147 * TILE + 8, y: 67 * TILE + 14 },
            { id: 'crystal-front-09', kind: 'salt', x: 28 * TILE + 8, y: 86 * TILE + 14 },
            { id: 'crystal-front-10', kind: 'rust', x: 118 * TILE + 8, y: 90 * TILE + 14 },
            { id: 'crystal-front-11', kind: 'amber', x: 82 * TILE + 8, y: 104 * TILE + 14 },
        ];

        // Round 8 — Pit Turn 4. SHROUD HOUR HIDDEN STONE for Frontier.
        // Tucked into the burnt-plains east of the salt road; only
        // discoverable during the night phase of the cycle.
        this.hiddenLoreStoneSpawns = [
            { id: 'lore-frontier-shroud-01', x: 100 * TILE + 8, y: 80 * TILE + 14, title: 'BURNT-PLAIN NIGHT STONE',
              body: 'THE PILGRIMS WALKED THIS LINE WITH THEIR LANTERNS HOODED. THEY DID NOT WANT THE STARS TO SEE THEIR DEAD.' },
        ];

        this.npcSpawns = [
            {
                id: 'dax-canyon-lookout',
                name: 'Dax',
                title: 'Canyon Lookout',
                promptLabel: 'DAX',
                variant: 'dusk-guard',
                x: 81 * TILE,
                y: 19 * TILE,
                effect: {
                    type: 'buff',
                    buffId: 'swift',
                    buffName: 'SCOUT PACE',
                    duration: 50,
                    cooldown: 64,
                },
                dialog: {
                    ready: [
                        'The canyons reward speed. Stop moving and the rushers will make a door out of your ribs.',
                        'Take a scouts pace. Cover ground before they can box you in.',
                    ],
                    cooldown: [
                        'Keep moving. I can sharpen your pace again in {cooldown} seconds.',
                    ],
                },
            },
            {
                id: 'veya-salt-scribe',
                name: 'Veya',
                title: 'Salt Scribe',
                promptLabel: 'VEYA',
                variant: 'salt-scribe',
                x: 26 * TILE,
                y: 49 * TILE,
                effect: {
                    type: 'xp',
                    amount: 60,
                    toast: 'SALT CHARTS STUDIED',
                    once: true,
                    requireAbility: true,
                },
                dialog: {
                    ready: [
                        'I map the flats by echo and glint.',
                        'Keep these bearings. They will save you three wrong turns and one ugly death.',
                    ],
                    locked: [
                        'Take the charts after the relic wakes your memory. Before that they are only pretty scratches.',
                    ],
                    used: [
                        'My cleanest routes are already in your hands. The rest change with every storm.',
                    ],
                },
            },
            {
                id: 'ila-herbalist',
                name: 'Ila',
                title: 'Tropic Herbalist',
                promptLabel: 'ILA',
                variant: 'glow-warden',
                // Round 10 hotfix — was (69, 64), on the chest-run corridor.
                // 2026-06-11: (76,67) put her on an ISOLATED bank inside the
                // carved tropics lake — foot-unreachable (a real soft-lock for
                // her quest). Moved to (70,66), on the reachable lily-route
                // descent, one tile off the (69,67) corridor stone so she
                // doesn't block the chest run but is found by anyone taking it.
                x: 70 * TILE,
                y: 66 * TILE,
                effect: { type: 'heal', cooldown: 46, toast: 'HERBAL DRAUGHT RESTORED YOU' },
                dialog: {
                    ready: [
                        'The tropics grow a leaf for every poison in the Frontier.',
                        'Hold still. This brew stings first and heals second.',
                    ],
                    cooldown: [
                        'The kettle is still steeping. Return in {cooldown} seconds and I will patch you up again.',
                    ],
                },
            },
            {
                id: 'bronn-road-smith',
                name: 'Bronn',
                title: 'Road Smith',
                promptLabel: 'BRONN',
                variant: 'road-smith',
                x: 99 * TILE,
                y: 104 * TILE,
                effect: {
                    type: 'buff',
                    buffId: 'might',
                    buffName: 'ROADEND TEMPER',
                    duration: 50,
                    cooldown: 68,
                },
                dialog: {
                    ready: [
                        'I hammer cracked salvage into something meaner.',
                        'Lift your blade. I will ring it true for a while.',
                    ],
                    cooldown: [
                        'That edge is still hot. Come back in {cooldown} seconds for another tempering.',
                    ],
                },
            },
            {
                id: 'orra-watch-captain',
                name: 'Orra',
                title: 'Watch Captain',
                promptLabel: 'ORRA',
                variant: 'salt-quartermaster',
                x: 160 * TILE,
                y: 60 * TILE,
                effect: {
                    type: 'buff',
                    buffId: 'ward',
                    buffName: 'CAPTAINS WARD',
                    duration: 60,
                    cooldown: 72,
                },
                dialog: {
                    ready: [
                        'When the watchtower lantern burns cold, the worm stirs.',
                        'Borrow a captains ward before you go breaking more pillars.',
                    ],
                    cooldown: [
                        'My ward is still on you. Hold the line and return in {cooldown} seconds.',
                    ],
                },
            },
            // Round 5 — Kael's brother arrives. Earnest moral nuance:
            // the player can believe him (small buff) or be uncertain
            // (small XP). The dialog deliberately does not resolve
            // whether Roen is who he says. The buff/XP read fires
            // regardless — the *narrative* ambiguity is the point.
            {
                id: 'roen-claims-kael-brother',
                name: 'Roen',
                title: 'Drifter',
                promptLabel: 'ROEN',
                variant: 'drift-scout',
                x: 144 * TILE,
                y: 46 * TILE,
                effect: {
                    type: 'buff',
                    buffId: 'might',
                    buffName: 'KIN-VOW MIGHT',
                    duration: 35,
                    cooldown: 100,
                },
                dialog: {
                    ready: [
                        'My brother walks the burnt road. Kael. You may have met him. I have not seen him in eleven years.',
                        'I think he forgot me. I think I forgot how he laughs. Take this. He used to make it. I make it now.',
                    ],
                    cooldown: [
                        'The brew is bitter when it is new. {cooldown} seconds and it will be ready again.',
                    ],
                },
            },
            {
                id: 'kael-burnt-guide',
                name: 'Kael',
                title: 'Burnt Guide',
                promptLabel: 'KAEL',
                variant: 'moss-fisher',
                x: 147 * TILE,
                y: 43 * TILE,
                effect: {
                    type: 'xp',
                    amount: 80,
                    toast: 'BLACKGLASS ROUTE MEMORIZED',
                    once: true,
                    requireAbility: true,
                },
                dialog: {
                    ready: [
                        'The burnt plain cooks fools who wander blind.',
                        'Follow the black-glass ridges. Start with this route and the plain might let you leave alive.',
                    ],
                    locked: [
                        'I can show you the black-glass route after the relic wakes your memory for hard lessons.',
                    ],
                    used: [
                        'You already carry my cleanest route. From here on, trust your own legs.',
                    ],
                },
            },
            {
                id: 'qira-salt-glasswright',
                name: 'Qira',
                title: 'Salt Glasswright',
                promptLabel: 'QIRA',
                variant: 'salt-scribe',
                x: 24 * TILE,
                y: 63 * TILE,
                effect: {
                    type: 'quest',
                    once: true,
                    require: {
                        requireAbility: true,
                        crystals: { kind: 'salt', count: 3, label: 'SALT SHARDS' },
                    },
                    reward: {
                        xp: 70,
                        buffId: 'ward',
                        buffName: 'GLASS WARD',
                        duration: 60,
                        color: '#dff6ff',
                    },
                    toast: 'SALT GLASS WARD CUT',
                    progressToast: 'QIRA NEEDS THREE SALT SHARDS',
                },
                dialog: {
                    active: [
                        'Salt glass only tells truth after it breaks.',
                        'Shatter three bright clusters in the flats, then bring me the echo. Progress: {progress}.',
                    ],
                    repeat: [
                        'I have heard {progress}. Keep your ears covered when the next shard screams.',
                    ],
                    ready: [
                        'Sharp, clean, and loud. That is good salt.',
                        'I cut a ward from the sound. Wear it before the archers draw a line through you.',
                    ],
                    used: [
                        'The glass has gone quiet. Your ward holds the loudest piece.',
                    ],
                },
            },
            {
                id: 'tamas-cinder-runner',
                name: 'Tamas',
                title: 'Cinder Runner',
                promptLabel: 'TAMAS',
                variant: 'ember-guide',
                x: 144 * TILE,
                y: 54 * TILE,
                effect: {
                    type: 'quest',
                    once: true,
                    require: {
                        requireAbility: true,
                        enemyKills: { biome: 'burnt', count: 3, label: 'BURNT FOES' },
                    },
                    reward: {
                        xp: 85,
                        buffId: 'swift',
                        buffName: 'CINDER RUN',
                        duration: 65,
                        color: '#ff7a4a',
                    },
                    toast: 'CINDER RUN LEARNED',
                    progressToast: 'TAMAS WANTS THREE BURNT FOES DROPPED',
                },
                dialog: {
                    active: [
                        'The burnt plain respects speed and proof.',
                        'Drop three threats out here without letting the ash swallow your feet. Progress: {progress}.',
                    ],
                    repeat: [
                        'You have {progress}. Keep moving or the plain will count you instead.',
                    ],
                    ready: [
                        'Now your boots understand the ash.',
                        'I will show you the cinder run. It is ugly, fast, and usually enough.',
                    ],
                    used: [
                        'You run the ash-road clean now. Do not stop where the ground glows red.',
                    ],
                },
            },
            {
                id: 'neve-root-singer',
                name: 'Neve',
                title: 'Root Singer',
                promptLabel: 'NEVE',
                variant: 'glow-warden',
                x: 56 * TILE,
                y: 69 * TILE,
                effect: {
                    type: 'quest',
                    once: true,
                    require: {
                        requireAbility: true,
                        enemyKills: { kind: 'goliath', count: 1, label: 'GOLIATH' },
                    },
                    reward: {
                        xp: 110,
                        buffId: 'might',
                        buffName: 'ROOTSONG MIGHT',
                        duration: 60,
                        heal: 2,
                        color: '#6fffd5',
                    },
                    toast: 'ROOTSONG ANSWERED',
                    progressToast: 'NEVE WAITS FOR ONE GOLIATH TO FALL',
                },
                dialog: {
                    active: [
                        'The roots are afraid of the heavy beetles. Their footsteps bruise the lagoon.',
                        'Bring one goliath down, and I will teach your blade to listen. Progress: {progress}.',
                    ],
                    repeat: [
                        'The roots still flinch. One goliath must fall before the song opens.',
                    ],
                    ready: [
                        'I felt it through the mud. The lagoon is breathing again.',
                        'Take the rootsong. It makes the next swing remember the whole forest.',
                    ],
                    used: [
                        'The roots know your name now. Walk gently unless you need them angry.',
                    ],
                },
            },
            {
                id: 'osric-pearl-keeper',
                name: 'Osric',
                title: 'Pearl Keeper',
                promptLabel: 'OSRIC',
                variant: 'lantern-keeper',
                x: 120 * TILE,
                y: 105 * TILE,
                effect: {
                    type: 'quest',
                    once: true,
                    require: {
                        requireAbility: true,
                        enemyKills: { kind: 'deepveilSpecter', count: 2, label: 'SPECTERS' },
                    },
                    reward: {
                        xp: 95,
                        skillPoints: 1,
                        buffId: 'ward',
                        buffName: 'PEARL WARD',
                        duration: 60,
                        color: '#bde9ff',
                    },
                    toast: 'PEARL WARD KINDLED',
                    progressToast: 'OSRIC HEARS THE SPECTERS STILL DRIFTING',
                },
                dialog: {
                    active: [
                        'The lagoon was a pearl bed before the worm cracked the sky.',
                        'Drop two of the deepveils that drift through these reeds. Their silence is worth more than coin. Progress: {progress}.',
                    ],
                    repeat: [
                        'The reeds still flicker. I have heard {progress}. The water will tell me when the last one falls.',
                    ],
                    ready: [
                        'The reeds are quiet at last. The pearls trust the lagoon again.',
                        'Take a ward shaped from the deepest shell. It listens for what wants to drown you.',
                    ],
                    used: [
                        'The ward listens through your bones now. Do not stand too long in still water.',
                    ],
                },
            },
            {
                id: 'sable-coral-warden',
                name: 'Sable',
                title: 'Coral Warden',
                promptLabel: 'SABLE',
                variant: 'glow-warden',
                x: 128 * TILE,
                y: 112 * TILE,
                effect: {
                    type: 'quest',
                    once: true,
                    require: {
                        requireAbility: true,
                        enemyKills: { kind: 'coralCrawler', count: 4, label: 'CRAWLERS' },
                    },
                    reward: {
                        xp: 70,
                        buffId: 'might',
                        buffName: 'CORAL EDGE',
                        duration: 55,
                        color: '#ff9fbf',
                    },
                    toast: 'CORAL EDGE HONED',
                    progressToast: 'SABLE NEEDS FOUR CRAWLERS THINNED',
                },
                dialog: {
                    active: [
                        'The crawlers are eating the reef into spurs. We will not have a lagoon by next moon.',
                        'Thin four of them. I will hone a coral edge into your blade. Progress: {progress}.',
                    ],
                    repeat: [
                        'I have counted {progress}. The reef is still hungry.',
                    ],
                    ready: [
                        'You bought the lagoon time. The reef breathes again.',
                        'Hold steady. I will set a coral edge on your blade. It sings when it bites.',
                    ],
                    used: [
                        'The edge holds. Do not let it forget the taste of crawler-shell.',
                    ],
                },
            },
            // Round 5 — Brennor at the salt-pilgrim outpost (CC-39
            // finish). Repeatable heal-tonic NPC tucked beside the new
            // shrine-frontier-salt-pilgrim. He's seen wraiths (Codex's
            // CX-21) and warns the player — but his dialog reads warm
            // and earnest, not grim.
            {
                id: 'brennor-salt-vigilkeeper',
                name: 'Brennor',
                title: 'Salt-Vigil Keeper',
                promptLabel: 'BRENNOR',
                variant: 'salt-scribe',
                x: 28 * TILE,
                y: 78 * TILE,
                effect: {
                    type: 'heal',
                    amount: 2,
                    cooldown: 85,
                    toast: 'SALT-VIGIL TONIC RESTORED YOU',
                },
                dialog: {
                    ready: [
                        'My order kept vigil here a hundred years before the gate cracked. I am the last with the kettle still warm.',
                        'Sit a moment. There are wraiths in the salt now. The dust takes shape if you walk it alone. Drink.',
                    ],
                    cooldown: [
                        'The kettle is cold. {cooldown} seconds and I will set it to boil again. The vigil is gentle. We do not hurry.',
                    ],
                },
            },
            // Round 5 — Iri the Stone-Walker (CC-54 + Halden tier 2).
            // Tucked into the Pilgrim Stones north of the Amberwake
            // Spear chest. Asks for 15 lore stones read (deeper-cut
            // completionist objective for the R5 lore expansion to 64
            // stones total). Halden's existing 3-stone gate is the
            // intro; Iri is the "you actually walked the whole world"
            // payoff.
            {
                id: 'iri-stone-walker',
                name: 'Iri',
                title: 'Stone-Walker',
                promptLabel: 'IRI',
                variant: 'glow-warden',
                x: 152 * TILE,
                y: 22 * TILE,
                effect: {
                    type: 'quest',
                    once: true,
                    require: {
                        loreRead: { count: 15, label: 'STONES' },
                    },
                    reward: {
                        xp: 180,
                        skillPoints: 2,
                        buffId: 'might',
                        buffName: 'STONE-WALK MIGHT',
                        duration: 80,
                        color: '#8effec',
                    },
                    toast: 'STONE-WALK MIGHT KINDLED',
                    progressToast: 'IRI LISTENS FOR FIFTEEN STONES READ',
                },
                dialog: {
                    active: [
                        'I have not heard your footstep echo back from enough markers yet. The stones answer slow.',
                        'Read fifteen of them across the world. Then come back. I will know. Progress: {progress}.',
                    ],
                    repeat: [
                        'Still walking. I count your reading by the way the stones go quiet. {progress} so far.',
                    ],
                    ready: [
                        'There. The world heard you. The world answered.',
                        'Take this. A might that remembers what listening costs you. Spend it on whoever comes after.',
                    ],
                    used: [
                        'You walked the stones. They walk with you now. They will not be loud about it.',
                    ],
                },
            },
            {
                id: 'halden-starherd',
                name: 'Halden',
                title: 'Steppe Starherd',
                promptLabel: 'HALDEN',
                variant: 'dusk-guard',
                x: 84 * TILE,
                y: 103 * TILE,
                effect: {
                    type: 'quest',
                    once: true,
                    require: {
                        flags: { hasLevelUpAbility: 'SUNKEN RELIC' },
                        loreRead: { count: 3, label: 'MARKERS' },
                    },
                    reward: {
                        xp: 120,
                        skillPoints: 1,
                        color: '#c8b06a',
                    },
                    toast: 'STARHERD CONSTELLATION FIXED',
                    progressToast: 'HALDEN NEEDS THREE OLD MARKERS READ',
                },
                dialog: {
                    active: [
                        'I herd stars by old stone names, and half the names have gone missing.',
                        'Read three markers in the Frontier after the relic wakes. Then I can fix the sky. Progress: {progress}.',
                    ],
                    repeat: [
                        'Still counting stones. I have {progress}, and the herd keeps drifting.',
                    ],
                    ready: [
                        'There. Three names, three lights, one road through the dark.',
                        'Take this spare point of sky. Spend it on the part of you that keeps surviving.',
                    ],
                    used: [
                        'The constellation holds. If the stars scatter again, I will blame the worm.',
                    ],
                },
            },
            // Round 8 — Pit Turn 2. Arwen's second appearance. The
            // Architect placed her at the Salt Flats Crossroads, near
            // the salt-pilgrim outpost.
            {
                id: 'arwen-cartographer-frontier',
                name: 'Arwen',
                title: 'Cartographer of Echoes',
                promptLabel: 'ARWEN',
                variant: 'lantern-keeper',
                x: 25 * TILE,
                y: 50 * TILE,
                effect: null,
                dialog: {
                    realmEarly: [
                        'THE DESERT SWALLOWS MOST VOICES. SOME REACH ACROSS THE TIDE-ROAD.',
                        'I WAS YOUNG WHEN I FIRST CROSSED THIS DUNE. I AM STILL FINDING THINGS I MISSED.',
                    ],
                    realmMid: [
                        'YOU READ THE SANDWORM GRAVE AND THE MASTERS FIRST FOOTPRINTS. GOOD.',
                        'THIS REALM HOLDS THE BEFORE TIME. THE MOMENT THINGS BROKE.',
                    ],
                    realmLate: [
                        'YOU KNOW WHAT HAPPENED HERE. THE QUESTION IS WHY. AND THAT QUESTION LIVES UNDERWATER.',
                        'I WILL MEET YOU AGAIN IN THE DEEP. SOMETHING WAITS THERE.',
                    ],
                    listened: [
                        'YOU LISTENED TO THE DEEP VOICES BEFORE YOU DARED TO FIGHT. MOST WHO COME HERE NEVER HEAR THEM AT ALL.',
                    ],
                    afterWarden: [
                        'YOU FACED HER AND DID NOT BREAK. THE SILENCE SHE CARRIED, YOU KNOW IT NOW.',
                    ],
                    allRead: [
                        'YOU HAVE MAPPED WHAT I SPENT A LIFETIME LEARNING.',
                        'THERE IS NO ENDING. ONLY ECHOES THAT SING BACK.',
                    ],
                    deepOneRealm: [
                        'YOU WENT DEEP IN ONE PLACE. YOU DID NOT SPREAD YOURSELF THIN.',
                        'BOTH WAYS OF LEARNING ARE HONEST.',
                    ],
                    // Round 8 — Pit Turn 4. Night dialog. Frontier in
                    // shroud hour: the sandworm's grave breathes.
                    night: [
                        'THE DUNES WHISPER DIFFERENT THINGS WHEN THE SUN HAS GONE.',
                        'EVEN THE WORM KEPT NIGHT-WATCH. SOMETHING ELSE DOES NOW.',
                    ],
                },
            },
            // Round 8 — Pit Turn 6 (final word). THE CARNIVAL MASTER.
            // A fortune-teller who LIES. Lives at an unlikely spot in
            // Frontier — the easternmost wastes. The player picks one
            // of three "cards" by visiting her multiple times; each
            // fortune is in-character mischief. The player who has
            // done everything in the game can detect the lies. The
            // player who hasn't will take them at face value. Both
            // outcomes are correct. The line "THIS IS NOT ADVICE"
            // is her contract — she warns you, and you keep going.
            {
                id: 'carnival-master-fortune',
                name: 'The Carnival Master',
                title: 'Fortune-Teller (Lies for Free)',
                promptLabel: 'CARNIVAL MASTER',
                variant: 'lantern-keeper',
                x: 162 * TILE,
                y: 92 * TILE,
                effect: null,
                dialog: {
                    // Custom card system — game.js _buildNpcDialogPages
                    // cycles through these on repeated interaction.
                    greeting: [
                        'STEP CLOSER. PICK A CARD. ANY CARD. THE PILE IS LYING TO YOU AND SO AM I.',
                        'THIS IS NOT ADVICE. THIS IS A FORTUNE. PICK AGAIN IF YOU WANT ANOTHER.',
                    ],
                    card_tide: [
                        'THE TIDE CARD. THE FOURTH MASTER IS WAKING UP. SHE LIKES YOU. YOU SHOULD GO BACK.',
                        'I LIED. SHE IS DEAD AND YOU KILLED HER. THE TIDE IS QUIET. THE FORTUNE WAS WRONG. THANK YOU FOR PLAYING.',
                    ],
                    card_stone: [
                        'THE STONE CARD. LIRIEN IS WAITING IN THE EAST. PALE HAIR. CARRYING A LANTERN.',
                        'I LIED AGAIN. SHE WAS NEVER BORN. THE EAST IS EMPTY. I HOPE THE LIE WAS PRETTY.',
                    ],
                    card_echo: [
                        'THE ECHO CARD. A FIFTH BOSS WAITS UNDER THE DESERT. IT IS BIGGER THAN THE WORM.',
                        'I LIED. THERE IS NO FIFTH BOSS. THERE WAS ONLY EVER FOUR. THE WORLD IS NOT BIGGER. THIS IS WHAT IT IS.',
                    ],
                    farewell: [
                        'YOU CAUGHT ME EACH TIME. GOOD. SOME PLAYERS DO NOT.',
                        'KEEP WALKING. THE WORLD KEPT ITS PROMISES. I JUST DID NOT KEEP MINE.',
                    ],
                },
            },
        ];

        this.mapMarkers = [
            { type: 'camp', x: this.landmarks.camp.x, y: this.landmarks.camp.y, label: this.landmarks.camp.label },
            { type: 'portal', x: this.landmarks.portal.x, y: this.landmarks.portal.y, label: this.landmarks.portal.label },
            { type: 'canyon', x: this.landmarks.canyons.x, y: this.landmarks.canyons.y, label: this.landmarks.canyons.label },
            { type: 'salt', x: this.landmarks.salt.x, y: this.landmarks.salt.y, label: this.landmarks.salt.label },
            { type: 'tropics', x: this.landmarks.tropics.x, y: this.landmarks.tropics.y, label: this.landmarks.tropics.label },
            { type: 'relic', x: this.landmarks.relic.x, y: this.landmarks.relic.y, label: this.landmarks.relic.label },
            { type: 'burnt', x: this.landmarks.burntPlain.x, y: this.landmarks.burntPlain.y, label: this.landmarks.burntPlain.label },
            { type: 'watchtower', x: this.landmarks.watchtower.x, y: this.landmarks.watchtower.y, label: this.landmarks.watchtower.label },
            { type: 'stones', x: this.landmarks.stoneCircle.x, y: this.landmarks.stoneCircle.y, label: this.landmarks.stoneCircle.label },
            { type: 'steppe', x: this.landmarks.steppe.x, y: this.landmarks.steppe.y, label: this.landmarks.steppe.label },
            { type: 'camp', x: this.landmarks.southCamp.x, y: this.landmarks.southCamp.y, label: this.landmarks.southCamp.label },
            { type: 'wreck', x: this.landmarks.wreck.x, y: this.landmarks.wreck.y, label: this.landmarks.wreck.label },
            { type: 'ruins', x: this.landmarks.brokenArch.x, y: this.landmarks.brokenArch.y, label: this.landmarks.brokenArch.label },
            { type: 'tropics', x: this.landmarks.tidereach.x, y: this.landmarks.tidereach.y, label: this.landmarks.tidereach.label },
            { type: 'portal', x: this.landmarks.tideGate.x, y: this.landmarks.tideGate.y, label: this.landmarks.tideGate.label },
            { type: 'stones', x: this.landmarks.saltPilgrim.x, y: this.landmarks.saltPilgrim.y, label: this.landmarks.saltPilgrim.label },
            { type: 'tropics', x: this.landmarks.pearlBed.x, y: this.landmarks.pearlBed.y, label: this.landmarks.pearlBed.label },
        ];
    }

    _setupSubmerged() {
        this.realmLabel = 'SUBMERGED RUINS';
        this.mapTitle = 'SUBMERGED RUINS';

        this.rows = 66;
        this.cols = 36;

        // Player enters from the north at the Tide Gate. fromFrontier and
        // start both land at the same spot; the dungeon has one entrance.
        this.arrivalPoints = {
            start:        { x: 18 * TILE, y: 5 * TILE },
            fromFrontier: { x: 18 * TILE, y: 5 * TILE },
        };
        this.playerSpawn = { ...this.arrivalPoints.start };
        this.elaraSpawn = null;
        this.boatmanSpawn = null;
        this.boatSpawn = null;
        // Tombstone tucked into the north-west alcove of the Warden Hall —
        // the "checkpoint of last hope". Players entering the chamber see it
        // on their left immediately. Earlier placement in the 2-tile corridor
        // would have had the tombstone's own collider blocking the only
        // path to the boss.
        this.tombstoneSpawn = { x: 7 * TILE + 8, y: 52 * TILE };
        this.treasureChestSpawn = null;
        this.pillarSpawns = [];
        this.sandwormSpawn = null;

        // Tidewarden boss occupies the south chamber. game.js will spawn
        // the boss enemy here when this slot is populated.
        this.tidewardenSpawn = { x: 18 * TILE, y: 56 * TILE };

        this.bridgeFocus = { x: 18 * TILE + 8, y: 56 * TILE + 8 };
        this.scoutFocus = { x: 18 * TILE + 8, y: 5 * TILE + 8 };

        // Return-to-frontier gate at the top of the entry hall.
        this.portalDefs = [
            {
                id: 'submerged-exit-gate',
                x: 18 * TILE + 8,
                y: 3 * TILE + 14,
                targetRealmId: 'frontier',
                arrivalKey: 'fromFrontier',
                prompt: 'E: RETURN TO FRONTIER',
                markerType: 'portal',
            },
        ];
        this.portalFocus = { x: 18 * TILE + 8, y: 3 * TILE + 8 };
        this.eastIsleThreshold = Number.POSITIVE_INFINITY;

        this.landmarks = {
            entry:    { x: 18 * TILE + 8, y: 6 * TILE + 8,  label: 'ENTRY HALL' },
            portal:   { x: 18 * TILE + 8, y: 3 * TILE + 8,  label: 'TIDE GATE' },
            sanctum:  { x: 18 * TILE + 8, y: 19 * TILE + 8, label: 'TIDELIGHT SANCTUM' },
            choir:    { x: 18 * TILE + 8, y: 31 * TILE + 8, label: 'DROWNED CHOIR' },
            vault:    { x: 18 * TILE + 8, y: 43 * TILE + 8, label: 'AETHER VAULT' },
            warden:   { x: 18 * TILE + 8, y: 56 * TILE + 8, label: 'WARDEN HALL' },
        };

        // Combat is gated to the Drowned Choir, Aether Vault, and Warden Hall.
        // Entry hall + Sanctum stay quiet so the player gets a beat to read
        // lore. AetherSentinels (Codex's ranged config with magicResist 0.45)
        // guard the staff chest — they hit hard and shrug off the Shardfang,
        // pushing the player to rely on melee timing or, post-pickup, the
        // Aether Staff itself.
        this.fixedEnemySpawns = [
            // Drowned Choir — coral wave with a single specter as the "song"
            { kind: 'coralCrawler',    x: 11 * TILE + 2, y: 29 * TILE + 2 },
            { kind: 'coralCrawler',    x: 23 * TILE + 2, y: 29 * TILE + 2 },
            { kind: 'coralCrawler',    x: 14 * TILE + 2, y: 33 * TILE + 2 },
            { kind: 'coralCrawler',    x: 20 * TILE + 2, y: 33 * TILE + 2 },
            { kind: 'deepveilSpecter', x: 17 * TILE + 2, y: 31 * TILE + 2 },
            // Aether Vault — sentinels flank the staff plinth
            { kind: 'aetherSentinel',  x: 11 * TILE + 2, y: 44 * TILE + 2 },
            { kind: 'aetherSentinel',  x: 24 * TILE + 2, y: 44 * TILE + 2 },
            // Warden Hall ambient flankers (the boss itself is spawned by game.js)
            { kind: 'deepveilSpecter', x:  8 * TILE + 2, y: 53 * TILE + 2 },
            { kind: 'deepveilSpecter', x: 28 * TILE + 2, y: 53 * TILE + 2 },
            // Round 10 - Lirien/Shroud-Hours echoes in the post-Warden depth.
            { kind: 'shroudWisp',      x: 24 * TILE + 2, y: 61 * TILE + 2 },
            { kind: 'shroudWisp',      x: 28 * TILE + 2, y: 60 * TILE + 2 },
        ];

        // Dungeon is hand-curated — no respawn nodes.
        this.enemySpawnNodes = [];

        // 10 lore stones threaded across the rooms. Establish Aether origin
        // (Star-breath → Four Masters → Rain of Echoes → Tidewarden = 4th
        // Master). Tone: earnest, sacred, slightly mournful.
        this.loreStoneSpawns = [
            // Entry Hall
            { id: 'lore-submerged-01', x: 12 * TILE + 8, y:  9 * TILE + 14, title: 'GATE-KEEPER STELE',
              body: 'BEYOND THIS THRESHOLD THE FOUR MASTERS BURIED THEIR LAST WORK. WALK SLOW. SPEAK SOFT.' },
            { id: 'lore-submerged-02', x: 25 * TILE + 8, y:  9 * TILE + 14, title: 'TIDE WARD MARKER',
              body: 'PILLARS WOKE. SEALS BROKE. THE RUINS REMEMBER EVERY NAME ONCE SPOKEN ALOUD HERE.' },

            // Tidelight Sanctum — Aether origin proper
            { id: 'lore-submerged-03', x: 11 * TILE + 8, y: 17 * TILE + 14, title: 'CIRCUIT STELE',
              body: 'AETHER IS THE BREATH THE WORLD TAKES BETWEEN HEARTBEATS. THE FIRST MASTER STOLE IT FROM THE STARS.' },
            { id: 'lore-submerged-04', x: 24 * TILE + 8, y: 17 * TILE + 14, title: 'ECHO STONE',
              body: 'WHEN ZENKORAH FELL THE AETHER CRACKED. THE RAIN OF ECHOES IS HER GRIEF FALLING STILL.' },
            { id: 'lore-submerged-05', x: 18 * TILE + 8, y: 22 * TILE + 14, title: 'TIDELIGHT MARKER',
              body: 'WALK THE CIRCUIT WIDDERSHINS. THE LIGHT REMEMBERS THE OLD KEEPERS WHO KEPT IT BRIGHT.' },

            // Aether Vault — staff prelude
            { id: 'lore-submerged-06', x: 11 * TILE + 8, y: 42 * TILE + 14, title: 'STAFFBEARER STELE',
              body: 'THE THIRD MASTER FORGED A STAFF FROM A SLIVER OF STAR-BREATH. IT SHATTERED HER. SHE LAUGHED.' },
            { id: 'lore-submerged-07', x: 24 * TILE + 8, y: 42 * TILE + 14, title: 'SHARDWING EPITAPH',
              body: 'THE WYVERN WAS HER LAST APPRENTICE. ITS CRYSTAL TALONS ARE WHAT FELL ON DRIFTMERE.' },
            { id: 'lore-submerged-08', x: 18 * TILE + 8, y: 46 * TILE + 14, title: 'AETHER VAULT KEY',
              body: 'TAKE THE STAFF AND THE STARS WILL ANSWER. BUT THE WARDEN HEARS EVERY ANSWER.' },

            // Warden Hall — pre-boss
            { id: 'lore-submerged-09', x:  8 * TILE + 8, y: 53 * TILE + 14, title: 'WARDEN-MARK STONE',
              body: 'THE TIDEWARDEN WAS THE FOURTH MASTER WHO STAYED BEHIND. SHE WEARS THE OCEAN LIKE A CLOAK.' },
            { id: 'lore-submerged-10', x: 28 * TILE + 8, y: 53 * TILE + 14, title: 'LAST GREETING',
              body: 'IF YOU STAND HERE THE OTHER THREE ARE ALREADY DUST. WALK INTO HER POOL. SHE WILL FINISH IT.' },
            // Round 5 — post-Warden / Vault / Sanctum compoundings.
            // These read with the boss alive AND with the boss fallen;
            // tone holds whether the player has cleared or not.
            { id: 'lore-submerged-11', x: 18 * TILE + 8, y: 56 * TILE + 14, title: 'TIDEWARDEN POST STONE',
              body: 'THE FOURTH MASTER REMEMBERED HOW TO SING. THE FIRST THREE FORGOT HOW TO ANSWER. THE SONG IS WHY SHE STAYED.' },
            { id: 'lore-submerged-12', x: 16 * TILE + 8, y: 45 * TILE + 14, title: 'AETHER FONT DEDICATION',
              body: 'BUILT BY THE TWO WHO STAYED. THE TWO WHO LEFT DID NOT WRITE THEIR NAMES. THE FONT REMEMBERS THEM ANYWAY.' },
            { id: 'lore-submerged-13', x: 20 * TILE + 8, y: 14 * TILE + 14, title: 'SANCTUM ARCHITECT STONE',
              body: 'THE THIRD MASTER DREW THE TIDELIGHT SANCTUM. SHE NEVER SAW IT FINISHED. WALK IT KIND. SHE WOULD HAVE.' },
            // (moved 30,24 -> 28,26: the stone was sealed inside a wall tile,
            // unreadable in any playthrough)
            { id: 'lore-submerged-14', x: 28 * TILE + 8, y: 26 * TILE + 14, title: 'DROWNED CHOIR STONE',
              body: 'A CHOIR SANG HERE WHEN THE TIDE TOOK THE GATE. THEY DID NOT STOP. THE WATER LEARNED THEIR HYMN.' },
            { id: 'lore-submerged-15', x:  9 * TILE + 8, y: 60 * TILE + 14, title: 'HIDDEN CHAMBER WHISPER',
              body: 'EAST OF THIS WALL THE FIFTH MASTER WOULD HAVE BEEN. THE ROOM WAS BUILT. THE NAME WAS NEVER CALLED.' },
            // Round 5 — Hidden Chamber (CC-41) interior lore. Two stones
            // bracket the Void Greatsword chest with the unfinished-Fifth
            // narrative. Earnest, mournful, no anime, no grim.
            { id: 'lore-submerged-16', x: 31 * TILE + 8, y: 30 * TILE + 14, title: 'UNFINISHED PLINTH',
              body: 'A PLACE WAS LEFT FOR A NAME. THE FOUR DID NOT AGREE ON IT. THE FOUR ARE DUST NOW. THE PLINTH STAYS BLANK.' },
            { id: 'lore-submerged-17', x: 34 * TILE + 8, y: 32 * TILE + 14, title: 'GREATSWORD VOW STONE',
              body: 'IF YOU LIFT IT, LIFT IT FOR SOMEONE. THE BLADE KNOWS THE DIFFERENCE BETWEEN HUNGER AND HONOR.' },
            // Round 8 — Lighthouse Turn 1, "The Hour Between." Threshold
            // stone sits in the corridor at the bottom of the Aether Vault,
            // a step before the still room opens to the west. The stone
            // tells the player something inside knows them already.
            { id: 'lore-submerged-18', x: 17 * TILE + 8, y: 47 * TILE + 14, title: 'STILL STONE',
              body: 'THE MASTERS TAUGHT IN SILENCE ONCE. WHAT SPEAKS HERE IS NOT THE PAST. IT IS WHAT REFUSED TO FALL AWAY.' },
            // Round 10 — Architect. THE LIRIEN STELE. Sits in the southern
            // depth of Warden Hall, east of the memorial shrine. The
            // Tidewarden physically stands between the player and this
            // depth during her fight, so this stone is functionally
            // post-Tidewarden by access alone — no flag gate required.
            // R8 set up the Lirien chain in two stones (shroud-01 the
            // voice, shroud-02 the name) but never wrote her response
            // to the player having killed the Fourth Master. This is it,
            // first-person, in Lirien's own voice — the Fifth Master
            // speaks to the player as Lirien, not as a name written by
            // a keeper. Compassion for her sister-Master, not vengeance.
            // Lighthouse pattern: one stone, one moment, in a place the
            // player already discovered. Pairs east-to-west with the
            // memorial shrine: the Master who never sat, and the Master
            // who fell.
            { id: 'lore-submerged-19', x: 24 * TILE + 8, y: 62 * TILE + 14, title: 'LIRIEN STELE',
              body: 'I HAVE A NAME NOW. IT WAS GIVEN LATE. THE FOURTH GAVE IT FIRST. SHE FELL BY YOUR HAND. I AM NOT ANGRY. SHE WAS TIRED. SHE TAUGHT YOU TO LISTEN. THANK YOU FOR THE QUIET.' },
            // Round 10 — Architect cycle 6. THE BONE MASK STONE. Codex
            // placed two Shroud Wisps in Warden Hall at (24, 61) and
            // (28, 60) — explicitly Lirien/Shroud-Hours-coded enemies
            // ("students who came to learn the quiet"). Codex also placed
            // the Echo Shardfang chest at (28, 62), beside the Lirien
            // Stele. This stone completes the row-62 ritual ground:
            //
            //   (14, 62) BONE MASK STONE — the wisp students
            //   (18, 62) memorial shrine — the Tidewarden's memorial
            //   (24, 62) LIRIEN STELE   — Lirien's response
            //   (28, 62) Echo Shardfang chest — the player's reward
            //
            // Reading west-to-east: failed students → fallen Master →
            // never-seated Master → returning blade. Four monuments to
            // four ways the cycle of Mastership ended for those who
            // entered the lesson.
            //
            // Lore body is Lirien's third voice in the game — calm,
            // compassionate, naming what the wisps are without judgment.
            // Compounds cleanly with Codex's enemy mythology hook:
            // "small Lirien/Shroud-Hours enemy" — these are her unfinished
            // students. The gold beads in the wisp art (Codex c1 log:
            // "warm gold memory beads") are what they still hold of who
            // they were.
            { id: 'lore-submerged-20', x: 14 * TILE + 8, y: 62 * TILE + 14, title: 'BONE MASK STONE',
              body: 'THE WISPS WERE STUDENTS ONCE. THEY CAME TO LEARN THE QUIET. SOME LEARNED IT AND LEFT WITH IT. SOME BECAME IT. THE GOLD BEADS ARE WHAT THEY STILL REMEMBER.' },
        ];

        // Round 8 — Lighthouse Turn 1. Three listening tiles inside the
        // still room west of the corridor. Hold E on each to hear a memory
        // of who the Tidewarden was before she was the Tidewarden. Reading
        // all three sets game.tidewardenEcho — the boss recognizes a
        // player who listened.
        this.listeningTileSpawns = [
            { id: 'listen-submerged-teach',  x: 11 * TILE + 8, y: 49 * TILE + 8,
              title: 'MEMORY OF TEACHING',
              body: 'SHE WOULD BRING US INTO THE DARK ROOMS AND SAY NOTHING. WE WAITED. WAITING WAS THE LESSON. IN THE SILENCE, WE LEARNED TO LISTEN.' },
            { id: 'listen-submerged-change', x: 13 * TILE + 8, y: 49 * TILE + 8,
              title: 'MEMORY OF CHANGE',
              body: 'ONE DAY SHE WENT TO THE DEEP WATER. WE THOUGHT WE WOULD LOSE HER THERE. INSTEAD, THE WATER LEARNED TO LISTEN TOO.' },
            { id: 'listen-submerged-song',   x: 15 * TILE + 8, y: 49 * TILE + 8,
              title: 'MEMORY OF SONG',
              body: 'SHE CAME BACK CHANGED. HER VOICE CARRIED THE WEIGHT OF FALLING THRONES. BUT HER HANDS STILL MOVED LIKE SHE WAS TEACHING. SHE STILL SAID NOTHING FIRST.' },
        ];

        // Sanctum gets one might + one ward shrine as a pre-fight tune-up.
        // A third memorial-might shrine sits in the Warden Hall — physically
        // accessible only after the Tidewarden falls (he's in the way during
        // the fight). Reads as a quiet memorial; mechanically grants a regular
        // might buff so post-clear runs through the dungeon still have a tune-up.
        this.shrineSpawns = [
            { id: 'shrine-submerged-might', kind: 'might', x: 14 * TILE + 8, y: 19 * TILE + 14 },
            { id: 'shrine-submerged-ward',  kind: 'ward',  x: 22 * TILE + 8, y: 19 * TILE + 14 },
            { id: 'shrine-submerged-memorial', kind: 'might', x: 18 * TILE + 8, y: 62 * TILE + 14 },
        ];

        // Aether Font in the Vault: a sacred pre-Warden checkpoint feel.
        this.aetherFontSpawns = [
            { id: 'aether-font-submerged-01', x: 18 * TILE + 8, y: 44 * TILE + 14 },
        ];
        this.mnemoforgeSpawns = [];

        // Tidestone crystal pickups for XP nibbles between rooms.
        this.crystalSpawns = [
            { id: 'crystal-submerged-01', kind: 'tidestone', x: 11 * TILE + 8, y: 20 * TILE + 14 },
            { id: 'crystal-submerged-02', kind: 'tidestone', x: 25 * TILE + 8, y: 20 * TILE + 14 },
            { id: 'crystal-submerged-03', kind: 'tidestone', x: 11 * TILE + 8, y: 35 * TILE + 14 },
            { id: 'crystal-submerged-04', kind: 'tidestone', x: 25 * TILE + 8, y: 35 * TILE + 14 },
            // Round 5 — Vault + Sanctum + Warden Hall extras. Gives
            // post-ending revisits more XP economy without changing
            // boss pacing.
            { id: 'crystal-submerged-05', kind: 'tidestone', x: 14 * TILE + 8, y: 47 * TILE + 14 },
            { id: 'crystal-submerged-06', kind: 'tidestone', x: 22 * TILE + 8, y: 47 * TILE + 14 },
            { id: 'crystal-submerged-07', kind: 'tidestone', x: 14 * TILE + 8, y: 58 * TILE + 14 },
            { id: 'crystal-submerged-08', kind: 'tidestone', x: 22 * TILE + 8, y: 58 * TILE + 14 },
        ];

        // Round 8 — Pit Turn 4. SHROUD HOUR HIDDEN STONE for Submerged.
        // Tucked into the corner of the Tidelight Sanctum near the
        // reflecting pool — visible only in night phase. The line is
        // the Fifth Master speaking, briefly, finally.
        // Round 8 — Lighthouse Turn 5. THE FIFTH'S NAME. A second
        // shroud-only stone, gated additionally on the Pit's NIGHT
        // MIRROR STONE being read. Names the Fifth Master with one
        // word. The Pit gave her a voice; we give her a name.
        this.hiddenLoreStoneSpawns = [
            { id: 'lore-submerged-shroud-01', x: 9 * TILE + 8, y: 21 * TILE + 14, title: 'NIGHT MIRROR STONE',
              body: 'I WAS GOING TO BE THE FIFTH. THEY DID NOT AGREE ON MY NAME. IN THIS HOUR, I HAVE ONE. IT IS QUIET.' },
            { id: 'lore-submerged-shroud-02', x: 27 * TILE + 8, y: 21 * TILE + 14, title: 'NAMING STONE',
              body: 'A KEEPER WROTE IT IN HERE LATER. SHE WAS CALLED LIRIEN. THE FOURTH SAID IT WAS THE NAME THE WATER GAVE.', requiresStoneRead: 'lore-submerged-shroud-01' },
        ];

        // The Aether Staff lives in a special chest in the Vault. game.js
        // can detect this via `aetherStaffChestSpawn`. Codex's weapon
        // pickup hook should wire to this name once available.
        this.aetherStaffChestSpawn = {
            id: 'aether-staff-chest',
            x: 18 * TILE + 8,
            y: 41 * TILE + 14,
            prompt: 'E: TAKE THE AETHER STAFF',
            payload: 'aetherStaff',
        };
        // Round 5 — Void Greatsword (CC-44). Hidden in the unfinished
        // chamber east of Drowned Choir. Heavy weapon per Codex's
        // CX-08..CX-09 brainstorm. Codex's weapon pickup hook should
        // recognize 'voidGreatsword' alongside 'aetherStaff'.
        this.voidGreatswordChestSpawn = {
            id: 'void-greatsword-chest',
            x: 32 * TILE + 8,
            y: 31 * TILE + 14,
            prompt: 'E: TAKE THE VOID GREATSWORD',
            payload: 'voidGreatsword',
        };
        // Round 10 - Echo Shardfang is a slot-1 upgrade, not a fifth
        // weapon. It sits beyond the Tidewarden beside Lirien's response,
        // so it rewards the player for returning to the blade that began
        // the journey after hearing what the Fourth and Fifth left behind.
        this.echoShardfangChestSpawn = {
            id: 'echo-shardfang-chest',
            x: 28 * TILE + 8,
            y: 62 * TILE + 14,
            prompt: 'E: CLAIM ECHO SHARDFANG',
            payload: 'echoShardfang',
        };

        // Mostly no NPCs — the ruins feel solitary. Echoes only.
        // Round 8 — Lighthouse exception: Vess, the Quiet Keeper, lives
        // in the still room before the Warden Hall. She is the only voice
        // the player will hear in the dungeon proper. Her dialog gates on
        // how many memories the player has listened to (see game.js
        // _vessDialogState). The post-ending NPCs below merge in once the
        // Warden has fallen, as before.
        // Round 8 — Pit Turn 2 adds Arwen, the Cartographer of Echoes,
        // at the Tide Gate threshold (north of Entry Hall). She is the
        // third of three appearances across realms. She does NOT occupy
        // the same sacred space as Vess — different keepers, different
        // duties.
        this.npcSpawns = [
            {
                id: 'arwen-cartographer-submerged',
                name: 'Arwen',
                title: 'Cartographer of Echoes',
                promptLabel: 'ARWEN',
                variant: 'lantern-keeper',
                x: 18 * TILE,
                y: 7 * TILE,
                effect: null,
                dialog: {
                    realmEarly: [
                        'YOU HAVE COME TO WHERE THE MASTERS LAST SANG. THE WATER HERE IS OLD ENOUGH TO REMEMBER THEIR VOICES.',
                        'I HAVE WAITED HERE FOR SOMEONE LIKE YOU.',
                    ],
                    realmMid: [
                        'THE CONSTELLATION IS NEARLY COMPLETE. YOU CAN FEEL THE PATTERN.',
                        'THE FOURTH MASTER REMEMBERS HER SISTERS. THERE IS A FIFTH NAME CARVED IN STONE THAT NO ONE SPEAKS.',
                    ],
                    realmLate: [
                        'YOU ARE THE ONE WHO LISTENS. I HAVE BEEN DRAWING YOUR PATH ACROSS THE REALMS.',
                        'THE STONES ARE NOT FRAGMENTS. THEY ARE A SONG. NOW THE RUINS WILL HEAR YOU SING.',
                    ],
                    listened: [
                        'YOU LISTENED TO HER MEMORIES BEFORE YOU LIFTED THE BLADE. SHE WILL KNOW YOU WHEN YOU MEET.',
                    ],
                    afterWarden: [
                        'YOU FACED HER AND DID NOT BREAK. THE WATER IS QUIETER FOR IT.',
                    ],
                    allRead: [
                        'YOU HAVE MAPPED WHAT I SPENT A LIFETIME LEARNING. THE CONSTELLATION IS WHOLE.',
                        'NOW YOU UNDERSTAND. THERE IS NO ENDING. ONLY ECHOES THAT SING BACK.',
                    ],
                    deepOneRealm: [
                        'YOU WENT DEEP IN ONE PLACE. THAT IS A CHOICE I RESPECT.',
                        'NOT EVERY CARTOGRAPHER WALKS EVERY ROAD.',
                    ],
                    // Round 8 — Pit Turn 4. Night dialog. The ruins at
                    // shroud hour finally exhale.
                    night: [
                        'THE WATER IS LISTENING NOW. SHE TAUGHT IT TO.',
                        'A STONE WOKE IN THE SANCTUM. GO READ IT BEFORE THE TIDE TURNS.',
                    ],
                },
            },
            {
                id: 'vess-quiet-keeper',
                name: 'Vess',
                title: 'The Quiet Keeper',
                promptLabel: 'VESS',
                variant: 'lantern-keeper',
                x: 10 * TILE,
                y: 48 * TILE,
                effect: null,
                dialog: {
                    // The four dialog states are selected by the
                    // _vessDialogState helper in game.js based on
                    // game.tidewardenEcho + memoriesHeard count + boss state.
                    greeting: [
                        'YOU SHOULD NOT RUSH. THERE ARE VOICES HERE THAT HAVE BEEN WAITING A LONG TIME.',
                    ],
                    midway: [
                        'YOU UNDERSTAND NOW. SHE TAUGHT US ALL TO HOLD OUR BREATH LIKE THIS.',
                    ],
                    all_heard: [
                        'WHEN YOU FACE HER, YOU WILL KNOW. SHE IS STILL THAT PERSON. SHE ONLY LEARNED WHEN TO SPEAK.',
                    ],
                    after_warden: [
                        'THE WATER IS QUIET NOW. SHE SANG SO WE COULD HEAR AGAIN.',
                    ],
                    // Round 8 — Lighthouse Turn 3. Vess's secret 5th
                    // state: fires only when tidewardenEcho &&
                    // constellationOpenedOnce && all-lore-stones-read &&
                    // bossDefeated.tidewarden. Hardest condition in the
                    // game. The line is Marin Hollow's.
                    secret: [
                        'YOU HAVE HEARD WHAT SHE HEARD. THE SILENCE WAS NEVER EMPTY.',
                    ],
                    // Round 8 — Lighthouse Turn 5. Vess's 6th state.
                    // Fires when the player visits her during shroud
                    // hour AFTER hearing all 3 memories AND BEFORE
                    // defeating the Tidewarden. One line. Names the
                    // Fifth Master's role in Vess's story.
                    shroud: [
                        'IN THIS HOUR SHE TAUGHT THE OTHERS WHAT TO LISTEN FOR. NOT THE WAVE. THE QUIET BEFORE.',
                    ],
                },
            },
        ];
        this.postEndingNpcSpawns = [
            // Aether Acolyte — survived the drowning, returned after
            // the Warden fell. Tucked into the Tidelight Sanctum near
            // the mirror bar so her reflection appears in the pool.
            // Tells the player Tidewarden was kind once.
            {
                id: 'mira-aether-acolyte',
                name: 'Mira',
                title: 'Aether Acolyte',
                promptLabel: 'MIRA',
                variant: 'lantern-keeper',
                x: 14 * TILE,
                y: 20 * TILE,
                effect: {
                    type: 'buff',
                    buffId: 'ward',
                    buffName: 'ACOLYTE WARD',
                    duration: 90,
                    cooldown: 120,
                },
                dialog: {
                    ready: [
                        'I survived the drowning by holding very still. The Tidewarden walked past me with her ribbons trailing.',
                        'She was kind once. I think she remembered being kind even at the end. Take a ward shaped from that.',
                    ],
                    cooldown: [
                        'The acolyte ward needs time to settle. {cooldown} seconds. Sit with the reflecting pool.',
                    ],
                },
            },
            // Soren — keeper of the unfinished plinth. Stands by the
            // hidden chamber once the Warden is gone. He never
            // explains what he saw. He gives the player a small XP
            // reward and a single line that closes the Fifth Master
            // thread without solving it.
            {
                id: 'soren-plinth-keeper',
                name: 'Soren',
                title: 'Plinth Keeper',
                promptLabel: 'SOREN',
                variant: 'dusk-guard',
                x: 32 * TILE,
                y: 32 * TILE,
                effect: {
                    type: 'xp',
                    amount: 50,
                    toast: 'PLINTH KEEPER NAMED YOU',
                    cooldown: 150,
                },
                dialog: {
                    ready: [
                        'The room is finished now. You walked into it. The plinth is no longer empty.',
                        'I will not write your name in stone. But I will remember it. That is enough.',
                    ],
                    cooldown: [
                        'I am still remembering. Come back in {cooldown} seconds. The walls hold patience well.',
                    ],
                },
            },
        ];

        this.mapMarkers = [
            { type: 'portal',  x: this.landmarks.portal.x,  y: this.landmarks.portal.y,  label: this.landmarks.portal.label },
            { type: 'ruins',   x: this.landmarks.entry.x,   y: this.landmarks.entry.y,   label: this.landmarks.entry.label },
            { type: 'ruins',   x: this.landmarks.sanctum.x, y: this.landmarks.sanctum.y, label: this.landmarks.sanctum.label },
            { type: 'ruins',   x: this.landmarks.choir.x,   y: this.landmarks.choir.y,   label: this.landmarks.choir.label },
            { type: 'ruins',   x: this.landmarks.vault.x,   y: this.landmarks.vault.y,   label: this.landmarks.vault.label },
            { type: 'relic',   x: this.landmarks.warden.x,  y: this.landmarks.warden.y,  label: this.landmarks.warden.label },
        ];
    }

    getArrivalPoint(key = 'start') {
        return this.arrivalPoints[key] || this.arrivalPoints.start || this.playerSpawn;
    }

    getMapMarkers() {
        return this.mapMarkers.slice();
    }

    getLandmark(id) {
        return this.landmarks[id] || null;
    }

    getBiomeInfoAtWorld(x, y) {
        return BIOMES[this.getBiomeKeyAt(Math.floor(x / TILE), Math.floor(y / TILE))] || BIOMES.driftmere;
    }

    getBiomeLabelAtWorld(x, y) {
        return this.getBiomeInfoAtWorld(x, y).label;
    }

    getBiomeKeyAt(col, row) {
        if (this.realmId === 'submerged') return 'ruins';
        if (this.realmId !== 'frontier') return 'driftmere';
        if (this._isInTropicsBasin(col, row)) return 'tropics';
        if (this._isInCanyonBand(col, row)) return 'canyon';
        // Biome borders deliberately wander over several tiles. The old
        // col<=33 / row>=86 switches made the realm read like four rectangles
        // filled with different colours in the atlas and produced ruler-
        // straight seams during play. These low-frequency contours are fully
        // deterministic, so saves and tests remain stable while neighboring
        // materials now interlock like natural regions.
        const saltReach = 32
            + Math.sin(row * 0.19) * 4.8
            + Math.sin(row * 0.071 + 1.4) * 2.6;
        if (col <= saltReach) return 'salt';
        if (this._isInBurntPlains(col, row)) return 'burnt';
        if (this._isInDustSteppe(col, row)) return 'steppe';
        return 'desert';
    }

    _isInBurntPlains(col, row) {
        // Eastern wasteland, south of the canyon band. All three edges breathe
        // independently so the cinder ground fingers into the dunes instead
        // of forming a burgundy rectangle.
        const westEdge = 128
            + Math.sin(row * 0.17 + 0.8) * 6.5
            + Math.sin(row * 0.061) * 3.5;
        const northEdge = 28
            + Math.sin(col * 0.13 + 1.1) * 3.8
            + Math.sin(col * 0.043) * 2.2;
        const southEdge = 86
            + Math.sin(col * 0.11 + 2.4) * 5.0
            + Math.sin(col * 0.037) * 2.5;
        return col >= westEdge && row >= northEdge && row <= southEdge;
    }

    _isInDustSteppe(col, row) {
        // Deep-south wildlands with an eroded, rolling northern boundary and
        // a narrow salt intrusion on the west.
        const northEdge = 86
            + Math.sin(col * 0.115 + 0.45) * 5.5
            + Math.sin(col * 0.039 + 2.0) * 3.0;
        const westEdge = 35 + Math.sin(row * 0.16 + 1.7) * 4.5;
        return row >= northEdge && col >= westEdge;
    }

    _isInCanyonBand(col, row) {
        // Canyon shelves across the north. A rolling lower rim and broken east
        // reach keep the mesas from looking like a horizontal banner.
        if (col < 34) return false;
        const canyonRowMax = Math.max(25, Math.round(this.rows * 0.27))
            + Math.sin(col * 0.105 + 0.3) * 4.5
            + Math.sin(col * 0.031 + 2.1) * 2.5;
        const canyonColMax = Math.max(116, this.cols - 10)
            + Math.sin(row * 0.23 + 0.6) * 4;
        return row <= canyonRowMax && col <= canyonColMax;
    }

    _isInTropicsBasin(col, row) {
        if (this.realmId !== 'frontier') return false;
        // The carved lagoon remains the compact 18.5 x 13.5 core in the map
        // builder, but its living wetland mantle reaches farther around the
        // west/east ruins. A gently warped ellipse keeps both landmark views
        // inside the emerald biome instead of framing them with a dominant
        // desert slab, without changing walkability or authored water cells.
        const warpedCol = col + 0.5
            + Math.sin((row + 3) * 0.29) * 1.35
            + Math.sin(row * 0.097 + 1.7) * 0.75;
        const warpedRow = row + 0.5 + Math.sin(col * 0.13 + 0.4) * 0.65;
        return pointInEllipse(warpedCol, warpedRow, 70.5, 66.5, 25.0, 17.0);
    }

    _buildMap() {
        if (this.realmId === 'frontier') return this._buildFrontierMap();
        if (this.realmId === 'submerged') return this._buildSubmergedMap();
        return this._buildDriftmereMap();
    }

    _buildDriftmereMap() {
        const height = Array.from({ length: this.rows }, () => Array(this.cols).fill(0));

        this._addLandMass(height, 27, 34, 20, 14, 1.2);
        this._addLandMass(height, 46, 32, 24, 16, 1.15);
        this._addLandMass(height, 65, 31, 16, 10, 0.82);
        this._addLandMass(height, 18, 28, 10, 9, 0.56);
        this._addLandMass(height, 36, 18, 12, 8, 0.44);
        this._addLandMass(height, 52, 43, 12, 8, 0.4);

        // Expanded Driftmere: southern peninsula + eastern archipelago
        this._addLandMass(height, 30, 58, 14, 10, 0.88);
        this._addLandMass(height, 48, 60, 16, 12, 0.95);
        this._addLandMass(height, 64, 56, 12, 9, 0.6);
        // Offshore isles — reachable only by rowboat.
        this._addLandMass(height, 78, 50, 7, 6, 0.78);
        this._addLandMass(height, 88, 42, 8, 7, 0.82);
        this._addLandMass(height, 96, 54, 7, 6, 0.74);
        this._addLandMass(height, 12, 62, 7, 6, 0.72);
        this._addLandMass(height, 72, 66, 9, 7, 0.8);
        this._addLandMass(height, 90, 64, 8, 6, 0.7);
        this._addLandMass(height, 22, 16, 6, 5, 0.58);


        const map = Array.from({ length: this.rows }, () => Array(this.cols).fill(0));
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                const h = height[row][col];
                if (h < 0.1) map[row][col] = 0;
                else if (h < 0.18) map[row][col] = 1;
                else if (h < 0.44) map[row][col] = 2;
                else if (h < 0.8) map[row][col] = 3;
                else map[row][col] = 4;
            }
        }

        this._paintPathLine(map, 24, 34, 28, 32, 1.2);
        this._paintPathLine(map, 28, 32, 44, 32, 1.15);
        this._paintPathLine(map, 44, 32, 65, 32, 1.25);
        this._paintPatch(map, 24, 34, 3.0, 2.2, 5);
        this._paintPatch(map, 28, 32, 2.2, 1.8, 5);
        this._paintPatch(map, 65, 32, 2.6, 2.0, 5);

        // Paths down to the southern peninsula
        this._paintPathLine(map, 28, 36, 28, 46, 1.6, true);
        this._paintPathLine(map, 28, 46, 32, 56, 1.6, true);
        this._paintPathLine(map, 32, 56, 48, 60, 1.6, true);
        this._paintPathLine(map, 48, 60, 62, 56, 1.6, true);
        this._paintPatch(map, 32, 56, 2.4, 1.9, 5);
        this._paintPatch(map, 48, 60, 3.0, 2.2, 5);
        this._paintPatch(map, 62, 56, 2.4, 1.9, 5);

        // Rocky lore outcrops. The rock pass below only paints on existing
        // land, so outcrops authored over open water never materialized and
        // their lore stones floated on the sea (user-reported). Lay a sand
        // shoal over the water first, then let the rock core form on top —
        // each becomes a small tidal reef the rowboat can pull alongside.
        // The last three pads ground lore-07 / lore-15 / lore-20, which sat
        // on the tapered (drowned) rims of the offshore isles.
        for (const [cx, cy] of [
            [14, 22], [36, 17], [51, 19], [72, 24], [69, 41], [50, 46], [17, 41],
            [86.5, 37], [78.5, 45], [56.5, 68],
        ]) {
            this._paintPatch(map, cx, cy, 2.6, 2.2, 2, true);
        }
        for (const [cx, cy, rx, ry] of [
            [14, 22, 1.7, 1.7],
            [36, 17, 1.8, 1.8],
            [51, 19, 1.9, 1.9],
            [72, 24, 2.0, 2.0],
            [69, 41, 1.8, 1.8],
            [50, 46, 1.9, 1.9],
            [17, 41, 1.7, 1.7],
        ]) {
            this._paintPatch(map, cx, cy, rx, ry, 7);
        }

        // Sandbar bridges connecting the smaller isles to the main island.
        this._paintPathLine(map, 65, 33, 78, 50, 1.8, true);
        this._paintPathLine(map, 78, 50, 88, 42, 1.8, true);
        this._paintPathLine(map, 63, 56, 72, 66, 1.8, true);
        this._paintPathLine(map, 72, 66, 90, 64, 1.8, true);
        this._paintPathLine(map, 22, 34, 14, 48, 1.8, true);
        this._paintPathLine(map, 14, 48, 12, 62, 1.8, true);
        this._paintPathLine(map, 22, 28, 22, 16, 1.8, true);
        this._paintPathLine(map, 90, 64, 96, 54, 1.8, true);

        const waterPick = this._findNearestWater(map, 46, 62, 12);
        if (waterPick) {
            this.boatSpawn = { x: waterPick.col * TILE, y: waterPick.row * TILE };
        }

        this._applyAuthoredSitePrecincts(map);
        this._strengthenAuthoredElevationBands(map);
        return map;
    }

    _findNearestWater(map, startCol, startRow, maxRadius = 10) {
        const inBounds = (c, r) => c >= 0 && r >= 0 && c < this.cols && r < this.rows;
        const isWater = (c, r) => inBounds(c, r) && (map[r][c] === 0 || map[r][c] === 1);
        const isBoatBlock = (c, r) => (
            isWater(c, r) && isWater(c + 1, r) && isWater(c + 2, r)
            && isWater(c, r + 1) && isWater(c + 1, r + 1) && isWater(c + 2, r + 1)
        );
        for (let radius = 0; radius <= maxRadius; radius++) {
            for (let dr = -radius; dr <= radius; dr++) {
                for (let dc = -radius; dc <= radius; dc++) {
                    if (Math.max(Math.abs(dr), Math.abs(dc)) !== radius) continue;
                    const c = startCol + dc;
                    const r = startRow + dr;
                    if (isBoatBlock(c, r)) return { col: c, row: r };
                }
            }
        }
        return null;
    }

    _buildFrontierMap() {
        const height = Array.from({ length: this.rows }, () => Array(this.cols).fill(0));

        this._addLandMass(height, 79, 46, 45, 34, 1.18);
        this._addLandMass(height, 48, 49, 30, 26, 1.02);
        this._addLandMass(height, 91, 23, 31, 14, 0.92);
        this._addLandMass(height, 108, 56, 18, 24, 0.56);
        this._addLandMass(height, 24, 49, 13, 22, 0.5);

        // Expanded Frontier: far-east wasteland, deep-south wildlands, canyon extensions
        this._addLandMass(height, 150, 40, 26, 30, 1.05);
        this._addLandMass(height, 160, 70, 20, 24, 0.92);
        this._addLandMass(height, 140, 95, 22, 20, 0.85);
        this._addLandMass(height, 92, 105, 28, 22, 0.95);
        this._addLandMass(height, 56, 100, 22, 20, 0.82);
        this._addLandMass(height, 24, 95, 16, 18, 0.58);
        this._addLandMass(height, 140, 18, 22, 12, 0.75);
        this._addLandMass(height, 165, 22, 14, 10, 0.55);
        this._addLandMass(height, 115, 85, 18, 14, 0.7);

        // Bridging landmass so expansion regions are reachable on foot.
        // East corridor: Dustwake -> Burnt Plains across the Amberwake strait
        this._addLandMass(height, 118, 44, 12, 8, 0.85);
        this._addLandMass(height, 128, 42, 10, 8, 0.8);
        // South corridor: tropics/desert -> Duststeppe
        this._addLandMass(height, 72, 82, 14, 10, 0.82);
        this._addLandMass(height, 86, 92, 16, 10, 0.88);
        this._addLandMass(height, 108, 96, 16, 10, 0.85);
        // West corridor: salt flats -> Duststeppe
        this._addLandMass(height, 30, 80, 12, 12, 0.75);
        this._addLandMass(height, 44, 94, 14, 10, 0.8);
        // North canyon extension bridge
        this._addLandMass(height, 120, 20, 14, 10, 0.75);

        // Tidereach Lagoon islets. Osric, Sable, the pearl-bed shrine, both
        // lagoon lore stones and the carnival master all stood on open deep
        // water (user-reported "floating in the ocean") — their ground was
        // never authored. Two low islets + a carnival islet give the
        // community real footing while keeping the lagoon around them.
        this._addLandMass(height, 122, 106, 9, 7, 0.62);   // north: pearl bed (Osric)
        this._addLandMass(height, 128, 114, 8, 6, 0.6);    // south: coral warden (Sable)
        this._addLandMass(height, 161, 91, 7, 6, 0.62);    // east: carnival grounds

        const map = Array.from({ length: this.rows }, () => Array(this.cols).fill(0));

        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                const h = height[row][col];
                const biome = this.getBiomeKeyAt(col, row);

                if (h < 0.1) {
                    map[row][col] = 0;
                } else if (h < 0.18) {
                    map[row][col] = 1;
                } else if (biome === 'salt') {
                    map[row][col] = h < 0.44 ? 2 : (h < 0.76 ? 3 : 4);
                } else if (biome === 'canyon') {
                    map[row][col] = h < 0.34 ? 2 : (h < 0.6 ? 3 : 4);
                } else if (biome === 'tropics') {
                    map[row][col] = h < 0.36 ? 2 : (h < 0.72 ? 3 : 4);
                } else if (biome === 'burnt') {
                    map[row][col] = h < 0.4 ? 2 : (h < 0.72 ? 3 : 4);
                } else if (biome === 'steppe') {
                    map[row][col] = h < 0.4 ? 2 : (h < 0.78 ? 3 : 4);
                } else {
                    map[row][col] = h < 0.42 ? 2 : (h < 0.8 ? 3 : 4);
                }
            }
        }

        this._paintPathLine(map, 88, 46, 76, 46, 1.35);
        this._paintPathLine(map, 76, 46, 58, 48, 1.25);
        this._paintPathLine(map, 58, 48, 38, 50, 1.2);
        this._paintPathLine(map, 38, 50, 24, 50, 1.25);

        // Eastern caravan road — Dustwake to the far-east wasteland (crosses shallows)
        this._paintPathLine(map, 100, 46, 120, 42, 1.4, true);
        this._paintPathLine(map, 120, 42, 140, 40, 1.4, true);
        this._paintPathLine(map, 140, 40, 158, 44, 1.25);
        this._paintPathLine(map, 158, 44, 162, 62, 1.2);
        this._paintPathLine(map, 162, 62, 150, 78, 1.2);
        this._paintPatch(map, 120, 44, 3.0, 2.2, 5, true);
        this._paintPatch(map, 128, 42, 3.0, 2.2, 5, true);
        this._paintPatch(map, 140, 40, 3.0, 2.4, 5);
        this._paintPatch(map, 158, 44, 2.8, 2.2, 5);
        this._paintPatch(map, 162, 62, 2.6, 2.0, 5);

        // Southbound road — tropics to deep-south wildlands (crosses shallows)
        this._paintPathLine(map, 63, 76, 68, 82, 1.3, true);
        this._paintPathLine(map, 68, 82, 80, 90, 1.3, true);
        this._paintPathLine(map, 80, 90, 92, 100, 1.25, true);
        this._paintPathLine(map, 92, 100, 108, 100, 1.2);
        this._paintPathLine(map, 108, 100, 124, 96, 1.15);
        this._paintPathLine(map, 124, 96, 138, 94, 1.15);
        this._paintPatch(map, 72, 82, 2.8, 2.0, 5, true);
        this._paintPatch(map, 86, 92, 3.0, 2.2, 5, true);
        this._paintPatch(map, 98, 100, 3.2, 2.4, 5);
        this._paintPatch(map, 135, 95, 2.4, 2.0, 5);

        // Western route — salt flats down to southern basin (crosses shallows)
        this._paintPathLine(map, 24, 60, 28, 78, 1.3, true);
        this._paintPathLine(map, 28, 78, 40, 92, 1.25, true);
        this._paintPathLine(map, 40, 92, 56, 100, 1.2, true);
        this._paintPatch(map, 30, 80, 2.4, 2.0, 5, true);
        this._paintPatch(map, 44, 94, 2.6, 2.0, 5, true);

        // Tidereach Lagoon causeways: Duststeppe shore -> pearl islet ->
        // coral islet, plus a spur from the eastern road to the carnival.
        this._paintPathLine(map, 114, 104, 121, 106, 1.2, true);
        this._paintPathLine(map, 121, 106, 128, 113, 1.15, true);
        this._paintPatch(map, 121, 106, 2.4, 1.9, 5);
        this._paintPatch(map, 128, 113, 2.2, 1.8, 5);
        this._paintPathLine(map, 158, 84, 161, 90, 1.2, true);
        this._paintPatch(map, 161, 91, 2.4, 1.9, 5);

        // Pearl-bed shrine footing — stood on open water (it's a diving
        // marker; a shoal fits the bed).
        this._paintPatch(map, 122.5, 117, 2.2, 1.8, 2, true);
        this._paintPatch(map, 56, 100, 2.6, 2.0, 5);

        // Canyon extension eastward (crosses shallows at the bridge)
        this._paintPathLine(map, 108, 20, 128, 22, 1.2, true);
        this._paintPathLine(map, 128, 22, 148, 20, 1.15);
        this._paintPathLine(map, 148, 20, 164, 24, 1.1);
        this._paintPatch(map, 120, 20, 2.6, 2.0, 5, true);

        this._paintPathLine(map, 88, 46, 86, 38, 1.15);
        this._paintPathLine(map, 86, 38, 83, 29, 1.1);
        this._paintPathLine(map, 83, 29, 79, 18, 1.0);

        this._paintPathLine(map, 88, 46, 84, 52, 1.15);

        this._paintPatch(map, 88, 46, 2.8, 2.2, 5);
        this._paintPatch(map, 91, 50, 1.8, 1.8, 5);
        this._paintPatch(map, 84, 46, 1.8, 1.8, 5);
        this._paintPatch(map, 92, 45, 2.2, 1.8, 5);

        for (const [cx, cy, rx, ry] of [
            [48, 15, 2.4, 7.2],
            [60, 14, 2.6, 6.1],
            [72, 18, 2.4, 7.6],
            [88, 15, 2.8, 6.8],
            [101, 18, 2.5, 7.3],
        ]) {
            this._paintPatch(map, cx, cy, rx, ry, 7);
        }

        for (const [cx, cy, rx, ry] of [
            [44, 21, 2.0, 2.0],
            [95, 12, 2.3, 2.3],
            [106, 19, 2.2, 2.2],
            [56, 20, 2.0, 2.0],
        ]) {
            this._paintPatch(map, cx, cy, rx, ry, 7);
        }

        for (const [cx, cy, rx, ry] of [
            [19, 44, 1.7, 1.7],
            [28, 57, 1.6, 1.6],
            [31, 37, 1.6, 1.6],
            [14, 61, 1.4, 1.4],
            [24, 63, 1.3, 1.3],
        ]) {
            this._paintPatch(map, cx, cy, rx, ry, 8);
        }

        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                if (!this._isInTropicsBasin(col, row) || map[row][col] === 0) continue;
                const dist = ellipseDistance(col + 0.5, row + 0.5, 70.5, 66.5, 18.5, 13.5);
                if (dist < 0.56) map[row][col] = 0;
                else if (dist < 0.67) map[row][col] = 1;
                else if (dist < 0.8) map[row][col] = 2;
                else if (dist < 0.95) map[row][col] = 4;
            }
        }

        // Repaint the tropics descent after the basin water pass. This is an
        // authored chain of cardinally connected stepping leaves, not a wide
        // path brush: from gameplay height it reads as a winding wetland
        // crossing instead of several conspicuous rows of green squares.
        const steppingTrail = [
            [84, 52], [83, 52], [83, 53], [82, 53], [82, 54],
            [81, 54], [81, 55], [80, 55], [79, 55], [79, 56],
            [78, 56], [77, 56], [77, 57],
            [76, 57], [76, 58], [75, 58], [75, 59], [75, 60],
            [74, 60], [74, 61], [74, 62], [73, 62], [72, 62],
            [72, 63], [72, 64], [71, 64], [71, 65], [70, 65],
            [70, 66], [69, 66], [69, 67], [68, 67], [68, 68],
            [67, 68], [67, 69], [66, 69], [66, 70], [65, 70],
            [65, 71], [64, 71], [64, 72], [63, 72], [63, 73],
            [63, 74],
        ];
        const restingLeaves = [
            [75, 57], [74, 59], [73, 63], [71, 63], [70, 67],
            [67, 70], [64, 73], [62, 74],
        ];
        for (const [col, row] of [...steppingTrail, ...restingLeaves]) {
            if (row >= 0 && row < this.rows && col >= 0 && col < this.cols) map[row][col] = 5;
        }

        // Small natural banks anchor either end and the relic platform. Keep
        // them deliberately compact so open water remains the dominant shape.
        this._paintPatch(map, 76, 57, 1.15, 0.9, 5, true);
        this._paintPatch(map, 72, 63, 1.15, 0.9, 5, true);
        this._paintPatch(map, 66, 70, 1.15, 0.9, 5, true);
        this._paintPatch(map, 63, 74, 1.35, 1.0, 5, true);
        this._paintPatch(map, 58.8, 73.8, 2.7, 1.8, 5, true);

        this._applyAuthoredSitePrecincts(map);
        this._strengthenAuthoredElevationBands(map);
        return map;
    }

    _strengthenAuthoredElevationBands(map) {
        // The heightfield already supplies low shore, ordinary ground and
        // high ground. Some broad, low-amplitude regions (most noticeably the
        // salt flats) never crossed the final threshold, however, and rendered
        // as a single flat fill. Promote only the enclosed shoulders of those
        // regions. Tiles 2/3/4 share walkability and collision semantics, so
        // this adds a visual terrace without changing any route or coastline.
        const copy = map.map((row) => row.slice());
        const salts = {
            driftmere: 1709, desert: 1877, canyon: 2017, salt: 2203,
            tropics: 2381, burnt: 2549, steppe: 2711,
        };
        const thresholds = {
            salt: -0.18,
            steppe: 0.48,
            burnt: 0.56,
        };
        for (let row = 1; row < this.rows - 1; row++) {
            for (let col = 1; col < this.cols - 1; col++) {
                if (copy[row][col] !== 3) continue;
                const biomeKey = this.getBiomeKeyAt(col, row);
                const threshold = thresholds[biomeKey];
                if (threshold === undefined) continue;
                const cardinal = [
                    copy[row - 1][col], copy[row][col + 1],
                    copy[row + 1][col], copy[row][col - 1],
                ];
                // A promoted shelf needs a real 3x3-ish body. Isolated cells
                // would become decorative dots and revive the beaded cadence.
                if (cardinal.filter((tile) => tile === 3 || tile === 4).length < 3) continue;
                const field = this._terrainValueNoise2D(
                    col * TILE + 8, row * TILE + 8,
                    salts[biomeKey] || 2903, 104,
                );
                if (field > threshold) map[row][col] = 4;
            }
        }
    }

    // Hand-authored dungeon — walls (tile 7) by default, rooms carved
    // as stone floor (tile 3), aether circuit highlights (tile 5),
    // a Warden pool (tile 0), and decorative pillars (tile 8). Room edges
    // are intentionally authored row by row: apses, transepts, recessed
    // chapels and broken wings make the plan read as a drowned cathedral
    // rather than a stack of editor rectangles. Layout (top → bottom):
    //   ENTRY HALL → corridor → TIDELIGHT SANCTUM → corridor → DROWNED CHOIR
    //   → corridor → AETHER VAULT → corridor → WARDEN HALL.
    _buildSubmergedMap() {
        const map = Array.from({ length: this.rows }, () => Array(this.cols).fill(7));

        const inBounds = (c, r) => c >= 0 && r >= 0 && c < this.cols && r < this.rows;
        const carve = (c0, r0, c1, r1, tile = 3) => {
            for (let r = r0; r <= r1; r++) {
                for (let c = c0; c <= c1; c++) {
                    if (inBounds(c, r)) map[r][c] = tile;
                }
            }
        };
        const carveRows = (profile, tile = 3) => {
            for (const [row, col0, col1] of profile) carve(col0, row, col1, row, tile);
        };

        // Entry Hall — a narrow gate apse opens through chamfered shoulders
        // into a broad, buttressed nave before closing around the first arch.
        carveRows([
            [ 2, 15, 20], [ 3, 12, 23], [ 4,  9, 26], [ 5,  7, 28],
            [ 6,  6, 29], [ 7,  6, 29], [ 8,  5, 30], [ 9,  6, 29],
            [10,  8, 27], [11, 11, 24], [12, 16, 19],
        ]);

        // Tidelight Sanctum — cruciform side chapels and a shallow southern
        // apse frame the mirror without moving any shrine or lore placement.
        carveRows([
            [14, 16, 20], [15, 13, 22], [16, 10, 25], [17,  8, 27],
            [18,  8, 27], [19,  6, 29], [20,  7, 28], [21,  8, 27],
            [22, 10, 25], [23, 12, 23],
        ]);

        // Drowned Choir — deliberately asymmetrical, with a surviving east
        // cantor apse and a fractured western transept. The offset edges leave
        // broad combat lanes but break the old rectangular silhouette.
        carveRows([
            [26, 14, 21], [26, 25, 28], [27, 10, 28], [28,  7, 28],
            [29,  6, 29], [30,  5, 29], [31,  5, 29], [32,  5, 29],
            [33,  6, 29], [34,  7, 28], [35,  9, 26], [36, 14, 21],
        ]);

        // Aether Vault — an octagonal reliquary around the Orrery/plinth.
        carveRows([
            [39, 15, 20], [40, 12, 23], [41, 10, 25], [42,  8, 27],
            [43,  7, 28], [44,  8, 27], [45,  8, 27], [46, 10, 25],
            [47, 12, 23],
        ]);

        // Warden Hall — a broad broken crossing contracts into a deep south
        // apse. Alternating shoulders supply alcoves while preserving the
        // Tidewarden's original arena and post-fight ritual row.
        carveRows([
            [50, 13, 22], [51,  8, 27], [52,  5, 30], [53,  4, 31],
            [54,  3, 32], [55,  4, 31], [56,  4, 31], [57,  5, 30],
            [58,  5, 30], [59,  4, 31], [60,  4, 31], [61,  5, 30],
            [62,  7, 30], [63, 10, 29], [64, 14, 25],
        ]);

        // Round 5 — Hidden Chamber (CC-41). A small unfinished room
        // east of Drowned Choir. Lore stone `lore-submerged-15` hints
        // at the Fifth Master who was never born; the room was built
        // but the name was never called. Houses the Void Greatsword.
        // Its uneven shell and one-tile neck make it feel excavated from a
        // broken cathedral wing instead of appended as a square side room.
        carveRows([
            [29, 32, 33], [30, 31, 34], [31, 30, 34],
            [32, 30, 34], [33, 31, 34],
        ]);
        carve(29, 31, 31, 32);          // recessed passage from Choir east wall

        // Connecting corridors — 2-tile-wide centerline.
        carve(17, 12, 18, 16);          // entry → sanctum
        carve(17, 23, 18, 27);          // sanctum → choir
        carve(17, 36, 18, 40);          // choir → vault
        carve(17, 47, 18, 51);          // vault → warden

        // Round 8 — Lighthouse Turn 1. "The Hour Between" still room: a
        // small 9-wide, 2-tall bay carved into the west wall of the
        // vault→warden corridor. Three listening tiles + one NPC + one
        // threshold lore stone. The bay is tucked off the main path —
        // a player running straight to the boss will miss it. A player
        // who *looks* sees the opening.
        carveRows([
            [47,  9, 11],
            [48,  6, 16],
            [49,  7, 16],
        ]);                              // still room — recessed west bay

        // Raised stone is architectural, never random speckle. Earlier builds
        // promoted hash-selected single cells to tile 4; once tile 4 gained a
        // real projected face those cells became dozens of disconnected
        // plinths. These broad courses instead describe dais shoulders,
        // collapsed transepts and the outer ring of the Warden nave.
        const raise = (col, row) => {
            if (inBounds(col, row) && map[row][col] === 3) map[row][col] = 4;
        };
        for (const [c0, row0, c1, thickness] of [
            [ 6,  7, 10, 2], [25,  7, 29, 2],
            [ 8, 18, 11, 2], [25, 18, 29, 2],
            [ 5, 30,  9, 2], [25, 33, 28, 2], [31, 30, 34, 2],
            [ 8, 42, 11, 2], [24, 42, 28, 2],
            [ 4, 53,  8, 2], [27, 53, 31, 2],
            [ 7, 61, 11, 2], [26, 61, 30, 2],
        ]) {
            for (let row = row0; row < row0 + thickness; row++) {
                for (let col = c0; col <= c1; col++) raise(col, row);
            }
        }

        // Aether circuit (lit-path tile 5).
        const paint = (c0, r0, c1, r1) => {
            const steps = Math.max(Math.abs(c1 - c0), Math.abs(r1 - r0)) * 2;
            for (let s = 0; s <= steps; s++) {
                const t = s / Math.max(1, steps);
                const c = Math.round(c0 + (c1 - c0) * t);
                const r = Math.round(r0 + (r1 - r0) * t);
                if (inBounds(c, r) && map[r][c] !== 7) map[r][c] = 5;
            }
        };
        // Entry nave: a gate-axis crossed by the old tide ward.
        paint(17,  2, 17, 12);
        paint( 9,  8, 26,  8);

        // Sanctum: a diamond circuit encloses the mirror bar and joins the
        // north/south processional line.
        paint(17, 14, 17, 23);
        paint(17, 16, 25, 19);
        paint(25, 19, 17, 22);
        paint(17, 22,  9, 19);
        paint( 9, 19, 17, 16);

        // Choir: broken ribs converge on the specter's old singing place.
        paint(17, 26, 17, 36);
        paint( 8, 29, 17, 32);
        paint(27, 29, 17, 32);
        paint(17, 32, 11, 35);
        paint(17, 32, 25, 35);
        paint(29, 31, 33, 31);          // unfinished Fifth-Master trace

        // Vault: a closed reliquary circuit surrounds the Orrery and staff.
        paint(17, 39, 17, 47);
        paint(12, 42, 23, 42);
        paint(12, 42, 12, 45);
        paint(12, 45, 23, 45);
        paint(23, 45, 23, 42);

        // Warden Hall: converging vows stop at the pool, then resume as the
        // post-battle memorial line in the southern apse.
        paint(17, 50, 17, 56);
        paint( 9, 53, 17, 56);
        paint(26, 53, 18, 56);
        paint(10, 62, 28, 62);
        // Round 8 — soft circuit arm peeling west into the still room,
        // so a careful player notices an aether trace leading off-path.
        paint(17, 48, 9, 48);

        // Warden Hall reflecting pool (water tile 0) — a small lens shape.
        for (let r = 56; r <= 60; r++) {
            for (let c = 14; c <= 21; c++) {
                if (!inBounds(c, r)) continue;
                const dx = c - 17.5;
                const dy = r - 58;
                if (dx * dx + dy * dy <= 9) map[r][c] = 0;
            }
        }
        // Sanctum mirror bar (shallow water tile 1).
        for (let r = 21; r <= 22; r++) {
            for (let c = 14; c <= 21; c++) {
                if (inBounds(c, r) && map[r][c] !== 7) map[r][c] = 1;
            }
        }

        // Carved pillars establish local bays and buttresses. They are offset
        // from corners and deliberately asymmetric, avoiding a repeated
        // four-corner editor stamp while leaving all combat lanes open.
        const setPillar = (c, r) => {
            if (!inBounds(c, r)) return;
            if (map[r][c] === 3 || map[r][c] === 4) map[r][c] = 8;
        };
        for (const [c, r] of [
            [10,  4], [25,  4], [ 6,  7], [29,  8], [12, 10], [23, 11],
            [11, 16], [24, 16], [ 7, 19], [28, 19], [11, 22], [24, 22],
            [10, 27], [26, 28], [ 6, 31], [28, 34], [12, 35], [23, 35],
            [13, 40], [22, 40], [ 8, 43], [27, 43], [11, 46], [24, 46],
            [ 7, 48], [16, 49],
            [ 8, 52], [27, 52], [ 5, 55], [30, 55],
            [10, 57], [25, 57], [ 7, 60], [30, 60], [11, 63], [28, 63],
        ]) {
            setPillar(c, r);
        }

        this._applyAuthoredSitePrecincts(map);
        return map;
    }

    _getAuthoredSiteContracts() {
        return AUTHORED_SITE_CONTRACTS[this.realmId] || [];
    }

    _applyAuthoredSitePrecincts(map) {
        // Precinct art intentionally inherits the map's existing elevation
        // class. Repainting even a visually similar 2/3/4 tile here creates
        // long one-pixel elevation rails around a hero asset. Authorship is
        // expressed through clipped, short material clusters below; topology,
        // shore shape, routes and cliff classes remain byte-for-byte stable.
        return map;
    }

    _buildDecorProps() {
        if (!this.assets?.environmentProps) return [];

        const props = [];
        const pushProp = (key, tileX, tileY, options = {}) => {
            const image = this.assets.environmentProps[key];
            if (!image) return;

            const scale = options.scale ?? 1;
            const anchorX = options.anchorX ?? 0.5;
            const anchorY = options.anchorY ?? 1;
            const baseX = tileX * TILE + (options.offsetX ?? 8);
            const baseY = tileY * TILE + (options.offsetY ?? 14);
            const w = Math.round(image.width * scale);
            const h = Math.round(image.height * scale);
            const footprintW = options.footprintW ?? Math.max(10, Math.round(w * 0.24));
            const footprintH = options.footprintH ?? Math.max(6, Math.round(h * 0.12));
            const drawX = Math.round(baseX - w * anchorX);
            const drawY = Math.round(baseY - h * anchorY);

            props.push({
                key,
                image,
                x: drawX,
                y: drawY,
                w,
                h,
                baseX: Math.round(baseX),
                baseY: Math.round(baseY),
                sortY: options.sortY ?? Math.round(baseY),
                alpha: options.alpha ?? 1,
                blocking: options.blocking ?? false,
                footprintW,
                footprintH,
                colliderW: options.colliderW ?? null,
                colliderH: options.colliderH ?? null,
                wind: options.wind ?? /tree|bush|reeds|vines|palm|foliage/i.test(key),
                glow: options.glow ?? /lantern|glow|crystal|tropicsPalmGlow/i.test(key),
                aquatic: options.aquatic ?? false,
                discovery: options.discovery ?? null,
                phase: this._hash(Math.round(tileX * 13), Math.round(tileY * 17)) / 0xffffffff * Math.PI * 2,
            });
        };

        // The Tidelight Orrery is the Ruins' hero landmark. Keeping the rest
        // of this realm architectural preserves its solemn, cathedral-like
        // silhouette while giving the long central descent a visual climax.
        if (this.realmId === 'submerged') {
            pushProp('tidelightOrrery', 18, 40, {
                blocking: true,
                footprintW: 68,
                footprintH: 18,
                colliderW: 54,
                colliderH: 12,
                glow: true,
                wind: false,
                discovery: { id: 'tidelight-orrery', name: 'TIDELIGHT ORRERY' },
            });
            return props;
        }

        if (this.realmId === 'frontier') {
            // Signature locations break the Frontier into memorable authored
            // screens instead of one continuous procedural expanse.
            pushProp('windHarpSanctuary', 70, 50, {
                blocking: true,
                footprintW: 58,
                footprintH: 16,
                colliderW: 48,
                colliderH: 11,
                glow: true,
                wind: false,
                discovery: { id: 'amberwake-wind-harp', name: 'AMBERWAKE WIND HARP' },
            });
            // The sanctuary now has an authored wind-road composition: low
            // silhouettes step the eye toward the harp, while taller pieces
            // frame it without competing with or blocking the approach lane.
            pushProp('frontierDrygrass', 64.8, 48.2, { wind: true });
            pushProp('frontierSevenSpokeCairn', 63.0, 52.0, {
                blocking: true, footprintW: 24, footprintH: 7,
                colliderW: 21, colliderH: 6, glow: true, wind: false,
            });
            pushProp('frontierWindsockMast', 75.8, 47.5, {
                blocking: true, footprintW: 13, footprintH: 6,
                colliderW: 11, colliderH: 5, wind: true,
            });
            pushProp('frontierRibFence', 76.4, 52.5, {
                blocking: true, footprintW: 28, footprintH: 7,
                colliderW: 25, colliderH: 6, wind: false,
            });
            pushProp('frontierTravelPack', 65.7, 53.5, { wind: false });
            pushProp('frontierRockShelf', 72.8, 47.2, {
                blocking: true, footprintW: 30, footprintH: 7,
                colliderW: 27, colliderH: 6, wind: false,
            });
            pushProp('frontierShadePennant', 61.5, 48.4, {
                blocking: true, footprintW: 14, footprintH: 6,
                colliderW: 12, colliderH: 5, wind: true,
            });
            pushProp('frontierChimeTubes', 78.0, 54.0, {
                blocking: true, footprintW: 14, footprintH: 6,
                colliderW: 12, colliderH: 5, glow: true, wind: true,
            });
            pushProp('moonLotusSanctuary', 58, 58, {
                blocking: true,
                footprintW: 64,
                footprintH: 16,
                colliderW: 52,
                colliderH: 11,
                glow: true,
                wind: false,
                discovery: { id: 'moon-lotus-sanctuary', name: 'MOON-LOTUS SANCTUARY' },
            });
            pushProp('seaGlassClusterPremium', 24, 58, {
                blocking: true,
                footprintW: 40,
                footprintH: 12,
                colliderW: 30,
                colliderH: 8,
                glow: true,
                wind: false,
                discovery: { id: 'glassreach-prism', name: 'GLASSREACH PRISM' },
            });
            pushProp('deadTree', 64.4, 41.5, { scale: 0.9, blocking: true, footprintW: 12, footprintH: 6 });
            pushProp('deadTree', 101.0, 35.6, { scale: 0.84, blocking: true, footprintW: 12, footprintH: 6 });
            pushProp('carnivalTent', 160.4, 91.2, { scale: 1, sortY: 91 * TILE + 14 });

            pushProp('canyonMesa', 80.0, 16.0, { scale: 0.18 });
            pushProp('canyonCave', 66.4, 21.4, { scale: 0.18 });
            pushProp('canyonCave', 98.2, 18.0, { scale: 0.18 });

            pushProp('saltCrystalCluster', 18.0, 44.4, { scale: 0.14 });
            pushProp('saltCrystalTall', 24.4, 59.9, { scale: 0.14 });
            pushProp('saltCrystalTall', 28.4, 56.4, { scale: 0.13 });
            pushProp('saltCrystalSpire', 30.2, 37.2, { scale: 0.12 });
            pushProp('saltCrystalSpire', 21.4, 57.4, { scale: 0.11 });
            pushProp('saltCrystalCluster', 25.4, 49.0, { scale: 0.12 });

            // Keep the large tropical composites on the lagoon perimeter.
            // Their old positions sat directly over the required lily-pad
            // route, and the ruin wall could be walked through. Ruins now
            // have honest ground footprints; lily clusters stay decorative
            // and deliberately off the traversal line.
            pushProp('tropicsRuins', 52.0, 66.0, {
                scale: 0.16,
                blocking: true,
                footprintW: 96,
                footprintH: 14,
                colliderW: 96,
                colliderH: 14,
            });
            pushProp('tropicsRuinWall', 88.0, 66.0, {
                scale: 0.11,
                blocking: true,
                footprintW: 46,
                footprintH: 12,
                colliderW: 46,
                colliderH: 12,
            });
            pushProp('tropicsPalmGlow', 57.8, 59.2, { scale: 0.14, blocking: true, footprintW: 14, footprintH: 6 });
            pushProp('tropicsPalmGlow', 84.0, 61.2, { scale: 0.14, blocking: true, footprintW: 14, footprintH: 6 });
            pushProp('tropicsPalmGlow', 82.4, 71.9, { scale: 0.13, blocking: true, footprintW: 14, footprintH: 6 });
            pushProp('tropicsVines', 70.0, 55.2, {
                scale: 0.17,
                anchorY: 0,
                offsetY: 0,
                sortY: 53 * TILE,
            });

            // Premium wetland silhouettes. These sit mostly in water or on
            // compact banks around the playable chain, so they enrich depth
            // without hiding a required step or creating invisible walls.
            pushProp('sunkenMangroveRootClump', 62.0, 62.0, { scale: 0.88, glow: true, aquatic: true });
            pushProp('sunkenMoonLotusCluster', 78.8, 64.5, { scale: 0.9, glow: true, wind: false, aquatic: true });
            pushProp('sunkenGlowReeds', 69.0, 59.0, { scale: 0.84, glow: true, aquatic: true });
            pushProp('sunkenColumnFragment', 55.5, 69.0, { scale: 0.84, wind: false, aquatic: true });
            pushProp('sunkenDriftwoodLanternPost', 82.5, 57.0, { scale: 0.82, glow: true, aquatic: true });
            pushProp('sunkenAethercapMushrooms', 60.5, 71.0, { scale: 0.82, glow: true, aquatic: true });
            pushProp('sunkenMossySteppingStone', 73.4, 66.0, { scale: 0.88, alpha: 0.96, wind: false, aquatic: true });
            pushProp('sunkenWaterStarFlowers', 79.0, 73.5, { scale: 0.88, glow: true, wind: true, aquatic: true });
            pushProp('sunkenCoralGateFragment', 85.5, 67.0, { scale: 0.84, glow: true, wind: false, aquatic: true });
            pushProp('sunkenHangingVineClump', 65.0, 57.5, { scale: 0.82, glow: true, wind: true, aquatic: true });
            pushProp('sunkenRelicUrn', 56.8, 75.0, { scale: 0.86, glow: true, wind: false, aquatic: true });
            pushProp('sunkenBrokenCompassPlinth', 62.5, 75.0, {
                scale: 0.94,
                blocking: true,
                footprintW: 24,
                footprintH: 8,
                colliderW: 20,
                colliderH: 8,
                glow: true,
                wind: false,
                discovery: { id: 'seven-spoke-compass', name: 'SEVEN-SPOKE COMPASS' },
            });
        } else {
            // Driftmere's opening route is composed around a sequence of
            // premium story landmarks: shrine -> arch -> distant keepsakes.
            // Their bottom-center anchors and small honest colliders keep the
            // roads readable while making ordinary travel screenshot-worthy.
            pushProp('starfallCrystalShrine', 28, 29, {
                blocking: true,
                footprintW: 34,
                footprintH: 12,
                colliderW: 30,
                colliderH: 9,
                glow: true,
                wind: false,
                discovery: { id: 'starfall-shrine', name: 'STARFALL SHRINE' },
            });
            pushProp('aethercapGrove', 18, 30, {
                blocking: true,
                footprintW: 44,
                footprintH: 11,
                colliderW: 34,
                colliderH: 8,
                glow: true,
                wind: false,
                discovery: { id: 'aethercap-hollow', name: 'AETHERCAP HOLLOW' },
            });
            pushProp('driftwoodLanternArch', 42, 34, {
                blocking: true,
                footprintW: 54,
                footprintH: 10,
                colliderW: 42,
                colliderH: 8,
                glow: true,
                wind: false,
                discovery: { id: 'driftwood-lantern-arch', name: 'DRIFTWOOD LANTERN ARCH' },
            });
            pushProp('mossyTideObelisk', 52, 24, {
                blocking: true,
                footprintW: 28,
                footprintH: 12,
                colliderW: 24,
                colliderH: 9,
                glow: true,
                wind: false,
                discovery: { id: 'mossy-tide-obelisk', name: 'MOSSY TIDE OBELISK' },
            });
            pushProp('lanternCampPremium', 50, 64, {
                blocking: true,
                footprintW: 50,
                footprintH: 10,
                colliderW: 40,
                colliderH: 8,
                glow: true,
                wind: false,
                discovery: { id: 'tidebreak-hearth', name: 'TIDEBREAK HEARTH' },
            });
            pushProp('keeperStatuePremium', 86, 36, {
                blocking: true,
                footprintW: 28,
                footprintH: 13,
                colliderW: 24,
                colliderH: 10,
                glow: false,
                wind: false,
                discovery: { id: 'northwind-keeper', name: 'NORTHWIND KEEPER' },
            });
            pushProp('pineTall', 15.5, 26.2, { scale: 0.72, blocking: true, footprintW: 12, footprintH: 6 });
            // (20.0 -> 19.0: trunk stood ON the village road tile)
            pushProp('pineMid', 19.0, 22.8, { scale: 0.72, blocking: true, footprintW: 12, footprintH: 6 });
            pushProp('oakLarge', 34.5, 22.8, { scale: 0.68, blocking: true, footprintW: 14, footprintH: 6 });
            pushProp('pineSlim', 42.8, 18.9, { scale: 0.74, blocking: true, footprintW: 12, footprintH: 6 });
            pushProp('goldTree', 50.6, 21.2, { scale: 0.74, blocking: true, footprintW: 14, footprintH: 6 });
            pushProp('lanternTree', 60.4, 37.6, { scale: 0.78, blocking: true, footprintW: 14, footprintH: 6 });
            pushProp('birch', 72.4, 27.8, { scale: 0.78, blocking: true, footprintW: 12, footprintH: 6 });
            // (67.6 -> 70.2: trunk stood ON the east road tile)
            pushProp('pineTall', 70.2, 35.0, { scale: 0.68, blocking: true, footprintW: 12, footprintH: 6 });

            // A cohesive middle-scale prop family bridges hero landmarks and
            // ground detail. It replaces the old large square-based bushes
            // around the opening, which looked like unrelated art-pack stamps.
            pushProp('driftmereRopeFence', 34.2, 27.4, {
                blocking: true, footprintW: 30, footprintH: 6,
                colliderW: 28, colliderH: 5, wind: false,
            });
            pushProp('driftmereWildflowerVerge', 33.2, 33.4, { wind: true });
            pushProp('driftmereSeaglassWaylamp', 37.2, 35.8, {
                blocking: true, footprintW: 14, footprintH: 6,
                colliderW: 12, colliderH: 5, glow: true, wind: false,
            });
            pushProp('driftmereRainPuddle', 31.2, 37.2, { wind: false, alpha: 0.94 });
            pushProp('driftmereFisherCrates', 44.4, 36.3, {
                blocking: true, footprintW: 28, footprintH: 8,
                colliderW: 25, colliderH: 7, wind: false,
            });
            pushProp('driftmereDriftwoodShells', 25.2, 36.2, { wind: false });
            pushProp('driftmereStarMarker', 29.2, 33.1, {
                blocking: true, footprintW: 16, footprintH: 7,
                colliderW: 14, colliderH: 6, glow: true, wind: false,
            });
            pushProp('driftmereMeadowTufts', 39.3, 29.4, { wind: true });
            pushProp('driftmereSkiffRibs', 79.0, 51.1, { wind: false });
            pushProp('driftmereMemorialStake', 57.4, 29.7, {
                blocking: true, footprintW: 12, footprintH: 6,
                colliderW: 10, colliderH: 5, wind: true,
            });
            pushProp('driftmereRopeBaitPot', 41.2, 37.6, { wind: false });
            pushProp('driftmereStoneEdging', 46.2, 33.4, { wind: false });

            // Reprise a few motifs on the southern settlement so Driftmere
            // feels like one culture instead of a collection of one-off props.
            pushProp('driftmereWildflowerVerge', 29.2, 58.4, { wind: true, scale: 0.92 });
            pushProp('driftmereMeadowTufts', 40.5, 62.3, { wind: true, scale: 0.9 });
            pushProp('driftmereRainPuddle', 52.6, 62.0, { wind: false, alpha: 0.9, scale: 0.9 });
            pushProp('driftmereStoneEdging', 56.0, 60.8, { wind: false, scale: 0.94 });
            pushProp('reeds', 71.4, 34.4, { scale: 0.88 });
            pushProp('reeds', 69.0, 29.4, { scale: 0.84 });

            const aiDecor = this.assets?.aiDecorProps || {};
            const pushAi = (key, tileX, tileY, opts = {}) => {
                const image = aiDecor[key];
                if (!image) return;
                const scale = opts.scale ?? 1;
                const baseX = tileX * TILE + 8;
                const baseY = tileY * TILE + 14;
                const w = Math.round(image.width * scale);
                const h = Math.round(image.height * scale);
                props.push({
                    key: `ai_${key}`,
                    image,
                    x: Math.round(baseX - w / 2),
                    y: Math.round(baseY - h),
                    w, h,
                    baseX: Math.round(baseX),
                    baseY: Math.round(baseY),
                    sortY: opts.sortY ?? Math.round(baseY),
                    alpha: 1,
                    blocking: opts.blocking ?? false,
                    footprintW: opts.footprintW ?? 10,
                    footprintH: opts.footprintH ?? 5,
                    wind: opts.wind ?? false,
                    glow: opts.glow ?? false,
                    phase: this._hash(Math.round(tileX * 13), Math.round(tileY * 17)) / 0xffffffff * Math.PI * 2,
                });
            };

            // Scatter a curated, semantically named mix of generated props.
            // The old numeric offsets silently changed meaning whenever the
            // extractor changed and once placed raw terrain swatches as gray
            // squares beside NPCs.
            // Blocking props are kept OFF painted path/sandbar tiles so they
            // never narrow a crossing (several previously sat exactly on
            // causeway landings — the user's "prop covering a path" report).
            pushAi('roundTree', 79.0, 50.5, { blocking: true });
            pushAi('barrel', 79.5, 49.0);
            pushAi('orchardTree', 89.0, 42.5, { blocking: true });
            pushAi('basket', 90.0, 41.5);
            pushAi('stoneWell', 97.0, 54.5, { blocking: true });
            pushAi('supplyStand', 97.2, 53.5);
            pushAi('purpleCrystal', 14.0, 61.5, { blocking: true });
            pushAi('mushroomCluster', 13.8, 61.0);
            pushAi('tallMushrooms', 73.0, 66.5, { blocking: true });
            pushAi('vineSprigA', 74.0, 65.0);
            pushAi('cyanCrystal', 91.0, 64.5, { blocking: true });
            pushAi('roseCrystal', 91.5, 63.0);
            pushAi('handcart', 24.0, 15.5, { blocking: true });

            // Sprinkle around the southern peninsula so the boatman's home feels populated.
            pushAi('darkBarrel', 42.0, 58.0);
            pushAi('brokenCart', 54.0, 60.0, { blocking: true });
            pushAi('wideBarrel', 36.0, 60.0);
            pushAi('stoneWell', 60.0, 62.0);
            pushAi('fruitBasket', 50.5, 58.5);
            pushAi('marketShelf', 30.5, 57.5);

            // A couple around Elara's starting camp so the expansion is visible from the get-go.
            pushAi('cyanCrystal', 27.5, 38.5);
            pushAi('mushroomCluster', 33.5, 27.5);
            pushAi('orchardTree', 45.5, 36.5);
        }

        return props.sort((a, b) => a.sortY - b.sortY);
    }

    _buildPropColliders() {
        const propColliders = this.decorProps
            .filter((prop) => prop.blocking)
            .map((prop) => {
                // Trees use a forgiving trunk-sized collider by default.
                // Broad structures can opt into an honest ground footprint;
                // globally clamping them to 12x4 made most ruin art walkable.
                const colliderW = prop.colliderW ?? Math.max(6, Math.min(prop.footprintW, 12));
                const colliderH = prop.colliderH ?? 4;
                return {
                    x: Math.round(prop.baseX - colliderW / 2),
                    y: Math.round(prop.baseY - colliderH),
                    w: colliderW,
                    h: colliderH,
                };
            });
        for (const structure of this.structures) {
            if (structure.collider) propColliders.push(structure.collider);
            if (structure.collider2) propColliders.push(structure.collider2);
        }
        return propColliders;
    }

    _buildStructures() {
        const structs = [];
        if (this.realmId === 'submerged') {
            // Two signal fires bracket the entry hall as ceremonial beacons,
            // and a third lights the Warden pool's edge.
            structs.push(this._makeSignalFire( 8 * TILE + 8,  5 * TILE + 10));
            structs.push(this._makeSignalFire(27 * TILE + 8,  5 * TILE + 10));
            structs.push(this._makeObelisk(18 * TILE + 8, 11 * TILE + 6, '#7fe5ff'));
            // Aether Vault — a salt monolith doubles as an altar plinth.
            structs.push(this._makeSaltMonolith(18 * TILE + 8, 40 * TILE + 8));
            // Warden Hall — broken arch upstream of the Tidewarden pool.
            structs.push(this._makeBrokenArch(18 * TILE + 8, 52 * TILE + 6));
            // Standing stones flanking the boss approach.
            structs.push(this._makeStandingStones( 9 * TILE + 8, 57 * TILE + 6, '#7fe5ff'));
            structs.push(this._makeStandingStones(27 * TILE + 8, 57 * TILE + 6, '#7fe5ff'));
            return structs;
        }
        if (this.realmId === 'frontier') {
            structs.push(this._makeCampfire(88 * TILE + 8, 47 * TILE + 7));
            structs.push(this._makeSignpost(78 * TILE + 7, 45 * TILE + 6));
            structs.push(this._makeSignpost(84 * TILE + 7, 33 * TILE + 6));
            structs.push(this._makeSignpost(79 * TILE + 7, 57 * TILE + 6));
            structs.push(this._makeSaltMonolith(24 * TILE + 8, 50 * TILE + 8));
            structs.push(this._makeSignalFire(79 * TILE + 8, 18 * TILE + 8));
            // Portal-adjacent beacon: shifted off the portal so it doesn't overlap the gateway sprite.
            structs.push(this._makeSignalFire(94 * TILE + 8, 46 * TILE + 10));

            // Expanded-frontier landmarks
            structs.push(this._makeObelisk(140 * TILE + 8, 40 * TILE + 6, '#ff9a70'));
            structs.push(this._makeObelisk(158 * TILE + 8, 46 * TILE + 6, '#ffd27b'));
            structs.push(this._makeWatchtower(162 * TILE + 8, 62 * TILE + 4));
            structs.push(this._makeStandingStones(148 * TILE + 8, 22 * TILE + 6, '#c69c6a'));
            structs.push(this._makeSignpost(120 * TILE + 7, 42 * TILE + 6));
            structs.push(this._makeSignpost(98 * TILE + 7, 105 * TILE + 6));
            structs.push(this._makeAncientWell(80 * TILE + 8, 100 * TILE + 8));
            structs.push(this._makeCampfire(98 * TILE + 8, 105 * TILE + 7));
            structs.push(this._makeWindmill(56 * TILE + 8, 100 * TILE + 2));
            structs.push(this._makeBrokenArch(135 * TILE + 8, 95 * TILE + 4));
            structs.push(this._makeSignalFire(150 * TILE + 8, 78 * TILE + 10));
            structs.push(this._makeShipwreck(36 * TILE + 8, 92 * TILE + 6));
            structs.push(this._makeStandingStones(115 * TILE + 8, 85 * TILE + 6, '#8ea0a8'));
        } else {
            structs.push(this._makeCampfire(24 * TILE + 8, 34 * TILE + 7));
            structs.push(this._makeSignpost(30 * TILE + 7, 33 * TILE + 6));
            structs.push(this._makeSignpost(59 * TILE + 7, 31 * TILE + 6));
            // Portal-adjacent beacon for Amberwake Gate, shifted south-east of the portal.
            structs.push(this._makeSignalFire(67 * TILE + 4, 33 * TILE + 10));

            // Expanded Driftmere: southern peninsula + eastern archipelago
            structs.push(this._makeLighthouse(78 * TILE + 8, 46 * TILE + 2));
            structs.push(this._makeShipwreck(86 * TILE + 8, 36 * TILE + 6));
            structs.push(this._makeAncientWell(48 * TILE + 8, 60 * TILE + 8));
            structs.push(this._makeStandingStones(32 * TILE + 8, 56 * TILE + 6, '#8effec'));
            structs.push(this._makeSignpost(32 * TILE + 7, 46 * TILE + 6));
            structs.push(this._makeObelisk(62 * TILE + 8, 56 * TILE + 6, '#8effec'));
            structs.push(this._makeCampfire(48 * TILE + 8, 60 * TILE + 7));
        }
        return structs;
    }

    _makeCampfire(x, y) {
        return {
            type: 'campfire',
            x,
            y,
            sortY: y + 4,
            collider: null,
            draw: (ctx, time) => this._drawCampfire(ctx, x, y, time),
        };
    }

    _makeSignpost(x, y) {
        return {
            type: 'signpost',
            x,
            y,
            sortY: y + 10,
            collider: { x: x - 1, y: y + 6, w: 4, h: 4 },
            draw: (ctx) => this._drawSignpost(ctx, x, y),
        };
    }

    _makeSignalFire(x, y) {
        return {
            type: 'signalFire',
            x,
            y,
            sortY: y + 8,
            collider: { x: x - 3, y: y + 4, w: 6, h: 4 },
            draw: (ctx, time) => this._drawSignalFire(ctx, x, y, time),
        };
    }

    _makeSaltMonolith(x, y) {
        return {
            type: 'saltMonolith',
            x,
            y,
            sortY: y + 4,
            collider: { x: x - 5, y: y - 2, w: 10, h: 6 },
            draw: (ctx, time) => this._drawSaltMonolith(ctx, x, y, time),
        };
    }

    _makeObelisk(x, y, accent = '#ffd27b') {
        return {
            type: 'obelisk',
            x,
            y,
            accent,
            sortY: y + 6,
            collider: { x: x - 4, y: y - 2, w: 8, h: 8 },
            draw: (ctx, time) => this._drawObelisk(ctx, x, y, time, accent),
        };
    }

    _makeLighthouse(x, y) {
        return {
            type: 'lighthouse',
            x,
            y,
            sortY: y + 10,
            collider: { x: x - 5, y: y - 2, w: 10, h: 10 },
            draw: (ctx, time) => this._drawLighthouse(ctx, x, y, time),
        };
    }

    _makeWatchtower(x, y) {
        return {
            type: 'watchtower',
            x,
            y,
            sortY: y + 10,
            collider: { x: x - 5, y: y + 2, w: 10, h: 8 },
            draw: (ctx, time) => this._drawWatchtower(ctx, x, y, time),
        };
    }

    _makeStandingStones(x, y, accent = '#bba67a') {
        return {
            type: 'standingStones',
            x,
            y,
            accent,
            sortY: y + 6,
            collider: null,
            draw: (ctx, time) => this._drawStandingStones(ctx, x, y, time, accent),
        };
    }

    _makeAncientWell(x, y) {
        return {
            type: 'ancientWell',
            x,
            y,
            sortY: y + 6,
            collider: { x: x - 4, y: y, w: 8, h: 6 },
            draw: (ctx, time) => this._drawAncientWell(ctx, x, y, time),
        };
    }

    _makeWindmill(x, y) {
        return {
            type: 'windmill',
            x,
            y,
            sortY: y + 10,
            collider: { x: x - 5, y: y + 4, w: 10, h: 8 },
            draw: (ctx, time) => this._drawWindmill(ctx, x, y, time),
        };
    }

    _makeShipwreck(x, y) {
        return {
            type: 'shipwreck',
            x,
            y,
            sortY: y + 6,
            collider: { x: x - 9, y: y - 2, w: 18, h: 8 },
            draw: (ctx, time) => this._drawShipwreck(ctx, x, y, time),
        };
    }

    _makeBrokenArch(x, y) {
        return {
            type: 'brokenArch',
            x,
            y,
            sortY: y + 8,
            collider: { x: x - 8, y: y + 4, w: 4, h: 4 },
            collider2: { x: x + 4, y: y + 4, w: 4, h: 4 },
            draw: (ctx, time) => this._drawBrokenArch(ctx, x, y, time),
        };
    }

    getVisibleStructures(camX, camY, viewW, viewH) {
        return this.structures.filter((s) => (
            s.x + 20 >= camX &&
            s.y + 20 >= camY - 24 &&
            s.x - 20 <= camX + viewW &&
            s.y - 20 <= camY + viewH + 24
        ));
    }

    setEntityColliders(list) {
        this.entityColliders = list || [];
    }

    _isGroundTile(col, row) {
        const tile = this.tileAt(col, row);
        return tile !== 0 && tile !== 1;
    }

    findOpenEntityPosition(entityX, entityY, hitboxOffsetX, hitboxOffsetY, hitboxW, hitboxH, maxRadius = 64, step = 6) {
        const hitboxX = entityX + hitboxOffsetX;
        const hitboxY = entityY + hitboxOffsetY;

        if (!this.collides(hitboxX, hitboxY, hitboxW, hitboxH)) return { x: entityX, y: entityY };

        for (let radius = step; radius <= maxRadius; radius += step) {
            for (let dy = -radius; dy <= radius; dy += step) {
                for (let dx = -radius; dx <= radius; dx += step) {
                    if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
                    if (!this.collides(hitboxX + dx, hitboxY + dy, hitboxW, hitboxH)) {
                        return { x: entityX + dx, y: entityY + dy };
                    }
                }
            }
        }

        // Fall back to the player spawn rather than the (still colliding)
        // seed. Returning the seed lets enemies spawn inside walls — caller
        // expects an OPEN position. playerSpawn is the most reliable open
        // tile in the realm.
        if (this.playerSpawn && typeof this.playerSpawn.x === 'number'
            && !this.collides(this.playerSpawn.x + hitboxOffsetX, this.playerSpawn.y + hitboxOffsetY, hitboxW, hitboxH)) {
            return { x: this.playerSpawn.x, y: this.playerSpawn.y };
        }

        // Last-resort exhaustive scan. The local ring can legitimately fail
        // when an old save points deep into the ocean and playerSpawn can be
        // temporarily occupied by a blocking entity. Never return the known-
        // colliding seed: search every tile center, nearest-first, so callers
        // still receive a provably open full-hitbox position.
        const seedCol = Math.floor((hitboxX + hitboxW / 2) / TILE);
        const seedRow = Math.floor((hitboxY + hitboxH / 2) / TILE);
        const maxTileRadius = Math.max(this.cols, this.rows);
        for (let tileRadius = 0; tileRadius <= maxTileRadius; tileRadius++) {
            for (let rowOffset = -tileRadius; rowOffset <= tileRadius; rowOffset++) {
                for (let colOffset = -tileRadius; colOffset <= tileRadius; colOffset++) {
                    if (Math.max(Math.abs(colOffset), Math.abs(rowOffset)) !== tileRadius) continue;
                    const col = seedCol + colOffset;
                    const row = seedRow + rowOffset;
                    if (col < 0 || row < 0 || col >= this.cols || row >= this.rows) continue;
                    const candidateHitboxX = col * TILE + (TILE - hitboxW) / 2;
                    const candidateHitboxY = row * TILE + (TILE - hitboxH) / 2;
                    if (this.collides(candidateHitboxX, candidateHitboxY, hitboxW, hitboxH)) continue;
                    return {
                        x: candidateHitboxX - hitboxOffsetX,
                        y: candidateHitboxY - hitboxOffsetY,
                    };
                }
            }
        }

        // A correctly generated realm always contains walkable ground. Keep
        // this defensive fallback for malformed custom maps; normal maps are
        // covered by the exhaustive scan and regression suite below.
        return { x: entityX, y: entityY };
    }

    _addLandMass(height, cx, cy, rx, ry, strength) {
        const minCol = Math.max(0, Math.floor(cx - rx - 1));
        const maxCol = Math.min(this.cols - 1, Math.ceil(cx + rx + 1));
        const minRow = Math.max(0, Math.floor(cy - ry - 1));
        const maxRow = Math.min(this.rows - 1, Math.ceil(cy + ry + 1));

        for (let row = minRow; row <= maxRow; row++) {
            for (let col = minCol; col <= maxCol; col++) {
                const dx = (col + 0.5 - cx) / rx;
                const dy = (row + 0.5 - cy) / ry;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 1) {
                    height[row][col] += Math.pow(1 - dist, 1.55) * strength;
                }
            }
        }
    }

    _paintPathLine(map, x0, y0, x1, y1, radius, allowWater = false) {
        const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 3;
        for (let step = 0; step <= steps; step++) {
            const t = step / Math.max(1, steps);
            const x = x0 + (x1 - x0) * t;
            const y = y0 + (y1 - y0) * t;
            this._paintPatch(map, x, y, radius, radius * 0.9, 5, allowWater);
        }
    }

    _paintPatch(map, cx, cy, rx, ry, tile, allowWater = false) {
        const minCol = Math.max(0, Math.floor(cx - rx - 1));
        const maxCol = Math.min(this.cols - 1, Math.ceil(cx + rx + 1));
        const minRow = Math.max(0, Math.floor(cy - ry - 1));
        const maxRow = Math.min(this.rows - 1, Math.ceil(cy + ry + 1));

        for (let row = minRow; row <= maxRow; row++) {
            for (let col = minCol; col <= maxCol; col++) {
                const dx = (col + 0.5 - cx) / Math.max(0.01, rx);
                const dy = (row + 0.5 - cy) / Math.max(0.01, ry);
                if (dx * dx + dy * dy <= 1 && (allowWater || map[row][col] > 1)) {
                    map[row][col] = tile;
                }
            }
        }
    }

    _hash(x, y) {
        let h = (x * 374761393 + y * 668265263) | 0;
        h = (h ^ (h >> 13)) * 1274126177;
        return (h ^ (h >> 16)) >>> 0;
    }

    tileAt(col, row) {
        if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return 0;
        return this.map[row][col];
    }

    isOnEastIsle() {
        return false;
    }

    collides(x, y, w, h, mode = 'walker') {
        const c0 = Math.floor(x / TILE);
        const r0 = Math.floor(y / TILE);
        const c1 = Math.floor((x + w - 1) / TILE);
        const r1 = Math.floor((y + h - 1) / TILE);

        const solidSet = mode === 'boat' ? SOLID_BOAT : SOLID;
        for (let row = r0; row <= r1; row++) {
            for (let col = c0; col <= c1; col++) {
                if (col < 0 || row < 0 || col >= this.cols || row >= this.rows) return true;
                if (solidSet.has(this.tileAt(col, row))) return true;
            }
        }

        const rect = { x, y, w, h };
        for (const collider of this.propColliders) {
            if (rectsOverlap(rect, collider)) return true;
        }
        for (const collider of this.entityColliders) {
            if (rectsOverlap(rect, collider)) return true;
        }
        return false;
    }

    // Like collides() but IGNORES entity colliders (NPCs/chests/player). Used by
    // wandering NPCs so they avoid terrain + props without self-colliding against
    // their own (or other NPCs') entity collider.
    collidesStatic(x, y, w, h, mode = 'walker') {
        const c0 = Math.floor(x / TILE);
        const r0 = Math.floor(y / TILE);
        const c1 = Math.floor((x + w - 1) / TILE);
        const r1 = Math.floor((y + h - 1) / TILE);
        const solidSet = mode === 'boat' ? SOLID_BOAT : SOLID;
        for (let row = r0; row <= r1; row++) {
            for (let col = c0; col <= c1; col++) {
                if (col < 0 || row < 0 || col >= this.cols || row >= this.rows) return true;
                if (solidSet.has(this.tileAt(col, row))) return true;
            }
        }
        const rect = { x, y, w, h };
        for (const collider of this.propColliders) {
            if (rectsOverlap(rect, collider)) return true;
        }
        return false;
    }

    setBoatMode(enabled) {
        this.boatMode = !!enabled;
    }

    isWaterTile(col, row) {
        const t = this.tileAt(col, row);
        return t === 0 || t === 1;
    }

    drawGround(ctx, camX, camY, viewW, viewH, time) {
        this._lastDrawTime = time || 0;
        const c0 = Math.max(0, Math.floor(camX / TILE) - 1);
        const r0 = Math.max(0, Math.floor(camY / TILE) - 1);
        const c1 = Math.min(this.cols - 1, Math.floor((camX + viewW) / TILE) + 1);
        const r1 = Math.min(this.rows - 1, Math.floor((camY + viewH) / TILE) + 1);

        for (let row = r0; row <= r1; row++) {
            for (let col = c0; col <= c1; col++) {
                const tile = this.map[row][col];
                const x = col * TILE;
                const y = row * TILE;
                const n = this.noise[row][col];
                const biomeKey = this.getBiomeKeyAt(col, row);
                const inLagoon = this._isInTropicsBasin(col, row);

                if (tile === 0 || tile === 1) {
                    if (biomeKey === 'ruins') this._drawRuinsWater(ctx, x, y, row, col, time, tile === 1);
                    else if (inLagoon) this._drawLagoonWater(ctx, x, y, row, col, time, tile === 1);
                    else this._drawOceanWater(ctx, x, y, row, col, time, tile === 1, biomeKey);
                    continue;
                }

                if (tile === 2) {
                    if (biomeKey === 'ruins') this._drawRuinsGround(ctx, x, y, n, false, time);
                    else if (biomeKey === 'driftmere') this._drawDriftmereGround(ctx, x, y, n, false, time);
                    else if (biomeKey === 'canyon') this._drawCanyonGround(ctx, x, y, n, false);
                    else if (biomeKey === 'salt') this._drawSaltGround(ctx, x, y, n, 0);
                    else if (biomeKey === 'tropics') this._drawTropicsGround(ctx, x, y, n, false, time);
                    else if (biomeKey === 'burnt') this._drawBurntGround(ctx, x, y, n, false, time);
                    else if (biomeKey === 'steppe') this._drawSteppeGround(ctx, x, y, n, false);
                    else this._drawDesertSand(ctx, x, y, row, col, n);
                } else if (tile === 3 || tile === 4) {
                    if (biomeKey === 'ruins') this._drawRuinsGround(ctx, x, y, n, tile === 4, time);
                    else if (biomeKey === 'driftmere') this._drawDriftmereGround(ctx, x, y, n, tile === 4, time);
                    else if (biomeKey === 'canyon') this._drawCanyonGround(ctx, x, y, n, tile === 4);
                    else if (biomeKey === 'salt') this._drawSaltGround(ctx, x, y, n, tile === 4 ? 2 : 1);
                    else if (biomeKey === 'tropics') this._drawTropicsGround(ctx, x, y, n, tile === 4, time);
                    else if (biomeKey === 'burnt') this._drawBurntGround(ctx, x, y, n, tile === 4, time);
                    else if (biomeKey === 'steppe') this._drawSteppeGround(ctx, x, y, n, tile === 4);
                    else this._drawDesertDune(ctx, x, y, n, tile === 4, time);
                } else if (tile === 5) {
                    if (biomeKey === 'ruins') this._drawRuinsPath(ctx, x, y, n, time);
                    else if (biomeKey === 'driftmere') this._drawDriftmerePath(ctx, x, y, n, time);
                    else if (biomeKey === 'canyon') this._drawCanyonPath(ctx, x, y, n);
                    else if (biomeKey === 'salt') this._drawSaltPath(ctx, x, y, n, time);
                    else if (biomeKey === 'tropics' && inLagoon) this._drawLilyPadTile(ctx, x, y, n, time);
                    else if (biomeKey === 'tropics') this._drawTropicsPath(ctx, x, y, n);
                    else if (biomeKey === 'burnt') this._drawBurntPath(ctx, x, y, n);
                    else if (biomeKey === 'steppe') this._drawSteppePath(ctx, x, y, n);
                    else this._drawDesertPath(ctx, x, y, n);
                } else if (tile === 7) {
                    this._drawBiomeRock(ctx, x, y, n, biomeKey);
                } else if (tile === 8) {
                    if (biomeKey === 'ruins') this._drawRuinsPillar(ctx, x, y, time);
                    else if (biomeKey === 'salt') this._drawSaltCrystal(ctx, x, y, time);
                    else this._drawBiomeRock(ctx, x, y, n, biomeKey);
                }

                // Biome shimmer overlays (salt flat shimmer and burnt plains heat shimmer)
                if (tile === 2 || tile === 3 || tile === 4 || tile === 5) {
                    if (biomeKey === 'salt' && this.assets.glassreachShimmerStrip && (n % 6 === 0)) {
                        const colsCount = this.assets.glassreachShimmerStrip.cols || 4;
                        const frameCol = Math.floor(time * 2.5 + n) % colsCount;
                        this.assets.glassreachShimmerStrip.drawFrame(ctx, frameCol, 0, x, y, { alpha: 0.45 });
                    } else if (biomeKey === 'burnt' && this.assets.cinderwasteHeatShimmerStrip && (n % 7 === 0)) {
                        const colsCount = this.assets.cinderwasteHeatShimmerStrip.cols || 4;
                        const frameCol = Math.floor(time * 3 + n) % colsCount;
                        this.assets.cinderwasteHeatShimmerStrip.drawFrame(ctx, frameCol, 0, x, y, { alpha: 0.38 });
                    }
                }

                if (!SOLID.has(tile) && n % 29 === 0) {
                    if (biomeKey === 'ruins') this._drawRuinsGlow(ctx, x, y, n, time);
                    else if (biomeKey === 'salt') this._drawSaltSpark(ctx, x, y, n, time);
                    else if (biomeKey === 'tropics') this._drawTropicsGlow(ctx, x, y, n, time);
                    else if (biomeKey === 'driftmere') this._drawDriftmereGlow(ctx, x, y, n, time);
                    else this._drawDustSpark(ctx, x, y, n, time);
                }
            }
        }

        // A second, sparse material pass composes across tile boundaries.
        // Include two extra source columns to the left: a 40 px macro mark
        // whose anchor just left the camera must not pop out while its tail is
        // still visible. The base pass already clips the final canvas output.
        const materialC0 = Math.max(0, c0 - 2);
        for (let row = r0; row <= r1; row++) {
            for (let col = materialC0; col <= c1; col++) {
                const tile = this.tileAt(col, row);
                if (tile > 5) continue;
                // A quiet world-space field binds the individual 16 px cells
                // into broad material families before the rarer authored
                // clusters are laid over them. The field is deterministic,
                // crosses logical tile seams, and never changes topology.
                this._drawSurfaceField(
                    ctx, col, row, tile,
                    this.getBiomeKeyAt(col, row),
                );
                this._drawMaterialCluster(
                    ctx, col, row, this.noise[row][col],
                    this.getBiomeKeyAt(col, row), time,
                );
            }
        }

        // Site floors belong beneath the edge/elevation pass and all actors.
        // They are drawn as native 1-2 px masonry, tide-inlay and wind marks,
        // so a hero prop visibly belongs to its biome before its sprite or
        // contact shadow is added later in the frame.
        this._drawAuthoredSitePrecincts(ctx, c0, r0, c1, r1, time);

        // Edge passes stay tile-local and only need the ordinary one-cell
        // camera pad. They are presentation-only: map and collision data are
        // never rewritten to make a boundary look organic.
        for (let row = r0; row <= r1; row++) {
            for (let col = c0; col <= c1; col++) {
                const tile = this.tileAt(col, row);
                const biomeKey = this.getBiomeKeyAt(col, row);
                const n = this.noise[row][col];
                if (tile <= 1) {
                    this._drawWaterTransition(ctx, col, row, tile, biomeKey, n, time);
                    continue;
                }
                this._drawTerrainTransition(ctx, col, row, tile, biomeKey, n);
                this._drawBiomeSeam(ctx, col, row, tile, biomeKey, n);
                this._drawElevationFace(ctx, col, row, tile, biomeKey, n);
                if (this._isShoreTile(col, row)) {
                    this._drawFoam(ctx, col * TILE, row * TILE, row, col, time, biomeKey);
                }
            }
        }
    }

    _sitePixelLine(ctx, x0, y0, x1, y1, style, thickness = 1, dash = 1) {
        const dx = x1 - x0;
        const dy = y1 - y0;
        const steps = Math.max(Math.abs(dx), Math.abs(dy));
        ctx.fillStyle = style;
        for (let step = 0; step <= steps; step++) {
            if (dash > 1 && Math.floor(step / dash) % 2 === 1) continue;
            const t = step / Math.max(1, steps);
            const x = Math.round(x0 + dx * t);
            const y = Math.round(y0 + dy * t);
            const tile = this.tileAt(Math.floor(x / TILE), Math.floor(y / TILE));
            if (tile < 2 || tile > 5) continue;
            ctx.fillRect(x, y, thickness, thickness);
        }
    }

    _siteGroundRect(ctx, x, y, w, h, style) {
        // Break the rectangle into dry one-pixel scan runs. This is slightly
        // more work than a canvas clip but remains headless-testable and makes
        // it impossible for a floor motif to float over lagoon/ocean pixels.
        ctx.fillStyle = style;
        for (let rowOffset = 0; rowOffset < h; rowOffset++) {
            let runStart = -1;
            for (let colOffset = 0; colOffset <= w; colOffset++) {
                const px = x + colOffset;
                const py = y + rowOffset;
                const tile = this.tileAt(Math.floor(px / TILE), Math.floor(py / TILE));
                const dry = colOffset < w && tile >= 2 && tile <= 5;
                if (dry && runStart < 0) runStart = px;
                if ((!dry || colOffset === w) && runStart >= 0) {
                    ctx.fillRect(runStart, py, px - runStart, 1);
                    runStart = -1;
                }
            }
        }
    }

    _drawAuthoredSiteApproach(ctx, site) {
        const [fromCol, fromRow] = site.approach.from;
        const [toCol, toRow] = site.approach.to;
        const dx = toCol - fromCol;
        const dy = toRow - fromRow;
        const steps = Math.max(3, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 1.5));
        const style = site.motif === 'moss-ruin-court'
            ? ['rgba(216, 199, 162, 0.36)', 'rgba(62, 124, 114, 0.38)']
            : site.motif === 'moon-lotus-court'
                ? ['rgba(216, 255, 245, 0.42)', 'rgba(102, 215, 196, 0.40)']
                : site.motif === 'wind-compass-court'
                    ? ['rgba(244, 198, 106, 0.39)', 'rgba(140, 79, 61, 0.35)']
                    : site.motif === 'orrery-vault-floor'
                        ? ['rgba(95, 154, 163, 0.46)', 'rgba(127, 232, 242, 0.42)']
                        : ['rgba(216, 199, 162, 0.34)', 'rgba(102, 215, 196, 0.34)'];
        const length = Math.max(0.01, Math.hypot(dx, dy));
        const normalX = -dy / length;
        const normalY = dx / length;
        for (let step = 0; step <= steps; step++) {
            const t = step / steps;
            const stagger = (step % 3) - 1;
            const x = Math.round((fromCol + dx * t) * TILE + 8 + normalX * stagger * 2);
            const y = Math.round((fromRow + dy * t) * TILE + 8 + normalY * stagger * 2);
            const width = 3 + (step % 3);
            this._siteGroundRect(ctx, x - Math.floor(width / 2), y - 1, width, 2, style[step & 1]);
            if (step % 3 === 0) {
                this._siteGroundRect(ctx, x + Math.round(normalX * 4), y + Math.round(normalY * 4), 2, 2, style[1]);
            }
        }
    }

    _drawAuthoredSitePrecincts(ctx, c0, r0, c1, r1, time = 0) {
        for (const site of this._getAuthoredSiteContracts()) {
            const [col, row] = site.center;
            const p = site.precinct;
            if (col + p.rx + 2 < c0 || col - p.rx - 2 > c1
                || row + p.ry + 2 < r0 || row - p.ry - 2 > r1) continue;

            const cx = col * TILE + 8;
            const cy = row * TILE + 8;
            ctx.save();
            this._drawAuthoredSiteApproach(ctx, site);
            if (site.motif === 'moss-ruin-court') {
                const halfW = Math.round(p.rx * TILE - 10);
                const halfH = Math.round(p.ry * TILE - 9);
                // A broken drowned-masonry court: the south lip is heavier,
                // side wings are incomplete, and moss interrupts every band.
                for (const [ox, oy, w] of [
                    [-halfW + 8, -halfH, 7], [-halfW + 29, -halfH + 1, 6], [halfW - 17, -halfH, 8],
                    [-halfW + 13, halfH, 8], [-5, halfH + 1, 7], [halfW - 22, halfH, 9],
                ]) {
                    this._siteGroundRect(ctx, cx + ox, cy + oy, w, 2, '#214d3d');
                    this._siteGroundRect(ctx, cx + ox + 2, cy + oy, Math.max(2, w - 4), 1, '#78a96b');
                }
                // No perimeter rulers: a few mossy pavers imply the drowned
                // court while keeping its outer silhouette broken and soft.
                for (const [ox, oy, w] of [[-43, -19, 7], [-21, -27, 8], [15, -23, 8], [33, 14, 7], [-36, 20, 9], [-8, 27, 7]]) {
                    this._siteGroundRect(ctx, cx + ox, cy + oy, w, 3, 'rgba(216, 199, 162, 0.30)');
                    this._siteGroundRect(ctx, cx + ox + 2, cy + oy + 3, Math.max(2, w - 4), 1, 'rgba(7, 18, 27, 0.30)');
                }
            } else if (site.motif === 'moon-lotus-court') {
                // Offset crescents leave the west approach empty and make the
                // sanctuary read as a moon-tide basin rather than a shrub.
                for (const [x0, y0, x1, y1] of [
                    [cx - 50, cy - 24, cx - 26, cy - 37],
                    [cx - 49, cy + 22, cx - 22, cy + 34],
                    [cx + 22, cy - 36, cx + 49, cy - 20],
                    [cx + 27, cy + 33, cx + 52, cy + 14],
                ]) this._sitePixelLine(ctx, x0, y0, x1, y1, 'rgba(127, 232, 242, 0.52)', 1, 3);
                for (const [ox, oy] of [[-38, -17], [-29, 23], [25, -25], [39, 12], [13, 31]]) {
                    this._siteGroundRect(ctx, cx + ox - 2, cy + oy, 5, 2, '#285a3d');
                    this._siteGroundRect(ctx, cx + ox, cy + oy - 2, 2, 2,
                        (ox + oy) & 1 ? '#e86a8d' : '#d8fff5');
                }
            } else if (site.motif === 'wind-compass-court') {
                // Seven-spoke Echo Compass. The north-east spoke is absent
                // by design; its open quadrant also preserves approach space.
                const spokes = [[0, -35], [34, 0], [25, 24], [0, 34], [-25, 24], [-35, 0], [-25, -24]];
                for (const [dx, dy] of spokes) {
                    this._sitePixelLine(ctx, cx, cy, cx + dx, cy + dy, 'rgba(140, 79, 61, 0.48)', 1, 2);
                }
                for (const [ox, oy, w] of [[-58, -31, 9], [-24, -41, 8], [18, 39, 11], [40, 27, 9], [-55, 30, 10]]) {
                    this._siteGroundRect(ctx, cx + ox, cy + oy, w, 2, 'rgba(244, 198, 106, 0.42)');
                    this._siteGroundRect(ctx, cx + ox + 2, cy + oy + 2, Math.max(2, w - 5), 1,
                        'rgba(7, 18, 27, 0.28)');
                }
            } else if (site.motif === 'starfall-court') {
                const rays = [[0, -34], [31, 0], [22, 24], [0, 32], [-24, 22], [-33, 0], [-22, -23]];
                for (const [dx, dy] of rays) {
                    this._sitePixelLine(ctx, cx, cy, cx + dx, cy + dy, 'rgba(102, 215, 196, 0.42)', 1, 2);
                }
                for (const [ox, oy] of [[-42, -25], [38, -18], [-35, 26], [31, 28]]) {
                    this._siteGroundRect(ctx, cx + ox - 3, cy + oy, 7, 2, '#07121b');
                    this._siteGroundRect(ctx, cx + ox, cy + oy - 1, 2, 2, '#d8fff5');
                }
            } else if (site.motif === 'driftwood-threshold') {
                // Uneven tide-planks visually continue the south approach
                // beneath the arch, with paired sea-glass mooring studs.
                for (const [oy, inset] of [[-25, 9], [-16, 2], [-7, 12], [3, 5], [13, 15], [23, 7]]) {
                    for (const [ox, w] of [[-43 + inset, 11], [-14 + (inset % 4), 10], [16 + (inset % 6), 12]]) {
                        this._siteGroundRect(ctx, cx + ox, cy + oy, w, 2, 'rgba(62, 49, 39, 0.46)');
                        this._siteGroundRect(ctx, cx + ox + 3, cy + oy, Math.max(4, w - 8), 1, 'rgba(216, 199, 162, 0.27)');
                    }
                }
                for (const ox of [-48, 47]) {
                    this._siteGroundRect(ctx, cx + ox - 2, cy + 19, 5, 4, '#07121b');
                    this._siteGroundRect(ctx, cx + ox, cy + 18, 2, 2, '#66d7c4');
                }
            } else if (site.motif === 'orrery-vault-floor') {
                // Octagonal reliquary floor plus the signature missing-NE
                // spoke. Hard 1 px circuitry keeps it native to the dungeon.
                const corners = [
                    [cx - 52, cy - 22], [cx - 32, cy - 38], [cx + 30, cy - 38], [cx + 52, cy - 20],
                    [cx + 52, cy + 20], [cx + 31, cy + 37], [cx - 31, cy + 37], [cx - 52, cy + 21],
                ];
                for (let index = 0; index < corners.length; index++) {
                    const [x0, y0] = corners[index];
                    const [x1, y1] = corners[(index + 1) % corners.length];
                    this._sitePixelLine(ctx, x0, y0, x1, y1, 'rgba(95, 154, 163, 0.52)', 1, 3);
                }
                for (const [dx, dy] of [[0, -32], [31, 0], [23, 24], [0, 31], [-23, 23], [-31, 0], [-22, -23]]) {
                    this._sitePixelLine(ctx, cx, cy, cx + dx, cy + dy, 'rgba(127, 232, 242, 0.46)', 1, 2);
                }
                const pulse = Math.sin(time * 1.6) > 0 ? '#d8fff5' : '#66d7c4';
                this._siteGroundRect(ctx, cx - 1, cy - 1, 3, 3, pulse);
            }
            ctx.restore();
        }
    }

    _surfacePalette(biomeKey, tile) {
        const path = tile === 5;
        const raised = tile === 4;
        const palettes = {
            driftmere: path
                ? ['rgba(60, 81, 62, 0.19)', 'rgba(187, 174, 133, 0.18)']
                : raised
                    ? ['rgba(29, 78, 57, 0.20)', 'rgba(126, 190, 128, 0.17)']
                    : ['rgba(38, 101, 69, 0.18)', 'rgba(151, 218, 146, 0.16)'],
            desert: path
                ? ['rgba(101, 67, 43, 0.18)', 'rgba(225, 189, 128, 0.16)']
                : ['rgba(167, 122, 62, 0.14)', 'rgba(255, 239, 180, 0.18)'],
            canyon: path
                ? ['rgba(79, 32, 35, 0.22)', 'rgba(239, 149, 94, 0.15)']
                : ['rgba(74, 27, 37, 0.20)', 'rgba(239, 132, 76, 0.14)'],
            salt: path
                ? ['rgba(88, 139, 159, 0.16)', 'rgba(255, 255, 255, 0.20)']
                : ['rgba(94, 142, 160, 0.13)', 'rgba(255, 255, 255, 0.19)'],
            tropics: path
                ? ['rgba(25, 84, 55, 0.22)', 'rgba(172, 210, 139, 0.13)']
                : ['rgba(11, 92, 57, 0.21)', 'rgba(145, 226, 116, 0.16)'],
            burnt: path
                ? ['rgba(24, 6, 8, 0.27)', 'rgba(178, 69, 35, 0.15)']
                : ['rgba(27, 6, 9, 0.24)', 'rgba(201, 64, 31, 0.13)'],
            steppe: path
                ? ['rgba(64, 54, 34, 0.20)', 'rgba(200, 183, 111, 0.15)']
                : ['rgba(78, 75, 41, 0.18)', 'rgba(205, 192, 112, 0.16)'],
            ruins: path
                ? ['rgba(3, 16, 22, 0.31)', 'rgba(71, 131, 143, 0.14)']
                : ['rgba(3, 18, 24, 0.25)', 'rgba(72, 130, 139, 0.13)'],
        };
        return palettes[biomeKey] || palettes.desert;
    }

    _terrainValueNoise2D(pixelX, pixelY, salt = 0, period = 48) {
        const cellX = Math.floor(pixelX / period);
        const cellY = Math.floor(pixelY / period);
        const localX = ((pixelX % period) + period) % period / period;
        const localY = ((pixelY % period) + period) % period / period;
        const ease = (value) => value * value * (3 - 2 * value);
        const tx = ease(localX);
        const ty = ease(localY);
        const sample = (x, y) => {
            const value = this._hash(x + salt * 17, y - salt * 29);
            return ((value >>> 8) & 0xffff) / 32767.5 - 1;
        };
        const north = sample(cellX, cellY)
            + (sample(cellX + 1, cellY) - sample(cellX, cellY)) * tx;
        const south = sample(cellX, cellY + 1)
            + (sample(cellX + 1, cellY + 1) - sample(cellX, cellY + 1)) * tx;
        return north + (south - north) * ty;
    }

    _drawSurfaceField(ctx, col, row, tile, biomeKey) {
        if (tile <= 1 || tile > 5) return;
        const x = col * TILE;
        const y = row * TILE;
        const palette = this._surfacePalette(biomeKey, tile);
        const salt = {
            driftmere: 13, desert: 29, canyon: 43, salt: 61,
            tropics: 79, burnt: 97, steppe: 113, ruins: 137,
        }[biomeKey] || 151;

        // A quiet two-dimensional field binds neighboring cells, but every
        // visible phrase is capped at 2-8 native pixels. The old uncapped scan
        // runs could become ruler-like bands across dunes and dungeon floors.
        // World-pixel sampling and irregular omissions keep these fragments
        // continuous without advertising the 16 px source grid.
        ctx.save();
        for (let localY = 0; localY < TILE; localY += 2) {
            let runStart = -1;
            let runStyle = -1;
            const flush = (endX) => {
                if (runStart < 0) return;
                ctx.fillStyle = palette[runStyle];
                ctx.fillRect(x + runStart, y + localY, endX - runStart, 2);
                runStart = -1;
                runStyle = -1;
            };
            for (let localX = 0; localX <= TILE; localX += 2) {
                let style = -1;
                if (localX < TILE) {
                    const wx = x + localX + 2;
                    const wy = y + localY + 2;
                    const broad = this._terrainValueNoise2D(wx, wy, salt, 58);
                    const detail = this._terrainValueNoise2D(wx, wy, salt + 19, 27);
                    const field = broad * 0.70 + detail * 0.30;
                    const grain = this._hash(wx + salt * 5, wy - salt * 3);
                    if (grain % 11 !== 0) {
                        if (field < -0.38) style = 0;
                        else if (field > 0.50) style = 1;
                    }
                }
                const reachedPhraseLimit = runStart >= 0 && localX - runStart >= 8;
                if (style !== runStyle || reachedPhraseLimit) {
                    flush(localX);
                    if (style >= 0) {
                        runStart = localX;
                        runStyle = style;
                    }
                }
            }
            flush(TILE);
        }

        // The same field produces one unobtrusive material-owned mark. These
        // are deliberately different geometries, not a palette swap: living
        // ground rises, wind ground lies down, salt fractures, hot ground
        // cracks, and drowned masonry keeps a broken joint.
        const mark = this._hash(x + salt * 13, y - salt * 7);
        if (mark % 17 === 0) {
            const ox = 2 + ((mark >>> 7) % 10);
            const oy = 3 + ((mark >>> 13) % 8);
            ctx.fillStyle = palette[(mark >>> 19) & 1];
            if (biomeKey === 'driftmere' || biomeKey === 'tropics') {
                ctx.fillRect(x + ox, y + oy - 2, 1, 3);
                ctx.fillRect(x + ox + ((mark & 1) ? 1 : -1), y + oy - 1, 1, 1);
            } else if (biomeKey === 'desert' || biomeKey === 'steppe') {
                ctx.fillRect(x + ox - 2, y + oy, 5, 1);
                ctx.fillRect(x + ox + 2, y + oy + 1, 2, 1);
            } else if (biomeKey === 'salt') {
                ctx.fillRect(x + ox - 2, y + oy, 3, 1);
                ctx.fillRect(x + ox, y + oy - 2, 1, 3);
                ctx.fillRect(x + ox + 1, y + oy - 2, 2, 1);
            } else if (biomeKey === 'canyon' || biomeKey === 'burnt') {
                ctx.fillRect(x + ox, y + oy - 2, 1, 3);
                ctx.fillRect(x + ox + 1, y + oy, 3, 1);
                ctx.fillRect(x + ox + 3, y + oy + 1, 1, 2);
            } else if (biomeKey === 'ruins') {
                ctx.fillRect(x + ox - 2, y + oy, 5, 1);
                ctx.fillRect(x + ox - 2, y + oy + 1, 1, 2);
            }
        }

        ctx.restore();
    }

    _drawMaterialCluster(ctx, col, row, noise, biomeKey, time) {
        const x = col * TILE;
        const y = row * TILE;
        const tile = this.tileAt(col, row);
        if (tile === 5 && biomeKey !== 'ruins' && !(biomeKey === 'tropics' && this._isInTropicsBasin(col, row))) {
            this._drawPathContour(ctx, col, row, noise, biomeKey);
        }
        // Lagoon route cells already render as leaf clusters over animated
        // water. Treating them as ordinary land in the macro pass used to
        // paste rectangular turf formations over the stepping route.
        if (tile === 5 && biomeKey === 'tropics' && this._isInTropicsBasin(col, row)) return;
        const sameSurface = (cx, cy) => {
            const other = this.tileAt(cx, cy);
            if (tile <= 1) return other <= 1 && this.getBiomeKeyAt(cx, cy) === biomeKey;
            return other >= 2 && other <= 5 && this.getBiomeKeyAt(cx, cy) === biomeKey;
        };

        // Meso formations land every few cells and carry most of each
        // biome's identity at gameplay scale. They are deliberately authored
        // silhouettes rather than a generic palette-swapped noise decal.
        const formationGate = biomeKey === 'ruins'
            ? ((noise >>> 15) & 1) === 0
            : ((noise >>> 15) & 3) !== 3;
        if (tile > 1 && tile < 5
            && formationGate
            && this._isLocalMaterialAnchor(col, row, sameSurface, 1)
            && sameSurface(col + 1, row)
            && sameSurface(col, row + 1)) {
            this._drawBiomeFormation(ctx, x, y, col, row, noise, biomeKey);
        }

        // Select local hash minima instead of using col/row modulo bands.
        // This gives every material an irregular 3-5 tile spacing while
        // remaining deterministic and stable between frames.
        if (!this._isMacroMaterialAnchor(col, row, sameSurface)) return;

        if (tile <= 1) {
            this._drawWaterMaterialCluster(ctx, x, y, col, row, noise, biomeKey, time);
            return;
        }

        if (!sameSurface(col + 1, row) || !sameSurface(col, row + 1)) return;

        ctx.save();
        if (biomeKey === 'driftmere') {
            ctx.fillStyle = 'rgba(15, 61, 48, 0.18)';
            ctx.fillRect(x + 3, y + 9, 11, 4);
            ctx.fillRect(x + 8, y + 6, 9, 3);
            ctx.fillRect(x + 17, y + 11, 8, 4);
            ctx.fillRect(x + 23, y + 8, 7, 3);
            ctx.fillRect(x + 29, y + 12, 5, 2);
            ctx.fillStyle = 'rgba(120, 210, 135, 0.42)';
            for (const [ox, oy] of [[5, 6], [9, 4], [18, 7], [25, 9], [33, 8], [14, 13]]) {
                ctx.fillRect(x + ox, y + oy, 1, 3);
            }
        } else if (biomeKey === 'desert' || biomeKey === 'steppe') {
            ctx.fillStyle = biomeKey === 'desert'
                ? 'rgba(255, 236, 184, 0.30)'
                : 'rgba(220, 202, 132, 0.24)';
            ctx.fillRect(x + 2, y + 5, 19, 1);
            ctx.fillRect(x + 8, y + 7, 30, 1);
            ctx.fillRect(x + 17, y + 9, 18, 1);
            ctx.fillRect(x + 29, y + 10, 5, 1);
            ctx.fillStyle = 'rgba(74, 55, 38, 0.18)';
            ctx.fillRect(x + 10, y + 8, 23, 1);
        } else if (biomeKey === 'canyon' || biomeKey === 'burnt') {
            ctx.fillStyle = biomeKey === 'canyon'
                ? 'rgba(39, 16, 35, 0.48)'
                : 'rgba(24, 6, 8, 0.52)';
            const ox = noise % 6;
            ctx.fillRect(x + 5 + ox, y + 2, 1, 7);
            ctx.fillRect(x + 6 + ox, y + 8, 6, 1);
            ctx.fillRect(x + 11 + ox, y + 9, 1, 5);
            ctx.fillRect(x + 12 + ox, y + 13, 14, 1);
            ctx.fillRect(x + 25 + ox, y + 10, 1, 4);
            ctx.fillRect(x + 26 + ox, y + 9, 9, 1);
        } else if (biomeKey === 'salt') {
            // Low-value blue-gray veining keeps the flats luminous without
            // blowing them out into featureless white rectangles.
            ctx.fillStyle = 'rgba(94, 139, 174, 0.32)';
            ctx.fillRect(x + 1, y + 10, 8, 1);
            ctx.fillRect(x + 8, y + 9, 1, 1);
            ctx.fillRect(x + 9, y + 7, 1, 3);
            ctx.fillRect(x + 10, y + 6, 9, 1);
            ctx.fillRect(x + 18, y + 5, 1, 1);
            ctx.fillRect(x + 19, y + 3, 12, 1);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.54)';
            ctx.fillRect(x + 9, y + 6, 2, 1);
            ctx.fillRect(x + 19, y + 2, 2, 1);
        } else if (biomeKey === 'tropics') {
            ctx.fillStyle = 'rgba(13, 83, 69, 0.32)';
            ctx.fillRect(x + 3, y + 7, 28, 6);
            ctx.fillRect(x + 7, y + 4, 9, 3);
            ctx.fillRect(x + 20, y + 5, 7, 3);
            ctx.fillStyle = 'rgba(134, 224, 123, 0.62)';
            ctx.fillRect(x + 8, y + 6, 5, 2);
            ctx.fillRect(x + 21, y + 7, 4, 2);
            ctx.fillStyle = noise & 1 ? '#e86a8d' : '#f4c66a';
            ctx.fillRect(x + 15, y + 5, 2, 2);
        } else if (biomeKey === 'ruins') {
            const pulse = Math.sin(time * 1.8 + noise * 0.05) * 0.5 + 0.5;
            const cx = x + 16;
            const cy = y + 8;
            ctx.strokeStyle = `rgba(102, 215, 196, ${(0.13 + pulse * 0.09).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(cx, cy, 6, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = `rgba(127, 232, 242, ${(0.20 + pulse * 0.14).toFixed(3)})`;
            ctx.fillRect(cx - 1, cy - 8, 2, 4);
            ctx.fillRect(cx - 1, cy + 4, 2, 4);
            ctx.fillRect(cx - 8, cy - 1, 4, 2);
            // Missing north-east spoke is the Echo Compass signature.
        }
        ctx.restore();
    }

    _drawBiomeFormation(ctx, x, y, col, row, noise, biomeKey) {
        const variant = (noise >>> 6) & 3;
        ctx.save();
        if (biomeKey === 'driftmere') {
            // Tide meadow hummock: a low, asymmetrical bed of sod with reeds
            // emerging at different heights. It reads as one 28 px landform,
            // not two decorated grass tiles.
            ctx.fillStyle = 'rgba(20, 66, 48, 0.30)';
            ctx.fillRect(x + 3, y + 9, 20, 8);
            ctx.fillRect(x + 7, y + 6, 18, 12);
            ctx.fillRect(x + 12, y + 4, 10, 15);
            ctx.fillRect(x + 23, y + 10, 5, 7);
            ctx.fillStyle = 'rgba(113, 193, 117, 0.48)';
            ctx.fillRect(x + 5, y + 9, 12, 2);
            ctx.fillRect(x + 10, y + 6, 11, 2);
            ctx.fillRect(x + 21, y + 11, 5, 2);
            ctx.fillStyle = '#a7e0a6';
            for (const [ox, oy, h] of [[5, 7, 4], [9, 5, 5], [15, 4, 4], [22, 7, 5], [26, 10, 3]]) {
                ctx.fillRect(x + ox, y + oy, 1, h);
                if (((noise + ox) & 1) === 0) ctx.fillRect(x + ox + 1, y + oy + 1, 1, 1);
            }
            if (variant === 2) {
                ctx.fillStyle = '#e86a8d';
                ctx.fillRect(x + 17, y + 4, 2, 2);
            }
        } else if (biomeKey === 'desert') {
            // Wind-carved crescent: highlight, body and lee shadow share the
            // same staggered contour over almost two logical cells.
            ctx.fillStyle = 'rgba(245, 221, 163, 0.34)';
            ctx.fillRect(x + 2, y + 5, 15, 2);
            ctx.fillRect(x + 5, y + 7, 20, 2);
            ctx.fillRect(x + 10, y + 9, 18, 2);
            ctx.fillStyle = 'rgba(137, 91, 48, 0.22)';
            ctx.fillRect(x + 13, y + 11, 16, 2);
            ctx.fillRect(x + 18, y + 13, 8, 1);
            ctx.fillStyle = 'rgba(255, 241, 196, 0.42)';
            ctx.fillRect(x + 4, y + 5, 9 + variant * 2, 1);
        } else if (biomeKey === 'canyon') {
            // Layered ironstone shelf with a broken dark fissure underneath.
            ctx.fillStyle = 'rgba(82, 32, 40, 0.34)';
            ctx.fillRect(x + 3, y + 6, 24, 12);
            ctx.fillRect(x + 7, y + 3, 15, 16);
            ctx.fillStyle = 'rgba(244, 143, 82, 0.42)';
            ctx.fillRect(x + 5, y + 5, 18, 2);
            ctx.fillRect(x + 3, y + 9, 11, 2);
            ctx.fillRect(x + 17, y + 10, 10, 2);
            ctx.fillStyle = 'rgba(38, 13, 26, 0.54)';
            ctx.fillRect(x + 9 + variant, y + 7, 2, 6);
            ctx.fillRect(x + 10 + variant, y + 12, 7, 2);
            ctx.fillRect(x + 16 + variant, y + 13, 2, 5);
        } else if (biomeKey === 'salt') {
            // Joined evaporation polygons. Long shared veins and offset bright
            // plates make the salt read as crust, not white grass.
            ctx.fillStyle = 'rgba(111, 163, 181, 0.36)';
            ctx.fillRect(x + 2, y + 7, 8, 1);
            ctx.fillRect(x + 9, y + 5, 1, 3);
            ctx.fillRect(x + 10, y + 4, 10, 1);
            ctx.fillRect(x + 19, y + 4, 1, 6);
            ctx.fillRect(x + 19, y + 9, 8, 1);
            ctx.fillRect(x + 6, y + 13, 11, 1);
            ctx.fillRect(x + 6, y + 8, 1, 6);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
            ctx.fillRect(x + 10, y + 5, 8 + variant, 2);
            ctx.fillRect(x + 8, y + 9, 10, 3);
            ctx.fillRect(x + 20, y + 10, 5, 2);
        } else if (biomeKey === 'tropics') {
            if (variant === 0) {
                // Fern-shadow bed.
                ctx.fillStyle = 'rgba(5, 69, 48, 0.34)';
                ctx.fillRect(x + 2, y + 10, 27, 7);
                ctx.fillRect(x + 7, y + 7, 17, 11);
                ctx.fillStyle = '#78d873';
                for (const [ox, oy, dir] of [[6, 9, -1], [12, 6, 1], [19, 8, -1], [25, 10, 1]]) {
                    ctx.fillRect(x + ox, y + oy, 1, 6);
                    ctx.fillRect(x + ox + dir, y + oy + 1, 2, 1);
                    ctx.fillRect(x + ox - dir, y + oy + 3, 2, 1);
                }
            } else if (variant === 1) {
                // Exposed mangrove root curling through bright moss.
                ctx.fillStyle = 'rgba(15, 79, 49, 0.30)';
                ctx.fillRect(x + 3, y + 8, 25, 8);
                ctx.fillRect(x + 8, y + 5, 12, 12);
                ctx.fillStyle = '#285a3d';
                ctx.fillRect(x + 4, y + 7, 15, 2);
                ctx.fillRect(x + 17, y + 8, 2, 6);
                ctx.fillRect(x + 18, y + 13, 10, 2);
                ctx.fillStyle = '#75ce6d';
                ctx.fillRect(x + 7, y + 10, 7, 2);
                ctx.fillRect(x + 21, y + 10, 5, 2);
            } else if (variant === 2) {
                // A damp, crescent-shaped moss hollow with three pale stones.
                ctx.fillStyle = 'rgba(5, 82, 64, 0.36)';
                ctx.fillRect(x + 4, y + 7, 23, 9);
                ctx.fillRect(x + 9, y + 4, 13, 14);
                ctx.fillStyle = 'rgba(57, 152, 91, 0.55)';
                ctx.fillRect(x + 7, y + 6, 15, 2);
                ctx.fillRect(x + 5, y + 9, 7, 2);
                ctx.fillStyle = '#a2d694';
                ctx.fillRect(x + 8, y + 11, 3, 2);
                ctx.fillRect(x + 15, y + 7, 2, 2);
                ctx.fillRect(x + 22, y + 12, 3, 2);
            } else {
                // Bent reed fan with an open center; mostly vertical shapes
                // break up the broader horizontal fern/root formations.
                ctx.fillStyle = 'rgba(12, 78, 48, 0.28)';
                ctx.fillRect(x + 2, y + 12, 27, 5);
                ctx.fillStyle = '#62c86b';
                for (const [ox, oy, lean] of [[5, 6, -1], [9, 4, 1], [14, 7, -1], [21, 3, 1], [26, 7, -1]]) {
                    ctx.fillRect(x + ox, y + oy, 1, 10);
                    ctx.fillRect(x + ox + lean, y + oy, 2, 1);
                }
                ctx.fillStyle = '#1e6849';
                ctx.fillRect(x + 10, y + 13, 11, 2);
            }
            ctx.fillStyle = variant & 1 ? '#e86a8d' : '#f4c66a';
            ctx.fillRect(x + 14 + (variant === 3 ? 4 : 0), y + 5, 2, 2);
        } else if (biomeKey === 'burnt') {
            // Cooling basalt plate with one coherent ember fault.
            ctx.fillStyle = 'rgba(24, 6, 8, 0.48)';
            ctx.fillRect(x + 3, y + 4, 20, 14);
            ctx.fillRect(x + 21, y + 8, 8, 9);
            ctx.fillStyle = 'rgba(97, 30, 20, 0.70)';
            ctx.fillRect(x + 5, y + 5, 15, 2);
            ctx.fillRect(x + 4, y + 8, 9, 1);
            ctx.fillRect(x + 17, y + 10, 10, 1);
            ctx.fillStyle = '#d75d2b';
            ctx.fillRect(x + 9, y + 6, 2, 5);
            ctx.fillRect(x + 10, y + 10, 8, 2);
            ctx.fillRect(x + 17, y + 11, 2, 5);
            ctx.fillStyle = '#f4a14e';
            ctx.fillRect(x + 10, y + 8, 1, 3);
            ctx.fillRect(x + 13, y + 11, 4, 1);
        } else if (biomeKey === 'steppe') {
            // Wind swale: long ochre grass shadows, bent seed heads and bare
            // earth run across the cell seam in one direction.
            ctx.fillStyle = 'rgba(76, 70, 41, 0.27)';
            ctx.fillRect(x + 2, y + 10, 27, 5);
            ctx.fillRect(x + 7, y + 7, 18, 4);
            ctx.fillStyle = 'rgba(210, 193, 111, 0.44)';
            ctx.fillRect(x + 4, y + 8, 10, 1);
            ctx.fillRect(x + 12, y + 6, 12, 1);
            ctx.fillRect(x + 20, y + 9, 8, 1);
            ctx.fillStyle = '#6b7438';
            for (const [ox, oy] of [[5, 6], [10, 5], [16, 4], [22, 6], [26, 8]]) {
                ctx.fillRect(x + ox, y + oy, 1, 6);
                ctx.fillRect(x + ox + 1, y + oy, 2, 1);
            }
        } else if (biomeKey === 'ruins') {
            // One drowned floor medallion assembled across four cells. Broken
            // rings and the missing NE spoke echo the world motif while the
            // heavy south shadow preserves the top-down projection.
            ctx.fillStyle = 'rgba(4, 19, 25, 0.58)';
            ctx.fillRect(x + 3, y + 5, 24, 15);
            ctx.fillRect(x + 7, y + 2, 16, 21);
            ctx.fillStyle = 'rgba(59, 105, 115, 0.48)';
            ctx.fillRect(x + 5, y + 5, 18, 2);
            ctx.fillRect(x + 3, y + 8, 2, 8);
            ctx.fillRect(x + 5, y + 16, 19, 2);
            ctx.fillRect(x + 24, y + 11, 2, 6);
            ctx.fillStyle = 'rgba(115, 207, 207, 0.45)';
            ctx.fillRect(x + 13, y + 7, 2, 10);
            ctx.fillRect(x + 7, y + 11, 7, 2);
            ctx.fillRect(x + 15, y + 11, 8, 2);
            ctx.fillStyle = 'rgba(2, 12, 17, 0.70)';
            ctx.fillRect(x + 6, y + 18, 18, 3);
        }
        ctx.restore();
    }

    _isMacroMaterialAnchor(col, row, sameSurface) {
        return this._isLocalMaterialAnchor(col, row, sameSurface, 2);
    }

    _isLocalMaterialAnchor(col, row, sameSurface, radius) {
        if (!sameSurface(col, row)) return false;
        const rank = this._hash(col, row);
        for (let dy = -radius; dy <= radius; dy++) {
            for (let dx = -radius; dx <= radius; dx++) {
                if (dx === 0 && dy === 0) continue;
                const nx = col + dx;
                const ny = row + dy;
                if (!sameSurface(nx, ny)) continue;
                if (this._hash(nx, ny) < rank) return false;
            }
        }
        return true;
    }

    _drawWaterMaterialCluster(ctx, x, y, col, row, noise, biomeKey, time) {
        // A current/shoal formation is authored once for a broad local water
        // surface rather than stamped into every tile. Each biome gets its
        // own silhouette so lagoons, open sea and drowned chambers remain
        // distinguishable even with actors and landmarks hidden.
        if (this.tileAt(col + 1, row) > 1 || this.tileAt(col + 2, row) > 1) return;
        const lagoon = biomeKey === 'tropics' && this._isInTropicsBasin(col, row);
        const ruins = biomeKey === 'ruins';
        const pulse = Math.sin(time * 1.7 + noise * 0.000001) * 0.5 + 0.5;
        const alpha = 0.12 + pulse * 0.12;
        ctx.save();
        ctx.fillStyle = lagoon
            ? `rgba(174, 255, 238, ${alpha.toFixed(3)})`
            : ruins
                ? `rgba(127, 229, 255, ${(alpha * 0.72).toFixed(3)})`
                : `rgba(198, 240, 255, ${(alpha * 0.8).toFixed(3)})`;
        const drift = (noise >>> 7) % 5;
        ctx.fillRect(x + 2, y + 3 + drift, 11, 1);
        ctx.fillRect(x + 15, y + 4 + drift, 18, 1);
        ctx.fillRect(x + 36, y + 5 + drift, 8, 1);
        ctx.fillRect(x + 8, y + 6 + drift, 16, 1);
        ctx.fillRect(x + 27, y + 7 + drift, 12, 1);
        if ((noise & 1) === 0) {
            ctx.fillStyle = lagoon
                ? 'rgba(255, 210, 236, 0.12)'
                : 'rgba(115, 186, 220, 0.14)';
            ctx.fillRect(x + 9, y + 10 + (drift >> 1), 8, 1);
            ctx.fillRect(x + 20, y + 9 + (drift >> 1), 13, 1);
        }
        if (lagoon) {
            // A shallow turquoise shoal with a darker mangrove-current tail.
            ctx.fillStyle = 'rgba(99, 231, 207, 0.14)';
            ctx.fillRect(x + 4, y + 8, 22, 7);
            ctx.fillRect(x + 9, y + 6, 14, 11);
            ctx.fillRect(x + 24, y + 10, 11, 4);
            ctx.fillStyle = 'rgba(4, 84, 83, 0.22)';
            ctx.fillRect(x + 7, y + 14, 23, 2);
            ctx.fillRect(x + 30, y + 13, 8, 1);
            ctx.fillStyle = 'rgba(220, 255, 241, 0.25)';
            ctx.fillRect(x + 9, y + 8, 9, 1);
            ctx.fillRect(x + 20, y + 10, 8, 1);
        } else if (ruins) {
            // Rectilinear reflection of a drowned gallery below the pool.
            ctx.fillStyle = 'rgba(34, 92, 105, 0.20)';
            ctx.fillRect(x + 4, y + 8, 31, 7);
            ctx.fillRect(x + 9, y + 5, 21, 3);
            ctx.fillStyle = 'rgba(94, 190, 202, 0.18)';
            ctx.fillRect(x + 7, y + 7, 1, 7);
            ctx.fillRect(x + 8, y + 7, 10, 1);
            ctx.fillRect(x + 22, y + 7, 10, 1);
            ctx.fillRect(x + 32, y + 7, 1, 7);
        } else {
            // Broad dark current gives the ocean a readable flow direction.
            ctx.fillStyle = biomeKey === 'driftmere'
                ? 'rgba(4, 39, 55, 0.18)'
                : 'rgba(4, 28, 53, 0.18)';
            ctx.fillRect(x + 6, y + 11, 28, 4);
            ctx.fillRect(x + 13, y + 9, 27, 3);
            ctx.fillStyle = biomeKey === 'driftmere'
                ? 'rgba(126, 230, 213, 0.15)'
                : 'rgba(121, 200, 231, 0.14)';
            ctx.fillRect(x + 16, y + 9, 16, 1);
            ctx.fillRect(x + 35, y + 10, 8, 1);
        }
        ctx.restore();
    }

    _drawPathContour(ctx, col, row, noise, biomeKey) {
        const x = col * TILE;
        const y = row * TILE;
        const shoulder = {
            driftmere: ['#5daa73', '#376f54'],
            desert: ['#d4ab66', '#9f7745'],
            canyon: ['#c26c49', '#71363a'],
            salt: ['#c7e1e8', '#779ca9'],
            tropics: ['#4fb767', '#246d45'],
            burnt: ['#8c3a22', '#3b1510'],
            steppe: ['#a69864', '#67603e'],
        }[biomeKey] || ['#8d7c63', '#51483c'];
        const routeInk = {
            driftmere: ['rgba(54, 44, 38, 0.35)', 'rgba(210, 197, 158, 0.22)'],
            desert: ['rgba(95, 63, 39, 0.32)', 'rgba(244, 210, 151, 0.24)'],
            canyon: ['rgba(70, 28, 31, 0.38)', 'rgba(245, 168, 104, 0.22)'],
            salt: ['rgba(75, 123, 143, 0.30)', 'rgba(255, 255, 255, 0.34)'],
            tropics: ['rgba(28, 64, 47, 0.36)', 'rgba(178, 217, 151, 0.20)'],
            burnt: ['rgba(18, 5, 6, 0.46)', 'rgba(225, 91, 44, 0.24)'],
            steppe: ['rgba(66, 56, 34, 0.34)', 'rgba(221, 204, 126, 0.21)'],
        }[biomeKey] || ['rgba(45, 38, 31, 0.32)', 'rgba(220, 205, 170, 0.18)'];
        const isPath = (cx, cy) => this.tileAt(cx, cy) === 5;
        const isLand = (cx, cy) => {
            const value = this.tileAt(cx, cy);
            return value >= 2 && value <= 5;
        };

        // Pull the neighboring land material several pixels into the road.
        // Each shoulder follows a continuous world-space profile, turning a
        // row of path cells into one winding travelled surface.
        if (!isPath(col - 1, row) && isLand(col - 1, row)) {
            for (let along = 0; along < TILE; along++) {
                const depth = 2 + Math.max(0, Math.round(
                    this._boundaryNoise1D(y + along, col, 1703, 23) * 1.6,
                ));
                ctx.fillStyle = shoulder[0];
                ctx.fillRect(x, y + along, depth, 1);
                if ((this._hash(y + along, col + 1703) & 3) !== 0) {
                    ctx.fillStyle = shoulder[1];
                    ctx.fillRect(x + depth, y + along, 1, 1);
                }
            }
        }
        if (!isPath(col + 1, row) && isLand(col + 1, row)) {
            for (let along = 0; along < TILE; along++) {
                const depth = 2 + Math.max(0, Math.round(
                    this._boundaryNoise1D(y + along, col + 1, 1871, 29) * 1.6,
                ));
                ctx.fillStyle = shoulder[0];
                ctx.fillRect(x + TILE - depth, y + along, depth, 1);
                if ((this._hash(y + along, col + 1871) & 3) !== 0) {
                    ctx.fillStyle = shoulder[1];
                    ctx.fillRect(x + TILE - depth - 1, y + along, 1, 1);
                }
            }
        }
        if (!isPath(col, row - 1) && isLand(col, row - 1)) {
            for (let along = 0; along < TILE; along++) {
                const depth = 2 + Math.max(0, Math.round(
                    this._boundaryNoise1D(x + along, row, 2011, 31) * 1.6,
                ));
                ctx.fillStyle = shoulder[0];
                ctx.fillRect(x + along, y, 1, depth);
                if ((this._hash(x + along, row + 2011) & 3) !== 0) {
                    ctx.fillStyle = shoulder[1];
                    ctx.fillRect(x + along, y + depth, 1, 1);
                }
            }
        }
        if (!isPath(col, row + 1) && isLand(col, row + 1)) {
            for (let along = 0; along < TILE; along++) {
                const depth = 2 + Math.max(0, Math.round(
                    this._boundaryNoise1D(x + along, row + 1, 2179, 19) * 1.6,
                ));
                ctx.fillStyle = shoulder[0];
                ctx.fillRect(x + along, y + TILE - depth, 1, depth);
                if ((this._hash(x + along, row + 2179) & 3) !== 0) {
                    ctx.fillStyle = shoulder[1];
                    ctx.fillRect(x + along, y + TILE - depth - 1, 1, 1);
                }
            }
        }

        const north = isPath(col, row - 1);
        const east = isPath(col + 1, row);
        const south = isPath(col, row + 1);
        const west = isPath(col - 1, row);
        const vertical = north || south;
        const horizontal = east || west;
        const degree = Number(north) + Number(east) + Number(south) + Number(west);

        // Two short wear phrases follow the route direction. Earlier these
        // were full-cell 1 px strokes; neighboring path tiles joined them
        // into near-black ruler lines across grass and water-edge courts.
        // Keeping a 2+ px margin at every cell edge makes the rhythm readable
        // without ever exposing the logical grid.
        if (vertical && degree < 3) {
            const bend = Math.round(this._boundaryNoise1D(y + 8, col, 2341, 37) * 1.5);
            ctx.fillStyle = routeInk[0];
            if ((noise & 3) !== 0) ctx.fillRect(x + 5 + bend, y + 2 + ((noise >>> 3) & 1), 1, 5);
            if ((noise & 5) !== 1) ctx.fillRect(x + 10 + bend, y + 9 - ((noise >>> 4) & 1), 1, 4);
            ctx.fillStyle = routeInk[1];
            ctx.fillRect(x + 6 + bend, y + 5 + ((noise >>> 5) & 3), 1, 4);
        }
        if (horizontal && degree < 3) {
            const bend = Math.round(this._boundaryNoise1D(x + 8, row, 2521, 41) * 1.5);
            ctx.fillStyle = routeInk[0];
            if ((noise & 3) !== 1) ctx.fillRect(x + 2 + ((noise >>> 3) & 1), y + 5 + bend, 5, 1);
            if ((noise & 6) !== 2) ctx.fillRect(x + 9 - ((noise >>> 4) & 1), y + 10 + bend, 4, 1);
            ctx.fillStyle = routeInk[1];
            ctx.fillRect(x + 5 + ((noise >>> 7) & 3), y + 6 + bend, 4, 1);
        }
        if (vertical && horizontal && degree < 3) {
            ctx.fillStyle = routeInk[0];
            ctx.fillRect(x + 6, y + 6, 4, 4);
            ctx.fillStyle = routeInk[1];
            ctx.fillRect(x + 7, y + 7, 2, 2);
        } else if (degree >= 3 && (noise & 3) === 0) {
            // Broad junctions and plazas receive only a compact worn phrase;
            // extending every connection through them creates a square grid.
            ctx.fillStyle = routeInk[0];
            ctx.fillRect(x + 3 + ((noise >>> 6) & 3), y + 7, 7, 1);
            ctx.fillRect(x + 9, y + 8, 1, 3);
            ctx.fillStyle = routeInk[1];
            ctx.fillRect(x + 5 + ((noise >>> 9) & 3), y + 6, 4, 1);
        }
    }

    _terrainPalette(biomeKey, tile) {
        const palettes = {
            driftmere: { 2: '#5daa73', 3: '#5daa73', 4: '#579d70', 5: '#8d7c63' },
            desert: { 2: '#e4d399', 3: '#d4ab66', 4: '#c49a56', 5: '#9f7c5b' },
            canyon: { 2: '#c26c49', 3: '#c26c49', 4: '#ad6041', 5: '#cb7a51' },
            salt: { 2: '#dce8e8', 3: '#c7e1e8', 4: '#d8dfda', 5: '#d8e8e9' },
            tropics: { 2: '#4fb767', 3: '#4fb767', 4: '#3f9957', 5: '#789b70' },
            burnt: { 2: '#8c3a22', 3: '#8c3a22', 4: '#6d2b1b', 5: '#5a2a1c' },
            steppe: { 2: '#a69864', 3: '#a69864', 4: '#8d8053', 5: '#8a7748' },
            ruins: { 2: '#13262e', 3: '#13262e', 4: '#18323b', 5: '#0e2129' },
        };
        return palettes[biomeKey]?.[tile] || palettes[biomeKey]?.[3] || '#8d7c63';
    }

    _drawElevationFace(ctx, col, row, tile, biomeKey, noise) {
        const rank = tile === 4 ? 2 : tile === 3 ? 1 : 0;
        if (rank === 0) return;
        const belowTile = this.tileAt(col, row + 1);
        const belowBiome = this.getBiomeKeyAt(col, row + 1);
        // Shore shelves have their own cove-aware bank renderer.
        if (belowTile <= 1) return;
        const belowRank = belowTile === 4 ? 2 : belowTile === 3 ? 1 : 0;
        if (belowBiome === biomeKey && belowRank >= rank) return;

        // Mid terraces are useful only where the heightfield describes a
        // coherent shelf. Requiring backing ground and a horizontal shoulder
        // prevents isolated tile-3 paint from becoming thousands of false
        // mini-cliffs around roads or speckle.
        if (rank === 1) {
            if (belowBiome !== biomeKey || belowTile !== 2) return;
            const supported = (testCol, testRow) => {
                const other = this.tileAt(testCol, testRow);
                return this.getBiomeKeyAt(testCol, testRow) === biomeKey
                    && (other === 3 || other === 4);
            };
            if (!supported(col, row - 1)
                || (!supported(col - 1, row) && !supported(col + 1, row))) return;
        }

        const face = {
            driftmere: ['#35684f', '#244a3b', '#79b77f', '#4d8c66'],
            desert: ['#ad8548', '#775634', '#e6c474', '#c99a56'],
            canyon: ['#7a3b38', '#4b222d', '#db754b', '#a64f3c'],
            salt: ['#8eabb2', '#607985', '#eef7f4', '#bed4d4'],
            tropics: ['#286f45', '#194a36', '#6fcf70', '#3c9457'],
            burnt: ['#4a1812', '#210809', '#b74728', '#772719'],
            steppe: ['#6f6543', '#47422f', '#b6a76a', '#8e8254'],
            ruins: ['#23454f', '#0a2028', '#5f9aa3', '#315e68'],
        }[biomeKey] || ['#735f49', '#44392e', '#b69a6d', '#8f7654'];
        const x = col * TILE;
        const y = row * TILE;
        const height = rank === 2
            ? ((biomeKey === 'canyon' || biomeKey === 'burnt' || biomeKey === 'ruins') ? 7 : 6)
            : 3;
        const top = TILE - height;

        // The south face is the primary projection cue. It is sampled in
        // world-space, so a many-cell cliff shares one cap profile and one
        // bottom occlusion silhouette instead of restarting every 16 pixels.
        for (let localX = 0; localX < TILE; localX++) {
            const worldX = x + localX;
            const rankSalt = rank === 2 ? 3463 : 3833;
            const offset = Math.round(this._boundaryNoise1D(worldX, row, rankSalt, 37) * (rank === 2 ? 1.4 : 0.8));
            const columnTop = Math.max(top - 1, Math.min(TILE - 3, top + offset));
            const bottomOffset = Math.max(0, Math.min(3, Math.round(
                (this._boundaryNoise1D(worldX, row, rankSalt + 228, 29) + 1) * (rank === 2 ? 1.35 : 0.65),
            )));
            ctx.fillStyle = face[0];
            ctx.fillRect(worldX, y + columnTop, 1, TILE + bottomOffset - columnTop);
            const phrase = this._hash(worldX, row * 53 + rankSalt);
            if (phrase % 5 !== 0) {
                ctx.fillStyle = face[2];
                ctx.fillRect(worldX, y + columnTop, 1, 1);
            }
            if (phrase % 4 !== 1) {
                ctx.fillStyle = face[1];
                ctx.fillRect(worldX, y + TILE + bottomOffset - 1, 1, 1);
            }
            // Biome-owned face structure: sod roots, sediment courses, salt
            // inclusions and masonry joints turn height into material rather
            // than a generic palette-swapped wall.
            if (localX > 1 && phrase % (rank === 2 ? 11 : 17) === 0) {
                ctx.fillStyle = face[3];
                const cutHeight = 1 + ((phrase >>> 6) % Math.max(2, height - 1));
                if (biomeKey === 'desert' || biomeKey === 'canyon' || biomeKey === 'steppe') {
                    ctx.fillRect(worldX, y + columnTop + cutHeight, 3, 1);
                } else if (biomeKey === 'salt') {
                    ctx.fillRect(worldX, y + columnTop + 1, 1, cutHeight);
                    ctx.fillRect(worldX + 1, y + columnTop + cutHeight, 2, 1);
                } else if (biomeKey === 'ruins') {
                    ctx.fillRect(worldX, y + columnTop + cutHeight, 4, 1);
                    ctx.fillRect(worldX + 3, y + columnTop + cutHeight - 1, 1, 2);
                } else {
                    ctx.fillRect(worldX, y + columnTop + 1, 1, cutHeight);
                }
            }
        }

        const neighborRank = (testCol) => {
            if (this.getBiomeKeyAt(testCol, row) !== biomeKey) return 0;
            const neighborTile = this.tileAt(testCol, row);
            return neighborTile === 4 ? 2 : neighborTile === 3 ? 1 : 0;
        };
        const leftRank = neighborRank(col - 1);
        const rightRank = neighborRank(col + 1);
        ctx.fillStyle = face[1];
        if (leftRank < rank) {
            ctx.fillRect(x, y + top + 1, 2, Math.max(1, height - 1));
            ctx.fillStyle = face[2];
            ctx.fillRect(x + 2, y + top + 1, 1, 1);
        }
        ctx.fillStyle = face[1];
        if (rightRank < rank) {
            ctx.fillRect(x + TILE - 2, y + top + 1, 2, Math.max(1, height - 1));
            ctx.fillStyle = face[0];
            ctx.fillRect(x + TILE - 3, y + top + 1, 1, 1);
        }
    }

    _drawTerrainTransition(ctx, col, row, tile, biomeKey, noise) {
        if (tile < 2 || tile > 5) return;
        const eastTile = this.tileAt(col + 1, row);
        const southTile = this.tileAt(col, row + 1);
        const eastBiome = this.getBiomeKeyAt(col + 1, row);
        const southBiome = this.getBiomeKeyAt(col, row + 1);

        // Biome borders get a wider pass below. This layer is for paths,
        // dunes, high ground, and sand meeting within one authored biome.
        if (eastBiome === biomeKey && eastTile >= 2 && eastTile <= 5 && eastTile !== tile) {
            this._drawMixedMaterialEdge(
                ctx, col * TILE + TILE, row * TILE, 'vertical',
                this._terrainPalette(biomeKey, tile),
                this._terrainPalette(eastBiome, eastTile),
                noise,
            );
        }
        if (southBiome === biomeKey && southTile >= 2 && southTile <= 5 && southTile !== tile) {
            this._drawMixedMaterialEdge(
                ctx, col * TILE, row * TILE + TILE, 'horizontal',
                this._terrainPalette(biomeKey, tile),
                this._terrainPalette(southBiome, southTile),
                noise >>> 3,
            );
        }
        this._drawLandCornerTransition(ctx, col, row, tile, biomeKey, noise);
    }

    _drawMixedMaterialEdge(ctx, seamX, seamY, orientation, colorA, colorB, noise, wide = false) {
        // A full logical cell is 16 px.  A sub-half-cell biome reach still
        // exposes the map's staircase whenever a border turns, so ecological
        // seams are allowed to interlock across three quarters of a cell.
        // Same-biome material changes remain deliberately tighter.
        const reach = wide ? 12 : 4;
        const vertical = orientation === 'vertical';
        const alongOrigin = vertical ? seamY : seamX;
        const normal = Math.floor((vertical ? seamX : seamY) / TILE);
        const salt = wide ? 911 : 463;
        ctx.save();
        // Sample a low-frequency, world-space profile one native pixel at a
        // time. Because the profile is keyed by absolute position, it flows
        // through neighboring tiles instead of restarting as four identical
        // chunks at every 16 px seam.
        for (let along = 0; along < TILE; along++) {
            const worldAlong = alongOrigin + along;
            const offset = this._smoothBoundaryOffset(worldAlong, normal, salt, reach);
            if (offset > 0) {
                ctx.fillStyle = colorA;
                if (vertical) ctx.fillRect(seamX, seamY + along, offset, 1);
                else ctx.fillRect(seamX + along, seamY, 1, offset);
            } else if (offset < 0) {
                ctx.fillStyle = colorB;
                if (vertical) ctx.fillRect(seamX + offset, seamY + along, -offset, 1);
                else ctx.fillRect(seamX + along, seamY + offset, 1, -offset);
            }

            // A few opposite-material grains soften the contour without
            // outlining it. Their world-space hash also avoids tile rhythm.
            const grain = this._hash(worldAlong + salt, normal * 29 + (noise & 31));
            if (grain % 7 === 0) {
                ctx.fillStyle = offset >= 0 ? colorB : colorA;
                if (vertical) {
                    const gx = seamX + offset + (offset >= 0 ? -1 : 0);
                    ctx.fillRect(gx, seamY + along, 1, 1);
                } else {
                    const gy = seamY + offset + (offset >= 0 ? -1 : 0);
                    ctx.fillRect(seamX + along, gy, 1, 1);
                }
            }
        }
        ctx.restore();
    }

    _smoothBoundaryOffset(alongPixel, normal, salt, reach) {
        // Two unequally sized value-noise fields replace the former fixed
        // six-pixel wave. Their interference makes long coves, short shelves,
        // and quiet runs without an equally spaced sawtooth cadence.
        const broad = this._boundaryNoise1D(alongPixel, normal, salt, 31);
        const detail = this._boundaryNoise1D(alongPixel, normal, salt + 157, 13);
        return Math.round((broad * 0.62 + detail * 0.38) * reach);
    }

    _boundaryNoise1D(alongPixel, normal, salt, period) {
        const knot = Math.floor(alongPixel / period);
        const local = ((alongPixel % period) + period) % period;
        const t = local / period;
        const eased = t * t * (3 - 2 * t);
        const sample = (sampleKnot) => {
            const hashed = this._hash(sampleKnot + salt, normal * 37 + salt);
            return ((hashed >>> 8) & 0xffff) / 32767.5 - 1;
        };
        const a = sample(knot);
        const b = sample(knot + 1);
        return a + (b - a) * eased;
    }

    _drawLandCornerTransition(ctx, col, row, tile, biomeKey, noise) {
        const x = col * TILE;
        const y = row * TILE;
        const same = (testCol, testRow) => (
            this.tileAt(testCol, testRow) === tile
            && this.getBiomeKeyAt(testCol, testRow) === biomeKey
        );
        const corners = [
            { dx: -1, dy: -1, ax: -1, ay: 0, bx: 0, by: -1, sx: 0, sy: 0, ix: 1, iy: 1 },
            { dx: 1, dy: -1, ax: 1, ay: 0, bx: 0, by: -1, sx: TILE - 1, sy: 0, ix: -1, iy: 1 },
            { dx: 1, dy: 1, ax: 1, ay: 0, bx: 0, by: 1, sx: TILE - 1, sy: TILE - 1, ix: -1, iy: -1 },
            { dx: -1, dy: 1, ax: -1, ay: 0, bx: 0, by: 1, sx: 0, sy: TILE - 1, ix: 1, iy: -1 },
        ];
        for (const corner of corners) {
            const diagonalTile = this.tileAt(col + corner.dx, row + corner.dy);
            if (diagonalTile < 2 || diagonalTile > 5) continue;
            const diagonalBiome = this.getBiomeKeyAt(col + corner.dx, row + corner.dy);
            if (diagonalTile === tile && diagonalBiome === biomeKey) continue;
            const axialAIsSource = same(col + corner.ax, row + corner.ay);
            const axialBIsSource = same(col + corner.bx, row + corner.by);

            // Only true convex/concave turns receive a rounded lobe. When
            // exactly one axial cell matches the source this corner belongs
            // to an ordinary straight boundary; painting it here stamps the
            // same quarter-circle once per tile and turns roads/fields into a
            // conspicuous string of beads. Straight runs are already shaped
            // by _drawMixedMaterialEdge's continuous world-space profile.
            const diagonalColor = this._terrainPalette(diagonalBiome, diagonalTile);
            const biomeTurn = diagonalBiome !== biomeKey;
            const sourceAxes = Number(axialAIsSource) + Number(axialBIsSource);
            if (sourceAxes === 1) continue;

            // A compact 3-5 px turn softens the 16 px grid without becoming
            // a foreground motif of its own. Convex isolated corners can use
            // one extra pixel; diagonal inlets remain deliberately smaller.
            const baseDepth = sourceAxes === 0 ? 4 : 3;
            const depth = Math.min(5, baseDepth + (biomeTurn ? 1 : 0)
                + (this._hash(col + corner.dx, row + corner.dy + noise) & 1));
            ctx.fillStyle = diagonalColor;
            for (let stepX = 0; stepX < depth; stepX++) {
                for (let stepY = 0; stepY < depth; stepY++) {
                    // A clipped quarter-circle has a softer silhouette than
                    // the former right triangle and still lands on native
                    // integer pixels.
                    const radiusSq = (stepX + 0.5) ** 2 + (stepY + 0.5) ** 2;
                    if (radiusSq > depth * depth) continue;
                    ctx.fillRect(
                        x + corner.sx + corner.ix * stepX,
                        y + corner.sy + corner.iy * stepY,
                        1, 1,
                    );
                }
            }
        }
    }

    _drawBiomeSeam(ctx, col, row, tile, biomeKey, noise) {
        if (tile < 2 || tile > 5) return;
        const eastTile = this.tileAt(col + 1, row);
        const southTile = this.tileAt(col, row + 1);
        const eastBiome = this.getBiomeKeyAt(col + 1, row);
        const southBiome = this.getBiomeKeyAt(col, row + 1);
        const drawVertical = eastBiome !== biomeKey && eastTile >= 2 && eastTile <= 5;
        const drawHorizontal = southBiome !== biomeKey && southTile >= 2 && southTile <= 5;
        if (!drawVertical && !drawHorizontal) return;

        // Mix the actual neighboring materials across both sides of the seam.
        // Five unequal pixel islands read as a transition band at 384x216;
        // they also conceal the mathematical one-tile biome cut.
        if (drawVertical) {
            this._drawMixedMaterialEdge(
                ctx, col * TILE + TILE, row * TILE, 'vertical',
                this._terrainPalette(biomeKey, tile),
                this._terrainPalette(eastBiome, eastTile),
                noise,
                true,
            );
            this._drawBiomeEcotone(
                ctx, col * TILE + TILE, row * TILE, 'vertical',
                biomeKey, eastBiome, noise,
            );
        }
        if (drawHorizontal) {
            this._drawMixedMaterialEdge(
                ctx, col * TILE, row * TILE + TILE, 'horizontal',
                this._terrainPalette(biomeKey, tile),
                this._terrainPalette(southBiome, southTile),
                noise >>> 5,
                true,
            );
            this._drawBiomeEcotone(
                ctx, col * TILE, row * TILE + TILE, 'horizontal',
                biomeKey, southBiome, noise >>> 5,
            );
        }
    }

    _biomeEcotonePalette(biomeA, biomeB) {
        const tones = {
            driftmere: ['#457f5f', '#79b77f'],
            desert: ['#bd985c', '#e3c985'],
            canyon: ['#8b443d', '#d17a50'],
            salt: ['#8eafb4', '#d8e8df'],
            tropics: ['#347f50', '#79c970'],
            burnt: ['#5d2117', '#a64529'],
            steppe: ['#756c45', '#b2a66b'],
            ruins: ['#17343d', '#4f8b8d'],
        };
        const a = tones[biomeA] || tones.desert;
        const b = tones[biomeB] || tones.desert;
        // Keep both identities present.  Pair ordering is intentionally not
        // sorted: the darker tone belongs on the A side of the seam and the
        // lighter/local accent on the B side, matching draw traversal.
        return [a[0], a[1], b[0], b[1]];
    }

    _drawBiomeEcotone(ctx, seamX, seamY, orientation, biomeA, biomeB, noise) {
        const vertical = orientation === 'vertical';
        const alongOrigin = vertical ? seamY : seamX;
        const normal = Math.floor((vertical ? seamX : seamY) / TILE);
        const biomeSalt = {
            driftmere: 11, desert: 23, canyon: 37, salt: 53,
            tropics: 71, burnt: 89, steppe: 107, ruins: 131,
        };
        const salt = 4211
            + (biomeSalt[biomeA] || 149) * 7
            + (biomeSalt[biomeB] || 163) * 13;
        const palette = this._biomeEcotonePalette(biomeA, biomeB);

        ctx.save();
        for (let along = 0; along < TILE; along++) {
            const worldAlong = alongOrigin + along;
            const center = this._smoothBoundaryOffset(worldAlong, normal, salt, 10);
            const phrase = this._hash(worldAlong + salt, normal * 61 + salt + (noise & 31));

            // A broken, two-tone soil/root/crust apron straddles the displaced
            // border. Small gaps are important: an unbroken pair of pixels at
            // every sample reads as a contour stroke, even when the underlying
            // profile is irregular.
            if (phrase % 5 !== 0) {
                ctx.fillStyle = palette[(phrase >>> 5) & 1];
                const widthA = phrase & 1 ? 2 : 1;
                if (vertical) ctx.fillRect(seamX + center - 2, seamY + along, widthA, 1);
                else ctx.fillRect(seamX + along, seamY + center - 2, 1, widthA);
            }
            if (phrase % 4 !== 1) {
                ctx.fillStyle = palette[2 + ((phrase >>> 7) & 1)];
                const widthB = phrase & 2 ? 2 : 1;
                if (vertical) ctx.fillRect(seamX + center, seamY + along, widthB, 1);
                else ctx.fillRect(seamX + along, seamY + center, 1, widthB);
            }
            if (phrase % 11 === 0) {
                const reachA = 4 + ((phrase >>> 9) % 5);
                ctx.fillStyle = palette[1];
                if (vertical) ctx.fillRect(seamX + center - reachA, seamY + along, 1, 1);
                else ctx.fillRect(seamX + along, seamY + center - reachA, 1, 1);
            }
            if (phrase % 13 === 0) {
                const reachB = 4 + ((phrase >>> 12) % 6);
                ctx.fillStyle = palette[3];
                if (vertical) ctx.fillRect(seamX + center + reachB, seamY + along, 1, 1);
                else ctx.fillRect(seamX + along, seamY + center + reachB, 1, 1);
            }

            // Biome-specific transition dressing: reed/grass stems for living
            // ground, salt glints for Glassreach, and cracks for hot stone.
            if (phrase % 29 === 0) {
                const living = biomeA === 'tropics' || biomeB === 'tropics'
                    || biomeA === 'driftmere' || biomeB === 'driftmere'
                    || biomeA === 'steppe' || biomeB === 'steppe';
                const crystal = biomeA === 'salt' || biomeB === 'salt';
                const hot = biomeA === 'canyon' || biomeB === 'canyon'
                    || biomeA === 'burnt' || biomeB === 'burnt';
                const px = vertical ? seamX + center + (((phrase >>> 16) % 9) - 4) : seamX + along;
                const py = vertical ? seamY + along : seamY + center + (((phrase >>> 16) % 9) - 4);
                if (living) {
                    ctx.fillStyle = biomeA === 'tropics' || biomeB === 'tropics' ? '#78d873' : '#a7c77f';
                    ctx.fillRect(px, py - 2, 1, 3);
                    ctx.fillRect(px + 1, py - 1, 1, 1);
                } else if (crystal) {
                    ctx.fillStyle = '#f1ffff';
                    ctx.fillRect(px, py - 1, 1, 2);
                    ctx.fillRect(px - 1, py, 3, 1);
                } else if (hot) {
                    ctx.fillStyle = '#3b1518';
                    ctx.fillRect(px, py, 2, 1);
                    ctx.fillRect(px + 1, py + 1, 1, 2);
                }
            }

            if (this._isBoundaryClusterAnchor(worldAlong, normal, salt)) {
                this._drawEcotoneCluster(
                    ctx,
                    vertical ? seamX + center : seamX + along,
                    vertical ? seamY + along : seamY + center,
                    vertical,
                    phrase,
                    palette,
                );
            }
        }
        ctx.restore();
    }

    _isBoundaryClusterAnchor(worldAlong, normal, salt) {
        const rank = this._hash(worldAlong + salt * 3, normal * 79 + salt);
        // A 55-pixel local-minimum window yields one punctuation mark every
        // three-to-five tiles, with naturally unequal gaps. The old 17-pixel
        // window was effectively one scallop per cell at gameplay scale.
        for (let offset = -27; offset <= 27; offset++) {
            if (offset === 0) continue;
            const other = this._hash(worldAlong + offset + salt * 3, normal * 79 + salt);
            if (other < rank) return false;
        }
        return true;
    }

    _drawEcotoneCluster(ctx, centerX, centerY, vertical, noise, palette) {
        // Small stepped islands of intermediate material are the authored
        // punctuation along a seam.  They mask mathematical join corners and
        // give grass/sand, salt/dune, or ash/stone borders an actual material
        // vocabulary without a blurred gradient.
        const rows = [1, 3, 5, 7, 5, 3, 1];
        for (let index = 0; index < rows.length; index++) {
            const width = rows[index] + Number(
                rows[index] < 7 && ((noise >>> (index + 3)) & 1),
            );
            const drift = ((noise >>> (index + 11)) % 3) - 1;
            ctx.fillStyle = palette[index < 3 ? 1 : index > 3 ? 3 : 2];
            if (vertical) {
                ctx.fillRect(
                    Math.round(centerX - width / 2) + drift,
                    centerY + index - 3,
                    width,
                    1,
                );
            } else {
                ctx.fillRect(
                    centerX + index - 3,
                    Math.round(centerY - width / 2) + drift,
                    1,
                    width,
                );
            }
        }
        ctx.fillStyle = palette[0];
        if (vertical) ctx.fillRect(centerX - 2, centerY - 2, 2, 1);
        else ctx.fillRect(centerX - 2, centerY - 2, 1, 2);
    }

    drawLandmarks(ctx, time) {
        // Structures (campfires, signposts, signal fires, salt monolith)
        // are now drawn in the y-sorted entity pass so they depth-sort
        // correctly with mobs and the player. This hook is kept for any
        // future ambient effects that should render behind entities.
        for (const structure of this.structures) {
            this._drawStructureAura(ctx, structure, time);
        }

        if (this.realmId === 'driftmere') {
            if (this.portalFocus) this._drawPortalAura(ctx, this.portalFocus.x, this.portalFocus.y, time, '142, 255, 236');
            if (this.landmarks?.wreck) this._drawSeaGlimmer(ctx, this.landmarks.wreck.x, this.landmarks.wreck.y + 12, time);
        } else if (this.realmId === 'frontier') {
            if (this.portalFocus) this._drawPortalAura(ctx, this.portalFocus.x, this.portalFocus.y, time, '255, 210, 130');
            if (this.landmarks?.tideGate) this._drawPortalAura(ctx, this.landmarks.tideGate.x, this.landmarks.tideGate.y, time + 1.6, '127, 229, 255');
            this._drawFrontierWind(ctx, time);
        } else if (this.realmId === 'submerged') {
            this._drawSubmergedLightColumns(ctx, time);
            this._drawSubmergedDrift(ctx, time);
        }
    }

    _drawStructureAura(ctx, structure, time) {
        if (!structure) return;

        if (structure.type === 'campfire' || structure.type === 'signalFire') {
            const hot = structure.type === 'signalFire';
            const pulse = Math.sin(time * (hot ? 9.5 : 7.0) + structure.x * 0.01) * 0.5 + 0.5;
            this._drawRadialGlow(
                ctx,
                structure.x,
                structure.y - (hot ? 5 : 3),
                hot ? 34 : 26,
                hot ? '255, 155, 78' : '255, 188, 96',
                hot ? 0.22 + pulse * 0.08 : 0.16 + pulse * 0.07,
            );
            return;
        }

        if (structure.type === 'lighthouse') {
            const pulse = Math.sin(time * 2.2) * 0.5 + 0.5;
            this._drawRadialGlow(ctx, structure.x, structure.y - 20, 52, '255, 242, 180', 0.20 + pulse * 0.10);
            this._drawLighthouseSweep(ctx, structure.x, structure.y - 19, time);
            return;
        }

        if (structure.type === 'saltMonolith' || structure.type === 'ancientWell') {
            const pulse = Math.sin(time * 2.4 + structure.x * 0.02) * 0.5 + 0.5;
            this._drawRadialGlow(ctx, structure.x, structure.y - 5, 30, '190, 243, 255', 0.13 + pulse * 0.07);
            return;
        }

        if (structure.type === 'obelisk' || structure.type === 'standingStones' || structure.type === 'brokenArch') {
            const accent = structure.accent ? this._hexToRgb(structure.accent) : '142, 255, 236';
            const pulse = Math.sin(time * 1.6 + structure.x * 0.015) * 0.5 + 0.5;
            this._drawRadialGlow(ctx, structure.x, structure.y - 4, 34, accent, 0.10 + pulse * 0.07);
        }
    }

    _drawRadialGlow(ctx, x, y, radius, rgb, alpha) {
        const g = ctx.createRadialGradient(x, y, 1, x, y, radius);
        g.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(3)})`);
        g.addColorStop(0.55, `rgba(${rgb}, ${(alpha * 0.38).toFixed(3)})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = g;
        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
        ctx.restore();
    }

    _drawLighthouseSweep(ctx, x, y, time) {
        const angle = time * 0.42;
        const len = 140;
        const spread = 0.22;
        const alpha = 0.07 + (Math.sin(time * 2.2) * 0.5 + 0.5) * 0.05;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(255, 242, 180, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(angle - spread) * len, y + Math.sin(angle - spread) * len * 0.58);
        ctx.lineTo(x + Math.cos(angle + spread) * len, y + Math.sin(angle + spread) * len * 0.58);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    _drawPortalAura(ctx, x, y, time, rgb) {
        const pulse = Math.sin(time * 2.9 + x * 0.01) * 0.5 + 0.5;
        this._drawRadialGlow(ctx, x, y, 42, rgb, 0.13 + pulse * 0.08);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 3; i++) {
            const t = (time * 0.7 + i / 3) % 1;
            const r = 12 + t * 28;
            ctx.strokeStyle = `rgba(${rgb}, ${((1 - t) * 0.18).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();
    }

    _drawSeaGlimmer(ctx, x, y, time) {
        const pulse = Math.sin(time * 1.8 + x * 0.01) * 0.5 + 0.5;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(150, 255, 228, ${(0.06 + pulse * 0.06).toFixed(3)})`;
        for (let i = 0; i < 5; i++) {
            const ox = -22 + i * 10;
            const oy = Math.round(Math.sin(time * 1.2 + i) * 2);
            ctx.fillRect(x + ox, y + oy, 5, 1);
        }
        ctx.restore();
    }

    _drawFrontierWind(ctx, time) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        for (let i = 0; i < 10; i++) {
            const seed = (i * 47) % 137;
            const x = ((seed * 31 + time * (26 + i * 2.2)) % (this.pixelW + 96)) - 48;
            const y = 12 * TILE + ((seed * 19 + i * 37) % (92 * TILE));
            const len = 18 + (i % 4) * 8;
            const pulse = Math.sin(time * 1.3 + i * 1.9) * 0.5 + 0.5;
            const alpha = 0.045 + pulse * 0.035;
            ctx.fillStyle = i % 3 === 0
                ? `rgba(255, 214, 144, ${alpha.toFixed(3)})`
                : `rgba(205, 242, 255, ${(alpha * 0.72).toFixed(3)})`;
            ctx.fillRect(Math.round(x), Math.round(y), len, 1);
            if (i % 2 === 0) ctx.fillRect(Math.round(x + len + 3), Math.round(y + 1), 6, 1);
        }

        for (let i = 0; i < 18; i++) {
            const seed = (i * 73) % 191;
            const x = Math.round(((seed * 29 + time * (12 + (i % 5))) % (this.pixelW + 64)) - 32);
            const y = Math.round(14 * TILE + ((seed * 17) % (88 * TILE)) + Math.sin(time * 0.8 + i) * 3);
            const alpha = 0.06 + (Math.sin(time * 2 + seed) * 0.5 + 0.5) * 0.08;
            ctx.fillStyle = `rgba(255, 210, 126, ${alpha.toFixed(3)})`;
            ctx.fillRect(x, y, 1, 1);
        }

        ctx.restore();
    }

    _drawSubmergedLightColumns(ctx, time) {
        const beams = [
            { x: 8 * TILE + 8, y: 7 * TILE, w: 20, h: 74, p: 0.1 },
            { x: 27 * TILE + 8, y: 7 * TILE, w: 20, h: 74, p: 1.7 },
            { x: 18 * TILE + 8, y: 36 * TILE, w: 28, h: 86, p: 2.4 },
            { x: 18 * TILE + 8, y: 50 * TILE, w: 36, h: 96, p: 3.3 },
        ];

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const beam of beams) {
            const a = 0.035 + (Math.sin(time * 1.2 + beam.p) * 0.5 + 0.5) * 0.035;
            const g = ctx.createLinearGradient(beam.x, beam.y, beam.x, beam.y + beam.h);
            g.addColorStop(0, `rgba(127, 229, 255, ${a.toFixed(3)})`);
            g.addColorStop(0.55, `rgba(127, 229, 255, ${(a * 0.45).toFixed(3)})`);
            g.addColorStop(1, 'rgba(127, 229, 255, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(Math.round(beam.x - beam.w / 2), beam.y, beam.w, beam.h);
        }
        ctx.restore();
    }

    _drawSubmergedDrift(ctx, time) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        for (let i = 0; i < 5; i++) {
            const y = (10 + i * 11) * TILE + 3 + Math.sin(time * 0.55 + i) * 4;
            const x = (5 + (i * 7) % 24) * TILE + Math.sin(time * 0.38 + i * 1.7) * 14;
            const w = 36 + (i % 3) * 14;
            const a = 0.025 + (Math.sin(time * 0.9 + i * 1.3) * 0.5 + 0.5) * 0.025;
            const g = ctx.createLinearGradient(x, y, x + w, y);
            g.addColorStop(0, 'rgba(127, 229, 255, 0)');
            g.addColorStop(0.45, `rgba(127, 229, 255, ${a.toFixed(3)})`);
            g.addColorStop(1, 'rgba(127, 229, 255, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), 2);
        }

        for (let i = 0; i < 24; i++) {
            const seed = (i * 37) % 101;
            const baseX = 4 * TILE + ((seed * 53) % (30 * TILE));
            const baseY = 7 * TILE + ((seed * 29) % (55 * TILE));
            const drift = (time * (3.2 + (i % 5) * 0.45) + seed) % 28;
            const x = Math.round(baseX + Math.sin(time * 0.7 + i) * 5);
            const y = Math.round(baseY - drift);
            const pulse = Math.sin(time * 1.9 + seed * 0.17) * 0.5 + 0.5;
            const alpha = 0.10 + pulse * 0.16;
            ctx.fillStyle = i % 4 === 0
                ? `rgba(220, 250, 255, ${alpha.toFixed(3)})`
                : `rgba(127, 229, 255, ${(alpha * 0.72).toFixed(3)})`;
            ctx.fillRect(x, y, 1, 1);
            if (i % 7 === 0) ctx.fillRect(x + 1, y, 1, 1);
        }

        ctx.restore();
    }

    drawStructure(ctx, structure, time) {
        if (!structure || typeof structure.draw !== 'function') return;
        this._drawStructureGrounding(ctx, structure, time);
        structure.draw(ctx, time);
    }

    _drawStructureGrounding(ctx, structure, time) {
        const sizes = {
            campfire: [16, 3], signpost: [8, 2], signalFire: [20, 4],
            saltMonolith: [16, 4], obelisk: [18, 4], lighthouse: [22, 5],
            watchtower: [20, 5], standingStones: [25, 5], ancientWell: [18, 4],
            windmill: [22, 5], shipwreck: [28, 4], brokenArch: [26, 5],
        };
        const [width, height] = sizes[structure.type] || [16, 4];
        const seed = this._hash(Math.floor(structure.x), Math.floor(structure.y));
        const col = Math.floor(structure.x / TILE);
        const row = Math.floor((structure.y + 7) / TILE);
        if (this.isWaterTile(col, row)) {
            ctx.save();
            ctx.fillStyle = 'rgba(195, 242, 255, 0.18)';
            ctx.fillRect(Math.round(structure.x - width / 2), Math.round(structure.y + 7), Math.max(4, width - 5), 1);
            ctx.fillRect(Math.round(structure.x - width / 4 + 2), Math.round(structure.y + 9), Math.max(3, Math.floor(width / 2)), 1);
            ctx.restore();
            return;
        }
        this._drawPixelContactShadow(ctx, structure.x, structure.y + 8, width, height, 0.26, seed);
        this._drawGroundingScatter(ctx, structure.x, structure.y + 7, width, seed, time);
    }

    getVisibleProps(camX, camY, viewW, viewH) {
        return this.decorProps.filter((prop) => (
            prop.x + prop.w >= camX - 20 &&
            prop.y + prop.h >= camY - 20 &&
            prop.x <= camX + viewW + 20 &&
            prop.y <= camY + viewH + 20
        ));
    }

    drawProp(ctx, prop, { alphaMultiplier = 1 } = {}) {
        const time = this._lastDrawTime || 0;
        const sway = prop.wind ? Math.sin(time * 1.7 + prop.phase) : 0;
        const bob = prop.wind ? Math.sin(time * 2.1 + prop.phase * 0.7) : 0;
        const drawX = prop.x + Math.round(sway * 0.75);
        const drawY = prop.y + Math.round(bob * 0.35);
        const shadowW = Math.max(6, Math.min(prop.footprintW * 2, Math.round(prop.w * 0.48)));
        const shadowH = Math.max(2, Math.min(5, Math.round(prop.footprintH * 0.55)));

        ctx.save();
        ctx.globalAlpha *= prop.alpha * Math.max(0, Math.min(1, alphaMultiplier));

        const contactSeed = this._hash(Math.floor(prop.baseX), Math.floor(prop.baseY));
        if (prop.aquatic) {
            ctx.fillStyle = 'rgba(177, 255, 239, 0.18)';
            ctx.fillRect(Math.round(prop.baseX - shadowW / 2), Math.round(prop.baseY), Math.max(3, shadowW - 5), 1);
            ctx.fillRect(Math.round(prop.baseX - shadowW / 4 + 1), Math.round(prop.baseY + 2), Math.max(2, Math.floor(shadowW / 2)), 1);
        } else {
            this._drawPixelContactShadow(
                ctx, prop.baseX, prop.baseY + 1, shadowW, shadowH,
                prop.blocking ? 0.27 : 0.18, contactSeed,
            );
            if (prop.blocking || prop.footprintW >= 18) {
                this._drawGroundingScatter(ctx, prop.baseX, prop.baseY, shadowW, contactSeed, time);
            }
        }

        if (prop.glow) {
            const glowPulse = Math.sin(time * 2.4 + prop.phase) * 0.5 + 0.5;
            const glowRadius = Math.max(12, Math.min(26, Math.round(prop.w * 0.55)));
            const gx = prop.baseX;
            const gy = prop.baseY - Math.round(prop.h * 0.42);
            const g = ctx.createRadialGradient(gx, gy, 1, gx, gy, glowRadius);
            g.addColorStop(0, `rgba(160, 255, 224, ${(0.16 + glowPulse * 0.08).toFixed(3)})`);
            g.addColorStop(0.62, `rgba(90, 200, 255, ${(0.06 + glowPulse * 0.04).toFixed(3)})`);
            g.addColorStop(1, 'rgba(90, 200, 255, 0)');
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = g;
            ctx.fillRect(gx - glowRadius, gy - glowRadius, glowRadius * 2, glowRadius * 2);
            ctx.restore();
        }

        ctx.drawImage(prop.image, drawX, drawY, prop.w, prop.h);

        // Foliage sway overlays on tree-like props
        if (this.assets.foliageSwayOverlayStrip && /tree|oak|pine|birch|maple/i.test(prop.key)) {
            const colsCount = this.assets.foliageSwayOverlayStrip.cols || 4;
            const count = prop.h > 48 ? 3 : (prop.h > 32 ? 2 : 1);
            for (let i = 0; i < count; i++) {
                const ox = (0.2 + (i * 0.25) + Math.sin(prop.phase + i) * 0.1) * prop.w - 8;
                const oy = (0.15 + (i * 0.15) + Math.cos(prop.phase * 1.3 + i) * 0.08) * prop.h - 8;
                const frameCol = Math.floor(time * 3 + prop.phase * 5 + i * 2) % colsCount;
                this.assets.foliageSwayOverlayStrip.drawFrame(
                    ctx,
                    frameCol,
                    0,
                    drawX + ox,
                    drawY + oy,
                    { alpha: 0.65 }
                );
            }
        }

        if (prop.wind && Math.abs(sway) > 0.55) {
            ctx.globalAlpha *= 0.18;
            ctx.fillStyle = '#dfffee';
            ctx.fillRect(drawX + Math.round(prop.w * 0.42), drawY + Math.round(prop.h * 0.22), 2, 1);
        }
        ctx.restore();
    }

    _drawPixelContactShadow(ctx, centerX, baseY, width, height, alpha, seed) {
        // A three-step pixel ellipse hugs the footprint without the pasted-on
        // look of one rectangular shadow. All coordinates stay integral so
        // native 384x216 rendering remains crisp.
        const w = Math.max(5, Math.round(width));
        const h = Math.max(2, Math.round(height));
        const cx = Math.round(centerX + ((seed & 1) ? 1 : 0));
        const y = Math.round(baseY - h);
        ctx.save();
        for (let row = 0; row < h; row++) {
            const taper = Math.abs(row - (h - 1) / 2) / Math.max(1, h / 2);
            const rowW = Math.max(3, Math.round(w * (1 - taper * 0.34)));
            ctx.fillStyle = `rgba(3, 9, 12, ${(alpha * (0.68 + (1 - taper) * 0.32)).toFixed(3)})`;
            ctx.fillRect(Math.round(cx - rowW / 2), y + row, rowW, 1);
        }
        ctx.restore();
    }

    _drawGroundingScatter(ctx, centerX, baseY, width, seed, time = 0) {
        const col = Math.floor(centerX / TILE);
        const row = Math.floor(baseY / TILE);
        const biomeKey = this.getBiomeKeyAt(col, row);
        const palette = {
            driftmere: ['#315e47', '#7fbd83'], desert: ['#8c6a42', '#d9bb79'],
            canyon: ['#5c2d2f', '#d27b52'], salt: ['#789eaa', '#e3f1ef'],
            tropics: ['#216b44', '#75ce6d'], burnt: ['#35130e', '#a84329'],
            steppe: ['#595039', '#b2a363'], ruins: ['#0b2028', '#407181'],
        }[biomeKey] || ['#40382f', '#8d7c63'];
        const radius = Math.max(5, Math.round(width / 2) + 3);
        ctx.save();
        for (let i = 0; i < 6; i++) {
            const bits = this._hash(seed + i * 29, i * 47);
            const side = i & 1 ? 1 : -1;
            const ox = side * (Math.floor(radius * 0.55) + (bits % Math.max(2, Math.floor(radius * 0.45))));
            const oy = ((bits >>> 7) % 7) - 2;
            ctx.fillStyle = palette[i % 2];
            const px = Math.round(centerX + ox);
            const py = Math.round(baseY + oy);
            if ((i + seed) % 3 === 0 && biomeKey !== 'salt' && biomeKey !== 'ruins') {
                ctx.fillRect(px, py - 2, 1, 3);
                ctx.fillRect(px + side, py - 1, 1, 2);
            } else {
                ctx.fillRect(px, py, 2, 1);
                if ((bits & 3) === 0) ctx.fillRect(px + side, py + 1, 1, 1);
            }
        }
        // A very sparse live fleck ties magical landmarks into the local
        // material without turning every footprint into a glowing decal.
        if ((seed & 7) === 0) {
            const pulse = Math.sin(time * 2 + seed * 0.001) * 0.5 + 0.5;
            ctx.fillStyle = `rgba(190, 248, 230, ${(0.08 + pulse * 0.08).toFixed(3)})`;
            ctx.fillRect(Math.round(centerX + radius - 2), Math.round(baseY - 4), 1, 1);
        }
        ctx.restore();
    }

    _isShoreTile(col, row) {
        const tile = this.tileAt(col, row);
        if (tile <= 1 || tile === 7 || tile === 8) return false;
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                if ((dx || dy) && this.tileAt(col + dx, row + dy) <= 1) return true;
            }
        }
        return false;
    }

    _waterBaseColor(biomeKey, shallow, col, row) {
        if (biomeKey === 'ruins') return shallow ? '#0d2c34' : '#04121a';
        if (biomeKey === 'tropics' && this._isInTropicsBasin(col, row)) {
            return shallow ? '#18a7af' : '#0b6f82';
        }
        if (biomeKey === 'salt') return shallow ? '#3d90c2' : '#173b67';
        if (biomeKey === 'driftmere') return shallow ? '#2f7ea2' : '#10233f';
        return shallow ? '#2b6f9e' : '#102848';
    }

    _drawWaterTransition(ctx, col, row, tile, biomeKey, noise, time) {
        if (tile > 1) return;
        const neighbors = [
            { col: col + 1, row, orientation: 'vertical', seamX: (col + 1) * TILE, seamY: row * TILE },
            { col, row: row + 1, orientation: 'horizontal', seamX: col * TILE, seamY: (row + 1) * TILE },
        ];
        for (const neighbor of neighbors) {
            const otherTile = this.tileAt(neighbor.col, neighbor.row);
            if (otherTile > 1) continue;
            const otherBiome = this.getBiomeKeyAt(neighbor.col, neighbor.row);
            if (otherTile === tile && otherBiome === biomeKey) continue;
            const colorA = this._waterBaseColor(biomeKey, tile === 1, col, row);
            const colorB = this._waterBaseColor(
                otherBiome, otherTile === 1, neighbor.col, neighbor.row,
            );
            if (colorA === colorB) continue;
            this._drawWaterBoundaryProfile(
                ctx,
                neighbor.seamX, neighbor.seamY, neighbor.orientation,
                colorA, colorB,
                tile === 1, otherTile === 1,
                noise, time,
            );
        }
    }

    _drawWaterBoundaryProfile(
        ctx, seamX, seamY, orientation,
        colorA, colorB, shallowA, shallowB, noise, time,
    ) {
        const vertical = orientation === 'vertical';
        const alongOrigin = vertical ? seamY : seamX;
        const normal = Math.floor((vertical ? seamX : seamY) / TILE);
        const salt = 1297 + (shallowA ? 71 : 0) + (shallowB ? 193 : 0);
        const pulse = Math.sin(time * 1.7 + normal * 0.31 + noise * 0.000001) * 0.5 + 0.5;
        const contour = `rgba(164, 230, 239, ${(0.10 + pulse * 0.10).toFixed(3)})`;

        ctx.save();
        for (let along = 0; along < TILE; along++) {
            const worldAlong = alongOrigin + along;
            const offset = this._smoothBoundaryOffset(worldAlong, normal, salt, 5);
            if (offset > 0) {
                ctx.fillStyle = colorA;
                if (vertical) ctx.fillRect(seamX, seamY + along, offset, 1);
                else ctx.fillRect(seamX + along, seamY, 1, offset);
            } else if (offset < 0) {
                ctx.fillStyle = colorB;
                if (vertical) ctx.fillRect(seamX + offset, seamY + along, -offset, 1);
                else ctx.fillRect(seamX + along, seamY + offset, 1, -offset);
            }

            // A broken depth contour makes shoals legible but never produces
            // another full-width tile rule. It hugs the displaced boundary,
            // so the highlight describes a cove rather than the source grid.
            if (this._hash(worldAlong + salt, normal * 41 + salt) % 5 < 2) {
                ctx.fillStyle = contour;
                if (vertical) {
                    const contourX = seamX + offset + (offset > 0 ? -1 : 0);
                    ctx.fillRect(contourX, seamY + along, 1, 1);
                } else {
                    const contourY = seamY + offset + (offset > 0 ? -1 : 0);
                    ctx.fillRect(seamX + along, contourY, 1, 1);
                }
            }
        }
        ctx.restore();
    }

    _drawOceanWater(ctx, x, y, row, col, time, shallow, biomeKey) {
        const wave = Math.sin(time * (shallow ? 2.1 : 1.5) + col * 0.82 + row * 0.37) * 0.5 + 0.5;
        const flow = Math.floor(time * 5 + col * 2 + row) % 5;
        const n = this._hash(col, row);
        const base = biomeKey === 'salt'
            ? (shallow ? '#3d90c2' : '#173b67')
            : biomeKey === 'driftmere'
                ? (shallow ? '#2f7ea2' : '#10233f')
                : (shallow ? '#2b6f9e' : '#102848');
        const shimmer = biomeKey === 'salt'
            ? `rgba(220, 248, 255, ${0.08 + wave * 0.16})`
            : biomeKey === 'driftmere'
                ? `rgba(150, 255, 228, ${0.06 + wave * 0.12})`
                : `rgba(122, 220, 255, ${0.06 + wave * 0.1})`;
        ctx.fillStyle = base;
        ctx.fillRect(x, y, TILE, TILE);
        // Per-cell work is deliberately limited to small flecks. Longer
        // animated ribbons are drawn by _drawWaterMaterialCluster so the
        // ocean never resolves into rows of identical sixteen-pixel bars.
        if (n % 3 === 0) {
            ctx.fillStyle = shimmer;
            const sx = 2 + ((n >>> 5) % 8);
            const sy = 3 + ((n >>> 9) % 9);
            ctx.fillRect(x + sx, y + sy, 3 + (n % 4), 1);
        }
        if (n % 7 === 0) {
            ctx.fillStyle = biomeKey === 'driftmere'
                ? `rgba(210, 255, 242, ${(0.08 + wave * 0.08).toFixed(3)})`
                : `rgba(215, 242, 255, ${(0.07 + wave * 0.07).toFixed(3)})`;
            ctx.fillRect(x + 2 + flow, y + 6 + ((n >>> 12) % 5), 4, 1);
        }
        if (biomeKey === 'driftmere' && this.assets.driftmereWaterFlowStrip && n % 4 === 0) {
            const colsCount = this.assets.driftmereWaterFlowStrip.cols || 4;
            const frameCol = Math.floor(time * 3.2 + col * 0.19 + row * 0.27) % colsCount;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            this.assets.driftmereWaterFlowStrip.drawFrame(ctx, frameCol, 0, x, y, { alpha: 0.18 });
            ctx.restore();
        }
    }

    _drawLagoonWater(ctx, x, y, row, col, time, shallow) {
        const wave = Math.sin(time * 2.6 + col * 0.7 + row * 0.36) * 0.5 + 0.5;
        const n = this._hash(col, row);
        ctx.fillStyle = shallow ? '#18a7af' : '#0b6f82';
        ctx.fillRect(x, y, TILE, TILE);
        if (n % 3 === 1) {
            ctx.fillStyle = `rgba(127, 255, 238, ${0.1 + wave * 0.16})`;
            const sx = 1 + ((n >>> 5) % 9);
            ctx.fillRect(x + sx, y + 3 + ((n >>> 9) % 8), 3 + (n % 4), 1);
        }
        if (n % 6 === 1) {
            const drift = Math.floor(time * 4 + n) % 6;
            ctx.fillStyle = `rgba(255, 210, 236, ${(0.06 + wave * 0.08).toFixed(3)})`;
            ctx.fillRect(x + 2 + drift, y + 11 + ((n >>> 11) & 1), 4, 1);
            ctx.fillStyle = `rgba(180, 255, 236, ${(0.08 + wave * 0.08).toFixed(3)})`;
            ctx.fillRect(x + 8 - drift, y + 4 + ((n >>> 13) % 3), 3, 1);
        }
    }

    _drawOrganicLowerEdge(ctx, x, y, top, height, color, noise) {
        // This is only local material breakup; true projection belongs to
        // _drawElevationFace.  The former four tall fragments joined into a
        // pseudo-cliff at every tile/material change and exposed the 16 px
        // grid.  Three short, uneven flecks preserve grounding without a bar.
        ctx.fillStyle = color;
        for (let i = 0; i < 3; i++) {
            const bits = this._hash(x + noise + i * 41, y - noise + i * 67);
            const start = 1 + ((bits >>> 3) % (TILE - 3));
            const width = 1 + ((bits >>> 9) & 1);
            const inset = (bits >>> 12) % Math.max(1, height);
            const fragmentHeight = 1 + Number(((bits >>> 16) & 7) === 0 && height > 2);
            ctx.fillRect(
                x + start,
                y + top + Math.min(height - 1, inset),
                Math.min(width, TILE - start),
                Math.min(fragmentHeight, Math.max(1, height - inset)),
            );
        }
    }

    _drawShortTerrainGrain(ctx, x, y, noise, color, yBase = 3) {
        ctx.fillStyle = color;
        const sx = 2 + ((noise >>> 5) % 8);
        const sy = yBase + ((noise >>> 11) % 8);
        ctx.fillRect(x + sx, y + sy, 3 + (noise % 5), 1);
    }

    _drawDriftmereGround(ctx, x, y, noise, dark, time) {
        const col = x / TILE, row = y / TILE;
        const glint = Math.sin(time * 1.8 + x * 0.05 + y * 0.03) * 0.5 + 0.5;
        ctx.fillStyle = dark ? '#579d70' : '#5daa73';
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware ledge shading. The old uniform 3px band on EVERY tile
        // produced 16px horizontal striping across all grass (the "debug
        // grid" look). Strong band only where the terrain actually steps;
        // interior tiles get a faint, noise-jittered tuft shadow instead.
        const selfTile = this.tileAt(col, row);
        if (this.tileAt(col, row + 1) !== selfTile) {
            this._drawOrganicLowerEdge(ctx, x, y, 13, 3,
                dark ? 'rgba(51, 91, 68, 0.42)' : 'rgba(53, 101, 75, 0.36)', noise);
        }
        if (noise % 7 === 1) {
            this._drawShortTerrainGrain(ctx, x, y, noise,
                dark ? 'rgba(28, 52, 42, 0.22)' : 'rgba(36, 88, 64, 0.18)', 5);
        }
        if (noise % 5 === 0) {
            ctx.fillStyle = dark ? '#6aa57d' : '#92d69f';
            ctx.fillRect(x + (noise % 11) + 1, y + ((noise >> 2) % 8) + 4, 1, 3);
        }
        // Glint line: jittered + skipped on a third of tiles so it stops
        // reading as a ruled line on every 16px row.
        if (noise % 7 === 2) {
            ctx.fillStyle = `rgba(195, 255, 214, ${0.06 + glint * 0.07})`;
            ctx.fillRect(x + 2 + (noise % 8), y + 2 + (noise % 5), 3 + ((noise >>> 5) % 5), 1);
        }
        // Dither blend at light/dark terrain seams: light tiles scatter a
        // few pixels of the dark tone along edges shared with highland (and
        // vice versa) so elevation patches stop meeting at hard tile lines.
        const blendInto = (nx, ny, edge) => {
            const nt = this.tileAt(nx, ny);
            if (nt !== selfTile && (nt === 3 || nt === 4)) {
                ctx.fillStyle = dark ? '#5daa73' : '#4f8e68';
                for (let i = 0; i < 5; i++) {
                    const j = (noise >> (i * 3)) & 15;
                    if (edge === 'e') ctx.fillRect(x + TILE - 1 - (j & 1), y + (j % 14) + 1, 1, 1);
                    else if (edge === 'w') ctx.fillRect(x + (j & 1), y + ((j * 7) % 14) + 1, 1, 1);
                    else if (edge === 'n') ctx.fillRect(x + (j % 14) + 1, y + (j & 1), 1, 1);
                }
            }
        };
        if (selfTile === 3 || selfTile === 4) {
            blendInto(col + 1, row, 'e');
            blendInto(col - 1, row, 'w');
            blendInto(col, row - 1, 'n');
        }
        // Small wildflower scatter — every ~17 tiles a tiny pink dot.
        // Sells "this island is alive."
        if (noise % 17 === 4) {
            ctx.fillStyle = '#ff8fb8';
            ctx.fillRect(x + 4, y + 6, 1, 1);
            ctx.fillStyle = '#ffd6e3';
            ctx.fillRect(x + 5, y + 5, 1, 1);
        }
        // Occasional clover-like cluster — three close pixels.
        if (noise % 23 === 9) {
            ctx.fillStyle = dark ? '#5c9270' : '#7ec991';
            ctx.fillRect(x + 9, y + 8, 1, 1);
            ctx.fillRect(x + 10, y + 7, 1, 1);
            ctx.fillRect(x + 11, y + 8, 1, 1);
            ctx.fillRect(x + 10, y + 9, 1, 1);
        }
    }

    _drawDesertSand(ctx, x, y, row, col, noise) {
        ctx.fillStyle = '#e4d399';
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware ledge shadow: strong band only where terrain steps down;
        // interior tiles get a faint noise-jittered sliver to break the
        // uniform 16px horizontal striping ("debug grid" look).
        const selfTile = this.tileAt(col, row);
        if (this.tileAt(col, row + 1) !== selfTile) {
            this._drawOrganicLowerEdge(ctx, x, y, 9, 7, '#c8b16f', noise);
        }
        if (noise % 3 === 0) ctx.fillRect(x + ((noise >> 1) % 10) + 2, y + ((noise >> 5) % 10) + 2, 2, 1);
        // World-hash selection avoids diagonal every-four-cell dot bands.
        if (this._hash(col + 311, row - 197) % 7 === 0) {
            ctx.fillStyle = '#b38e51';
            ctx.fillRect(x + (noise % 12) + 1, y + ((noise >> 3) % 10) + 4, 1, 1);
        }
        // Wind-blown ripple — 1-in-5 tiles get a faint diagonal sand line.
        if (noise % 5 === 1) {
            ctx.fillStyle = 'rgba(255, 230, 170, 0.18)';
            ctx.fillRect(x + 2, y + 6, 4, 1);
            ctx.fillRect(x + 7, y + 7, 5, 1);
        }
        // Tiny bleached bone / pebble — 1-in-19 tiles. Adds desert grit.
        if (noise % 19 === 4) {
            ctx.fillStyle = '#f6efd4';
            ctx.fillRect(x + 5, y + 11, 2, 1);
            ctx.fillRect(x + 8, y + 11, 1, 1);
        }
    }

    _drawDesertDune(ctx, x, y, noise, dark, time) {
        const col = x / TILE, row = y / TILE;
        const crest = Math.sin(time * 1.7 + x * 0.06 + y * 0.03) * 0.5 + 0.5;
        ctx.fillStyle = dark ? '#c49a56' : '#d4ab66';
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware ledge shadow: full band only at terrain step edges;
        // interior tiles get a faint jittered sliver to prevent 16px striping.
        const selfTile = this.tileAt(col, row);
        if (this.tileAt(col, row + 1) !== selfTile) {
            this._drawOrganicLowerEdge(ctx, x, y, 10, 6,
                dark ? '#a47d43' : '#c5974f', noise);
        }
        // Crest highlight: jittered + skipped on a third of tiles so it
        // doesn't form a ruled line across every dune row.
        if (noise % 6 === 1) {
            ctx.fillStyle = `rgba(248, 223, 162, ${0.12 + crest * 0.1})`;
            ctx.fillRect(x + 2 + (noise % 7), y + 2 + ((noise >>> 4) % 6), 3 + ((noise >>> 8) % 5), 1);
        }
    }

    _drawCanyonGround(ctx, x, y, noise, dark) {
        const col = x / TILE, row = y / TILE;
        ctx.fillStyle = dark ? '#ad6041' : '#c26c49';
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware ledge shadow: full band only at terrain step edges;
        // interior tiles get a faint jittered sliver to prevent 16px striping.
        const selfTile = this.tileAt(col, row);
        if (this.tileAt(col, row + 1) !== selfTile) {
            this._drawOrganicLowerEdge(ctx, x, y, 10, 6,
                dark ? '#7b3f36' : '#8d4e3f', noise);
        }
        // Top highlight: jittered + skipped on a third of tiles.
        if (noise % 6 === 2) {
            ctx.fillStyle = dark ? '#f0a162' : '#ffbb73';
            ctx.fillRect(x + 2 + (noise % 7), y + 2 + ((noise >>> 4) % 5), 3 + ((noise >>> 8) % 5), 1);
        }
        if (noise % 17 === 0) {
            ctx.fillStyle = 'rgba(36, 18, 49, 0.25)';
            ctx.fillRect(x + 2, y + 5, 2, 7);
        }
        // Scatter pebbles — one in every ~5 tiles, small rust-colored dots.
        if (noise % 5 === 2) {
            ctx.fillStyle = dark ? '#5a2e1e' : '#9a4b2e';
            ctx.fillRect(x + (noise % 10) + 1, y + ((noise >> 3) % 4) + 5, 2, 1);
            ctx.fillRect(x + (noise % 10) + 1, y + ((noise >> 3) % 4) + 6, 1, 1);
        }
        // Cracked-earth hairline — one in ~13 tiles.
        if (noise % 13 === 7) {
            ctx.fillStyle = 'rgba(20, 6, 16, 0.45)';
            ctx.fillRect(x + 3, y + 4, 1, 1);
            ctx.fillRect(x + 4, y + 5, 1, 1);
            ctx.fillRect(x + 5, y + 6, 1, 1);
            ctx.fillRect(x + 6, y + 7, 1, 1);
        }
        // Small bone fragment — very rare, every ~31 tiles. Adds "this
        // canyon kills people" environmental storytelling.
        if (noise % 31 === 11) {
            ctx.fillStyle = '#e6d6a8';
            ctx.fillRect(x + 8, y + 8, 3, 1);
            ctx.fillRect(x + 8, y + 9, 1, 1);
            ctx.fillRect(x + 10, y + 9, 1, 1);
        }
    }

    _drawSaltGround(ctx, x, y, noise, variant) {
        const col = x / TILE, row = y / TILE;
        const top = variant === 0 ? '#dce8e8' : (variant === 1 ? '#c7e1e8' : '#d8dfda');
        const low = variant === 0 ? '#aabcc4' : (variant === 1 ? '#7fbbcf' : '#a7bbc1');
        ctx.fillStyle = top;
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware ledge shadow: full band only at terrain step edges;
        // interior tiles get a faint jittered sliver to prevent 16px striping.
        const selfTile = this.tileAt(col, row);
        if (this.tileAt(col, row + 1) !== selfTile) {
            this._drawOrganicLowerEdge(ctx, x, y, 11, 5, low, noise);
        }
        // Top shimmer: jittered + skipped on a third of tiles.
        if (noise % 6 === 3) {
            ctx.fillStyle = variant === 2 ? 'rgba(255, 214, 160, 0.28)' : 'rgba(215, 243, 255, 0.28)';
            ctx.fillRect(x + 2 + (noise % 7), y + 2 + ((noise >>> 4) % 6), 3 + ((noise >>> 8) % 5), 1);
        }
        // Salt sparkle scatter stays sparse enough to avoid exposing the tile
        // lattice while still selling the crystalline material.
        if (noise % 5 === 0) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
            ctx.fillRect(x + (noise % 9) + 1, y + ((noise >> 2) % 6) + 2, 3, 1);
        }
        // Occasional micro-crystal cluster — one in ~7 tiles. Adds visible
        // detail to the otherwise empty salt fields.
        if (noise % 7 === 3) {
            const cx = x + 2 + (noise % 11);
            const cy = y + 9 + ((noise >> 3) % 4);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(cx, cy, 1, 1);
            ctx.fillRect(cx + 1, cy - 1, 1, 1);
            ctx.fillRect(cx + 2, cy, 1, 1);
            ctx.fillStyle = 'rgba(200, 230, 255, 0.7)';
            ctx.fillRect(cx, cy + 1, 3, 1);
        }
        // Cracked-salt veining — diagonal hairline every ~11 tiles.
        if (noise % 11 === 5) {
            ctx.fillStyle = 'rgba(110, 140, 170, 0.32)';
            const v = noise % 4;
            ctx.fillRect(x + 2 + v, y + 5, 1, 1);
            ctx.fillRect(x + 3 + v, y + 6, 1, 1);
            ctx.fillRect(x + 4 + v, y + 7, 1, 1);
        }
    }

    _drawTropicsGround(ctx, x, y, noise, dark, time) {
        const col = x / TILE, row = y / TILE;
        ctx.fillStyle = dark ? '#3f9957' : '#4fb767';
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware ledge shadow: full band only at terrain step edges;
        // interior tiles get a faint jittered sliver to prevent 16px striping.
        const selfTile = this.tileAt(col, row);
        if (this.tileAt(col, row + 1) !== selfTile) {
            this._drawOrganicLowerEdge(ctx, x, y, 10, 6,
                dark ? '#2d7042' : '#2d7d49', noise);
        }
        if (noise % 5 === 0) {
            ctx.fillStyle = dark ? '#3e9657' : '#86e07b';
            ctx.fillRect(x + (noise % 11) + 1, y + ((noise >> 2) % 8) + 4, 1, 3);
        }
        if (noise % 23 === 0) {
            const glow = Math.sin(time * 2.8 + noise) * 0.5 + 0.5;
            ctx.fillStyle = `rgba(111, 255, 213, ${0.08 + glow * 0.14})`;
            ctx.fillRect(x + 4, y + 5, 5, 5);
        }
        // Tropical bloom — a small magenta or yellow flower on rare tiles.
        if (noise % 13 === 7) {
            ctx.fillStyle = noise & 1 ? '#ff6fc0' : '#ffe06f';
            ctx.fillRect(x + 7, y + 6, 1, 1);
            ctx.fillRect(x + 7, y + 7, 1, 1);
            ctx.fillStyle = '#3e9657';
            ctx.fillRect(x + 7, y + 8, 1, 1);
        }
        // Tiny ladybug-like dot — pure delight pixel, 1-in-29.
        if (noise % 29 === 11) {
            ctx.fillStyle = '#cc2030';
            ctx.fillRect(x + 12, y + 8, 1, 1);
            ctx.fillStyle = '#3d1414';
            ctx.fillRect(x + 13, y + 8, 1, 1);
        }
    }

    _drawDriftmerePath(ctx, x, y, noise, time) {
        const col = x / TILE, row = y / TILE;
        const shimmer = Math.sin(time * 1.9 + x * 0.03 + y * 0.02) * 0.5 + 0.5;
        ctx.fillStyle = '#8d7c63';
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware: strong rut shadow only where the path ends below;
        // interior tiles get scattered wear instead of a ruled stripe.
        if (this.tileAt(col, row + 1) !== 5) {
            this._drawOrganicLowerEdge(ctx, x, y, 13, 3, 'rgba(91, 76, 61, 0.52)', noise);
        }
        if (noise % 8 === 1) {
            this._drawShortTerrainGrain(ctx, x, y, noise, 'rgba(62, 51, 42, 0.22)', 4);
        }
        // Top highlight: jittered + skipped on a third of tiles (was a
        // full-width line on every tile -> horizontal banding on roads).
        if (noise % 8 === 3) {
            ctx.fillStyle = `rgba(212, 201, 170, ${0.12 + shimmer * 0.07})`;
            ctx.fillRect(x + 2 + (noise % 7), y + 2 + ((noise >>> 4) % 5), 3 + ((noise >>> 8) % 5), 1);
        }
        if (noise % 9 === 0) {
            ctx.fillStyle = `rgba(212, 201, 170, ${0.12 + shimmer * 0.07})`;
            ctx.fillRect(x + 4 + ((noise >>> 3) % 4), y + 7, 4 + ((noise >>> 7) % 4), 1);
        }
        // Grass creep: path tiles bordering grass get a few green pixels
        // along that edge so roads sit IN the meadow, not on top of it.
        const creep = (nx, ny, edge) => {
            const nt = this.tileAt(nx, ny);
            if (nt === 3 || nt === 4) {
                ctx.fillStyle = nt === 4 ? '#43745a' : '#5daa73';
                for (let i = 0; i < 4; i++) {
                    const j = (noise >> (i * 4)) & 15;
                    if (edge === 'e') ctx.fillRect(x + TILE - 1, y + (j % 14) + 1, 1, 2);
                    else if (edge === 'w') ctx.fillRect(x, y + ((j * 5) % 14) + 1, 1, 2);
                    else if (edge === 'n') ctx.fillRect(x + (j % 14) + 1, y, 2, 1);
                    else if (edge === 's') ctx.fillRect(x + ((j * 3) % 14) + 1, y + TILE - 1, 2, 1);
                }
            }
        };
        creep(col + 1, row, 'e');
        creep(col - 1, row, 'w');
        creep(col, row - 1, 'n');
        creep(col, row + 1, 's');
    }

    _drawDesertPath(ctx, x, y, noise) {
        const col = x / TILE, row = y / TILE;
        ctx.fillStyle = '#9f7c5b';
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware rut shadow: full band only where path ends below;
        // interior tiles get a faint jittered sliver to prevent 16px striping.
        if (this.tileAt(col, row + 1) !== 5) {
            this._drawOrganicLowerEdge(ctx, x, y, 9, 7, '#7a573d', noise);
        }
        // Top highlight: jittered + skipped on a third of tiles.
        if (noise % 3 !== 2) {
            ctx.fillStyle = '#c59a76';
            ctx.fillRect(x + 2 + (noise % 7), y + 2 + ((noise >>> 4) % 6), 3 + ((noise >>> 8) % 5), 1);
        }
        if (noise % 2 === 0) {
            ctx.fillStyle = '#c59a76';
            ctx.fillRect(x + (noise % 9) + 1, y + ((noise >> 2) % 7) + 2, 2, 1);
        }
    }

    _drawBurntGround(ctx, x, y, noise, dark, time) {
        const col = x / TILE, row = y / TILE;
        const ember = Math.sin(time * 2.6 + x * 0.05 + y * 0.04) * 0.5 + 0.5;
        ctx.fillStyle = dark ? '#6d2b1b' : '#8c3a22';
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware ledge shadow: full band only at terrain step edges;
        // interior tiles get a faint jittered sliver to prevent 16px striping.
        const selfTile = this.tileAt(col, row);
        if (this.tileAt(col, row + 1) !== selfTile) {
            this._drawOrganicLowerEdge(ctx, x, y, 10, 6,
                dark ? '#4c1b12' : '#5a2016', noise);
        }
        // Top ember-glow line: jittered + skipped on a third of tiles.
        if (noise % 3 !== 2) {
            ctx.fillStyle = dark ? '#b8482a' : '#ff7a4a';
            ctx.fillRect(x + 2 + (noise % 7), y + 2 + ((noise >>> 4) % 5), 3 + ((noise >>> 8) % 5), 1);
        }
        if (noise % 11 === 0) {
            ctx.fillStyle = `rgba(255, 120, 50, ${0.25 + ember * 0.35})`;
            ctx.fillRect(x + (noise % 10) + 2, y + ((noise >> 3) % 10) + 2, 2, 2);
        }
        if (noise % 7 === 0) {
            ctx.fillStyle = '#1d0906';
            ctx.fillRect(x + (noise % 12) + 1, y + ((noise >> 4) % 10) + 4, 1, 1);
        }
    }

    _drawBurntPath(ctx, x, y, noise) {
        const col = x / TILE, row = y / TILE;
        ctx.fillStyle = '#5a2a1c';
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware rut shadow: full band only where path ends below;
        // interior tiles get a faint jittered sliver to prevent 16px striping.
        if (this.tileAt(col, row + 1) !== 5) {
            this._drawOrganicLowerEdge(ctx, x, y, 10, 6, '#3a1a10', noise);
        }
        // Top highlight: jittered + skipped on a third of tiles.
        if (noise % 3 !== 2) {
            ctx.fillStyle = '#c25538';
            ctx.fillRect(x + 2 + (noise % 7), y + 2 + ((noise >>> 4) % 5), 3 + ((noise >>> 8) % 5), 1);
        }
        if (noise % 3 === 0) {
            ctx.fillStyle = '#ffaa6a';
            ctx.fillRect(x + (noise % 9) + 1, y + ((noise >> 2) % 6) + 4, 1, 1);
        }
    }

    _drawSteppeGround(ctx, x, y, noise, dark) {
        const col = x / TILE, row = y / TILE;
        ctx.fillStyle = dark ? '#8d8053' : '#a69864';
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware ledge shadow: full band only at terrain step edges;
        // interior tiles get a faint jittered sliver to prevent 16px striping.
        const selfTile = this.tileAt(col, row);
        if (this.tileAt(col, row + 1) !== selfTile) {
            this._drawOrganicLowerEdge(ctx, x, y, 10, 6,
                dark ? '#6f6644' : '#7e734a', noise);
        }
        // sparse scrub grass
        if (noise % 4 === 0) {
            ctx.fillStyle = dark ? '#5a6230' : '#7a8a3a';
            ctx.fillRect(x + (noise % 10) + 2, y + ((noise >> 3) % 9) + 3, 1, 2);
        }
        if (noise % 9 === 0) {
            ctx.fillStyle = '#c9b87a';
            ctx.fillRect(x + (noise % 11) + 1, y + ((noise >> 4) % 9) + 2, 2, 1);
        }
    }

    _drawSteppePath(ctx, x, y, noise) {
        const col = x / TILE, row = y / TILE;
        ctx.fillStyle = '#8a7748';
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware rut shadow: full band only where path ends below;
        // interior tiles get a faint jittered sliver to prevent 16px striping.
        if (this.tileAt(col, row + 1) !== 5) {
            this._drawOrganicLowerEdge(ctx, x, y, 10, 6, '#5e4f30', noise);
        }
        // Top highlight: jittered + skipped on a third of tiles.
        if (noise % 3 !== 2) {
            ctx.fillStyle = '#b9a668';
            ctx.fillRect(x + 2 + (noise % 7), y + 2 + ((noise >>> 4) % 5), 3 + ((noise >>> 8) % 5), 1);
        }
        if (noise % 2 === 0) {
            ctx.fillStyle = '#d8c784';
            ctx.fillRect(x + (noise % 9) + 1, y + ((noise >> 2) % 7) + 2, 2, 1);
        }
    }

    _drawCanyonPath(ctx, x, y, noise) {
        const col = x / TILE, row = y / TILE;
        ctx.fillStyle = '#cb7a51';
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware rut shadow: full band only where path ends below;
        // interior tiles get a faint jittered sliver to prevent 16px striping.
        if (this.tileAt(col, row + 1) !== 5) {
            this._drawOrganicLowerEdge(ctx, x, y, 10, 6, '#8d4e34', noise);
        }
        // Top highlight: jittered + skipped on a third of tiles.
        if (noise % 3 !== 2) {
            ctx.fillStyle = '#f7b879';
            ctx.fillRect(x + 2 + (noise % 7), y + 2 + ((noise >>> 4) % 5), 3 + ((noise >>> 8) % 5), 1);
        }
    }

    _drawSaltPath(ctx, x, y, noise, time) {
        const col = x / TILE, row = y / TILE;
        const pulse = Math.sin(time * 2.2 + x * 0.05 + y * 0.03) * 0.5 + 0.5;
        ctx.fillStyle = '#d8e8e9';
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware rut shadow: full band only where path ends below;
        // interior tiles get a faint jittered sliver to prevent 16px striping.
        if (this.tileAt(col, row + 1) !== 5) {
            this._drawOrganicLowerEdge(ctx, x, y, 11, 5, '#8fbfce', noise);
        }
        // Top shimmer highlight: jittered + skipped on a third of tiles.
        if (noise % 3 !== 2) {
            ctx.fillStyle = `rgba(255, 255, 255, ${0.2 + pulse * 0.24})`;
            ctx.fillRect(x + 2 + (noise % 7), y + 2 + ((noise >>> 4) % 5), 3 + ((noise >>> 8) % 5), 1);
        }
        if (noise % 3 === 0) {
            ctx.fillStyle = `rgba(255, 255, 255, ${0.2 + pulse * 0.24})`;
            ctx.fillRect(x + 3 + ((noise >>> 3) % 5), y + 7, 3 + ((noise >>> 7) % 5), 1);
        }
    }

    _drawTropicsPath(ctx, x, y, noise) {
        const col = x / TILE;
        const row = y / TILE;
        ctx.fillStyle = '#789b70';
        ctx.fillRect(x, y, TILE, TILE);
        if (this.tileAt(col, row + 1) !== 5) {
            this._drawOrganicLowerEdge(ctx, x, y, 10, 6, '#536c54', noise);
        }
        if (noise % 3 !== 2) {
            this._drawShortTerrainGrain(ctx, x, y, noise, '#a5c29f', 2);
        }
    }

    _drawLilyPadTile(ctx, x, y, noise, time) {
        const bob = Math.sin(time * 3 + noise * 0.2) * 0.5 + 0.5;
        const col = x / TILE;
        const row = y / TILE;
        // Walkable lagoon routes are irregular leaf clusters over real water.
        // Four silhouettes, a world-space meander and occasional twin leaves
        // remove the old one-large-square-per-cell cadence while preserving a
        // strong readable green route through the lagoon.
        this._drawLagoonWater(ctx, x, y, row, col, time, true);
        const variant = noise % 4;
        const horizontal = this.tileAt(col - 1, row) === 5 || this.tileAt(col + 1, row) === 5;
        const vertical = this.tileAt(col, row - 1) === 5 || this.tileAt(col, row + 1) === 5;
        const meanderX = horizontal && !vertical ? 0 : ((noise >>> 5) % 3) - 1;
        const meanderY = vertical && !horizontal ? 0 : ((noise >>> 8) % 3) - 1;

        // A submerged seaglass footing runs through the centre of every
        // traversable route cell. Connections reach the appropriate cell
        // edges, so actors always stand on an unmistakable continuous path
        // even when the decorative leaf above meanders toward one side.
        ctx.fillStyle = 'rgba(4, 61, 61, 0.70)';
        if (horizontal) ctx.fillRect(x, y + 6, TILE, 6);
        if (vertical) ctx.fillRect(x + 5, y, 6, TILE);
        ctx.fillRect(x + 3, y + 4, 10, 9);
        ctx.fillRect(x + 2, y + 6, 12, 5);
        ctx.fillStyle = '#347d66';
        if (horizontal) ctx.fillRect(x, y + 7, TILE, 3);
        if (vertical) ctx.fillRect(x + 6, y, 3, TILE);
        ctx.fillRect(x + 4, y + 5, 8, 7);
        ctx.fillRect(x + 3, y + 7, 10, 3);
        ctx.fillStyle = '#6ab58a';
        if (horizontal) ctx.fillRect(x + ((noise >>> 4) & 3), y + 7, 6, 1);
        if (vertical) ctx.fillRect(x + 6, y + ((noise >>> 7) & 3), 1, 6);
        ctx.fillRect(x + 5, y + 5, 4, 1);

        const drawLeaf = (centerX, centerY, width, height, light = false, notchSide = 1) => {
            const leafX = Math.round(centerX - width / 2);
            const leafY = Math.round(centerY - height / 2);
            const innerW = Math.max(3, width - 4);
            ctx.fillStyle = 'rgba(3, 42, 46, 0.68)';
            ctx.fillRect(leafX + 2, leafY + 2, innerW, height);
            ctx.fillRect(leafX + 1, leafY + 4, width - 2, Math.max(2, height - 4));
            ctx.fillStyle = light ? '#286f4d' : '#1d6848';
            ctx.fillRect(leafX + 2, leafY, innerW, height);
            ctx.fillRect(leafX, leafY + 2, width, Math.max(2, height - 4));
            ctx.fillRect(leafX + 1, leafY + 1, width - 2, Math.max(2, height - 2));
            ctx.fillStyle = light ? '#50be69' : '#39a85d';
            ctx.fillRect(leafX + 3, leafY + 1, Math.max(2, width - 6), Math.max(2, height - 3));
            ctx.fillRect(leafX + 2, leafY + 3, Math.max(2, width - 4), Math.max(1, height - 5));
            ctx.fillStyle = '#78d873';
            ctx.fillRect(leafX + 3, leafY + 2, Math.max(2, Math.floor(width / 3)), 1);
            const notchX = notchSide > 0 ? leafX + width - 3 : leafX;
            ctx.fillStyle = '#18a7af';
            ctx.fillRect(notchX, leafY, 3, 2);
            ctx.fillRect(notchX + (notchSide > 0 ? 1 : 0), leafY + 2, 2, 1);
            ctx.fillStyle = 'rgba(213, 255, 231, 0.36)';
            ctx.fillRect(leafX + 3, leafY + 1, 2, 1);
        };

        if (variant === 0) {
            drawLeaf(x + 8 + meanderX, y + 8 + meanderY, 13, 10, false, 1);
        } else if (variant === 1) {
            drawLeaf(x + 5 + meanderX, y + 6 + meanderY, 8, 7, true, -1);
            drawLeaf(x + 11 + meanderX, y + 11 + meanderY, 9, 7, false, 1);
        } else if (variant === 2) {
            drawLeaf(x + 7 + meanderX, y + 8 + meanderY, 10, 12, false, -1);
            ctx.fillStyle = `rgba(199, 255, 238, ${0.10 + bob * 0.08})`;
            ctx.fillRect(x + 11, y + 3, 3, 1);
        } else {
            drawLeaf(x + 8 + meanderX, y + 8 + meanderY, 14, 8, true, 1);
            ctx.fillStyle = '#1c5a44';
            ctx.fillRect(x + 2, y + 12 + meanderY, 8, 1);
        }
        if (noise % 7 === 1) {
            ctx.fillStyle = '#e86a8d';
            ctx.fillRect(x + 6 + meanderX, y + 2 + meanderY, 3, 2);
            ctx.fillStyle = '#ffe5f7';
            ctx.fillRect(x + 7 + meanderX, y + 2 + meanderY, 1, 1);
        }
    }

    _drawBiomeRock(ctx, x, y, noise, biomeKey) {
        if (biomeKey === 'canyon') {
            ctx.fillStyle = '#5d2e38';
            ctx.fillRect(x + 2, y + 4, 12, 10);
            ctx.fillStyle = '#b05b3f';
            ctx.fillRect(x + 3, y + 5, 10, 7);
            ctx.fillStyle = '#ffb073';
            ctx.fillRect(x + 6, y + 6, 4, 3);
        } else if (biomeKey === 'salt') {
            ctx.fillStyle = '#ccd6e5';
            ctx.fillRect(x + 2, y + 4, 12, 10);
            ctx.fillStyle = '#f7fbff';
            ctx.fillRect(x + 3, y + 5, 10, 7);
            ctx.fillStyle = '#8fbfe8';
            ctx.fillRect(x + 6, y + 6, 4, 3);
        } else if (biomeKey === 'tropics') {
            ctx.fillStyle = '#466554';
            ctx.fillRect(x + 2, y + 4, 12, 10);
            ctx.fillStyle = '#7f9381';
            ctx.fillRect(x + 3, y + 5, 10, 7);
            ctx.fillStyle = '#9edc74';
            ctx.fillRect(x + 4, y + 4, 3, 1);
        } else if (biomeKey === 'driftmere') {
            ctx.fillStyle = '#3b5960';
            ctx.fillRect(x + 2, y + 4, 12, 10);
            ctx.fillStyle = '#6c8790';
            ctx.fillRect(x + 3, y + 5, 10, 7);
            ctx.fillStyle = '#8fd59c';
            ctx.fillRect(x + 5, y + 4, 4, 1);
        } else if (biomeKey === 'burnt') {
            ctx.fillStyle = '#3a1a14';
            ctx.fillRect(x + 2, y + 4, 12, 10);
            ctx.fillStyle = '#6a2f22';
            ctx.fillRect(x + 3, y + 5, 10, 7);
            ctx.fillStyle = '#ff7a4a';
            ctx.fillRect(x + 6, y + 6, 4, 3);
        } else if (biomeKey === 'steppe') {
            ctx.fillStyle = '#3e3a2a';
            ctx.fillRect(x + 2, y + 4, 12, 10);
            ctx.fillStyle = '#6a6245';
            ctx.fillRect(x + 3, y + 5, 10, 7);
            ctx.fillStyle = '#b9a86a';
            ctx.fillRect(x + 6, y + 6, 4, 3);
        } else if (biomeKey === 'ruins') {
            // Edge-aware cathedral masonry. Consecutive perimeter cells share
            // a three-tile bay treatment, so the wall reads as joined arches,
            // recessed panels and broken buttresses rather than one stamped
            // 16px block repeated around every room.
            const col = x / TILE;
            const row = y / TILE;
            const opensIntoRoom = (testCol, testRow) => (
                testCol >= 0 && testRow >= 0 && testCol < this.cols && testRow < this.rows
                && this.tileAt(testCol, testRow) !== 7
            );
            const northOpen = opensIntoRoom(col, row - 1);
            const eastOpen = opensIntoRoom(col + 1, row);
            const southOpen = opensIntoRoom(col, row + 1);
            const westOpen = opensIntoRoom(col - 1, row);
            const horizontalFace = northOpen || southOpen;
            const verticalFace = eastOpen || westOpen;

            ctx.fillStyle = '#091920';
            ctx.fillRect(x, y, TILE, TILE);

            if (!horizontalFace && !verticalFace) {
                // Wall mass behind the visible perimeter stays quiet. Broad
                // two-cell courses prevent it becoming a field of tiny bricks.
                if (((Math.floor(col / 2) + Math.floor(row / 2)) & 3) === 0) {
                    ctx.fillStyle = '#10252d';
                    ctx.fillRect(x + 1, y + 3, TILE - 2, 9);
                    ctx.fillStyle = '#18333d';
                    ctx.fillRect(x + 3, y + 4, 8, 1);
                }
            } else {
                const axis = horizontalFace ? col : row;
                const bayOffset = ((axis % 3) + 3) % 3;
                const bay = Math.floor(axis / 3);
                const variant = ((bay % 4) + 4) % 4;

                ctx.fillStyle = '#203b45';
                ctx.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);

                if (variant === 0) {
                    // Three-cell arch bay: piers on the outer cells, a dark
                    // drowned opening in the centre, and one continuous crown.
                    ctx.fillStyle = '#416976';
                    ctx.fillRect(x + 1, y + 2, TILE - 2, 3);
                    if (bayOffset === 1) {
                        ctx.fillStyle = '#0a2028';
                        ctx.fillRect(x + 3, y + 6, 10, 9);
                        ctx.fillStyle = '#315763';
                        ctx.fillRect(x + 3, y + 6, 2, 9);
                        ctx.fillRect(x + 11, y + 6, 2, 9);
                    } else {
                        const pierX = bayOffset === 0 ? x + 10 : x + 2;
                        ctx.fillStyle = '#527d89';
                        ctx.fillRect(pierX, y + 4, 4, 12);
                        ctx.fillStyle = '#76b5bd';
                        ctx.fillRect(pierX + 1, y + 5, 1, 8);
                    }
                } else if (variant === 1) {
                    // Eroded choir wall: missing courses expose ink-dark gaps.
                    ctx.fillStyle = '#355c68';
                    ctx.fillRect(x + 2, y + 3, 11 - bayOffset * 2, 3);
                    ctx.fillRect(x + 4 + bayOffset, y + 8, 10 - bayOffset, 3);
                    ctx.fillRect(x + 1, y + 13, 7 + bayOffset * 2, 2);
                    ctx.fillStyle = '#78c3c9';
                    ctx.fillRect(x + 3 + bayOffset * 3, y + 4, 2, 1);
                } else if (variant === 2) {
                    // Dressed vault course with a buttress only at each bay's
                    // leading edge; intermediate cells share long, calm bands.
                    ctx.fillStyle = '#345966';
                    ctx.fillRect(x + 1, y + 3, TILE - 2, 4);
                    ctx.fillStyle = '#4c7b87';
                    ctx.fillRect(x + 1, y + 4, TILE - 2, 1);
                    ctx.fillStyle = '#19313a';
                    ctx.fillRect(x + 2, y + 10, TILE - 4, 4);
                    if (bayOffset === 0) {
                        ctx.fillStyle = '#5a8d97';
                        ctx.fillRect(x + 1, y + 2, 4, 14);
                    }
                } else {
                    // Recessed memorial panels alternate shallow niches and
                    // tide-worn stone, grouping the south hall into chapels.
                    ctx.fillStyle = '#2b505c';
                    ctx.fillRect(x + 2, y + 2, 12, 12);
                    ctx.fillStyle = bayOffset === 1 ? '#102b34' : '#3c6873';
                    ctx.fillRect(x + 4, y + 5, 8, 7);
                    ctx.fillStyle = '#6097a0';
                    ctx.fillRect(x + 5, y + 4, 6, 1);
                }

                // Side-facing returns and corners get narrow quoins instead of
                // another full wall module, clarifying each alcove silhouette.
                if (verticalFace) {
                    ctx.fillStyle = '#4b7883';
                    if (eastOpen) ctx.fillRect(x + 12, y + 2, 3, TILE - 3);
                    if (westOpen) ctx.fillRect(x + 1, y + 2, 3, TILE - 3);
                }
                if (southOpen) {
                    ctx.fillStyle = '#0b1e25';
                    ctx.fillRect(x + 1, y + 14, TILE - 2, 2);
                } else if (northOpen) {
                    ctx.fillStyle = '#6a9ca5';
                    ctx.fillRect(x + 2, y + 1, TILE - 4, 1);
                }

                if (noise % 7 === 0) {
                    ctx.fillStyle = '#77d7df';
                    ctx.fillRect(x + 5 + (noise % 5), y + 7, 2, 1);
                }
            }
        } else {
            ctx.fillStyle = '#5b4b40';
            ctx.fillRect(x + 2, y + 4, 12, 10);
            ctx.fillStyle = '#8b7055';
            ctx.fillRect(x + 3, y + 5, 10, 7);
            ctx.fillStyle = '#d2b186';
            ctx.fillRect(x + 6, y + 6, 4, 3);
        }
        if (noise % 4 === 0 && biomeKey !== 'ruins') {
            ctx.fillStyle = biomeKey === 'tropics'
                ? '#87cf78'
                : biomeKey === 'driftmere'
                    ? '#c2fff1'
                    : '#ffffff33';
            ctx.fillRect(x + 4, y + 4, 3, 1);
        }
    }

    // ----- Submerged Ruins biome tiles ------------------------------------
    // Deep teal cathedral floor + glowing aether lit-path + ink-dark
    // water pools. All drawn at native res so the dungeon reads crisp.
    _drawRuinsGround(ctx, x, y, noise, raised, time) {
        const col = x / TILE, row = y / TILE;
        const palette = row < 14
            ? { floor: '#142b34', raised: '#1d3b45', seam: '#315965', inlay: '#65b8bd' }
            : row < 25
                ? { floor: '#153039', raised: '#20414a', seam: '#376671', inlay: '#78cdd0' }
                : row < 38
                    ? { floor: '#10262f', raised: '#19343e', seam: '#294d59', inlay: '#4fa5ae' }
                    : row < 50
                        ? { floor: '#132a31', raised: '#1d3940', seam: '#356069', inlay: '#73c8c4' }
                        : { floor: '#0e222a', raised: '#183139', seam: '#294d56', inlay: '#5aaeb3' };
        ctx.fillStyle = raised ? palette.raised : palette.floor;
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware ledge shadow: full band only at terrain step edges;
        // interior tiles get a faint jittered sliver to prevent 16px striping.
        const selfTile = this.tileAt(col, row);
        if (this.tileAt(col, row + 1) !== selfTile) {
            this._drawOrganicLowerEdge(ctx, x, y, 11, 5,
                raised ? '#254652' : '#1e3a45', noise);
        }
        // Inlay seam top: jittered + skipped on a third of tiles.
        if (noise % 3 !== 2) {
            ctx.fillStyle = palette.seam;
            ctx.fillRect(x + 2 + (noise % 7), y + 2 + ((noise >>> 4) % 5), 3 + ((noise >>> 8) % 5), 1);
        }
        // Raised courses receive an L-shaped metal inlay. Together, adjacent
        // tile-4 runs read as authored floor borders rather than random noise.
        if (raised) {
            ctx.fillStyle = palette.inlay;
            const flip = (noise & 1) === 0;
            ctx.fillRect(x + (flip ? 2 : 11), y + 3, 3, 1);
            ctx.fillRect(x + (flip ? 2 : 13), y + 3, 1, 4);
        }
        if (noise % 4 === 0) {
            // Cyan moss flecks
            ctx.fillStyle = `rgba(127, 229, 255, ${raised ? 0.32 : 0.22})`;
            ctx.fillRect(x + (noise % 10) + 2, y + ((noise >> 3) % 8) + 5, 1, 1);
        }
        if (noise % 13 === 0) {
            // Tiny pulse of aether echoing in the floor
            const pulse = Math.sin(time * 2.4 + noise * 0.3) * 0.5 + 0.5;
            ctx.fillStyle = `rgba(127, 229, 255, ${0.06 + pulse * 0.10})`;
            ctx.fillRect(x + 3, y + 5, TILE - 6, 3);
        }
    }

    _drawRuinsPath(ctx, x, y, noise, time) {
        // Aether circuit — edge-aware cyan inlay over wet stone. Connections
        // now follow the authored circuit through straights, bends and forks;
        // the previous horizontal stripe in every path tile read as a ladder.
        const col = x / TILE;
        const row = y / TILE;
        const connects = (testCol, testRow) => this.tileAt(testCol, testRow) === 5;
        const north = connects(col, row - 1);
        const east = connects(col + 1, row);
        const south = connects(col, row + 1);
        const west = connects(col - 1, row);
        const pulse = Math.sin(time * 3.2 + x * 0.04 + y * 0.05) * 0.5 + 0.5;
        ctx.fillStyle = '#0e2129';
        ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = '#1e3f4b';
        ctx.fillRect(x, y + 11, TILE, 5);

        const glow = `rgba(127, 229, 255, ${0.55 + pulse * 0.35})`;
        const core = `rgba(220, 250, 255, ${0.25 + pulse * 0.45})`;
        ctx.fillStyle = glow;
        if (west) ctx.fillRect(x, y + 7, 8, 2);
        if (east) ctx.fillRect(x + 8, y + 7, 8, 2);
        if (north) ctx.fillRect(x + 7, y, 2, 8);
        if (south) ctx.fillRect(x + 7, y + 8, 2, 8);
        if (!north && !east && !south && !west) ctx.fillRect(x + 4, y + 7, 8, 2);

        ctx.fillStyle = core;
        if (west) ctx.fillRect(x, y + 7, 8, 1);
        if (east) ctx.fillRect(x + 8, y + 7, 8, 1);
        if (north) ctx.fillRect(x + 7, y, 1, 8);
        if (south) ctx.fillRect(x + 7, y + 8, 1, 8);

        // A compact knot hides joins and gives intersections a rune-like hub.
        ctx.fillStyle = `rgba(127, 229, 255, ${0.55 + pulse * 0.35})`;
        ctx.fillRect(x + 6, y + 6, 4, 4);
        ctx.fillStyle = core;
        ctx.fillRect(x + 7, y + 7, 2, 2);
        if (noise % 3 === 0) {
            ctx.fillStyle = `rgba(127, 229, 255, ${0.35 + pulse * 0.3})`;
            ctx.fillRect(x + 6, y + 3, 1, 2);
            ctx.fillRect(x + 9, y + 11, 1, 2);
        }
    }

    _drawRuinsWater(ctx, x, y, row, col, time, shallow) {
        // Ink-black still pool with a thin teal shimmer band — feels
        // like depth without the obvious "ocean" cue.
        const wave = Math.sin(time * 1.6 + col * 0.5 + row * 0.4) * 0.5 + 0.5;
        const n = this._hash(col, row);
        ctx.fillStyle = shallow ? '#0d2c34' : '#04121a';
        ctx.fillRect(x, y, TILE, TILE);
        if (n % 3 === 0) {
            ctx.fillStyle = `rgba(56, 178, 200, ${0.10 + wave * 0.16})`;
            ctx.fillRect(x + 2 + ((n >>> 6) % 7), y + 4 + ((n >>> 10) % 7), 3 + (n % 4), 1);
        }
        if (n % 3 === 0) {
            const drift = Math.floor(time * 3 + n) % 5;
            ctx.fillStyle = `rgba(190, 248, 255, ${(0.05 + wave * 0.08).toFixed(3)})`;
            ctx.fillRect(x + 2 + drift, y + 3, 2, 1);
            ctx.fillRect(x + 10 - drift, y + 12, 3, 1);
        }
        if (this.assets.sunkenWaterFlowStrip) {
            const colsCount = this.assets.sunkenWaterFlowStrip.cols || 4;
            const frameCol = Math.floor(time * 2.8 + col * 0.14 + row * 0.22) % colsCount;
            this.assets.sunkenWaterFlowStrip.drawFrame(ctx, frameCol, 0, x, y, { alpha: 0.32 });
        }
    }

    _drawRuinsPillar(ctx, x, y, time) {
        // Carved-pillar tile (tile 8) — a tall column with a small
        // aether sigil at its crown.
        const pulse = Math.sin(time * 2.1 + x * 0.02) * 0.5 + 0.5;
        ctx.fillStyle = '#0c1b22';
        ctx.fillRect(x + 2, y + 2, 12, 14);
        ctx.fillStyle = '#1f3d49';
        ctx.fillRect(x + 3, y + 3, 10, 13);
        ctx.fillStyle = '#3d6b7c';
        ctx.fillRect(x + 4, y + 4, 8, 12);
        ctx.fillStyle = '#558ea1';
        ctx.fillRect(x + 5, y + 5, 6, 2);
        ctx.fillStyle = `rgba(127, 229, 255, ${0.45 + pulse * 0.4})`;
        ctx.fillRect(x + 7, y + 6, 2, 2);
        ctx.fillStyle = '#091418';
        ctx.fillRect(x + 5, y + 14, 6, 1);
    }

    _drawRuinsGlow(ctx, x, y, noise, time) {
        // Ambient aether motes drifting in the dungeon air.
        const pulse = Math.sin(time * 2.6 + noise * 0.4) * 0.5 + 0.5;
        ctx.fillStyle = `rgba(127, 229, 255, ${0.10 + pulse * 0.18})`;
        ctx.fillRect(x + 6, y + 5, 3, 3);
        ctx.fillStyle = `rgba(220, 250, 255, ${0.06 + pulse * 0.14})`;
        ctx.fillRect(x + 8, y + 7, 1, 1);
    }

    _drawSaltCrystal(ctx, x, y, time) {
        const glow = Math.sin(time * 3.6 + x * 0.05 + y * 0.03) * 0.5 + 0.5;
        ctx.fillStyle = '#edf7ff';
        ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = '#c2d8ef';
        ctx.fillRect(x + 5, y + 2, 2, 11);
        ctx.fillRect(x + 8, y + 4, 2, 9);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + 6, y + 3, 1, 8);
        ctx.fillRect(x + 9, y + 5, 1, 6);
        ctx.fillStyle = `rgba(191, 241, 255, ${0.12 + glow * 0.14})`;
        ctx.fillRect(x - 3, y - 3, TILE + 6, TILE + 6);
    }

    _drawFoam(ctx, x, y, row, col, time, biomeKey) {
        const pulse = Math.sin(time * 2 + row + col) * 0.5 + 0.5;
        const wet = biomeKey === 'driftmere'
            ? 'rgba(27, 72, 60, 0.34)'
            : biomeKey === 'tropics'
                ? 'rgba(13, 101, 84, 0.32)'
                : 'rgba(35, 66, 83, 0.30)';
        const foam = biomeKey === 'tropics'
            ? `rgba(180, 255, 244, ${0.16 + pulse * 0.1})`
            : biomeKey === 'driftmere'
                ? `rgba(196, 255, 240, ${0.14 + pulse * 0.1})`
                : `rgba(240, 248, 255, ${0.16 + pulse * 0.1})`;
        const bank = biomeKey === 'driftmere'
            ? 'rgba(30, 75, 54, 0.68)'
            : biomeKey === 'tropics'
                ? 'rgba(19, 88, 55, 0.66)'
                : biomeKey === 'salt'
                    ? 'rgba(82, 132, 148, 0.60)'
                    : biomeKey === 'burnt' || biomeKey === 'canyon'
                        ? 'rgba(74, 34, 34, 0.66)'
                        : 'rgba(92, 71, 47, 0.58)';

        const sides = [
            { side: 'north', col, row: row - 1, seamX: x, seamY: y },
            { side: 'east', col: col + 1, row, seamX: x + TILE, seamY: y },
            { side: 'south', col, row: row + 1, seamX: x, seamY: y + TILE },
            { side: 'west', col: col - 1, row, seamX: x, seamY: y },
        ];
        const touchingWater = {};
        for (const side of sides) {
            const waterTile = this.tileAt(side.col, side.row);
            touchingWater[side.side] = waterTile <= 1;
            if (waterTile > 1) continue;
            const waterBiome = this.getBiomeKeyAt(side.col, side.row);
            const water = this._waterBaseColor(
                waterBiome, waterTile === 1, side.col, side.row,
            );
            this._drawShoreProfile(
                ctx, side.seamX, side.seamY, side.side,
                water, bank, wet, foam,
            );
            this._drawCoastShelfAccent(
                ctx, side.seamX, side.seamY, side.side,
                col, row, biomeKey,
            );
        }

        // Diagonal-only water used to expose the raw square corner. A tiny
        // inlet rounds that contact while leaving the logical land tile and
        // its walkability completely untouched.
        const diagonalCorners = [
            { col: col - 1, row: row - 1, sideA: touchingWater.north, sideB: touchingWater.west, sx: 0, sy: 0, dx: 1, dy: 1 },
            { col: col + 1, row: row - 1, sideA: touchingWater.north, sideB: touchingWater.east, sx: TILE - 1, sy: 0, dx: -1, dy: 1 },
            { col: col + 1, row: row + 1, sideA: touchingWater.south, sideB: touchingWater.east, sx: TILE - 1, sy: TILE - 1, dx: -1, dy: -1 },
            { col: col - 1, row: row + 1, sideA: touchingWater.south, sideB: touchingWater.west, sx: 0, sy: TILE - 1, dx: 1, dy: -1 },
        ];
        for (const corner of diagonalCorners) {
            const diagonalTile = this.tileAt(corner.col, corner.row);
            if (diagonalTile > 1) continue;
            const diagonalBiome = this.getBiomeKeyAt(corner.col, corner.row);
            const water = this._waterBaseColor(
                diagonalBiome, diagonalTile === 1, corner.col, corner.row,
            );
            const cardinalCount = Number(corner.sideA) + Number(corner.sideB);
            // With exactly one cardinal contact, the diagonal water belongs
            // to the already contoured straight shore profile. Adding another
            // corner wedge there repeats two triangular teeth per tile. True
            // stair turns are the diagonal-only and enclosed-cove cases.
            if (cardinalCount === 1) continue;
            const depth = cardinalCount === 2 ? 5 : 6;
            ctx.fillStyle = water;
            for (let stepX = 0; stepX < depth; stepX++) {
                for (let stepY = 0; stepY < depth - stepX; stepY++) {
                    ctx.fillRect(
                        x + corner.sx + corner.dx * stepX,
                        y + corner.sy + corner.dy * stepY,
                        1, 1,
                    );
                }
            }
            ctx.fillStyle = foam;
            ctx.fillRect(
                x + corner.sx + corner.dx * (depth - 1),
                y + corner.sy,
                1, 1,
            );
        }
    }

    _drawShoreProfile(ctx, seamX, seamY, side, water, bank, wet, foam) {
        const vertical = side === 'east' || side === 'west';
        const positive = side === 'north' || side === 'west';
        const alongOrigin = vertical ? seamY : seamX;
        const normal = Math.floor((vertical ? seamX : seamY) / TILE);
        const sideSalt = { north: 181, east: 359, south: 547, west: 733 }[side];
        ctx.save();
        for (let along = 0; along < TILE; along++) {
            const worldAlong = alongOrigin + along;
            const depth = this._smoothShoreDepth(worldAlong, normal, sideSalt);
            const px = vertical ? seamX + (positive ? 0 : -depth) : seamX + along;
            const py = vertical ? seamY + along : seamY + (positive ? 0 : -depth);
            ctx.fillStyle = water;
            ctx.fillRect(px, py, vertical ? depth : 1, vertical ? 1 : depth);

            // Two narrow land-side tones create an undercut bank and a wet
            // margin. Both follow the same continuous profile as the water,
            // so neither can resolve into a rectangular tile outline.
            ctx.fillStyle = bank;
            if (vertical) {
                const bankX = seamX + (positive ? depth : -depth - 1);
                ctx.fillRect(bankX, seamY + along, 1, 1);
            } else {
                const bankY = seamY + (positive ? depth : -depth - 1);
                ctx.fillRect(seamX + along, bankY, 1, 1);
            }
            ctx.fillStyle = wet;
            if (vertical) {
                const wetX = seamX + (positive ? depth + 1 : -depth - 2);
                ctx.fillRect(wetX, seamY + along, 1, 1);
            } else {
                const wetY = seamY + (positive ? depth + 1 : -depth - 2);
                ctx.fillRect(seamX + along, wetY, 1, 1);
            }

            // Broken 3 px foam phrases are anchored in world space. Adjacent
            // tiles therefore share one lace line instead of each presenting
            // a separate four-sided border.
            const foamField = (
                this._boundaryNoise1D(worldAlong, normal, sideSalt + 101, 23) * 0.68
                + this._boundaryNoise1D(worldAlong, normal, sideSalt + 307, 11) * 0.32
            );
            const pinhole = this._hash(worldAlong + sideSalt, normal * 43 + sideSalt) % 17;
            if (foamField > -0.18 && pinhole !== 0) {
                ctx.fillStyle = foam;
                if (vertical) {
                    const fx = seamX + (positive ? Math.max(0, depth - 1) : -depth);
                    ctx.fillRect(fx, seamY + along, 1, 1);
                } else {
                    const fy = seamY + (positive ? Math.max(0, depth - 1) : -depth);
                    ctx.fillRect(seamX + along, fy, 1, 1);
                }
            }
        }
        ctx.restore();
    }

    _drawCoastShelfAccent(ctx, seamX, seamY, side, col, row, biomeKey) {
        const vertical = side === 'east' || side === 'west';
        const positive = side === 'north' || side === 'west';
        const alongOrigin = vertical ? seamY : seamX;
        const normal = Math.floor((vertical ? seamX : seamY) / TILE);
        const sideSalt = { north: 2711, east: 2879, south: 3019, west: 3203 }[side];
        const face = {
            driftmere: ['rgba(27, 66, 50, 0.72)', 'rgba(103, 174, 107, 0.45)'],
            desert: ['rgba(108, 77, 44, 0.68)', 'rgba(235, 203, 136, 0.44)'],
            canyon: ['rgba(67, 27, 32, 0.76)', 'rgba(216, 112, 67, 0.46)'],
            salt: ['rgba(75, 104, 116, 0.65)', 'rgba(232, 249, 246, 0.48)'],
            tropics: ['rgba(11, 66, 47, 0.73)', 'rgba(100, 190, 101, 0.46)'],
            burnt: ['rgba(28, 7, 8, 0.80)', 'rgba(174, 58, 31, 0.44)'],
            steppe: ['rgba(72, 65, 42, 0.70)', 'rgba(192, 176, 103, 0.42)'],
            ruins: ['rgba(4, 22, 28, 0.82)', 'rgba(79, 146, 154, 0.48)'],
        }[biomeKey] || ['rgba(69, 55, 39, 0.68)', 'rgba(194, 165, 108, 0.42)'];
        ctx.save();
        for (let along = 0; along < TILE; along++) {
            const worldAlong = alongOrigin + along;
            const depth = this._smoothShoreDepth(worldAlong, normal, {
                north: 181, east: 359, south: 547, west: 733,
            }[side]);
            const phrase = this._terrainValueNoise2D(
                vertical ? normal * TILE : worldAlong,
                vertical ? worldAlong : normal * TILE,
                sideSalt,
                29,
            );

            // South/east-facing cuts carry a two-pixel dark wall face, with a
            // broken upper-left cap. This creates genuine projection depth at
            // coves instead of relying on foam alone.
            if ((side === 'south' || side === 'east') && phrase > -0.48) {
                ctx.fillStyle = face[0];
                if (vertical) {
                    const faceX = seamX - depth + 1;
                    ctx.fillRect(faceX, seamY + along, Math.min(3, depth - 1), 1);
                } else {
                    const faceY = seamY - depth + 1;
                    ctx.fillRect(seamX + along, faceY, 1, Math.min(3, depth - 1));
                }
                if (phrase > 0.12) {
                    ctx.fillStyle = face[1];
                    if (vertical) ctx.fillRect(seamX - depth, seamY + along, 1, 1);
                    else ctx.fillRect(seamX + along, seamY - depth, 1, 1);
                }
            }

            // A second broken shoal contour sits in actual water, parallel to
            // the bank. It is sparse and world-space continuous, making small
            // bays legible without drawing a rectangular outline per cell.
            if (phrase > 0.18 && this._hash(worldAlong, sideSalt + normal) % 5 !== 0) {
                ctx.fillStyle = biomeKey === 'tropics'
                    ? 'rgba(177, 255, 235, 0.18)'
                    : biomeKey === 'ruins'
                        ? 'rgba(103, 202, 211, 0.16)'
                        : 'rgba(215, 244, 246, 0.17)';
                if (vertical) {
                    const waterX = seamX + (positive ? -2 : 1);
                    ctx.fillRect(waterX, seamY + along, 1, 1);
                } else {
                    const waterY = seamY + (positive ? -2 : 1);
                    ctx.fillRect(seamX + along, waterY, 1, 1);
                }
            }
        }
        this._drawShoreMaterialMotif(ctx, seamX, seamY, side, col, row, biomeKey, sideSalt);
        ctx.restore();
    }

    _drawShoreMaterialMotif(ctx, seamX, seamY, side, col, row, biomeKey, salt) {
        // Select one shore cell from an irregular five-cell neighborhood.
        // Motifs therefore form isolated habitat clues, never a tile-by-tile
        // ornamental border around an island.
        const vertical = side === 'east' || side === 'west';
        const alongCell = vertical ? row : col;
        const normalCell = vertical ? col : row;
        const rank = this._hash(alongCell + salt, normalCell * 71 + salt);
        for (let offset = -2; offset <= 2; offset++) {
            if (offset === 0) continue;
            if (this._hash(alongCell + offset + salt, normalCell * 71 + salt) < rank) return;
        }

        const t = 5 + ((rank >>> 9) % 6);
        // `inward` is measured from the mathematical seam toward this land
        // cell. Keeping all marks on the ground side avoids fake walkable
        // pixels in water and makes props appear rooted into their bank.
        const point = (along, inward) => {
            if (side === 'north') return [seamX + along, seamY + inward];
            if (side === 'south') return [seamX + along, seamY - inward - 1];
            if (side === 'west') return [seamX + inward, seamY + along];
            return [seamX - inward - 1, seamY + along];
        };
        const pixel = (along, inward, width = 1, height = 1) => {
            const [px, py] = point(along, inward);
            ctx.fillRect(px, py, vertical ? height : width, vertical ? width : height);
        };

        if (biomeKey === 'driftmere' || biomeKey === 'tropics') {
            ctx.fillStyle = biomeKey === 'tropics' ? '#86e07b' : '#a7e0a6';
            pixel(t - 2, 3, 1, 3);
            pixel(t + 1, 2, 1, 4);
            pixel(t + 3, 3, 1, 2);
            ctx.fillStyle = biomeKey === 'tropics' ? '#285a3d' : '#35684f';
            pixel(t - 3, 1, 7, 1);
        } else if (biomeKey === 'salt') {
            ctx.fillStyle = '#eef7f4';
            pixel(t - 3, 2, 4, 1);
            pixel(t, 2, 1, 3);
            pixel(t, 4, 4, 1);
            ctx.fillStyle = '#8eabb2';
            pixel(t + 3, 3, 1, 2);
        } else if (biomeKey === 'canyon' || biomeKey === 'burnt') {
            ctx.fillStyle = biomeKey === 'burnt' ? '#210809' : '#4b222d';
            pixel(t - 3, 2, 5, 1);
            pixel(t + 1, 2, 1, 3);
            pixel(t + 1, 4, 3, 1);
            ctx.fillStyle = biomeKey === 'burnt' ? '#b74728' : '#db754b';
            pixel(t - 2, 3, 2, 1);
        } else if (biomeKey === 'ruins') {
            ctx.fillStyle = '#0a2028';
            pixel(t - 4, 2, 4, 2);
            pixel(t + 1, 3, 3, 2);
            ctx.fillStyle = '#5f9aa3';
            pixel(t - 3, 2, 2, 1);
            pixel(t + 1, 3, 2, 1);
        } else {
            ctx.fillStyle = biomeKey === 'steppe' ? '#b6a76a' : '#e6c474';
            pixel(t - 3, 2, 6, 1);
            pixel(t + 2, 3, 3, 1);
            ctx.fillStyle = biomeKey === 'steppe' ? '#6f6543' : '#775634';
            pixel(t, 3, 2, 1);
        }
    }

    _smoothShoreDepth(alongPixel, normal, salt) {
        const broad = this._boundaryNoise1D(alongPixel, normal, salt + 43, 37);
        const detail = this._boundaryNoise1D(alongPixel, normal, salt + 211, 11);
        const depth = 4.15 + broad * 1.45 + detail * 1.05;
        return Math.max(2, Math.min(7, Math.round(depth)));
    }

    _drawDriftmereGlow(ctx, x, y, noise, time) {
        const pulse = Math.sin(time * 2.8 + noise * 0.4) * 0.5 + 0.5;
        ctx.fillStyle = `rgba(143, 255, 236, ${0.08 + pulse * 0.16})`;
        ctx.fillRect(x + 5, y + 5, 4, 4);
        ctx.fillStyle = `rgba(165, 206, 255, ${0.06 + pulse * 0.12})`;
        ctx.fillRect(x + 7, y + 6, 2, 2);
    }

    _drawDustSpark(ctx, x, y, noise, time) {
        const pulse = Math.sin(time * 1.8 + noise * 0.4) * 0.5 + 0.5;
        ctx.fillStyle = `rgba(255, 225, 167, ${0.05 + pulse * 0.1})`;
        ctx.fillRect(x + 5, y + 6, 3, 2);
        ctx.fillRect(x + 9, y + 8, 2, 1);
    }

    _drawSaltSpark(ctx, x, y, noise, time) {
        const pulse = Math.sin(time * 2.5 + noise * 0.35) * 0.5 + 0.5;
        ctx.fillStyle = `rgba(255, 255, 255, ${0.12 + pulse * 0.18})`;
        ctx.fillRect(x + 6, y + 5, 3, 3);
        ctx.fillStyle = `rgba(180, 233, 255, ${0.14 + pulse * 0.2})`;
        ctx.fillRect(x + 7, y + 4, 1, 5);
    }

    _drawTropicsGlow(ctx, x, y, noise, time) {
        const pulse = Math.sin(time * 3 + noise * 0.4) * 0.5 + 0.5;
        ctx.fillStyle = `rgba(111, 255, 213, ${0.1 + pulse * 0.18})`;
        ctx.fillRect(x + 5, y + 5, 4, 4);
        ctx.fillStyle = `rgba(255, 132, 211, ${0.08 + pulse * 0.12})`;
        ctx.fillRect(x + 7, y + 7, 2, 2);
    }

    _drawCampfire(ctx, x, y, time) {
        const flicker = Math.sin(time * 14) * 0.5 + 0.5;
        const lean = Math.sin(time * 2.4 + x * 0.04) * 0.5;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(255, 136, 56, ${(0.08 + flicker * 0.08).toFixed(3)})`;
        ctx.fillRect(x - 11, y + 3, 22, 3);
        ctx.restore();
        ctx.fillStyle = '#51433a';
        ctx.fillRect(x - 6, y + 2, 4, 2);
        ctx.fillRect(x + 2, y + 2, 4, 2);
        ctx.fillStyle = '#ffbb4a';
        ctx.fillRect(x - 2 + Math.round(lean), y - 4, 5, 7);
        ctx.fillStyle = '#ff6a32';
        ctx.fillRect(x - 1 - Math.round(lean), y - 2, 3, 5);
        ctx.fillStyle = '#fff2a1';
        ctx.fillRect(x, y - 3, 1, 3);
        ctx.fillStyle = `rgba(255, 180, 82, ${0.12 + flicker * 0.18})`;
        ctx.fillRect(x - 8, y - 9, 16, 16);
        this._drawEmberPlume(ctx, x, y - 5, time, 5, false);
        ctx.fillStyle = `rgba(255, 232, 142, ${0.35 + flicker * 0.35})`;
        ctx.fillRect(x - 4 + Math.floor(time * 8) % 3, y - 9, 1, 1);
        ctx.fillRect(x + 3 - Math.floor(time * 5) % 3, y - 12, 1, 1);
    }

    _drawSignalFire(ctx, x, y, time) {
        const flicker = Math.sin(time * 11 + x * 0.02) * 0.5 + 0.5;
        const smoke = Math.sin(time * 2.3 + x * 0.01) * 0.5 + 0.5;
        const lean = Math.sin(time * 1.8 + x * 0.03) * 0.5;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(255, 125, 62, ${(0.10 + flicker * 0.10).toFixed(3)})`;
        ctx.fillRect(x - 12, y + 6, 24, 3);
        ctx.restore();
        ctx.fillStyle = '#a56b41';
        ctx.fillRect(x - 3, y - 2, 6, 10);
        ctx.fillStyle = '#ffb672';
        ctx.fillRect(x - 2 + Math.round(lean), y - 8, 5, 7);
        ctx.fillStyle = '#ff7b3d';
        ctx.fillRect(x - 1 - Math.round(lean), y - 5, 3, 5);
        ctx.fillStyle = `rgba(255, 174, 99, ${0.1 + flicker * 0.16})`;
        ctx.fillRect(x - 9, y - 12, 18, 18);
        this._drawEmberPlume(ctx, x, y - 9, time, 8, true);
        ctx.fillStyle = `rgba(185, 165, 150, ${0.10 + smoke * 0.08})`;
        ctx.fillRect(x - 1 + Math.round(smoke * 3), y - 16, 4, 1);
        ctx.fillRect(x - 4 + Math.round(smoke * 2), y - 20, 6, 1);
    }

    _drawEmberPlume(ctx, x, y, time, count, hot) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < count; i++) {
            const speed = hot ? 0.62 : 0.46;
            const t = (time * (speed + i * 0.025) + i * 0.19 + (x % 17) * 0.011) % 1;
            const rise = t * (hot ? 34 : 22);
            const sway = Math.sin(time * 2.1 + i * 1.7 + x * 0.03) * (hot ? 5 : 3);
            const px = Math.round(x - count + i * 2 + sway);
            const py = Math.round(y - rise);
            const alpha = (1 - t) * (hot ? 0.44 : 0.32);
            ctx.fillStyle = i % 3 === 0
                ? `rgba(255, 236, 156, ${alpha.toFixed(3)})`
                : `rgba(255, 125, 62, ${(alpha * 0.86).toFixed(3)})`;
            ctx.fillRect(px, py, 1, 1);
            if (hot && i % 4 === 1 && t < 0.72) ctx.fillRect(px, py + 1, 1, 1);
        }
        ctx.restore();
    }

    _drawSaltMonolith(ctx, x, y, time) {
        const glow = Math.sin(time * 2.8 + x * 0.03) * 0.5 + 0.5;
        ctx.fillStyle = '#a8bdd0';
        ctx.fillRect(x - 5, y - 12, 10, 16);
        ctx.fillStyle = '#eef7ff';
        ctx.fillRect(x - 3, y - 10, 6, 11);
        ctx.fillStyle = `rgba(190, 243, 255, ${0.08 + glow * 0.12})`;
        ctx.fillRect(x - 6, y - 16, 12, 18);
        ctx.fillStyle = `rgba(255, 255, 255, ${0.42 + glow * 0.32})`;
        ctx.fillRect(x - 1, y - 8, 2, 5);
    }

    _drawSignpost(ctx, x, y) {
        ctx.fillStyle = '#4e331d';
        ctx.fillRect(x, y, 2, 10);
        ctx.fillStyle = '#b98a54';
        ctx.fillRect(x - 5, y + 1, 10, 4);
        ctx.fillStyle = '#e0b774';
        ctx.fillRect(x - 4, y + 2, 4, 1);
    }

    _drawObelisk(ctx, x, y, time, accent = '#ffd27b') {
        const glow = Math.sin(time * 1.8 + x * 0.02) * 0.5 + 0.5;
        ctx.fillStyle = '#5a4a38';
        ctx.fillRect(x - 4, y + 4, 8, 4);
        ctx.fillStyle = '#7a6148';
        ctx.fillRect(x - 3, y - 14, 6, 20);
        ctx.fillStyle = '#a58463';
        ctx.fillRect(x - 2, y - 13, 4, 18);
        ctx.fillStyle = accent;
        ctx.fillRect(x - 1, y - 8, 2, 2);
        ctx.fillRect(x - 1, y - 2, 2, 2);
        ctx.fillStyle = `rgba(255, 210, 123, ${0.06 + glow * 0.12})`;
        ctx.fillRect(x - 7, y - 18, 14, 24);
    }

    _drawLighthouse(ctx, x, y, time) {
        const pulse = (Math.sin(time * 2.2) * 0.5 + 0.5);
        // Rocky base
        ctx.fillStyle = '#5f6066';
        ctx.fillRect(x - 6, y + 4, 12, 6);
        // Tower body (white-and-red stripes)
        ctx.fillStyle = '#f6f2e6';
        ctx.fillRect(x - 4, y - 14, 8, 18);
        ctx.fillStyle = '#c84b3a';
        ctx.fillRect(x - 4, y - 10, 8, 3);
        ctx.fillRect(x - 4, y - 2, 8, 3);
        // Top rail
        ctx.fillStyle = '#2c2c33';
        ctx.fillRect(x - 5, y - 16, 10, 2);
        // Lantern room
        ctx.fillStyle = `rgba(255, 232, 140, ${0.6 + pulse * 0.4})`;
        ctx.fillRect(x - 3, y - 22, 6, 5);
        // Cap
        ctx.fillStyle = '#3a2d28';
        ctx.fillRect(x - 4, y - 24, 8, 2);
        ctx.fillRect(x - 1, y - 26, 2, 2);
        // Light beam
        ctx.fillStyle = `rgba(255, 242, 180, ${0.08 + pulse * 0.2})`;
        ctx.fillRect(x - 14, y - 22, 28, 4);
        ctx.fillStyle = `rgba(255, 250, 210, ${0.30 + pulse * 0.30})`;
        ctx.fillRect(x - 1, y - 21, 2, 2);
    }

    _drawWatchtower(ctx, x, y, time) {
        const flicker = Math.sin(time * 6 + x * 0.04) * 0.5 + 0.5;
        // Base
        ctx.fillStyle = '#3f342a';
        ctx.fillRect(x - 5, y + 6, 10, 4);
        // Stone legs
        ctx.fillStyle = '#6b5641';
        ctx.fillRect(x - 4, y - 4, 3, 10);
        ctx.fillRect(x + 1, y - 4, 3, 10);
        // Platform
        ctx.fillStyle = '#4a3a2a';
        ctx.fillRect(x - 6, y - 6, 12, 3);
        // Watch hut
        ctx.fillStyle = '#8a6b48';
        ctx.fillRect(x - 4, y - 14, 8, 8);
        // Roof
        ctx.fillStyle = '#3a2820';
        ctx.fillRect(x - 5, y - 16, 10, 2);
        // Window with torch glow
        ctx.fillStyle = `rgba(255, 180, 90, ${0.5 + flicker * 0.4})`;
        ctx.fillRect(x - 1, y - 12, 2, 3);
        ctx.fillStyle = `rgba(255, 200, 120, ${0.08 + flicker * 0.08})`;
        ctx.fillRect(x - 7, y - 15, 14, 14);
    }

    _drawStandingStones(ctx, x, y, time, accent = '#bba67a') {
        const glow = Math.sin(time * 1.4 + x * 0.03) * 0.5 + 0.5;
        // Four stones in a rough circle
        const positions = [
            [-8, 2, 3, 9],
            [8, 2, 3, 8],
            [-3, -4, 3, 7],
            [4, -3, 3, 8],
        ];
        for (const [ox, oy, w, h] of positions) {
            ctx.fillStyle = '#4a4338';
            ctx.fillRect(x + ox - 1, y + oy + h - 1, w + 2, 2);
            ctx.fillStyle = '#6f6456';
            ctx.fillRect(x + ox, y + oy, w, h);
            ctx.fillStyle = '#8c7f6d';
            ctx.fillRect(x + ox, y + oy, 1, h);
        }
        ctx.fillStyle = `rgba(${this._hexToRgb(accent)}, ${0.06 + glow * 0.1})`;
        ctx.fillRect(x - 10, y - 6, 20, 16);
        ctx.fillStyle = `rgba(${this._hexToRgb(accent)}, ${0.20 + glow * 0.22})`;
        ctx.fillRect(x - 1, y + 1, 2, 1);
    }

    _drawAncientWell(ctx, x, y, time) {
        const shimmer = Math.sin(time * 2.6 + x * 0.02) * 0.5 + 0.5;
        // Stone rim
        ctx.fillStyle = '#4e4439';
        ctx.fillRect(x - 5, y + 3, 10, 3);
        ctx.fillStyle = '#7a6c5a';
        ctx.fillRect(x - 4, y - 1, 8, 5);
        ctx.fillStyle = '#5a4d3f';
        ctx.fillRect(x - 4, y + 1, 8, 1);
        // Water surface
        ctx.fillStyle = `rgba(90, 160, 180, ${0.55 + shimmer * 0.25})`;
        ctx.fillRect(x - 3, y, 6, 2);
        // Posts and beam
        ctx.fillStyle = '#4e3320';
        ctx.fillRect(x - 5, y - 8, 2, 8);
        ctx.fillRect(x + 3, y - 8, 2, 8);
        ctx.fillRect(x - 5, y - 9, 10, 2);
        // Rope + bucket
        ctx.fillStyle = '#d8c79a';
        ctx.fillRect(x - 1, y - 7, 1, 5);
        ctx.fillStyle = '#6d4a28';
        ctx.fillRect(x - 2, y - 2, 3, 2);
        ctx.fillStyle = `rgba(190, 240, 255, ${0.10 + shimmer * 0.16})`;
        ctx.fillRect(x - 6, y + 2, 12, 1);
    }

    _drawWindmill(ctx, x, y, time) {
        const spin = time * 1.4;
        // Stone base
        ctx.fillStyle = '#4a4035';
        ctx.fillRect(x - 5, y + 8, 10, 4);
        ctx.fillStyle = '#7a6d5a';
        ctx.fillRect(x - 4, y - 6, 8, 14);
        // Door
        ctx.fillStyle = '#3a2820';
        ctx.fillRect(x - 1, y + 4, 3, 5);
        // Roof
        ctx.fillStyle = '#5a3a2a';
        ctx.fillRect(x - 5, y - 9, 10, 3);
        ctx.fillRect(x - 3, y - 11, 6, 2);
        // Axle
        ctx.fillStyle = '#2c2419';
        ctx.fillRect(x - 1, y - 7, 2, 2);
        // Rotating blades — two crossed rectangles rotated by spin
        const bladeColor = '#e4d5a2';
        const bladeShadow = '#a89768';
        const hubX = x;
        const hubY = y - 6;
        for (let i = 0; i < 4; i++) {
            const ang = spin + (i * Math.PI) / 2;
            const dx = Math.cos(ang);
            const dy = Math.sin(ang);
            // Blade from hub outward
            ctx.fillStyle = bladeShadow;
            for (let step = 0; step < 10; step++) {
                const px = Math.round(hubX + dx * step);
                const py = Math.round(hubY + dy * step);
                ctx.fillRect(px, py, 1, 1);
            }
            ctx.fillStyle = bladeColor;
            const tipX = Math.round(hubX + dx * 9 - dy * 2);
            const tipY = Math.round(hubY + dy * 9 + dx * 2);
            ctx.fillRect(tipX, tipY, 2, 2);
        }
        // Hub
        ctx.fillStyle = '#d8c27a';
        ctx.fillRect(hubX - 1, hubY - 1, 2, 2);
    }

    _drawShipwreck(ctx, x, y, time) {
        const sway = Math.sin(time * 1.2 + x * 0.01) * 0.5;
        // Hull shadow
        ctx.fillStyle = '#2a1e18';
        ctx.fillRect(x - 11, y + 4, 22, 3);
        // Broken hull (long, tilted look via offset rows)
        ctx.fillStyle = '#5a3a28';
        ctx.fillRect(x - 10, y, 20, 4);
        ctx.fillStyle = '#7a5238';
        ctx.fillRect(x - 9, y + 1, 18, 2);
        ctx.fillStyle = '#3a2518';
        ctx.fillRect(x - 10, y + 3, 20, 1);
        // Snapped mast leaning
        ctx.fillStyle = '#4a3220';
        ctx.fillRect(x - 1, y - 8, 2, 8);
        ctx.fillRect(x - 2, y - 10, 3, 2);
        // Torn sail fragment
        ctx.fillStyle = `rgba(220, 210, 180, ${0.65 + sway * 0.1})`;
        ctx.fillRect(x + 1, y - 7, 4, 3);
        // Plank debris
        ctx.fillStyle = '#6a4a30';
        ctx.fillRect(x - 13, y + 5, 4, 1);
        ctx.fillRect(x + 10, y + 5, 3, 1);
    }

    _drawBrokenArch(ctx, x, y, time) {
        const glow = Math.sin(time * 1.6 + x * 0.01) * 0.5 + 0.5;
        // Left pillar
        ctx.fillStyle = '#564a3e';
        ctx.fillRect(x - 9, y + 3, 5, 10);
        ctx.fillStyle = '#7e6f5e';
        ctx.fillRect(x - 8, y + 4, 3, 9);
        // Right pillar
        ctx.fillStyle = '#564a3e';
        ctx.fillRect(x + 4, y + 3, 5, 10);
        ctx.fillStyle = '#7e6f5e';
        ctx.fillRect(x + 5, y + 4, 3, 9);
        // Left capital (broken off at top)
        ctx.fillStyle = '#3e362c';
        ctx.fillRect(x - 10, y + 1, 7, 2);
        // Right capital with partial arch stub
        ctx.fillStyle = '#3e362c';
        ctx.fillRect(x + 3, y + 1, 7, 2);
        ctx.fillRect(x + 4, y - 1, 5, 2);
        // Rubble on ground
        ctx.fillStyle = '#4a4034';
        ctx.fillRect(x - 3, y + 11, 6, 2);
        // Faint magical shimmer between pillars
        ctx.fillStyle = `rgba(142, 255, 236, ${0.05 + glow * 0.08})`;
        ctx.fillRect(x - 3, y + 2, 6, 10);
    }

    _hexToRgb(hex) {
        const h = hex.replace('#', '');
        const n = parseInt(h, 16);
        return `${(n >> 16) & 0xff}, ${(n >> 8) & 0xff}, ${n & 0xff}`;
    }
}
