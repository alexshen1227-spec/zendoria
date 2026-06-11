import { TILE } from './constants.js?v=20260525-r10-codex-echo';

const SOLID = new Set([0, 1, 6, 7, 8]);
const SOLID_BOAT = new Set([2, 3, 4, 5, 6, 7, 8]);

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
            { kind: 'blightworm', x: 82 * TILE + 8, y: 40 * TILE + 8, interval: 14, maxAlive: 2, leashRadius: 72, activationRadius: 240 },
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
                x: 83 * TILE,
                y: 38 * TILE,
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
                x: 89 * TILE,
                y: 37 * TILE,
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
                x: 18 * TILE,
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
            { kind: 'goliath', x: 70 * TILE + 2, y: 64 * TILE + 2 },
            { kind: 'goliath', x: 64 * TILE + 2, y: 70 * TILE + 2 },

            // Tidereach lagoon picket (fixed introductions for the new
            // coral crawler and deepveil specter; players meeting them
            // for the first time spot a static pair before the spawn
            // nodes start producing waves).
            { kind: 'coralCrawler', x: 115 * TILE + 2, y: 104 * TILE + 2 },
            { kind: 'deepveilSpecter', x: 122 * TILE + 2, y: 110 * TILE + 2 },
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
            { kind: 'goliath', x: 70 * TILE + 8, y: 64 * TILE + 8, interval: 40, maxAlive: 1, leashRadius: 120, activationRadius: 280 },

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
                x: 57 * TILE,
                y: 70 * TILE,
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
        if (col <= 33) return 'salt';
        if (this._isInBurntPlains(col, row)) return 'burnt';
        if (this._isInDustSteppe(col, row)) return 'steppe';
        return 'desert';
    }

    _isInBurntPlains(col, row) {
        // Eastern wasteland, south of the canyon band
        return col >= 130 && row >= 28 && row <= 85;
    }

    _isInDustSteppe(col, row) {
        // Deep south wildlands
        return row >= 86 && col >= 34;
    }

    _isInCanyonBand(col, row) {
        // Canyon band across the top of the map; extends with map width/height.
        if (col < 34) return false;
        const canyonRowMax = Math.max(25, Math.round(this.rows * 0.27));
        const canyonColMax = Math.max(116, this.cols - 10);
        return row <= canyonRowMax && col <= canyonColMax;
    }

    _isInTropicsBasin(col, row) {
        return this.realmId === 'frontier' && pointInEllipse(col + 0.5, row + 0.5, 70.5, 66.5, 18.5, 13.5);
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
        this._paintPathLine(map, 84, 52, 79, 58, 1.05);
        this._paintPathLine(map, 79, 58, 74, 62, 1.0);
        this._paintPathLine(map, 74, 62, 69, 67, 0.9);
        this._paintPathLine(map, 69, 67, 64, 72, 0.95);
        this._paintPatch(map, 63, 74, 2.4, 1.9, 5);
        this._paintPatch(map, 70, 72, 2.2, 1.7, 5);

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

        this._paintPatch(map, 58.8, 73.8, 4.2, 2.6, 5);
        this._paintPatch(map, 70.8, 72.2, 4.0, 2.2, 5);
        this._paintPatch(map, 75.2, 61.5, 2.3, 1.7, 5);
        this._paintPatch(map, 68.4, 67.1, 2.1, 1.7, 5);
        this._paintPatch(map, 63.8, 71.8, 1.8, 1.5, 5);

        // Repaint the tropics descent after the basin water pass so the
        // lily-pad route and relic platform remain traversable.
        this._paintPathLine(map, 76, 57, 75, 59, 0.95, true);
        this._paintPathLine(map, 75, 59, 74, 62, 1.0, true);
        this._paintPathLine(map, 74, 62, 72, 63, 1.05, true);
        this._paintPatch(map, 75, 59, 1.8, 1.6, 5, true);
        this._paintPathLine(map, 72, 63, 69, 67, 1.0, true);
        this._paintPathLine(map, 69, 67, 66, 70, 1.0, true);
        this._paintPathLine(map, 66, 70, 63, 74, 1.1, true);
        this._paintPatch(map, 72, 63, 2.2, 1.8, 5, true);
        this._paintPatch(map, 69, 67, 2.3, 1.9, 5, true);
        this._paintPatch(map, 66, 70, 2.6, 1.9, 5, true);
        this._paintPatch(map, 63, 74, 3.0, 2.3, 5, true);
        this._paintPatch(map, 58.8, 73.8, 4.2, 2.6, 5, true);
        this._paintPatch(map, 70.8, 72.2, 4.0, 2.2, 5, true);
        this._paintPatch(map, 75.2, 61.5, 2.3, 1.7, 5, true);
        this._paintPatch(map, 68.4, 67.1, 2.1, 1.7, 5, true);
        this._paintPatch(map, 63.8, 71.8, 1.8, 1.5, 5, true);

        return map;
    }

    // Hand-authored dungeon — walls (tile 7) by default, rooms carved
    // as stone floor (tile 3), aether circuit highlights (tile 5),
    // a Warden pool (tile 0), and decorative pillars (tile 8) at room
    // corners. Layout (top → bottom):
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

        // Rooms.
        carve( 6,  2, 29, 12);          // Entry Hall
        carve( 8, 15, 27, 23);          // Tidelight Sanctum
        carve( 6, 26, 29, 36);          // Drowned Choir
        carve( 9, 39, 26, 47);          // Aether Vault
        carve( 4, 50, 31, 63);          // Warden Hall
        // Round 5 — Hidden Chamber (CC-41). A small unfinished room
        // east of Drowned Choir. Lore stone `lore-submerged-15` hints
        // at the Fifth Master who was never born; the room was built
        // but the name was never called. Houses the Void Greatsword.
        carve(31, 29, 34, 33);          // Hidden Chamber
        carve(29, 31, 31, 32);          // 2-tile passage from Choir east wall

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
        carve(8, 48, 16, 49);           // still room — west bay

        // Speckle deeper-toned stone tile (4) for visual texture.
        const speckle = (c0, r0, c1, r1) => {
            for (let r = r0; r <= r1; r++) {
                for (let c = c0; c <= c1; c++) {
                    if (!inBounds(c, r)) continue;
                    if (map[r][c] !== 3) continue;
                    if (this._hash(c, r) % 7 === 0) map[r][c] = 4;
                }
            }
        };
        speckle( 6,  2, 29, 12);
        speckle( 8, 15, 27, 23);
        speckle( 6, 26, 29, 36);
        speckle( 9, 39, 26, 47);
        speckle( 4, 50, 31, 63);
        speckle(31, 29, 34, 33);        // Hidden Chamber texture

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
        paint(17,  2, 17, 12);
        paint(10, 19, 25, 19);
        paint(17, 15, 17, 23);
        paint(17, 26, 17, 36);
        paint(17, 39, 17, 47);
        paint(17, 50, 17, 60);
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

        // Carved pillar accents (tile 8) at every room corner.
        const setPillar = (c, r) => {
            if (!inBounds(c, r)) return;
            if (map[r][c] === 3 || map[r][c] === 4) map[r][c] = 8;
        };
        for (const [c, r] of [
            [ 6,  2], [29,  2], [ 6, 12], [29, 12],
            [ 8, 15], [27, 15], [ 8, 23], [27, 23],
            [ 6, 26], [29, 26], [ 6, 36], [29, 36],
            [ 9, 39], [26, 39], [ 9, 47], [26, 47],
            [ 4, 50], [31, 50], [ 4, 63], [31, 63],
            // Inner colonnade in the Warden Hall for silhouette
            [10, 56], [25, 56],
        ]) {
            setPillar(c, r);
        }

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
                wind: options.wind ?? /tree|bush|reeds|vines|palm|foliage/i.test(key),
                glow: options.glow ?? /lantern|glow|crystal|tropicsPalmGlow/i.test(key),
                phase: this._hash(Math.round(tileX * 13), Math.round(tileY * 17)) / 0xffffffff * Math.PI * 2,
            });
        };

        // Submerged Ruins has no organic decor — its silhouette is entirely
        // tile-driven (carved pillars, aether circuits, the Warden's pool).
        if (this.realmId === 'submerged') return props;

        if (this.realmId === 'frontier') {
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

            pushProp('tropicsRuins', 58.8, 74.6, { scale: 0.16, sortY: 75 * TILE + 8 });
            pushProp('tropicsRuinWall', 71.5, 72.5, { scale: 0.18, sortY: 73 * TILE + 8 });
            pushProp('tropicsLilyCluster', 69.5, 66.5, { scale: 0.12, sortY: 67 * TILE + 4 });
            pushProp('tropicsLilyCluster', 63.5, 71.0, { scale: 0.1, sortY: 72 * TILE + 4 });
            pushProp('tropicsPalmGlow', 57.8, 59.2, { scale: 0.14, blocking: true, footprintW: 14, footprintH: 6 });
            pushProp('tropicsPalmGlow', 84.0, 61.2, { scale: 0.14, blocking: true, footprintW: 14, footprintH: 6 });
            pushProp('tropicsPalmGlow', 82.4, 71.9, { scale: 0.13, blocking: true, footprintW: 14, footprintH: 6 });
            pushProp('tropicsVines', 70.0, 55.2, {
                scale: 0.17,
                anchorY: 0,
                offsetY: 0,
                sortY: 53 * TILE,
            });
        } else {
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

            pushProp('roundBush', 24.1, 31.8, { scale: 0.9 });
            pushProp('flowerBush', 32.6, 35.6, { scale: 0.86 });
            pushProp('berryBush', 34.4, 29.6, { scale: 0.84 });
            pushProp('blueBush', 56.2, 34.8, { scale: 0.82 });
            pushProp('glowBush', 58.4, 29.2, { scale: 0.84 });
            pushProp('reeds', 71.4, 34.4, { scale: 0.88 });
            pushProp('reeds', 69.0, 29.4, { scale: 0.84 });

            const aiDecor = this.assets?.aiDecorProps || [];
            const pushAi = (index, tileX, tileY, opts = {}) => {
                const image = aiDecor[index % aiDecor.length];
                if (!image) return;
                const scale = opts.scale ?? 1;
                const baseX = tileX * TILE + 8;
                const baseY = tileY * TILE + 14;
                const w = Math.round(image.width * scale);
                const h = Math.round(image.height * scale);
                props.push({
                    key: `ai_${index}`,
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

            // Scatter a curated mix of AI sheet props across the new isles.
            // Blocking props are kept OFF painted path/sandbar tiles so they
            // never narrow a crossing (several previously sat exactly on
            // causeway landings — the user's "prop covering a path" report).
            pushAi(0, 79.0, 50.5, { blocking: true });
            pushAi(3, 79.5, 49.0);
            pushAi(7, 89.0, 42.5, { blocking: true });
            pushAi(11, 90.0, 41.5);
            pushAi(15, 97.0, 54.5, { blocking: true });
            pushAi(18, 97.2, 53.5);
            pushAi(21, 14.0, 61.5, { blocking: true });
            pushAi(24, 13.8, 61.0);
            pushAi(5, 73.0, 66.5, { blocking: true });
            pushAi(9, 74.0, 65.0);
            pushAi(12, 91.0, 64.5, { blocking: true });
            pushAi(17, 91.5, 63.0);
            pushAi(22, 24.0, 15.5, { blocking: true });

            // Sprinkle around the southern peninsula so the boatman's home feels populated.
            pushAi(2, 42.0, 58.0);
            pushAi(4, 54.0, 60.0, { blocking: true });
            pushAi(6, 36.0, 60.0);
            pushAi(8, 60.0, 62.0);
            pushAi(13, 50.5, 58.5);
            pushAi(19, 30.5, 57.5);

            // A couple around Elara's starting camp so the expansion is visible from the get-go.
            pushAi(1, 27.5, 38.5);
            pushAi(14, 33.5, 27.5);
            pushAi(20, 45.5, 36.5);
        }

        return props.sort((a, b) => a.sortY - b.sortY);
    }

    _buildPropColliders() {
        const propColliders = this.decorProps
            .filter((prop) => prop.blocking)
            .map((prop) => {
                const trunkW = Math.max(6, Math.min(prop.footprintW, 12));
                const trunkH = 4;
                return {
                    x: Math.round(prop.baseX - trunkW / 2),
                    y: Math.round(prop.baseY - trunkH),
                    w: trunkW,
                    h: trunkH,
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

                if (this._isShoreTile(col, row)) this._drawFoam(ctx, x, y, row, col, time, biomeKey);
                if (!SOLID.has(tile) && n % 29 === 0) {
                    if (biomeKey === 'ruins') this._drawRuinsGlow(ctx, x, y, n, time);
                    else if (biomeKey === 'salt') this._drawSaltSpark(ctx, x, y, n, time);
                    else if (biomeKey === 'tropics') this._drawTropicsGlow(ctx, x, y, n, time);
                    else if (biomeKey === 'driftmere') this._drawDriftmereGlow(ctx, x, y, n, time);
                    else this._drawDustSpark(ctx, x, y, n, time);
                }
            }
        }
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
        structure.draw(ctx, time);
    }

    getVisibleProps(camX, camY, viewW, viewH) {
        return this.decorProps.filter((prop) => (
            prop.x + prop.w >= camX - 20 &&
            prop.y + prop.h >= camY - 20 &&
            prop.x <= camX + viewW + 20 &&
            prop.y <= camY + viewH + 20
        ));
    }

    drawProp(ctx, prop) {
        const time = this._lastDrawTime || 0;
        const sway = prop.wind ? Math.sin(time * 1.7 + prop.phase) : 0;
        const bob = prop.wind ? Math.sin(time * 2.1 + prop.phase * 0.7) : 0;
        const drawX = prop.x + Math.round(sway * 0.75);
        const drawY = prop.y + Math.round(bob * 0.35);
        const shadowW = Math.max(6, Math.min(prop.footprintW * 2, Math.round(prop.w * 0.48)));
        const shadowH = Math.max(2, Math.min(5, Math.round(prop.footprintH * 0.55)));

        ctx.save();
        ctx.globalAlpha *= prop.alpha;

        ctx.fillStyle = `rgba(0, 0, 0, ${prop.blocking ? 0.24 : 0.16})`;
        ctx.fillRect(
            Math.round(prop.baseX - shadowW / 2),
            Math.round(prop.baseY - shadowH + 1),
            shadowW,
            shadowH,
        );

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

    _isShoreTile(col, row) {
        const tile = this.tileAt(col, row);
        if (tile <= 1 || tile === 7 || tile === 8) return false;
        return this.tileAt(col - 1, row) <= 1 || this.tileAt(col + 1, row) <= 1 || this.tileAt(col, row - 1) <= 1 || this.tileAt(col, row + 1) <= 1;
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
        ctx.fillStyle = shallow ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.12)';
        ctx.fillRect(x, y + 14, TILE, 2);
        ctx.fillStyle = shimmer;
        ctx.fillRect(x + 1, y + 4 + Math.round(wave * 2), TILE - 2, 2);
        ctx.fillRect(x + 3, y + 10 + Math.round(wave), TILE - 6, 1);
        if (n % 5 === 0) {
            ctx.fillStyle = biomeKey === 'driftmere'
                ? `rgba(210, 255, 242, ${(0.08 + wave * 0.08).toFixed(3)})`
                : `rgba(215, 242, 255, ${(0.07 + wave * 0.07).toFixed(3)})`;
            ctx.fillRect(x + 2 + flow, y + 6, 5, 1);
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
        ctx.fillStyle = `rgba(127, 255, 238, ${0.1 + wave * 0.16})`;
        ctx.fillRect(x + 1, y + 3 + Math.round(wave * 2), TILE - 2, 2);
        ctx.fillRect(x + 3, y + 9, TILE - 6, 1);
        if (n % 4 === 1) {
            const drift = Math.floor(time * 4 + n) % 6;
            ctx.fillStyle = `rgba(255, 210, 236, ${(0.06 + wave * 0.08).toFixed(3)})`;
            ctx.fillRect(x + 2 + drift, y + 12, 4, 1);
            ctx.fillStyle = `rgba(180, 255, 236, ${(0.08 + wave * 0.08).toFixed(3)})`;
            ctx.fillRect(x + 8 - drift, y + 5, 3, 1);
        }
    }

    _drawDriftmereGround(ctx, x, y, noise, dark, time) {
        const col = x / TILE, row = y / TILE;
        const glint = Math.sin(time * 1.8 + x * 0.05 + y * 0.03) * 0.5 + 0.5;
        ctx.fillStyle = dark ? '#43745a' : '#5daa73';
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware ledge shading. The old uniform 3px band on EVERY tile
        // produced 16px horizontal striping across all grass (the "debug
        // grid" look). Strong band only where the terrain actually steps;
        // interior tiles get a faint, noise-jittered tuft shadow instead.
        const selfTile = this.tileAt(col, row);
        if (this.tileAt(col, row + 1) !== selfTile) {
            ctx.fillStyle = dark ? 'rgba(40, 70, 58, 0.48)' : 'rgba(53, 101, 75, 0.36)';
            ctx.fillRect(x, y + 13, TILE, 3);
        } else {
            ctx.fillStyle = dark ? 'rgba(40, 70, 58, 0.14)' : 'rgba(53, 101, 75, 0.11)';
            ctx.fillRect(x + (noise % 5), y + 12 + (noise % 3), TILE - 4 - (noise % 5), 2);
        }
        ctx.fillStyle = dark ? 'rgba(28, 52, 42, 0.22)' : 'rgba(36, 88, 64, 0.18)';
        ctx.fillRect(x + (noise & 1), y + 10 + (noise % 3), TILE - 2, 1);
        if (noise % 2 === 0) {
            ctx.fillStyle = dark ? '#6aa57d' : '#92d69f';
            ctx.fillRect(x + (noise % 11) + 1, y + ((noise >> 2) % 8) + 4, 1, 3);
        }
        // Glint line: jittered + skipped on a third of tiles so it stops
        // reading as a ruled line on every 16px row.
        if (noise % 3 !== 2) {
            ctx.fillStyle = `rgba(195, 255, 214, ${0.06 + glint * 0.07})`;
            ctx.fillRect(x + 2 + (noise % 4), y + 2 + (noise % 3), TILE - 6 - (noise % 4), 1);
        }
        // Dither blend at light/dark terrain seams: light tiles scatter a
        // few pixels of the dark tone along edges shared with highland (and
        // vice versa) so elevation patches stop meeting at hard tile lines.
        const blendInto = (nx, ny, edge) => {
            const nt = this.tileAt(nx, ny);
            if (nt !== selfTile && (nt === 3 || nt === 4)) {
                ctx.fillStyle = dark ? '#5daa73' : '#43745a';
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
        ctx.fillStyle = '#c8b16f';
        if (this.tileAt(col, row + 1) !== selfTile) {
            ctx.fillRect(x, y + 9, TILE, 7);
        } else {
            ctx.fillStyle = 'rgba(200, 177, 111, 0.30)';
            ctx.fillRect(x + (noise % 5), y + 12 + (noise % 3), TILE - 4 - (noise % 5), 2);
        }
        if (noise % 3 === 0) ctx.fillRect(x + ((noise >> 1) % 10) + 2, y + ((noise >> 5) % 10) + 2, 2, 1);
        if ((row + col) % 4 === 0) {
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
        ctx.fillStyle = dark ? '#b0844b' : '#d4ab66';
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware ledge shadow: full band only at terrain step edges;
        // interior tiles get a faint jittered sliver to prevent 16px striping.
        const selfTile = this.tileAt(col, row);
        if (this.tileAt(col, row + 1) !== selfTile) {
            ctx.fillStyle = dark ? '#8a6738' : '#c5974f';
            ctx.fillRect(x, y + 10, TILE, 6);
        } else {
            ctx.fillStyle = dark ? 'rgba(138, 103, 56, 0.28)' : 'rgba(197, 151, 79, 0.28)';
            ctx.fillRect(x + (noise % 5), y + 12 + (noise % 3), TILE - 4 - (noise % 5), 2);
        }
        // Crest highlight: jittered + skipped on a third of tiles so it
        // doesn't form a ruled line across every dune row.
        if (noise % 3 !== 2) {
            ctx.fillStyle = `rgba(248, 223, 162, ${0.12 + crest * 0.1})`;
            ctx.fillRect(x + 1 + (noise % 3), y + 3 + (noise % 3), TILE - 4 - (noise % 3), 1);
        }
    }

    _drawCanyonGround(ctx, x, y, noise, dark) {
        const col = x / TILE, row = y / TILE;
        ctx.fillStyle = dark ? '#8d4b34' : '#c26c49';
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware ledge shadow: full band only at terrain step edges;
        // interior tiles get a faint jittered sliver to prevent 16px striping.
        const selfTile = this.tileAt(col, row);
        if (this.tileAt(col, row + 1) !== selfTile) {
            ctx.fillStyle = dark ? '#412446' : '#6a3256';
            ctx.fillRect(x, y + 10, TILE, 6);
        } else {
            ctx.fillStyle = dark ? 'rgba(65, 36, 70, 0.28)' : 'rgba(106, 50, 86, 0.28)';
            ctx.fillRect(x + (noise % 5), y + 12 + (noise % 3), TILE - 4 - (noise % 5), 2);
        }
        // Top highlight: jittered + skipped on a third of tiles.
        if (noise % 3 !== 2) {
            ctx.fillStyle = dark ? '#f0a162' : '#ffbb73';
            ctx.fillRect(x + 1 + (noise % 3), y + 3, TILE - 3 - (noise % 3), 1);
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
        const top = variant === 0 ? '#f7fbff' : (variant === 1 ? '#d9f2ff' : '#f3ece1');
        const low = variant === 0 ? '#d4dae9' : (variant === 1 ? '#9bcfff' : '#ddb17a');
        ctx.fillStyle = top;
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware ledge shadow: full band only at terrain step edges;
        // interior tiles get a faint jittered sliver to prevent 16px striping.
        const selfTile = this.tileAt(col, row);
        if (this.tileAt(col, row + 1) !== selfTile) {
            ctx.fillStyle = low;
            ctx.fillRect(x, y + 11, TILE, 5);
        } else {
            ctx.fillStyle = variant === 0 ? 'rgba(212, 218, 233, 0.28)' : (variant === 1 ? 'rgba(155, 207, 255, 0.28)' : 'rgba(221, 177, 122, 0.28)');
            ctx.fillRect(x + (noise % 5), y + 12 + (noise % 3), TILE - 4 - (noise % 5), 2);
        }
        // Top shimmer: jittered + skipped on a third of tiles.
        if (noise % 3 !== 2) {
            ctx.fillStyle = variant === 2 ? 'rgba(255, 214, 160, 0.28)' : 'rgba(215, 243, 255, 0.28)';
            ctx.fillRect(x + 1 + (noise % 3), y + 3, TILE - 2 - (noise % 3), 1);
        }
        // Salt sparkle scatter — every other tile gets a small bright fleck.
        if (noise % 2 === 0) {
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
        ctx.fillStyle = dark ? '#2b7645' : '#4fb767';
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware ledge shadow: full band only at terrain step edges;
        // interior tiles get a faint jittered sliver to prevent 16px striping.
        const selfTile = this.tileAt(col, row);
        if (this.tileAt(col, row + 1) !== selfTile) {
            ctx.fillStyle = dark ? '#1c5235' : '#2d7d49';
            ctx.fillRect(x, y + 10, TILE, 6);
        } else {
            ctx.fillStyle = dark ? 'rgba(28, 82, 53, 0.28)' : 'rgba(45, 125, 73, 0.28)';
            ctx.fillRect(x + (noise % 5), y + 12 + (noise % 3), TILE - 4 - (noise % 5), 2);
        }
        if (noise % 2 === 0) {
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
            ctx.fillStyle = 'rgba(91, 76, 61, 0.52)';
            ctx.fillRect(x, y + 13, TILE, 3);
        } else {
            ctx.fillStyle = 'rgba(91, 76, 61, 0.18)';
            ctx.fillRect(x + (noise % 6), y + 12 + (noise % 3), TILE - 5 - (noise % 4), 2);
        }
        ctx.fillStyle = 'rgba(62, 51, 42, 0.22)';
        ctx.fillRect(x + (noise % 3), y + 10 + (noise & 1), TILE - 4, 1);
        // Top highlight: jittered + skipped on a third of tiles (was a
        // full-width line on every tile -> horizontal banding on roads).
        if (noise % 3 !== 1) {
            ctx.fillStyle = `rgba(212, 201, 170, ${0.12 + shimmer * 0.07})`;
            ctx.fillRect(x + 1 + (noise % 4), y + 2 + (noise % 3), TILE - 4 - (noise % 4), 1);
        }
        if (noise % 3 === 0) {
            ctx.fillStyle = `rgba(212, 201, 170, ${0.12 + shimmer * 0.07})`;
            ctx.fillRect(x + 4, y + 7, TILE - 7, 1);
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
            ctx.fillStyle = '#7a573d';
            ctx.fillRect(x, y + 9, TILE, 7);
        } else {
            ctx.fillStyle = 'rgba(122, 87, 61, 0.28)';
            ctx.fillRect(x + (noise % 5), y + 12 + (noise % 3), TILE - 4 - (noise % 5), 2);
        }
        // Top highlight: jittered + skipped on a third of tiles.
        if (noise % 3 !== 2) {
            ctx.fillStyle = '#c59a76';
            ctx.fillRect(x + 1 + (noise % 4), y + 2 + (noise % 3), TILE - 4 - (noise % 4), 1);
        }
        if (noise % 2 === 0) {
            ctx.fillStyle = '#c59a76';
            ctx.fillRect(x + (noise % 9) + 1, y + ((noise >> 2) % 7) + 2, 2, 1);
        }
    }

    _drawBurntGround(ctx, x, y, noise, dark, time) {
        const col = x / TILE, row = y / TILE;
        const ember = Math.sin(time * 2.6 + x * 0.05 + y * 0.04) * 0.5 + 0.5;
        ctx.fillStyle = dark ? '#4a1d14' : '#8c3a22';
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware ledge shadow: full band only at terrain step edges;
        // interior tiles get a faint jittered sliver to prevent 16px striping.
        const selfTile = this.tileAt(col, row);
        if (this.tileAt(col, row + 1) !== selfTile) {
            ctx.fillStyle = dark ? '#2a0e08' : '#5a2016';
            ctx.fillRect(x, y + 10, TILE, 6);
        } else {
            ctx.fillStyle = dark ? 'rgba(42, 14, 8, 0.28)' : 'rgba(90, 32, 22, 0.28)';
            ctx.fillRect(x + (noise % 5), y + 12 + (noise % 3), TILE - 4 - (noise % 5), 2);
        }
        // Top ember-glow line: jittered + skipped on a third of tiles.
        if (noise % 3 !== 2) {
            ctx.fillStyle = dark ? '#b8482a' : '#ff7a4a';
            ctx.fillRect(x + 1 + (noise % 3), y + 3, TILE - 3 - (noise % 3), 1);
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
            ctx.fillStyle = '#3a1a10';
            ctx.fillRect(x, y + 10, TILE, 6);
        } else {
            ctx.fillStyle = 'rgba(58, 26, 16, 0.28)';
            ctx.fillRect(x + (noise % 5), y + 12 + (noise % 3), TILE - 4 - (noise % 5), 2);
        }
        // Top highlight: jittered + skipped on a third of tiles.
        if (noise % 3 !== 2) {
            ctx.fillStyle = '#c25538';
            ctx.fillRect(x + 2 + (noise % 3), y + 3, TILE - 5 - (noise % 3), 1);
        }
        if (noise % 3 === 0) {
            ctx.fillStyle = '#ffaa6a';
            ctx.fillRect(x + (noise % 9) + 1, y + ((noise >> 2) % 6) + 4, 1, 1);
        }
    }

    _drawSteppeGround(ctx, x, y, noise, dark) {
        const col = x / TILE, row = y / TILE;
        ctx.fillStyle = dark ? '#6e6240' : '#a69864';
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware ledge shadow: full band only at terrain step edges;
        // interior tiles get a faint jittered sliver to prevent 16px striping.
        const selfTile = this.tileAt(col, row);
        if (this.tileAt(col, row + 1) !== selfTile) {
            ctx.fillStyle = dark ? '#4c4530' : '#7e734a';
            ctx.fillRect(x, y + 10, TILE, 6);
        } else {
            ctx.fillStyle = dark ? 'rgba(76, 69, 48, 0.28)' : 'rgba(126, 115, 74, 0.28)';
            ctx.fillRect(x + (noise % 5), y + 12 + (noise % 3), TILE - 4 - (noise % 5), 2);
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
            ctx.fillStyle = '#5e4f30';
            ctx.fillRect(x, y + 10, TILE, 6);
        } else {
            ctx.fillStyle = 'rgba(94, 79, 48, 0.28)';
            ctx.fillRect(x + (noise % 5), y + 12 + (noise % 3), TILE - 4 - (noise % 5), 2);
        }
        // Top highlight: jittered + skipped on a third of tiles.
        if (noise % 3 !== 2) {
            ctx.fillStyle = '#b9a668';
            ctx.fillRect(x + 2 + (noise % 3), y + 3, TILE - 5 - (noise % 3), 1);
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
            ctx.fillStyle = '#8d4e34';
            ctx.fillRect(x, y + 10, TILE, 6);
        } else {
            ctx.fillStyle = 'rgba(141, 78, 52, 0.28)';
            ctx.fillRect(x + (noise % 5), y + 12 + (noise % 3), TILE - 4 - (noise % 5), 2);
        }
        // Top highlight: jittered + skipped on a third of tiles.
        if (noise % 3 !== 2) {
            ctx.fillStyle = '#f7b879';
            ctx.fillRect(x + 2 + (noise % 3), y + 3, TILE - 5 - (noise % 3), 1);
        }
    }

    _drawSaltPath(ctx, x, y, noise, time) {
        const col = x / TILE, row = y / TILE;
        const pulse = Math.sin(time * 2.2 + x * 0.05 + y * 0.03) * 0.5 + 0.5;
        ctx.fillStyle = '#ebf7ff';
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware rut shadow: full band only where path ends below;
        // interior tiles get a faint jittered sliver to prevent 16px striping.
        if (this.tileAt(col, row + 1) !== 5) {
            ctx.fillStyle = '#a9d6ff';
            ctx.fillRect(x, y + 11, TILE, 5);
        } else {
            ctx.fillStyle = 'rgba(169, 214, 255, 0.28)';
            ctx.fillRect(x + (noise % 5), y + 12 + (noise % 3), TILE - 4 - (noise % 5), 2);
        }
        // Top shimmer highlight: jittered + skipped on a third of tiles.
        if (noise % 3 !== 2) {
            ctx.fillStyle = `rgba(255, 255, 255, ${0.2 + pulse * 0.24})`;
            ctx.fillRect(x + 1 + (noise % 3), y + 2, TILE - 2 - (noise % 3), 2);
        }
        if (noise % 3 === 0) {
            ctx.fillStyle = `rgba(255, 255, 255, ${0.2 + pulse * 0.24})`;
            ctx.fillRect(x + 3, y + 7, TILE - 6, 1);
        }
    }

    _drawTropicsPath(ctx, x, y) {
        ctx.fillStyle = '#789b70';
        ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = '#536c54';
        ctx.fillRect(x, y + 10, TILE, 6);
        ctx.fillStyle = '#a5c29f';
        ctx.fillRect(x + 1, y + 2, TILE - 3, 1);
    }

    _drawLilyPadTile(ctx, x, y, noise, time) {
        const bob = Math.sin(time * 3 + noise * 0.2) * 0.5 + 0.5;
        ctx.fillStyle = '#0f7b86';
        ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = '#2e9f52';
        ctx.fillRect(x + 1, y + 2, TILE - 3, TILE - 5);
        ctx.fillStyle = '#ff69cb';
        ctx.fillRect(x + 2, y + TILE - 5, TILE - 6, 2);
        ctx.fillStyle = '#76d96d';
        ctx.fillRect(x + 4, y + 4, TILE - 8, TILE - 8);
        ctx.fillStyle = `rgba(255, 255, 255, ${0.12 + bob * 0.08})`;
        ctx.fillRect(x + 3, y + 4, 4, 1);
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
            // Drowned-cathedral wall — wet teal stone with cyan moss.
            ctx.fillStyle = '#152932';
            ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = '#2d4d57';
            ctx.fillRect(x + 1, y + 2, TILE - 2, TILE - 4);
            ctx.fillStyle = '#4c7886';
            ctx.fillRect(x + 2, y + 3, TILE - 4, 3);
            ctx.fillStyle = '#7fe5ff';
            ctx.fillRect(x + 4, y + 6, 2, 1);
            ctx.fillRect(x + TILE - 6, y + 9, 2, 1);
            if (noise % 5 === 0) {
                ctx.fillStyle = '#0d1a1f';
                ctx.fillRect(x + 5, y + 11, 2, 2);
            }
        } else {
            ctx.fillStyle = '#5b4b40';
            ctx.fillRect(x + 2, y + 4, 12, 10);
            ctx.fillStyle = '#8b7055';
            ctx.fillRect(x + 3, y + 5, 10, 7);
            ctx.fillStyle = '#d2b186';
            ctx.fillRect(x + 6, y + 6, 4, 3);
        }
        if (noise % 4 === 0) {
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
        ctx.fillStyle = raised ? '#1c3a44' : '#13262e';
        ctx.fillRect(x, y, TILE, TILE);
        // Edge-aware ledge shadow: full band only at terrain step edges;
        // interior tiles get a faint jittered sliver to prevent 16px striping.
        const selfTile = this.tileAt(col, row);
        if (this.tileAt(col, row + 1) !== selfTile) {
            ctx.fillStyle = raised ? '#2c5563' : '#1e3a45';
            ctx.fillRect(x, y + 11, TILE, 5);
        } else {
            ctx.fillStyle = raised ? 'rgba(44, 85, 99, 0.28)' : 'rgba(30, 58, 69, 0.28)';
            ctx.fillRect(x + (noise % 5), y + 12 + (noise % 3), TILE - 4 - (noise % 5), 2);
        }
        // Inlay seam top: jittered + skipped on a third of tiles.
        if (noise % 3 !== 2) {
            ctx.fillStyle = raised ? '#4b7a8a' : '#284b58';
            ctx.fillRect(x + 1 + (noise % 3), y + 2, TILE - 2 - (noise % 3), 1);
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
        // Aether circuit — pulsing cyan inlay over wet stone.
        const pulse = Math.sin(time * 3.2 + x * 0.04 + y * 0.05) * 0.5 + 0.5;
        ctx.fillStyle = '#0e2129';
        ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = '#1e3f4b';
        ctx.fillRect(x, y + 11, TILE, 5);
        // The central glowing rune-line
        ctx.fillStyle = `rgba(127, 229, 255, ${0.55 + pulse * 0.35})`;
        ctx.fillRect(x + 2, y + 7, TILE - 4, 2);
        ctx.fillStyle = `rgba(220, 250, 255, ${0.25 + pulse * 0.45})`;
        ctx.fillRect(x + 4, y + 7, TILE - 8, 1);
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
        ctx.fillStyle = `rgba(56, 178, 200, ${0.10 + wave * 0.16})`;
        ctx.fillRect(x + 1, y + 5 + Math.round(wave * 2), TILE - 2, 1);
        ctx.fillStyle = `rgba(127, 229, 255, ${0.06 + wave * 0.12})`;
        ctx.fillRect(x + 3, y + 10, TILE - 6, 1);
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
        const fleck = Math.floor(time * 6 + row * 2 + col) % 5;
        const bead = Math.floor(time * 4 + this._hash(col, row)) % 10;
        const wet = biomeKey === 'driftmere'
            ? 'rgba(35, 82, 70, 0.22)'
            : biomeKey === 'tropics'
                ? 'rgba(22, 119, 105, 0.18)'
                : 'rgba(42, 74, 92, 0.20)';
        const foam = biomeKey === 'tropics'
            ? `rgba(180, 255, 244, ${0.16 + pulse * 0.1})`
            : biomeKey === 'driftmere'
                ? `rgba(196, 255, 240, ${0.14 + pulse * 0.1})`
                : `rgba(240, 248, 255, ${0.16 + pulse * 0.1})`;
        ctx.fillStyle = foam;
        if (this.tileAt(col, row - 1) <= 1) {
            ctx.fillStyle = wet;
            ctx.fillRect(x + 1, y, TILE - 2, 1);
            ctx.fillStyle = foam;
            ctx.fillRect(x + 1, y + 1, TILE - 2, 2);
            ctx.fillRect(x + 2 + fleck, y + 4, 4, 1);
            ctx.fillRect(x + 3 + bead, y + 3, 1, 1);
        }
        if (this.tileAt(col, row + 1) <= 1) {
            ctx.fillStyle = wet;
            ctx.fillRect(x + 1, y + TILE - 1, TILE - 2, 1);
            ctx.fillStyle = foam;
            ctx.fillRect(x + 1, y + TILE - 3, TILE - 2, 2);
            ctx.fillRect(x + 8 - fleck, y + TILE - 6, 4, 1);
            ctx.fillRect(x + 12 - bead, y + TILE - 5, 1, 1);
        }
        if (this.tileAt(col - 1, row) <= 1) {
            ctx.fillStyle = wet;
            ctx.fillRect(x, y + 1, 1, TILE - 2);
            ctx.fillStyle = foam;
            ctx.fillRect(x + 1, y + 1, 2, TILE - 2);
            ctx.fillRect(x + 4, y + 3 + fleck, 1, 4);
            ctx.fillRect(x + 3, y + 3 + bead, 1, 1);
        }
        if (this.tileAt(col + 1, row) <= 1) {
            ctx.fillStyle = wet;
            ctx.fillRect(x + TILE - 1, y + 1, 1, TILE - 2);
            ctx.fillStyle = foam;
            ctx.fillRect(x + TILE - 3, y + 1, 2, TILE - 2);
            ctx.fillRect(x + TILE - 6, y + 8 - fleck, 1, 4);
            ctx.fillRect(x + TILE - 4, y + 12 - bead, 1, 1);
        }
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
