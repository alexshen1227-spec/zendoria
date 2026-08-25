import { NATIVE_WIDTH, NATIVE_HEIGHT, SCALE, TILE } from './constants.js?v=20260525-r11-followup';
import { Input } from './input.js?v=20260525-r11-followup';
import { Player } from './player.js?v=20260824-visual-r25';
import { Camera } from './camera.js?v=20260824-visual-r25';
import { World } from './world.js?v=20260824-visual-r25';
import { CinematicRunner } from './cinematic.js?v=20260824-visual-r25';
import { createEnemy, normalizeEnemyKind } from './enemy.js?v=20260824-visual-r25';
import { Elara, Boatman, AmbientNpc } from './npc.js?v=20260529-npc';
import { Boat } from './boat.js?v=20260525-r11-followup';
import { Tombstone } from './tombstone.js?v=20260525-r11-followup';
import { Portal } from './portal.js?v=20260527-r2-portal-state';
import { TreasureChest } from './treasureChest.js?v=20260525-r11-followup';
import { Pillar } from './pillar.js?v=20260525-r11-followup';
import { LoreStone, BuffShrine, CrystalCluster } from './exploration.js?v=20260527-r2-lore-nameplates';
import { AetherFont } from './aetherFont.js?v=20260525-r11-followup';
import { Mnemoforge } from './mnemoforge.js?v=20260525-r11-followup';
import { ListeningTile } from './listeningTile.js?v=20260525-r11-followup';
import { WorldState } from './worldState.js?v=20260528-overhaul';
import {
    Inventory,
    ItemPickup,
    useItem,
    getItemDef,
    ITEM_RARITY,
    drawItemIcon,
} from './items.js?v=20260528-overhaul';
import { encodeSave, decodeSave } from './saveCodec.js?v=20260528-overhaul';
import { computeShakeOffset } from './screenShake.js?v=20260528-overhaul';
import { healSparkle } from './particleFx.js?v=20260528-overhaul';
import { SfxManager } from './sfxPool.js?v=20260528-overhaul';
import { EcosystemManager, makeRng } from './ecosystem.js?v=20260529-eco-e';
import { GameClock } from './gameClock.js?v=20260528-overhaul';
import { Wildlife, WILDLIFE_SPECIES } from './wildlife.js?v=20260529-eco-g';
import {
    MAX_PLAYER_LEVEL,
    SKILLS,
    SKILL_BY_ID,
    SKILL_COLUMNS,
    xpToNextLevel,
    PLAYER_WEAPONS,
    PLAYER_WEAPON_UPGRADES,
} from './player.js?v=20260824-visual-r25';

const DIALOG_SOUND_DURATION = 1.8; // seconds of text sound per line
const CHECKPOINTS_KEY = 'zendoria-checkpoints-v1';
const MAX_CHECKPOINTS = 6;

const DEATH_FADE_DURATION = 2.4; // seconds of slow fade in to "YOU DIED"
const DEATH_OUTFADE_DURATION = 0.8;
const DEATH_OPTIONS = ['quit', 'reload'];

const TITLE_MENU_STATE_SOURCES = {
    'new-game': 'assets/ui/menu_states/title-menu-new-game.png',
    load: 'assets/ui/menu_states/title-menu-load.png',
    options: 'assets/ui/menu_states/title-menu-options.png',
    exit: 'assets/ui/menu_states/title-menu-exit.png',
};

const TITLE_OPTION_KEYS = ['sound', 'hints'];
const PAUSE_MENU_KEYS = ['resume', 'sound', 'hints', 'reducedMotion', 'largeText', 'colorblind', 'motionSickness', 'subtitles', 'quietUi', 'controls', 'return-title'];

// Runtime composition profiles for the authored landmark family.  The art is
// intentionally varied, but every piece still needs to obey the same visual
// grammar in play: an honest ground footprint, breathing room, and a camera
// that reveals a location rather than centering an isolated sprite.  Keeping
// this policy here lets collision/world placement remain the source of truth.
const LANDMARK_SCENE_PROFILES = Object.freeze({
    starfallCrystalShrine: { site: 'sanctuary', footprintScale: 1.24, focusY: 0.44, openingBiasX: 48, openingBiasY: 4 },
    aethercapGrove: { site: 'grove', footprintScale: 1.18, focusY: 0.43 },
    driftwoodLanternArch: { site: 'threshold', footprintScale: 1.28, focusY: 0.47, openingBiasX: -38, openingBiasY: 7 },
    mossyTideObelisk: { site: 'sanctuary', footprintScale: 1.18, focusY: 0.44 },
    lanternCampPremium: { site: 'hearth', footprintScale: 1.18, focusY: 0.50 },
    keeperStatuePremium: { site: 'sanctuary', footprintScale: 1.18, focusY: 0.46 },
    windHarpSanctuary: { site: 'threshold', footprintScale: 1.30, focusY: 0.46 },
    moonLotusSanctuary: { site: 'water', footprintScale: 1.26, focusY: 0.46 },
    tropicsRuins: { site: 'ruin', footprintScale: 1.20, focusY: 0.45 },
    tropicsRuinWall: { site: 'ruin', footprintScale: 1.18, focusY: 0.48 },
    tropicsPalmGlow: { site: 'grove', footprintScale: 1.16, focusY: 0.48, focal: false },
    seaGlassClusterPremium: { site: 'water', footprintScale: 1.18, focusY: 0.46 },
    sunkenBrokenCompassPlinth: { site: 'sanctuary', footprintScale: 1.18, focusY: 0.48 },
    tidelightOrrery: { site: 'orrery', footprintScale: 1.30, focusY: 0.45 },
});

const LANDMARK_SITE_PALETTES = Object.freeze({
    // Every site colour comes directly from the same 32-colour Tideworn
    // runtime palette as terrain, characters, and premium sprites.  Earlier
    // near-matches (for example #60462f) created a second, subtly incompatible
    // material language precisely at each landmark's foundation.
    driftmere: { dark: '#193a2e', mid: '#3f6d4d', light: '#78a96b', accent: '#7fe8f2' },
    desert: { dark: '#5d372d', mid: '#8c4f3d', light: '#d8c7a2', accent: '#f4c66a' },
    canyon: { dark: '#3c2520', mid: '#8c4f3d', light: '#c66a2b', accent: '#f4c66a' },
    salt: { dark: '#1c4f72', mid: '#68777c', light: '#d8c7a2', accent: '#d8fff5' },
    tropics: { dark: '#193a2e', mid: '#3f6d4d', light: '#78a96b', accent: '#7fe8f2' },
    burnt: { dark: '#3c2520', mid: '#5d372d', light: '#c66a2b', accent: '#f4c66a' },
    steppe: { dark: '#3c2520', mid: '#557a4e', light: '#d8c7a2', accent: '#f4c66a' },
    ruins: { dark: '#0d2633', mid: '#2e4851', light: '#66d7c4', accent: '#d8fff5' },
});

// === Day/Night cycle =======================================================
// 8 minutes (480 s) for a full DAWN -> DAY -> DUSK -> NIGHT -> DAWN loop.
// Phases are 120 s each. Color stops are linearly interpolated between
// adjacent phases (with wrap from NIGHT back to DAWN), so transitions are
// smooth and there are no hard cuts.
//
// Palette inspiration (from the title screen): warm-orange galaxy + cool
// blue portal contrast. We pull dawn/dusk toward that warm side and night
// toward the cool cosmic side. Day stays mostly neutral so the existing
// art reads at full clarity. Night never goes black -- visibility is
// preserved per the spec; the night feel is mood, not punishment.
const DAY_CYCLE_DURATION = 480;          // seconds for a full cycle
const DAY_PHASE_DURATION = 120;          // seconds per phase
const DAY_PHASE_KEYS = ['DAWN', 'DAY', 'DUSK', 'NIGHT'];
// Each stop is the color at the START of that phase. Lerp between stops.
const DAY_PHASE_STOPS = [
    // DAWN -- warm dawn rose, slight residual cool from the night
    { r: 255, g: 160, b: 130, a: 0.10, night: 0.30 },
    // DAY -- nearly clear, faintly cool so daylight reads as midday
    { r: 220, g: 230, b: 255, a: 0.015, night: 0.0 },
    // DUSK -- burnt orange leaning magenta as we slide into night
    { r: 240, g: 130, b: 90, a: 0.13, night: 0.0 },
    // NIGHT -- deep cosmic blue-purple. Strongest overlay alpha but capped
    // around 0.40 so the world is still legible.
    { r: 40, g: 35, b: 95, a: 0.28, night: 1.0 },
];

function dayCyclePalette(cycleTime) {
    const t = ((cycleTime % DAY_CYCLE_DURATION) + DAY_CYCLE_DURATION) % DAY_CYCLE_DURATION;
    // Phase stops are placed at the MIDDLE of each phase window so each
    // phase has a meaningful feel-zone around its center. Interpolating
    // from start-of-phase would mean the "purest" night was a single
    // instant at t=360 followed by an immediate fade to dawn -- you'd
    // never get to live in the night for very long. This way the
    // night feel sits roughly t in [360, 480) with t=420 as the deepest
    // moment, and each adjacent phase blends into its neighbors at the
    // phase boundaries.
    const colorT = ((t - DAY_PHASE_DURATION / 2) + DAY_CYCLE_DURATION) % DAY_CYCLE_DURATION;
    const phaseFloat = colorT / DAY_PHASE_DURATION;
    const i = Math.floor(phaseFloat) % 4;
    const u = phaseFloat - Math.floor(phaseFloat);
    const a = DAY_PHASE_STOPS[i];
    const b = DAY_PHASE_STOPS[(i + 1) % 4];
    // phaseKey reflects which 120s window we're in by name (DAWN, DAY, etc.)
    // for HUD / save / debug. The COLOR uses the offset above.
    const nameIndex = Math.floor(t / DAY_PHASE_DURATION) % 4;
    return {
        r: Math.round(a.r + (b.r - a.r) * u),
        g: Math.round(a.g + (b.g - a.g) * u),
        b: Math.round(a.b + (b.b - a.b) * u),
        alpha: a.a + (b.a - a.a) * u,
        nightFactor: Math.max(0, Math.min(1, a.night + (b.night - a.night) * u)),
        phaseKey: DAY_PHASE_KEYS[nameIndex],
        phaseProgress: (t % DAY_PHASE_DURATION) / DAY_PHASE_DURATION,
    };
}

function rectsOverlap(a, b) {
    return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
    );
}

export class Game {
    constructor(canvas, assets) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.assets = assets;
        this.hudParticles = [];

        // Render to the widescreen native stage; CSS performs only the final
        // presentation scale so world and UI remain deterministic.
        this.canvas = canvas;
        canvas.width = NATIVE_WIDTH;
        canvas.height = NATIVE_HEIGHT;
        this._resizeCanvasToViewport();
        window.addEventListener('resize', () => this._resizeCanvasToViewport());

        canvas.addEventListener('pointermove', (event) => {
            if (!this.constellationOpen) return;
            const rect = canvas.getBoundingClientRect();
            const nativeX = ((event.clientX - rect.left) / rect.width) * NATIVE_WIDTH;
            const nativeY = ((event.clientY - rect.top) / rect.height) * NATIVE_HEIGHT;
            const stones = this._constellationStones || [];
            const viewW = NATIVE_WIDTH;
            const viewH = NATIVE_HEIGHT;
            const HOVER_DIST_SQ = 12 * 12; // 12px generous hover radius
            for (let i = 0; i < stones.length; i++) {
                const s = stones[i];
                if (!s.read) continue;
                const pos = this._constellationStarPosition(s.id, viewW, viewH);
                const dx = nativeX - pos.x;
                const dy = nativeY - pos.y;
                if (dx * dx + dy * dy <= HOVER_DIST_SQ) {
                    if (this.constellationFocus !== i) {
                        this.constellationFocus = i;
                        this._playBeep(580, 0.04, 'square', 0.05);
                    }
                    break;
                }
            }
        });

        this.ctx.imageSmoothingEnabled = false;

        this.input = new Input();
        this.camera = new Camera();
        this.cinematic = new CinematicRunner(this.camera);
        this.firstWardenHallRitualSeen = false;

        this.saveKey = 'zendoria-save-v1';
        this.settingsKey = 'zendoria-settings-v1';
        this.settings = this._loadSettings();
        this._applySettings();
        this._resetRunUnlocks();

        this.overlay = document.getElementById('game-overlay');
        this.titleHelp = document.querySelector('[data-loading-label]');
        this.titleModal = document.querySelector('[data-title-modal]');
        this.titleModalBanner = document.querySelector('[data-title-modal-banner]');
        this.titleModalTitle = document.querySelector('[data-title-modal-title]');
        this.titleModalBody = document.querySelector('[data-title-modal-body]');
        this.titleModalFoot = document.querySelector('[data-title-modal-foot]');
        this.titleSettingsPanel = document.querySelector('[data-title-settings]');

        this.titleMenuItems = [
            { action: 'new-game', key: 'new-game', help: 'NEW GAME: START A FRESH RUN ON DRIFTMERE ISLE.' },
            { action: 'load', key: 'load', help: 'LOAD GAME: RESTORE THE LATEST AUTOSAVE.' },
            { action: 'options', key: 'options', help: 'OPTIONS: TOGGLE SOUND AND OPENING HINTS.' },
            { action: 'exit', key: 'exit', help: 'EXIT: OPEN THE BROWSER-SAFE EXIT PANEL.' },
        ];

        this.titleMenuImage = document.querySelector('[data-title-menu-image]');
        this.titlePointerRows = {};
        for (let i = 0; i < this.titleMenuItems.length; i++) {
            const item = this.titleMenuItems[i];
            const row = document.querySelector(`[data-title-row="${item.key}"]`);
            this.titlePointerRows[item.key] = row;
            if (!row) continue;
            // Trackpad / mouse navigation: hovering a row sets the selection
            // (so the keyboard pointer follows the mouse), and clicking a row
            // activates that menu item the same as pressing Enter on it.
            // Source: P0-2 from 2026-04-27 round 3 playtest (Emmett).
            const targetIndex = i;
            row.addEventListener('mouseenter', () => {
                if (this.started || this.titleDialog) return;
                if (this.titleMenuIndex === targetIndex) return;
                this.titleMenuIndex = targetIndex;
                this._syncTitleMenu();
                this._playBeep(680, 0.05, 'square', 0.06);
            });
            row.addEventListener('click', () => {
                if (this.started || this.titleDialog) return;
                this.titleMenuIndex = targetIndex;
                this._syncTitleMenu();
                this._activateTitleSelection();
            });
        }

        this.titleOptionRows = {};
        this.titleOptionValues = {};

        for (const key of TITLE_OPTION_KEYS) {
            this.titleOptionRows[key] = document.querySelector(`[data-title-setting-row="${key}"]`);
            this.titleOptionValues[key] = document.querySelector(`[data-title-setting-value="${key}"]`);
        }

        this.deathOverlay = document.getElementById('death-overlay');
        this.deathImageQuit = document.querySelector('[data-death-image-quit]');
        this.deathImageReload = document.querySelector('[data-death-image-reload]');
        this.deathCheckpointsPanel = document.querySelector('[data-death-checkpoints]');
        this.deathCheckpointsList = document.querySelector('[data-death-checkpoints-list]');

        this.pauseOverlay = document.getElementById('pause-overlay');
        this.dialogOverlay = document.getElementById('dialog-overlay');
        this.dialogCanvas = document.querySelector('[data-dialog-canvas]');
        this.dialogContinue = document.querySelector('[data-dialog-continue]');
        this.dialogCanvasCtx = this.dialogCanvas ? this.dialogCanvas.getContext('2d') : null;
        this.dialogCanvasImage = null;

        if (this.dialogCanvasCtx) {
            this.dialogCanvasCtx.imageSmoothingEnabled = false;
        }

        this.pauseRows = {};
        this.pauseValues = {};
        this.pauseHelp = document.querySelector('[data-pause-help]');
        this.controlsPanel = document.querySelector('[data-controls-panel]');
        this.pauseSettingsPanel = document.querySelector('[data-pause-settings]');
        this.controlsOpen = false;

        for (let i = 0; i < PAUSE_MENU_KEYS.length; i++) {
            const key = PAUSE_MENU_KEYS[i];
            const row = document.querySelector(`[data-pause-row="${key}"]`);
            this.pauseRows[key] = row;
            this.pauseValues[key] = document.querySelector(`[data-pause-value="${key}"]`);

            if (row) {
                const targetIndex = i;
                row.addEventListener('mouseenter', () => {
                    if (!this.paused || this.controlsOpen) return;
                    if (this.pauseMenuIndex === targetIndex) return;
                    this.pauseMenuIndex = targetIndex;
                    this._syncPauseMenu();
                    this._playBeep(680, 0.05, 'square', 0.06);
                });

                row.addEventListener('click', () => {
                    if (!this.paused || this.controlsOpen) return;
                    this.pauseMenuIndex = targetIndex;
                    this._syncPauseMenu();
                    if (key === 'sound' || key === 'hints' ||
                        key === 'reducedMotion' || key === 'largeText' || key === 'colorblind' ||
                        key === 'motionSickness' || key === 'subtitles' || key === 'quietUi') {
                        this._togglePauseSetting(key);
                    } else if (key === 'resume') {
                        this._closePauseMenu();
                    } else if (key === 'controls') {
                        this._openControlsPanel();
                    } else if (key === 'return-title') {
                        this._closePauseMenu();
                        this._returnToTitle();
                    }
                });
            }
        }

        this.audioCtx = null;
        this.audioFadeHandles = {
            titleVoice: 0,
            gameMusic: 0,
            titleMusic: 0,
            desertMusic: 0,
            deathSound: 0,
        };

        this.titleVoice = this._createAudio(this.assets.titleVoiceSrc, false);
        this.gameMusic = this._createAudio(this.assets.gameMusicSrc, true);
        this.titleMusic = this._createAudio(this.assets.titleMusicSrc, true);
        this.textSound = this._createAudio(this.assets.textSoundSrc, true);
        this.desertMusic = this._createAudio(this.assets.desertMusicSrc, true);
        this.deathSound = this._createAudio(this.assets.deathSoundSrc, false);
        if (this.deathSound) this.deathSound.volume = 1;
        // Typewriter blip volume. The old text-sound.mp3 had a 3k/6kHz resonance
        // that hurt ears regardless of gain (0.35→0.10→0.03 never fixed it).
        // The sound itself is now a soft synthesized low-mid blip loop baked at
        // peak 0.186, so a normal listening level is safe and audible again.
        if (this.textSound) this.textSound.volume = 0.22;
        this.swordSlashSound = this._createAudio(this.assets.swordSlashSoundSrc, false);
        if (this.swordSlashSound) this.swordSlashSound.volume = 0.75;
        // Generalized pooled-SFX layer (js/sfxPool.js). Registers existing one-shots
        // and is the drop-in home for the AUDIO_WISH_LIST combat/UI sounds:
        //   this.sfx.register('hitFlesh', assets.hitFleshSrc, {size:4}); this.sfx.play('hitFlesh');
        // Existing slash/text/death playback paths are unchanged (no regression).
        this.sfx = new SfxManager();
        this.sfx.register('slash', this.assets.swordSlashSoundSrc, { size: 4, volume: 0.75 });
        this.sfx.register('text', this.assets.textSoundSrc, { size: 2, volume: 0.22 });
        this.sfx.register('death', this.assets.deathSoundSrc, { size: 1, volume: 0.8 });
        // Combat impact layer (pooled so rapid hits overlap cleanly).
        this.sfx.register('hitFlesh', this.assets.hitFleshSrc, { size: 5, volume: 0.5 });
        this.sfx.register('hitCrit', this.assets.hitCritSrc, { size: 4, volume: 0.6 });
        this.sfx.register('enemyPurge', this.assets.enemyPurgeSrc, { size: 4, volume: 0.55 });
        this.sfx.register('pickup', this.assets.pickupSrc, { size: 4, volume: 0.4 });
        this.sfx.setEnabled(this.settings.soundEnabled);
        this.sfx.preloadAll();
        this.titleMusicStarted = false;
        this.titleMusicFullVolume = 0.38;
        this.titleMusicDuckedVolume = 0.1;

        this.titleVoiceAttemptedAutoplay = false;
        this.titleVoiceNeedsGesture = false;
        this.titleVoiceGestureRetried = false;
        this.titleVoicePlayedThisPage = false;
        this.titleVoiceCanAttempt = this.settings.soundEnabled;
        this.titleVoiceStarted = false;
        this.wasShroudHour = false;
        this.listeningHumOscillator = null;
        this.listeningHumGainNode = null;

        if (this.titleVoice) {
            this.titleVoice.addEventListener('timeupdate', () => {
                if (this.started) return;
                if (!this.settings.subtitles || !this.titleVoiceStarted) return;
                const t = this.titleVoice.currentTime;
                let text = '';
                if (t >= 0 && t < 8.2) {
                    text = 'FOR A WORLD LOOSED FROM ITS ANCHORS, AND ONLY A STEP CLOSER TO THE VOID BELOW, A SWIRLING VORTEX...';
                } else if (t >= 8.2 && t < 16.5) {
                    text = 'UNSETTLED IN ITS PASSAGES OF PAST, SINCE A TRUE ADVENTURER IS SUMMONED WHERE YOU STAND NOW.';
                } else if (t >= 16.5 && t < 24.79) {
                    text = 'THE COSMOS IS COLD, AND IT SENDS YOU FORTH. GRAB YOUR BLADE, THE JOURNEY BEGINS.';
                }
                if (text && this.titleHelp) {
                    this.titleHelp.textContent = text;
                }
            });
            this.titleVoice.addEventListener('ended', () => {
                this.titleVoiceStarted = false;
                this.titleVoiceCanAttempt = false;
                this._unduckTitleMusic();
                this._syncTitleMenu();
            });
            this.titleVoice.addEventListener('error', () => {
                console.warn('Zendoria title voice failed to load.');
                this.titleVoiceStarted = false;
                this.titleVoiceNeedsGesture = false;
                this.titleVoiceCanAttempt = false;
                this._unduckTitleMusic();
                this._syncTitleMenu();
            });
        }

        if (this.gameMusic) {
            this.gameMusic.addEventListener('error', () => {
                console.warn('Zendoria game music failed to load.');
            });
        }

        if (this.titleMusic) {
            this.titleMusic.addEventListener('error', () => {
                console.warn('Zendoria title music failed to load.');
            });
        }

        if (this.desertMusic) {
            this.desertMusic.addEventListener('error', () => {
                console.warn('Zendoria desert music failed to load.');
            });
        }

        if (this.deathSound) {
            this.deathSound.addEventListener('error', () => {
                console.warn('Zendoria death sound failed to load.');
            });
        }

        if (this.swordSlashSound) {
            this.swordSlashSound.addEventListener('error', () => {
                console.warn('Zendoria sword slash sound failed to load.');
            });
        }

        // Round 5 (CC-57) — if a save exists, default the title cursor
        // to LOAD GAME instead of NEW GAME so returning players don't
        // have to navigate. New players still see NEW GAME highlighted.
        // The titleMenuItems order is [new-game, load, options, exit],
        // so index 1 is LOAD. Reads localStorage directly to avoid
        // calling _readSaveData() before saveKey property fully wires.
        let initialTitleIndex = 0;
        try {
            if (localStorage.getItem(this.saveKey)) initialTitleIndex = 1;
        } catch (_) { /* no-op */ }
        this.titleMenuIndex = initialTitleIndex;
        this.titleDialog = null;
        this.titleOptionIndex = 0;
        this.pauseMenuIndex = 0;

        this.started = false;
        this.paused = false;
        this.lastTime = 0;
        // Deterministic frame timing (js/gameClock.js). First extracted "engine"
        // module; clamps dt identically to the old inline math.
        this.clock = new GameClock();
        this.saveTimer = 0;

        this._resetSession();
        this._syncTitleMenu();
        this._syncPauseMenu();
        this._setupGestureUnlock();
    }

    run() {
        this.lastTime = performance.now();
        this.clock.reset(this.lastTime);
        this._attemptTitleVoiceAutoplay();
        this._setupAdminPanel();
        requestAnimationFrame((time) => this._loop(time));
    }

    _resizeCanvasToViewport() {
        // Prefer whole-number scaling at desktop sizes. At 1280x720 this is
        // a crisp 3x 1152x648 stage; at 1920x1080 it fills perfectly at 5x.
        // Small screens use the exact fit scale so the game remains playable.
        if (!this.canvas) return;
        const availW = Math.max(NATIVE_WIDTH, window.innerWidth);
        const availH = Math.max(NATIVE_HEIGHT, window.innerHeight);
        const fitScale = Math.min(availW / NATIVE_WIDTH, availH / NATIVE_HEIGHT);
        const wholeScale = Math.floor(fitScale);
        const scale = wholeScale >= 3 ? wholeScale : fitScale;
        const targetW = Math.floor(NATIVE_WIDTH * scale);
        const targetH = Math.floor(NATIVE_HEIGHT * scale);
        this.canvas.style.width = `${targetW}px`;
        this.canvas.style.height = `${targetH}px`;
    }

    _setupAdminPanel() {
        const panel = document.querySelector('[data-admin-panel]');
        if (!panel) return;
        // Gate admin behind ?dev=1 (or zendoria-dev-mode localStorage flag) so
        // itch.io / public players can't open the cheat panel with backtick.
        const params = new URLSearchParams(window.location.search);
        let devEnabled = params.get('dev') === '1';
        try { devEnabled = devEnabled || localStorage.getItem('zendoria-dev-mode') === 'true'; } catch (_) {}
        if (!devEnabled) {
            panel.classList.add('hidden');
            return;
        }
        this.adminPanel = panel;
        const closeBtn = panel.querySelector('[data-admin-close]');
        if (closeBtn) closeBtn.addEventListener('click', () => panel.classList.add('hidden'));
        const buttons = panel.querySelectorAll('[data-admin-action]');
        buttons.forEach((btn) => {
            btn.addEventListener('click', () => {
                const action = btn.getAttribute('data-admin-action');
                this._runAdminAction(action);
            });
        });
        window.addEventListener('keydown', (event) => {
            if (event.code === 'Backquote') {
                event.preventDefault();
                panel.classList.toggle('hidden');
            }
        });
    }

    _runAdminAction(action) {
        if (!this.player) return;
        const cheats = {
            maxLevel: () => {
                const target = MAX_PLAYER_LEVEL;
                while (this.player.level < target) {
                    const need = this.player.xpToNext - this.player.xp;
                    this._awardXp(Math.max(1, need), this.player.cx, this.player.cy - 12);
                }
                this.toast = `LEVEL MAX (${target}) GRANTED`;
                this.toastTimer = 2.4;
            },
            addSkillPoints: () => {
                this.player.skillPoints += 10;
                this.toast = '+10 SKILL POINTS';
                this.toastTimer = 1.8;
            },
            grantRelic: () => {
                this.hasLevelUpAbility = true;
                this.goliathsUnlocked = true;
                if (this.player.skillPoints < 1) this.player.skillPoints = Math.max(this.player.skillPoints, 1);
                this.toast = 'SUNKEN RELIC GRANTED';
                this.toastTimer = 1.8;
            },
            // Round 5 — grant all 3 Codex weapons + mark their chests opened
            // so the live realm reflects the unlock and saves persist it.
            grantWeapons: () => {
                const ids = ['amberwakeSpear', 'aetherStaff', 'voidGreatsword'];
                for (const id of ids) this.player.grantWeapon(id, { select: false });
                this.player.mana = this.player.maxMana;
                if (!this.weaponChestsOpened) this.weaponChestsOpened = {};
                // Round 6 — seed all weapon-chest IDs across realms so the
                // chest stays opened on realm switch. Without this, granting
                // weapons in driftmere left the frontier amberwake chest and
                // submerged aether/void chests rendering closed. Hardcoded
                // IDs match world.{amberwakeSpear,aetherStaff,voidGreatsword}
                // ChestSpawn.id constants.
                const allChestIds = ['amberwake-spear-chest', 'aether-staff-chest', 'void-greatsword-chest'];
                for (const id of allChestIds) this.weaponChestsOpened[id] = true;
                for (const chest of (this.weaponChests || [])) {
                    if (chest.payload && ids.includes(chest.payload)) {
                        chest.setOpened(true);
                    }
                }
                this.toast = 'ROUND 5 WEAPONS GRANTED, 1-4 TO SWITCH';
                this.toastTimer = 2.8;
            },
            grantMap: () => {
                this.hasMap = true;
                this.toast = 'WORLD MAP GRANTED, M TO OPEN';
                this.toastTimer = 1.8;
            },
            defeatSandworm: () => {
                this.bossDefeated.sandworm = true;
                // Keep the encounter state consistent with the persisted
                // defeat flag. Leaving bossState at "none"/"preparing"
                // allowed the all-pillars endgame cheat to immediately spawn
                // a second sandworm and re-lock the Tide Gate.
                this.bossState = 'defeated';
                this.bossTriggerTimer = 0;
                this.bossVictoryTimer = 0;
                if (this.sandwormBoss) {
                    this.sandwormBoss.health = 0;
                    this.sandwormBoss.state = 'dead';
                }
                this.toast = 'SANDWORM MARKED DEFEATED';
                this.toastTimer = 1.8;
            },
            grantBoat: () => {
                this.bossDefeated.sandworm = true;
                this._grantBoat();
            },
            healFull: () => {
                this.player.health = this.player.maxHealth;
                this.toast = 'FULL HEAL';
                this.toastTimer = 1.4;
            },
            killAllEnemies: () => {
                let n = 0;
                for (const e of this.enemies) {
                    if (e.isAlive && e.isAlive()) {
                        e.health = 0;
                        e.state = 'dead';
                        this._recordEnemySlain(e);
                        n++;
                    }
                }
                this.toast = `KILLED ${n} ENEMIES`;
                this.toastTimer = 1.6;
            },
            teleportBoatman: () => {
                if (!this.boatman) return;
                if (!this._placePlayerNear(this.boatman)) {
                    this.toast = 'NO ROOM NEAR BOATMAN';
                    this.toastTimer = 1.6;
                }
            },
            teleportBoat: () => {
                const target = this.boat || (this.world && this.world.boatSpawn ? { x: this.world.boatSpawn.x, y: this.world.boatSpawn.y, w: 28, h: 20 } : null);
                if (!target) return;
                if (!this._placePlayerNear(target)) {
                    this.toast = 'NO ROOM NEAR BOAT';
                    this.toastTimer = 1.6;
                }
            },
            teleportNextNpc: () => {
                if (!this.npcs || !this.npcs.length) return;
                const current = typeof this.adminNpcTeleportIndex === 'number' ? this.adminNpcTeleportIndex : -1;
                this.adminNpcTeleportIndex = (current + 1) % this.npcs.length;
                const target = this.npcs[this.adminNpcTeleportIndex];
                if (!this._placePlayerNear(target)) {
                    this.toast = `NO ROOM NEAR ${target.name.toUpperCase()}`;
                    this.toastTimer = 1.6;
                    return;
                }
                this.toast = `TELEPORTED TO ${target.name.toUpperCase()}`;
                this.toastTimer = 1.6;
            },
            // Cross-realm dev teleport — cycles driftmere → frontier → submerged → driftmere.
            // Mirrors the in-game portal switch but skips all gating + boss
            // checks. Useful for QA + the Round 4 playtest harness.
            teleportRealm: () => {
                const order = ['driftmere', 'frontier', 'submerged'];
                const current = this.currentRealmId || 'driftmere';
                const idx = Math.max(0, order.indexOf(current));
                const next = order[(idx + 1) % order.length];
                this._switchRealm(next, 'start');
                this.toast = `DEV TELEPORT: ${next.toUpperCase()}`;
                this.toastTimer = 1.8;
            },
            // Defeat sandworm + grant all flags needed for the endgame portal.
            primeEndgame: () => {
                this._runAdminAction('grantRelic');
                this._runAdminAction('defeatSandworm');
                // Topple every pillar in the current realm so the submerged
                // Tide Gate becomes activatable.
                for (const pillar of (this.pillars || [])) {
                    while (!pillar.destroyed) {
                        const res = pillar.takeHit(99);
                        if (!res || !res.landed) break;
                    }
                }
                this.toast = 'ENDGAME PRIMED: TIDE GATE OPEN';
                this.toastTimer = 2.6;
            },
            grantAll: () => {
                this._runAdminAction('defeatSandworm');
                this._runAdminAction('grantRelic');
                this._runAdminAction('grantMap');
                this._runAdminAction('grantBoat');
                this._runAdminAction('addSkillPoints');
                this._runAdminAction('maxLevel');
                this._runAdminAction('grantWeapons');
                this._runAdminAction('healFull');
                this.toast = 'ALL CHEATS APPLIED';
                this.toastTimer = 2.4;
            },
        };
        const fn = cheats[action];
        if (fn) {
            fn();
            this._refreshEntityColliders();
        }
    }

    _setupGestureUnlock() {
        let unlocked = false;
        const unlock = () => {
            if (this.audioCtx && this.audioCtx.state === 'suspended') {
                this.audioCtx.resume().catch(() => {});
            }
            if (!this.started && this.settings.soundEnabled) {
                this._startTitleMusic();
            }
            if (
                !this.started &&
                !this.titleVoicePlayedThisPage &&
                this.titleVoiceCanAttempt &&
                this.settings.soundEnabled
            ) {
                this._startTitleVoice(true);
            }
            if (!unlocked) {
                unlocked = true;
                // First gesture has fired — unsubscribe so we don't re-trigger
                // title music/voice on every subsequent click or keypress.
                window.removeEventListener('keydown', unlock);
                window.removeEventListener('pointerdown', unlock);
            }
        };
        window.addEventListener('keydown', unlock);
        window.addEventListener('pointerdown', unlock);

        this.titleDebug = document.querySelector('[data-title-debug]');
        window.addEventListener('keydown', (event) => {
            if (this.titleDebug) {
                this.titleDebug.textContent = `v6 key=${event.code}`;
            }
            if (this.started || this.titleDialog) return;

            switch (event.code) {
                case 'ArrowUp':
                case 'KeyW':
                    event.preventDefault();
                    this._moveTitleSelection(-1);
                    break;
                case 'ArrowDown':
                case 'KeyS':
                    event.preventDefault();
                    this._moveTitleSelection(1);
                    break;
                case 'Enter':
                case 'Space':
                    event.preventDefault();
                    this._activateTitleSelection();
                    break;
                default:
                    break;
            }
        });
    }

    _loop(now) {
        try {
            this._loopInner(now);
        } catch (err) {
            // Surface the failure but keep the rAF chain alive so a single bad
            // frame doesn't black-screen the game.
            console.error('Zendoria: frame error', err);
            this._loopErrorCount = (this._loopErrorCount || 0) + 1;
            if (this._loopErrorCount > 30) {
                console.error('Zendoria: too many frame errors, halting loop.');
                return;
            }
            try { this.input?.endFrame(); } catch (_) { /* ignore */ }
            requestAnimationFrame((time) => this._loop(time));
        }
    }

    _loopInner(now) {
        // dt via the GameClock module (identical clamp); lastTime kept in sync.
        const dt = this.clock.tick(now);
        this.lastTime = now;

        if (!this.started) {
            if (this.ambientSynth) this._stopAmbientSynth();
            this._updateTitleInput();
            this.input.endFrame();
            this._render();
            requestAnimationFrame((time) => this._loop(time));
            return;
        }

        this._updateAmbientSynth(dt);

        if (this.deathState) {
            this._updateDeathState(dt);
            this.input.endFrame();
            this._render();
            requestAnimationFrame((time) => this._loop(time));
            return;
        }

        // Esc is context-aware: it should close whatever overlay is currently
        // on top before opening the pause menu. Otherwise pressing Esc while
        // the world map is open stacks Settings on top of the map and
        // resuming leaves the map still open beneath -- confusing UX.
        if (!this.paused && this.input.wasPressed('Escape')) {
            // Cinematics and ending cards have their own deliberate input
            // language. Ignore Escape here so Settings cannot stack over and
            // freeze a presentation that intentionally hides normal UI.
            if (this.endingState || (this.cinematic && this.cinematic.active)) {
                this.input.endFrame();
                this._render();
                requestAnimationFrame((time) => this._loop(time));
                return;
            }
            if (this.worldMapOpen) {
                this._closeWorldMap();
                this.input.endFrame();
                this._render();
                requestAnimationFrame((time) => this._loop(time));
                return;
            }
            if (this.inventoryOpen) {
                this._closeInventory();
                this.input.endFrame();
                this._render();
                requestAnimationFrame((time) => this._loop(time));
                return;
            }
            // Round 8 — close constellation on Escape before opening pause.
            if (this.constellationOpen) {
                this._closeConstellation();
                this.input.endFrame();
                this._render();
                requestAnimationFrame((time) => this._loop(time));
                return;
            }
            if (this.skillTreeOpen) {
                this._closeSkillTree();
                this.input.endFrame();
                this._render();
                requestAnimationFrame((time) => this._loop(time));
                return;
            }
            // Reward popups already define Escape as close. Route the key to
            // that handler before the global pause action so the two overlays
            // can never be visible at once.
            if (this.rewardPopup) {
                this._updateRewardPopup();
                this.input.endFrame();
                this._render();
                requestAnimationFrame((time) => this._loop(time));
                return;
            }
            this._openPauseMenu();
            this.input.endFrame();
            this._render();
            requestAnimationFrame((time) => this._loop(time));
            return;
        }

        if (this.paused) {
            this._updatePauseInput();
            this.input.endFrame();
            this._render();
            requestAnimationFrame((time) => this._loop(time));
            return;
        }

        if (this.worldMapOpen) {
            this._updateWorldMap();
            this.input.endFrame();
            this._render();
            requestAnimationFrame((time) => this._loop(time));
            return;
        }

        if (this.inventoryOpen) {
            this.gameTime += dt;
            this._updateInventory(dt);
            this.input.endFrame();
            this._render();
            requestAnimationFrame((time) => this._loop(time));
            return;
        }

        // Round 8 — Pit Turn 2. Constellation freezes the world like the
        // world map; only navigation input ticks.
        if (this.constellationOpen) {
            this.gameTime += dt;  // gameTime still ticks so focus pulse animates
            this._updateConstellation();
            this.input.endFrame();
            this._render();
            requestAnimationFrame((time) => this._loop(time));
            return;
        }

        if (this.skillTreeOpen) {
            this.gameTime += dt;
            this._updateSkillTree(dt);
            this.input.endFrame();
            this._render();
            requestAnimationFrame((time) => this._loop(time));
            return;
        }

        this.gameTime += dt;
        this.dtLastFrame = dt;
        this._update(dt);
        this._render();

        this.input.endFrame();
        requestAnimationFrame((time) => this._loop(time));
    }

    _resetSession() {
        this.currentRealmId = 'driftmere';
        // Central world-state layer (flags / counters / quests / dialogue tokens).
        // Additive: existing flat flags on `this` still work; new content can be
        // authored against this. Reset per run alongside the entity arrays.
        this.worldState = new WorldState();
        // Item framework (js/items.js): a persistent inventory + transient
        // in-world drops. Additive; does not touch the weapon-chest system.
        this.inventory = new Inventory();
        // A small field kit makes the inventory useful from the first minute;
        // save restore replaces these slots for established players.
        this.inventory.add('foamBread', 2);
        this.inventory.add('tideHerb', 1);
        this.itemDrops = [];
        this.inventoryOpen = false;
        this.inventoryFocus = 0;
        this.inventoryMessage = '';
        this.inventoryMessageTimer = 0;
        // Living-world background sim (js/ecosystem.js): weather, town economy
        // (supply/demand prices), off-screen faction skirmishes, NPC daily-schedule
        // utility AI, and context-aware chatter. Deterministic per seed. Drives the
        // visible chatter bubbles; full wildlife/NPC embodiment is sim-ready (see file).
        this.ecosystem = new EcosystemManager({ seed: 1337 });
        this.chatterBubbles = [];
        this._chatterTimer = 6;
        // Ambient wildlife (js/wildlife.js): bioluminescent critters that flock,
        // keep a skittish distance from the player, and bloom at night / thin in rain.
        this.wildlife = new Wildlife(makeRng(0x71de), WILDLIFE_SPECIES.driftmere);
        this.realmStates = {};
        this.world = null;
        this.player = null;
        this.portals = [];
        this.enemies = [];
        this.enemySpawnNodes = [];
        this.elara = null;
        this.boatman = null;
        this.npcs = [];
        this.boat = null;
        this.ridingBoat = false;
        this.hasTalkedToBoatman = false;
        this.hasBoat = false;
        this.tombstone = null;
        this.treasureChest = null;
        this.pillars = [];
        this.loreStones = [];
        this.shrines = [];
        this.aetherFonts = [];
        this.mnemoforges = [];
        this.crystals = [];
        this.listeningTiles = [];
        // Round 8 — Lighthouse Turn 1. Set when the player has listened
        // to all three memories in "The Hour Between." Subtly modifies
        // the Tidewarden fight via TidewardenBoss.telegraphData.
        this.tidewardenEcho = false;
        // Brief freeze (~1.5s) after the 3rd memory completes. No HUD
        // overlay, no dimming — the player simply cannot move while the
        // world holds its breath. Vetoed Ephren's HUD-dim per Lighthouse
        // Keeper note: announcing the moment with chrome contradicts it.
        this._lighthouseQuietTimer = 0;
        this.activeLoreReadout = null;
        // Round 8 — list of live Tidewarden recognition telegraphs. Each
        // is { x, y, radius, life, age }. Aged in the per-frame update
        // and drawn from the entity-sort pass.
        this.tidewardenTelegraphs = [];
        // Round 8 — Pit Turn 2. The Constellation of Stones — a star-chart
        // pause overlay listing every lore stone the player has read across
        // realms. Toggled with KeyT (when the player has read >= 1 stone).
        // Visual layout is keyed deterministically off stone ids; lines
        // appear when both endpoints of a thematic group are read.
        this.constellationOpen = false;
        this.constellationFocus = 0;
        this.constellationOpenedOnce = false;
        // Round 8 — Lighthouse Turn 3. "The Last Stone." When the player
        // has done everything (all stones read + Tidewarden defeated +
        // constellation opened), rereading the WEATHERED STELE (the first
        // lore stone in Driftmere) one more time shows a NEW body — a
        // one-time acknowledgement by the Isle. After it's seen, this
        // flag flips and subsequent reads revert to the original.
        this.lastStoneEchoed = false;
        this.sandwormBoss = null;
        this.bossState = 'none';
        this.bossTriggerTimer = 0;
        this.bossHpFlash = 0;
        this.groundShakeTimer = 0;
        this.bossVictoryTimer = 0;
        this.bossDefeated = { sandworm: false, tidewarden: false };
        this.tidewardenBoss = null;
        // Ending sequence — null = inactive; 'cutscene' = scrolling pages;
        // 'credits' = scrolling credits; 'epilogue' = static final card.
        this.endingState = null;
        this.endingPage = 0;
        this.endingPageTimer = 0;
        this.endingFadeIn = 0;
        this.gameTime = 0;
        // Day/night cycle position in seconds (0..DAY_CYCLE_DURATION). Fresh
        // game starts at the DAY phase (mid-cycle from DAWN) so first-time
        // players see a clean readable world before the cycle drifts. Persists
        // across save/load.
        this.dayCycleTime = DAY_PHASE_DURATION; // start of DAY phase
        this.screenShake = 0;
        this.firstWardenHallRitualSeen = false;

        // Ouroboros Tremor — ambient world-event. Every ~2–5 minutes the
        // World-Coil Wormp stirs, the ground shudders, and Boneglass shards
        // surface briefly for the player to harvest.
        // Cadence is intentionally loose so players never time it.
        this.ouroborosNextTremor = this._rollOuroborosInterval(90); // first one 1.5–2.5 min in
        this.ouroborosTremorTimer = 0;       // shake duration currently active
        this.ouroborosTremorMax = 1.8;        // seconds the full tremor lasts
        this.boneglassShards = [];            // [{x,y,life,maxLife,vy,phase}]

        this.objectiveTimer = 8;
        // When the OBJECTIVE text changes, pulse the HUD panel for ~2.5s
        // so the player notices the new objective. Three humans (Mom,
        // Victor, Cheese) reported losing track of where to go next.
        // Source: P0-3 from 2026-04-27 round 3 playtest.
        this.lastObjectiveText = null;
        this.objectivePulseTimer = 0;
        this.toast = '';
        this.toastTimer = 0;
        this.landmarkDiscovery = null;
        this._factionToastCooldown = 12; // grace before the first clash callout
        // Important toast: a separate, larger, center-screen banner used
        // for gating messages the player MUST notice (e.g. boatman blocked
        // by sandworm fight). Reserved for must-read prompts so the regular
        // toast slot stays useful for fast feedback.
        // Source: P0-5 from 2026-04-26 playtest meta-analysis.
        this.importantToast = '';
        this.importantToastTimer = 0;
        this.hasReachedCanyons = false;
        this.hasReachedSaltFlats = false;
        this.hasReachedTropics = false;
        this.enemyKillCounts = { total: 0, kinds: {}, biomes: {} };
        this.saveTimer = 0;
        // Run stats — total seconds the player has actually been in-game
        // (paused / title / dialog time excluded). Surfaced on pause menu.
        this.runStats = { secondsPlayed: 0, deaths: 0, bossKills: 0 };

        this.hasMap = false;
        this.hasTalkedToElara = false;
        this.hasSeenEnemy = false;
        // Set true the first time the player opens the pause menu. Used
        // by the HUD to drop the redundant 'ESC MENU' reminder line once
        // the player has actually used Esc. Source: P1-6 from playtest meta.
        this.hasOpenedPauseMenu = false;
        this.dialog = null;
        this.rewardPopup = null;

        this.worldMapCache = null;
        this.worldMapOpen = false;
        this.worldMapMode = 'relative';
        this.deathState = null;

        this.xpPopups = [];
        this.particles = [];
        // Looksmaxx (Agent 2, R12): brief screen-space jagged-bolt VFX on
        // crit hits and other high-impact moments. Each entry is
        // { x, y, life, maxLife, bolts: [[{x,y},...], ...], color, scale }.
        // Drawn additively in the particle pass; pure visual, no physics.
        this.critFlashes = [];
        this.projectiles = [];
        this.swingFx = [];
        // Round 5 — tracks which weapon chests the player has already
        // opened. Keyed by chest id (e.g. 'amberwake-spear-chest'). Drives
        // both the chest's `opened` visual and the unlock-once gating.
        this.weaponChests = [];
        this.weaponChestsOpened = {};
        this.damageNumbers = [];
        this.lowHealthPulse = 0;
        this.hitStopTimer = 0;
        this.weaponIconPulse = 0;
        this.hpDamageFlash = 0;
        this.visualMana = 0;
        // R11 cinematic-redo: realm-transition fade. When a portal triggers
        // _switchRealm, we play a 0.4s black fade-out, do the swap at peak,
        // then 0.5s fade-in. Shape:
        //   { phase: 'out' | 'in', t, outDuration, inDuration,
        //     targetRealmId, arrivalKey }
        // Null when no transition in flight.
        this.realmFade = null;
        // Save-confirm flash: brief HUD-corner indicator after _saveGame.
        // Set to 1.0 when a save lands, decays to 0 over ~1.5s.
        this.saveFlashTimer = 0;
        this.levelUpAnim = null;
        this.levelUpFlash = 0;
        this.levelUpRings = [];
        this.expBarPulse = 0;
        this.skillTreeOpen = false;
        this.skillTreeSelection = { column: 1, row: 0 };
        this.skillSpendFlash = 0;
        this.skillUpgradeShines = {};
        this.skillTreeIntro = 0;
        this.skillHintPulse = 0;
        this.firstPointNotified = false;

        this._syncAbilityLockedRows();
        this._loadRealm('driftmere', 'start', { createPlayer: true, forceFresh: true });
    }

    _syncAbilityLockedRows() {
        const row = document.querySelector('[data-controls-row="ability-skilltree"]');
        if (row) row.classList.toggle('ability-locked', !this.hasLevelUpAbility);
    }

    _refreshEntityColliders() {
        const colliders = [];
        if (this.elara) colliders.push(this.elara.getCollider());
        if (this.boatman) colliders.push(this.boatman.getCollider());
        for (const npc of (this.npcs || [])) colliders.push(npc.getCollider());
        if (this.boat && !this.ridingBoat) colliders.push(this.boat.getCollider());
        if (this.tombstone) colliders.push(this.tombstone.getCollider());
        if (this.treasureChest) colliders.push(this.treasureChest.getCollider());
        for (const chest of (this.weaponChests || [])) colliders.push(chest.getCollider());
        if (this.pillars) {
            for (const pillar of this.pillars) {
                const c = pillar.getCollider();
                if (c) colliders.push(c);
            }
        }
        for (const stone of this.loreStones) colliders.push(stone.getCollider());
        for (const shrine of this.shrines) colliders.push(shrine.getCollider());
        for (const font of (this.aetherFonts || [])) {
            const c = font.getCollider();
            if (c) colliders.push(c);
        }
        for (const altar of (this.mnemoforges || [])) {
            const c = altar.getCollider();
            if (c) colliders.push(c);
        }
        for (const crystal of this.crystals) {
            const c = crystal.getCollider();
            if (c) colliders.push(c);
        }
        if (this.portals) {
            for (const portal of this.portals) {
                if (portal.getCollider) colliders.push(portal.getCollider());
            }
        }
        this.world.setEntityColliders(colliders);
    }

    _createEnemies(savedEnemies = null) {
        if (!savedEnemies) {
            return this.world.fixedEnemySpawns
                .filter((spawn) => spawn.kind !== 'goliath' || this.goliathsUnlocked)
                .map((spawn) => this._spawnEnemy(spawn));
        }

        return savedEnemies
            .filter((enemy) => enemy && enemy.alive && enemy.health > 0)
            .map((enemy) => {
                // Saved coordinates can predate terrain corrections. Route
                // them through the same full-hitbox resolver as fresh spawns
                // so a legacy save cannot resurrect an enemy in the sea or a
                // wall after the map has changed.
                const instance = this._spawnEnemy(enemy);
                instance.health = Math.max(1, Math.min(instance.maxHealth, enemy.health));
                instance.facingLeft = !!enemy.facingLeft;
                // Restore boss-specific state if present (segment HP / phase /
                // transition timer). Without this the boss heals on reload.
                if (enemy.state && typeof instance.restoreState === 'function') {
                    try { instance.restoreState(enemy.state); }
                    catch (_) { /* tolerate older save shapes */ }
                }
                return instance;
            });
    }

    _createSpawnNodesState() {
        return this.world.enemySpawnNodes.map((node, index) => ({
            ...node,
            timer: 7 + index * 3,
        }));
    }

    _spawnDeferredGoliaths() {
        if (this.currentRealmId !== 'frontier') return;
        const goliathSpawns = this.world.fixedEnemySpawns.filter((s) => s.kind === 'goliath');
        for (const spawn of goliathSpawns) {
            const already = this.enemies.some((e) =>
                e.kind === 'goliath' &&
                Math.abs(e.x - spawn.x) < 32 &&
                Math.abs(e.y - spawn.y) < 32);
            if (already) continue;
            const newGoliath = this._spawnEnemy(spawn);
            this.enemies.push(newGoliath);
            // Looksmaxx (Agent 3, R12): goliaths get a spawn flourish + a
            // small impact dust ring at their feet — they're heavy mobs, the
            // deferred-spawn moment should land like 'a hulk just unfolded'.
            if (typeof newGoliath.triggerSpawnFlourish === 'function') {
                newGoliath.triggerSpawnFlourish(0.7);
            }
            const gx = newGoliath.x + newGoliath.w / 2;
            const gy = newGoliath.y + newGoliath.h - 2;
            this._spawnParticles(gx, gy, {
                count: 12,
                angle: -Math.PI / 2,
                spread: Math.PI * 1.1,
                minSpeed: 18,
                maxSpeed: 50,
                friction: 0.9,
                gravity: 30,
                life: 0.7,
                colors: ['#caa86a', '#a37c44', '#cba078', 'rgba(202, 168, 106, 0.7)'],
                size: 2,
                shrink: true,
            });
        }
    }

    _spawnEnemy(spawnDef) {
        const enemy = createEnemy(
            normalizeEnemyKind(spawnDef?.kind),
            spawnDef?.x ?? 0,
            spawnDef?.y ?? 0,
            this.assets.enemySheets,
        );
        const hitbox = enemy.config.hitbox;
        const search = enemy.config.spawnSearch;
        const resolved = this.world.findOpenEntityPosition(
            enemy.x,
            enemy.y,
            hitbox.x,
            hitbox.y,
            hitbox.w,
            hitbox.h,
            search.maxRadius,
            search.step,
        );
        enemy.x = resolved.x;
        enemy.y = resolved.y;
        enemy.homeX = resolved.x;
        enemy.homeY = resolved.y;
        return enemy;
    }

    _spawnAmbientNpc(definition, savedState = null) {
        const npc = new AmbientNpc(definition, this.assets, savedState);
        const collider = npc.getCollider();
        const resolved = this.world.findOpenEntityPosition(
            npc.x,
            npc.y,
            collider.x - npc.x,
            collider.y - npc.y,
            collider.w,
            collider.h,
            48,
            8,
        );
        npc.x = resolved.x;
        npc.y = resolved.y;
        return npc;
    }

    _allPillarsDestroyed() {
        return this.pillars.length > 0 && this.pillars.every((p) => p.destroyed);
    }

    _pillarsRemaining() {
        return this.pillars.filter((p) => !p.destroyed).length;
    }

    _updateBossState(dt) {
        // Ground shake during emerge.
        if (this.groundShakeTimer > 0) {
            this.groundShakeTimer = Math.max(0, this.groundShakeTimer - dt);
            const intensity = Math.min(1.8, this.groundShakeTimer * 0.9);
            this.screenShake = Math.max(this.screenShake, intensity);
        }

        if (this.bossState === 'none'
            && this.currentRealmId === 'frontier'
            && this.hasLevelUpAbility
            && this._allPillarsDestroyed()
        ) {
            this.bossState = 'preparing';
            this.bossTriggerTimer = 3.2;
            this.groundShakeTimer = 3.2;
            this.toast = 'THE GROUND SHAKES BENEATH YOUR FEET';
            this.toastTimer = 3.4;
            this._playBeep(120, 0.6, 'sine', 0.25);
            this._playBeep(80, 0.9, 'sine', 0.2);
        }

        if (this.bossState === 'preparing') {
            this.bossTriggerTimer = Math.max(0, this.bossTriggerTimer - dt);
            // Looksmaxx (Agent 3, R12): periodic ground-shake dust around
            // the upcoming spawn point during the 3.2s preparing phase.
            // Reads as 'the worm is moving below the sand'.
            this._bossPrepareDustTimer = (this._bossPrepareDustTimer || 0) - dt;
            if (this._bossPrepareDustTimer <= 0 && this.world?.sandwormSpawn) {
                this._bossPrepareDustTimer = 0.18 + Math.random() * 0.12;
                const tx = this.world.sandwormSpawn.x;
                const ty = this.world.sandwormSpawn.y;
                // Spawn 2-3 dust puffs at random positions near the spawn.
                for (let i = 0; i < 3; i++) {
                    const dx = (Math.random() - 0.5) * 60;
                    const dy = (Math.random() - 0.5) * 30;
                    this._spawnParticles(tx + dx, ty + dy, {
                        count: 1,
                        angle: -Math.PI / 2,
                        spread: Math.PI * 0.4,
                        minSpeed: 10,
                        maxSpeed: 28,
                        friction: 0.92,
                        gravity: 24,
                        life: 0.7,
                        colors: ['#d8c79a', '#a89372', '#6a5a42', 'rgba(216, 199, 154, 0.7)'],
                        size: 1,
                        shrink: true,
                    });
                }
                // Tiny camera shake (escalates as we approach spawn).
                const intensity = 1 - (this.bossTriggerTimer / 3.2);
                this.screenShake = Math.max(this.screenShake, 0.25 + intensity * 0.5);
            }
            if (this.bossTriggerTimer === 0) {
                this._spawnSandwormBoss();
                this.bossState = 'fighting';
                this.toast = 'DEFEAT THE SAND WORM';
                this.toastTimer = 2.4;
                this.screenShake = Math.max(this.screenShake, 1.4);
                this._playBeep(180, 0.7, 'sawtooth', 0.24);
                this._playBeep(90, 1.0, 'sine', 0.2);
            }
        }

        if (this.bossState === 'fighting' && this.sandwormBoss) {
            if (this.bossHpFlash > 0) this.bossHpFlash = Math.max(0, this.bossHpFlash - dt);
            if (this.sandwormBoss.state === 'dead' || !this.sandwormBoss.isAlive()) {
                this.bossState = 'defeated';
                this.bossVictoryTimer = 4.0;
                this.toast = 'THE SAND WORM FALLS. AMBER CAPSTONES UNLOCKED.';
                this.toastTimer = 3.8;
                this.screenShake = Math.max(this.screenShake, 1.0);
                this._playBeep(960, 0.2, 'triangle', 0.22);
                this._playBeep(1280, 0.3, 'sine', 0.16);
                this.bossDefeated.sandworm = true;
                // Looksmaxx (Agent 3, R12): sandworm DEFEAT cinematic — on top
                // of the existing kill freeze + 8-bolt crit-flash from the
                // standard boss-kill path, fire a celebration shockwave.
                this.spawnPickupPulse(this.sandwormBoss.cx, this.sandwormBoss.cy, {
                    life: 1.4,
                    r0: 16,
                    r1: 120,
                    color: 'rgba(255, 224, 116, 0.95)',
                    secondary: 'rgba(255, 180, 80, 0.7)',
                    thickness: 3,
                });
                this._spawnCritFlash(this.sandwormBoss.cx, this.sandwormBoss.cy, {
                    life: 0.9,
                    color: '#ffe074',
                    scale: 4.5,
                    bolts: 14,
                });
                this._spawnParticles(this.sandwormBoss.cx, this.sandwormBoss.cy, {
                    count: 50,
                    spread: Math.PI * 2,
                    minSpeed: 60,
                    maxSpeed: 200,
                    friction: 0.86,
                    gravity: 30,
                    life: 1.6,
                    colors: ['#ffe074', '#e4c078', '#a77042', '#ffffff'],
                    size: 2,
                    shrink: true,
                });
                this.applyCameraKick(0, -10, 1.0);
                this.levelUpFlash = Math.max(this.levelUpFlash || 0, 1.4);
                this.hitStopTimer = Math.max(this.hitStopTimer, 0.4);
                if (this.runStats) this.runStats.bossKills = (this.runStats.bossKills || 0) + 1;
                this._recordEnemySlain(this.sandwormBoss);
                // Big XP payout on kill.
                if (this.hasLevelUpAbility && this.sandwormBoss) {
                    this._awardXp(400, this.sandwormBoss.cx, this.sandwormBoss.cy - 10);
                }
                // Re-read ability rows so locked skills become spendable.
                this._syncAbilityLockedRows?.();
                // Auto-checkpoint on this milestone so a player who dies
                // post-boss without saving manually doesn't have to refight
                // the sandworm. Source: P1-2 from round 3 playtest (Victor's
                // 'died and forgot to save' worst-moment).
                this._createCheckpoint('Sandworm Felled');
                this._saveGame();
            }
        }

        if (this.bossState === 'defeated') {
            this.bossVictoryTimer = Math.max(0, this.bossVictoryTimer - dt);
        }
    }

    _spawnSandwormBoss() {
        // Prefer the designated spawn point if the world defines one, otherwise
        // emerge near the player so the fight starts immediately.
        const targetX = (this.world.sandwormSpawn?.x ?? this.player.cx);
        const targetY = (this.world.sandwormSpawn?.y ?? this.player.cy) + 4;
        const spawn = this._spawnEnemy({
            kind: 'sandworm',
            x: targetX - 60,
            y: targetY - 30,
        });
        // Clear any lingering trash mobs so the arena is a one-on-one fight.
        for (const enemy of this.enemies) {
            if (enemy === spawn || !enemy.isAlive()) continue;
            this._spawnParticles(enemy.cx, enemy.cy, {
                count: 6,
                spread: Math.PI * 2,
                minSpeed: 20,
                maxSpeed: 80,
                friction: 0.9,
                gravity: 0,
                life: 0.4,
                colors: ['#ffe0a2', '#c89460', '#ffffff'],
                size: 2,
            });
        }
        this.enemies = this.enemies.filter((e) => !e.isAlive() ? false : e === spawn || e.kind === 'sandworm');
        if (!this.enemies.includes(spawn)) this.enemies.push(spawn);
        this.sandwormBoss = spawn;

        // Shove the player out to a safe minimum radius so they aren't stood on.
        const minDist = 64;
        const pdx = this.player.cx - spawn.cx;
        const pdy = this.player.cy - spawn.cy;
        const dist = Math.hypot(pdx, pdy);
        if (dist < minDist) {
            const nx = dist > 0.01 ? pdx / dist : -1;
            const ny = dist > 0.01 ? pdy / dist : 0;
            this.player.x = spawn.cx + nx * minDist - this.player.w / 2;
            this.player.y = spawn.cy + ny * minDist - this.player.h / 2;
            this.player.invulnTimer = Math.max(this.player.invulnTimer, 0.9);
        }
        this._refreshEntityColliders();

        // Big emerge burst of sand particles.
        this._spawnParticles(spawn.cx, spawn.cy + 10, {
            count: 36,
            spread: Math.PI * 2,
            minSpeed: 40,
            maxSpeed: 180,
            friction: 0.88,
            gravity: 80,
            life: 0.9,
            colors: ['#e4c078', '#c89460', '#ffe0a2', '#a77042'],
            size: 2,
        });
        // Looksmaxx (Agent 3, R12): boss-emerge full cinematic stack —
        // shockwave pulse + amber crit-flash + screen flash + camera kick
        // downward (the desert just opened up).
        this.spawnPickupPulse(spawn.cx, spawn.cy + 10, {
            life: 1.0,
            r0: 12,
            r1: 90,
            color: 'rgba(232, 201, 138, 0.95)',
            secondary: 'rgba(255, 220, 130, 0.65)',
            thickness: 3,
        });
        this._spawnCritFlash(spawn.cx, spawn.cy, {
            life: 0.6,
            color: '#ffd773',
            scale: 3.2,
            bolts: 12,
        });
        this.applyCameraKick(0, 12, 0.7);
        this.levelUpFlash = Math.max(this.levelUpFlash || 0, 1.0);
        this.screenShake = Math.max(this.screenShake, 2.5);
        // Wider secondary dust ring around the emerge point.
        for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            this._spawnParticles(
                spawn.cx + Math.cos(a) * 28,
                spawn.cy + 8 + Math.sin(a) * 14,
                {
                    count: 2,
                    angle: a,
                    spread: Math.PI * 0.5,
                    minSpeed: 30,
                    maxSpeed: 80,
                    friction: 0.88,
                    gravity: 50,
                    life: 0.9,
                    colors: ['#e4c078', '#c89460', '#a77042', 'rgba(228, 192, 120, 0.6)'],
                    size: 2,
                    shrink: true,
                },
            );
        }
    }

    _updateTidewardenState(dt) {
        // Use the cached boss reference if we have one — the per-frame
        // `enemies.filter(state !== 'dead')` step removes the boss the moment
        // it dies, so re-fetching from `this.enemies` would miss the death.
        // Only re-fetch when our cache is empty (fresh realm load / migration).
        if (!this.tidewardenBoss) {
            this.tidewardenBoss = this.enemies.find((e) => e.kind === 'tidewarden') || null;
        }
        if (!this.tidewardenBoss) return;
        if (this.bossDefeated?.tidewarden) return;

        if (this.tidewardenBoss.state === 'dead' && !this.endingState) {
            this.bossDefeated.tidewarden = true;
            if (this.runStats) this.runStats.bossKills = (this.runStats.bossKills || 0) + 1;
            // Big XP payout
            if (this.hasLevelUpAbility) {
                this._awardXp(this.tidewardenBoss.xpReward || 200, this.tidewardenBoss.cx, this.tidewardenBoss.cy - 12);
            }
            this._recordEnemySlain(this.tidewardenBoss);
            this._createCheckpoint('Tidewarden Felled');
            // Looksmaxx (Agent 3, R12): TIDEWARDEN DEFEAT — the
            // game-ending boss falls. Massive cinematic burst before
            // the ending sequence takes over the screen.
            this.spawnPickupPulse(this.tidewardenBoss.cx, this.tidewardenBoss.cy, {
                life: 1.6,
                r0: 18,
                r1: 140,
                color: 'rgba(127, 229, 255, 0.98)',
                secondary: 'rgba(220, 250, 255, 0.75)',
                thickness: 3.4,
            });
            this._spawnCritFlash(this.tidewardenBoss.cx, this.tidewardenBoss.cy, {
                life: 1.1,
                color: '#7fe5ff',
                scale: 5.0,
                bolts: 18,
            });
            this._spawnParticles(this.tidewardenBoss.cx, this.tidewardenBoss.cy, {
                count: 60,
                spread: Math.PI * 2,
                minSpeed: 60,
                maxSpeed: 220,
                friction: 0.88,
                gravity: -5,
                life: 1.8,
                colors: ['#7fe5ff', '#dffaff', '#a4ddff', '#ffffff'],
                size: 2,
                shrink: true,
            });
            this.applyCameraKick(0, -14, 1.2);
            this.levelUpFlash = Math.max(this.levelUpFlash || 0, 1.6);
            this.hitStopTimer = Math.max(this.hitStopTimer, 0.5);
            this.screenShake = Math.max(this.screenShake, 2.8);
            // Begin ending sequence.
            this.endingState = 'cutscene';
            this.endingPage = 0;
            this.endingPageTimer = 0;
            this.endingFadeIn = 0;
            this._fadeOutGameMusic();
            this._fadeOutDesertMusic();
            // Stinger
            this._playBeep(1280, 0.4, 'sine', 0.22);
            this._playBeep(960, 0.6, 'triangle', 0.18);
            this._saveGame();
        }
    }

    _spawnTidewardenBoss() {
        // Spawn at the world-defined warden chamber center.
        const sp = this.world.tidewardenSpawn;
        if (!sp) return;
        const spawn = this._spawnEnemy({
            kind: 'tidewarden',
            x: sp.x - 24,
            y: sp.y - 28,
        });
        if (!this.enemies.includes(spawn)) this.enemies.push(spawn);
        this.tidewardenBoss = spawn;
        // Round 8 — Lighthouse Turn 1. Hand the boss a back-ref to the
        // game so she can read tidewardenEcho when firing volleys. Done
        // here (not in the enemy constructor) so the dependency direction
        // stays right: enemies don't know about Game by default.
        if (spawn) spawn.game = this;

        // Cyan emerge burst — aether motes.
        this._spawnParticles(spawn.cx, spawn.cy + 10, {
            count: 48,
            spread: Math.PI * 2,
            minSpeed: 30,
            maxSpeed: 140,
            friction: 0.9,
            gravity: -8,
            life: 1.1,
            colors: ['#7fe5ff', '#dffaff', '#3a8bb0', '#ffffff'],
            size: 2,
        });
        // Looksmaxx (Agent 3, R12): tidewarden-emerge cinematic stack —
        // cyan shockwave + bigger crit-flash + screen flash + upward kick
        // (she rose from the water).
        this.spawnPickupPulse(spawn.cx, spawn.cy, {
            life: 1.2,
            r0: 14,
            r1: 100,
            color: 'rgba(127, 229, 255, 0.95)',
            secondary: 'rgba(220, 250, 255, 0.7)',
            thickness: 3,
        });
        this._spawnCritFlash(spawn.cx, spawn.cy, {
            life: 0.7,
            color: '#7fe5ff',
            scale: 3.5,
            bolts: 14,
        });
        this.applyCameraKick(0, -10, 0.7);
        this.levelUpFlash = Math.max(this.levelUpFlash || 0, 1.0);
        this.screenShake = Math.max(this.screenShake, 2.0);
        // Wider water-plume ring around the emerge point.
        for (let i = 0; i < 14; i++) {
            const a = (i / 14) * Math.PI * 2;
            this._spawnParticles(
                spawn.cx + Math.cos(a) * 32,
                spawn.cy + Math.sin(a) * 16,
                {
                    count: 2,
                    angle: a - Math.PI / 2,
                    spread: Math.PI * 0.45,
                    minSpeed: 30,
                    maxSpeed: 90,
                    friction: 0.9,
                    gravity: 30,
                    life: 1.1,
                    colors: ['#7fe5ff', '#dffaff', '#a4ddff', 'rgba(220, 250, 255, 0.7)'],
                    size: 2,
                    shrink: true,
                },
            );
        }
    }

    _spawnTidewardenSummon(boss, request) {
        // Cap concurrent summons of the same kind.
        const liveSummons = this.enemies.filter(
            (e) => e.kind === request.kind && e !== boss && e.isAlive && e.isAlive(),
        ).length;
        if (liveSummons >= (request.maxAlive || 3)) return;
        const offsetAngle = Math.random() * Math.PI * 2;
        const offsetRadius = 36 + Math.random() * 18;
        const sx = request.originX + Math.cos(offsetAngle) * offsetRadius;
        const sy = request.originY + Math.sin(offsetAngle) * offsetRadius;
        const add = this._spawnEnemy({
            kind: request.kind || 'coralCrawler',
            x: sx - 16,
            y: sy - 12,
        });
        if (add) {
            this.enemies.push(add);
            // Looksmaxx (Agent 2, R12): hook into new Enemy.triggerSpawnFlourish()
            // so the add rises with a ground halo + alpha fade-in. Pairs with
            // the existing flash particles below for a richer summon read.
            if (typeof add.triggerSpawnFlourish === 'function') {
                add.triggerSpawnFlourish(0.55);
            }
            // Brief summon flash so the player sees where the add came from.
            this._spawnParticles(add.cx, add.cy, {
                count: 12,
                spread: Math.PI * 2,
                minSpeed: 24,
                maxSpeed: 90,
                friction: 0.9,
                gravity: 0,
                life: 0.45,
                colors: ['#7fe5ff', '#a0335f', '#ffffff'],
                size: 2,
            });
        }
    }

    _serializeEnemies(enemies = this.enemies) {
        return enemies.map((enemy) => {
            const base = {
                kind: enemy.kind,
                alive: enemy.isAlive(),
                x: enemy.x,
                y: enemy.y,
                health: enemy.health,
                facingLeft: enemy.facingLeft,
            };
            // Bosses (Sandworm, Tidewarden) own per-fight state — segment HP,
            // phase, transition timer. Round-trip it so a mid-fight reload
            // doesn't silently reset the boss to Phase 1 / full segments.
            if (typeof enemy.serializeState === 'function') {
                try { base.state = enemy.serializeState(); }
                catch (_) { /* tolerate older boss code */ }
            }
            return base;
        });
    }

    _serializeSpawnNodes() {
        return this.enemySpawnNodes.map((node) => ({ ...node }));
    }

    _normalizeEnemyKillCounts(source = null) {
        const cleanBucket = (bucket) => {
            const next = {};
            if (!bucket || typeof bucket !== 'object') return next;
            for (const [key, value] of Object.entries(bucket)) {
                const count = Math.max(0, Math.floor(Number(value) || 0));
                if (count > 0) next[key] = count;
            }
            return next;
        };
        return {
            total: Math.max(0, Math.floor(Number(source?.total) || 0)),
            kinds: cleanBucket(source?.kinds),
            biomes: cleanBucket(source?.biomes),
        };
    }

    _recordEnemySlain(enemy) {
        if (!enemy || enemy._questKillRecorded) return;
        enemy._questKillRecorded = true;
        // Living world reacts: nearby wildlife scatters from the kill.
        if (this.wildlife && Number.isFinite(enemy.cx) && Number.isFinite(enemy.cy)) {
            this.wildlife.startle(enemy.cx, enemy.cy, 90, 120);
        }
        if (!this.enemyKillCounts) this.enemyKillCounts = { total: 0, kinds: {}, biomes: {} };
        const kind = normalizeEnemyKind(enemy.kind || 'unknown');
        // Looksmaxx (Agent 3, R12): first-of-kind kill celebration. The
        // FIRST time the player slays a given enemy species, fire a small
        // discovery flourish so the player notices it's a new kind. Bigger
        // pulse + 12 sparkles in the kind's bleed color.
        const isFirstOfKind = !(this.enemyKillCounts.kinds[kind] > 0);
        this.enemyKillCounts.total = (this.enemyKillCounts.total || 0) + 1;
        this.enemyKillCounts.kinds[kind] = (this.enemyKillCounts.kinds[kind] || 0) + 1;
        if (this.world && Number.isFinite(enemy.cx) && Number.isFinite(enemy.cy)) {
            const biome = this.world.getBiomeKeyAt(Math.floor(enemy.cx / TILE), Math.floor(enemy.cy / TILE));
            this.enemyKillCounts.biomes[biome] = (this.enemyKillCounts.biomes[biome] || 0) + 1;
        }
        this.player?.onEnemySlain?.();
        if (isFirstOfKind && !enemy.config?.isBoss && Number.isFinite(enemy.cx)) {
            const colorMap = {
                shroudWisp:      'rgba(127, 229, 255, 0.9)',
                blightworm:      'rgba(220, 200, 160, 0.9)',
                sunscarab:       'rgba(255, 162, 78, 0.9)',
                duneWarden:      'rgba(214, 169, 106, 0.9)',
                coralCrawler:    'rgba(255, 143, 174, 0.9)',
                deepveilSpecter: 'rgba(165, 124, 255, 0.9)',
            };
            const color = colorMap[kind] || 'rgba(255, 240, 180, 0.9)';
            this.spawnPickupPulse(enemy.cx, enemy.cy - 4, {
                life: 0.55,
                r0: 6,
                r1: 30,
                color,
                secondary: 'rgba(255, 255, 255, 0.6)',
                thickness: 1.7,
            });
            this._spawnParticles(enemy.cx, enemy.cy - 4, {
                count: 12,
                spread: Math.PI * 2,
                minSpeed: 30,
                maxSpeed: 90,
                friction: 0.88,
                gravity: -10,
                life: 0.85,
                colors: ['#ffffff', '#fff6d3', color.replace('0.9', '0.7')],
                size: 1,
                shrink: true,
            });
        }
    }

    _updateLandmarkDiscoveries() {
        if (!this.player || !this.world || !this.worldState) return;
        const landmarks = this.world.decorProps?.filter((prop) => prop.discovery) || [];
        for (const prop of landmarks) {
            const discovery = prop.discovery;
            const flag = `landmark:${discovery.id}`;
            if (this.worldState.getFlag(flag)) continue;
            const dx = this.player.cx - prop.baseX;
            const dy = this.player.cy - prop.baseY;
            const radius = Math.max(44, Math.min(66, (prop.footprintW || 24) * 0.75 + 24));
            if (dx * dx + dy * dy > radius * radius) continue;

            this.worldState.setFlag(flag, true);
            const count = this.worldState.addCounter('landmarksDiscovered', 1);
            prop.discoveryAt = this.gameTime;
            const milestone = count % 3 === 0;
            if (milestone) this.player.skillPoints += 1;
            if (this.hasLevelUpAbility) this._awardXp(24, prop.baseX, prop.baseY - 12);

            const profile = this._landmarkSceneProfile(prop);
            this.landmarkDiscovery = {
                name: discovery.name,
                count,
                total: 11,
                milestone,
                startedAt: this.gameTime,
                landmarkKey: prop.key,
                // Keep enough world-space context for the gameplay camera to
                // give the newly discovered landmark a short, gentle framing
                // assist.  This is deliberately not a cinematic: the player
                // remains in control and the focus never leaves them behind.
                focusX: prop.baseX,
                focusY: prop.baseY - Math.round(prop.h * (profile?.focusY ?? 0.46)),
                propX: prop.x,
                propY: prop.y,
                propW: prop.w,
                propH: prop.h,
                propBaseY: prop.baseY,
            };
            this.spawnPickupPulse(prop.baseX, prop.baseY - Math.round(prop.h * 0.42), {
                life: 0.9,
                r0: 6,
                r1: 30,
                color: 'rgba(127, 232, 242, 0.92)',
                secondary: 'rgba(244, 198, 106, 0.68)',
                thickness: 1,
            });
            this._spawnParticles(prop.baseX, prop.baseY - Math.round(prop.h * 0.42), {
                count: 14,
                spread: Math.PI * 2,
                minSpeed: 24,
                maxSpeed: 92,
                friction: 0.89,
                gravity: -12,
                life: 1.0,
                colors: ['#7fe8f2', '#d8fff5', '#f4c66a', '#66d7c4'],
                size: 1,
                shrink: true,
            });
            this._playBeep(520, 0.12, 'sine', 0.08);
            this._playBeep(780, 0.18, 'triangle', 0.06);
            this._saveGame();
            break;
        }
    }

    _storeCurrentRealmState() {
        if (!this.currentRealmId) return;

        this.realmStates[this.currentRealmId] = {
            enemies: this._serializeEnemies(),
            enemySpawnNodes: this._serializeSpawnNodes(),
            pillars: (this.pillars || []).map((p) => p.stage),
            // Round 8 — Pit Turn 4. loreRead is indexed off the full
            // loreStones array (visible + shroud-hidden, in spawn order).
            // The constellation pulls read state by matching the same
            // order in loreSummary. Older saves have only visible-stone
            // entries; the new shroud-hidden stones default to false.
            loreRead: (this.loreStones || []).map((s) => s.read),
            // Round 8 — Pit Turn 2. Snapshot title + id per stone so the
            // Constellation screen can draw stones from realms the player
            // has visited even when they're elsewhere. Body is not stored
            // here (it's re-read from world data when the realm is loaded).
            loreSummary: (this.loreStones || []).map((s) => ({ id: s.id, title: s.title })),
            npcStates: Object.fromEntries((this.npcs || []).map((npc) => [npc.id, npc.serializeState()])),
            crystalsDestroyed: (this.crystals || []).map((c) => c.destroyed),
            shrineCooldowns: (this.shrines || []).map((s) => s.cooldown),
            aetherFontCooldowns: (this.aetherFonts || []).map((f) => f.cooldown),
            mnemoforgeUsed: (this.mnemoforges || []).map((m) => m.used),
            // Round 8 — per-realm list of listened memory tile ids. Only
            // Submerged Ruins populates this today.
            listenedMemoryIds: (this.listeningTiles || []).filter((t) => t.read).map((t) => t.id),
            boat: this.boat ? { x: this.boat.x, y: this.boat.y, ridden: !!(this.ridingBoat || this.boat.ridden) } : null,
            fogMaskPacked: this._encodeFogMask(),
        };
    }

    _savedNpcStateFor(savedStates, definition, index) {
        if (!savedStates || !definition) return null;
        if (!Array.isArray(savedStates) && typeof savedStates === 'object') {
            return savedStates[definition.id] || null;
        }
        const legacy = Array.isArray(savedStates) ? savedStates[index] : null;
        if (!legacy || (legacy.id && legacy.id !== definition.id)) return null;
        return legacy;
    }

    // --- Fog-of-War bitpack helpers (Loop Item #17) -------------------------
    // We keep the mask as a flat Uint8Array (1 byte per tile, 0=unseen, 1=seen)
    // in memory for cheap gradient rendering. For save we bit-pack 8 tiles per
    // byte and base64-encode so the per-realm payload is ~bits/8 bytes.
    _encodeFogMask() {
        const mask = this.fogMask;
        if (!mask || !mask.length) return null;
        const byteLen = Math.ceil(mask.length / 8);
        const packed = new Uint8Array(byteLen);
        for (let i = 0; i < mask.length; i++) {
            if (mask[i]) packed[i >> 3] |= (1 << (i & 7));
        }
        let bin = '';
        for (let i = 0; i < packed.length; i++) bin += String.fromCharCode(packed[i]);
        try { return btoa(bin); } catch (e) { return null; }
    }

    _decodeFogMask(base64, expectedLen) {
        if (!base64 || !expectedLen) return null;
        let bin;
        try { bin = atob(base64); } catch (e) { return null; }
        const mask = new Uint8Array(expectedLen);
        for (let i = 0; i < expectedLen; i++) {
            const byte = bin.charCodeAt(i >> 3) || 0;
            mask[i] = (byte & (1 << (i & 7))) ? 1 : 0;
        }
        return mask;
    }

    _loadRealm(realmId, arrivalKey = 'start', options = {}) {
        const {
            createPlayer = false,
            forceFresh = false,
            playerOverride = null,
            skipStoreCurrent = false,
        } = options;

        if (!skipStoreCurrent && !forceFresh && this.world && this.currentRealmId) {
            this._storeCurrentRealmState();
        }

        this.world = new World(this.assets, realmId);
        this.currentRealmId = this.world.realmId;
        this.worldMapCache = null;

        let arrival = playerOverride || this.world.getArrivalPoint(arrivalKey);
        if (!arrival || typeof arrival.x !== 'number' || typeof arrival.y !== 'number'
            || !Number.isFinite(arrival.x) || !Number.isFinite(arrival.y)) {
            // Bad arrival point — fall back to the realm's player spawn or origin.
            arrival = this.world.playerSpawn || { x: 64, y: 64 };
            console.warn('Zendoria: bad arrival point; falling back to player spawn');
        }
        if (!this.player || createPlayer) {
            this.player = new Player(arrival.x, arrival.y, this.assets);
            // Front-facing weapon arcs composite after the shared entity sort
            // so the struck enemy cannot paint over the hit effect. UP swings
            // remain inside Player.draw behind the hero body.
            this.player.externalAttackOverlay = true;
        } else {
            this.player.x = arrival.x;
            this.player.y = arrival.y;
        }

        this.portals = this.world.portalDefs.map((definition) => new Portal(definition, this.assets.portalImage));
        this.elara = this.world.elaraSpawn
            ? new Elara(this.world.elaraSpawn.x, this.world.elaraSpawn.y, this.assets)
            : null;
        this.boatman = this.world.boatmanSpawn
            ? new Boatman(this.world.boatmanSpawn.x, this.world.boatmanSpawn.y, this.assets)
            : null;
        const savedBoat = forceFresh ? null : this.realmStates[this.currentRealmId]?.boat;
        if (this.hasBoat && this.world.boatSpawn) {
            const bx = savedBoat?.x ?? this.world.boatSpawn.x;
            const by = savedBoat?.y ?? this.world.boatSpawn.y;
            this.boat = new Boat(bx, by, this.assets);
            this.boat.ridden = !!savedBoat?.ridden;
        } else {
            this.boat = null;
        }
        this.ridingBoat = !!this.boat && this.boat.ridden;
        this.tombstone = this.world.tombstoneSpawn
            ? new Tombstone(this.world.tombstoneSpawn.x, this.world.tombstoneSpawn.y, this.assets.tombstoneSheet)
            : null;
        this.treasureChest = this.world.treasureChestSpawn
            ? new TreasureChest(
                this.world.treasureChestSpawn,
                {
                    closed: this.assets.treasureChestClosedImage,
                    open: this.assets.treasureChestOpenImage,
                    openStrip: this.assets.chestOpenStrip || null,
                },
                this.hasLevelUpAbility,
            )
            : null;
        if (this.treasureChest) {
            this.treasureChest.itemImage = this.assets.levelUpAbilityImage || null;
            this.treasureChest.payload = 'relic';
        }
 
        // Round 5 — spawn the per-realm weapon chests (Amberwake Spear,
        // Aether Staff, Void Greatsword). Each chest reads its spawn from
        // world.<weapon>ChestSpawn and is only created if that data exists
        // in the current realm. Opened state is tracked across saves in
        // this.weaponChestsOpened (keyed by chest id).
        this.weaponChests = [];
        const weaponChestDefs = [
            this.world.amberwakeSpearChestSpawn,
            this.world.aetherStaffChestSpawn,
            this.world.voidGreatswordChestSpawn,
            this.world.echoShardfangChestSpawn,
        ];
        for (const def of weaponChestDefs) {
            if (!def) continue;
            const opened = !!this.weaponChestsOpened?.[def.id];
            const chest = new TreasureChest(
                def,
                {
                    closed: this.assets.treasureChestClosedImage,
                    open: this.assets.treasureChestOpenImage,
                    openStrip: this.assets.chestOpenStrip || null,
                },
                opened,
            );
            chest.payload = def.payload;
            const itemImageKey = `${def.payload}Item`;
            chest.itemImage = this.assets[itemImageKey] || null;
            this.weaponChests.push(chest);
        }

        const savedRealmState = forceFresh ? null : this.realmStates[this.currentRealmId];
        const savedEnemies = savedRealmState?.enemies;
        const savedSpawnNodes = savedRealmState?.enemySpawnNodes;
        const savedPillars = savedRealmState?.pillars;
        const savedNpcStates = savedRealmState?.npcStates;

        this.pillars = (this.world.pillarSpawns || []).map((def, index) => {
            const savedStage = Array.isArray(savedPillars) ? (savedPillars[index] || 0) : 0;
            return new Pillar(def, this.assets.pillarSheet, savedStage);
        });

        const savedLoreRead = savedRealmState?.loreRead;
        const savedCrystalsDestroyed = savedRealmState?.crystalsDestroyed;
        const savedShrineCooldowns = savedRealmState?.shrineCooldowns;
        const savedAetherFontCooldowns = savedRealmState?.aetherFontCooldowns;
        const savedMnemoforgeUsed = savedRealmState?.mnemoforgeUsed;
        this.loreStones = (this.world.loreStoneSpawns || []).map((def, index) => {
            const stone = new LoreStone(def, this.assets.loreStoneGlowStrip);
            if (Array.isArray(savedLoreRead) && savedLoreRead[index]) stone.setRead(true);
            return stone;
        });
        // Round 8 — Pit Turn 4. SHROUD HOUR hidden stones. Spawned with
        // the normal lore-stone constructor but flagged so the world
        // skips drawing + interaction unless the day-night cycle is in
        // shroud hour (nightFactor > SHROUD_THRESHOLD). They count
        // toward the constellation total — raising the Lighthouse's
        // all-read gate by one per realm. Read state lives in the same
        // savedLoreRead array, offset past the visible stones.
        const visibleCount = (this.world.loreStoneSpawns || []).length;
        const hiddenSpawns = this.world.hiddenLoreStoneSpawns || [];
        const hiddenStones = hiddenSpawns.map((def, index) => {
            const stone = new LoreStone(def, this.assets.loreStoneGlowStrip);
            stone.shroudHidden = true;
            if (def.requiresStoneRead) stone.requiresStoneRead = def.requiresStoneRead;
            if (Array.isArray(savedLoreRead) && savedLoreRead[visibleCount + index]) stone.setRead(true);
            return stone;
        });
        for (const s of hiddenStones) this.loreStones.push(s);
        this.shrines = (this.world.shrineSpawns || []).map((def, index) => {
            const shrine = new BuffShrine(def);
            const saved = Array.isArray(savedShrineCooldowns) ? savedShrineCooldowns[index] : 0;
            if (saved > 0) shrine.cooldown = saved;
            return shrine;
        });
        this.aetherFonts = (this.world.aetherFontSpawns || []).map((def, index) => {
            const font = new AetherFont(def);
            const saved = Array.isArray(savedAetherFontCooldowns) ? savedAetherFontCooldowns[index] : 0;
            if (saved > 0) font.cooldown = saved;
            return font;
        });
        this.mnemoforges = (this.world.mnemoforgeSpawns || []).map((def, index) => {
            const altar = new Mnemoforge(def);
            if (Array.isArray(savedMnemoforgeUsed) && savedMnemoforgeUsed[index]) altar.used = true;
            return altar;
        });
        this.crystals = (this.world.crystalSpawns || []).map((def, index) => {
            const wasDestroyed = Array.isArray(savedCrystalsDestroyed) ? savedCrystalsDestroyed[index] : false;
            return new CrystalCluster(def, wasDestroyed);
        });
        // Round 8 — Lighthouse Turn 1. Per-realm listening tiles; only
        // Submerged Ruins has any. Persist their read state via the
        // shared per-realm `listenedMemoryIds` array on the save.
        const savedMemoryIds = Array.isArray(savedRealmState?.listenedMemoryIds)
            ? savedRealmState.listenedMemoryIds
            : null;
        this.listeningTiles = (this.world.listeningTileSpawns || []).map((def) => {
            const tile = new ListeningTile(def, this.assets);
            if (savedMemoryIds && savedMemoryIds.includes(tile.id)) tile.setRead(true);
            return tile;
        });
        const stagingColliders = [];
        if (this.elara) stagingColliders.push(this.elara.getCollider());
        if (this.boatman) stagingColliders.push(this.boatman.getCollider());
        if (this.boat && !this.ridingBoat) stagingColliders.push(this.boat.getCollider());
        if (this.tombstone) stagingColliders.push(this.tombstone.getCollider());
        if (this.treasureChest) stagingColliders.push(this.treasureChest.getCollider());
        for (const chest of (this.weaponChests || [])) stagingColliders.push(chest.getCollider());
        for (const pillar of this.pillars) {
            const c = pillar.getCollider();
            if (c) stagingColliders.push(c);
        }
        for (const stone of this.loreStones) stagingColliders.push(stone.getCollider());
        for (const shrine of this.shrines) stagingColliders.push(shrine.getCollider());
        for (const font of (this.aetherFonts || [])) {
            const c = font.getCollider();
            if (c) stagingColliders.push(c);
        }
        for (const altar of (this.mnemoforges || [])) {
            const c = altar.getCollider();
            if (c) stagingColliders.push(c);
        }
        for (const crystal of this.crystals) {
            const c = crystal.getCollider();
            if (c) stagingColliders.push(c);
        }
        for (const portal of (this.portals || [])) {
            if (portal.getCollider) stagingColliders.push(portal.getCollider());
        }
        this.world.setEntityColliders(stagingColliders);
        // Round 5 — post-ending NPCs join the realm's regular npcSpawns
        // pool IFF the save indicates the Tidewarden has fallen. Used
        // by Submerged Ruins to surface Mira (Aether Acolyte) and Soren
        // (Plinth Keeper) only after the boss arc is closed. Keeps the
        // "ruins feel solitary" intent intact during the boss arc.
        const baseNpcSpawns = this.world.npcSpawns || [];
        const postEndingNpcs = (this.world.postEndingNpcSpawns || []);
        const showPostEndingNpcs = postEndingNpcs.length > 0
            && !!(this.bossDefeated && this.bossDefeated.tidewarden);
        const npcSpawnsForRealm = showPostEndingNpcs
            ? baseNpcSpawns.concat(postEndingNpcs)
            : baseNpcSpawns;
        this.npcs = npcSpawnsForRealm.map((definition, index) => {
            const saved = this._savedNpcStateFor(savedNpcStates, definition, index);
            const npc = this._spawnAmbientNpc(definition, saved);
            stagingColliders.push(npc.getCollider());
            this.world.setEntityColliders(stagingColliders);
            return npc;
        });
        this.activeLoreReadout = null;
        // Boneglass shards are realm-local and ephemeral — drop any leftovers on realm swap.
        this.boneglassShards = [];
        this.ouroborosTremorTimer = 0;
        // Fog-of-War: restore the explored mask for this realm, or start blank.
        const tileCount = this.world.cols * this.world.rows;
        const restoredMask = forceFresh ? null : this._decodeFogMask(savedRealmState?.fogMaskPacked, tileCount);
        this.fogMask = restoredMask || new Uint8Array(tileCount);
        this.fogReveal = new Float32Array(tileCount); // ephemeral pulse on newly-seen tiles
        // Reset interpolation anchor — prevents a reveal-streak from the old realm's
        // last player position on the first frame in the new realm.
        this._fogLastX = null;
        this._fogLastY = null;

        this.enemies = this._createEnemies(savedEnemies ?? null);
        if (Array.isArray(savedSpawnNodes) && savedSpawnNodes.length === this.world.enemySpawnNodes.length) {
            this.enemySpawnNodes = savedSpawnNodes.map((node) => ({ ...node }));
        } else {
            this.enemySpawnNodes = this._createSpawnNodesState();
        }

        // Re-attach the live boss reference if the realm snapshot had one.
        this.sandwormBoss = this.enemies.find((e) => e.kind === 'sandworm') || null;
        if (!this.sandwormBoss && this.bossState === 'fighting' && this.currentRealmId === 'frontier') {
            // Boss was mid-fight but the worm didn't persist — re-spawn it so the
            // player can't cheese the fight by hopping realms.
            this._spawnSandwormBoss();
        }
        // If we just left the realm where the sandworm fight was happening,
        // clear the fighting/preparing state so healingBlocked unsticks. The
        // re-entry path above will re-arm the fight if needed.
        if (this.currentRealmId !== 'frontier'
            && (this.bossState === 'fighting' || this.bossState === 'preparing')) {
            this.bossState = 'none';
        }

        // Submerged realm: spawn the Tidewarden boss in the Warden Hall.
        // Skip if the boss is already defeated (save state).
        this.tidewardenBoss = this.enemies.find((e) => e.kind === 'tidewarden') || null;
        if (
            !this.tidewardenBoss &&
            this.currentRealmId === 'submerged' &&
            this.world?.tidewardenSpawn &&
            !this.bossDefeated?.tidewarden
        ) {
            this._spawnTidewardenBoss();
        } else if (this.tidewardenBoss) {
            // Round 8 — re-attach the back-ref when the boss came from a
            // saved enemy snapshot (not a fresh _spawnTidewardenBoss call).
            this.tidewardenBoss.game = this;
        }

        this._refreshEntityColliders();
        // If the spawn we computed lands inside terrain or a collider (e.g. on top
        // of a freshly-spawned NPC), spiral outward until we find a free tile.
        if (!this._isPlayerSpotClear(this.player.x, this.player.y, this.ridingBoat)) {
            const safe = { x: this.player.x, y: this.player.y };
            let placed = false;
            for (let r = 1; r <= 12 && !placed; r++) {
                for (let dy = -r; dy <= r && !placed; dy++) {
                    for (let dx = -r; dx <= r && !placed; dx++) {
                        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
                        const nx = safe.x + dx * 8;
                        const ny = safe.y + dy * 8;
                        if (this._isPlayerSpotClear(nx, ny, this.ridingBoat)) {
                            this.player.x = nx;
                            this.player.y = ny;
                            placed = true;
                        }
                    }
                }
            }
        }
        this.camera.snap(this.player, this.world.pixelW, this.world.pixelH);
    }

    _switchRealm(targetRealmId, arrivalKey) {
        // R11 cinematic-redo: defer the actual realm swap to the peak of a
        // 0.4s fade-to-black, then play a 0.5s fade-in. Hides the instant
        // tile-pop and feels closer to "stepping through a doorway."
        // If a fade is already in flight, replace it (last portal wins).
        this.realmFade = {
            phase: 'out',
            t: 0,
            outDuration: 0.4,
            inDuration: 0.5,
            targetRealmId,
            arrivalKey,
        };
        // Looksmaxx (Agent 3, R12): pre-portal flourish on the player so
        // the "stepping through" reads even before the screen fades. Pulse
        // outward + crit flash + 16 arcane sparkles + camera kick upward.
        if (this.player) {
            this.spawnPickupPulse(this.player.cx, this.player.cy - 6, {
                life: 0.5,
                r0: 6,
                r1: 36,
                color: 'rgba(170, 220, 255, 0.95)',
                secondary: 'rgba(255, 255, 220, 0.7)',
                thickness: 2.2,
            });
            this._spawnCritFlash(this.player.cx, this.player.cy - 6, {
                life: 0.4,
                color: '#bff1ff',
                scale: 2,
                bolts: 8,
            });
            this._spawnParticles(this.player.cx, this.player.cy - 6, {
                count: 16,
                spread: Math.PI * 2,
                minSpeed: 30,
                maxSpeed: 100,
                friction: 0.88,
                gravity: -20,
                life: 1.0,
                colors: ['#a4ddff', '#dffaff', '#c8b0ff', '#ffffff'],
                size: 1,
                shrink: true,
            });
            this.applyCameraKick(0, -4, 0.3);
        }
    }

    _updateRealmFade(dt) {
        if (!this.realmFade) return;
        this.realmFade.t += dt;
        if (this.realmFade.phase === 'out' && this.realmFade.t >= this.realmFade.outDuration) {
            // Execute the swap at full black so the player never sees the
            // tile-pop. Originally lived in _switchRealm directly.
            this._loadRealm(this.realmFade.targetRealmId, this.realmFade.arrivalKey);
            this.toast = `${this.world.realmLabel} REACHED`;
            this.toastTimer = 1.8;
            this.objectiveTimer = 5;
            this._playBeep(720, 0.12, 'triangle', 0.16);
            this._startRealmMusic();
            this._saveGame();
            this.realmFade.phase = 'in';
            this.realmFade.t = 0;
        } else if (this.realmFade.phase === 'in' && this.realmFade.t >= this.realmFade.inDuration) {
            this.realmFade = null;
        }
    }

    _drawRealmFade(ctx) {
        if (!this.realmFade) return;
        let alpha;
        if (this.realmFade.phase === 'out') {
            alpha = Math.min(1, this.realmFade.t / this.realmFade.outDuration);
        } else {
            alpha = Math.max(0, 1 - this.realmFade.t / this.realmFade.inDuration);
        }
        // Looksmaxx (Agent 3, R12): realm fade now uses a deep aether-tinted
        // radial gradient (dark cosmic blue from center) so it reads as
        // 'stepping into a rift', not a generic black. Plus a swirling
        // arcane ring at the peak of the fade.
        const cx = NATIVE_WIDTH / 2;
        const cy = NATIVE_HEIGHT / 2;
        const grad = ctx.createRadialGradient(
            cx, cy, 0,
            cx, cy, Math.max(NATIVE_WIDTH, NATIVE_HEIGHT) * 0.7,
        );
        grad.addColorStop(0, `rgba(20, 8, 40, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.5, `rgba(8, 4, 20, ${alpha.toFixed(3)})`);
        grad.addColorStop(1, `rgba(0, 0, 0, ${alpha.toFixed(3)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);

        // Peak swirl: at full-black moment (alpha > 0.85), draw a cyan ring
        // that contracts toward center — gives the player a sense of being
        // pulled through the rift.
        if (alpha > 0.85) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const ringPhase = this.realmFade.phase === 'out'
                ? (this.realmFade.t / this.realmFade.outDuration)
                : (1 - this.realmFade.t / this.realmFade.inDuration);
            const ringR = 40 + (1 - ringPhase) * 60;
            const ringA = (alpha - 0.85) * 4 * 0.5;
            ctx.strokeStyle = `rgba(127, 229, 255, ${ringA})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = `rgba(180, 240, 255, ${ringA * 0.6})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(cx, cy, ringR + 6, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
    }

    _updateTitleInput() {
        if (this.titleDialog) {
            this._updateTitleDialogInput();
            return;
        }
        // Title menu nav runs off a direct keydown listener in _setupGestureUnlock
        // so visual response is instant and cannot be swallowed by a stuck game loop.
    }

    _updateTitleDialogInput() {
        if (this.titleDialog === 'options') {
            if (this.input.wasPressed('ArrowUp') || this.input.wasPressed('KeyW')) {
                this.titleOptionIndex = (this.titleOptionIndex + TITLE_OPTION_KEYS.length - 1) % TITLE_OPTION_KEYS.length;
                this._playBeep(620, 0.05, 'square', 0.08);
                this._syncTitleOptionRows();
            }

            if (this.input.wasPressed('ArrowDown') || this.input.wasPressed('KeyS')) {
                this.titleOptionIndex = (this.titleOptionIndex + 1) % TITLE_OPTION_KEYS.length;
                this._playBeep(520, 0.05, 'square', 0.08);
                this._syncTitleOptionRows();
            }

            if (
                this.input.wasPressed('ArrowLeft') ||
                this.input.wasPressed('ArrowRight') ||
                this.input.wasPressed('KeyA') ||
                this.input.wasPressed('KeyD') ||
                this.input.wasPressed('Enter') ||
                this.input.wasPressed('Space')
            ) {
                this._toggleTitleOptionValue();
            }

            if (this.input.wasPressed('Escape') || this.input.wasPressed('Backspace')) {
                this._closeTitleDialog();
            }

            return;
        }

        if (
            this.input.wasPressed('Enter') ||
            this.input.wasPressed('Space') ||
            this.input.wasPressed('Escape') ||
            this.input.wasPressed('Backspace')
        ) {
            this._closeTitleDialog();
        }
    }

    _moveTitleSelection(delta) {
        const count = this.titleMenuItems.length;
        const previous = this.titleMenuIndex;
        this.titleMenuIndex = (this.titleMenuIndex + delta + count) % count;

        if (this.titleMenuIndex !== previous) {
            this._playBeep(delta > 0 ? 520 : 680, 0.05, 'square', 0.12);
            if (this.titleVoiceNeedsGesture && !this.titleVoiceGestureRetried) {
                this.titleVoiceGestureRetried = true;
                this._startTitleVoice(true);
            }
        }

        this._syncTitleMenu();
    }

    _activateTitleSelection() {
        const selected = this.titleMenuItems[this.titleMenuIndex];
        if (!selected) return;

        this._playBeep(880, 0.09, 'triangle', 0.14);

        if (selected.action !== 'exit') {
            this.titleVoiceCanAttempt = false;
            this.titleVoiceNeedsGesture = false;
            this._fadeOutTitleVoice();
        }

        switch (selected.action) {
            case 'new-game':
                this._startNewGame();
                break;
            case 'load':
                this._loadFromMenu();
                break;
            case 'options':
                this._openTitleDialog('options');
                break;
            case 'exit':
                this._openTitleDialog('exit');
                break;
            default:
                break;
        }
    }

    _syncTitleMenu() {
        const selected = this.titleMenuItems[this.titleMenuIndex];
        if (!selected) return;

        if (this.titleMenuImage) {
            const nextSrc = TITLE_MENU_STATE_SOURCES[selected.key];
            if (nextSrc && !this.titleMenuImage.src.endsWith(nextSrc)) {
                this.titleMenuImage.src = nextSrc;
            }
        }

        for (const item of this.titleMenuItems) {
            const row = this.titlePointerRows[item.key];
            if (row) row.classList.toggle('is-selected', item.key === selected.key);
        }

        if (!this.titleDialog) {
            this._setTitleHelp(this._titleHelpText(selected));
        }
    }

    _titleHelpText(selected) {
        const saveExists = !!this._readSaveData();
        if (selected.action === 'load' && !saveExists) {
            return 'W/S OR ARROWS MOVE. SPACE SELECTS. NO SAVE EXISTS YET.';
        }

        return `W/S OR ARROWS MOVE. SPACE SELECTS. ${selected.help}`;
    }

    _openTitleDialog(kind) {
        this.titleDialog = kind;
        if (kind === 'options') {
            this.titleOptionIndex = 0;
        }
        // Clear any still-pressed keys so the Enter/Space that opened the dialog
        // doesn't immediately get consumed by the dialog's first-frame handler.
        this.input.pressed = {};
        this._renderTitleDialog();
    }

    _renderTitleDialog() {
        if (!this.titleModal || !this.titleModalTitle || !this.titleModalBody || !this.titleModalFoot) return;

        let title = '';
        let body = '';
        let foot = 'PRESS SPACE, ENTER, OR ESC TO RETURN.';
        const showOptions = this.titleDialog === 'options';

        if (showOptions) {
            title = 'TITLE SETTINGS';
            body = 'TOGGLE SOUND AND OPENING HINTS FOR THIS BUILD.';
            foot = 'UP OR DOWN CHOOSES. LEFT, RIGHT, ENTER, OR SPACE TOGGLES. ESC RETURNS.';
        } else if (this.titleDialog === 'exit') {
            title = 'EXIT';
            body = 'THIS BROWSER BUILD CANNOT SAFELY CLOSE ITS OWN WINDOW. CLOSE THE TAB OR APP SHELL WHEN YOU ARE READY.';
        } else if (this.titleDialog === 'load-empty') {
            title = 'LOAD GAME';
            body = 'NO SAVED JOURNEY EXISTS YET. START A NEW GAME ONCE AND THE PROTOTYPE WILL CREATE AN AUTOSAVE.';
        } else if (this.titleDialog === 'load-error') {
            title = 'LOAD GAME';
            body = 'THE SAVE DATA COULD NOT BE READ CLEANLY. START A NEW GAME TO REBUILD THE SAVE STATE.';
        }

        this.titleModalTitle.textContent = title;
        this.titleModalBody.textContent = body;
        this.titleModalFoot.textContent = foot;
        this.titleModal.classList.remove('hidden');

        if (this.titleModalBanner) {
            this.titleModalBanner.classList.toggle('hidden', !showOptions);
        }

        if (this.titleSettingsPanel) {
            this.titleSettingsPanel.classList.toggle('hidden', !showOptions);
        }

        if (showOptions) {
            this._syncTitleOptionRows();
        }

        this._setTitleHelp(title || 'OPTIONS');
    }

    _syncTitleOptionRows() {
        for (const key of TITLE_OPTION_KEYS) {
            const row = this.titleOptionRows[key];
            const value = this.titleOptionValues[key];
            if (row) row.classList.toggle('is-selected', TITLE_OPTION_KEYS[this.titleOptionIndex] === key);
            if (value) value.textContent = this._settingTextValue(key);
        }
    }

    _toggleTitleOptionValue() {
        const key = TITLE_OPTION_KEYS[this.titleOptionIndex];
        if (key === 'sound') {
            this._setSoundEnabled(!this.settings.soundEnabled);
        } else if (key === 'hints') {
            this.settings.showHints = !this.settings.showHints;
            this._saveSettings();
        }

        this._playBeep(740, 0.06, 'triangle', 0.1);
        this._syncTitleOptionRows();
    }

    _closeTitleDialog() {
        this.titleDialog = null;
        if (this.titleModal) this.titleModal.classList.add('hidden');
        this._syncTitleMenu();
    }

    _setTitleHelp(text) {
        if (this.titleHelp) this.titleHelp.textContent = text;
    }

    _resetRunUnlocks() {
        this.hasLevelUpAbility = false;
        this.goliathsUnlocked = false;
        this.goliathUnlockTimer = 0;
    }

    _startNewGame() {
        this._resetRunUnlocks();
        this._resetSession();
        this._enterGameplay(true);
        this._saveGame();
        this._startOpeningCinematic();
    }

    _loadFromMenu() {
        const save = this._readSaveData();
        if (!save) {
            this._openTitleDialog('load-empty');
            return;
        }

        try {
            this._resetSession();
            this._applySaveData(save);
            this._enterGameplay();
            this._saveGame();
        } catch (error) {
            console.error('Zendoria load failed:', error);
            this._openTitleDialog('load-error');
        }
    }

    _enterGameplay(isCinematic = false) {
        this.started = true;
        this.paused = false;
        if (this.overlay) this.overlay.classList.add('hidden');
        if (this.pauseOverlay) this.pauseOverlay.classList.add('hidden');
        this._stopTitleVoice();
        if (!isCinematic) {
            this._stopTitleMusic();
            this._startRealmMusic();
        }
    }

    _stopTitleVoice() {
        const audio = this.titleVoice;
        this.titleVoiceStarted = false;
        this._cancelAudioFade('titleVoice');
        if (!audio) return;
        try {
            audio.pause();
            audio.currentTime = 0;
            audio.volume = 1;
        } catch (_) {
            // ignore
        }
    }

    _stopTitleMusic() {
        const audio = this.titleMusic;
        this.titleMusicStarted = false;
        this._cancelAudioFade('titleMusic');
        if (!audio) return;
        try {
            audio.pause();
            audio.currentTime = 0;
            audio.volume = 0;
        } catch (_) {
            // ignore
        }
    }

    _openPauseMenu() {
        if (!this.started) return;
        this.paused = true;
        this.pauseMenuIndex = 0;
        // Latch the first-pause flag so the HUD drops the 'ESC MENU' reminder
        // on subsequent play. Persists across save/load. Source: P1-6.
        if (!this.hasOpenedPauseMenu) {
            this.hasOpenedPauseMenu = true;
        }
        if (this.pauseOverlay) this.pauseOverlay.classList.remove('hidden');
        // Drop any inputs in flight so the player doesn't keep walking after pausing.
        if (this.input && typeof this.input.clearAll === 'function') this.input.clearAll();
        this._syncPauseMenu();
    }

    _closePauseMenu() {
        this.paused = false;
        this.controlsOpen = false;
        if (this.controlsPanel) this.controlsPanel.classList.add('hidden');
        if (this.pauseSettingsPanel) this.pauseSettingsPanel.classList.remove('hidden');
        if (this.pauseOverlay) this.pauseOverlay.classList.add('hidden');
        // Same idea: don't fire actions queued during the pause-menu interactions.
        if (this.input && typeof this.input.clearAll === 'function') this.input.clearAll();
        this._syncPauseMenu();
    }

    _updatePauseInput() {
        if (this.controlsOpen) {
            if (
                this.input.wasPressed('Escape') ||
                this.input.wasPressed('Enter') ||
                this.input.wasPressed('Space') ||
                this.input.wasPressed('Backspace')
            ) {
                this._closeControlsPanel();
            }
            return;
        }

        if (this.input.wasPressed('Escape')) {
            this._closePauseMenu();
            return;
        }

        if (this.input.wasPressed('ArrowUp') || this.input.wasPressed('KeyW')) {
            this.pauseMenuIndex = (this.pauseMenuIndex + PAUSE_MENU_KEYS.length - 1) % PAUSE_MENU_KEYS.length;
            this._playBeep(680, 0.05, 'square', 0.1);
            this._syncPauseMenu();
        }

        if (this.input.wasPressed('ArrowDown') || this.input.wasPressed('KeyS')) {
            this.pauseMenuIndex = (this.pauseMenuIndex + 1) % PAUSE_MENU_KEYS.length;
            this._playBeep(520, 0.05, 'square', 0.1);
            this._syncPauseMenu();
        }

        const selected = PAUSE_MENU_KEYS[this.pauseMenuIndex];

        // Toggle rows (Sound, Hints, and the 3 accessibility toggles) respond
        // to arrow keys only. Drill-in rows (Controls) and action rows
        // (Resume, Return To Title) respond to Enter/Space. Previously Enter
        // also toggled Sound/Hints, which caused Default Sim to accidentally
        // turn them off while navigating down to Controls. Source: P1-3 from
        // 2026-04-26 playtest meta-analysis.
        if (selected === 'sound' || selected === 'hints' ||
            selected === 'reducedMotion' || selected === 'largeText' || selected === 'colorblind' ||
            selected === 'motionSickness' || selected === 'subtitles' || selected === 'quietUi') {
            if (
                this.input.wasPressed('ArrowLeft') ||
                this.input.wasPressed('ArrowRight') ||
                this.input.wasPressed('KeyA') ||
                this.input.wasPressed('KeyD')
            ) {
                this._togglePauseSetting(selected);
            }
            return;
        }

        if (this.input.wasPressed('Enter') || this.input.wasPressed('Space')) {
            if (selected === 'resume') {
                this._closePauseMenu();
            } else if (selected === 'controls') {
                this._openControlsPanel();
            } else if (selected === 'return-title') {
                this._closePauseMenu();
                this._returnToTitle();
            }
        }
    }

    _openControlsPanel() {
        this.controlsOpen = true;
        if (this.controlsPanel) this.controlsPanel.classList.remove('hidden');
        if (this.pauseSettingsPanel) this.pauseSettingsPanel.classList.add('hidden');
        if (this.pauseHelp) this.pauseHelp.textContent = 'ESC, ENTER, OR SPACE RETURNS.';
        this._playBeep(820, 0.07, 'triangle', 0.12);
    }

    _closeControlsPanel() {
        this.controlsOpen = false;
        if (this.controlsPanel) this.controlsPanel.classList.add('hidden');
        if (this.pauseSettingsPanel) this.pauseSettingsPanel.classList.remove('hidden');
        this._playBeep(480, 0.05, 'square', 0.1);
        this._syncPauseMenu();
    }

    _togglePauseSetting(key) {
        if (key === 'sound') {
            this._setSoundEnabled(!this.settings.soundEnabled);
        } else if (key === 'hints') {
            this.settings.showHints = !this.settings.showHints;
            this._saveSettings();
        } else if (key === 'reducedMotion' || key === 'largeText' || key === 'colorblind' ||
                   key === 'motionSickness' || key === 'subtitles' || key === 'quietUi') {
            this.settings[key] = !this.settings[key];
            this._saveSettings();
            this._applySettings();
        }

        this._playBeep(740, 0.06, 'triangle', 0.1);
        this._syncPauseMenu();
    }

    _syncPauseMenu() {
        for (const key of PAUSE_MENU_KEYS) {
            const row = this.pauseRows[key];
            const value = this.pauseValues[key];
            if (row) row.classList.toggle('is-selected', PAUSE_MENU_KEYS[this.pauseMenuIndex] === key);
            if (value) value.textContent = this._pauseValueText(key);
        }

        if (this.pauseHelp) {
            const selected = PAUSE_MENU_KEYS[this.pauseMenuIndex];
            if (selected === 'sound' || selected === 'hints' ||
                selected === 'reducedMotion' || selected === 'largeText' || selected === 'colorblind' ||
                selected === 'motionSickness' || selected === 'subtitles' || selected === 'quietUi') {
                this.pauseHelp.textContent = 'LEFT OR RIGHT TO TOGGLE. ESC RESUMES.';
            } else if (selected === 'controls') {
                this.pauseHelp.textContent = 'ENTER OR SPACE OPENS THE CONTROLS LIST.';
            } else if (selected === 'return-title') {
                this.pauseHelp.textContent = 'ENTER RETURNS TO THE TITLE SCREEN. ESC RESUMES PLAY.';
            } else {
                this.pauseHelp.textContent = 'ESC RESUMES. ENTER OR SPACE ACTIVATES THE SELECTED ROW.';
            }
        }
    }

    _pauseValueText(key) {
        switch (key) {
            case 'sound':
            case 'hints':
            case 'reducedMotion':
            case 'largeText':
            case 'colorblind':
            case 'motionSickness':
            case 'subtitles':
            case 'quietUi':
                return this._settingTextValue(key);
            case 'resume':
                return 'GO';
            case 'controls':
                return 'VIEW';
            case 'return-title':
                return 'LEAVE';
            default:
                return '';
        }
    }

    _settingTextValue(key) {
        if (key === 'sound') return this.settings.soundEnabled ? 'ON' : 'OFF';
        if (key === 'hints') return this.settings.showHints ? 'ON' : 'OFF';
        if (key === 'reducedMotion') return this.settings.reducedMotion ? 'ON' : 'OFF';
        if (key === 'largeText') return this.settings.largeText ? 'ON' : 'OFF';
        if (key === 'colorblind') return this.settings.colorblind ? 'ON' : 'OFF';
        if (key === 'motionSickness') return this.settings.motionSickness ? 'ON' : 'OFF';
        if (key === 'subtitles') return this.settings.subtitles ? 'ON' : 'OFF';
        if (key === 'quietUi') return this.settings.quietUi ? 'ON' : 'OFF';
        return '';
    }

    _returnToTitle() {
        this._saveGame();
        this._resetRunUnlocks();
        this.started = false;
        this.paused = false;
        this.titleDialog = null;
        // Match the initial title-screen safety behavior: if the run we just
        // saved exists, highlight LOAD instead of leaving NEW GAME armed.
        // This matters most after credits or a pause-menu return, where an
        // instinctive confirm should resume rather than replace the run.
        this.titleMenuIndex = this._readSaveData() ? 1 : 0;
        this.rewardPopup = null;
        if (this.titleModal) this.titleModal.classList.add('hidden');
        if (this.pauseOverlay) this.pauseOverlay.classList.add('hidden');
        if (this.overlay) this.overlay.classList.remove('hidden');
        this._fadeOutGameMusic();
        this._fadeOutDesertMusic();
        this._stopListeningHum();
        if (this.settings.soundEnabled) this._startTitleMusic();
        this._syncTitleMenu();
    }

    _applySaveData(save) {
        // Round 5 — schema migration shim. Legacy saves (no schemaVersion)
        // are treated as v1 — restoreWeaponState fills sane defaults
        // (shardfang only, full mana, no chests opened).
        const schemaVersion = Number(save.schemaVersion) || 1;
        if (!save.weapons) save.weapons = {};
        if (!save.weaponChestsOpened || typeof save.weaponChestsOpened !== 'object') {
            save.weaponChestsOpened = {};
        }
        this._migratedFromSchema = schemaVersion < 2 ? schemaVersion : null;

        // Restore central world-state (defensive — older saves have no field).
        if (save.worldState && this.worldState) this.worldState.restore(save.worldState);
        if (save.inventory && this.inventory) this.inventory.restore(save.inventory);
        if (save.ecosystem && this.ecosystem) this.ecosystem.restore(save.ecosystem);

        if (save.settings) {
            if (typeof save.settings.showHints === 'boolean') {
                this.settings.showHints = save.settings.showHints;
            }
            if (typeof save.settings.soundEnabled === 'boolean') {
                this.settings.soundEnabled = save.settings.soundEnabled;
            }
            // Accessibility toggles. Legacy saves without these fields keep
            // the existing in-memory defaults from _loadSettings (which read
            // from the dedicated settings key, not the run snapshot).
            if (typeof save.settings.reducedMotion === 'boolean') {
                this.settings.reducedMotion = save.settings.reducedMotion;
            }
            if (typeof save.settings.largeText === 'boolean') {
                this.settings.largeText = save.settings.largeText;
            }
            if (typeof save.settings.colorblind === 'boolean') {
                this.settings.colorblind = save.settings.colorblind;
            }
            if (typeof save.settings.motionSickness === 'boolean') {
                this.settings.motionSickness = save.settings.motionSickness;
            }
            if (typeof save.settings.subtitles === 'boolean') {
                this.settings.subtitles = save.settings.subtitles;
            }
            if (typeof save.settings.quietUi === 'boolean') {
                this.settings.quietUi = save.settings.quietUi;
            }
            this._saveSettings();
            this._applySettings();
        }

        this.gameTime = Math.max(0, save.gameTime ?? 0);
        // Restore day/night cycle position. Default: DAY phase mid-cycle so
        // legacy saves without the field reload into clear daylight.
        this.dayCycleTime = (typeof save.dayCycleTime === 'number' && isFinite(save.dayCycleTime))
            ? ((save.dayCycleTime % DAY_CYCLE_DURATION) + DAY_CYCLE_DURATION) % DAY_CYCLE_DURATION
            : DAY_PHASE_DURATION;
        if (save.currentRealmId === 'submerged') {
            this.currentRealmId = 'submerged';
        } else if (save.currentRealmId === 'frontier' || (
            !save.currentRealmId &&
            (!!save.hasReachedCanyons || !!save.hasReachedSaltFlats || !!save.hasReachedTropics || !!save.hasLevelUpAbility)
        )) {
            this.currentRealmId = 'frontier';
        } else {
            this.currentRealmId = 'driftmere';
        }
        const legacyScoutProgress = !!save.hasReachedEastIsle || !!save.encounterCleared;
        const legacyDesertProgress = !!save.hasEnteredIndex || legacyScoutProgress;
        this.hasReachedCanyons = !!save.hasReachedCanyons || legacyDesertProgress || !!save.hasLevelUpAbility;
        this.hasReachedSaltFlats = !!save.hasReachedSaltFlats || legacyScoutProgress || !!save.hasLevelUpAbility;
        this.hasReachedTropics = !!save.hasReachedTropics || !!save.hasLevelUpAbility;
        this.hasTalkedToElara = !!save.hasTalkedToElara;
        this.hasTalkedToBoatman = !!save.hasTalkedToBoatman;
        this.enemyKillCounts = this._normalizeEnemyKillCounts(save.enemyKillCounts);
        const savedStats = save.runStats || {};
        this.runStats = {
            secondsPlayed: Math.max(0, Math.floor(Number(savedStats.secondsPlayed) || 0)),
            deaths: Math.max(0, Math.floor(Number(savedStats.deaths) || 0)),
            bossKills: Math.max(0, Math.floor(Number(savedStats.bossKills) || 0)),
        };
        this.hasSeenEnemy = !!save.hasSeenEnemy;
        this.hasOpenedPauseMenu = !!save.hasOpenedPauseMenu;
        this.hasMap = !!save.hasMap;
        // hasBoat MUST be restored BEFORE _loadRealm runs — _loadRealm only
        // constructs the Boat entity when hasBoat is true.
        this.hasBoat = !!save.hasBoat;
        this.hasLevelUpAbility = !!save.hasLevelUpAbility;
        // bossDefeated drives skill-tree gating and the Boatman dialog branch.
        // Losing it means a post-sandworm save reloads into pre-sandworm state.
        this.bossDefeated = (save.bossDefeated && typeof save.bossDefeated === 'object')
            ? {
                sandworm: !!save.bossDefeated.sandworm,
                tidewarden: !!save.bossDefeated.tidewarden,
            }
            : { sandworm: false, tidewarden: false };
        // If the player had the boat, they must have beaten the worm at some
        // point — fold that implication in for saves made before this fix landed.
        if (this.hasBoat) this.bossDefeated.sandworm = true;
        this.firstWardenHallRitualSeen = !!save.firstWardenHallRitualSeen;
        // Round 8 — Tidewarden recognition flag. Older saves treat this as
        // false (the still room didn't exist when they saved).
        this.tidewardenEcho = !!save.tidewardenEcho;
        this.constellationOpenedOnce = !!save.constellationOpenedOnce;
        this.lastStoneEchoed = !!save.lastStoneEchoed;
        this.goliathsUnlocked = this.hasLevelUpAbility;
        this.goliathUnlockTimer = 0;
        this.realmStates = {};
        if (save.realmStates && typeof save.realmStates === 'object') {
            const driftmereState = save.realmStates.driftmere;
            const frontierState = save.realmStates.frontier || save.realmStates.index;
            if (driftmereState) {
                this.realmStates.driftmere = {
                    ...driftmereState,
                    enemies: Array.isArray(driftmereState.enemies) ? driftmereState.enemies : [],
                    enemySpawnNodes: Array.isArray(driftmereState.enemySpawnNodes) ? driftmereState.enemySpawnNodes : [],
                    npcStates: (driftmereState.npcStates && typeof driftmereState.npcStates === 'object') ? driftmereState.npcStates : {},
                };
            }
            if (frontierState) {
                this.realmStates.frontier = {
                    ...frontierState,
                    enemies: Array.isArray(frontierState.enemies) ? frontierState.enemies : [],
                    enemySpawnNodes: Array.isArray(frontierState.enemySpawnNodes) ? frontierState.enemySpawnNodes : [],
                    npcStates: (frontierState.npcStates && typeof frontierState.npcStates === 'object') ? frontierState.npcStates : {},
                };
            }
            const submergedState = save.realmStates.submerged;
            if (submergedState) {
                this.realmStates.submerged = {
                    ...submergedState,
                    enemies: Array.isArray(submergedState.enemies) ? submergedState.enemies : [],
                    enemySpawnNodes: Array.isArray(submergedState.enemySpawnNodes) ? submergedState.enemySpawnNodes : [],
                    npcStates: (submergedState.npcStates && typeof submergedState.npcStates === 'object') ? submergedState.npcStates : {},
                };
            }
        }
        if (!this.realmStates[this.currentRealmId] && Array.isArray(save.enemies)) {
            this.realmStates[this.currentRealmId] = {
                enemies: save.enemies,
                enemySpawnNodes: [],
                // npcStates is an object keyed by NPC id everywhere else; an
                // empty array slips past truthy checks but breaks lookups.
                npcStates: {},
            };
        }

        const playerState = save.player || {};
        const playerOverride = (
            typeof playerState.x === 'number' &&
            typeof playerState.y === 'number'
        ) ? {
            x: playerState.x,
            y: playerState.y,
        } : null;
        this._loadRealm(this.currentRealmId, 'start', {
            playerOverride,
            skipStoreCurrent: true,
        });
        if (typeof playerState.level === 'number') this.player.level = Math.max(1, Math.min(MAX_PLAYER_LEVEL, playerState.level));
        if (typeof playerState.xp === 'number') this.player.xp = Math.max(0, playerState.xp);
        this.player.xpToNext = this.player.level >= MAX_PLAYER_LEVEL ? 1 : xpToNextLevel(this.player.level);

        // Skills have to be restored before stats, because applySkillEffects derives
        // max health / damage / speed from them.
        if (playerState.skills && typeof playerState.skills === 'object') {
            this.player.skills = {};
            for (const skill of SKILLS) {
                const rank = playerState.skills[skill.id];
                if (typeof rank === 'number' && rank > 0) {
                    this.player.skills[skill.id] = Math.min(skill.maxRank, Math.max(0, Math.floor(rank)));
                }
            }
        }
        if (typeof playerState.skillPoints === 'number') {
            this.player.skillPoints = Math.max(0, Math.floor(playerState.skillPoints));
        }
        // Round 5 — restore weapon state BEFORE applySkillEffects so the
        // derived attackDamage/cooldown/critChance pull from the equipped
        // weapon's defaults, not shardfang's, after migration.
        if (this.player.restoreWeaponState) this.player.restoreWeaponState(save.weapons || {});
        this.player.applySkillEffects();

        if (typeof playerState.maxHealth === 'number') {
            this.player.maxHealth = Math.max(this.player.maxHealth, playerState.maxHealth);
        }
        if (typeof playerState.attackDamage === 'number') {
            this.player.attackDamage = Math.max(this.player.attackDamage, playerState.attackDamage);
        }
        this.player.health = Math.max(1, Math.min(this.player.maxHealth, playerState.health ?? this.player.maxHealth));
        if (typeof playerState.direction === 'number') this.player.direction = playerState.direction;
        this.player.facingLeft = !!playerState.facingLeft;

        // Round 5 — restore weapon-chest opened state so chests don't respawn
        // closed after a save/load. _loadRealm will read this map and pass
        // `opened: true` into the chest constructor for any id present.
        this.weaponChestsOpened = { ...(save.weaponChestsOpened || {}) };

        this._syncAbilityLockedRows();

        this.toast = this.hasLevelUpAbility ? `${this.world.realmLabel} RESTORED` : '';
        this.toastTimer = 0;
        // Round 5 — dev toast on schema migration so the QA harness can see
        // when a v1 save was upgraded silently.
        if (this._migratedFromSchema) {
            this.toast = `SAVE MIGRATED V${this._migratedFromSchema} TO V2`;
            this.toastTimer = 2.4;
            this._migratedFromSchema = null;
        }
        this.importantToast = '';
        this.importantToastTimer = 0;
        this.objectiveTimer = 0;

        this.camera.snap(this.player, this.world.pixelW, this.world.pixelH);
    }

    _update(dt) {
        if (this.cinematic && this.cinematic.active) {
            const skipRequested = (
                this.input.wasPressed('Space') ||
                this.input.wasPressed('Enter') ||
                this.input.wasPressed('NumpadEnter')
            );
            if (skipRequested) {
                this.cinematic.skipAll();
            } else {
                this.cinematic.update(dt);
            }
            // R11-followup: keep ambient particles drifting + existing
            // particles animating during cinematics so the world reads as
            // alive. The opening Driftmere drift lost its biolume motes
            // when the gate blocked _emitAmbientBiomeParticles.
            this._updateParticles(dt);
            this._updateCritFlashes(dt);
            this._updatePickupPulses(dt);
            this._emitAmbientBiomeParticles(dt);
            return;
        }

        // Check for Warden Hall ritual row reveal post-Tidewarden
        if (this.currentRealmId === 'submerged' &&
            this.bossDefeated?.tidewarden &&
            !this.firstWardenHallRitualSeen &&
            this.player && this.player.cy >= 50 * TILE) {
            this.firstWardenHallRitualSeen = true;
            this._saveGame();
            this._startWardenHallRitualCinematic();
        }

        // R11 cinematic-redo: tick the realm-fade BEFORE the rest of the
        // update so that during fade-out the world is frozen (we return
        // below) and during fade-in the world ticks normally under the
        // shrinking black overlay. The fade swaps the world at peak black.
        this._updateRealmFade(dt);
        if (this.realmFade && this.realmFade.phase === 'out') {
            // Freeze the world while we fade out. Player input still
            // tracked elsewhere; nothing to gate here.
            return;
        }

        // Save confirmation is a quick acknowledgement, not another banner.
        if (this.saveFlashTimer > 0) this.saveFlashTimer = Math.max(0, this.saveFlashTimer - dt / 0.75);

        // Update visual HUD properties
        if (this.weaponIconPulse > 0) this.weaponIconPulse = Math.max(0, this.weaponIconPulse - dt * 4);
        if (this.hpDamageFlash > 0) this.hpDamageFlash = Math.max(0, this.hpDamageFlash - dt * 4.5);
        if (this.player) {
            if (this.visualMana === undefined || this.visualMana === 0) this.visualMana = this.player.mana;
            this.visualMana += (this.player.mana - this.visualMana) * dt * 10;
        }

        // R11-followup: drive camera.update outside the cinematic block so
        // post-cinematic release tweens (position + scale) complete
        // properly. Previously camera.update was only called from
        // CinematicRunner.update; once the cinematic ended, the release
        // tween never advanced and the camera stayed in 'cinematic' mode
        // (making follow() a no-op until the next snap()). No-op during
        // normal gameplay since no tween is active in follow mode.
        if (this.camera) this.camera.update(dt);

        // Ending sequence takes priority over everything; world freezes.
        if (this.endingState) {
            this._updateEndingSequence(dt);
            return;
        }
        // Day/night cycle ticks alongside the world. When the player is in
        // a menu (pause/dialog/death/title) the parent loop bails out before
        // _update runs, so the cycle pauses with the world -- no time-skip
        // exploit by sitting in a menu.
        this.dayCycleTime = (this.dayCycleTime + dt) % DAY_CYCLE_DURATION;
        // Run stats: accumulate seconds-played alongside the day/night
        // ticker — paused menus already bail before _update so they don't
        // count toward play time.
        if (this.runStats) this.runStats.secondsPlayed += dt;
        // Living-world background tick + ambient NPC chatter.
        if (this.ecosystem) {
            const timeOfDay = this.dayCycleTime / DAY_CYCLE_DURATION;
            this.ecosystem.update(dt, timeOfDay);
            this._updateChatter(dt);
            if (this.wildlife) {
                // realm-appropriate species (auto-swaps on realm change)
                const sp = WILDLIFE_SPECIES[this.currentRealmId] || WILDLIFE_SPECIES.driftmere;
                if (this.wildlife.species !== sp) this.wildlife.species = sp;
                this.wildlife.update(dt, {
                    player: this.player,
                    wet: this.ecosystem.weather.isWet,
                    stormy: this.ecosystem.weather.state === 'storm',
                    timeOfDay,
                    // accessibility: fewer/none under reduced-motion / motion-sickness
                    motion: this.settings.motionSickness ? 0 : (this.settings.reducedMotion ? 0.4 : 1),
                });
                // Driftstep dash startles nearby critters (rising-edge detect).
                const dashing = this.player && this.player.dashTimer != null && this.player.dashTimer > 0;
                if (dashing && !this._prevDashing) this.wildlife.startle(this.player.cx, this.player.cy, 68, 85);
                this._prevDashing = dashing;
            }
            this._updateWeatherFx(dt);
            // Residual loot from off-screen faction skirmishes washes up near the
            // player — makes the abstract faction war tangible. Capped so it trickles.
            if (this.player && this.itemDrops.length < 10) {
                const lootDrops = this.ecosystem.factions.drainLoot();
                for (let li = 0; li < lootDrops.length; li++) {
                    const ang = Math.random() * Math.PI * 2;
                    const rad = 50 + Math.random() * 46;
                    this.spawnItemDrop(lootDrops[li].loot,
                        this.player.cx + Math.cos(ang) * rad,
                        this.player.cy + Math.sin(ang) * rad, 1);
                }
                // Attribute the drop to its skirmish so the faction war is
                // FELT, not just silently looted. One throttled toast per
                // clash (the drop carries which faction took which territory).
                if (lootDrops.length && this._factionToastCooldown <= 0 && !this.settings.quietUi) {
                    const ev = lootDrops[lootDrops.length - 1];
                    const fac = String(ev.to || 'A FACTION').toUpperCase();
                    const terr = String(ev.territory || 'TERRITORY').toUpperCase().replace(/-/g, ' ');
                    this.toast = `${fac} SEIZED ${terr} NEARBY`;
                    this.toastTimer = 2.6;
                    this._factionToastCooldown = 26;
                }
            }
            if (this._factionToastCooldown > 0) this._factionToastCooldown -= dt;
        }
        const currentShroud = this._isShroudHour();
        if (currentShroud !== this.wasShroudHour) {
            this.wasShroudHour = currentShroud;
            this._handleShroudHourTransition(currentShroud);
        }
        if (this.elara) this.elara.update(dt);
        if (this.boatman) this.boatman.update(dt);
        // Ambient NPCs wander near their home (terrain-collision-checked, pause near
        // the player, sleep at night). Refresh entity colliders when any moved so
        // player-vs-NPC collision tracks their new position.
        let _npcMoved = false;
        const _npcTimeOfDay = this.dayCycleTime / DAY_CYCLE_DURATION;
        for (const npc of (this.npcs || [])) {
            if (npc.update(dt, this.world, { timeOfDay: _npcTimeOfDay, player: this.player }) === true) _npcMoved = true;
        }
        if (_npcMoved) this._refreshEntityColliders();

        // Visual Nameplates proximity fade-in/out
        if (this.player) {
            const updateNpcAlpha = (npc) => {
                const dx = this.player.cx - npc.cx;
                const dy = this.player.cy - npc.cy;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const near = dist < 48; // within 3 tiles
                if (npc.nameplateAlpha === undefined) npc.nameplateAlpha = 0;
                if (near) {
                    npc.nameplateAlpha = Math.min(1, npc.nameplateAlpha + dt / 0.3);
                } else {
                    npc.nameplateAlpha = Math.max(0, npc.nameplateAlpha - dt / 0.5);
                }
            };
            if (this.elara) updateNpcAlpha(this.elara);
            if (this.boatman) updateNpcAlpha(this.boatman);
            for (const npc of (this.npcs || [])) updateNpcAlpha(npc);
        }
        if (this.boat) this.boat.update(dt);
        for (const portal of this.portals) {
            portal.update(dt);
            portal.lockedReason = this._portalLockReason(portal);
        }
        if (this.treasureChest) this.treasureChest.update(dt);
        for (const chest of (this.weaponChests || [])) chest.update(dt);
        for (const pillar of this.pillars) pillar.update(dt);
        for (const stone of this.loreStones) stone.update(dt);
        for (const shrine of this.shrines) shrine.update(dt);
        for (const font of (this.aetherFonts || [])) font.update(dt);
        for (const altar of (this.mnemoforges || [])) altar.update(dt);
        for (const tile of this.listeningTiles) tile.update(dt);
        // Round 8 — Lighthouse listening hold logic. Runs whether or not
        // the player is currently in dialog (so cancelling a memory mid-
        // hold by opening a menu fades the arc cleanly).
        this._updateListeningHold(dt);
        // Round 8 — age Tidewarden recognition telegraphs. Drop expired.
        if (this.tidewardenTelegraphs && this.tidewardenTelegraphs.length) {
            for (let i = this.tidewardenTelegraphs.length - 1; i >= 0; i--) {
                const t = this.tidewardenTelegraphs[i];
                t.age += dt;
                if (t.age >= t.life) this.tidewardenTelegraphs.splice(i, 1);
            }
        }
        this._updateOuroborosTremor(dt);
        for (const crystal of this.crystals) crystal.update(dt);

        // Round 8 — Lighthouse quiet beat after the 3rd memory. While
        // this timer is positive the player can't move; we still tick the
        // rest of the world (NPCs animate, ribbons drift) so it doesn't
        // feel paused — it feels held.
        if (this._lighthouseQuietTimer > 0) {
            this._lighthouseQuietTimer = Math.max(0, this._lighthouseQuietTimer - dt);
        }

        // Dialog / reward popup freezes the world
        if (this.rewardPopup) {
            this._updateRewardPopup(dt);
            return;
        }

        if (this.dialog) {
            this._updateDialog(dt);
            return;
        }

        // Brief hit-stop: freeze entity simulation for a few frames after a solid hit
        // so each strike lands with weight. Particles still update so sparks feel alive.
        if (this.hitStopTimer > 0) {
            this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
            this._updateParticles(dt);
            this._updateCritFlashes(dt);
            this._updatePickupPulses(dt);
            this.toastTimer = Math.max(0, this.toastTimer - dt);
            this.importantToastTimer = Math.max(0, this.importantToastTimer - dt);
            return;
        }

        this.player.healingBlocked = this.bossState === 'preparing' || this.bossState === 'fighting';
        this.player.collisionMode = this.ridingBoat ? 'boat' : 'walker';
        // Round 8 — Lighthouse quiet beat. The player's update is skipped
        // entirely while the post-3rd-memory pause is active; the world
        // animates around them but they stand still listening. 1.5s.
        if (this._lighthouseQuietTimer <= 0) {
            this.player.update(dt, this.input, this.world);
            if (this.player.justTookDamage) {
                this.player.justTookDamage = false;
                this.screenShake = Math.max(this.screenShake, 0.4);
            }
        }
        this._updateLandmarkDiscoveries();
        // Polish marathon — footstep dust + ambient drift particles. Cheap
        // pool entries that make every biome feel inhabited.
        this._emitFootstepDust(dt);
        this._emitAmbientBiomeParticles(dt);
        this._updateFogOfWar(dt);
        if (this.ridingBoat && this.boat) {
            this.boat.x = this.player.x + 2;
            this.boat.y = this.player.y + 21;
            this._emitBoatWake(dt);
        }
        if (this.tombstone) this.tombstone.update(dt);

        // Round 5 — drain Codex's weapon-system hooks: cast request becomes a
        // friendly projectile, weapon-changed becomes a toast, attack-denied
        // (insufficient mana) becomes a short fizzle beep.
        const cast = this.player.consumeCastRequest();
        if (cast) this._spawnPlayerProjectile(cast);
        const swappedWeapon = this.player.consumeWeaponChanged();
        if (swappedWeapon) {
            this.toast = `EQUIPPED: ${swappedWeapon}`;
            this.toastTimer = 1.4;
            this._playBeep(640, 0.05, 'triangle', 0.10);
            this.weaponIconPulse = 1.0;
            // Looksmaxx (Agent 3, R12): weapon swap also pulses the player
            // with a quick mint ring + 8-particle spark spray. Reads as
            // 'the weapon switches in your hand', plus a small audio chirp.
            if (this.player) {
                this.spawnPickupPulse(this.player.cx, this.player.cy - 4, {
                    life: 0.3,
                    r0: 4,
                    r1: 16,
                    color: 'rgba(180, 240, 255, 0.85)',
                    secondary: 'rgba(255, 255, 220, 0.55)',
                    thickness: 1.4,
                });
                this._spawnParticles(this.player.cx, this.player.cy - 4, {
                    count: 8,
                    spread: Math.PI * 2,
                    minSpeed: 30,
                    maxSpeed: 60,
                    friction: 0.88,
                    gravity: -10,
                    life: 0.4,
                    colors: ['#a4ddff', '#dffaff', '#ffffff'],
                    size: 1,
                    shrink: true,
                });
            }
            this._playBeep(960, 0.06, 'sine', 0.08);
        }
        const denied = this.player.consumeAttackDenied();
        if (denied === 'mana') {
            this._playBeep(240, 0.08, 'square', 0.10);
        }

        // Play the sword slash SFX the moment the player starts a swing.
        if (this.player._attackJustStarted) {
            this.player._attackJustStarted = false;
            this._playSwordSlash();
            // Looksmaxx (Agent 3, R12): swing tip spark — fire 3 hot motes
            // along the attack arc apex so the swing reads as physically
            // displacing air. Position: ~14px out from the player in the
            // attack direction, perpendicular spray.
            const ang = this._directionToAngle(this.player.attackDirection || this.player.direction);
            const tipX = this.player.cx + Math.cos(ang) * 14;
            const tipY = this.player.cy + Math.sin(ang) * 14 - 4;
            this._spawnParticles(tipX, tipY, {
                count: 3,
                angle: ang,
                spread: Math.PI * 0.85,
                minSpeed: 40,
                maxSpeed: 95,
                friction: 0.88,
                gravity: 20,
                life: 0.22,
                colors: ['#ffffff', '#fff4c0', '#ffd97a'],
                size: 1,
            });
            // Single 2px hot core dot for impact.
            this._spawnParticles(tipX, tipY, {
                count: 1,
                angle: ang,
                spread: Math.PI * 0.15,
                minSpeed: 0,
                maxSpeed: 4,
                friction: 0.9,
                gravity: 0,
                life: 0.12,
                colors: ['#ffffff'],
                size: 2,
            });
        }

        // Emit dash particles right after a dash starts (player sets _dashJustStarted).
        if (this.player._dashJustStarted) {
            this.player._dashJustStarted = false;
            const px = this.player.cx;
            const py = this.player.cy + 8;
            const ang = this._directionToAngle(this.player.direction) + Math.PI; // back-spray
            this._spawnParticles(px, py, {
                count: 14,
                angle: ang,
                spread: Math.PI * 0.5,
                minSpeed: 40,
                maxSpeed: 120,
                friction: 0.82,
                gravity: 40,
                life: 0.42,
                colors: ['#bde4ff', '#8fffe1', '#ffffff', '#6fc3ff'],
                size: 2,
            });
            this.screenShake = Math.max(this.screenShake, 0.45);
            this._playBeep(620, 0.07, 'sawtooth', 0.1);
            this._playBeep(960, 0.06, 'triangle', 0.08);
            // Looksmaxx (Agent 3, R12): forward-spray + camera kick FORWARD
            // (the dash direction) + brief pickup pulse + tip spark. Reads
            // as a real burst of motion rather than just back-dust.
            const dashAng = this._directionToAngle(this.player.direction);
            this._spawnParticles(
                px + Math.cos(dashAng) * 6,
                py - 6 + Math.sin(dashAng) * 4,
                {
                    count: 8,
                    angle: dashAng,
                    spread: Math.PI * 0.35,
                    minSpeed: 80,
                    maxSpeed: 180,
                    friction: 0.84,
                    gravity: 0,
                    life: 0.25,
                    colors: ['#ffffff', '#dffaff', '#8fffe1'],
                    size: 1,
                    shrink: true,
                },
            );
            this.applyCameraKick(
                Math.cos(dashAng) * -4,
                Math.sin(dashAng) * -4,
                0.18,
            );
            this.spawnPickupPulse(this.player.cx, this.player.cy - 4, {
                life: 0.28,
                r0: 5,
                r1: 18,
                color: 'rgba(180, 240, 255, 0.85)',
                secondary: 'rgba(255, 255, 255, 0.55)',
                thickness: 1.4,
            });
        }

        // Ambient dust when moving (adds life to motion).
        if (this.player.moving && Math.random() < dt * 6) {
            this._spawnParticles(
                this.player.cx + (Math.random() - 0.5) * 6,
                this.player.y + this.player.h - 4,
                {
                    count: 1,
                    angle: -Math.PI / 2,
                    spread: Math.PI * 0.35,
                    minSpeed: 4,
                    maxSpeed: 14,
                    friction: 0.92,
                    gravity: -8,
                    life: 0.45,
                    colors: ['rgba(200, 220, 230, 0.55)', 'rgba(160, 200, 220, 0.4)'],
                    size: 1,
                    shrink: true,
                },
            );
        }

        for (const enemy of this.enemies) {
            const playerHpBefore = this.player.health;
            enemy.update(dt, this.player, this.world);
            if (enemy.pendingScreenShake) {
                this.screenShake = Math.max(this.screenShake, enemy.pendingScreenShake);
                enemy.pendingScreenShake = 0;
            }
            const damageTaken = playerHpBefore - this.player.health;
            if (damageTaken > 0) {
                this._spawnDamageNumber(this.player.cx, this.player.y - 2, damageTaken, { variant: 'player' });
            }
            // Looksmaxx (Agent 3, R12): tidewarden phase-2 transition burst.
            // Consumes pendingPhaseTransitionFx set when boss flips phases.
            // Big cyan shockwave + crit-flash + screen-flash + camera kick.
            if (enemy.pendingPhaseTransitionFx) {
                enemy.pendingPhaseTransitionFx = false;
                this.spawnPickupPulse(enemy.cx, enemy.cy, {
                    life: 1.0,
                    r0: 14,
                    r1: 80,
                    color: 'rgba(127, 229, 255, 0.95)',
                    secondary: 'rgba(220, 250, 255, 0.7)',
                    thickness: 2.8,
                });
                this._spawnCritFlash(enemy.cx, enemy.cy, {
                    life: 0.6,
                    color: '#7fe5ff',
                    scale: 3.0,
                    bolts: 12,
                });
                this._spawnParticles(enemy.cx, enemy.cy, {
                    count: 30,
                    spread: Math.PI * 2,
                    minSpeed: 50,
                    maxSpeed: 160,
                    friction: 0.88,
                    gravity: -8,
                    life: 1.2,
                    colors: ['#7fe5ff', '#dffaff', '#a4ddff', '#ffffff'],
                    size: 2,
                    shrink: true,
                });
                this.applyCameraKick(0, -6, 0.5);
                this.screenShake = Math.max(this.screenShake, 1.6);
                this.levelUpFlash = Math.max(this.levelUpFlash || 0, 0.9);
            }

            // Looksmaxx (Agent 3, R12): tank block deflect VFX. Consumes
            // pendingBlockFx set by TankEnemy.takeHit when a block triggers.
            if (enemy.pendingBlockFx) {
                enemy.pendingBlockFx = false;
                // Bright white deflect ring + 6-spark burst at the hit point
                // (we approximate hit point with enemy center top since the
                // exact hitbox-edge is wherever player swing landed).
                const bx = enemy.cx;
                const by = enemy.cy - 4;
                this.spawnPickupPulse(bx, by, {
                    life: 0.3,
                    r0: 6,
                    r1: 18,
                    color: 'rgba(255, 255, 230, 0.9)',
                    secondary: 'rgba(200, 230, 255, 0.6)',
                    thickness: 1.5,
                });
                this._spawnParticles(bx, by, {
                    count: 6,
                    spread: Math.PI * 2,
                    minSpeed: 30,
                    maxSpeed: 90,
                    friction: 0.86,
                    gravity: 30,
                    life: 0.25,
                    colors: ['#ffffff', '#ffeb99', '#dffaff'],
                    size: 1,
                });
                this._playBeep(880, 0.04, 'square', 0.05);
            }

            // Looksmaxx (Agent 3, R12): aggro acquisition flash. Detect the
            // moment an enemy transitions into 'chase' for the first time
            // since its last non-chase state, then emit a 2-mote red eye
            // flash above the head + a small ground exclamation puff.
            const prevState = enemy._lastSeenState;
            enemy._lastSeenState = enemy.state;
            if (prevState && prevState !== 'chase' && enemy.state === 'chase' && enemy.health > 0) {
                // Twin red eye motes — slightly above the sprite head.
                const eyeY = enemy.y + (enemy.h * 0.25);
                const eyeColor = enemy.kind === 'shroudWisp' ? ['#bff1ff', '#ffffff']
                    : enemy.kind === 'deepveilSpecter' ? ['#caa7ff', '#ffffff']
                    : ['#ff7068', '#ffd0c0'];
                // Two eyes at ±3px from center.
                this._spawnParticles(enemy.cx - 3, eyeY, {
                    count: 2,
                    angle: -Math.PI / 2,
                    spread: Math.PI * 0.3,
                    minSpeed: 2,
                    maxSpeed: 8,
                    friction: 0.92,
                    gravity: 12,
                    life: 0.45,
                    colors: eyeColor,
                    size: 2,
                });
                this._spawnParticles(enemy.cx + 3, eyeY, {
                    count: 2,
                    angle: -Math.PI / 2,
                    spread: Math.PI * 0.3,
                    minSpeed: 2,
                    maxSpeed: 8,
                    friction: 0.92,
                    gravity: 12,
                    life: 0.45,
                    colors: eyeColor,
                    size: 2,
                });
                // Small surprise puff at the enemy's feet.
                this._spawnParticles(enemy.cx, enemy.y + enemy.h - 2, {
                    count: 3,
                    angle: -Math.PI / 2,
                    spread: Math.PI * 0.65,
                    minSpeed: 12,
                    maxSpeed: 28,
                    friction: 0.9,
                    gravity: -30,
                    life: 0.4,
                    colors: ['rgba(255, 120, 120, 0.4)', 'rgba(255, 80, 80, 0.5)', 'rgba(255, 255, 255, 0.5)'],
                    size: 2,
                });
            }

            // Looksmaxx (Agent 3, R12): wounded-enemy bleed trail. When an
            // enemy is below 50% HP and actively chasing, emit a small
            // color-coded drip every ~0.4s. Tiny perf cost (1-2 particles
            // per wounded enemy per tick), reads as "this thing is bleeding
            // out" — great for telegraphing kill priority.
            if (enemy.state === 'chase' && enemy.health > 0 && enemy.maxHealth > 0
                && enemy.health / enemy.maxHealth < 0.5 && !enemy.config?.isBoss) {
                enemy._bleedTrailTimer = (enemy._bleedTrailTimer || 0) - dt;
                if (enemy._bleedTrailTimer <= 0) {
                    enemy._bleedTrailTimer = 0.32 + Math.random() * 0.18;
                    const bleedColor = enemy.kind === 'shroudWisp' ? ['rgba(127, 229, 255, 0.55)', 'rgba(80, 180, 220, 0.45)']
                        : enemy.kind === 'blightworm' ? ['rgba(180, 160, 130, 0.55)', 'rgba(140, 120, 90, 0.45)']
                        : enemy.kind === 'sunscarab' ? ['rgba(255, 162, 78, 0.55)', 'rgba(196, 75, 26, 0.45)']
                        : enemy.kind === 'duneWarden' ? ['rgba(214, 169, 106, 0.55)', 'rgba(168, 130, 75, 0.45)']
                        : enemy.kind === 'coralCrawler' ? ['rgba(255, 143, 174, 0.55)', 'rgba(255, 85, 119, 0.45)']
                        : enemy.kind === 'deepveilSpecter' ? ['rgba(165, 124, 255, 0.55)', 'rgba(120, 80, 180, 0.45)']
                        : ['rgba(200, 80, 80, 0.55)', 'rgba(160, 60, 60, 0.45)'];
                    this._spawnParticles(enemy.cx, enemy.cy + 4, {
                        count: 2,
                        angle: Math.PI / 2,        // dripping downward
                        spread: Math.PI * 0.45,
                        minSpeed: 6,
                        maxSpeed: 14,
                        friction: 0.92,
                        gravity: 70,
                        life: 0.55,
                        colors: bleedColor,
                        size: 2,
                        shrink: true,
                    });
                }
            }
            // Harvest archer arrows
            if (typeof enemy.consumeProjectile === 'function') {
                const proj = enemy.consumeProjectile();
                if (proj) this._spawnEnemyProjectile(proj);
            }
            // Tidewarden boss — harvest Phase 1 summons and Phase 2 volleys.
            if (typeof enemy.consumeSummon === 'function') {
                const summon = enemy.consumeSummon();
                if (summon) this._spawnTidewardenSummon(enemy, summon);
            }
            if (typeof enemy.consumeVolley === 'function') {
                const volley = enemy.consumeVolley();
                if (Array.isArray(volley)) {
                    for (const bolt of volley) this._spawnEnemyProjectile(bolt);
                    this._playBeep(220, 0.18, 'sawtooth', 0.16);
                    // Looksmaxx (Agent 3, R12): volley fire burst — cyan
                    // pulse at the boss center + 4-bolt crit flash. Reads
                    // as 'she just unloaded a volley' on top of the bolts.
                    if (volley.length > 0) {
                        this.spawnPickupPulse(enemy.cx, enemy.cy, {
                            life: 0.4,
                            r0: 8,
                            r1: 26,
                            color: 'rgba(127, 229, 255, 0.9)',
                            secondary: 'rgba(220, 250, 255, 0.6)',
                            thickness: 1.8,
                        });
                        this._spawnCritFlash(enemy.cx, enemy.cy, {
                            life: 0.25,
                            color: '#7fe5ff',
                            scale: 1.6,
                            bolts: 4,
                        });
                    }
                }
            }
            if (typeof enemy.consumeTelegraph === 'function') {
                const tel = enemy.consumeTelegraph();
                if (tel) {
                    if (!this.tidewardenTelegraphs) this.tidewardenTelegraphs = [];
                    this.tidewardenTelegraphs.push(tel);
                }
            }
            if (typeof enemy.consumeAwake === 'function' && enemy.consumeAwake()) {
                this.importantToast = 'THE TIDEWARDEN AWAKENS';
                this.importantToastTimer = 3.2;
                this.screenShake = Math.max(this.screenShake, 1.4);
                this._playBossAwakeningCrescendo();
                // Looksmaxx (Agent 3, R12): Tidewarden awakening burst —
                // bigger than the normal emerge because this is when she
                // truly reveals herself for combat.
                this.spawnPickupPulse(enemy.cx, enemy.cy, {
                    life: 1.4,
                    r0: 16,
                    r1: 120,
                    color: 'rgba(127, 229, 255, 0.95)',
                    secondary: 'rgba(220, 250, 255, 0.7)',
                    thickness: 3.2,
                });
                this._spawnCritFlash(enemy.cx, enemy.cy, {
                    life: 0.8,
                    color: '#7fe5ff',
                    scale: 4.0,
                    bolts: 16,
                });
                this.levelUpFlash = Math.max(this.levelUpFlash || 0, 1.3);
                this.applyCameraKick(0, -12, 0.8);
                this.hitStopTimer = Math.max(this.hitStopTimer, 0.16);
            }
            // Harvest goliath swing FX
            if (typeof enemy.consumeSwingFx === 'function') {
                const fx = enemy.consumeSwingFx();
                if (fx) {
                    this.swingFx.push(fx);
                    this.screenShake = Math.max(this.screenShake, 0.5);
                    this._spawnParticles(fx.x, fx.y, {
                        count: 14,
                        spread: Math.PI * 2,
                        minSpeed: 60,
                        maxSpeed: 150,
                        friction: 0.85,
                        gravity: 40,
                        life: 0.4,
                        colors: ['#caa78a', '#8a6a4a', '#ffe4a8', '#704528'],
                        size: 2,
                    });
                    // Looksmaxx (Agent 3, R12): goliath AOE shockwave pulse
                    // + small camera kick so the heavy swing lands with
                    // proper weight.
                    this.spawnPickupPulse(fx.x, fx.y, {
                        life: 0.4,
                        r0: 8,
                        r1: 32,
                        color: 'rgba(255, 180, 100, 0.85)',
                        secondary: 'rgba(202, 167, 138, 0.55)',
                        thickness: 1.6,
                    });
                    // Kick AWAY from goliath (push the player visually).
                    if (this.player) {
                        const dx = this.player.cx - fx.x;
                        const dy = this.player.cy - fx.y;
                        const mag = Math.hypot(dx, dy) || 1;
                        this.applyCameraKick(
                            (dx / mag) * 5,
                            (dy / mag) * 5,
                            0.2,
                        );
                    }
                }
            }
        }

        // Cull dead enemies via in-place compaction instead of `.filter()`.
        // This runs every frame; compaction keeps the SAME array reference
        // (no per-frame allocation, no GC churn) and preserves order.
        let _ew = 0;
        for (let _er = 0; _er < this.enemies.length; _er++) {
            const _e = this.enemies[_er];
            if (_e.state !== 'dead') this.enemies[_ew++] = _e;
        }
        this.enemies.length = _ew;
        this._updateEnemySpawners(dt);
        this._updateProjectiles(dt);
        this._updateItemDrops(dt);
        this._updateSwingFx(dt);
        this._resolveCombat();
        this._updateObjectiveState(dt);
        this._updateNpcInteraction();
        this._updateHudInput();
        this._updateParticles(dt);
        this._updateCritFlashes(dt);
        this._updatePickupPulses(dt);
        this._updateDamageNumbers(dt);

        if (this.player && this.player.justTookDamage) {
            this.player.justTookDamage = false;
            this.screenShake = Math.max(this.screenShake, 0.4);
            this.hpDamageFlash = 1.0;
            // Looksmaxx (Agent 3, R12): Worm Heart fatal-negate proc
            // celebration — the player just got SAVED from death. Big
            // crimson-amber pulse + 12-bolt crit flash + screen flash +
            // 'WORM HEART' toast.
            if (this.player.wormHeartJustTriggered) {
                this.player.wormHeartJustTriggered = false;
                this.toast = 'WORM HEART, RESCUED';
                this.toastTimer = 2.8;
                this.spawnPickupPulse(this.player.cx, this.player.cy - 4, {
                    life: 1.0,
                    r0: 8,
                    r1: 56,
                    color: 'rgba(255, 90, 70, 0.95)',
                    secondary: 'rgba(255, 230, 130, 0.7)',
                    thickness: 2.8,
                });
                this._spawnCritFlash(this.player.cx, this.player.cy, {
                    life: 0.6,
                    color: '#ff5050',
                    scale: 3.2,
                    bolts: 12,
                });
                this._spawnParticles(this.player.cx, this.player.cy, {
                    count: 32,
                    spread: Math.PI * 2,
                    minSpeed: 50,
                    maxSpeed: 160,
                    friction: 0.86,
                    gravity: -10,
                    life: 1.2,
                    colors: ['#ff5050', '#ff9050', '#ffd773', '#ffffff'],
                    size: 2,
                    shrink: true,
                });
                this.applyCameraKick(0, -10, 0.6);
                this.levelUpFlash = Math.max(this.levelUpFlash || 0, 1.2);
                this.hitStopTimer = Math.max(this.hitStopTimer, 0.18);
                this.screenShake = Math.max(this.screenShake, 2.0);
                this._playBeep(180, 0.4, 'sine', 0.22);
                this._playBeep(360, 0.6, 'triangle', 0.18);
                this._playBeep(720, 0.5, 'sine', 0.14);
                return; // Skip the normal damage-impact stack — wormheart wins.
            }
            // Looksmaxx (Agent 3, R12): big red impact-flash + camera kick
            // when the player takes damage. The kick directs AWAY from the
            // damage-push vector so it reads as "I was hit from over there".
            this._spawnCritFlash(this.player.cx, this.player.cy, {
                life: 0.22,
                color: '#ff6060',
                scale: 1.4,
                bolts: 4,
            });
            const dp = this.player.damagePush || { x: 0, y: 0 };
            const kickMag = 7;
            const kickLen = Math.hypot(dp.x, dp.y) || 1;
            this.applyCameraKick(
                (dp.x / kickLen) * kickMag,
                (dp.y / kickLen) * kickMag,
                0.25,
            );
            // Brief red full-screen wash via the existing levelUpFlash slot
            // — repurposed slightly here as a quick damage tint. Honors
            // motionSickness if disabled.
            if (!this.settings.motionSickness) {
                this._damageScreenFlash = Math.max(this._damageScreenFlash || 0, 0.5);
            }
        }
        if (this._damageScreenFlash > 0) {
            this._damageScreenFlash = Math.max(0, this._damageScreenFlash - (dt * 3));
        }

        if (this.goliathUnlockTimer > 0) {
            this.goliathUnlockTimer = Math.max(0, this.goliathUnlockTimer - dt);
            if (this.goliathUnlockTimer === 0 && !this.goliathsUnlocked) {
                this.goliathsUnlocked = true;
                this._spawnDeferredGoliaths();
            }
        }

        this._updateBossState(dt);
        this._updateTidewardenState(dt);

        // Smooth HP bar visual catch-up updates
        const playerHpPct = this.player.maxHealth > 0 ? this.player.health / this.player.maxHealth : 1;
        if (this._visualPlayerHp === undefined) this._visualPlayerHp = playerHpPct;
        if (this._visualPlayerHp < playerHpPct) {
            this._visualPlayerHp = playerHpPct;
        } else if (this._visualPlayerHp > playerHpPct) {
            this._visualPlayerHp = Math.max(playerHpPct, this._visualPlayerHp - dt * 0.38);
        }

        if (this.sandwormBoss) {
            const sandwormHpPct = this.sandwormBoss.health / this.sandwormBoss.maxHealth;
            if (this._visualSandwormHp === undefined) this._visualSandwormHp = sandwormHpPct;
            if (this._visualSandwormHp < sandwormHpPct) {
                this._visualSandwormHp = sandwormHpPct;
            } else if (this._visualSandwormHp > sandwormHpPct) {
                this._visualSandwormHp = Math.max(sandwormHpPct, this._visualSandwormHp - dt * 0.3);
            }
        } else {
            this._visualSandwormHp = undefined;
        }

        if (this.tidewardenBoss) {
            const tidewardenHpPct = this.tidewardenBoss.health / this.tidewardenBoss.maxHealth;
            if (this._visualTidewardenHp === undefined) this._visualTidewardenHp = tidewardenHpPct;
            if (this._visualTidewardenHp < tidewardenHpPct) {
                this._visualTidewardenHp = tidewardenHpPct;
            } else if (this._visualTidewardenHp > tidewardenHpPct) {
                this._visualTidewardenHp = Math.max(tidewardenHpPct, this._visualTidewardenHp - dt * 0.3);
            }
        } else {
            this._visualTidewardenHp = undefined;
        }

        // Low-health pulse: fades in below 30% HP, pulses with sine, fades out above.
        const hpFrac = this.player.maxHealth > 0 ? this.player.health / this.player.maxHealth : 1;
        if (this.player.health > 0 && hpFrac <= 0.3) {
            const target = 0.5 + 0.5 * Math.sin(this.gameTime * 5.5);
            const severity = 1 - hpFrac / 0.3;
            this.lowHealthPulse += ((0.35 + 0.65 * target) * (0.5 + severity * 0.5) - this.lowHealthPulse) * Math.min(1, dt * 6);

            // Heartbeat audio thump
            this._heartbeatAudioTimer = (this._heartbeatAudioTimer || 0) - dt;
            if (this._heartbeatAudioTimer <= 0) {
                this._heartbeatAudioTimer = 1.14; // match the 5.5 rad/s visual frequency
                const vol = 0.22 * severity;
                this._playBeep(65, 0.09, 'sine', vol);
                setTimeout(() => {
                    if (this.player && this.player.health > 0 && (this.player.health / this.player.maxHealth) <= 0.3) {
                        this._playBeep(55, 0.12, 'sine', vol * 0.85);
                    }
                }, 140);
            }
        } else {
            this.lowHealthPulse = Math.max(0, this.lowHealthPulse - dt * 2.5);
            this._heartbeatAudioTimer = 0;
        }

        let cameraTarget = this.player;
        if (this.landmarkDiscovery) {
            const age = this.gameTime - this.landmarkDiscovery.startedAt;
            const composition = this._landmarkDiscoveryCompositionPoint(this.landmarkDiscovery);
            const focusX = composition.x;
            const focusY = composition.y;
            if (age >= 0 && age < 2.6 && Number.isFinite(focusX) && Number.isFinite(focusY)) {
                // The focus point is already the safe union of player + prop,
                // so this stronger blend reveals the whole place without ever
                // abandoning control or snapping the hero offscreen.
                const inT = Math.min(1, age / 0.35);
                const outT = Math.min(1, (2.6 - age) / 0.65);
                const weight = 0.82 * Math.min(inT, outT);
                cameraTarget = {
                    cx: this.player.cx + (focusX - this.player.cx) * weight,
                    cy: this.player.cy + (focusY - this.player.cy) * weight,
                    moving: this.player.moving,
                    direction: this.player.direction,
                };
            }
        }
        this.camera.follow(cameraTarget, this.world.pixelW, this.world.pixelH, dt);

        if (this.player.health <= 0 && !this.deathState) {
            this._triggerDeath();
            return;
        }

        this.screenShake = Math.max(0, this.screenShake - dt * 8);
        // Looksmaxx (Agent 3, R12): camera-kick decay. Higher dt-multiplier
        // = snappier recovery so each kick reads as a sharp impulse.
        if (this._cameraKick && this._cameraKick.life > 0) {
            this._cameraKick.life = Math.max(0, this._cameraKick.life - dt * 6);
            if (this._cameraKick.life <= 0) this._cameraKick = null;
        }
        this.toastTimer = Math.max(0, this.toastTimer - dt);
        this.importantToastTimer = Math.max(0, this.importantToastTimer - dt);
        this.objectivePulseTimer = Math.max(0, this.objectivePulseTimer - dt);
        this._updateLevelProgressFx(dt);

        this.saveTimer += dt;
        if (this.saveTimer >= 1.0) {
            this.saveTimer = 0;
            this._saveGame();
        }
    }

    _landmarkDiscoveryCompositionPoint(discovery) {
        if (!discovery || !this.player) {
            return { x: discovery?.focusX, y: discovery?.focusY };
        }
        const hasBounds = [
            discovery.propX, discovery.propY, discovery.propW,
            discovery.propH, discovery.propBaseY,
        ].every(Number.isFinite);
        if (!hasBounds) return { x: discovery.focusX, y: discovery.focusY };

        // Compose the visible artwork and the hero as a two-subject scene.
        // Small inset trims transparent master-canvas margins without ever
        // claiming less than the collision footprint at the base.
        const artInsetX = Math.min(6, Math.max(1, Math.round(discovery.propW * 0.04)));
        const landmarkLeft = discovery.propX + artInsetX;
        const landmarkRight = discovery.propX + discovery.propW - artInsetX;
        const landmarkTop = discovery.propY + Math.min(4, Math.round(discovery.propH * 0.04));
        const landmarkBottom = discovery.propBaseY + 3;
        const playerLeft = this.player.cx - 13;
        const playerRight = this.player.cx + 13;
        const playerTop = this.player.y + 2;
        const playerBottom = this.player.y + this.player.h;
        const left = Math.min(landmarkLeft, playerLeft);
        const right = Math.max(landmarkRight, playerRight);
        const top = Math.min(landmarkTop, playerTop);
        const bottom = Math.max(landmarkBottom, playerBottom);

        let x = (left + right) * 0.5;
        let y = (top + bottom) * 0.5 + 5;
        // Wide masters must not drag the camera far enough to strand the
        // player. The cap also prevents malicious/old save data from causing a
        // giant camera excursion if bounds were corrupted.
        x = Math.max(this.player.cx - 54, Math.min(this.player.cx + 54, x));
        y = Math.max(this.player.cy - 32, Math.min(this.player.cy + 32, y));
        return { x, y };
    }

    _playerNearElara() {
        if (!this.elara) return false;
        const r = this.elara.getInteractRect();
        const pr = this.player.getHitbox();
        return rectsOverlap(pr, r);
    }

    _playerNearBoatman() {
        if (!this.boatman) return false;
        return rectsOverlap(this.player.getHitbox(), this.boatman.getInteractRect());
    }

    _getNearbyNpc() {
        if (!this.player || !this.npcs || !this.npcs.length) return null;
        const hitbox = this.player.getHitbox();
        let best = null;
        let bestDist = Number.POSITIVE_INFINITY;
        for (const npc of this.npcs) {
            if (!rectsOverlap(hitbox, npc.getInteractRect())) continue;
            const dx = npc.cx - this.player.cx;
            const dy = npc.cy - this.player.cy;
            const dist = dx * dx + dy * dy;
            if (dist < bestDist) {
                best = npc;
                bestDist = dist;
            }
        }
        return best;
    }

    _getReadyQuestNpc() {
        if (!this.npcs || !this.npcs.length) return null;
        return this.npcs.find((npc) => this._npcQuestState(npc) === 'ready') || null;
    }

    _getTrackedSideQuestNpc() {
        const ready = this._getReadyQuestNpc();
        if (ready) return ready;
        if (!this.npcs || !this.npcs.length) return null;
        return this.npcs.find((npc) => this._npcQuestState(npc) === 'active' && npc.visits > 0) || null;
    }

    _npcInteractLabel(npc) {
        const questState = this._npcQuestState(npc);
        if (questState === 'ready') return `E: TURN IN TO ${npc.promptLabel}`;
        if (questState === 'active' && npc.visits > 0) {
            const progress = this._npcQuestProgress(npc.effect || {});
            return `E: ${npc.promptLabel} ${progress.text}`;
        }
        return `E: TALK TO ${npc.promptLabel}`;
    }

    _playerNearBoat() {
        if (!this.boat || this.ridingBoat) return false;
        return rectsOverlap(this.player.getHitbox(), this.boat.getInteractRect());
    }

    _tryToggleBoat() {
        if (this.ridingBoat) {
            return this._tryDismountBoat();
        }
        if (this._playerNearBoat()) {
            this._mountBoat();
            return true;
        }
        return false;
    }

    _mountBoat() {
        if (!this.boat) return;
        this.ridingBoat = true;
        this.boat.ridden = true;
        this.player.x = this.boat.x - 2;
        this.player.y = this.boat.y - 21;
        this.toast = 'BOARDED THE ROWBOAT, E TO DISMOUNT';
        this.toastTimer = 2.2;
        this._playBeep(620, 0.08, 'triangle', 0.12);
        this._refreshEntityColliders();
        // Looksmaxx (Agent 3, R12): water splash on board — emit foam +
        // pulse ring at the boat waterline.
        const bx = this.boat.x + this.boat.w / 2;
        const by = this.boat.y + this.boat.h - 2;
        this._spawnParticles(bx, by, {
            count: 16,
            angle: -Math.PI / 2,
            spread: Math.PI * 0.95,
            minSpeed: 30,
            maxSpeed: 90,
            friction: 0.86,
            gravity: 80,
            life: 0.65,
            colors: ['rgba(220, 240, 255, 0.85)', 'rgba(180, 220, 240, 0.7)', '#ffffff'],
            size: 2,
            shrink: true,
        });
        this.spawnPickupPulse(bx, by, {
            life: 0.45,
            r0: 5,
            r1: 26,
            color: 'rgba(200, 230, 255, 0.85)',
            secondary: 'rgba(255, 255, 255, 0.6)',
            thickness: 1.5,
        });
    }

    _tryDismountBoat() {
        if (!this.boat || !this.ridingBoat) return false;
        // Search outward in a spiral for a clear walker-collision tile that is land (tile > 1).
        // IMPORTANT: only accept a landing spot from which the player could re-board —
        // i.e. their hitbox at that spot still overlaps the boat's interact rect.
        // Otherwise the player can step ashore too far out and get stranded on land.
        const TILE_PX = 16;
        const cx = this.boat.x + this.boat.w / 2;
        const cy = this.boat.y + this.boat.h / 2;
        const baseCol = Math.floor(cx / TILE_PX);
        const baseRow = Math.floor(cy / TILE_PX);
        const boardRect = this.boat.getInteractRect();
        const hb = this.player.hitbox;
        for (let radius = 1; radius <= 3; radius++) {
            for (let dr = -radius; dr <= radius; dr++) {
                for (let dc = -radius; dc <= radius; dc++) {
                    if (Math.max(Math.abs(dr), Math.abs(dc)) !== radius) continue;
                    const col = baseCol + dc;
                    const row = baseRow + dr;
                    const tile = this.world.tileAt(col, row);
                    if (tile <= 1) continue; // skip water
                    const px = col * TILE_PX - hb.ox; // center hitbox on tile
                    const py = row * TILE_PX - hb.oy + 3;
                    // Re-board reachability check: the landed hitbox must still
                    // intersect the boat's interact rect so the player isn't stranded.
                    const landedHitbox = {
                        x: px + hb.ox,
                        y: py + hb.oy,
                        w: hb.w,
                        h: hb.h,
                    };
                    if (!rectsOverlap(landedHitbox, boardRect)) continue;
                    if (this._isPlayerSpotClear(px, py, true)) {
                        this.player.x = px;
                        this.player.y = py;
                        this.player.collisionMode = 'walker';
                        this.ridingBoat = false;
                        this.boat.ridden = false;
                        this.toast = 'STEPPED ASHORE';
                        this.toastTimer = 1.6;
                        this._playBeep(520, 0.08, 'triangle', 0.12);
                        this._refreshEntityColliders();
                        // Looksmaxx (Agent 3, R12): step-ashore splash.
                        const sx = this.player.cx;
                        const sy = this.player.y + this.player.h - 2;
                        this._spawnParticles(sx, sy, {
                            count: 8,
                            angle: -Math.PI / 2,
                            spread: Math.PI * 0.9,
                            minSpeed: 18,
                            maxSpeed: 50,
                            friction: 0.88,
                            gravity: 60,
                            life: 0.5,
                            colors: ['rgba(220, 240, 255, 0.8)', '#ffffff', 'rgba(180, 220, 240, 0.6)'],
                            size: 2,
                            shrink: true,
                        });
                        this.spawnPickupPulse(sx, sy, {
                            life: 0.35,
                            r0: 4,
                            r1: 18,
                            color: 'rgba(200, 230, 255, 0.7)',
                            secondary: 'rgba(255, 255, 255, 0.5)',
                            thickness: 1.3,
                        });
                        return true;
                    }
                }
            }
        }
        this.toast = 'PADDLE CLOSER TO SHORE';
        this.toastTimer = 1.4;
        this._playBeep(280, 0.08, 'square', 0.1);
        return false;
    }

    // Test whether the player's hitbox at (px, py) overlaps any collider/solid tile.
    // When ignoreBoat is true, the boat's collider is excluded (used during dismount).
    _isPlayerSpotClear(px, py, ignoreBoat = false) {
        const ox = 11, oy = 26, w = 10, h = 10;
        const hx = px + ox;
        const hy = py + oy;
        if (this.world.collides(hx, hy, w, h, 'walker')) {
            // collides() checks both tiles AND entity colliders. If ignoreBoat, recheck excluding boat.
            if (!ignoreBoat) return false;
        } else {
            return true;
        }
        // Re-check tiles only.
        const c0 = Math.floor(hx / 16);
        const r0 = Math.floor(hy / 16);
        const c1 = Math.floor((hx + w - 1) / 16);
        const r1 = Math.floor((hy + h - 1) / 16);
        for (let r = r0; r <= r1; r++) {
            for (let c = c0; c <= c1; c++) {
                const t = this.world.tileAt(c, r);
                if (t === 0 || t === 1 || t === 6 || t === 7 || t === 8) return false;
            }
        }
        // Check entity colliders, optionally skipping the boat.
        const rect = { x: hx, y: hy, w, h };
        for (const ec of this.world.entityColliders) {
            if (ignoreBoat && this.boat && ec.x === Math.round(this.boat.x + 4) && ec.y === Math.round(this.boat.y + this.boat.h - 6)) continue;
            if (rect.x < ec.x + ec.w && rect.x + rect.w > ec.x && rect.y < ec.y + ec.h && rect.y + rect.h > ec.y) return false;
        }
        for (const pc of this.world.propColliders) {
            if (rect.x < pc.x + pc.w && rect.x + rect.w > pc.x && rect.y < pc.y + pc.h && rect.y + rect.h > pc.y) return false;
        }
        return true;
    }

    // Safely place the player near a target (entity with x,y[,w,h]) by spiraling outward
    // until a hitbox-clear spot is found. Used by admin teleports and dismount fallback.
    _placePlayerNear(target, preferOffsets = null) {
        if (!target) return false;
        const TILE_PX = 16;
        const cx = (target.cx !== undefined) ? target.cx : (target.x + (target.w || 16) / 2);
        const cy = (target.cy !== undefined) ? target.cy : (target.y + (target.h || 16) / 2);
        const tries = preferOffsets || [];
        // Default ring of nearby offsets — try very-close placements first so
        // the teleport drops the player inside the target's interact rect.
        if (!tries.length) {
            for (let radius = 8; radius <= 96; radius += 8) {
                tries.push({ dx: 0, dy: radius });   // south
                tries.push({ dx: -radius, dy: 0 });  // west
                tries.push({ dx: radius, dy: 0 });   // east
                tries.push({ dx: 0, dy: -radius });  // north
                tries.push({ dx: -radius, dy: radius });
                tries.push({ dx: radius, dy: radius });
                tries.push({ dx: -radius, dy: -radius });
                tries.push({ dx: radius, dy: -radius });
            }
        }
        for (const off of tries) {
            const px = Math.round(cx + off.dx - 16); // player width 32 → -16
            const py = Math.round(cy + off.dy - 32); // player height 40, hitbox at oy=26 → roughly center
            if (this._isPlayerSpotClear(px, py)) {
                this.player.x = px;
                this.player.y = py;
                return true;
            }
        }
        return false;
    }

    _openBoatmanDialog() {
        // The original boatman_dialogue_*.png panels had the text BAKED into
        // the artwork in a rounded lowercase font that didn't match every
        // other NPC's pixel uppercase font. Switching to runtime-rendered
        // pages preserves the same dialogue text but renders it via the
        // shared pixel font, fixing the typography inconsistency.
        // Source: P1-1 from 2026-04-26 playtest meta-analysis.
        const portrait = this.assets.boatmanSprite || this.assets.boatmanIdleFrames?.[0] || null;
        const accent = '#ffd58a';
        const lines = [
            'EY THERE. YOU LOOK LIKE YOU HAVE PLACES TO BE AND A WHOLE LOT OF WATER IN YOUR WAY.',
            'TELL YOU WHAT. I HAVE THIS TRUSTY WOODEN ROWBOAT JUST SITTING HERE COLLECTING MOSS. HOW ABOUT I LEND IT TO YOU. PERMANENTLY.',
            'DO NOT ASK WHERE I GOT IT, AND I WILL NOT ASK WHERE YOU ARE ROWING IT. DEAL?',
        ];
        const pages = lines.flatMap((body) => (
            this._paginateNpcDialogBody(body).map((pageBody) => ({
                speaker: 'BOATMAN',
                title: 'FERRY KEEPER',
                body: pageBody,
                accent,
                portrait,
            }))
        ));
        this.dialog = {
            kind: 'boatman',
            pages,
            index: 0,
            soundTimer: DIALOG_SOUND_DURATION,
            grantMapAfter: -1,
        };
        // Drop the keypress that opened the dialog so it doesn't immediately
        // advance to the next page on the same frame.
        if (this.input) this.input.pressed = {};
        this._playBeep(600, 0.08, 'triangle', 0.12);
        this._startTextSound();
    }

    _grantBoat() {
        if (this.hasBoat) return;
        this.hasBoat = true;
        this.hasTalkedToBoatman = true;
        if (this.world && this.world.boatSpawn) {
            this.boat = new Boat(this.world.boatSpawn.x, this.world.boatSpawn.y, this.assets);
            this.boat.ridden = false;
            this._refreshEntityColliders();
        }
        this.toast = 'ROWBOAT UNLOCKED, E BY THE BOAT TO RIDE';
        this.toastTimer = 3.2;
        this._playBeep(880, 0.14, 'triangle', 0.18);
        this._playBeep(1180, 0.2, 'sine', 0.12);
    }

    _getDestroyedCrystalCount(requirement = {}) {
        return (this.crystals || []).filter((crystal) => (
            crystal.destroyed &&
            (!requirement.kind || crystal.kind === requirement.kind)
        )).length;
    }

    _getEnemyKillCount(requirement = {}) {
        const counts = this.enemyKillCounts || { total: 0, kinds: {}, biomes: {} };
        if (requirement.kind) return counts.kinds?.[normalizeEnemyKind(requirement.kind)] || 0;
        if (requirement.biome) return counts.biomes?.[requirement.biome] || 0;
        return counts.total || 0;
    }

    _getLoreReadCount() {
        return (this.loreStones || []).filter((stone) => stone.read).length;
    }

    _npcQuestProgress(effect = {}) {
        const requirement = effect.require || {};
        const entries = [];
        if (requirement.enemyKills) {
            const needed = requirement.enemyKills.count || 1;
            entries.push({
                current: this._getEnemyKillCount(requirement.enemyKills),
                needed,
                label: requirement.enemyKills.label || 'FOES',
            });
        }
        if (requirement.crystals) {
            const needed = requirement.crystals.count || 1;
            entries.push({
                current: this._getDestroyedCrystalCount(requirement.crystals),
                needed,
                label: requirement.crystals.label || 'CRYSTALS',
            });
        }
        if (requirement.loreRead) {
            const needed = requirement.loreRead.count || 1;
            entries.push({
                current: this._getLoreReadCount(),
                needed,
                label: requirement.loreRead.label || 'MARKERS',
            });
        }
        if (requirement.flags) {
            for (const [key, label] of Object.entries(requirement.flags)) {
                entries.push({
                    current: this._npcQuestFlagMet(key) ? 1 : 0,
                    needed: 1,
                    label: label || key.toUpperCase(),
                });
            }
        }
        const tracked = entries.find((entry) => entry.current < entry.needed) || entries[0] || {
            current: 0,
            needed: 1,
            label: 'TASK',
        };
        const current = Math.min(tracked.current, tracked.needed);
        return {
            current,
            needed: tracked.needed,
            remaining: Math.max(0, tracked.needed - current),
            label: tracked.label,
            text: `${current}/${tracked.needed} ${tracked.label}`,
        };
    }

    _npcQuestFlagMet(key) {
        switch (key) {
            case 'hasMap': return !!this.hasMap;
            case 'hasBoat': return !!this.hasBoat;
            case 'hasLevelUpAbility': return !!this.hasLevelUpAbility;
            case 'hasReachedCanyons': return !!this.hasReachedCanyons;
            case 'hasReachedSaltFlats': return !!this.hasReachedSaltFlats;
            case 'hasReachedTropics': return !!this.hasReachedTropics;
            case 'bossSandworm': return !!this.bossDefeated?.sandworm;
            case 'allPillarsDestroyed': return this._allPillarsDestroyed();
            default: return false;
        }
    }

    _npcQuestRequirementsMet(requirement = {}) {
        if (requirement.requireAbility && !this.hasLevelUpAbility) return false;
        if (requirement.enemyKills && this._getEnemyKillCount(requirement.enemyKills) < (requirement.enemyKills.count || 1)) return false;
        if (requirement.crystals && this._getDestroyedCrystalCount(requirement.crystals) < (requirement.crystals.count || 1)) return false;
        if (requirement.loreRead && this._getLoreReadCount() < (requirement.loreRead.count || 1)) return false;
        if (requirement.flags) {
            for (const key of Object.keys(requirement.flags)) {
                if (!this._npcQuestFlagMet(key)) return false;
            }
        }
        return true;
    }

    _npcQuestState(npc) {
        const effect = npc?.effect;
        if (!effect || effect.type !== 'quest') return null;
        if (effect.once !== false && npc.used) return 'complete';
        return this._npcQuestRequirementsMet(effect.require || {}) ? 'ready' : 'active';
    }

    _formatNpcDialogLines(lines, npc) {
        const progress = this._npcQuestProgress(npc.effect || {});
        // WorldState tokens ({playerName}, {gold}, custom vars/counters) are merged
        // FIRST; the existing quest tokens override afterward so nothing regresses.
        // Live values (level/kills/realm) reflect current state at render time.
        const wsTokens = this.worldState ? this.worldState.getTokens() : {};
        const replacements = {
            ...wsTokens,
            playerName: (this.worldState && this.worldState.getVar('playerName')) || 'WANDERER',
            gold: this.worldState ? this.worldState.getCounter('gold') : 0,
            level: this.player ? this.player.level : 1,
            kills: (this.enemyKillCounts && this.enemyKillCounts.total) || 0,
            realm: this.currentRealmId,
            cooldown: Math.max(1, Math.ceil(npc.cooldown)),
            progress: progress.text,
            current: progress.current,
            needed: progress.needed,
            remaining: progress.remaining,
        };
        return (lines || []).map((line) => {
            let text = String(line || '');
            for (const [key, value] of Object.entries(replacements)) {
                text = text.replaceAll(`{${key}}`, value);
            }
            return text;
        });
    }

    _paginateNpcDialogBody(body) {
        // Round 5 — known-bug #9 (Boatman pages-mode dialog). Previously
        // this re-joined chunks of pre-wrapped lines with spaces and let
        // the renderer re-wrap them; a single word slipping across the
        // 202 px boundary on the second wrap caused page 1 to silently
        // lose its last line (the renderer hard-clips to 5 lines). Now
        // paginate emits page strings that are GUARANTEED to wrap to <= 5
        // lines because they are joined from the source-wrapped lines
        // with a deterministic newline marker, and the renderer below
        // prefers the marker over re-wrapping when present.
        const maxWidth = 202;
        const lines = this._wrapPixelText(body, maxWidth);
        if (lines.length <= 5) return [body];
        const pages = [];
        for (let i = 0; i < lines.length; i += 5) {
            // \n is the page-internal line separator. _wrapPixelText
            // strips whitespace including \n, so the renderer pre-splits
            // on \n before calling wrap — guarantees the per-page lines
            // never exceed the 5-line clip.
            pages.push(lines.slice(i, i + 5).join('\n'));
        }
        return pages;
    }

    _buildNpcDialogPages(npc) {
        const spec = npc.definition.dialog || {};
        const effect = npc.effect || {};
        let lines = spec.ready || spec.repeat || ['Stay safe out there.'];

        // Round 8 — Pit Turn 2. Arwen, the Cartographer of Echoes, appears
        // in all three realms with state-aware dialog. Priority order:
        // allRead > afterWarden > listened > deepOneRealm > realmLate >
        // realmMid > realmEarly. Cross-realm read counts come from
        // realmStates (saved boolean arrays of loreRead per realm) plus
        // the current realm's live loreStones.
        if (typeof npc.id === 'string' && npc.id.startsWith('arwen-cartographer')) {
            const totals = this._computeArwenReadTotals();
            let chosen;
            // Round 8 — Pit Turn 4. Night dialog beats everything except
            // the deepest completion gates. The player who finds Arwen
            // during shroud hour gets the most evocative line for that
            // realm — short, atmospheric, points them at the hidden stone.
            if (this._isShroudHour() && spec.night
                && !(totals.totalRead >= totals.totalStones && totals.totalStones > 0)
                && !this.bossDefeated?.tidewarden) {
                chosen = spec.night;
            } else if (totals.totalRead >= totals.totalStones && totals.totalStones > 0) {
                chosen = spec.allRead || spec.realmLate || spec.realmEarly;
            } else if (this.bossDefeated?.tidewarden) {
                chosen = spec.afterWarden || spec.realmLate || spec.realmEarly;
            } else if (this.tidewardenEcho) {
                chosen = spec.listened || spec.realmMid || spec.realmEarly;
            } else if (totals.deepOneRealm) {
                chosen = spec.deepOneRealm || spec.realmLate || spec.realmEarly;
            } else if (totals.realmRead >= 10) {
                chosen = spec.realmLate || spec.realmMid || spec.realmEarly;
            } else if (totals.realmRead >= 4) {
                chosen = spec.realmMid || spec.realmEarly;
            } else {
                chosen = spec.realmEarly || ['I AM ARWEN. I MAP THE PATHS BETWEEN VOICES.'];
            }
            return this._formatNpcDialogLines(chosen, npc).flatMap((body) => (
                this._paginateNpcDialogBody(body).map((pageBody) => ({
                    speaker: npc.name,
                    title: npc.title,
                    body: pageBody,
                    accent: npc.accent,
                    portrait: npc.portraitFrame,
                }))
            ));
        }

        // Round 8 — Pit Turn 6 (final word). THE CARNIVAL MASTER.
        // She cycles through three "card" fortunes on repeated visits,
        // then a farewell. Each card has its own dialog entry that
        // contains the fortune AND the immediate retraction (since
        // she's a fortune-teller who lies). The selector picks by
        // visit count modulo 4.
        if (npc.id === 'carnival-master-fortune') {
            const cardOrder = ['card_tide', 'card_stone', 'card_echo', 'farewell'];
            const visits = npc.visits || 0;
            const key = visits === 0 ? 'greeting' : cardOrder[(visits - 1) % cardOrder.length];
            const chosen = spec[key] || spec.greeting || lines;
            return this._formatNpcDialogLines(chosen, npc).flatMap((body) => (
                this._paginateNpcDialogBody(body).map((pageBody) => ({
                    speaker: npc.name,
                    title: npc.title,
                    body: pageBody,
                    accent: npc.accent,
                    portrait: npc.portraitFrame,
                }))
            ));
        }

        // Round 8 — Lighthouse Turn 1. Vess's dialog progresses with the
        // player's listening progress and is final after the Tidewarden
        // falls. Her schema doesn't use the standard ready/repeat shape
        // so we resolve it explicitly before the generic effect branches.
        // Lighthouse Turn 3 adds a SECRET 5th state behind 4 simultaneous
        // conditions — the hardest dialog gate in the game.
        if (npc.id === 'vess-quiet-keeper') {
            const heard = (this.listeningTiles || []).filter((t) => t.read).length;
            const total = (this.listeningTiles || []).length || 3;
            // Secret 5th line — all of: echo + constellation opened + all
            // stones read + Tidewarden defeated. Takes priority over
            // after_warden so a player who hits the full sequence sees
            // Vess's deepest line.
            const arwenTotals = this._computeArwenReadTotals();
            const allRead = arwenTotals.totalStones > 0
                && arwenTotals.totalRead >= arwenTotals.totalStones;
            if (
                spec.secret &&
                this.tidewardenEcho &&
                this.constellationOpenedOnce &&
                allRead &&
                this.bossDefeated?.tidewarden
            ) {
                lines = spec.secret;
            } else if (
                // Round 8 — Lighthouse Turn 5. Shroud-hour Vess for
                // players who listened but haven't fought yet AND show
                // up during night. One line, very specific window.
                spec.shroud &&
                this._isShroudHour() &&
                this.tidewardenEcho &&
                !this.bossDefeated?.tidewarden &&
                heard >= total
            ) {
                lines = spec.shroud;
            } else if (this.bossDefeated?.tidewarden) {
                lines = spec.after_warden || spec.all_heard || spec.greeting || lines;
            } else if (heard >= total) {
                lines = spec.all_heard || spec.midway || spec.greeting || lines;
            } else if (heard >= 1) {
                lines = spec.midway || spec.greeting || lines;
            } else {
                lines = spec.greeting || lines;
            }
            return this._formatNpcDialogLines(lines, npc).flatMap((body) => (
                this._paginateNpcDialogBody(body).map((pageBody) => ({
                    speaker: npc.name,
                    title: npc.title,
                    body: pageBody,
                    accent: npc.accent,
                    portrait: npc.portraitFrame,
                }))
            ));
        }

        if (effect.type === 'quest') {
            const questState = this._npcQuestState(npc);
            if (questState === 'complete') {
                lines = spec.used || spec.repeat || spec.ready || lines;
            } else if (questState === 'ready') {
                lines = spec.ready || lines;
            } else if (npc.visits > 0 && spec.repeat) {
                lines = spec.repeat;
            } else {
                lines = spec.active || spec.locked || lines;
            }
        } else if (effect.type === 'xp') {
            if (effect.requireAbility && !this.hasLevelUpAbility) {
                lines = spec.locked || spec.ready || lines;
            } else if (npc.used && effect.once) {
                lines = spec.used || spec.repeat || spec.ready || lines;
            } else {
                lines = spec.ready || lines;
            }
        } else if ((effect.type === 'heal' || effect.type === 'buff') && npc.cooldown > 0) {
            lines = spec.cooldown || spec.repeat || spec.ready || lines;
        } else if (npc.visits > 0 && spec.repeat) {
            lines = spec.repeat;
        }

        return this._formatNpcDialogLines(lines, npc).flatMap((body) => (
            this._paginateNpcDialogBody(body).map((pageBody) => ({
                speaker: npc.name,
                title: npc.title,
                body: pageBody,
                accent: npc.accent,
                portrait: npc.portraitFrame,
            }))
        ));
    }

    _openNpcDialog(npc) {
        if (!npc) return;
        const pages = this._buildNpcDialogPages(npc);
        this.dialog = {
            kind: 'npc',
            npc,
            pages,
            index: 0,
            soundTimer: DIALOG_SOUND_DURATION,
            onFinish: () => {
                npc.markVisited();
                this._resolveNpcEffect(npc);
            },
        };
        if (this.input) this.input.pressed = {};
        this._playBeep(620, 0.08, 'triangle', 0.12);
        this._startTextSound();
    }

    _grantNpcQuestReward(npc, effect) {
        const reward = effect.reward || {};
        const labels = [];

        if (reward.xp > 0) {
            this._awardXp(reward.xp, npc.cx, npc.y - 8);
            labels.push(`+${reward.xp} XP`);
        }

        if (reward.skillPoints > 0 && this.hasLevelUpAbility) {
            this.player.skillPoints += reward.skillPoints;
            this.skillHintPulse = 1;
            labels.push(`+${reward.skillPoints} SKILL`);
        }

        if (reward.heal) {
            const amount = reward.heal === 'full'
                ? this.player.maxHealth - this.player.health
                : Math.max(0, Number(reward.heal) || 0);
            if (amount > 0) {
                this.player.health = Math.min(this.player.maxHealth, this.player.health + amount);
                this._spawnDamageNumber(this.player.cx, this.player.y - 2, amount, { variant: 'heal' });
                labels.push(`+${amount} HP`);
            }
        }

        if (reward.buffId) {
            const duration = reward.duration || 45;
            this.player.grantShrineBuff(reward.buffId, duration);
            labels.push(`${reward.buffName || reward.buffId.toUpperCase()} ${duration}S`);
        }

        this.toast = effect.toast || labels.join(' | ') || 'QUEST COMPLETE';
        this.toastTimer = 2.4;
        this._playBeep(760, 0.08, 'triangle', 0.14);
        this._playBeep(1080, 0.14, 'sine', 0.1);
        this._spawnParticles(npc.cx, npc.y + 2, {
            count: 22,
            spread: Math.PI * 2,
            minSpeed: 28,
            maxSpeed: 100,
            friction: 0.9,
            gravity: -14,
            life: 0.75,
            colors: [npc.accent, '#ffffff', reward.color || '#ffe9a8'],
            size: 2,
        });
    }

    _resolveNpcEffect(npc) {
        const effect = npc?.effect;
        if (!effect) return;

        if (effect.type === 'heal') {
            if (this.bossState === 'preparing' || this.bossState === 'fighting') {
                this.toast = 'NO TIME TO PATCH WOUNDS MID-BATTLE';
                this.toastTimer = 1.8;
                this._playBeep(260, 0.08, 'square', 0.08);
                return;
            }
            if (this.player.health >= this.player.maxHealth) {
                this.toast = 'ALREADY AT FULL HEALTH';
                this.toastTimer = 1.4;
                this._playBeep(520, 0.06, 'square', 0.08);
                return;
            }
            this.player.health = this.player.maxHealth;
            npc.setCooldown(effect.cooldown);
            this.toast = effect.toast || 'FULL HEAL';
            this.toastTimer = 2.2;
            this._playBeep(880, 0.12, 'triangle', 0.14);
            this._playBeep(1180, 0.16, 'sine', 0.1);
            this._spawnParticles(this.player.cx, this.player.cy - 6, {
                count: 14,
                spread: Math.PI * 2,
                minSpeed: 24,
                maxSpeed: 78,
                friction: 0.9,
                gravity: -18,
                life: 0.72,
                colors: ['#9ef5ff', '#ffffff', '#dfffcf'],
                size: 2,
            });
            return;
        }

        if (effect.type === 'buff') {
            if (npc.cooldown > 0) return;
            this.player.grantShrineBuff(effect.buffId, effect.duration);
            npc.setCooldown(effect.cooldown);
            this.toast = `${effect.buffName || effect.buffId.toUpperCase()}, ${effect.duration}S`;
            this.toastTimer = 2.2;
            this._playBeep(840, 0.1, 'triangle', 0.14);
            this._playBeep(1120, 0.14, 'sine', 0.1);
            const color = effect.buffId === 'might'
                ? '#ffbf7a'
                : effect.buffId === 'ward'
                    ? '#a7d7ff'
                    : '#a3ffd6';
            this._spawnParticles(npc.cx, npc.y + 4, {
                count: 18,
                spread: Math.PI * 2,
                minSpeed: 28,
                maxSpeed: 92,
                friction: 0.9,
                gravity: -10,
                life: 0.7,
                colors: [color, '#ffffff', '#fff7c8'],
                size: 2,
            });
            return;
        }

        if (effect.type === 'quest') {
            if (effect.once !== false && npc.used) return;
            if (!this._npcQuestRequirementsMet(effect.require || {})) {
                const progress = this._npcQuestProgress(effect);
                this.toast = effect.progressToast || `${npc.name.toUpperCase()}: ${progress.text}`;
                this.toastTimer = 2.0;
                this._playBeep(360, 0.08, 'square', 0.08);
                return;
            }
            this._grantNpcQuestReward(npc, effect);
            npc.markUsed();
            return;
        }

        if (effect.type === 'xp') {
            if (effect.requireAbility && !this.hasLevelUpAbility) {
                this.toast = 'CLAIM THE SUNKEN RELIC TO AWAKEN THIS KNOWLEDGE';
                this.toastTimer = 2.2;
                this._playBeep(280, 0.08, 'square', 0.08);
                return;
            }
            if (effect.once && npc.used) return;
            this._awardXp(effect.amount || 0, npc.cx, npc.y - 8);
            npc.markUsed();
            this.toast = effect.toast || `+${effect.amount || 0} XP`;
            this.toastTimer = 2.2;
            this._playBeep(760, 0.08, 'triangle', 0.14);
            this._playBeep(1040, 0.12, 'sine', 0.1);
            this._spawnParticles(npc.cx, npc.y + 2, {
                count: 16,
                spread: Math.PI * 2,
                minSpeed: 26,
                maxSpeed: 90,
                friction: 0.9,
                gravity: -14,
                life: 0.7,
                colors: ['#ffe9a8', '#ffcb6a', '#fff6cc'],
                size: 2,
            });
        }
    }

    _playerNearTombstone() {
        if (!this.tombstone) return false;
        return rectsOverlap(this.player.getHitbox(), this.tombstone.getInteractRect());
    }

    _playerNearTreasureChest() {
        // An opened relic chest is scenery, not an interaction target. The
        // Frontier chest sits close enough to the Submerged Tide Gate that it
        // otherwise consumed every E press (and hid the portal prompt) even
        // after the relic had already been claimed.
        if (!this.treasureChest || this.hasLevelUpAbility || this.treasureChest.opened) return false;
        return rectsOverlap(this.player.getHitbox(), this.treasureChest.getInteractRect());
    }

    _nearbyWeaponChest() {
        const hb = this.player.getHitbox();
        for (const chest of (this.weaponChests || [])) {
            if (chest.opened) continue;
            if (rectsOverlap(hb, chest.getInteractRect())) return chest;
        }
        return null;
    }

    _activateWeaponChest(chest) {
        if (!chest || chest.opened || !chest.payload) return;
        const weaponId = chest.payload;
        const isUpgrade = !!PLAYER_WEAPON_UPGRADES[weaponId];
        const def = PLAYER_WEAPONS[weaponId] || PLAYER_WEAPON_UPGRADES[weaponId];
        if (!def) return;
        const wasNew = isUpgrade
            ? this.player.grantWeaponUpgrade(weaponId, { select: true })
            : this.player.grantWeapon(weaponId, { select: true });
        chest.setOpened(true);
        this._spawnParticles(chest.cx, chest.cy, {
            count: 16,
            minSpeed: 30,
            maxSpeed: 100,
            life: 0.8,
            gravity: 10,
            colors: ['#ffe074', '#ffb652', '#ffffff'],
            size: 3,
        });
        if (!this.weaponChestsOpened) this.weaponChestsOpened = {};
        this.weaponChestsOpened[chest.id] = true;
        this.toast = wasNew ? `${def.name} CLAIMED` : `${def.name} ALREADY YOURS`;
        this.toastTimer = 2.4;
        this._playBeep(820, 0.10, 'triangle', 0.16);
        this._playBeep(1180, 0.16, 'sine', 0.12);
        // Looksmaxx (Agent 3, R12): weapon-claim celebration — pulse +
        // crit flash + camera kick for NEW weapons (skipped for already
        // owned dupes since the player doesn't gain anything).
        if (wasNew) {
            this.spawnPickupPulse(chest.cx, chest.cy, {
                life: 0.7,
                r0: 8,
                r1: 38,
                color: 'rgba(255, 224, 116, 0.95)',
                secondary: 'rgba(255, 255, 230, 0.7)',
                thickness: 2.2,
            });
            this._spawnCritFlash(chest.cx, chest.cy, {
                life: 0.45,
                color: '#ffe074',
                scale: 2.4,
                bolts: 8,
            });
            if (this.player) {
                // Sympathy pulse on the player (they got the weapon).
                this.spawnPickupPulse(this.player.cx, this.player.cy - 4, {
                    life: 0.5,
                    r0: 5,
                    r1: 22,
                    color: 'rgba(255, 240, 180, 0.85)',
                    secondary: 'rgba(255, 255, 230, 0.6)',
                    thickness: 1.6,
                });
                this.applyCameraKick(0, -6, 0.35);
            }
            this.levelUpFlash = Math.max(this.levelUpFlash || 0, 0.7);
        }
    }

    _getNearbyPortal() {
        const hitbox = this.player.getHitbox();
        return this.portals.find((portal) => rectsOverlap(hitbox, portal.getInteractRect())) || null;
    }

    _updateNpcInteraction() {
        // Holding E on an unread listening tile owns that input. The first
        // Submerged tile overlaps Vess's generous talk radius; without this
        // priority, the initial keydown opened her dialog after one frame and
        // made the required 1.5-second listening hold impossible to finish.
        const listeningOnTile = (this.listeningTiles || []).some(tile => (
            !tile.read && this._isPlayerNearListeningTile(tile, 12)
        ));
        if (listeningOnTile && this.input.isDown('KeyE')) return;

        if (this._playerNearElara() && this.input.wasPressed('KeyE')) {
            this._openElaraDialog();
            return;
        }
        if (this._playerNearBoatman() && this.input.wasPressed('KeyE')) {
            if (!this.bossDefeated.sandworm) {
                // Use importantToast (center-screen, larger, ~3.6s) so the
                // gate message can't be missed. Mom's playtest had her walk
                // away thinking the boatman was decorative.
                this.importantToast = 'DEFEAT THE SANDWORM FIRST';
                this.importantToastTimer = 3.6;
                this._playBeep(220, 0.1, 'square', 0.1);
                return;
            }
            this._openBoatmanDialog();
            return;
        }
        const nearbyNpc = this._getNearbyNpc();
        if (this.ridingBoat && this.input.wasPressed('KeyE') && this._tryToggleBoat()) {
            return;
        }
        if (this._playerNearTombstone() && this.input.wasPressed('KeyE')) {
            this._activateTombstoneSave();
            return;
        }
        if (nearbyNpc && this.input.wasPressed('KeyE')) {
            this._openNpcDialog(nearbyNpc);
            return;
        }
        if (this.input.wasPressed('KeyE') && this._tryToggleBoat()) {
            return;
        }
        if (this._playerNearTreasureChest() && this.input.wasPressed('KeyE')) {
            this._activateTreasureChest();
            return;
        }
        // Round 5 — weapon chest pickup (amberwakeSpear, aetherStaff,
        // voidGreatsword). Each chest is independent of the Sunken Relic
        // chest. Reuses TreasureChest rendering + collider.
        const nearbyWeaponChest = this._nearbyWeaponChest();
        if (nearbyWeaponChest && this.input.wasPressed('KeyE')) {
            this._activateWeaponChest(nearbyWeaponChest);
            return;
        }

        const nearShrine = this._getNearbyShrine();
        if (nearShrine && this.input.wasPressed('KeyE')) {
            this._activateShrine(nearShrine);
            return;
        }

        const nearFont = this._getNearbyAetherFont();
        if (nearFont && this.input.wasPressed('KeyE')) {
            this._activateAetherFont(nearFont);
            return;
        }

        const nearAltar = this._getNearbyMnemoforge();
        if (nearAltar && this.input.wasPressed('KeyE')) {
            this._activateMnemoforge(nearAltar);
            return;
        }

        const nearLore = this._getNearbyLoreStone();
        if (nearLore && this.input.wasPressed('KeyE')) {
            this._activateLoreStone(nearLore);
            return;
        }

        const portal = this._getNearbyPortal();
        if (portal && this.input.wasPressed('KeyE')) {
            this._activatePortal(portal);
        }
    }

    _getNearbyShrine() {
        const hitbox = this.player.getHitbox();
        return this.shrines.find((s) => rectsOverlap(hitbox, s.getInteractRect())) || null;
    }

    _getNearbyLoreStone() {
        const hitbox = this.player.getHitbox();
        // Round 8 — Pit Turn 4. Shroud-hidden stones can only be
        // interacted with during shroud hour. Filter them out otherwise.
        // Round 8 — Lighthouse Turn 5. Some shroud-hidden stones gate
        // additionally on a prerequisite stone being read (Naming Stone
        // requires Night Mirror Stone).
        const isShroud = this._isShroudHour();
        return this.loreStones.find((s) => {
            if (s.shroudHidden && !isShroud) return false;
            if (s.requiresStoneRead) {
                const prereq = this.loreStones.find((p) => p.id === s.requiresStoneRead);
                if (!prereq || !prereq.read) return false;
            }
            return rectsOverlap(hitbox, s.getInteractRect());
        }) || null;
    }

    // Round 8 — Pit Turn 4. Shroud hour = night phase of the day-night
    // cycle. nightFactor goes from 0 (full day) to 1 (deep night) over
    // the 480s cycle. Threshold of 0.5 = roughly the latter half of
    // each night phase.
    _isShroudHour() {
        const p = this._currentDayPalette();
        return p && p.nightFactor > 0.5;
    }

    // Round 8 — Lighthouse Turn 5. Find a stone by id across realms:
    // current loreStones + saved loreSummary slots (using realmStates'
    // saved loreRead to determine read state). Returns a lightweight
    // {read} stub if found in saved state, or the full live stone if
    // it's in the current realm.
    _findLoreStoneById(id) {
        const live = (this.loreStones || []).find((s) => s.id === id);
        if (live) return live;
        for (const realmId of ['driftmere', 'frontier', 'submerged']) {
            const state = this.realmStates?.[realmId];
            const summary = Array.isArray(state?.loreSummary) ? state.loreSummary : null;
            const reads = Array.isArray(state?.loreRead) ? state.loreRead : null;
            if (!summary) continue;
            const idx = summary.findIndex((d) => d && d.id === id);
            if (idx >= 0) return { id, read: !!(reads && reads[idx]) };
        }
        return null;
    }

    _activateShrine(shrine) {
        if (!shrine.ready) {
            const secs = Math.ceil(shrine.cooldown);
            this.toast = `SHRINE RECHARGING, ${secs}S`;
            this.toastTimer = 1.6;
            this._playBeep(280, 0.1, 'square', 0.08);
            return;
        }
        if (!shrine.activate()) return;
        this.player.grantShrineBuff(shrine.buffId, shrine.duration);
        this.toast = `${shrine.buff}, ${shrine.duration}S`;
        this.toastTimer = 2.2;
        this._playBeep(840, 0.1, 'triangle', 0.14);
        this._playBeep(1120, 0.14, 'sine', 0.1);
        this._spawnParticles(shrine.cx, shrine.cy - 4, {
            count: 14,
            spread: Math.PI * 2,
            minSpeed: 28,
            maxSpeed: 90,
            friction: 0.9,
            gravity: -12,
            life: 0.7,
            colors: [shrine.color, '#ffffff', '#fff7c8'],
            size: 2,
        });
        // Looksmaxx (Agent 3, R12): shrine activation now also fires a
        // pickup pulse on the shrine + on the player (the buff lands on
        // them) and a small crit-flash. The shrine.draw() already plays
        // a brighter activation flash via activateFlash.
        this.spawnPickupPulse(shrine.cx, shrine.cy - 4, {
            life: 0.5,
            r0: 4,
            r1: 30,
            color: shrine.color || 'rgba(255, 255, 200, 0.9)',
            secondary: 'rgba(255, 255, 255, 0.6)',
            thickness: 1.7,
        });
        if (this.player) {
            this.spawnPickupPulse(this.player.cx, this.player.cy - 4, {
                life: 0.5,
                r0: 5,
                r1: 24,
                color: 'rgba(255, 247, 200, 0.85)',
                secondary: shrine.color || 'rgba(255, 255, 200, 0.55)',
                thickness: 1.5,
            });
            this._spawnCritFlash(this.player.cx, this.player.cy - 6, {
                life: 0.3,
                color: shrine.color || '#fff4c0',
                scale: 1.4,
                bolts: 5,
            });
        }
    }

    _getNearbyAetherFont() {
        if (!this.aetherFonts || !this.aetherFonts.length) return null;
        const hitbox = this.player.getHitbox();
        return this.aetherFonts.find((f) => rectsOverlap(hitbox, f.getInteractRect())) || null;
    }

    _activateAetherFont(font) {
        if (!font.ready) {
            const secs = Math.ceil(font.cooldown);
            this.toast = `AETHER FONT DORMANT, ${secs}S`;
            this.toastTimer = 1.6;
            this._playBeep(240, 0.1, 'square', 0.08);
            return;
        }
        const surge = font.activate();
        if (!surge) return;

        // --- Gameplay effects ---
        // Heal the player up to maxHealth.
        const healed = Math.min(surge.heal, this.player.maxHealth - this.player.health);
        if (healed > 0) {
            this.player.health = Math.min(this.player.maxHealth, this.player.health + healed);
            this._spawnDamageNumber(this.player.cx, this.player.y - 2, healed, { variant: 'heal' });
        }

        // Damage every targetable enemy within surge radius.
        let hits = 0;
        const r2 = surge.radius * surge.radius;
        for (const enemy of this.enemies) {
            if (!enemy.isTargetable()) continue;
            const ex = enemy.cx - surge.cx;
            const ey = enemy.cy - surge.cy;
            if (ex * ex + ey * ey > r2) continue;
            // Use the player's attack direction as a push hint (or down by default).
            if (enemy.takeHit(this.player.attackDirection, surge.damage)) {
                hits += 1;
                this._spawnDamageNumber(enemy.cx, enemy.cy - 6, surge.damage, { crit: false });
                if (enemy === this.sandwormBoss) this.bossHpFlash = 0.3;
                if (enemy.health <= 0 && this.hasLevelUpAbility) {
                    this._awardXp(enemy.xpReward || 1, enemy.cx, enemy.y + 4);
                    this._recordEnemySlain(enemy);
                }
            }
        }

        // --- Feedback ---
        const parts = ['TIDAL SURGE'];
        if (healed > 0) parts.push(`+${healed} HP`);
        if (hits > 0) parts.push(`${hits} STRUCK`);
        this.toast = parts.join(', ');
        this.toastTimer = 2.2;
        this.screenShake = Math.max(this.screenShake, 0.75);
        this.hitStopTimer = Math.max(this.hitStopTimer, 0.04);
        this._playBeep(620, 0.12, 'sine', 0.14);
        this._playBeep(980, 0.18, 'triangle', 0.1);
        this._playBeep(1340, 0.22, 'sine', 0.08);

        // Outward burst of seafoam motes.
        this._spawnParticles(surge.cx, surge.cy, {
            count: 36,
            spread: Math.PI * 2,
            minSpeed: 60,
            maxSpeed: 190,
            friction: 0.9,
            gravity: -8,
            life: 0.55,
            colors: ['#a6f6ff', '#3cc7e0', '#ffffff', '#e8fbff'],
            size: 2,
        });
        // Upward spray from the core.
        this._spawnParticles(font.cx, font.y + 4, {
            count: 14,
            angle: -Math.PI / 2,
            spread: Math.PI * 0.5,
            minSpeed: 40,
            maxSpeed: 110,
            friction: 0.92,
            gravity: 90,
            life: 0.85,
            colors: ['#a6f6ff', '#e8fbff', '#ffffff'],
            size: 2,
        });
        // Faint healing glow around player.
        this._spawnParticles(this.player.cx, this.player.cy - 6, {
            count: 10,
            spread: Math.PI * 2,
            minSpeed: 18,
            maxSpeed: 48,
            friction: 0.88,
            gravity: -25,
            life: 0.7,
            colors: ['#a6f6ff', '#e8fbff', '#ffffff'],
            size: 2,
        });
        // Looksmaxx (Agent 3, R12): aether font surge needs a major
        // pickup-pulse moment to match the visual stakes of "AOE damage
        // + heal at once". Big cyan pulse at the font + healing pulse on
        // the player, plus a 7-bolt crit-flash.
        this.spawnPickupPulse(surge.cx, surge.cy, {
            life: 0.85,
            r0: 8,
            r1: Math.max(36, surge.radius * 0.9),
            color: 'rgba(166, 246, 255, 0.95)',
            secondary: 'rgba(255, 255, 255, 0.65)',
            thickness: 2.4,
        });
        if (healed > 0) {
            this.spawnPickupPulse(this.player.cx, this.player.cy - 4, {
                life: 0.45,
                r0: 5,
                r1: 24,
                color: 'rgba(180, 255, 220, 0.85)',
                secondary: 'rgba(255, 255, 230, 0.6)',
                thickness: 1.5,
            });
        }
        this._spawnCritFlash(surge.cx, surge.cy, {
            life: 0.35,
            color: '#a6f6ff',
            scale: 2.2,
            bolts: 7,
        });
        this.applyCameraKick(0, -5, 0.25);
    }

    _getNearbyMnemoforge() {
        if (!this.mnemoforges || !this.mnemoforges.length) return null;
        const hitbox = this.player.getHitbox();
        return this.mnemoforges.find((m) => rectsOverlap(hitbox, m.getInteractRect())) || null;
    }

    /**
     * Re-temper the player's skill tree at a Mnemoforge Altar.
     * - First use at a given altar is free ("pilgrim's grace").
     * - Every subsequent use taxes 20% of current-level progress toward next level.
     * - If the player has nothing invested AND no free respec pending, emit a soft
     *   toast and do nothing — no wasted click.
     */
    _activateMnemoforge(altar) {
        const invested = Object.values(this.player.skills).reduce((a, b) => a + (Number(b) || 0), 0);
        if (!this.hasLevelUpAbility) {
            this.toast = 'THE SLAB IS QUIET, NO MEMORIES TO MELT';
            this.toastTimer = 2.0;
            this._playBeep(280, 0.1, 'square', 0.06);
            return;
        }
        if (invested <= 0) {
            this.toast = 'MNEMOFORGE, NOTHING TO UNWEAVE';
            this.toastTimer = 1.8;
            this._playBeep(280, 0.1, 'square', 0.06);
            return;
        }

        const firstUse = !altar.used;
        let taxedXp = 0;
        let taxedPoint = 0;
        if (!firstUse) {
            // Normal tax: 20% of current-level XP-toward-next. Never takes a level away.
            const atMax = this.player.level >= (this.player.maxLevel || 25);
            if (atMax) {
                // At level cap there is no meaningful XP pool, so the slab
                // swallows a refunded rank instead (min-maxer prevention).
                taxedPoint = 1;
            } else {
                taxedXp = Math.max(10, Math.floor((this.player.xpToNext || 0) * 0.2));
                if (taxedXp > 0) this.player.xp = Math.max(0, this.player.xp - taxedXp);
            }
        }
        let refunded = this.player.resetSkills();
        if (taxedPoint > 0 && refunded > 0) {
            // Slab swallows one rank's worth of refund.
            this.player.skillPoints = Math.max(0, this.player.skillPoints - taxedPoint);
            refunded = Math.max(0, refunded - taxedPoint);
        }
        altar.activate();

        // Feedback.
        let costLabel;
        if (firstUse) costLabel = 'FREE';
        else if (taxedPoint > 0) costLabel = `-${taxedPoint} RANK TAX`;
        else costLabel = `-${taxedXp} XP`;
        this.toast = `MNEMOFORGE, ${refunded} RANKS RETURNED, ${costLabel}`;
        this.toastTimer = 2.6;
        this.screenShake = Math.max(this.screenShake, 0.45);
        this.hitStopTimer = Math.max(this.hitStopTimer, 0.03);
        this._playBeep(220, 0.18, 'sawtooth', 0.1);
        this._playBeep(440, 0.14, 'triangle', 0.08);
        this._playBeep(740, 0.22, 'sine', 0.09);

        // Violet implosion from the altar, then a ring of soft motes rising.
        this._spawnParticles(altar.cx, altar.cy, {
            count: 24,
            spread: Math.PI * 2,
            minSpeed: 40,
            maxSpeed: 120,
            friction: 0.9,
            gravity: -10,
            life: 0.55,
            colors: ['#c2b0ff', '#ffb8f5', '#ffffff', '#8a6ab8'],
            size: 2,
        });
        this._spawnParticles(altar.cx, altar.y - 2, {
            count: 12,
            angle: -Math.PI / 2,
            spread: Math.PI * 0.7,
            minSpeed: 25,
            maxSpeed: 70,
            friction: 0.93,
            gravity: 40,
            life: 0.9,
            colors: ['#e8d6ff', '#c2b0ff'],
            size: 2,
        });
        // Looksmaxx (Agent 3, R12): mnemoforge re-temper feels like a soul
        // re-knitting — stack a crit-flash + pickup pulse + camera kick
        // upward to sell the moment.
        this._spawnCritFlash(altar.cx, altar.cy, {
            life: 0.4,
            color: '#c2b0ff',
            scale: 2,
            bolts: 6,
        });
        this.spawnPickupPulse(altar.cx, altar.cy, {
            life: 0.55,
            r0: 4,
            r1: 30,
            color: 'rgba(194, 176, 255, 0.9)',
            secondary: 'rgba(255, 184, 245, 0.6)',
            thickness: 1.8,
        });
        if (this.player) {
            this.applyCameraKick(0, -6, 0.3);
            // Pulse on the player too (the soul-cost lands on them).
            this.spawnPickupPulse(this.player.cx, this.player.cy - 4, {
                life: 0.5,
                r0: 5,
                r1: 24,
                color: 'rgba(255, 184, 245, 0.85)',
                secondary: 'rgba(194, 176, 255, 0.6)',
                thickness: 1.6,
            });
        }
    }

    _rollOuroborosInterval(bias = 0) {
        // Base: 120–300s. `bias` shortens first interval (used on boot so a tremor can occur earlier).
        const reduction = Math.max(0, Math.min(Number(bias) || 0, 60));
        const base = 120 - reduction;
        return base + Math.random() * 180;
    }

    _triggerOuroborosTremor() {
        if (!this.world || !this.player) return;
        // Bug OT-1 fix: refuse to stack a tremor on top of an active one.
        if (this.ouroborosTremorTimer > 0) return;
        // Bug OT-4 fix: don't stir the coil while the player is on the rowboat
        //   — shards would spawn on unreachable land and vanish unseen.
        if (this.ridingBoat) {
            this.ouroborosNextTremor = 30 + Math.random() * 40; // retry sooner once disembarked
            return;
        }
        // Bug OT-3 fix: silence the tremor entirely before the XP system is unlocked
        //   so the player can't walk onto shards that give nothing and disappear.
        if (!this.hasLevelUpAbility) {
            this.ouroborosNextTremor = this._rollOuroborosInterval(0);
            return;
        }
        this.ouroborosTremorTimer = this.ouroborosTremorMax;
        this.screenShake = Math.max(this.screenShake, 0.85);
        // deep-earth chord — the World-Coil stirs
        this._playBeep(55, 1.6, 'sine', 0.2);
        this._playBeep(82, 1.2, 'sine', 0.15);
        this._playBeep(38, 1.8, 'sine', 0.16);
        this.toast = 'THE WORLD-COIL STIRS';
        this.toastTimer = 2.2;
        // Dust plume under the player's feet
        const px = this.player.x + this.player.w / 2;
        const py = this.player.y + this.player.h;
        this._spawnParticles(px, py - 1, {
            count: 14,
            angle: -Math.PI / 2,
            spread: Math.PI,
            minSpeed: 14,
            maxSpeed: 46,
            friction: 0.9,
            gravity: 24,
            life: 0.9,
            colors: ['#d8c79a', '#a89372', '#6a5a42'],
            size: 1,
        });
        // Looksmaxx (Agent 3, R12): expanding ground shock ring + secondary
        // hard kick from below to sell the deep-earth tremor. Plus a
        // wider dust ring around the player feet — not just centered.
        this.spawnPickupPulse(px, py - 1, {
            life: 1.0,
            r0: 12,
            r1: 80,
            color: 'rgba(168, 138, 90, 0.85)',
            secondary: 'rgba(216, 199, 154, 0.55)',
            thickness: 2.4,
        });
        this.applyCameraKick(0, -6, 0.45);
        // Wider secondary dust ring at 16px radius
        for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            this._spawnParticles(
                px + Math.cos(a) * 16,
                py - 1 + Math.sin(a) * 8,
                {
                    count: 2,
                    angle: a,
                    spread: Math.PI * 0.4,
                    minSpeed: 22,
                    maxSpeed: 50,
                    friction: 0.9,
                    gravity: 22,
                    life: 0.75,
                    colors: ['#d8c79a', '#a89372', '#6a5a42', 'rgba(216, 199, 154, 0.7)'],
                    size: 2,
                    shrink: true,
                },
            );
        }
        const placed = this._spawnBoneglassShards();
        // Bug OT-2 fix: if the ground refused all spawn attempts (player boxed in by
        // water/props/map edge), the tremor still plays — but we re-roll the next
        // interval shorter so the Coil gets another chance.
        if (placed <= 0) {
            this.ouroborosNextTremor = 40 + Math.random() * 60;
        }
    }

    _spawnBoneglassShards() {
        if (!this.world || !this.player) return;
        if (!Array.isArray(this.boneglassShards)) this.boneglassShards = [];
        const target = 3 + Math.floor(Math.random() * 4); // 3–6
        const centerX = this.player.x + this.player.w / 2;
        const centerY = this.player.y + this.player.h / 2;
        let placed = 0;
        let attempts = 0;
        while (placed < target && attempts < 80) {
            attempts++;
            const angle = Math.random() * Math.PI * 2;
            const dist = 56 + Math.random() * 104; // ~56–160px from player
            const sx = Math.round(centerX + Math.cos(angle) * dist);
            const sy = Math.round(centerY + Math.sin(angle) * dist);
            // Safety: world bounds + walkable (non-boat) + don't stack on existing shard
            if (this.world.collides(sx - 2, sy - 2, 4, 4, 'walker')) continue;
            let tooClose = false;
            for (const existing of this.boneglassShards) {
                const dx = existing.x - sx;
                const dy = existing.y - sy;
                if (dx * dx + dy * dy < 144) { tooClose = true; break; }
            }
            if (tooClose) continue;
            this.boneglassShards.push({
                x: sx,
                y: sy,
                life: 18,
                maxLife: 18,
                phase: Math.random() * Math.PI * 2,
                spawnPulse: 1,
            });
            // A little ember-glint when it surfaces
            this._spawnParticles(sx, sy, {
                count: 4,
                angle: -Math.PI / 2,
                spread: Math.PI * 0.9,
                minSpeed: 10,
                maxSpeed: 36,
                friction: 0.93,
                gravity: 24,
                life: 0.5,
                colors: ['#ffe9a8', '#ffcb6a'],
                size: 1,
            });
            // Looksmaxx (Agent 3, R12): each shard surfacing gets a small
            // amber pulse so multiple shards spawning reads as a coil
            // erupting at multiple points, not a single dust puff.
            this.spawnPickupPulse(sx, sy, {
                life: 0.4,
                r0: 3,
                r1: 14,
                color: 'rgba(255, 220, 130, 0.8)',
                secondary: 'rgba(255, 247, 200, 0.5)',
                thickness: 1.3,
            });
            placed++;
        }
        return placed;
    }

    _updateOuroborosTremor(dt) {
        if (!Array.isArray(this.boneglassShards)) this.boneglassShards = [];

        // Tremor body: keep the camera shaking for the duration, then idle.
        if (this.ouroborosTremorTimer > 0) {
            this.ouroborosTremorTimer = Math.max(0, this.ouroborosTremorTimer - dt);
            const strength = 0.35 + (this.ouroborosTremorTimer / this.ouroborosTremorMax) * 0.5;
            this.screenShake = Math.max(this.screenShake, strength);
        } else {
            // Only tick the countdown during normal play — freeze on pause/dialog/reward/death.
            const locked = this.paused || this.dialog || this.rewardPopup || this.deathState || this.ridingBoat;
            if (!locked && this.player && this.world) {
                if (typeof this.ouroborosNextTremor !== 'number') this.ouroborosNextTremor = this._rollOuroborosInterval(90);
                this.ouroborosNextTremor -= dt;
                if (this.ouroborosNextTremor <= 0) {
                    this._triggerOuroborosTremor();
                    this.ouroborosNextTremor = this._rollOuroborosInterval(0);
                }
            }
        }

        // Shard lifecycle + pickup
        if (!this.player) return;
        const pcx = this.player.x + this.player.w / 2;
        const pcy = this.player.y + this.player.h / 2;
        for (let i = this.boneglassShards.length - 1; i >= 0; i--) {
            const s = this.boneglassShards[i];
            s.life -= dt;
            s.phase += dt * 3;
            if (s.spawnPulse > 0) s.spawnPulse = Math.max(0, s.spawnPulse - dt * 1.6);
            if (s.life <= 0) {
                this.boneglassShards.splice(i, 1);
                continue;
            }
            let dx = s.x - pcx;
            let dy = s.y - pcy;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            // Magnetism: pull shard towards player if within 40px
            const magnetRadius = 40;
            if (dist < magnetRadius && dist > 1) {
                const pullSpeed = (120 + (magnetRadius - dist) * 6) * dt;
                s.x -= (dx / dist) * pullSpeed;
                s.y -= (dy / dist) * pullSpeed;
                dx = s.x - pcx;
                dy = s.y - pcy;
            }

            if (dx * dx + dy * dy < 72) { // ~8.5px pickup radius
                const amount = 12;
                if (this.hasLevelUpAbility) this._awardXp(amount, s.x, s.y);
                this._playBeep(720, 0.07, 'triangle', 0.14);
                this._playBeep(1020, 0.09, 'sine', 0.1);
                this._spawnParticles(s.x, s.y, {
                    count: 10,
                    angle: -Math.PI / 2,
                    spread: Math.PI * 1.3,
                    minSpeed: 18,
                    maxSpeed: 60,
                    friction: 0.93,
                    gravity: 26,
                    life: 0.6,
                    colors: ['#ffe9a8', '#ffcb6a', '#fff6cc'],
                    size: 1,
                });
                // Looksmaxx (Agent 3, R12): pickup pulse centered on the
                // player so every grab feels like a small "claim" event.
                this.spawnPickupPulse(this.player.cx, this.player.cy - 4, {
                    life: 0.36,
                    r0: 4,
                    r1: 18,
                    color: 'rgba(255, 220, 130, 0.95)',
                    secondary: 'rgba(255, 245, 200, 0.55)',
                    thickness: 1.8,
                });
                this.boneglassShards.splice(i, 1);
            }
        }
    }

    _updateFogOfWar(dt) {
        if (!this.world || !this.player || !this.fogMask) return;
        // Bug FoW-4 fix: guard against NaN / infinity on player coords (can happen
        // briefly during portal cutscenes or save-state restoration).
        if (!Number.isFinite(this.player.cx) || !Number.isFinite(this.player.cy)) return;
        const TILE_SZ = 16;
        const cols = this.world.cols;
        const rows = this.world.rows;
        const R = 6;
        const R2 = R * R;

        // Bug FoW-2 fix: interpolate between last-frame and this-frame positions
        // so fast dashes, teleports, and frame stalls don't leave unseen seams.
        // We sample every ~4 tiles along the line (half the reveal radius).
        const px = this.player.cx;
        const py = this.player.cy;
        const lpx = Number.isFinite(this._fogLastX) ? this._fogLastX : px;
        const lpy = Number.isFinite(this._fogLastY) ? this._fogLastY : py;
        const dx = px - lpx;
        const dy = py - lpy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const step = (R * TILE_SZ) * 0.5; // 48px between samples
        const samples = Math.max(1, Math.ceil(dist / step) + 1);
        for (let s = 0; s < samples; s++) {
            const t = samples === 1 ? 1 : s / (samples - 1);
            const sx = lpx + dx * t;
            const sy = lpy + dy * t;
            const pcol = Math.floor(sx / TILE_SZ);
            const prow = Math.floor(sy / TILE_SZ);
            const c0 = Math.max(0, pcol - R);
            const c1 = Math.min(cols - 1, pcol + R);
            const r0 = Math.max(0, prow - R);
            const r1 = Math.min(rows - 1, prow + R);
            for (let r = r0; r <= r1; r++) {
                const rowBase = r * cols;
                const dr = r - prow;
                for (let c = c0; c <= c1; c++) {
                    const dc = c - pcol;
                    if (dc * dc + dr * dr > R2) continue;
                    const idx = rowBase + c;
                    if (!this.fogMask[idx]) {
                        this.fogMask[idx] = 1;
                        this.fogReveal[idx] = 1;
                    }
                }
            }
        }
        this._fogLastX = px;
        this._fogLastY = py;

        // Decay the reveal-pulse buffer so the fade-in only flashes once.
        if (this.fogReveal) {
            const decay = dt * 1.8;
            for (let i = 0; i < this.fogReveal.length; i++) {
                if (this.fogReveal[i] > 0) this.fogReveal[i] = Math.max(0, this.fogReveal[i] - decay);
            }
        }
    }

    _drawFogOverlay(ctx, frameX, frameY, frameW, frameH, srcX, srcY, sourceW, sourceH) {
        if (!this.fogMask || !this.world) return;
        const cols = this.world.cols;
        const rows = this.world.rows;
        const TILE_SZ = 16;
        // Map world-source rect to tile range
        const c0 = Math.max(0, Math.floor(srcX / TILE_SZ));
        const c1 = Math.min(cols - 1, Math.ceil((srcX + sourceW) / TILE_SZ));
        const r0 = Math.max(0, Math.floor(srcY / TILE_SZ));
        const r1 = Math.min(rows - 1, Math.ceil((srcY + sourceH) / TILE_SZ));
        const scaleX = frameW / sourceW;
        const scaleY = frameH / sourceH;
        for (let r = r0; r <= r1; r++) {
            const rowBase = r * cols;
            for (let c = c0; c <= c1; c++) {
                const idx = rowBase + c;
                const seen = this.fogMask[idx];
                if (seen) continue;
                const tx = frameX + Math.round(((c * TILE_SZ) - srcX) * scaleX);
                const ty = frameY + Math.round(((r * TILE_SZ) - srcY) * scaleY);
                const tw = Math.max(1, Math.ceil(TILE_SZ * scaleX));
                const th = Math.max(1, Math.ceil(TILE_SZ * scaleY));
                ctx.fillStyle = 'rgba(8, 6, 14, 0.92)';
                ctx.fillRect(tx, ty, tw, th);
            }
        }
        // Ink-bloom glow on recently-revealed tiles
        for (let r = r0; r <= r1; r++) {
            const rowBase = r * cols;
            for (let c = c0; c <= c1; c++) {
                const idx = rowBase + c;
                const pulse = this.fogReveal ? this.fogReveal[idx] : 0;
                if (pulse <= 0) continue;
                const tx = frameX + Math.round(((c * TILE_SZ) - srcX) * scaleX);
                const ty = frameY + Math.round(((r * TILE_SZ) - srcY) * scaleY);
                const tw = Math.max(1, Math.ceil(TILE_SZ * scaleX));
                const th = Math.max(1, Math.ceil(TILE_SZ * scaleY));
                ctx.fillStyle = `rgba(255, 232, 138, ${0.24 * pulse})`;
                ctx.fillRect(tx, ty, tw, th);
            }
        }
    }

    _drawBoneglassShard(ctx, s) {
        const pulse = 0.6 + Math.sin(s.phase) * 0.4;
        const fadeIn = Math.min(1, 1 - s.spawnPulse);
        const fadeOut = Math.min(1, Math.max(0, s.life) / 4); // last 4s tapers
        const alpha = fadeIn * fadeOut * (0.7 + pulse * 0.3);
        if (alpha <= 0) return;
        // Looksmaxx (Agent 3, R12): vertical bob (subtle hover) + bigger
        // additive halo via radial gradient for that ethereal pickup feel.
        const bobY = Math.sin(s.phase * 1.7) * 1.3;
        ctx.save();
        ctx.globalAlpha = alpha;
        // Big additive radial halo (was a single flat circle before).
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const haloR = 6 + pulse * 3;
        const grad = ctx.createRadialGradient(s.x, s.y + bobY, 0, s.x, s.y + bobY, haloR);
        grad.addColorStop(0, `rgba(255, 220, 140, ${0.55 + pulse * 0.20})`);
        grad.addColorStop(0.55, `rgba(255, 180, 70, ${0.20 + pulse * 0.15})`);
        grad.addColorStop(1, 'rgba(255, 180, 70, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(s.x - haloR, s.y + bobY - haloR, haloR * 2, haloR * 2);
        ctx.restore();
        // Shard body — jagged amber splinter (bobs with hover).
        const sx = Math.round(s.x);
        const sy = Math.round(s.y + bobY);
        ctx.fillStyle = '#fff1b8';
        ctx.fillRect(sx - 1, sy - 3, 2, 6);
        ctx.fillStyle = '#f5b85a';
        ctx.fillRect(sx - 2, sy, 1, 1);
        ctx.fillRect(sx + 1, sy - 1, 1, 1);
        ctx.fillStyle = '#fffbe0';
        ctx.fillRect(sx, sy - 2, 1, 1);
        // Tiny tip sparkle that flickers in and out.
        if (Math.sin(s.phase * 3) > 0.7) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(sx, sy - 3, 1, 1);
            ctx.restore();
        }
        // Ground shadow ellipse beneath the shard (stays put even as it bobs).
        ctx.fillStyle = `rgba(0, 0, 0, ${0.32 * fadeOut})`;
        ctx.beginPath();
        ctx.ellipse(s.x, s.y + 3, 3, 1, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    _activateLoreStone(stone) {
        const wasNew = !stone.read;
        // Round 8 — Lighthouse Turn 3. THE LAST STONE. When the player
        // has done everything in the game, rereading the WEATHERED STELE
        // shows a new line once. Set before the readout so the new body
        // ships in this same activation. Saves immediately so the moment
        // can't be replayed by reloading.
        let usedReread = false;
        if (
            !this.lastStoneEchoed &&
            stone.id === 'lore-driftmere-01' &&
            this.bossDefeated?.tidewarden &&
            this.constellationOpenedOnce
        ) {
            const totals = this._computeArwenReadTotals();
            if (totals.totalStones > 0 && totals.totalRead >= totals.totalStones) {
                usedReread = true;
                this.lastStoneEchoed = true;
                // Round 8 — Lighthouse Turn 5. If the player has read
                // all 3 of the Pit's shroud-hour stones (including the
                // gated Naming Stone), the reread body gets an extra
                // fourth line. The Pit's system unlocks more of our
                // authoring. Lirien is the Fifth Master's name, given
                // to her by the Naming Stone (the Lighthouse's gated
                // shroud stone). If the Pit's system has been fully
                // walked, the Isle says her name too.
                const shroudIds = ['lore-drift-shroud-01', 'lore-frontier-shroud-01', 'lore-submerged-shroud-01'];
                const namingId = 'lore-submerged-shroud-02';
                const allShroudRead = shroudIds.every((id) => {
                    const s = this._findLoreStoneById(id);
                    return s && s.read;
                });
                const namingRead = this._findLoreStoneById(namingId)?.read;
                const baseBody = 'YOU HAVE WALKED WHERE THE KEEPERS WALKED. YOU HAVE READ WHAT THEY NEEDED REMEMBERED. THE ISLE THANKS YOU.';
                const shroudExtension = (allShroudRead && namingRead)
                    ? ' AND LIRIEN THANKS YOU TOO. SHE WOULD HAVE BEEN A KEEPER. SHE FINALLY IS ONE.'
                    : '';
                this.activeLoreReadout = {
                    title: 'WEATHERED STELE: ECHOED',
                    body: baseBody + shroudExtension,
                    timer: 11.0,
                };
                this._playCinematicSwell(2.0);
                this._saveGame();
            }
        }

        if (wasNew) {
            stone.setRead(true);
            this._spawnParticles(stone.cx, stone.cy - 6, {
                count: 14,
                spread: Math.PI * 2,
                minSpeed: 15,
                maxSpeed: 45,
                friction: 0.92,
                gravity: -10,
                life: 0.8,
                colors: ['#ffe78a', '#ffd752', '#ffffff', '#fff9d4'],
                size: 2,
            });
            if (this.hasLevelUpAbility) this._awardXp(15, stone.cx, stone.cy - 10);
            this._playBeep(680, 0.1, 'triangle', 0.12);
            this._playBeep(980, 0.16, 'sine', 0.09);
        } else if (!usedReread) {
            this._playBeep(520, 0.06, 'square', 0.08);
        }
        if (!usedReread) {
            this.activeLoreReadout = {
                title: stone.title,
                body: stone.body,
                timer: 5.0,
            };
        }
        // Round 8 — Pit Turn 2. The very first stone the player reads
        // surfaces the existence of the Constellation screen. One-time
        // hint, gated on never-opened-before. Quiet — does not interrupt
        // the lore readout, just trails it.
        if (wasNew && !this.constellationOpenedOnce && this._computeArwenReadTotals().totalRead === 1) {
            this.toast = 'T: VIEW THE CONSTELLATION';
            this.toastTimer = 3.2;
        }
    }

    // Round 8 — Lighthouse Turn 1. Listening tile helpers + per-frame hold
    // logic. Memories reuse the lore-readout HUD (parchment overlay) since
    // it already does typewriter pacing + fade. The hold-fill arc is drawn
    // by ListeningTile itself.
    _isPlayerNearListeningTile(tile, radius = 12) {
        if (!this.player) return false;
        // Compare the player's hitbox center against the tile's floor pivot.
        // 12 px = "standing on it"; 28 px = "near it" (proximity pulse).
        const hb = this.player.getHitbox();
        const px = hb.x + hb.w / 2;
        const py = hb.y + hb.h - 2;        // feet pivot, two px above the toe
        const dx = px - tile.cx;
        const dy = py - tile.cy;
        return (dx * dx + dy * dy) <= radius * radius;
    }

    _updateListeningHold(dt) {
        if (!this.listeningTiles || !this.listeningTiles.length) return;
        const holdingE = !!this.input?.isDown('KeyE');
        const blockedByMenu = this.paused || this.dialog || this.rewardPopup
            || this.deathState || this.skillTreeOpen;
        
        let nearAnyTile = false;
        for (const tile of this.listeningTiles) {
            if (tile.read) continue;
            const onTile = this._isPlayerNearListeningTile(tile, 12);
            if (onTile && !blockedByMenu) {
                nearAnyTile = true;
                if (holdingE) {
                    const done = tile.advanceHold(dt);
                    if (done) this._completeListeningMemory(tile);
                } else if (tile.holdProgress > 0) {
                    tile.cancelHold();
                }
            } else if (tile.holdProgress > 0) {
                tile.cancelHold();
            }
        }

        if (nearAnyTile) {
            this._startListeningHum();
        } else {
            this._stopListeningHum();
        }
    }

    // Round 8 — Pit Turn 2. Compute Arwen's read totals across all
    // realms for dialog selection AND for the Constellation screen.
    // Cross-realm: current realm's stones live in this.loreStones; the
    // other realms' read state lives in realmStates[realm].loreRead
    // (boolean arrays from the last time the player was there). For
    // realms the player has never visited, count = 0 (their stones
    // haven't been instantiated yet).
    _computeArwenReadTotals() {
        const result = {
            realmRead: 0, realmTotal: 0,
            totalRead: 0, totalStones: 0,
            perRealm: {},
            deepOneRealm: false,
        };
        // Current realm
        const cur = this.currentRealmId || 'driftmere';
        const curRead = (this.loreStones || []).filter((s) => s.read).length;
        const curTotal = (this.loreStones || []).length;
        result.realmRead = curRead;
        result.realmTotal = curTotal;
        result.perRealm[cur] = { read: curRead, total: curTotal };
        // Other realms — from saved state
        for (const realmId of ['driftmere', 'frontier', 'submerged']) {
            if (realmId === cur) continue;
            const state = this.realmStates?.[realmId];
            const arr = Array.isArray(state?.loreRead) ? state.loreRead : null;
            if (arr) {
                const read = arr.filter(Boolean).length;
                const total = arr.length;
                result.perRealm[realmId] = { read, total };
            } else {
                result.perRealm[realmId] = { read: 0, total: 0 };
            }
        }
        // Totals
        for (const k of Object.keys(result.perRealm)) {
            result.totalRead += result.perRealm[k].read;
            result.totalStones += result.perRealm[k].total;
        }
        // deepOneRealm: one realm fully read, other two at 0 reads
        const fullRealms = Object.values(result.perRealm).filter(r => r.total > 0 && r.read >= r.total);
        const emptyRealms = Object.values(result.perRealm).filter(r => r.read === 0);
        if (fullRealms.length === 1 && emptyRealms.length >= 2) {
            result.deepOneRealm = true;
        }
        return result;
    }

    // Round 8 — Pit Turn 4. Night glow under read lore stones — the
    // constellation made physical. Scaled by nightFactor so it grows
    // through dusk into full shroud.
    _drawNightStoneGlow(ctx, stone, nightFactor) {
        const t = this.gameTime || 0;
        const pulse = Math.sin(t * 1.4 + (stone.glowTimer || 0)) * 0.5 + 0.5;
        const alpha = (0.10 + pulse * 0.10) * Math.min(1, (nightFactor - 0.1) * 1.4);
        if (alpha <= 0.01) return;
        const cx = stone.cx;
        const cy = stone.cy + 4;
        const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, 22);
        grad.addColorStop(0, `rgba(169, 240, 255, ${alpha.toFixed(3)})`);
        grad.addColorStop(1, 'rgba(169, 240, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(cx - 22, cy - 22, 44, 44);
    }

    _drawRecognitionTelegraph(ctx, tel) {
        // Smooth fade-in/out — alpha peaks at mid-life so it reads as a
        // gentle inhalation rather than a hard flash.
        const t = tel.age / tel.life;
        const alpha = Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * 0.55;
        if (alpha <= 0.01) return;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = '#a9f0ff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(tel.x, tel.y, tel.radius, 0, Math.PI * 2);
        ctx.stroke();
        // Inner ring — tighter, dimmer, gives the halo a "depth" read.
        ctx.globalAlpha = alpha * 0.45;
        ctx.beginPath();
        ctx.arc(tel.x, tel.y, tel.radius * 0.55, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    _completeListeningMemory(tile) {
        tile.completeListen();
        // Reuse the lore-readout pipeline for the memory dialog. Memories
        // get a longer timer (7s vs lore's 5s) per Ephren — the player
        // should hear them at a different cadence.
        this.activeLoreReadout = {
            title: tile.memoryTitle,
            body: tile.memoryBody,
            timer: 7.0,
            duration: 7.0,
        };
        // Soft, mournful chime. No typewriter SFX. Two quiet sines.
        this._playBeep(380, 0.18, 'sine', 0.05);
        this._playBeep(560, 0.22, 'sine', 0.04);

        // All three memories read → set the echo flag. The HUD does NOT
        // announce this. The player is briefly frozen instead — a held
        // breath. Lighthouse Keeper note: vetoed the chord and the HUD
        // dim Glasswright and Ephren proposed; the silence is louder.
        const total = this.listeningTiles.length;
        const heard = this.listeningTiles.filter((t) => t.read).length;
        if (heard >= total && !this.tidewardenEcho) {
            this.tidewardenEcho = true;
            this._lighthouseQuietTimer = 1.5;
            // Save immediately so a crash mid-quiet doesn't lose the flag.
            this._saveGame();
        }
    }

    _updateHudInput() {
        if (this.input.wasPressed('KeyI')) {
            this._openInventory();
            return;
        }

        if (this.input.wasPressed('KeyM')) {
            if (this.hasMap) {
                this._openWorldMap();
            } else {
                this.toast = 'FIND ELARA TO EARN THE MAP';
                this.toastTimer = 1.8;
                this._playBeep(300, 0.08, 'square', 0.08);
            }
        }

        if (this.input.wasPressed('KeyK')) {
            if (this.hasLevelUpAbility) {
                this._openSkillTree();
            } else {
                this.toast = 'CLAIM THE SUNKEN RELIC TO UNLOCK SKILLS';
                this.toastTimer = 2.0;
                this._playBeep(300, 0.08, 'square', 0.08);
            }
        }

        // Round 8 — Pit Turn 2. T opens the Constellation of Stones.
        // Gate on having read at least one stone in any realm — otherwise
        // the screen would be empty and the player would be confused.
        if (this.input.wasPressed('KeyT')) {
            const totals = this._computeArwenReadTotals();
            if (totals.totalRead > 0) {
                this._openConstellation();
            } else {
                this.toast = 'READ A STONE TO MAP THE CONSTELLATION';
                this.toastTimer = 2.0;
                this._playBeep(300, 0.08, 'square', 0.08);
            }
        }
    }

    _activateTombstoneSave() {
        if (this.bossState === 'preparing' || this.bossState === 'fighting') {
            this.toast = 'CANNOT HEAL DURING THE BOSS BATTLE';
            this.toastTimer = 2.2;
            this._playBeep(280, 0.12, 'square', 0.1);
            return;
        }
        // AAA-style checkpoint: named save plus full HP restore.
        this.player.health = this.player.maxHealth;
        if (this.tombstone) this.tombstone.activate();
        const checkpoint = this._createCheckpoint(this.world?.getLandmark('camp')?.label || 'Camp');
        this._saveGame();
        this._playBeep(960, 0.14, 'triangle', 0.18);
        this._playBeep(1280, 0.2, 'sine', 0.12);
        this.toast = `CHECKPOINT SAVED, ${checkpoint.label.toUpperCase()}`;
        this.toastTimer = 2.8;
        // Heal wave — radial burst of warm particles around the tombstone,
        // plus a soft yellow ring expanding from it. Reads as "sacred ground
        // restored my strength."
        if (this.tombstone) {
            const px = this.tombstone.cx != null ? this.tombstone.cx : this.player.cx;
            const py = (this.tombstone.cy != null ? this.tombstone.cy : this.player.cy) - 4;
            this._spawnParticles(px, py, {
                count: 22,
                spread: Math.PI * 2,
                minSpeed: 35,
                maxSpeed: 110,
                friction: 0.9,
                gravity: -40,
                life: 0.9,
                colors: ['#ffe78a', '#fff6d3', '#ffd27b', '#ffffff'],
                size: 2,
                shrink: true,
            });
            // Expanding ring tracked in damageNumbers slot? No — push to a
            // dedicated short-lived ring buffer.
            this._tombstoneRings = this._tombstoneRings || [];
            this._tombstoneRings.push({ x: px, y: py, t: 0, life: 0.6 });
            // Looksmaxx (Agent 3, R12): pickup pulse around the player so
            // it reads as "you were healed", not just "the stone glowed".
            this.spawnPickupPulse(this.player.cx, this.player.cy - 4, {
                life: 0.55,
                r0: 6,
                r1: 32,
                color: 'rgba(255, 230, 150, 0.95)',
                secondary: 'rgba(255, 250, 220, 0.55)',
                thickness: 2,
            });
        }
    }

    _activateTreasureChest() {
        if (!this.treasureChest || this.hasLevelUpAbility) return;

        this.hasLevelUpAbility = true;
        // Goliaths in the tropics blocked the path TO the relic — give the
        // player a 5s grace window after claiming it before they spawn.
        this.goliathsUnlocked = false;
        this.goliathUnlockTimer = 5;
        this.treasureChest.setOpened(true);
        this._spawnParticles(this.treasureChest.cx, this.treasureChest.cy, {
            count: 24,
            minSpeed: 30,
            maxSpeed: 120,
            life: 1.0,
            gravity: 10,
            colors: ['#ffe074', '#ffb652', '#ffffff'],
            size: 3.5,
        });
        this._syncAbilityLockedRows();
        this.toast = 'SUNKEN RELIC CLAIMED';
        this.toastTimer = 2.8;
        this._playBeep(900, 0.12, 'triangle', 0.16);
        this._playBeep(1280, 0.2, 'sine', 0.12);
        this._openRewardPopup(
            'THE SUNKEN RELIC',
            this.assets.levelUpAbilityImage,
            [
                'ANCIENT RUNES ANSWER YOUR CALL.',
                'SLAY FOES TO GAIN XP.',
                'LEVELS GIVE SKILL POINTS.',
                'PRESS K FOR THE SKILL TREE.',
            ],
        );
    }

    _portalLockReason(portal) {
        if (!portal) return '';
        const midBoss = this.bossState === 'preparing' || this.bossState === 'fighting';
        if (midBoss && portal.targetRealmId !== this.currentRealmId) {
            return 'THE AMBERWAKE WILL NOT RELEASE YOU';
        }
        if (portal.requiresRelic && !this.hasLevelUpAbility) {
            return 'THE GATE IS SEALED. CLAIM THE SUNKEN RELIC FIRST.';
        }
        if (portal.requiresPillars) {
            const pillarsDown = (this.pillars || []).filter((p) => p && p.destroyed).length;
            const pillarsTotal = (this.pillars || []).length;
            if (pillarsTotal === 0 || pillarsDown < pillarsTotal) {
                const remaining = Math.max(0, pillarsTotal - pillarsDown);
                return remaining > 0
                    ? `THE GATE IS SEALED. ${remaining} PILLAR${remaining === 1 ? '' : 'S'} STILL STANDING.`
                    : 'THE GATE IS SEALED';
            }
        }
        return '';
    }

    _activatePortal(portal) {
        if (!portal) return;
        const lockReason = this._portalLockReason(portal);
        if (lockReason) {
            this.toast = lockReason;
            this.toastTimer = 2.4;
            this._playBeep(220, 0.14, 'square', 0.14);
            portal.lockedReason = lockReason;
            portal.lockPulse = 1;
            return;
        }
        const midBoss = this.bossState === 'preparing' || this.bossState === 'fighting';
        if (midBoss && portal.targetRealmId !== this.currentRealmId) {
            this.toast = 'THE AMBERWAKE WILL NOT RELEASE YOU';
            this.toastTimer = 1.8;
            this._playBeep(220, 0.12, 'square', 0.14);
            return;
        }
        // Submerged Tide Gate gating — requires Sunken Relic + all three pillars.
        if (portal.requiresRelic && !this.hasLevelUpAbility) {
            this.toast = 'THE GATE IS SEALED. CLAIM THE SUNKEN RELIC FIRST.';
            this.toastTimer = 2.4;
            this._playBeep(220, 0.14, 'square', 0.14);
            return;
        }
        if (portal.requiresPillars) {
            const pillarsDown = (this.pillars || []).filter((p) => p && p.destroyed).length;
            const pillarsTotal = (this.pillars || []).length;
            if (pillarsTotal === 0 || pillarsDown < pillarsTotal) {
                const remaining = Math.max(0, pillarsTotal - pillarsDown);
                this.toast = remaining > 0
                    ? `THE GATE IS SEALED. ${remaining} PILLAR${remaining === 1 ? '' : 'S'} STILL STANDING.`
                    : 'THE GATE IS SEALED';
                this.toastTimer = 2.4;
                this._playBeep(220, 0.14, 'square', 0.14);
                return;
            }
        }
        this._switchRealm(portal.targetRealmId, portal.arrivalKey);
    }

    // Tideworn Satchel -----------------------------------------------------
    // The item framework used to be invisible engine state. This modal makes
    // every pickup legible, lets supplies be used without debug hooks, and
    // gives materials/relics a clear place in the player's mental model.
    _openInventory() {
        if (this.inventoryOpen) return;
        this.inventoryOpen = true;
        const count = this.inventory?.list()?.length || 0;
        this.inventoryFocus = Math.max(0, Math.min(this.inventoryFocus || 0, Math.max(0, count - 1)));
        this.inventoryMessage = '';
        this.inventoryMessageTimer = 0;
        this._playBeep(720, 0.08, 'triangle', 0.11);
    }

    _closeInventory() {
        if (!this.inventoryOpen) return;
        this.inventoryOpen = false;
        this.inventoryMessage = '';
        this.inventoryMessageTimer = 0;
        this._playBeep(520, 0.05, 'square', 0.08);
    }

    _updateInventory(dt) {
        this.inventoryMessageTimer = Math.max(0, (this.inventoryMessageTimer || 0) - dt);
        if (this.input.wasPressed('KeyI')) {
            this._closeInventory();
            return;
        }

        const slots = this.inventory?.list?.() || [];
        if (!slots.length) {
            this.inventoryFocus = 0;
            return;
        }

        let next = this.inventoryFocus;
        if (this.input.wasPressed('ArrowUp') || this.input.wasPressed('KeyW')) next--;
        if (this.input.wasPressed('ArrowDown') || this.input.wasPressed('KeyS')) next++;
        if (this.input.wasPressed('ArrowLeft') || this.input.wasPressed('KeyA')) next -= 4;
        if (this.input.wasPressed('ArrowRight') || this.input.wasPressed('KeyD')) next += 4;
        next = (next % slots.length + slots.length) % slots.length;
        if (next !== this.inventoryFocus) {
            this.inventoryFocus = next;
            this.inventoryMessage = '';
            this.inventoryMessageTimer = 0;
            this._playBeep(600, 0.035, 'square', 0.055);
        }

        if (this.input.wasPressed('Enter') || this.input.wasPressed('Space') || this.input.wasPressed('KeyE')) {
            const slot = slots[this.inventoryFocus];
            if (!slot?.def) return;
            let result;
            if (!slot.def.effect) {
                result = {
                    consumed: false,
                    message: slot.def.type === 'material'
                        ? 'TRADE GOOD, SEEK A WAYFARER MERCHANT'
                        : 'THIS RELIC CANNOT BE USED HERE',
                };
            } else {
                result = this.useInventoryItem(slot.id);
            }
            this.inventoryMessage = result.message || `USED ${slot.def.name}`;
            this.inventoryMessageTimer = 2.4;
            if (result.consumed) {
                this._playBeep(920, 0.08, 'triangle', 0.12);
                this._playBeep(1220, 0.1, 'sine', 0.07);
                if (this.player) {
                    this.spawnPickupPulse(this.player.cx, this.player.cy - 6, {
                        life: 0.45,
                        r0: 4,
                        r1: 25,
                        color: 'rgba(127, 232, 242, 0.82)',
                        secondary: 'rgba(244, 198, 106, 0.6)',
                    });
                }
                this.inventoryFocus = Math.min(this.inventoryFocus, Math.max(0, (this.inventory?.list()?.length || 1) - 1));
                this._saveGame();
            } else {
                this._playBeep(290, 0.07, 'square', 0.07);
            }
        }
    }

    _drawInventory(ctx) {
        if (!this.inventoryOpen) return;
        const font = this.assets?.pixelFont;
        if (!font) return;
        const slots = this.inventory?.list?.() || [];
        this.inventoryFocus = Math.max(0, Math.min(this.inventoryFocus || 0, Math.max(0, slots.length - 1)));
        const selected = slots[this.inventoryFocus] || null;
        const pulse = 0.5 + Math.sin((this.gameTime || 0) * 4.2) * 0.5;

        ctx.save();
        ctx.fillStyle = 'rgba(3, 9, 16, 0.82)';
        ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);

        const panelX = 12, panelY = 10, panelW = NATIVE_WIDTH - 24, panelH = NATIVE_HEIGHT - 20;
        ctx.fillStyle = '#07121b';
        ctx.fillRect(panelX, panelY, panelW, panelH);
        ctx.fillStyle = '#17313a';
        ctx.fillRect(panelX + 2, panelY + 2, panelW - 4, panelH - 4);
        ctx.fillStyle = '#0b202a';
        ctx.fillRect(panelX + 4, panelY + 4, panelW - 8, panelH - 8);
        ctx.fillStyle = '#66d7c4';
        ctx.fillRect(panelX, panelY, panelW, 1);
        ctx.fillRect(panelX, panelY + panelH - 1, panelW, 1);
        ctx.fillRect(panelX, panelY, 1, panelH);
        ctx.fillRect(panelX + panelW - 1, panelY, 1, panelH);

        // Asymmetrical Echo Compass: the absent north-east spoke is the
        // satchel's signature rather than generic menu ornament.
        const compassX = panelX + 15, compassY = panelY + 14;
        ctx.fillStyle = '#7fe8f2';
        ctx.fillRect(compassX - 1, compassY - 7, 2, 6);
        ctx.fillRect(compassX - 1, compassY + 2, 2, 6);
        ctx.fillRect(compassX - 8, compassY - 1, 6, 2);
        ctx.fillStyle = '#f4c66a';
        ctx.fillRect(compassX + 2, compassY + 2, 4, 2);
        ctx.fillRect(compassX + 4, compassY + 4, 2, 3);
        ctx.fillStyle = '#d8fff5';
        ctx.fillRect(compassX - 1, compassY - 1, 2, 2);

        font.draw(ctx, 'TIDEWORN SATCHEL', panelX + 30, panelY + 8, { color: '#d8fff5' });
        const slotLabel = `${slots.length}/${this.inventory?.capacity || 24} SLOTS`;
        const goldLabel = `${this.worldState?.gold || 0} GOLD`;
        font.draw(ctx, goldLabel, panelX + panelW - font.measure(goldLabel, 1) - 12, panelY + 7, { color: '#f4c66a' });
        font.draw(ctx, slotLabel, panelX + panelW - font.measure(slotLabel, 1) - 12, panelY + 16, { color: '#7da7ae' });
        ctx.fillStyle = '#2e4851';
        ctx.fillRect(panelX + 8, panelY + 29, panelW - 16, 1);

        const listX = panelX + 10, listY = panelY + 36, listW = 154, rowH = 18, visibleRows = 7;
        const maxStart = Math.max(0, slots.length - visibleRows);
        const start = Math.min(maxStart, Math.max(0, this.inventoryFocus - 3));
        ctx.fillStyle = 'rgba(4, 13, 19, 0.78)';
        ctx.fillRect(listX, listY, listW, rowH * visibleRows + 2);

        if (!slots.length) {
            font.draw(ctx, 'THE SATCHEL IS QUIET.', listX + 10, listY + 18, { color: '#78949b' });
            font.draw(ctx, 'FALLEN FOES AND HIDDEN', listX + 10, listY + 33, { color: '#55717a' });
            font.draw(ctx, 'CACHES MAY LEAVE SUPPLIES.', listX + 10, listY + 43, { color: '#55717a' });
        } else {
            for (let row = 0; row < visibleRows; row++) {
                const index = start + row;
                const slot = slots[index];
                if (!slot) break;
                const y = listY + 1 + row * rowH;
                const focused = index === this.inventoryFocus;
                const rarity = ITEM_RARITY[slot.def?.rarity] || ITEM_RARITY.common;
                if (focused) {
                    ctx.fillStyle = `rgba(102, 215, 196, ${0.18 + pulse * 0.08})`;
                    ctx.fillRect(listX + 1, y, listW - 2, rowH - 1);
                    ctx.fillStyle = '#7fe8f2';
                    ctx.fillRect(listX + 1, y, 2, rowH - 1);
                }
                drawItemIcon(ctx, slot.def, listX + 6, y + 2, 14);
                const itemName = this._clampPixelText(slot.def?.name || slot.id, 102);
                font.draw(ctx, itemName, listX + 25, y + 5, { color: focused ? '#d8fff5' : rarity.color });
                const qty = `X${slot.qty}`;
                font.draw(ctx, qty, listX + listW - font.measure(qty, 1) - 6, y + 5, { color: '#f4c66a' });
            }
        }

        const detailX = panelX + 174, detailY = listY, detailW = panelW - 184, detailH = rowH * visibleRows + 2;
        ctx.fillStyle = 'rgba(4, 13, 19, 0.82)';
        ctx.fillRect(detailX, detailY, detailW, detailH);
        ctx.fillStyle = '#2e4851';
        ctx.fillRect(detailX, detailY, detailW, 1);
        ctx.fillRect(detailX, detailY + detailH - 1, detailW, 1);

        if (selected?.def) {
            const def = selected.def;
            const rarity = ITEM_RARITY[def.rarity] || ITEM_RARITY.common;
            drawItemIcon(ctx, def, detailX + 10, detailY + 9, 30);
            font.draw(ctx, this._clampPixelText(def.name, detailW - 53), detailX + 48, detailY + 9, { color: '#d8fff5' });
            font.draw(ctx, rarity.label, detailX + 48, detailY + 20, { color: rarity.color });
            font.draw(ctx, (def.type || 'item').toUpperCase(), detailX + 48, detailY + 31, { color: '#78949b' });
            ctx.fillStyle = rarity.edge;
            ctx.fillRect(detailX + 10, detailY + 46, detailW - 20, 1);
            const descLines = this._wrapPixelText(def.desc || '', detailW - 20).slice(0, 5);
            descLines.forEach((line, index) => {
                font.draw(ctx, line, detailX + 10, detailY + 54 + index * 10, { color: '#b9d4d5' });
            });
            const valueLabel = def.value > 0 ? `VALUE ${def.value} GOLD` : 'BOUND TO THE KEEPER';
            font.draw(ctx, valueLabel, detailX + 10, detailY + detailH - 26, { color: def.value > 0 ? '#f4c66a' : '#9b67d8' });
        } else {
            font.draw(ctx, 'NO ITEM SELECTED', detailX + 12, detailY + 14, { color: '#78949b' });
        }

        const footerY = panelY + panelH - 25;
        ctx.fillStyle = '#2e4851';
        ctx.fillRect(panelX + 8, footerY - 4, panelW - 16, 1);
        const usable = !!selected?.def?.effect || selected?.def?.type === 'material';
        font.draw(ctx, usable ? 'ENTER / E  USE OR INSPECT' : 'ENTER / E  INSPECT', panelX + 12, footerY + 2, { color: '#f4c66a' });
        const closeLabel = 'I / ESC  CLOSE';
        font.draw(ctx, closeLabel, panelX + panelW - font.measure(closeLabel, 1) - 12, footerY + 2, { color: '#7fe8f2' });
        if (this.inventoryMessageTimer > 0 && this.inventoryMessage) {
            const msg = this._clampPixelText(this.inventoryMessage, panelW - 40);
            const msgW = font.measure(msg, 1);
            ctx.fillStyle = 'rgba(7, 18, 27, 0.96)';
            ctx.fillRect(Math.round((NATIVE_WIDTH - msgW) / 2) - 8, footerY - 17, msgW + 16, 14);
            font.draw(ctx, msg, Math.round((NATIVE_WIDTH - msgW) / 2), footerY - 14, { color: '#d8fff5' });
        }
        ctx.restore();
    }

    _openWorldMap() {
        this.worldMapOpen = true;
        this.worldMapMode = 'relative';
        this._playBeep(720, 0.08, 'triangle', 0.12);
        // Looksmaxx (Agent 3, R12): small celebratory pulse on the player
        // when the map first opens (the constellation is "remembered").
        if (this.player) {
            this.spawnPickupPulse(this.player.cx, this.player.cy - 6, {
                life: 0.35,
                r0: 5,
                r1: 22,
                color: 'rgba(180, 220, 255, 0.85)',
                secondary: 'rgba(255, 255, 220, 0.55)',
                thickness: 1.5,
            });
        }
    }

    _closeWorldMap() {
        this.worldMapOpen = false;
        this._playBeep(520, 0.05, 'square', 0.1);
    }

    // Round 8 — Pit Turn 2. Constellation of Stones.
    _openConstellation() {
        this.constellationOpen = true;
        // Build a flat list of (id, title, realmId, read, group) so input
        // navigation can step through it. Stones from never-visited realms
        // are absent; players need to visit a realm to see its stones.
        this._constellationStones = this._buildConstellationStones();
        // Place focus on the first read stone (or first stone if none read).
        const firstRead = this._constellationStones.findIndex(s => s.read);
        this.constellationFocus = firstRead >= 0 ? firstRead : 0;
        const wasFirstOpen = !this.constellationOpenedOnce;
        this.constellationOpenedOnce = true;
        if (wasFirstOpen) this._saveGame();
        this._playBeep(720, 0.10, 'triangle', 0.12);
        // Looksmaxx (Agent 3, R12): bigger pulse + sparkles on first
        // opening of the constellation — once-per-run moment, deserves
        // a stronger reaction. Subsequent opens still pulse softly.
        if (this.player) {
            const isFirst = wasFirstOpen;
            this.spawnPickupPulse(this.player.cx, this.player.cy - 6, {
                life: isFirst ? 0.7 : 0.4,
                r0: isFirst ? 8 : 5,
                r1: isFirst ? 40 : 22,
                color: 'rgba(200, 230, 255, 0.95)',
                secondary: 'rgba(255, 255, 220, 0.65)',
                thickness: isFirst ? 2.2 : 1.5,
            });
            if (isFirst) {
                this._spawnParticles(this.player.cx, this.player.cy - 6, {
                    count: 22,
                    spread: Math.PI * 2,
                    minSpeed: 30,
                    maxSpeed: 90,
                    friction: 0.88,
                    gravity: -10,
                    life: 1.0,
                    colors: ['#a4ddff', '#dffaff', '#ffe78a', '#ffffff'],
                    size: 1,
                    shrink: true,
                });
            }
        }
        this._playBeep(900, 0.14, 'sine', 0.08);
    }

    _closeConstellation() {
        this.constellationOpen = false;
        this._playBeep(520, 0.05, 'square', 0.1);
    }

    _updateConstellation() {
        if (this.input.wasPressed('Escape') || this.input.wasPressed('KeyT')) {
            this._closeConstellation();
            return;
        }
        const stones = this._constellationStones || [];
        if (!stones.length) return;
        const readIndexes = stones.map((s, i) => s.read ? i : -1).filter(i => i >= 0);
        if (!readIndexes.length) return;
        // Find current pos in readIndexes; arrow keys cycle through read stones.
        let curPos = readIndexes.indexOf(this.constellationFocus);
        if (curPos < 0) curPos = 0;
        if (this.input.wasPressed('ArrowLeft') || this.input.wasPressed('KeyA') ||
            this.input.wasPressed('ArrowUp') || this.input.wasPressed('KeyW')) {
            curPos = (curPos - 1 + readIndexes.length) % readIndexes.length;
            this.constellationFocus = readIndexes[curPos];
            this._playBeep(540, 0.04, 'square', 0.07);
        } else if (this.input.wasPressed('ArrowRight') || this.input.wasPressed('KeyD') ||
                   this.input.wasPressed('ArrowDown') || this.input.wasPressed('KeyS')) {
            curPos = (curPos + 1) % readIndexes.length;
            this.constellationFocus = readIndexes[curPos];
            this._playBeep(620, 0.04, 'square', 0.07);
        }
    }

    // Assemble the constellation stone list from saved + current realm data.
    _buildConstellationStones() {
        const stones = [];
        const cur = this.currentRealmId || 'driftmere';
        const seenIds = new Set();
        // Current realm — live data (has body, group inference).
        for (const s of (this.loreStones || [])) {
            const group = this._loreGroup(s.title, s.body, s.id);
            stones.push({
                id: s.id, title: s.title, body: s.body,
                realmId: cur, read: !!s.read, group,
            });
            seenIds.add(s.id);
        }
        // Other realms — from realmStates.loreSummary + loreRead booleans.
        for (const realmId of ['driftmere', 'frontier', 'submerged']) {
            if (realmId === cur) continue;
            const state = this.realmStates?.[realmId];
            const summary = Array.isArray(state?.loreSummary) ? state.loreSummary : null;
            const reads = Array.isArray(state?.loreRead) ? state.loreRead : null;
            if (!summary) continue;
            for (let i = 0; i < summary.length; i++) {
                const def = summary[i];
                if (!def || seenIds.has(def.id)) continue;
                const group = this._loreGroup(def.title, '', def.id);
                stones.push({
                    id: def.id, title: def.title, body: '',
                    realmId, read: !!(reads && reads[i]), group,
                });
                seenIds.add(def.id);
            }
        }
        return stones;
    }

    // Round 8 — Lighthouse Turn 3. Cadran Quill's curated lore-stone
    // group assignments. Replaces the loose keyword heuristic for stones
    // whose title alone doesn't reveal their thematic home. Stones not
    // in this map fall back to the keyword matcher below.
    static get LORE_GROUP_OVERRIDES() {
        return {
            // Driftmere
            'lore-driftmere-01': 'keepers', 'lore-driftmere-02': 'memory',
            'lore-driftmere-03': 'memory',  'lore-driftmere-04': 'memory',
            'lore-driftmere-05': 'memory',  'lore-driftmere-06': 'keepers',
            'lore-driftmere-07': 'keepers', 'lore-driftmere-08': 'memory',
            'lore-driftmere-09': 'aether',  'lore-driftmere-10': 'keepers',
            'lore-driftmere-11': 'masters', 'lore-driftmere-12': 'aether',
            'lore-driftmere-13': 'memory',  'lore-driftmere-14': 'aether',
            'lore-driftmere-15': 'keepers', 'lore-driftmere-16': 'memory',
            'lore-driftmere-17': 'memory',  'lore-driftmere-18': 'keepers',
            'lore-driftmere-19': 'memory',  'lore-driftmere-20': 'memory',
            // Frontier
            'lore-frontier-01': 'memory',   'lore-frontier-02': 'memory',
            'lore-frontier-03': 'memory',   'lore-frontier-04': 'memory',
            'lore-frontier-05': 'memory',   'lore-frontier-06': 'memory',
            'lore-frontier-07': 'memory',   'lore-frontier-08': 'memory',
            'lore-frontier-09': 'memory',   'lore-frontier-10': 'memory',
            'lore-frontier-11': 'memory',   'lore-frontier-12': 'memory',
            'lore-frontier-13': 'wardens',  'lore-frontier-14': 'memory',
            'lore-frontier-15': 'wardens',  'lore-frontier-16': 'memory',
            'lore-frontier-17': 'wardens',  'lore-frontier-18': 'wardens',
            'lore-frontier-19': 'masters',  'lore-frontier-20': 'wardens',
            'lore-frontier-21': 'memory',   'lore-frontier-22': 'wardens',
            'lore-frontier-23': 'memory',   'lore-frontier-24': 'masters',
            'lore-frontier-25': 'memory',   'lore-frontier-26': 'masters',
            'lore-frontier-27': 'aether',   'lore-frontier-28': 'masters',
            'lore-frontier-29': 'memory',   'lore-frontier-30': 'aether',
            'lore-frontier-31': 'memory',
            // Submerged
            'lore-submerged-01': 'masters', 'lore-submerged-02': 'wardens',
            'lore-submerged-03': 'aether',  'lore-submerged-04': 'aether',
            'lore-submerged-05': 'keepers', 'lore-submerged-06': 'masters',
            'lore-submerged-07': 'masters', 'lore-submerged-08': 'aether',
            'lore-submerged-09': 'masters', 'lore-submerged-10': 'memory',
            'lore-submerged-11': 'masters', 'lore-submerged-12': 'masters',
            'lore-submerged-13': 'masters', 'lore-submerged-14': 'keepers',
            'lore-submerged-15': 'memory',  'lore-submerged-16': 'memory',
            'lore-submerged-17': 'memory',  'lore-submerged-18': 'keepers',
        };
    }

    // Keyword-based thematic grouping. 5 groups: aether, masters, wardens,
    // keepers, memory. Each stone lands in exactly one group via a priority
    // search of its title (then body, for stones that have it). When the
    // stone id is known and present in LORE_GROUP_OVERRIDES, the explicit
    // assignment from Cadran's curation takes priority over the heuristic.
    _loreGroup(title, body = '', stoneId = '') {
        const overrides = Game.LORE_GROUP_OVERRIDES;
        if (stoneId && overrides[stoneId]) return overrides[stoneId];
        const text = `${title || ''} ${body || ''}`.toUpperCase();
        if (text.includes('AETHER') || text.includes('STAR') || text.includes('CIRCUIT')) return 'aether';
        if (text.includes('MASTER') || text.includes('SHARDWING') || text.includes('STAFFBEARER')) return 'masters';
        if (text.includes('WARDEN') || text.includes('TIDE') || text.includes('GATE')) return 'wardens';
        if (text.includes('KEEPER') || text.includes('LANTERN') || text.includes('STILL') || text.includes('CHAMBER')) return 'keepers';
        return 'memory';
    }

    _constellationStarPosition(stoneId, viewW, viewH) {
        // Deterministic pseudo-random based on a simple hash of the id.
        // Confine stars to the upper region (~12-148 vertically) so the
        // bottom 64px stays clear for the detail panel.
        let h = 5381;
        for (let i = 0; i < stoneId.length; i++) h = ((h << 5) + h + stoneId.charCodeAt(i)) | 0;
        const hu = Math.abs(h);
        const x = 14 + (hu % (viewW - 28));
        const y = 14 + ((Math.floor(hu / 991) % (viewH - 80))) | 0;
        return { x, y };
    }

    _drawConstellation(ctx) {
        const stones = this._constellationStones || [];
        const viewW = NATIVE_WIDTH;
        const viewH = NATIVE_HEIGHT;
        // Backdrop: generated celestial archive with a dark readability veil.
        const atmosphere = this.assets?.constellationAtmosphereImage;
        if (atmosphere) {
            const imgAspect = atmosphere.width / atmosphere.height;
            const viewAspect = viewW / viewH;
            let sx = 0;
            let sy = 0;
            let sw = atmosphere.width;
            let sh = atmosphere.height;
            if (imgAspect > viewAspect) {
                sw = Math.round(atmosphere.height * viewAspect);
                sx = Math.round((atmosphere.width - sw) / 2);
            } else {
                sh = Math.round(atmosphere.width / viewAspect);
                sy = Math.round((atmosphere.height - sh) / 2);
            }
            const previousSmoothing = ctx.imageSmoothingEnabled;
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(atmosphere, sx, sy, sw, sh, 0, 0, viewW, viewH);
            ctx.imageSmoothingEnabled = previousSmoothing;
            ctx.fillStyle = 'rgba(4, 6, 13, 0.48)';
            ctx.fillRect(0, 0, viewW, viewH);
            const veil = ctx.createRadialGradient(viewW / 2, viewH * 0.43, 18, viewW / 2, viewH * 0.43, viewW * 0.68);
            veil.addColorStop(0, 'rgba(0, 0, 0, 0.10)');
            veil.addColorStop(0.56, 'rgba(4, 7, 14, 0.34)');
            veil.addColorStop(1, 'rgba(1, 2, 8, 0.76)');
            ctx.fillStyle = veil;
            ctx.fillRect(0, 0, viewW, viewH);
        } else {
            ctx.fillStyle = 'rgba(7, 9, 16, 0.96)';
            ctx.fillRect(0, 0, viewW, viewH);
        }

        // Pre-compute star positions and read totals for the phase check.
        const readStones = stones.filter(s => s.read);
        const totalRead = readStones.length;
        const totalStones = stones.length;
        const positions = {};
        for (const s of stones) positions[s.id] = this._constellationStarPosition(s.id, viewW, viewH);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const drift = this.settings.reducedMotion ? 0 : this.gameTime * 0.18;
        for (let i = 0; i < 28; i++) {
            const x = (17 + i * 43 + Math.floor(drift * (i % 5 + 1) * 11)) % viewW;
            const y = 12 + ((i * 29 + Math.floor(drift * 17)) % 142);
            const alpha = 0.08 + ((i * 7) % 11) / 100;
            ctx.fillStyle = i % 3 === 0
                ? `rgba(255, 226, 160, ${alpha})`
                : `rgba(127, 229, 255, ${alpha})`;
            ctx.fillRect(x, y, 1, 1);
            if (i % 7 === 0) ctx.fillRect(Math.max(0, x - 1), y, 3, 1);
        }
        ctx.restore();

        // Lines first (under stars). Only when both endpoints are read AND
        // share a group.
        const groupColors = {
            aether:  'rgba(127, 229, 255, 0.45)',
            masters: 'rgba(196, 168, 255, 0.45)',
            wardens: 'rgba(255, 154, 112, 0.45)',
            keepers: 'rgba(255, 216, 138, 0.45)',
            memory:  'rgba(180, 180, 200, 0.40)',
        };
        const byGroup = {};
        for (const s of readStones) {
            if (!byGroup[s.group]) byGroup[s.group] = [];
            byGroup[s.group].push(s);
        }
        ctx.lineWidth = 1;
        for (const g of Object.keys(byGroup)) {
            const members = byGroup[g];
            ctx.strokeStyle = groupColors[g] || 'rgba(160,160,170,0.4)';
            for (let i = 0; i < members.length; i++) {
                for (let j = i + 1; j < members.length; j++) {
                    const a = positions[members[i].id];
                    const b = positions[members[j].id];
                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.stroke();
                }
            }
        }

        for (const g of Object.keys(byGroup)) {
            const members = byGroup[g];
            if (members.length < 2) continue;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = 0.16;
            ctx.strokeStyle = groupColors[g] || 'rgba(160,160,170,0.4)';
            ctx.lineWidth = 3;
            for (let i = 0; i < members.length - 1; i++) {
                const a = positions[members[i].id];
                const b = positions[members[i + 1].id];
                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(b.x, b.y);
                ctx.stroke();
            }
            ctx.restore();
        }

        // Stars
        const starColors = {
            aether:  '#a9f0ff',
            masters: '#d4b8ff',
            wardens: '#ffb088',
            keepers: '#ffe2a0',
            memory:  '#c4c4d0',
        };
        for (const s of stones) {
            const p = positions[s.id];
            if (!s.read) {
                // Unread — faint dot.
                ctx.fillStyle = 'rgba(80, 100, 120, 0.55)';
                ctx.fillRect(p.x, p.y, 1, 1);
            } else {
                // Read — small filled circle with soft aura.
                const col = starColors[s.group] || '#fff';
                const shimmer = this.settings.reducedMotion
                    ? 0.55
                    : Math.sin(this.gameTime * 3.4 + p.x * 0.13 + p.y * 0.09) * 0.25 + 0.55;
                const aura = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 6);
                aura.addColorStop(0, col);
                // Soft white inner falloff. The previous form chained
                // .replace() with a regex expecting an rgba string but
                // col is hex (#ffe2a0), producing the malformed
                // 'rgba(255,255,255,ffe2a0' that crashed addColorStop
                // every Constellation frame.
                aura.addColorStop(0.6, 'rgba(255, 255, 255, 0.3)');
                aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                ctx.globalAlpha = 0.10 + shimmer * 0.14;
                ctx.fillStyle = aura;
                ctx.beginPath();
                ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
                ctx.fillStyle = col;
                ctx.beginPath();
                ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
                ctx.fill();
                // Aura
                ctx.fillStyle = col + '33';
                ctx.beginPath();
                ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Focus ring on the currently-focused read stone
        const focusStone = stones[this.constellationFocus];
        if (focusStone && focusStone.read) {
            const p = positions[focusStone.id];
            const pulse = this.settings.reducedMotion
                ? 0.8
                : (Math.sin(this.gameTime * 4) * 0.5 + 0.5) * 0.6 + 0.4;
            ctx.strokeStyle = `rgba(169, 240, 255, ${pulse.toFixed(2)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Top-left HUD: "THE CONSTELLATION  X/Y STONES"
        // Auto-shrink so largeText doesn't push the count off-screen on the
        // 256px native canvas. Drop to scale 1.0 if 1.5x overflows the viewport.
        const font = this.assets.pixelFont;
        const header = `THE CONSTELLATION  ${totalRead}/${totalStones} STONES`;
        let hudScale = this.settings.largeText ? 1.5 : 1;
        if (font.measure(header, hudScale) > viewW - 12) hudScale = 1;
        font.draw(ctx, header, 6, 4, { color: '#dff6ff', scale: hudScale });

        // Bottom detail panel — title + body of focused stone
        const isLarge = !!this.settings.largeText;
        const panelH = isLarge ? 85 : 60;
        const panelY = viewH - panelH;
        const fontScale = isLarge ? 1.5 : 1;
        const lineH = isLarge ? 12 : 8;

        ctx.fillStyle = 'rgba(7, 11, 19, 0.85)';
        ctx.fillRect(0, panelY, viewW, panelH);
        ctx.strokeStyle = 'rgba(127, 229, 255, 0.4)';
        ctx.lineWidth = 1;
        ctx.strokeRect(0, panelY + 0.5, viewW, panelH);
        if (focusStone && focusStone.read) {
            font.draw(ctx, focusStone.title, 6, panelY + 4, { color: '#ffd88a', scale: fontScale });
            const realmTag = focusStone.realmId.toUpperCase();
            font.draw(ctx, realmTag, viewW - font.measure(realmTag, fontScale) - 6, panelY + 4, { color: '#7fa9c8', scale: fontScale });
            if (focusStone.body) {
                const bodyLines = this._wrapPixelText(focusStone.body, viewW - 12, fontScale);
                for (let i = 0; i < Math.min(bodyLines.length, isLarge ? 4 : 5); i++) {
                    font.draw(ctx, bodyLines[i], 6, panelY + (isLarge ? 18 : 14) + i * lineH, { color: '#e8f4ff', scale: fontScale });
                }
            } else {
                font.draw(ctx, 'BODY UNAVAILABLE. VISIT THIS REALM TO READ.', 6, panelY + (isLarge ? 18 : 14), { color: '#7fa9c8', scale: fontScale });
            }
        } else if (totalRead === 0) {
            // Phase 1: zero stones — center text. Auto-shrink so largeText
            // doesn't push the centered title off both screen edges.
            const msg = 'THE SILENCE OF UNREMEMBERED STONES';
            let msgScale = fontScale;
            if (font.measure(msg, msgScale) > viewW - 8) msgScale = 1;
            const w = font.measure(msg, msgScale);
            font.draw(ctx, msg, Math.round((viewW - w) / 2), Math.round(viewH / 2 - 4), { color: '#7fa9c8', scale: msgScale });
        }

        // Bottom hint — auto-shrink at large text so it doesn't clip.
        const hint = 'ARROWS NAVIGATE   T OR ESC CLOSE';
        let hintScale = fontScale;
        if (font.measure(hint, hintScale) > viewW - 8) hintScale = 1;
        const hw = font.measure(hint, hintScale);
        font.draw(ctx, hint, Math.round((viewW - hw) / 2), viewH - (isLarge ? 14 : 10), { color: '#6f8394', scale: hintScale });

        // Phase 3 reveal — when every visible stone is read.
        if (totalStones > 0 && totalRead >= totalStones) {
            const reveal = 'THE ECHO REMEMBERS THOSE WHO LISTEN';
            let revealScale = fontScale;
            if (font.measure(reveal, revealScale) > viewW - 8) revealScale = 1;
            const rw = font.measure(reveal, revealScale);
            const pulse = this.settings.reducedMotion ? 0.85 : Math.sin(this.gameTime * 2.4) * 0.3 + 0.7;
            ctx.save();
            ctx.globalAlpha = pulse;
            font.draw(ctx, reveal, Math.round((viewW - rw) / 2), 20, { color: '#ffd88a', scale: revealScale });
            ctx.restore();
        }
    }

    _updateWorldMap() {
        if (this.input.wasPressed('KeyM')) {
            this.worldMapMode = this.worldMapMode === 'relative' ? 'world' : 'relative';
            this._playBeep(840, 0.08, 'triangle', 0.12);
            return;
        }
        if (
            this.input.wasPressed('Escape') ||
            this.input.wasPressed('Space') ||
            this.input.wasPressed('Enter') ||
            this.input.wasPressed('Backspace')
        ) {
            this._closeWorldMap();
        }
    }

    _openElaraDialog() {
        // Round 5 (CC-11) — post-ending branch. Once the Tidewarden has
        // fallen, Elara has 3 new lines acknowledging the player has
        // changed. Rendered through the text-page path (no new art
        // required); the pre-rendered elaraDialog2 image is reused for
        // the portrait. Triggers ONLY when bossDefeated.tidewarden.
        if (this.bossDefeated && this.bossDefeated.tidewarden && this.hasTalkedToElara) {
            const portrait = this.assets.elaraDialog2 || this.assets.elaraDialog1 || null;
            const accent = '#8effec';
            const lines = [
                'YOU CAME BACK. I COUNTED THE TIDES UNTIL YOU DID.',
                'I CAN SEE THE WARDEN ON YOU. NOT THE WOUND. THE WAY YOU CARRY THE WEIGHT OF HER. WE WILL SIT WITH IT TOGETHER, ONE DAY.',
                'STARFALL CAMP IS STILL HERE. THE FIRE IS STILL WARM. WALK SOFTER NOW. THE WORLD HAS YOU AND IT KNOWS.',
            ];
            const pages = lines.flatMap((body) => (
                this._paginateNpcDialogBody(body).map((pageBody) => ({
                    speaker: 'ELARA',
                    title: 'KEEPER OF STARFALL',
                    body: pageBody,
                    accent,
                    portrait,
                }))
            ));
            this.dialog = {
                kind: 'elara-post-ending',
                pages,
                index: 0,
                soundTimer: DIALOG_SOUND_DURATION,
                grantMapAfter: -1,
            };
            if (this.input) this.input.pressed = {};
            this._playBeep(620, 0.08, 'triangle', 0.12);
            this._startTextSound();
            return;
        }
        // First talk: show dialog 1, grant map, show dialog 2. Later: show only dialog 2.
        const images = this.hasTalkedToElara
            ? [this.assets.elaraDialog2]
            : [this.assets.elaraDialog1, this.assets.elaraDialog2];
        this.dialog = {
            images,
            index: 0,
            soundTimer: DIALOG_SOUND_DURATION,
            grantMapAfter: this.hasTalkedToElara ? -1 : 0,
        };
        if (this.input) this.input.pressed = {};
        this._playBeep(620, 0.08, 'triangle', 0.12);
        this._startTextSound();
    }

    _updateDialog(dt) {
        const d = this.dialog;
        if (!d) return;
        const pageCount = d.images?.length || d.pages?.length || 0;

        if (d.soundTimer > 0) {
            d.soundTimer -= dt;
            if (d.soundTimer <= 0) {
                this._stopTextSound();
            }
        }

        if (this.input.wasPressed('Space') || this.input.wasPressed('Enter') || this.input.wasPressed('KeyE')) {
            this._stopTextSound();

            if (d.index === d.grantMapAfter) {
                this.hasMap = true;
                this._openRewardPopup('YOU GOT THE MAP!', this.assets.mapScrollImage);
                // advance index so next click after popup shows dialog 2
                d.index += 1;
                d.soundTimer = DIALOG_SOUND_DURATION;
                return;
            }

            if (d.index + 1 < pageCount) {
                d.index += 1;
                d.soundTimer = DIALOG_SOUND_DURATION;
                this._startTextSound();
            } else {
                if (typeof d.onFinish === 'function') {
                    d.onFinish();
                } else if (d.kind === 'boatman') {
                    this._grantBoat();
                } else {
                    this.hasTalkedToElara = true;
                }
                this.dialog = null;
                this._saveGame();
            }
        }
    }

    _openRewardPopup(title, image, body = []) {
        this.rewardPopup = {
            title,
            image,
            body,
            openedAt: this.gameTime || 0,
        };
        if (this.input) this.input.pressed = {};
        this._playBeep(880, 0.14, 'triangle', 0.16);
        // Looksmaxx (Agent 3, R12): big celebration on reward popup — this is
        // usually weapon unlocks, the rarest event in the game. Pulse +
        // bright sparkles around player, screen flash bump, camera kick up.
        if (this.player) {
            this.spawnPickupPulse(this.player.cx, this.player.cy - 6, {
                life: 0.8,
                r0: 8,
                r1: 50,
                color: 'rgba(255, 240, 180, 0.95)',
                secondary: 'rgba(255, 255, 230, 0.7)',
                thickness: 2.4,
            });
            this._spawnCritFlash(this.player.cx, this.player.cy - 6, {
                life: 0.6,
                color: '#ffe78a',
                scale: 3,
                bolts: 10,
            });
            this._spawnParticles(this.player.cx, this.player.cy - 6, {
                count: 40,
                spread: Math.PI * 2,
                minSpeed: 50,
                maxSpeed: 160,
                friction: 0.85,
                gravity: -5,
                life: 1.4,
                colors: ['#ffe78a', '#fff6d3', '#a4ddff', '#ffffff', '#ff9e5a'],
                size: 2,
                shrink: true,
            });
            this.applyCameraKick(0, -10, 0.5);
            this.levelUpFlash = Math.max(this.levelUpFlash || 0, 1.1);
        }
    }

    _updateRewardPopup() {
        if (
            this.input.wasPressed('Space') ||
            this.input.wasPressed('Enter') ||
            this.input.wasPressed('KeyE') ||
            this.input.wasPressed('Escape')
        ) {
            this.rewardPopup = null;
            this._playBeep(740, 0.06, 'triangle', 0.1);
            // Resume dialog text sound if we're about to show the next line
            if (this.dialog && this.dialog.soundTimer > 0) {
                this._startTextSound();
            }
        }
    }

    _renderRuntimeDialogPage(page) {
        const canvas = document.createElement('canvas');
        canvas.width = 320;
        canvas.height = 180;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;

        const font = this.assets.pixelFont;
        const accent = page.accent || '#8effec';
        const portrait = page.portrait;
        const portraitX = 12;
        const portraitY = 36;
        const portraitW = 74;
        const portraitH = 96;
        const panelX = 82;
        const panelY = 20;
        const panelW = 226;
        const panelH = 112;

        // Rich linear gradient Navy blue/purple background
        const grad = ctx.createLinearGradient(panelX, panelY, panelX + panelW, panelY + panelH);
        grad.addColorStop(0, 'rgba(14, 18, 36, 0.97)');
        grad.addColorStop(0.5, 'rgba(18, 22, 44, 0.97)');
        grad.addColorStop(1, 'rgba(10, 14, 28, 0.97)');
        ctx.fillStyle = grad;
        ctx.fillRect(panelX, panelY, panelW, panelH);

        // Accent border (outer pulsing glow + inner stroke)
        ctx.save();
        ctx.strokeStyle = accent;
        ctx.globalAlpha = 0.22 + Math.sin(this.gameTime * 4) * 0.05;
        ctx.lineWidth = 4;
        ctx.strokeRect(panelX + 0.5, panelY + 0.5, panelW - 1, panelH - 1);
        ctx.restore();

        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(panelX + 0.5, panelY + 0.5, panelW - 1, panelH - 1);
        
        ctx.strokeStyle = 'rgba(95, 127, 177, 0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(panelX + 3.5, panelY + 3.5, panelW - 7, panelH - 7);

        // Portrait background gradient
        const portGrad = ctx.createLinearGradient(portraitX, portraitY, portraitX, portraitY + portraitH);
        portGrad.addColorStop(0, 'rgba(10, 14, 28, 0.98)');
        portGrad.addColorStop(1, 'rgba(6, 8, 16, 0.98)');
        ctx.fillStyle = portGrad;
        ctx.fillRect(portraitX, portraitY, portraitW, portraitH);

        // Portrait holographic scanning lines
        ctx.save();
        ctx.beginPath();
        ctx.rect(portraitX + 2, portraitY + 2, portraitW - 4, portraitH - 4);
        ctx.clip();
        
        ctx.fillStyle = `${accent}16`;
        ctx.fillRect(portraitX + 2, portraitY + 2, portraitW - 4, portraitH - 4);

        ctx.strokeStyle = `${accent}12`;
        ctx.lineWidth = 1;
        const scanTimeOffset = Math.floor(this.gameTime * 12) % 6;
        for (let sy = portraitY + 2 + scanTimeOffset; sy < portraitY + portraitH - 2; sy += 6) {
            ctx.beginPath();
            ctx.moveTo(portraitX + 2, sy);
            ctx.lineTo(portraitX + portraitW - 2, sy);
            ctx.stroke();
        }
        ctx.restore();

        // Portrait borders
        ctx.save();
        ctx.strokeStyle = accent;
        ctx.globalAlpha = 0.22 + Math.sin(this.gameTime * 4) * 0.05;
        ctx.lineWidth = 3;
        ctx.strokeRect(portraitX + 0.5, portraitY + 0.5, portraitW - 1, portraitH - 1);
        ctx.restore();

        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(portraitX + 0.5, portraitY + 0.5, portraitW - 1, portraitH - 1);

        if (portrait) {
            const scale = Math.min((portraitW - 12) / portrait.width, (portraitH - 12) / portrait.height);
            const drawW = Math.max(1, Math.round(portrait.width * scale));
            const drawH = Math.max(1, Math.round(portrait.height * scale));
            const drawX = portraitX + Math.floor((portraitW - drawW) / 2);
            const drawY = portraitY + portraitH - drawH - 4;
            ctx.drawImage(portrait, drawX, drawY, drawW, drawH);
        }

        const speakerText = this._clampPixelText(page.speaker || 'WANDERER', panelW - 24);
        font.draw(ctx, speakerText, panelX + 12, panelY + 10, { color: accent });
        if (speakerText.toUpperCase().includes('ARWEN')) {
            const textWidth = font.measure(speakerText, 1);
            const iconX = panelX + 12 + textWidth + 6;
            const iconY = panelY + 10 + 2;
            ctx.fillStyle = '#ffdf7a';
            ctx.beginPath();
            ctx.moveTo(iconX + 2.5, iconY);
            ctx.lineTo(iconX + 5, iconY + 2.5);
            ctx.lineTo(iconX + 2.5, iconY + 5);
            ctx.lineTo(iconX, iconY + 2.5);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#ff7a7a';
            ctx.fillRect(iconX + 2, iconY + 2, 1, 1);
        }
        if (page.title) {
            font.draw(ctx, this._clampPixelText(page.title, panelW - 24), panelX + 12, panelY + 20, { color: '#fff2b3' });
        }
        
        // Horizontal separator line between header and dialogue text
        const hasTitle = !!page.title;
        const dividerY = hasTitle ? panelY + 28 : panelY + 18;
        ctx.strokeStyle = 'rgba(95, 127, 177, 0.32)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(panelX + 8, dividerY);
        ctx.lineTo(panelX + panelW - 8, dividerY);
        ctx.stroke();

        const rawBody = page.body || '';
        const segments = rawBody.includes('\n') ? rawBody.split('\n') : [rawBody];
        const lines = segments.flatMap((seg) => this._wrapPixelText(seg, panelW - 24));
        
        const startY = dividerY + 10;
        lines.slice(0, 5).forEach((line, index) => {
            font.draw(ctx, line, panelX + 12, startY + index * 10, { color: '#f1f5ff' });
        });

        return canvas;
    }

    _getCurrentDialogImage() {
        const d = this.dialog;
        if (!d) return null;
        if (d.images) return d.images[d.index];
        if (d.pages) {
            if (!d.renderedPages) d.renderedPages = [];
            if (!d.renderedPages[d.index]) {
                d.renderedPages[d.index] = this._renderRuntimeDialogPage(d.pages[d.index]);
            }
            return d.renderedPages[d.index];
        }
        return null;
    }

    _clampPixelText(text, maxWidth, scale = 1) {
        const font = this.assets?.pixelFont;
        const normalized = String(text || '').trim().replace(/\s+/g, ' ').toUpperCase();
        if (!font || font.measure(normalized, scale) <= maxWidth) return normalized;
        let clipped = normalized;
        while (clipped.length > 1 && font.measure(`${clipped}...`, scale) > maxWidth) {
            clipped = clipped.slice(0, -1);
        }
        return `${clipped}...`;
    }

    _wrapPixelText(text, maxWidth, scale = 1) {
        const font = this.assets?.pixelFont;
        const normalized = String(text || '').trim().replace(/\s+/g, ' ').toUpperCase();
        if (!font || !normalized) return [];

        const pushClampedWord = (word, lines) => {
            let remaining = word;
            while (remaining && font.measure(remaining, scale) > maxWidth) {
                let slice = remaining.length - 1;
                while (slice > 1 && font.measure(remaining.slice(0, slice), scale) > maxWidth) {
                    slice -= 1;
                }
                lines.push(remaining.slice(0, slice));
                remaining = remaining.slice(slice);
            }
            if (remaining) lines.push(remaining);
        };

        const words = normalized.split(' ');
        const lines = [];
        let current = '';

        for (const word of words) {
            if (!word) continue;
            if (!current) {
                if (font.measure(word, scale) <= maxWidth) {
                    current = word;
                } else {
                    pushClampedWord(word, lines);
                }
                continue;
            }

            const candidate = `${current} ${word}`;
            if (font.measure(candidate, scale) <= maxWidth) {
                current = candidate;
            } else {
                lines.push(current);
                if (font.measure(word, scale) <= maxWidth) {
                    current = word;
                } else {
                    pushClampedWord(word, lines);
                    current = '';
                }
            }
        }

        if (current) lines.push(current);
        return lines;
    }

    _startTextSound() {
        if (!this.textSound || !this.settings.soundEnabled || this.settings.quietUi) return;
        try {
            this.textSound.currentTime = 0;
            const p = this.textSound.play();
            if (p && p.catch) p.catch(() => {});
        } catch (_) { /* ignore */ }
    }

    _stopTextSound() {
        if (!this.textSound) return;
        try {
            this.textSound.pause();
            this.textSound.currentTime = 0;
        } catch (_) { /* ignore */ }
    }

    _playSwordSlash() {
        if (!this.swordSlashSound || !this.settings.soundEnabled) return;
        try {
            // Pool of pre-cloned clips so rapid swings overlap cleanly without
            // unbounded allocation or audio congestion.
            if (!this._swordSlashPool) {
                this._swordSlashPool = [];
                this._swordSlashPoolIndex = 0;
                for (let i = 0; i < 4; i++) {
                    const clip = this.swordSlashSound.cloneNode(true);
                    this._swordSlashPool.push(clip);
                }
            }
            const clip = this._swordSlashPool[this._swordSlashPoolIndex];
            this._swordSlashPoolIndex = (this._swordSlashPoolIndex + 1) % this._swordSlashPool.length;
            // Sync the pooled clip's volume to the live source so settings
            // changes propagate (was previously frozen at first-pool-build).
            try { clip.volume = this.swordSlashSound.volume; } catch (_) {}
            try { clip.currentTime = 0; } catch (_) { /* ignore */ }
            const p = clip.play();
            if (p && p.catch) p.catch(() => {});
        } catch (_) { /* ignore */ }
    }

    _resolveCombat() {
        const attackRect = this.player.getAttackRect();
        if (!attackRect) return;

        // Pillar hits: each swing chips through the stage progression.
        for (const pillar of this.pillars) {
            if (pillar.destroyed || !this.player.canHitEnemy(`pillar-${pillar.id}`)) continue;
            const interact = pillar.getInteractRect();
            if (!interact || !rectsOverlap(attackRect, interact)) continue;

            const prevStage = pillar.stage;
            const result = pillar.takeHit(this.player.attackDamage || 1);
            if (!result.landed) continue;
            this.player.registerAttackHit(`pillar-${pillar.id}`);
            this.screenShake = Math.max(this.screenShake, 0.45);
            this.hitStopTimer = Math.max(this.hitStopTimer, 0.03);
            this._spawnParticles(pillar.cx, pillar.cy, {
                count: result.destroyed ? 22 : 8,
                spread: Math.PI * 2,
                minSpeed: 30,
                maxSpeed: 120,
                friction: 0.88,
                gravity: 60,
                life: 0.5,
                colors: ['#d0a5ff', '#ffffff', '#a0ffdd', '#caa7ff'],
                size: 2,
            });
            this._spawnDamageNumber(pillar.cx, pillar.cy - 8, this.player.attackDamage || 1, {
                crit: result.destroyed,
            });
            if (result.stageChanged) {
                this.toast = result.destroyed
                    ? `PILLAR SHATTERED, ${this._pillarsRemaining()} LEFT`
                    : 'PILLAR CRACKED';
                this.toastTimer = 1.8;
                this._playBeep(result.destroyed ? 720 : 520, 0.12, 'triangle', 0.14);
                if (result.destroyed) {
                    this._playBeep(960, 0.18, 'sine', 0.12);
                    this._refreshEntityColliders();
                    this.screenShake = Math.max(this.screenShake, 0.9);
                    if (this.hasLevelUpAbility) {
                        this._awardXp(18, pillar.cx, pillar.cy - 10);
                    }
                    // Looksmaxx (Agent 3, R12): pillar destroy celebration
                    // (pairs with pillar.shatterTimer burst commit 911c30d).
                    this.spawnPickupPulse(pillar.cx, pillar.cy, {
                        life: 0.6,
                        r0: 8,
                        r1: 36,
                        color: 'rgba(208, 165, 255, 0.95)',
                        secondary: 'rgba(255, 255, 220, 0.65)',
                        thickness: 2,
                    });
                    this._spawnCritFlash(pillar.cx, pillar.cy, {
                        life: 0.4,
                        color: '#d0a5ff',
                        scale: 2,
                        bolts: 7,
                    });
                    this.applyCameraKick(0, -5, 0.3);
                    // Final-pillar bonus: if this was the last one, even
                    // bigger fanfare. Player just cleared an objective.
                    if (this._pillarsRemaining() === 0) {
                        this._spawnParticles(pillar.cx, pillar.cy, {
                            count: 30,
                            spread: Math.PI * 2,
                            minSpeed: 40,
                            maxSpeed: 140,
                            friction: 0.88,
                            gravity: -10,
                            life: 1.2,
                            colors: ['#d0a5ff', '#caa7ff', '#ffffff', '#ffe78a'],
                            size: 2,
                            shrink: true,
                        });
                        this.levelUpFlash = Math.max(this.levelUpFlash || 0, 0.9);
                        this.applyCameraKick(0, -8, 0.5);
                    }
                }
            } else {
                this._playBeep(380, 0.08, 'square', 0.08);
            }
        }

        // Crystal clusters: chip and shatter on overlap — each shatter drops XP + sparks.
        for (const crystal of this.crystals) {
            if (crystal.destroyed || !this.player.canHitEnemy(`crystal-${crystal.id}`)) continue;
            const interact = crystal.getInteractRect();
            if (!interact || !rectsOverlap(attackRect, interact)) continue;

            const result = crystal.takeHit(this.player.attackDamage || 1);
            if (!result.landed) continue;
            this.player.registerAttackHit(`crystal-${crystal.id}`);
            this.screenShake = Math.max(this.screenShake, result.destroyed ? 0.5 : 0.3);
            this.hitStopTimer = Math.max(this.hitStopTimer, 0.02);
            this._spawnParticles(crystal.cx, crystal.cy, {
                count: result.destroyed ? 18 : 6,
                spread: Math.PI * 2,
                minSpeed: 30,
                maxSpeed: 110,
                friction: 0.88,
                gravity: 60,
                life: 0.45,
                colors: [crystal.colorA, crystal.colorB, '#ffffff'],
                size: 2,
            });
            if (result.destroyed) {
                this._refreshEntityColliders();
                this._playBeep(880, 0.1, 'triangle', 0.12);
                this._playBeep(1240, 0.14, 'sine', 0.08);
                if (this.hasLevelUpAbility) {
                    this._awardXp(crystal.xp, crystal.cx, crystal.cy - 8);
                }
                // Looksmaxx (Agent 3, R12): crystal destroy celebration —
                // pulse + crit flash using the crystal's accent color.
                this.spawnPickupPulse(crystal.cx, crystal.cy, {
                    life: 0.5,
                    r0: 5,
                    r1: 26,
                    color: crystal.colorA,
                    secondary: 'rgba(255, 255, 255, 0.6)',
                    thickness: 1.7,
                });
                this._spawnCritFlash(crystal.cx, crystal.cy, {
                    life: 0.3,
                    color: crystal.colorA,
                    scale: 1.6,
                    bolts: 6,
                });
                this.applyCameraKick(0, -3, 0.2);
            } else {
                this._playBeep(720, 0.05, 'square', 0.08);
            }
        }

        // Amberwake cleave (every 5th swing): apply a 360° hit around the player
        // before the normal swing loop, so the swing still lands its directional hit.
        if (this.player.pendingAmberwakeCleave) {
            this.player.pendingAmberwakeCleave = false;
            this._fireAmberwakeCleave();
        }

        for (const enemy of this.enemies) {
            if (!enemy.isTargetable() || !this.player.canHitEnemy(enemy.id)) continue;
            if (!rectsOverlap(attackRect, enemy.getHitbox())) continue;

            // Damage calc: crit roll, combo multiplier. Each lands as integer damage.
            const isCrit = Math.random() < (this.player.critChance || 0);
            const critMult = isCrit ? 2 : 1;
            const comboMult = this.player.comboDamageMult ? this.player.comboDamageMult() : 1;
            const dmg = Math.max(1, Math.round(this.player.attackDamage * critMult * comboMult));

            if (enemy.takeHit(this.player.attackDirection, dmg)) {
                this._hudTargetEnemy = enemy;
                this._hudTargetLockUntil = this.gameTime + 0.65;
                this.player.registerAttackHit(enemy.id);
                const newTier = this.player.registerComboHit();
                if (newTier > 0) this._onComboTierReached(newTier, enemy.cx, enemy.y);
                this.screenShake = Math.max(this.screenShake, isCrit ? 0.85 : 0.55);
                if (enemy === this.sandwormBoss) this.bossHpFlash = 0.3;
                const slain = enemy.health <= 0;
                // Ordinary hits already communicate through hit-stop, flash,
                // sparks, the damage number, and the locked enemy panel.  A
                // centered text toast on every swing covered the actors and
                // made combat feel like debug narration.  Reserve this channel
                // for the actual kill beat.
                if (slain) {
                    this.toast = `${enemy.toastLabel} PURGED`;
                    this.toastTimer = 1.2;
                }
                // Impact audio: a meaty hit cue (crit gets the brighter ring),
                // and a distinct crunch on the kill. Fills the long-standing
                // gap where landing a blow made particles but no sound.
                if (this.sfx) {
                    if (slain) this.sfx.play('enemyPurge');
                    this.sfx.play(isCrit ? 'hitCrit' : 'hitFlesh');
                }

                // Juicy hit feedback: spark particles on hit, bigger burst on kill,
                // plus a brief hit-stop to make each strike feel weighty.
                const hb = enemy.getHitbox();
                const hitX = hb.x + hb.w / 2;
                const hitY = hb.y + hb.h / 2;
                const hitAngle = this._directionToAngle(this.player.attackDirection);
                this._spawnParticles(hitX, hitY, {
                    count: isCrit ? 14 : 8,
                    angle: hitAngle,
                    spread: Math.PI * 0.55,
                    minSpeed: 50,
                    maxSpeed: isCrit ? 170 : 130,
                    friction: 0.86,
                    gravity: 60,
                    life: 0.32,
                    colors: isCrit ? ['#ffffff', '#ffe78a', '#ff9f4a'] : ['#ffffff', '#ffe78a', '#a6ffcb'],
                    size: 2,
                });
                // Looksmaxx (Agent 2, R12): crit gets a jagged starburst on
                // top of the sparks — reads as a lightning crack and makes
                // criticals feel like an event, not just a numbers bump.
                if (isCrit) {
                    this._spawnCritFlash(hitX, hitY, {
                        life: 0.24,
                        color: '#fff4c0',
                        scale: 1 + Math.min(0.6, dmg / 12),
                        bolts: 5,
                    });
                    // Camera kick AWAY from the attack direction — feels
                    // like the strike's force pushed the camera back.
                    const kickAngle = this._directionToAngle(this.player.attackDirection);
                    const kickMag = 5 + Math.min(4, dmg * 0.6);
                    this.applyCameraKick(
                        Math.cos(kickAngle) * kickMag,
                        Math.sin(kickAngle) * kickMag,
                        0.22,
                    );
                }
                const hitFrames = Math.min(8, 4 + Math.floor(dmg / 2));
                this.hitStopTimer = Math.max(this.hitStopTimer, hitFrames * (1 / 60));
                this._spawnDamageNumber(hitX, hitY - 4, dmg, {
                    crit: isCrit || (slain && dmg > 1),
                });

                if (slain) {
                    // Lifesteal / amber-echo haste hooks fire on any kill.
                    if (Math.random() < (this.player.lifestealChance || 0)) {
                        const healed = Math.min(1, this.player.maxHealth - this.player.health);
                        this.player.health = Math.min(this.player.maxHealth, this.player.health + 1);
                        this._spawnParticles(this.player.cx, this.player.cy - 6, {
                            count: 6, spread: Math.PI * 2, minSpeed: 20, maxSpeed: 55,
                            friction: 0.9, gravity: -20, life: 0.5,
                            colors: ['#ff8fae', '#ff5577', '#ffffff'], size: 2,
                        });
                        // Looksmaxx (Agent 3, R12): pop a +1 heal popup +
                        // pink pickup pulse so the lifesteal proc is
                        // clearly readable rather than buried in particles.
                        if (healed > 0) {
                            this._spawnDamageNumber(this.player.cx, this.player.y - 2, healed, { variant: 'heal' });
                            this.spawnPickupPulse(this.player.cx, this.player.cy - 4, {
                                life: 0.4,
                                r0: 4,
                                r1: 18,
                                color: 'rgba(255, 143, 174, 0.85)',
                                secondary: 'rgba(255, 255, 230, 0.55)',
                                thickness: 1.4,
                            });
                        }
                    }
                    this._recordEnemySlain(enemy);

                    let deathColors = ['#8f52e0', '#ff6ec7', '#ffe78a', '#ffffff'];
                    let particleBehavior = {};
                    if (enemy.kind === 'shroudWisp') {
                        deathColors = ['#7fe5ff', '#9beadf', '#ffffff', 'rgba(100, 180, 255, 0.5)'];
                        particleBehavior = { gravity: -30, friction: 0.94, size: 3, life: 0.8 };
                    } else if (enemy.kind === 'blightworm') {
                        deathColors = ['#f4eedb', '#e2d9c3', '#cbbfa6', '#ffffff'];
                        particleBehavior = { gravity: 120, friction: 0.86, size: 2, life: 0.45 };
                    } else if (enemy.kind === 'sunscarab') {
                        deathColors = ['#ffd98a', '#ffa24e', '#c44b1a', '#ffffff'];
                        particleBehavior = { gravity: 80, friction: 0.88, size: 2, life: 0.5 };
                    } else if (enemy.kind === 'duneWarden') {
                        deathColors = ['#e8c98a', '#d6a96a', '#bda073', '#ffffff'];
                        particleBehavior = { gravity: 50, friction: 0.9, size: 2.5, life: 0.6 };
                    } else if (enemy.kind === 'coralCrawler') {
                        deathColors = ['#ff8fae', '#ff5577', '#ffd59e', '#ffffff'];
                        particleBehavior = { gravity: 70, friction: 0.9, size: 2, life: 0.6 };
                    } else if (enemy.kind === 'deepveilSpecter') {
                        deathColors = ['#a57cff', '#caa7ff', '#7850c4', 'rgba(140, 80, 180, 0.4)'];
                        particleBehavior = { gravity: -15, friction: 0.92, size: 3, life: 0.75 };
                    }

                    this._spawnParticles(hitX, hitY, {
                        count: 18,
                        spread: Math.PI * 2,
                        minSpeed: 30,
                        maxSpeed: 140,
                        friction: particleBehavior.friction !== undefined ? particleBehavior.friction : 0.9,
                        gravity: particleBehavior.gravity !== undefined ? particleBehavior.gravity : 80,
                        life: particleBehavior.life !== undefined ? particleBehavior.life : 0.65,
                        colors: deathColors,
                        size: particleBehavior.size !== undefined ? particleBehavior.size : 2,
                    });

                    let dustColors = ['rgba(180, 110, 210, 0.65)', 'rgba(140, 80, 180, 0.55)'];
                    if (enemy.kind === 'shroudWisp') {
                        dustColors = ['rgba(130, 230, 255, 0.4)', 'rgba(100, 180, 255, 0.3)'];
                    } else if (enemy.kind === 'blightworm') {
                        dustColors = ['rgba(194, 184, 166, 0.5)', 'rgba(166, 156, 138, 0.4)'];
                    } else if (enemy.kind === 'sunscarab' || enemy.kind === 'duneWarden') {
                        dustColors = ['rgba(232, 201, 138, 0.5)', 'rgba(214, 169, 106, 0.4)'];
                    } else if (enemy.kind === 'coralCrawler') {
                        dustColors = ['rgba(255, 143, 174, 0.5)', 'rgba(255, 85, 119, 0.4)'];
                    } else if (enemy.kind === 'deepveilSpecter') {
                        dustColors = ['rgba(165, 124, 255, 0.4)', 'rgba(120, 80, 180, 0.3)'];
                    }

                    this._spawnParticles(hitX, hitY + 6, {
                        count: 6,
                        angle: -Math.PI / 2,
                        spread: Math.PI * 0.4,
                        minSpeed: 10,
                        maxSpeed: 30,
                        friction: 0.9,
                        gravity: -20,
                        life: 0.9,
                        colors: dustColors,
                        size: 3,
                    });
                    const deathShake = enemy.config.isBoss ? 1.1 : 0.75;
                    this.screenShake = Math.max(this.screenShake, deathShake);
                    const slainFrames = Math.min(8, 5 + Math.floor(dmg / 2));
                    this.hitStopTimer = Math.max(this.hitStopTimer, slainFrames * (1 / 60));
                    // Looksmaxx (Agent 3, R12): big directional kick from the
                    // dying enemy outward — feels like the kill blasts the
                    // camera. Bosses get a substantially bigger one.
                    const kickDir = Math.atan2(hitY - this.player.cy, hitX - this.player.cx);
                    const killKick = enemy.config.isBoss ? 14 : 6;
                    this.applyCameraKick(
                        Math.cos(kickDir) * killKick,
                        Math.sin(kickDir) * killKick,
                        enemy.config.isBoss ? 0.45 : 0.22,
                    );
                    // Looksmaxx (Agent 3, R12): boss freeze-frame — bumps
                    // hit-stop to ~20 frames (333ms) on boss kills + a
                    // brief white screen flash, so the moment lands like
                    // a finishing blow rather than a regular kill.
                    if (enemy.config.isBoss) {
                        this.hitStopTimer = Math.max(this.hitStopTimer, 20 * (1 / 60));
                        this.levelUpFlash = Math.max(this.levelUpFlash, 0.85);
                    }

                    // Looksmaxx (Agent 2, R12): kill flash — bigger, slower
                    // jagged starburst on every slain mob. Color picked to
                    // match the death particles for cohesion.
                    const killColor = enemy.kind === 'shroudWisp' ? '#dffaff'
                        : enemy.kind === 'blightworm' ? '#fff4dc'
                        : enemy.kind === 'sunscarab' ? '#ffe6a0'
                        : enemy.kind === 'duneWarden' ? '#ffeac0'
                        : enemy.kind === 'coralCrawler' ? '#ffd0e0'
                        : enemy.kind === 'deepveilSpecter' ? '#e0c8ff'
                        : '#fff4c0';
                    this._spawnCritFlash(hitX, hitY, {
                        life: enemy.config.isBoss ? 0.45 : 0.32,
                        color: killColor,
                        scale: enemy.config.isBoss ? 2.4 : 1.35,
                        bolts: enemy.config.isBoss ? 8 : 6,
                    });
                }

                if (slain && this.hasLevelUpAbility) {
                    this._awardXp(enemy.xpReward || 1, enemy.cx, enemy.y + 4);
                }
            }
        }
    }

    _directionToAngle(direction) {
        // 0 = RIGHT, 1 = LEFT, 2 = RIGHT, 3 = UP per constants.js DIR enum
        // DIR.DOWN=0, LEFT=1, RIGHT=2, UP=3
        switch (direction) {
            case 1: return Math.PI;          // LEFT
            case 2: return 0;                // RIGHT
            case 3: return -Math.PI / 2;     // UP
            default: return Math.PI / 2;     // DOWN
        }
    }

    _fireAmberwakeCleave() {
        const px = this.player.cx;
        const py = this.player.cy;
        const radius = 56;
        // Cleave should respect the player's combo bonus so it stays relevant
        // late-game; earlier it was capped at flat attack+1 and felt anemic.
        const comboMult = this.player.comboDamageMult ? this.player.comboDamageMult() : 1;
        const dmg = Math.max(2, Math.round((this.player.attackDamage + 1) * comboMult));

        this.screenShake = Math.max(this.screenShake, 1.0);
        this.hitStopTimer = Math.max(this.hitStopTimer, 0.05);
        this._playBeep(640, 0.14, 'triangle', 0.2);
        this._playBeep(980, 0.18, 'sine', 0.14);

        // Amber ring burst
        this._spawnParticles(px, py, {
            count: 42,
            spread: Math.PI * 2,
            minSpeed: 80,
            maxSpeed: 180,
            friction: 0.92,
            gravity: 0,
            life: 0.55,
            colors: ['#ffd98a', '#ffa24e', '#ff6ec7', '#ffffff'],
            size: 2,
        });
        // Looksmaxx (Agent 3, R12): amberwake cleave pulse + crit flash —
        // every 5th swing should READ as a special attack, not just more
        // particles. Big radial pulse matches the cleave radius, plus an
        // 8-bolt amber/pink crit flash at the cleave origin.
        this.spawnPickupPulse(px, py, {
            life: 0.55,
            r0: 10,
            r1: radius + 4,
            color: 'rgba(255, 170, 80, 0.95)',
            secondary: 'rgba(255, 200, 180, 0.65)',
            thickness: 2.4,
        });
        this._spawnCritFlash(px, py, {
            life: 0.4,
            color: '#ffd98a',
            scale: 2.5,
            bolts: 8,
        });
        this.applyCameraKick(0, -4, 0.25);

        for (const enemy of this.enemies) {
            if (!enemy.isTargetable()) continue;
            const ecx = enemy.cx;
            const ecy = enemy.cy;
            const dx = ecx - px;
            const dy = ecy - py;
            if (dx * dx + dy * dy > radius * radius) continue;

            // Cleave ignores the swing's per-enemy lockout.
            if (enemy.takeHit(this.player.attackDirection, dmg)) {
                this._hudTargetEnemy = enemy;
                this._hudTargetLockUntil = this.gameTime + 0.65;
                if (enemy === this.sandwormBoss) this.bossHpFlash = 0.35;
                this._spawnDamageNumber(ecx, ecy - 6, dmg, { crit: true });
                const slain = enemy.health <= 0;
                if (slain && this.hasLevelUpAbility) {
                    this._awardXp(enemy.xpReward || 1, enemy.cx, enemy.y + 4);
                    this._recordEnemySlain(enemy);
                }
            }
        }
    }

    // Footstep dust — small puffs at the player's feet on each step while
    // moving. Cadence keyed to a 220ms timer so it doesn't drown the
    // particle pool. Skipped on water tiles, while riding the boat, and
    // while dashing (the dash already has its own trail FX).
    // Looksmaxx (Agent 3, R12): boat wake — foam particles behind the
    // boat when the player is rowing. Skips emission when stationary
    // (no _player.moving) to avoid a permanent foam ring at the dock.
    _emitBoatWake(dt) {
        if (!this.player || !this.player.moving || !this.boat) {
            this._boatWakeTimer = 0;
            return;
        }
        this._boatWakeTimer = (this._boatWakeTimer || 0) - dt;
        if (this._boatWakeTimer > 0) return;
        this._boatWakeTimer = 0.10; // ~10 puffs/sec while moving

        const cx = this.boat.x + (this.boat.w ? this.boat.w / 2 : 12);
        const cy = this.boat.y + (this.boat.h ? this.boat.h - 2 : 12);
        // Two foam puffs spread outward from boat aft.
        for (let s = -1; s <= 1; s += 2) {
            this._spawnParticles(cx + s * 6, cy + 2, {
                count: 1,
                angle: Math.PI / 2 + s * 0.35,
                spread: Math.PI * 0.25,
                minSpeed: 8,
                maxSpeed: 18,
                friction: 0.92,
                gravity: 0,
                life: 0.85,
                colors: ['rgba(220, 240, 255, 0.85)', 'rgba(180, 220, 240, 0.6)', 'rgba(255, 255, 255, 0.55)'],
                size: 2,
                shrink: true,
            });
        }
        // Occasional bigger foam crest behind the boat.
        if (Math.random() < 0.4) {
            this._spawnParticles(cx, cy + 4, {
                count: 2,
                angle: Math.PI / 2,
                spread: Math.PI * 0.45,
                minSpeed: 4,
                maxSpeed: 12,
                friction: 0.95,
                gravity: 0,
                life: 1.1,
                colors: ['rgba(240, 250, 255, 0.55)', 'rgba(200, 230, 250, 0.4)'],
                size: 3,
                shrink: true,
            });
        }
    }

    // ----- Item framework hooks (js/items.js) -----
    // Drop an item into the world at (x, y); auto-collected on player proximity.
    spawnItemDrop(id, x, y, qty = 1) {
        if (!getItemDef(id)) return null;
        const pickup = new ItemPickup(id, x, y, qty);
        this.itemDrops.push(pickup);
        return pickup;
    }

    // Add directly to inventory (e.g. quest reward / chest contents).
    grantItem(id, qty = 1) {
        return this.inventory.add(id, qty);
    }

    // Consume/apply one of an inventory item; removes it if the effect consumes it.
    useInventoryItem(id) {
        if (!this.inventory || !this.inventory.has(id)) return { consumed: false, message: 'NONE LEFT.' };
        const result = useItem(getItemDef(id), { player: this.player, worldState: this.worldState, game: this });
        if (result.consumed) this.inventory.remove(id, 1);
        return result;
    }

    _updateItemDrops(dt) {
        if (!this.itemDrops || !this.itemDrops.length || !this.player) return;
        for (let i = this.itemDrops.length - 1; i >= 0; i--) {
            const drop = this.itemDrops[i];
            drop.update(dt);
            if (drop.tryCollect(this.player, this.inventory)) {
                this.itemDrops.splice(i, 1);
                if (typeof this.spawnPickupPulse === 'function') {
                    try { this.spawnPickupPulse(drop.cx, drop.cy); } catch (_) {}
                }
                // Pooled spell/dust preset (js/particleFx.js) — upward heal sparkle.
                try { this._spawnParticles(drop.cx, drop.cy, healSparkle()); } catch (_) {}
                if (this.sfx) this.sfx.play('pickup');
            }
        }
    }

    _drawItemDrops(ctx) {
        if (!this.itemDrops) return;
        for (let i = 0; i < this.itemDrops.length; i++) this.itemDrops[i].draw(ctx);
    }

    // ----- Living-world chatter (js/ecosystem.js) -----
    // Periodically a visible ambient NPC voices a context-aware line drawn from
    // the economy / faction / weather sim. Bubbles fade in and out above heads.
    _updateChatter(dt) {
        for (let i = this.chatterBubbles.length - 1; i >= 0; i--) {
            this.chatterBubbles[i].ttl -= dt;
            if (this.chatterBubbles[i].ttl <= 0) this.chatterBubbles.splice(i, 1);
        }
        this._chatterTimer -= dt;
        if (this._chatterTimer > 0) return;
        this._chatterTimer = 9 + Math.random() * 8;
        if (this.settings.quietUi) return;            // respect the Quiet UI setting
        if (!this.player || !this.npcs || !this.npcs.length) return;
        const candidates = [];
        for (let i = 0; i < this.npcs.length; i++) {
            const npc = this.npcs[i];
            if (!npc) continue;
            const dx = (npc.x || 0) - this.player.x;
            const dy = (npc.y || 0) - this.player.y;
            if (dx * dx + dy * dy > 200 * 200) continue;   // roughly on-screen
            if (this.chatterBubbles.some((b) => b.npc === npc)) continue;
            if (npc._chatterCd && this.gameTime < npc._chatterCd) continue;  // per-NPC cooldown
            candidates.push(npc);
        }
        if (!candidates.length) return;
        const npc = candidates[Math.floor(Math.random() * candidates.length)];
        const playerCtx = {
            level: this.player.level,
            gold: this.worldState ? this.worldState.gold : 0,
            kills: (this.enemyKillCounts && this.enemyKillCounts.total) || 0,
            realm: this.currentRealmId,
        };
        this.chatterBubbles.push({ npc, text: this.ecosystem.chatterLine(playerCtx), ttl: 3.6, maxTtl: 3.6 });
        npc._chatterCd = this.gameTime + 14;   // don't let one NPC monopolize chatter
        if (this.chatterBubbles.length > 4) this.chatterBubbles.shift();
    }

    _drawChatterBubbles(ctx) {
        if (!this.chatterBubbles || !this.chatterBubbles.length) return;
        // Ambient conversation yields immediately to combat readability.
        const combatNearby = this.enemies?.some((enemy) => {
            if (!enemy?.isAlive?.()) return false;
            const dx = enemy.cx - this.player.cx;
            const dy = enemy.cy - this.player.cy;
            return dx * dx + dy * dy < 176 * 176;
        });
        if (combatNearby) return;
        const font = this.assets.pixelFont;
        if (!font) return;
        for (let i = 0; i < this.chatterBubbles.length; i++) {
            const b = this.chatterBubbles[i];
            if (!b.npc) continue;
            const px = b.npc.x + (b.npc.w || 16) / 2;
            const py = b.npc.y - 6;
            const k = b.maxTtl ? b.ttl / b.maxTtl : 1;
            const alpha = Math.min(1, (1 - k) * 8, k * 5);   // ease in, hold, ease out
            if (alpha <= 0) continue;
            const w = font.measure(b.text, 1);
            const padX = 4, bubbleW = w + padX * 2, bubbleH = 11;
            const bx = Math.round(px - bubbleW / 2);
            const by = Math.round(py - bubbleH - 4);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = 'rgba(7, 11, 19, 0.85)';
            ctx.fillRect(bx, by, bubbleW, bubbleH);
            ctx.strokeStyle = 'rgba(127, 229, 255, 0.35)';
            ctx.lineWidth = 1;
            ctx.strokeRect(bx + 0.5, by + 0.5, bubbleW - 1, bubbleH - 1);
            ctx.fillStyle = 'rgba(7, 11, 19, 0.85)';
            ctx.fillRect(Math.round(px) - 1, by + bubbleH, 3, 2);   // tail
            font.draw(ctx, b.text, bx + padX, by + 3, { color: '#dff6ff', scale: 1 });
            ctx.restore();
        }
    }

    // Visible embodiment of the NPC utility-AI schedule: at deep night, villagers
    // near the player show a subtle drifting "z" (they sleep). Quiet-UI gated; the
    // dim, slow look is best confirmed by a human eye.
    _drawNpcActivity(ctx) {
        if (this.settings.quietUi || !this.npcs || !this.player) return;
        const t = this.dayCycleTime / DAY_CYCLE_DURATION;
        if (!(t > 0.80 || t < 0.16)) return;             // deep night only
        const font = this.assets.pixelFont;
        if (!font) return;
        const reduce = this.settings.reducedMotion || this.settings.motionSickness;
        for (let i = 0; i < this.npcs.length; i++) {
            const npc = this.npcs[i];
            if (!npc) continue;
            const dx = (npc.x || 0) - this.player.x, dy = (npc.y || 0) - this.player.y;
            if (dx * dx + dy * dy > 200 * 200) continue;
            if (this.chatterBubbles.some((b) => b.npc === npc)) continue;  // don't overlap chatter
            const bob = reduce ? 0 : Math.sin(this.gameTime * 1.3 + i) * 1.5;
            ctx.save();
            ctx.globalAlpha = 0.42;
            font.draw(ctx, 'z', Math.round(npc.x + (npc.w || 16) / 2 + 3), Math.round(npc.y - 11 + bob), { color: '#9fb8d8', scale: 1 });
            ctx.restore();
        }
    }

    // ----- Visual weather (driven by ecosystem.weather) -----
    _newRainDrop() {
        return {
            x: Math.random() * (NATIVE_WIDTH + 40) - 20,
            y: Math.random() * NATIVE_HEIGHT,
            len: 5 + Math.random() * 6,
            spd: 300 + Math.random() * 170,
        };
    }

    _updateWeatherFx(dt) {
        const st = this.ecosystem ? this.ecosystem.weather.state : 'clear';
        const target = st === 'storm' ? 1 : (st === 'rain' ? 0.6 : 0);
        if (this._rainLevel === undefined) this._rainLevel = 0;
        // ease toward target so weather fades in/out instead of snapping
        this._rainLevel += (target - this._rainLevel) * Math.min(1, dt * 0.5);
        if (this._rainLevel < 0.01 && target === 0) {
            this._rainLevel = 0;
            if (this._rainDrops) this._rainDrops.length = 0;
            return;
        }
        if (!this._rainDrops) this._rainDrops = [];
        // Rain should communicate weather without laying a uniform hatch over
        // every material in the scene. Fewer, more legible drops preserve the
        // ground art and make storms feel spatial instead of screen-filtered.
        const maxDrops = Math.round(34 * this._rainLevel);
        while (this._rainDrops.length < maxDrops) this._rainDrops.push(this._newRainDrop());
        while (this._rainDrops.length > maxDrops) this._rainDrops.pop();
        for (let i = 0; i < this._rainDrops.length; i++) {
            const d = this._rainDrops[i];
            d.y += d.spd * dt;
            d.x += d.spd * 0.22 * dt;             // slight diagonal
            if (d.y > NATIVE_HEIGHT) { d.y = -d.len; d.x = Math.random() * (NATIVE_WIDTH + 40) - 20; }
            else if (d.x > NATIVE_WIDTH + 20) d.x = -20;
        }
    }

    _drawWeather(ctx) {
        if (!this._rainLevel || this._rainLevel < 0.01 || !this._rainDrops) return;
        const motionScale = this.settings.motionSickness ? 0 : (this.settings.reducedMotion ? 0.4 : 1);
        if (motionScale <= 0) return;
        ctx.save();
        // storm darkening
        if (this._rainLevel > 0.5) {
            ctx.fillStyle = `rgba(18, 26, 38, ${0.14 * this._rainLevel})`;
            ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);
        }
        ctx.strokeStyle = `rgba(184, 212, 240, ${0.34 * this._rainLevel * motionScale})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < this._rainDrops.length; i++) {
            const d = this._rainDrops[i];
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(d.x + d.len * 0.22, d.y + d.len);
        }
        ctx.stroke();
        ctx.restore();
    }

    _emitFootstepDust(dt) {
        if (!this.player || !this.player.moving) {
            this._footstepDustTimer = 0;
            return;
        }
        if (this.ridingBoat || (this.player.dashTimer != null && this.player.dashTimer > 0)) return;
        this._footstepDustTimer = (this._footstepDustTimer || 0) - dt;
        if (this._footstepDustTimer > 0) return;
        this._footstepDustTimer = 0.22; // ~4.5 steps/sec

        const biome = this.world.getBiomeInfoAtWorld(this.player.cx, this.player.cy);
        const palette = {
            driftmere: ['#9bd6a6', '#bce3a8'],
            desert:    ['#e8c98a', '#d6a96a'],
            canyon:    ['#c47b58', '#b06340'],
            salt:      ['#dbe9f2', '#bfd0e0'],
            tropics:   ['#92c79b', '#cfe3a8'],
            burnt:     ['#7c4434', '#a05a3a'],
            steppe:    ['#bea36a', '#a98c52'],
            ruins:     ['#5b7484', '#7a93a8'],
        };
        const colors = palette[biome.key] || palette.driftmere;

        // Looksmaxx (Agent 3, R12): the base every-step puff stays cheap (3
        // particles) but every OTHER step we add a fatter heel-strike puff
        // — bigger, more saturated, slightly forward-kicked in the player's
        // facing direction. Gives walking a discernible alternating cadence.
        this._stepCounter = ((this._stepCounter || 0) + 1) % 2;
        const heelStrike = this._stepCounter === 0;

        const feetY = this.player.y + this.player.h - 2;
        this._spawnParticles(this.player.cx, feetY, {
            count: 3,
            angle: -Math.PI / 2,
            spread: Math.PI * 0.55,
            minSpeed: 10,
            maxSpeed: 22,
            life: 0.34,
            gravity: -42,
            friction: 0.86,
            colors,
            size: 2,
            shrink: true,
        });

        if (heelStrike) {
            // Forward-kicked heel puff. Picks an X direction based on
            // facing so it reads as motion, not just a vertical poof.
            const kickX = this.player.facingLeft ? 1 : -1;
            this._spawnParticles(this.player.cx - kickX * 3, feetY, {
                count: 4,
                angle: Math.PI + kickX * 0.35, // mostly backwards
                spread: Math.PI * 0.45,
                minSpeed: 18,
                maxSpeed: 36,
                life: 0.42,
                gravity: 90,
                friction: 0.88,
                colors,
                size: 3,
                shrink: true,
            });
            // Faint darker shadow scuff on the ground.
            const darkColors = colors.map((c) => {
                // RGB hex to a darker version by halving channels.
                if (!c.startsWith('#') || c.length !== 7) return c;
                const r = Math.max(0, Math.round(parseInt(c.slice(1, 3), 16) * 0.55));
                const g = Math.max(0, Math.round(parseInt(c.slice(3, 5), 16) * 0.55));
                const b = Math.max(0, Math.round(parseInt(c.slice(5, 7), 16) * 0.55));
                return `rgba(${r}, ${g}, ${b}, 0.55)`;
            });
            this._spawnParticles(this.player.cx, feetY + 1, {
                count: 2,
                angle: -Math.PI / 2,
                spread: Math.PI * 0.85,
                minSpeed: 4,
                maxSpeed: 12,
                life: 0.6,
                gravity: -10,
                friction: 0.92,
                colors: darkColors,
                size: 2,
                shrink: true,
            });
        }
    }

    // Ambient biome particles — a constant low-density drift that varies per
    // biome (sand for desert, leaves for tropics, glints for salt flats,
    // motes for ruins). Spawns 1-2 per second around the camera viewport.
    _emitAmbientBiomeParticles(dt) {
        if (this.paused || this.dialog || this.deathState) return;

        let ambientCount = 0;
        for (const p of this.particles) {
            if (p.ambient) ambientCount++;
        }
        // Ambient particles are punctuation, not wallpaper. A low cap keeps
        // landmarks and silhouettes clean while still letting each biome move.
        if (ambientCount >= 14) return;

        this._ambientParticleTimer = (this._ambientParticleTimer || 0) - dt;
        if (this._ambientParticleTimer > 0) return;

        const dayPalette = this._currentDayPalette();
        const nightFactor = dayPalette.nightFactor || 0;
        const spawnSpeedMult = 1.0 - nightFactor * 0.4;
        this._ambientParticleTimer = (0.85 + Math.random() * 0.55) * spawnSpeedMult;

        const biome = this.world.getBiomeInfoAtWorld(this.player.cx, this.player.cy);
        const margin = 24;
        const x = this.camera.x + Math.random() * (NATIVE_WIDTH + margin * 2) - margin;
        const y = this.camera.y + Math.random() * (NATIVE_HEIGHT + margin * 2) - margin;

        let recipes = {
            desert: { colors: ['#ffd98a', '#e3b56b'], vx: 18, vy: 4, life: 1.6, size: 1, strip: this.assets?.frontierDustMotesStrip, spriteScale: 0.42, additive: true },
            canyon: { colors: ['#ffd98a', '#d18a64'], vx: 12, vy: 2, life: 1.6, size: 1, strip: this.assets?.frontierDustMotesStrip, spriteScale: 0.40, additive: true },
            salt:   { colors: ['#ffffff', '#cfe6ff'], vx: -6, vy: -4, life: 2.2, size: 1, strip: this.assets?.driftmereBiolumeMotesStrip, spriteScale: 0.34, additive: true },
            tropics:{ colors: ['#ff99aa', '#ffccd5', '#ffe5ec'], vx: 22, vy: 0, life: 2.6, size: 1, strip: this.assets?.sunkenCoralMotesStrip, spriteScale: 0.38, additive: true },
            ruins:  { colors: ['rgba(170, 245, 255, 0.45)', 'rgba(255, 255, 255, 0.35)', 'rgba(100, 220, 255, 0.4)'], vx: 0, vy: 0, life: 3.2, size: 2.5, caustic: true, strip: this.assets?.submergedCausticMotesStrip, spriteScale: 0.58, additive: true },
            steppe: { colors: ['#caa86a', '#a37c44'], vx: 16, vy: 2, life: 1.8, size: 1, strip: this.assets?.frontierDustMotesStrip, spriteScale: 0.38, additive: true },
            burnt:  { colors: ['#ff9d5c', '#ffa24e', '#c44b1a'], vx: 4, vy: -15, life: 1.8, size: 1.2, strip: this.assets?.frontierDustMotesStrip, spriteScale: 0.44, additive: true },
            driftmere: { colors: ['#a2f2e5', '#8cd5ff', '#ffffff'], vx: 0, vy: -12, life: 2.8, size: 1.2, strip: this.assets?.driftmereBiolumeMotesStrip, spriteScale: 0.42, additive: true },
        };

        let r = recipes[biome.key] || recipes.driftmere;

        const isNightMote = nightFactor > 0.1 && Math.random() < 0.45;
        if (isNightMote) {
            r = {
                colors: ['rgba(230, 240, 255, 0.75)', 'rgba(200, 220, 255, 0.55)', 'rgba(255, 255, 255, 0.6)'],
                vx: 4,
                vy: -14,
                life: 3.2,
                size: 1.5,
                shroud: true,
                strip: this.assets?.driftmereBiolumeMotesStrip,
                spriteScale: 0.36,
                additive: true,
            };
        }

        const vx = r.vx + (Math.random() * 2 - 1) * (r.caustic ? 2 : 6);
        const vy = r.vy + (Math.random() * 2 - 1) * (r.caustic ? 2 : 6);

        this.particles.push({
            x, y,
            vx, vy,
            gravity: 0,
            friction: r.caustic ? 0.98 : 1.0,
            life: r.life * (0.75 + Math.random() * 0.5),
            maxLife: r.life,
            color: r.colors[(Math.random() * r.colors.length) | 0],
            size: r.size + (Math.random() < 0.2 ? 1 : 0),
            shrink: r.shroud || false,
            ambient: true,
            caustic: r.caustic || false,
            strip: r.strip || null,
            spriteScale: r.spriteScale || 1,
            spriteFrameRate: r.caustic ? 8 : 10,
            spriteFrameOffset: Math.floor(Math.random() * 1000),
            rotation: (Math.random() - 0.5) * 0.35,
            additive: !!r.additive,
        });
    }

    _spawnParticles(x, y, opts = {}) {
        const count = opts.count || 6;
        const baseAngle = opts.angle;
        const spread = opts.spread != null ? opts.spread : Math.PI * 2;
        const minSpeed = opts.minSpeed != null ? opts.minSpeed : 20;
        const maxSpeed = opts.maxSpeed != null ? opts.maxSpeed : 80;
        const life = opts.life != null ? opts.life : 0.5;
        const gravity = opts.gravity != null ? opts.gravity : 0;
        const friction = opts.friction != null ? opts.friction : 0.88;
        const colors = opts.colors || [opts.color || '#ffe78a'];
        const size = opts.size != null ? opts.size : 2;
        const shrink = opts.shrink !== false;
        const strip = opts.strip || null;
        const spriteScale = opts.spriteScale != null ? opts.spriteScale : 1;
        const spriteFrameRate = opts.spriteFrameRate != null ? opts.spriteFrameRate : 12;
        const additive = !!opts.additive;

        for (let i = 0; i < count; i++) {
            const angle = baseAngle != null
                ? baseAngle + (Math.random() - 0.5) * spread
                : Math.random() * Math.PI * 2;
            const speed = minSpeed + Math.random() * (maxSpeed - minSpeed);
            const jitter = life * (0.7 + Math.random() * 0.55);
            this.particles.push({
                x, y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                gravity,
                friction,
                life: jitter,
                maxLife: jitter,
                color: colors[(Math.random() * colors.length) | 0],
                size: size + (Math.random() < 0.25 ? 1 : 0),
                shrink,
                strip,
                spriteScale,
                spriteFrameRate,
                spriteFrameOffset: Math.floor(Math.random() * 1000),
                rotation: opts.rotation || 0,
                additive,
            });
        }
    }

    _spawnEnemyProjectile(proj) {
        // proj = { originX, originY, dirX, dirY, speed, damage,
        //          life?, kind?, radius? }
        // Each enemy tunes its own life / kind / radius — sundust stones travel
        // 1.55s, sentinel bolts 2.1s, ink bolts 2.4s. Falling back to a
        // hardcoded 1.6s `enemyArrow` erased that tuning and made Tidewarden
        // volleys disappear mid-flight.
        const angle = Math.atan2(proj.dirY, proj.dirX);
        const life = proj.life != null ? proj.life : 1.6;
        const kind = proj.kind || 'enemyArrow';
        this.projectiles.push({
            x: proj.originX,
            y: proj.originY,
            vx: proj.dirX * proj.speed,
            vy: proj.dirY * proj.speed,
            angle,
            damage: proj.damage,
            life,
            maxLife: life,
            radius: proj.radius != null ? proj.radius : 5,
            friendly: false,
            kind,
        });
        // Looksmaxx (Agent 3, R12): small muzzle-flash spark at the origin
        // when an enemy projectile spawns. Per-kind color matches the bolt
        // body so the spawn READS as 'released from here'.
        const colorMap = {
            inkBolt: ['#a57cff', '#caa7ff', '#dffaff'],
            aetherBolt: ['#a57cff', '#caa7ff', '#dffaff'],
            sundustStone: ['#ff9d5c', '#ffa24e', '#ffd28a'],
        };
        const colors = colorMap[kind] || ['#ffd773', '#ffe9a8', '#a07040'];
        this._spawnParticles(proj.originX, proj.originY, {
            count: 3,
            angle,
            spread: Math.PI * 0.5,
            minSpeed: 18,
            maxSpeed: 55,
            friction: 0.88,
            gravity: 10,
            life: 0.2,
            colors,
            size: 1,
            shrink: true,
        });
    }

    _spawnPlayerProjectile(cast) {
        // cast = pendingCast from Player._startAttack (Aether Staff path)
        // — {kind, damage, damageType, critChance, originX, originY, dirX,
        // dirY, speed, radius, life, direction}
        const PLAYER_PROJECTILE_CAP = 8; // CX-20: protect 60fps + screen from bolt-spam
        let friendlyCount = 0;
        for (const p of this.projectiles) if (p.friendly) friendlyCount++;
        if (friendlyCount >= PLAYER_PROJECTILE_CAP) return;

        const angle = Math.atan2(cast.dirY, cast.dirX);
        this.projectiles.push({
            x: cast.originX,
            y: cast.originY,
            vx: cast.dirX * cast.speed,
            vy: cast.dirY * cast.speed,
            angle,
            damage: cast.damage,
            damageType: cast.damageType || 'magic',
            critChance: cast.critChance || 0,
            life: cast.life,
            maxLife: cast.life,
            radius: cast.radius || 5,
            friendly: true,
            kind: cast.kind || 'playerAetherBolt',
            victims: new Set(),
        });
        // Soft chime so the cast feels good.
        this._playBeep(820, 0.06, 'triangle', 0.12);
        this._playBeep(1180, 0.08, 'sine', 0.08);
        // Looksmaxx (Agent 3, R12): cast burst — small cyan crit flash +
        // spark cone in the cast direction. Reads as the staff releasing
        // a charge rather than just appearing-bolt.
        this._spawnCritFlash(cast.originX, cast.originY, {
            life: 0.18,
            color: '#bff1ff',
            scale: 0.9,
            bolts: 3,
        });
        this._spawnParticles(cast.originX, cast.originY, {
            count: 5,
            angle,
            spread: Math.PI * 0.35,
            minSpeed: 40,
            maxSpeed: 100,
            friction: 0.88,
            gravity: 0,
            life: 0.2,
            colors: ['#dffaff', '#a4ddff', '#ffffff'],
            size: 1,
            shrink: true,
        });
    }

    _updateProjectiles(dt) {
        if (!this.projectiles || this.projectiles.length === 0) return;
        const playerHb = this.player.getHitbox();
        // Arrow has a generous hitbox so glancing shots still land
        const arrowR = 5;
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const p = this.projectiles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt;
            // Trail — cyan/white glow for Aether Staff, standard trail for arrows.
            if (p.friendly && p.kind === 'playerAetherBolt') {
                this.particles.push({
                    x: p.x, y: p.y,
                    vx: -p.vx * 0.15 + (Math.random() - 0.5) * 10,
                    vy: -p.vy * 0.15 + (Math.random() - 0.5) * 10,
                    gravity: 0,
                    friction: 0.9,
                    life: 0.25,
                    maxLife: 0.25,
                    color: 'rgba(140, 220, 255, 0.6)',
                    size: 3,
                    shrink: true,
                });
                this.particles.push({
                    x: p.x, y: p.y,
                    vx: -p.vx * 0.05,
                    vy: -p.vy * 0.05,
                    gravity: 0,
                    friction: 0.9,
                    life: 0.15,
                    maxLife: 0.15,
                    color: '#ffffff',
                    size: 1.5,
                    shrink: true,
                });
            } else {
                if (Math.random() < 0.5) {
                    this.particles.push({
                        x: p.x, y: p.y,
                        vx: 0, vy: 0,
                        gravity: 0, friction: 0.9,
                        life: 0.18, maxLife: 0.18,
                        color: 'rgba(220, 200, 140, 0.6)',
                        size: 1, shrink: true,
                    });
                }
            }
            if (p.friendly) {
                // Player projectile (Aether Staff) — damages enemies.
                // enemy.takeHit signature: (direction, damage, opts) -> bool
                const radius = p.radius || 5;
                let hitAnyone = false;
                for (const enemy of this.enemies) {
                    if (!enemy.isAlive || !enemy.isAlive()) continue;
                    if (p.victims && p.victims.has(enemy.id)) continue;
                    const hb = enemy.getHitbox ? enemy.getHitbox() : null;
                    if (!hb) continue;
                    if (
                        p.x + radius >= hb.x && p.x - radius <= hb.x + hb.w &&
                        p.y + radius >= hb.y && p.y - radius <= hb.y + hb.h
                    ) {
                        const isCrit = Math.random() < (p.critChance || 0);
                        const dmg = Math.max(1, Math.round(p.damage * (isCrit ? 2 : 1)));
                        const landed = enemy.takeHit(p.direction || 0, dmg, { damageType: p.damageType });
                        if (landed) {
                            this._hudTargetEnemy = enemy;
                            this._hudTargetLockUntil = this.gameTime + 0.65;
                            const slain = enemy.health <= 0;
                            this._spawnDamageNumber(enemy.cx ?? enemy.x, (enemy.y ?? p.y) - 4, dmg, { variant: isCrit ? 'crit' : 'enemy' });
                            if (this.player.registerComboHit) this.player.registerComboHit();
                            if (slain) this._recordEnemySlain(enemy);
                        }
                        if (p.victims) p.victims.add(enemy.id);
                        this._spawnParticles(p.x, p.y, {
                            count: 8,
                            spread: Math.PI * 2,
                            minSpeed: 30,
                            maxSpeed: 90,
                            friction: 0.86,
                            life: 0.30,
                            colors: ['#a4ddff', '#ffffff', '#5dbcff'],
                            size: 1,
                        });
                        // Looksmaxx (Agent 2, R12): crit on a magic bolt also
                        // pops the lightning crack — cyan tint to match the
                        // aether bolt visual identity.
                        if (isCrit) {
                            this._spawnCritFlash(p.x, p.y, {
                                life: 0.22,
                                color: '#bff1ff',
                                scale: 0.95,
                                bolts: 4,
                            });
                        }
                        hitAnyone = true;
                        break; // single-target bolt; remove after one hit
                    }
                }
                if (hitAnyone) {
                    this.projectiles.splice(i, 1);
                    continue;
                }
            } else {
                // Enemy arrow — damages player.
                if (
                    p.x + arrowR >= playerHb.x && p.x - arrowR <= playerHb.x + playerHb.w &&
                    p.y + arrowR >= playerHb.y && p.y - arrowR <= playerHb.y + playerHb.h
                ) {
                    const landed = this.player.takeDamage(p.damage, {
                        x: Math.cos(p.angle) * 18,
                        y: Math.sin(p.angle) * 14,
                    });
                    if (landed) {
                        this._spawnDamageNumber(this.player.cx, this.player.y - 2, p.damage, { variant: 'player' });
                    }
                    // Looksmaxx (Agent 3, R12): per-kind impact colors so the
                    // arrow's identity shows in the burst, plus a small
                    // crit-flash with matching tint at the player.
                    let impactColors = ['#ffd773', '#a16030', '#ffffff'];
                    let impactFlash = '#ffcb6b';
                    if (p.kind === 'inkBolt' || p.kind === 'aetherBolt') {
                        impactColors = ['#a57cff', '#caa7ff', '#dffaff', '#ffffff'];
                        impactFlash = '#caa7ff';
                    } else if (p.kind === 'sundustStone') {
                        impactColors = ['#ff9d5c', '#ffa24e', '#c44b1a', '#ffffff'];
                        impactFlash = '#ffb066';
                    }
                    this._spawnParticles(p.x, p.y, {
                        count: 8,
                        spread: Math.PI * 2,
                        minSpeed: 30,
                        maxSpeed: 90,
                        friction: 0.86,
                        gravity: 50,
                        life: 0.32,
                        colors: impactColors,
                        size: 1,
                    });
                    this._spawnCritFlash(p.x, p.y, {
                        life: 0.18,
                        color: impactFlash,
                        scale: 0.9,
                        bolts: 3,
                    });
                    this.screenShake = Math.max(this.screenShake, 0.4);
                    this.projectiles.splice(i, 1);
                    continue;
                }
            }
            // World collision (both friendly and hostile dissipate on terrain).
            if (this.world.collides(p.x, p.y, 1, 1)) {
                // Looksmaxx (Agent 3, R12): per-kind terrain hit colors too.
                let terrainColors = p.friendly ? ['#a4ddff', '#ffffff'] : ['#a18060', '#ffd773'];
                if (p.kind === 'inkBolt' || p.kind === 'aetherBolt') {
                    terrainColors = ['#a57cff', '#caa7ff', '#ffffff'];
                } else if (p.kind === 'sundustStone') {
                    terrainColors = ['#ff9d5c', '#c44b1a', '#ffffff'];
                }
                this._spawnParticles(p.x, p.y, {
                    count: 4,
                    spread: Math.PI * 2,
                    minSpeed: 10,
                    maxSpeed: 60,
                    friction: 0.84,
                    life: 0.25,
                    colors: terrainColors,
                    size: 1,
                });
                this.projectiles.splice(i, 1);
                continue;
            }
            if (p.life <= 0) {
                this.projectiles.splice(i, 1);
            }
        }
    }

    _updateSwingFx(dt) {
        if (!this.swingFx || this.swingFx.length === 0) return;
        for (let i = this.swingFx.length - 1; i >= 0; i--) {
            const fx = this.swingFx[i];
            fx.timer -= dt;
            if (fx.timer <= 0) this.swingFx.splice(i, 1);
        }
    }

    _drawProjectiles(ctx) {
        if (!this.projectiles || this.projectiles.length === 0) return;
        ctx.save();
        for (const p of this.projectiles) {
            ctx.translate(Math.round(p.x), Math.round(p.y));
            ctx.rotate(p.angle);
            if (p.friendly) {
                // Aether bolt — cyan-white capsule with halo. Pulses with life
                // remaining so the player can read its decay time.
                const t = Math.max(0, p.life / Math.max(0.0001, p.maxLife));
                const halo = 0.35 + 0.25 * Math.sin(this.gameTime * 18);

                // Looksmaxx (Agent 3, R12): big additive radial glow behind
                // the bolt so it reads as a luminous projectile, not just a
                // tinted rect. Two layers — outer wide soft cyan + inner
                // tight white core — composited 'lighter' so it stacks with
                // the world glow at night.
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                const outerR = 11 + halo * 2;
                const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, outerR);
                grad.addColorStop(0, `rgba(180, 240, 255, ${0.55 * halo})`);
                grad.addColorStop(0.5, `rgba(110, 200, 255, ${0.25 * halo})`);
                grad.addColorStop(1, 'rgba(80, 160, 220, 0)');
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(0, 0, outerR, 0, Math.PI * 2);
                ctx.fill();
                const coreR = 4 + halo * 1.5;
                const coreGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, coreR);
                coreGrad.addColorStop(0, `rgba(255, 255, 255, ${0.95 * t})`);
                coreGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
                ctx.fillStyle = coreGrad;
                ctx.beginPath();
                ctx.arc(0, 0, coreR, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();

                ctx.fillStyle = `rgba(140, 220, 255, ${0.18 * halo})`;
                ctx.beginPath();
                ctx.arc(0, 0, 6, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#a4ddff';
                ctx.fillRect(-4, -1, 8, 2);
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(-2, -1, 4, 2);
                ctx.fillStyle = `rgba(255, 255, 255, ${0.6 * t})`;
                ctx.fillRect(3, -1, 2, 2);

                // Tip spark — random 1px flicker so the head feels alive.
                if (Math.random() < 0.35) {
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(4, -1 + ((Math.random() * 2) | 0), 1, 1);
                }
            } else {
                // Looksmaxx (Agent 3, R12): per-kind enemy projectile
                // visuals. Default arrow stays brown, but ink bolts get a
                // purple/black smear, sundust stones get a warm amber rock
                // with motion trail, and sentinel/aether bolts get a soft
                // cyan capsule like the player's bolt (but slightly dimmer).
                const kind = p.kind || 'enemyArrow';
                if (kind === 'inkBolt' || kind === 'aetherBolt') {
                    // Aetheric purple bolt — used by Tidewarden volley.
                    ctx.save();
                    ctx.globalCompositeOperation = 'lighter';
                    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 10);
                    grad.addColorStop(0, 'rgba(165, 124, 255, 0.55)');
                    grad.addColorStop(0.6, 'rgba(110, 80, 200, 0.28)');
                    grad.addColorStop(1, 'rgba(80, 60, 160, 0)');
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.arc(0, 0, 10, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                    ctx.fillStyle = '#1a0e2a';
                    ctx.fillRect(-5, -1, 10, 2);
                    ctx.fillStyle = '#a57cff';
                    ctx.fillRect(-3, -1, 6, 2);
                    ctx.fillStyle = '#dffaff';
                    ctx.fillRect(2, -1, 2, 1);
                } else if (kind === 'sundustStone') {
                    // Hot amber rock — chunky and warm.
                    ctx.save();
                    ctx.globalCompositeOperation = 'lighter';
                    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 7);
                    grad.addColorStop(0, 'rgba(255, 200, 100, 0.5)');
                    grad.addColorStop(1, 'rgba(255, 150, 50, 0)');
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.arc(0, 0, 7, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                    ctx.fillStyle = '#8b4a1c';
                    ctx.fillRect(-3, -2, 6, 4);
                    ctx.fillStyle = '#e0934a';
                    ctx.fillRect(-2, -2, 4, 2);
                    ctx.fillStyle = '#ffd28a';
                    ctx.fillRect(-1, -2, 2, 1);
                    // Random hot ember sparkle.
                    if (Math.random() < 0.4) {
                        ctx.fillStyle = '#fff4c0';
                        ctx.fillRect(((Math.random() * 4) | 0) - 2, ((Math.random() * 4) | 0) - 2, 1, 1);
                    }
                } else {
                    // Default brown arrow.
                    ctx.fillStyle = '#a07040';
                    ctx.fillRect(-5, -1, 10, 2);
                    ctx.fillStyle = '#e8c870';
                    ctx.fillRect(4, -1, 3, 2);
                    ctx.fillStyle = '#5a3a20';
                    ctx.fillRect(-6, -2, 2, 1);
                    ctx.fillRect(-6, 1, 2, 1);
                    // Faint amber halo behind the arrow.
                    ctx.save();
                    ctx.globalCompositeOperation = 'lighter';
                    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 8);
                    grad.addColorStop(0, 'rgba(255, 200, 130, 0.22)');
                    grad.addColorStop(1, 'rgba(255, 180, 100, 0)');
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.arc(0, 0, 8, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }
            }
            ctx.rotate(-p.angle);
            ctx.translate(-Math.round(p.x), -Math.round(p.y));
        }
        ctx.restore();
    }

    _drawSwingFx(ctx) {
        if (!this.swingFx || this.swingFx.length === 0) return;
        // Looksmaxx (Agent 3, R12): swing crescent now layers FIVE arcs:
        //   - outer soft-glow wash (wide, blurry)
        //   - main warm yellow body
        //   - bright inner highlight
        //   - hot white core
        //   - trailing spark dots along the arc
        // Plus the arc now widens slightly over its lifetime (sweep blur)
        // for a brief secondary motion. Composited additive.
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const fx of this.swingFx) {
            const t = 1 - (fx.timer / fx.total);
            const radius = 14 + t * 44;
            const fade = (1 - t);
            const alpha = fade * 0.55;
            ctx.save();
            ctx.translate(Math.round(fx.x), Math.round(fx.y));

            const sweepWiden = t * 0.08;
            const aStart = -Math.PI * (0.70 + sweepWiden);
            const aEnd   = -Math.PI * (0.30 - sweepWiden);

            // Outer soft glow (wide).
            ctx.strokeStyle = `rgba(255, 200, 90, ${alpha * 0.5})`;
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.arc(0, 0, radius, aStart, aEnd);
            ctx.stroke();

            // Main warm body.
            ctx.strokeStyle = `rgba(255, 220, 130, ${alpha})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, radius, aStart + 0.04, aEnd - 0.04);
            ctx.stroke();

            // Bright inner highlight.
            ctx.strokeStyle = `rgba(255, 245, 200, ${alpha * 1.05})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(0, 0, radius, aStart + 0.08, aEnd - 0.08);
            ctx.stroke();

            // Hot white core (only visible early in arc life).
            if (fade > 0.3) {
                ctx.strokeStyle = `rgba(255, 255, 255, ${(fade - 0.3) * 1.2})`;
                ctx.lineWidth = 0.8;
                ctx.beginPath();
                ctx.arc(0, 0, radius, aStart + 0.16, aEnd - 0.16);
                ctx.stroke();
            }

            // Spark dots along the arc (random sample, 4 per swing).
            const sparks = 4;
            for (let s = 0; s < sparks; s++) {
                const a = aStart + (s + 0.5) / sparks * (aEnd - aStart);
                const wobble = Math.sin(this.gameTime * 18 + s * 1.3) * 1.6;
                const sR = radius + wobble;
                ctx.fillStyle = `rgba(255, 255, 230, ${fade * 0.85})`;
                ctx.fillRect(
                    Math.round(Math.cos(a) * sR) - 1,
                    Math.round(Math.sin(a) * sR) - 1,
                    1, 1,
                );
            }

            // Original second ring kept (now also additive).
            ctx.strokeStyle = `rgba(255, 240, 200, ${alpha * 0.55})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(0, 0, radius + 2, aStart - 0.05, aEnd + 0.05);
            ctx.stroke();

            ctx.restore();
        }
        ctx.restore();
    }

    _spawnDamageNumber(x, y, amount, opts = {}) {
        if (!amount || amount <= 0) return;
        const variant = opts.variant || 'enemy';
        const crit = !!opts.crit;
        // Slight horizontal jitter so stacked hits don't perfectly overlap.
        const jx = (Math.random() - 0.5) * 6;
        let text;
        if (variant === 'heal') text = `+${amount}`;
        else if (crit) text = `${amount}!`;
        else text = `${amount}`;
        // Looksmaxx (Agent 3, R12): damage tiers — bigger numbers get bigger
        // pops + longer life so they read like an event. Tier picked by
        // amount (caps at 3) for graceful escalation regardless of crit flag.
        const tier = crit
            ? 3
            : amount >= 8 ? 3 : amount >= 4 ? 2 : 1;
        const baseScale = crit ? 2.4 : (tier === 3 ? 1.8 : tier === 2 ? 1.4 : 1);
        const life = crit ? 0.95 : 0.7 + (tier - 1) * 0.08;
        // Crit launch: faster up + slightly more horizontal kick.
        const launchY = crit ? -64 : -42 - Math.random() * 14;
        this.damageNumbers.push({
            x: x + jx,
            y: y - 2,
            vy: launchY,
            vx: jx * (crit ? 2.2 : 1.4),
            text,
            variant,
            crit,
            tier,
            timer: life,
            maxTimer: life,
            scale: baseScale,
            popPhase: Math.random() * Math.PI * 2,
        });
    }

    _updateDamageNumbers(dt) {
        if (!this.damageNumbers || this.damageNumbers.length === 0) return;
        for (let i = this.damageNumbers.length - 1; i >= 0; i--) {
            const d = this.damageNumbers[i];
            d.x += d.vx * dt;
            d.y += d.vy * dt;
            d.vy += 110 * dt;
            d.vx *= Math.pow(0.86, dt * 60);
            d.timer -= dt;
            if (d.timer <= 0) this.damageNumbers.splice(i, 1);
        }
    }

    // Tombstone save rings — expanding warm halo for ~0.6 s. Visual
    // confirmation that the save / heal happened. Updates inline at draw
    // time since the ring count is tiny (1-2 at most).
    _drawTombstoneRings(ctx) {
        if (!this._tombstoneRings || this._tombstoneRings.length === 0) return;
        const dt = this.dtLastFrame || 0.016;
        for (let i = this._tombstoneRings.length - 1; i >= 0; i--) {
            const ring = this._tombstoneRings[i];
            ring.t += dt;
            if (ring.t >= ring.life) { this._tombstoneRings.splice(i, 1); continue; }
            const p = ring.t / ring.life;
            const radius = 6 + p * 28;
            const alpha = (1 - p) * 0.6;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            // Looksmaxx (Agent 3, R12): twin gold rings (outer soft + inner
            // bright) instead of a single line — reads as a proper save halo.
            ctx.strokeStyle = `rgba(255, 200, 100, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = `rgba(255, 245, 200, ${(alpha * 0.85).toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(ring.x, ring.y, Math.max(2, radius - 2), 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
    }

    _drawDamageNumbers(ctx) {
        if (!this.damageNumbers || this.damageNumbers.length === 0) return;
        const font = this.assets.pixelFont;
        // Colorblind palette: avoid red/green pairing. Player damage shifts
        // from red to bright orange (still hot but readable for deuteranopia),
        // heal shifts from green to pale yellow.
        const cb = this.settings.colorblind;
        for (const d of this.damageNumbers) {
            const t = 1 - d.timer / d.maxTimer;
            const alpha = d.timer > 0.18 ? 1 : Math.max(0, d.timer / 0.18);

            // Looksmaxx (Agent 3, R12): elastic pop curve — overshoot to
            // 1.15x then settle to base scale. Crits get a tiny ongoing
            // breathing wobble so they read as "hot" the whole way up.
            let popScale;
            if (t < 0.18) {
                const eased = t / 0.18;
                const overshoot = 1 + 0.18 * Math.sin(eased * Math.PI);
                popScale = d.scale * (0.55 + eased * 0.45) * overshoot;
            } else {
                popScale = d.scale;
                if (d.crit) {
                    popScale *= 1 + 0.06 * Math.sin((t * 14) + (d.popPhase || 0));
                }
            }

            // Tier-based color: T3 (8+ dmg) goes hot orange, T2 (4-7) goes
            // amber, T1 stays white. Crit beats tier coloring (always gold).
            let color;
            if (d.variant === 'player') color = cb ? '#ffa552' : '#ff6b6b';
            else if (d.variant === 'heal') color = cb ? '#fff2a6' : '#8dffc2';
            else if (d.crit) color = '#ffec80';
            else if (d.tier === 3) color = '#ffb05a';
            else if (d.tier === 2) color = '#ffe78a';
            else color = '#ffffff';

            const w = font.measure(d.text, popScale);
            const xOff = Math.round(d.x - w / 2);
            const yOff = Math.round(d.y);
            // Crit ghost: brief halo behind the number for a beefier read.
            if (d.crit && t < 0.5) {
                const glowAlpha = (1 - t * 2) * 0.45;
                if (glowAlpha > 0) {
                    ctx.save();
                    ctx.globalCompositeOperation = 'lighter';
                    font.draw(ctx, d.text, xOff - 1, yOff, { color: '#fff0a0', alpha: glowAlpha, scale: popScale });
                    font.draw(ctx, d.text, xOff + 1, yOff, { color: '#fff0a0', alpha: glowAlpha, scale: popScale });
                    font.draw(ctx, d.text, xOff, yOff - 1, { color: '#fff0a0', alpha: glowAlpha, scale: popScale });
                    ctx.restore();
                }
            }
            // Looksmaxx (Agent 3, R12): heal numbers also get a soft mint
            // ghost so '+N' pops nicely too.
            if (d.variant === 'heal' && t < 0.45) {
                const glowAlpha = (1 - t * 2.2) * 0.4;
                if (glowAlpha > 0) {
                    ctx.save();
                    ctx.globalCompositeOperation = 'lighter';
                    const glowColor = this.settings.colorblind ? '#fff8c0' : '#bdffdb';
                    font.draw(ctx, d.text, xOff - 1, yOff, { color: glowColor, alpha: glowAlpha, scale: popScale });
                    font.draw(ctx, d.text, xOff + 1, yOff, { color: glowColor, alpha: glowAlpha, scale: popScale });
                    ctx.restore();
                }
            }
            font.draw(ctx, d.text, xOff + 1, yOff + 1, { color: 'rgba(5, 8, 15, 0.85)', alpha, scale: popScale });
            font.draw(ctx, d.text, xOff, yOff, { color, alpha, scale: popScale });
        }
    }

    _currentDayPalette() {
        return dayCyclePalette(this.dayCycleTime);
    }

    _drawDayCycleOverlay(ctx) {
        const p = this._currentDayPalette();
        // Base atmospheric tint: a translucent solid wash. We deliberately
        // skip multiply/screen blending here -- a simple alpha overlay is
        // the most readable across all biomes and avoids muddying dark art.
        ctx.fillStyle = `rgba(${p.r}, ${p.g}, ${p.b}, ${p.alpha.toFixed(3)})`;
        ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);

        // Day/night transition gradient overlays (Dusk sunset and Dawn sunrise)
        if (p.phaseKey === 'DUSK') {
            const progress = (this.dayCycleTime % DAY_PHASE_DURATION) / DAY_PHASE_DURATION;
            const intensity = Math.sin(progress * Math.PI);
            ctx.save();
            ctx.globalCompositeOperation = 'color-burn';
            const sunset = ctx.createLinearGradient(0, 0, 0, NATIVE_HEIGHT);
            sunset.addColorStop(0, `rgba(88, 28, 135, ${0.16 * intensity})`);
            sunset.addColorStop(0.5, `rgba(219, 39, 119, ${0.22 * intensity})`);
            sunset.addColorStop(1, `rgba(245, 158, 11, ${0.28 * intensity})`);
            ctx.fillStyle = sunset;
            ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);
            ctx.restore();
        } else if (p.phaseKey === 'DAWN') {
            const progress = (this.dayCycleTime % DAY_PHASE_DURATION) / DAY_PHASE_DURATION;
            const intensity = Math.sin(progress * Math.PI);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const sunrise = ctx.createLinearGradient(0, 0, 0, NATIVE_HEIGHT);
            sunrise.addColorStop(0, `rgba(255, 239, 200, ${0.18 * intensity})`);
            sunrise.addColorStop(0.5, `rgba(255, 180, 180, ${0.12 * intensity})`);
            sunrise.addColorStop(1, `rgba(130, 220, 255, ${0.08 * intensity})`);
            ctx.fillStyle = sunrise;
            ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);
            ctx.restore();
        }

        // At night specifically, layer a soft cosmic vignette so the screen
        // edges feel deeper than the center -- night should feel like
        // standing in a clearing under stars, not a flat blue wash.
        if (p.nightFactor > 0.05) {
            const vig = ctx.createRadialGradient(
                NATIVE_WIDTH / 2,
                NATIVE_HEIGHT / 2,
                Math.min(NATIVE_WIDTH, NATIVE_HEIGHT) * 0.22,
                NATIVE_WIDTH / 2,
                NATIVE_HEIGHT / 2,
                Math.max(NATIVE_WIDTH, NATIVE_HEIGHT) * 0.65,
            );
            vig.addColorStop(0, 'rgba(20, 18, 60, 0)');
            vig.addColorStop(1, `rgba(20, 18, 60, ${(0.32 * p.nightFactor).toFixed(3)})`);
            ctx.fillStyle = vig;
            ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);

            // Looksmaxx (Agent 3, R12): expanded twinkling starfield —
            // 18 stars across the upper half (was 6) plus 3 brighter
            // 'lead' stars with a 2px core. The big lead stars get a
            // 4-pointed cross-pattern glow that becomes visible at deep
            // night (factor > 0.7). Plus an occasional shooting star
            // sweeping across.
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const stars = [
                { x: 24,  y: 18, phase: 0.0, lead: false },
                { x: 88,  y: 8,  phase: 1.4, lead: false },
                { x: 142, y: 22, phase: 2.7, lead: true },
                { x: 198, y: 12, phase: 0.6, lead: false },
                { x: 232, y: 30, phase: 2.1, lead: false },
                { x: 60,  y: 36, phase: 1.8, lead: false },
                { x: 8,   y: 30, phase: 0.9, lead: false },
                { x: 44,  y: 6,  phase: 2.4, lead: true },
                { x: 102, y: 30, phase: 1.1, lead: false },
                { x: 126, y: 4,  phase: 0.3, lead: false },
                { x: 168, y: 32, phase: 2.9, lead: false },
                { x: 184, y: 4,  phase: 1.7, lead: false },
                { x: 216, y: 14, phase: 2.2, lead: false },
                { x: 250, y: 22, phase: 0.4, lead: false },
                { x: 268, y: 10, phase: 1.9, lead: true },
                { x: 158, y: 42, phase: 2.5, lead: false },
                { x: 72,  y: 22, phase: 0.7, lead: false },
                { x: 296, y: 36, phase: 1.3, lead: false },
            ];
            for (const s of stars) {
                const tw = (Math.sin(this.gameTime * 1.6 + s.phase) * 0.5 + 0.5);
                const a = (0.45 * tw + 0.20) * p.nightFactor;
                ctx.fillStyle = `rgba(225, 230, 255, ${a.toFixed(3)})`;
                ctx.fillRect(s.x, s.y, 1, 1);
                if (s.lead) {
                    // Brighter 2px core for lead stars.
                    ctx.fillStyle = `rgba(255, 255, 255, ${(a * 1.3).toFixed(3)})`;
                    ctx.fillRect(s.x, s.y, 1, 1);
                    if (p.nightFactor > 0.7) {
                        // 4-pointed cross-pattern glow at deep night.
                        const glow = (a * 0.55).toFixed(3);
                        ctx.fillStyle = `rgba(180, 200, 255, ${glow})`;
                        ctx.fillRect(s.x - 1, s.y, 1, 1);
                        ctx.fillRect(s.x + 1, s.y, 1, 1);
                        ctx.fillRect(s.x, s.y - 1, 1, 1);
                        ctx.fillRect(s.x, s.y + 1, 1, 1);
                    }
                }
            }
            // Shooting star: every ~13 seconds, a streak sweeps diagonally
            // across the top of the screen. Only at deep night (>0.5).
            if (p.nightFactor > 0.5) {
                const sweepPeriod = 13;
                const sweepPhase = (this.gameTime % sweepPeriod) / sweepPeriod;
                if (sweepPhase < 0.08) {
                    const t = sweepPhase / 0.08;
                    const sweepX = -20 + t * (NATIVE_WIDTH + 40);
                    const sweepY = 8 + t * 14;
                    const sa = Math.sin(t * Math.PI) * 0.85 * p.nightFactor;
                    // Trailing comet — 6 fading dots.
                    for (let k = 0; k < 6; k++) {
                        const tx = sweepX - k * 4;
                        const ty = sweepY - k * 0.9;
                        const ta = sa * (1 - k * 0.16);
                        ctx.fillStyle = `rgba(255, 255, 220, ${ta.toFixed(3)})`;
                        ctx.fillRect(Math.round(tx), Math.round(ty), 1, 1);
                    }
                }
            }
            ctx.restore();
        }
    }

    // Ambient world breathing pulse. Every ~4 seconds, fade an extremely
    // faint white veil for 220 ms. Subliminal — players don't see it
    // consciously but the world reads as "alive" rather than static.
    // Disabled when reducedMotion is on.
    _drawAmbientPulse(ctx) {
        if (this.settings && (this.settings.reducedMotion || this.settings.motionSickness)) return;
        const period = 4.2;
        const phase = (this.gameTime % period) / period;
        // Pulse window in the last 220ms of each cycle.
        if (phase < 0.94) return;
        const t = (phase - 0.94) / 0.06; // 0..1 over the pulse window
        const wave = Math.sin(t * Math.PI); // 0 -> 1 -> 0
        const alpha = wave * 0.035; // very subtle
        ctx.save();
        ctx.globalCompositeOperation = 'overlay';
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
        ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);
        ctx.restore();
    }

    // Per-biome color grade. Material palettes now carry most of the biome
    // identity, so this pass is deliberately tiny: it should nudge highlights,
    // never veil sprites and terrain under one mid-value color.
    _drawBiomeColorGrade(ctx) {
        if (!this.world || !this.player) return;
        const biome = this.world.getBiomeInfoAtWorld(this.player.cx, this.player.cy);
        const tints = {
            driftmere: { r: 200, g: 224, b: 200, a: 0.020 },
            desert:    { r: 255, g: 218, b: 150, a: 0.025 },
            canyon:    { r: 235, g: 160, b: 120, a: 0.028 },
            salt:      { r: 215, g: 232, b: 250, a: 0.018 },
            tropics:   { r: 170, g: 230, b: 190, a: 0.022 },
            burnt:     { r: 235, g: 130, b: 90,  a: 0.030 },
            steppe:    { r: 220, g: 195, b: 140, a: 0.022 },
            ruins:     { r: 100, g: 170, b: 210, a: 0.030 },
        };
        const tint = tints[biome.key] || tints.driftmere;
        
        // Blend the biome tint with the current day palette for subtle grading (Lighthouse restraint)
        const p = this._currentDayPalette();
        const blendFactor = 0.15;
        const r = Math.round(tint.r * (1 - blendFactor) + p.r * blendFactor);
        const g = Math.round(tint.g * (1 - blendFactor) + p.g * blendFactor);
        const b = Math.round(tint.b * (1 - blendFactor) + p.b * blendFactor);
        const a = tint.a + 0.01 * p.nightFactor;

        ctx.save();
        ctx.globalCompositeOperation = 'soft-light';
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
        ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);
        ctx.restore();
    }

    // Static vignette — soft radial fade-to-black at the edges. Frames the
    // viewport and focuses the eye dead center without crushing pixel
    // detail. Pre-baked once on first call into an offscreen canvas so we
    // pay the gradient build cost zero times per frame after that.
    _drawVignette(ctx) {
        if (this.settings && this.settings.reducedMotion) return; // gentle out for motion-sensitive
        if (!this._vignetteCanvas) {
            const c = document.createElement('canvas');
            c.width = NATIVE_WIDTH;
            c.height = NATIVE_HEIGHT;
            const v = c.getContext('2d');
            const cx = NATIVE_WIDTH / 2;
            const cy = NATIVE_HEIGHT / 2;
            const inner = NATIVE_HEIGHT * 0.62;
            const outer = NATIVE_HEIGHT * 1.02;
            const g = v.createRadialGradient(cx, cy, inner, cx, cy, outer);
            g.addColorStop(0, 'rgba(0, 0, 0, 0)');
            g.addColorStop(1, 'rgba(0, 0, 0, 0.18)');
            v.fillStyle = g;
            v.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);
            this._vignetteCanvas = c;
        }
        ctx.drawImage(this._vignetteCanvas, 0, 0);
    }

    _drawLowHealthVignette(ctx) {
        if (this.lowHealthPulse <= 0) return;
        const intensity = this.lowHealthPulse;
        ctx.save();
        // Colorblind palette: replace the deep red with a desaturated
        // amber-orange that still reads as "danger" but doesn't rely on red
        // perception. Reduced motion: drop the pulse to ~half intensity.
        const cb = this.settings.colorblind;
        const motionMul = this.settings.reducedMotion ? 0.5 : 1;
        const rgb = cb ? '210, 130, 30' : '180, 30, 30';
        const rgbInner = cb ? '255, 175, 85' : '255, 90, 90';

        // Looksmaxx (Agent 3, R12): heartbeat — two distinct sin waves that
        // beat together to simulate a lub-dub pulse (faster at higher
        // intensity). Original vignette stays as the base; we overlay an
        // inner "throb" gradient on top to add motion energy.
        const beat = motionMul > 0
            ? (Math.sin(this.gameTime * (6 + intensity * 6))
               + Math.sin(this.gameTime * (12 + intensity * 6)) * 0.45)
            : 0;
        const throb = Math.max(0, beat) * intensity * motionMul;

        const baseRadius = Math.max(NATIVE_WIDTH, NATIVE_HEIGHT) * (0.62 - throb * 0.08);
        const grad = ctx.createRadialGradient(
            NATIVE_WIDTH / 2,
            NATIVE_HEIGHT / 2,
            Math.min(NATIVE_WIDTH, NATIVE_HEIGHT) * 0.22,
            NATIVE_WIDTH / 2,
            NATIVE_HEIGHT / 2,
            baseRadius,
        );
        grad.addColorStop(0, `rgba(${rgb}, 0)`);
        grad.addColorStop(1, `rgba(${rgb}, ${(0.55 + throb * 0.25) * intensity * motionMul})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);

        // Throb overlay — pulsing inner ring of brighter red on heartbeat
        // peaks. Drawn additive ('lighter') so it only stacks where vignette
        // is already darkening, keeping the center playable.
        if (throb > 0.05) {
            ctx.globalCompositeOperation = 'lighter';
            const throbGrad = ctx.createRadialGradient(
                NATIVE_WIDTH / 2,
                NATIVE_HEIGHT / 2,
                Math.min(NATIVE_WIDTH, NATIVE_HEIGHT) * 0.32,
                NATIVE_WIDTH / 2,
                NATIVE_HEIGHT / 2,
                Math.max(NATIVE_WIDTH, NATIVE_HEIGHT) * 0.55,
            );
            throbGrad.addColorStop(0, `rgba(${rgbInner}, 0)`);
            throbGrad.addColorStop(0.6, `rgba(${rgbInner}, ${0.10 * throb})`);
            throbGrad.addColorStop(1, `rgba(${rgbInner}, ${0.22 * throb})`);
            ctx.fillStyle = throbGrad;
            ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);

            // Top + bottom screen-edge stripe — barely visible scanline that
            // pulses with the beat. Cinematic "I'm dying" frame.
            if (intensity > 0.5) {
                const stripeAlpha = throb * 0.18 * intensity;
                ctx.fillStyle = `rgba(${rgbInner}, ${stripeAlpha})`;
                ctx.fillRect(0, 0, NATIVE_WIDTH, 2);
                ctx.fillRect(0, NATIVE_HEIGHT - 2, NATIVE_WIDTH, 2);
            }
        }
        ctx.restore();
    }

    _updateParticles(dt) {
        if (!this.particles || this.particles.length === 0) return;
        const PARTICLE_CAP = 256;
        if (this.particles.length > PARTICLE_CAP) {
            this.particles.splice(0, this.particles.length - PARTICLE_CAP);
        }
        const decay = Math.pow(0.95, dt * 60);
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            const f = Math.pow(p.friction, dt * 60);
            p.vx *= f;
            p.vy *= f;
            p.vy += p.gravity * dt;
            p.life -= dt;
            if (p.life <= 0) this.particles.splice(i, 1);
        }
        void decay;
    }

    _drawParticles(ctx) {
        if (!this.particles || this.particles.length === 0) return;
        for (const p of this.particles) {
            const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
            const size = p.shrink ? Math.max(1, Math.ceil(p.size * alpha)) : p.size;
            ctx.globalAlpha = 1;
            if (p.strip && typeof p.strip.drawFrame === 'function') {
                const frameCount = Math.max(1, p.strip.cols * p.strip.rows);
                const frame = Math.floor(this.gameTime * (p.spriteFrameRate || 12) + (p.spriteFrameOffset || 0)) % frameCount;
                const scale = (p.spriteScale || 1) * (p.shrink ? Math.max(0.28, alpha) : 1);
                ctx.save();
                if (p.additive) ctx.globalCompositeOperation = 'lighter';
                p.strip.drawFrame(
                    ctx,
                    frame % p.strip.cols,
                    Math.floor(frame / p.strip.cols),
                    Math.round(p.x - p.strip.frameW / 2),
                    Math.round(p.y - p.strip.frameH / 2),
                    {
                        alpha,
                        rotation: p.rotation || 0,
                        originX: Math.round(p.strip.frameW / 2),
                        originY: Math.round(p.strip.frameH / 2),
                        scaleX: scale,
                        scaleY: scale,
                    },
                );
                ctx.restore();
            } else {
                ctx.globalAlpha = alpha;
                ctx.fillStyle = p.color;
                ctx.fillRect(
                    Math.round(p.x - size / 2),
                    Math.round(p.y - size / 2),
                    size,
                    size,
                );
            }
        }
        ctx.globalAlpha = 1;
    }

    /** Looksmaxx (Agent 3, R12): directional camera kick — separate from
     *  screenShake. dx/dy in pixels, strength = how long it lingers.
     *  Called from melee crit / kill / boss-emerge. Replaces in-place so
     *  the strongest kick wins instead of stacking. */
    applyCameraKick(dx, dy, life = 0.18) {
        if (!this._cameraKick || this._cameraKick.life <= 0
            || (Math.hypot(dx, dy) > Math.hypot(this._cameraKick.dx, this._cameraKick.dy))) {
            this._cameraKick = { dx, dy, life, maxLife: life };
        }
    }

    /** Looksmaxx (Agent 3, R12): trigger a brief radial pulse around (x,y).
     *  Use for pickups, level-up moments, save flash, etc. Stored in a
     *  small ring pool drawn additively on top of particles. */
    spawnPickupPulse(x, y, opts = {}) {
        if (!this._pickupPulses) this._pickupPulses = [];
        this._pickupPulses.push({
            x, y,
            life: opts.life != null ? opts.life : 0.45,
            maxLife: opts.life != null ? opts.life : 0.45,
            r0: opts.r0 != null ? opts.r0 : 4,
            r1: opts.r1 != null ? opts.r1 : 28,
            color: opts.color || '#fff4c0',
            secondary: opts.secondary || null,
            thickness: opts.thickness != null ? opts.thickness : 1.6,
        });
    }

    _updatePickupPulses(dt) {
        if (!this._pickupPulses || this._pickupPulses.length === 0) return;
        for (let i = this._pickupPulses.length - 1; i >= 0; i--) {
            const p = this._pickupPulses[i];
            p.life -= dt;
            if (p.life <= 0) this._pickupPulses.splice(i, 1);
        }
    }

    _drawPickupPulses(ctx) {
        if (!this._pickupPulses || this._pickupPulses.length === 0) return;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const p of this._pickupPulses) {
            const t = p.life / p.maxLife;
            const exp = 1 - t;
            const r = p.r0 + (p.r1 - p.r0) * exp;
            const alpha = t * 0.85;
            ctx.strokeStyle = p.color;
            ctx.lineWidth = Math.max(0.8, p.thickness * t);
            ctx.beginPath();
            ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
            ctx.stroke();
            if (p.secondary && t > 0.4) {
                ctx.strokeStyle = p.secondary;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(p.x, p.y, Math.max(2, r - 4), 0, Math.PI * 2);
                ctx.stroke();
            }
        }
        ctx.restore();
    }

    /** Looksmaxx (Agent 2, R12): spawn a jagged 4-bolt starburst at (x,y).
     *  Used by crits for a visceral "lightning crack" read on top of the
     *  existing spark particles. opts: { life, color, scale, bolts }. */
    _spawnCritFlash(x, y, opts = {}) {
        if (!this.critFlashes) this.critFlashes = [];
        const life = opts.life != null ? opts.life : 0.22;
        const color = opts.color || '#fff4c0';
        const scale = opts.scale != null ? opts.scale : 1;
        const boltCount = opts.bolts != null ? opts.bolts : 5;
        // Pre-bake each bolt as a polyline of 4-5 jagged segments radiating
        // outward — cheaper than re-randomising per frame and gives a stable
        // pose that just fades out.
        const bolts = [];
        for (let i = 0; i < boltCount; i++) {
            const baseAngle = (i / boltCount) * Math.PI * 2 + Math.random() * 0.35;
            const segs = 4 + ((Math.random() * 2) | 0);
            const points = [{ x: 0, y: 0 }];
            let r = 0;
            const reach = (12 + Math.random() * 10) * scale;
            for (let s = 1; s <= segs; s++) {
                r += reach / segs;
                const jitter = (Math.random() - 0.5) * 0.55;
                const a = baseAngle + jitter;
                points.push({
                    x: Math.cos(a) * r,
                    y: Math.sin(a) * r,
                });
            }
            bolts.push(points);
        }
        this.critFlashes.push({
            x, y, life, maxLife: life, color, scale, bolts,
            ringR0: 4 * scale, ringR1: 26 * scale,
        });
    }

    _updateCritFlashes(dt) {
        if (!this.critFlashes || this.critFlashes.length === 0) return;
        for (let i = this.critFlashes.length - 1; i >= 0; i--) {
            const f = this.critFlashes[i];
            f.life -= dt;
            if (f.life <= 0) this.critFlashes.splice(i, 1);
        }
    }

    _drawCritFlashes(ctx) {
        if (!this.critFlashes || this.critFlashes.length === 0) return;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (const f of this.critFlashes) {
            const t = Math.max(0, Math.min(1, f.life / f.maxLife));
            const fade = t * t; // ease-out
            const expansion = 1 - t;

            // Expanding shock ring
            const ringR = f.ringR0 + (f.ringR1 - f.ringR0) * expansion;
            ctx.globalAlpha = 0.65 * fade;
            ctx.strokeStyle = f.color;
            ctx.lineWidth = Math.max(1, 2 * fade);
            ctx.beginPath();
            ctx.arc(f.x, f.y, ringR, 0, Math.PI * 2);
            ctx.stroke();

            // Jagged bolts radiating outward.
            ctx.globalAlpha = 0.9 * fade;
            ctx.strokeStyle = f.color;
            ctx.lineWidth = Math.max(1, 1.6 * fade);
            for (const bolt of f.bolts) {
                ctx.beginPath();
                ctx.moveTo(f.x + bolt[0].x, f.y + bolt[0].y);
                for (let k = 1; k < bolt.length; k++) {
                    ctx.lineTo(
                        f.x + bolt[k].x * (0.6 + expansion * 0.6),
                        f.y + bolt[k].y * (0.6 + expansion * 0.6),
                    );
                }
                ctx.stroke();
            }

            // Hot white core dot for a hard impact read.
            ctx.globalAlpha = fade;
            ctx.fillStyle = '#ffffff';
            const coreR = Math.max(1.5, 3 * fade * f.scale);
            ctx.beginPath();
            ctx.arc(f.x, f.y, coreR, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.restore();
    }

    _onComboTierReached(tier, worldX, worldY) {
        const tierNames = ['', 'GOOD!', 'GREAT!', 'LEGEND!'];
        const bonusXp = [0, 12, 30, 60][tier] || 0;
        const tierLabel = tierNames[tier] || '';
        this.toast = `COMBO ${tierLabel}`;
        this.toastTimer = 1.4;
        this.screenShake = Math.max(this.screenShake, 0.6 + tier * 0.25);
        this._playBeep(440 + tier * 160, 0.12, 'triangle', 0.12);
        this._playBeep(660 + tier * 180, 0.18, 'sine', 0.10);
        if (bonusXp > 0) this._awardXp(bonusXp, worldX, worldY - 12);
        // Legend tier also restores 1 HP as the headline payoff.
        if (tier >= 3 && this.player.health < this.player.maxHealth) {
            this.player.health = Math.min(this.player.maxHealth, this.player.health + 1);
        }

        // Looksmaxx (Agent 3, R12): tier-up sparkle around the player +
        // crit flash + pickup pulse, scaled by tier. T3 (LEGEND!) gets a
        // mini level-up feel; T2 (GREAT!) a punchier burst; T1 (GOOD!) a
        // smaller pop than the existing toast already provides.
        const tierColors = [
            null,
            ['#ffe78a', '#fff6d3', '#ffffff'],
            ['#ff9e5a', '#ffd27b', '#ffffff'],
            ['#ff6ec7', '#ff9ee5', '#ffffff'],
        ];
        const colors = tierColors[Math.min(tier, 3)] || tierColors[1];
        this._spawnParticles(this.player.cx, this.player.cy - 6, {
            count: 12 + tier * 8,
            spread: Math.PI * 2,
            minSpeed: 40 + tier * 20,
            maxSpeed: 100 + tier * 40,
            friction: 0.86,
            gravity: -10,
            life: 0.8 + tier * 0.15,
            colors,
            size: 2,
            shrink: true,
        });
        this._spawnCritFlash(this.player.cx, this.player.cy - 6, {
            life: 0.25 + tier * 0.08,
            color: colors[0],
            scale: 1.2 + tier * 0.45,
            bolts: 4 + tier * 2,
        });
        this.spawnPickupPulse(this.player.cx, this.player.cy - 6, {
            life: 0.4 + tier * 0.15,
            r0: 6,
            r1: 22 + tier * 10,
            color: `rgba(255, 240, 200, ${0.7 + tier * 0.1})`,
            secondary: `rgba(255, 255, 255, ${0.5 + tier * 0.1})`,
            thickness: 1.6 + tier * 0.4,
        });

        // Spawn a burst of screen-space HUD sparkles rising from the combo meter widget
        if (!this.hudParticles) this.hudParticles = [];
        const plateW = 96;
        const plateH = tier >= 1 ? 22 : 16;
        const centerX = 58;
        const hudPanelBottom = this.hasLevelUpAbility ? 60 : 50;
        const baseY = hudPanelBottom + 6;
        const plateX = centerX - plateW / 2;
        const plateY = baseY - 4;
        const tierColorsList = ['#ffe78a', '#ffd27b', '#ff9e5a', '#ff6ec7'];
        const color = tierColorsList[Math.min(tier, tierColorsList.length - 1)];

        for (let i = 0; i < 15 + tier * 8; i++) {
            this.hudParticles.push({
                x: plateX + Math.random() * plateW,
                y: plateY + Math.random() * plateH,
                vx: (Math.random() * 2 - 1) * (0.6 + tier * 0.3),
                vy: -0.5 - Math.random() * (1.2 + tier * 0.5),
                life: 0.8 + Math.random() * 0.6,
                color,
                size: Math.random() < 0.4 ? 2 : 1,
            });
        }
    }

    _awardXp(amount, worldX, worldY) {
        if (!amount) return;
        const xpMult = this.player.xpMultiplier || 1;
        const comboMult = this.player.comboXpMult ? this.player.comboXpMult() : 1;
        const boosted = Math.max(1, Math.round(amount * xpMult * comboMult));
        const comboBonus = comboMult > 1;
        this.xpPopups.push({
            x: worldX,
            y: worldY,
            vy: -22,
            text: comboBonus ? `+${boosted} XP!` : `${boosted} XP`,
            timer: comboBonus ? 1.1 : 0.9,
            maxTimer: comboBonus ? 1.1 : 0.9,
            isCombo: comboBonus,
        });
        this.expBarPulse = 1;
        this._playBeep(780, 0.05, 'triangle', 0.08);

        const { levelsGained } = this.player.gainXp(boosted);
        if (levelsGained > 0) {
            this._triggerLevelUp(this.player.level, levelsGained);
        }
        if (this.player.skillPoints > 0) {
            this.skillHintPulse = 1;
            if (!this.firstPointNotified) {
                this.firstPointNotified = true;
            }
        }
    }

    _triggerLevelUp(newLevel, chainCount) {
        const bonus = chainCount > 1
            ? `/${chainCount} SKILL POINTS  /  FULL HEAL`
            : 'NEW SKILL POINT  /  FULL HEAL';

        this.levelUpAnim = {
            timer: 2.2,
            maxTimer: 2.2,
            level: newLevel,
            bonusText: bonus,
            chainCount,
            hint: 'PRESS K TO SPEND',
        };
        this.levelUpFlash = 1;
        this.screenShake = Math.max(this.screenShake, 1.1);
        this.toast = `LEVEL ${newLevel}!`;
        this.toastTimer = 2.4;

        // Expanding golden ring pulses outward from the player as a fanfare.
        this.levelUpRings = [
            { x: this.player.cx, y: this.player.cy - 8, t: 0, maxT: 0.9 },
            { x: this.player.cx, y: this.player.cy - 8, t: -0.12, maxT: 0.9 },
            { x: this.player.cx, y: this.player.cy - 8, t: -0.24, maxT: 0.9 },
        ];
        // Confetti-style sparkle burst around the player.
        this._spawnParticles(this.player.cx, this.player.cy - 6, {
            count: 32,
            angle: -Math.PI / 2,
            spread: Math.PI * 2,
            minSpeed: 60,
            maxSpeed: 160,
            life: 0.9,
            color: '#ffe78a',
            size: 2,
        });

        // Looksmaxx (Agent 3, R12): also fire a second wave of paler
        // sparkles + a hot-white crit-flash burst centered on the player
        // for a much beefier level-up reaction. Plus an additive pickup
        // pulse that overlaps the level-up rings for stacked celebration.
        this._spawnParticles(this.player.cx, this.player.cy - 6, {
            count: 24,
            angle: -Math.PI / 2,
            spread: Math.PI * 2,
            minSpeed: 30,
            maxSpeed: 90,
            life: 1.4,
            colors: ['#ffffff', '#fff6d3', '#a4ddff'],
            size: 1,
            shrink: true,
            gravity: -10,
        });
        this._spawnCritFlash(this.player.cx, this.player.cy - 6, {
            life: 0.55,
            color: '#fff4c0',
            scale: 2.6,
            bolts: 10,
        });
        this.spawnPickupPulse(this.player.cx, this.player.cy - 6, {
            life: 0.7,
            r0: 8,
            r1: 48,
            color: 'rgba(255, 240, 180, 0.95)',
            secondary: 'rgba(255, 255, 255, 0.7)',
            thickness: 2.4,
        });
        // Camera kick upward (like the player got buoyed up).
        this.applyCameraKick(0, -8, 0.4);
        // Bump the screen flash brighter.
        this.levelUpFlash = Math.max(this.levelUpFlash, 1.4);

        // Triumphant chord.
        this._playBeep(523, 0.18, 'triangle', 0.18);
        this._playBeep(659, 0.22, 'triangle', 0.16);
        this._playBeep(784, 0.28, 'sine', 0.18);
        this._playBeep(1047, 0.36, 'sine', 0.14);
    }

    _updateLevelProgressFx(dt) {
        if (this.xpPopups && this.xpPopups.length) {
            const magnetR = this.player?.pickupRadius || 0;
            const pcx = this.player?.cx ?? 0;
            const pcy = this.player?.cy ?? 0;
            for (let i = this.xpPopups.length - 1; i >= 0; i--) {
                const p = this.xpPopups[i];
                p.timer -= dt;
                // Soul Magnet: popups past base radius drift toward the player.
                if (magnetR > 32) {
                    const dx = pcx - p.x;
                    const dy = pcy - p.y;
                    const dist = Math.hypot(dx, dy) || 1;
                    if (dist < magnetR * 1.6) {
                        const pull = 130 * dt;
                        p.x += (dx / dist) * pull;
                        p.y += (dy / dist) * pull;
                    } else {
                        p.y += p.vy * dt;
                        p.vy += 14 * dt;
                    }
                } else {
                    p.y += p.vy * dt;
                    p.vy += 14 * dt;
                }
                if (p.timer <= 0) this.xpPopups.splice(i, 1);
            }
        }

        if (this.levelUpAnim) {
            this.levelUpAnim.timer -= dt;
            if (this.levelUpAnim.timer <= 0) this.levelUpAnim = null;
        }

        this.levelUpFlash = Math.max(0, this.levelUpFlash - dt * 2.8);
        if (this.levelUpRings && this.levelUpRings.length) {
            for (let i = this.levelUpRings.length - 1; i >= 0; i--) {
                this.levelUpRings[i].t += dt;
                if (this.levelUpRings[i].t >= this.levelUpRings[i].maxT) {
                    this.levelUpRings.splice(i, 1);
                }
            }
        }
        this.expBarPulse = Math.max(0, this.expBarPulse - dt * 2.2);
        this.skillHintPulse = Math.max(0, this.skillHintPulse - dt * 1.2);
        this.skillSpendFlash = Math.max(0, this.skillSpendFlash - dt * 2.8);
        for (const skillId of Object.keys(this.skillUpgradeShines)) {
            const next = Math.max(0, this.skillUpgradeShines[skillId] - dt * 2.8);
            if (next > 0) {
                this.skillUpgradeShines[skillId] = next;
            } else {
                delete this.skillUpgradeShines[skillId];
            }
        }
    }

    _updateObjectiveState(dt) {
        this.objectiveTimer = Math.max(0, this.objectiveTimer - dt);

        if (this.currentRealmId !== 'frontier') return;

        if (this.hasTalkedToElara && !this.hasReachedCanyons && this._isNearLandmark('canyons', 72)) {
            this.hasReachedCanyons = true;
            this.toast = 'RUST-ROCK CANYONS REACHED';
            this.toastTimer = 2.4;
            this.objectiveTimer = 5;
            this._saveGame();
            this._fireFirstBiomeReached('rgba(255, 154, 112, 0.95)');
        }

        if (this.hasTalkedToElara && !this.hasReachedSaltFlats && this._isNearLandmark('salt', 72)) {
            this.hasReachedSaltFlats = true;
            this.toast = 'SHIMMERING SALT FLATS REACHED';
            this.toastTimer = 2.4;
            this.objectiveTimer = 5;
            this._saveGame();
            this._fireFirstBiomeReached('rgba(220, 240, 255, 0.95)');
        }

        if (this.hasTalkedToElara && !this.hasReachedTropics && this._isNearLandmark('tropics', 76)) {
            this.hasReachedTropics = true;
            this.toast = 'SUNKEN TROPICS REACHED';
            this.toastTimer = 2.4;
            this.objectiveTimer = 5;
            this._saveGame();
            this._fireFirstBiomeReached('rgba(255, 153, 170, 0.95)');
        }
    }

    /** Looksmaxx (Agent 3, R12): celebration for first-time biome
     *  discovery — pulse + sparkles + camera kick + screen flash, so
     *  the player notices they hit a new region. */
    _fireFirstBiomeReached(color) {
        if (!this.player) return;
        this.spawnPickupPulse(this.player.cx, this.player.cy - 6, {
            life: 0.7,
            r0: 8,
            r1: 40,
            color,
            secondary: 'rgba(255, 255, 220, 0.65)',
            thickness: 2.2,
        });
        this._spawnCritFlash(this.player.cx, this.player.cy - 6, {
            life: 0.5,
            color: color.replace(/, 0\.\d+\)/, ', 1)').replace('rgba', 'rgb'),
            scale: 2.4,
            bolts: 8,
        });
        this._spawnParticles(this.player.cx, this.player.cy - 6, {
            count: 20,
            spread: Math.PI * 2,
            minSpeed: 30,
            maxSpeed: 110,
            friction: 0.88,
            gravity: -10,
            life: 1.0,
            colors: [color, 'rgba(255, 255, 230, 0.7)', '#ffffff'],
            size: 1,
            shrink: true,
        });
        this.applyCameraKick(0, -6, 0.4);
        this.levelUpFlash = Math.max(this.levelUpFlash || 0, 0.6);
    }

    _isNearLandmark(id, radius = 64) {
        const landmark = this.world?.getLandmark(id);
        if (!landmark || !this.player) return false;
        const dx = this.player.cx - landmark.x;
        const dy = this.player.cy - landmark.y;
        return dx * dx + dy * dy <= radius * radius;
    }

    _currentQuestFocus() {
        if (!this.hasTalkedToElara && this.elara) {
            return { x: this.elara.cx, y: this.elara.y - 6 };
        }
        if (!this.hasTalkedToElara) {
            return this.world?.getLandmark('portal') || null;
        }
        if (this.bossDefeated?.sandworm && !this.hasBoat) {
            if (this.currentRealmId === 'driftmere' && this.boatman) {
                return { x: this.boatman.cx, y: this.boatman.y - 8 };
            }
            return this.world?.getLandmark('portal') || null;
        }
        if (this.currentRealmId !== 'frontier') {
            if (!this.hasReachedCanyons || !this.hasReachedSaltFlats || !this.hasReachedTropics || !this.hasLevelUpAbility) {
                return this.world?.getLandmark('portal') || null;
            }
            return null;
        }
        if (!this.hasReachedCanyons) return this.world?.getLandmark('canyons') || null;
        if (!this.hasReachedSaltFlats) return this.world?.getLandmark('salt') || null;
        if (!this.hasReachedTropics) return this.world?.getLandmark('tropics') || null;
        if (!this.hasLevelUpAbility) return this.world?.getLandmark('relic') || null;
        const sideQuestNpc = this._getTrackedSideQuestNpc();
        if (sideQuestNpc) return { x: sideQuestNpc.cx, y: sideQuestNpc.y - 10 };
        return null;
    }

    // Looksmaxx (Agent 3, R12): resolve the current objective's target
    // world position so a quest beacon arrow can point at it. Returns
    // { x, y } or null when there's no clear pointable target.
    _currentObjectiveTarget() {
        if (!this.hasTalkedToElara && this.elara) {
            return { x: this.elara.x + this.elara.w / 2, y: this.elara.y + this.elara.h / 2 };
        }
        if (this.bossDefeated?.sandworm && !this.hasBoat) {
            if (this.boatman) {
                return { x: this.boatman.x + this.boatman.w / 2, y: this.boatman.y + this.boatman.h / 2 };
            }
        }
        if (this.currentRealmId !== 'frontier'
            && (!this.hasReachedCanyons || !this.hasReachedSaltFlats || !this.hasReachedTropics || !this.hasLevelUpAbility)) {
            // Point at the Amberwake gate portal (the first portal in driftmere).
            const portal = (this.portals || []).find((p) => p.targetRealmId === 'frontier');
            if (portal) return { x: portal.cx, y: portal.cy };
        }
        if (this.bossState === 'fighting' && this.sandwormBoss) {
            return { x: this.sandwormBoss.cx, y: this.sandwormBoss.cy };
        }
        if (!this.hasLevelUpAbility && this.treasureChest) {
            return { x: this.treasureChest.cx, y: this.treasureChest.cy };
        }
        if (this.pillars && this.pillars.length > 0 && !this._allPillarsDestroyed()) {
            // Point at the nearest non-destroyed pillar.
            const alive = this.pillars.filter((p) => !p.destroyed);
            if (alive.length && this.player) {
                let best = alive[0];
                let bestD = Infinity;
                for (const p of alive) {
                    const d = Math.hypot(p.cx - this.player.cx, p.cy - this.player.cy);
                    if (d < bestD) { bestD = d; best = p; }
                }
                return { x: best.cx, y: best.cy };
            }
        }
        return null;
    }

    _drawObjectiveArrow(ctx) {
        if (!this.player) return;
        const t = this._currentObjectiveTarget();
        if (!t) return;
        // Camera-relative position. If target is on-screen, draw a small
        // floating chevron above it. If off-screen, draw an edge chevron
        // pointing at it from the nearest screen edge.
        const cam = this.camera;
        if (!cam) return;
        const screenX = t.x - cam.x;
        const screenY = t.y - cam.y;
        const onScreen = screenX > 6 && screenX < NATIVE_WIDTH - 6
                      && screenY > 24 && screenY < NATIVE_HEIGHT - 16;
        const pulse = Math.sin(this.gameTime * 5) * 0.5 + 0.5;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        if (onScreen) {
            // On-screen floating chevron — a downward-pointing triangle
            // 14px above the target, bobbing on a sin.
            const bob = Math.sin(this.gameTime * 3) * 1.5;
            const cx = Math.round(screenX);
            const cy = Math.round(screenY - 18 + bob);
            const alpha = 0.7 + pulse * 0.3;
            // Halo behind.
            ctx.fillStyle = `rgba(255, 220, 130, ${0.15 + pulse * 0.10})`;
            ctx.beginPath();
            ctx.arc(cx, cy + 2, 6, 0, Math.PI * 2);
            ctx.fill();
            // Triangle pointing down.
            ctx.fillStyle = `rgba(255, 237, 170, ${alpha})`;
            ctx.beginPath();
            ctx.moveTo(cx, cy + 3);
            ctx.lineTo(cx - 4, cy - 2);
            ctx.lineTo(cx + 4, cy - 2);
            ctx.closePath();
            ctx.fill();
            // Inner white core.
            ctx.fillStyle = `rgba(255, 255, 230, ${alpha * 0.75})`;
            ctx.beginPath();
            ctx.moveTo(cx, cy + 1);
            ctx.lineTo(cx - 2, cy - 1);
            ctx.lineTo(cx + 2, cy - 1);
            ctx.closePath();
            ctx.fill();
        } else {
            // Off-screen — clamp to the screen edge with chevron pointing
            // outward (the direction the player needs to go).
            const cx = NATIVE_WIDTH / 2;
            const cy = NATIVE_HEIGHT / 2;
            const dx = screenX - cx;
            const dy = screenY - cy;
            const angle = Math.atan2(dy, dx);
            const margin = 14;
            // Find ray-rectangle intersection point on edge.
            const halfW = NATIVE_WIDTH / 2 - margin;
            const halfH = NATIVE_HEIGHT / 2 - margin - 24; // HUD margin top
            const scale = Math.min(halfW / Math.max(0.001, Math.abs(dx)), halfH / Math.max(0.001, Math.abs(dy)));
            const edgeX = Math.round(cx + dx * scale);
            const edgeY = Math.round(cy + dy * scale);
            // Backing halo.
            const haloAlpha = 0.18 + pulse * 0.10;
            ctx.fillStyle = `rgba(255, 220, 130, ${haloAlpha})`;
            ctx.beginPath();
            ctx.arc(edgeX, edgeY, 8, 0, Math.PI * 2);
            ctx.fill();
            // Chevron arrow.
            ctx.save();
            ctx.translate(edgeX, edgeY);
            ctx.rotate(angle);
            const arrowAlpha = 0.85 + pulse * 0.15;
            ctx.fillStyle = `rgba(255, 237, 170, ${arrowAlpha})`;
            ctx.beginPath();
            ctx.moveTo(5, 0);
            ctx.lineTo(-3, -4);
            ctx.lineTo(-1, 0);
            ctx.lineTo(-3, 4);
            ctx.closePath();
            ctx.fill();
            // Inner white tip.
            ctx.fillStyle = `rgba(255, 255, 230, ${arrowAlpha * 0.7})`;
            ctx.beginPath();
            ctx.moveTo(4, 0);
            ctx.lineTo(0, -2);
            ctx.lineTo(0, 2);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }
        ctx.restore();
    }

    _currentObjectiveText() {
        if (!this.hasTalkedToElara) {
            return this.currentRealmId === 'driftmere'
                ? 'TALK TO ELARA'
                : 'RETURN TO DRIFTMERE AND FIND ELARA';
        }
        if (this.bossDefeated?.sandworm && !this.hasBoat) {
            return this.currentRealmId === 'driftmere'
                ? 'SPEAK TO THE BOATMAN AT TIDEBREAK CAMP'
                : 'RETURN TO DRIFTMERE AND SPEAK TO THE BOATMAN';
        }
        if (this.currentRealmId !== 'frontier' && (!this.hasReachedCanyons || !this.hasReachedSaltFlats || !this.hasReachedTropics || !this.hasLevelUpAbility)) {
            return 'ENTER THE AMBERWAKE GATE';
        }
        if (this.bossState === 'preparing') return 'THE GROUND SHAKES BENEATH YOUR FEET';
        if (this.bossState === 'fighting') return 'DEFEAT THE SAND WORM';
        if (this.bossState === 'defeated') return 'THE AMBERWAKE IS FREE';
        if (!this.hasLevelUpAbility) return 'EXPLORE THE AREA AND OPEN THE TREASURE CHEST TO UNLOCK LEVELING UP';
        if (this.pillars.length > 0 && !this._allPillarsDestroyed()) {
            const done = this.pillars.length - this._pillarsRemaining();
            return `DESTROY THE MAGICAL PILLARS ${done}/${this.pillars.length}`;
        }
        // Late game. Before this the cascade simply fell through to side
        // quests + 'EXPLORE THE SUNCLEFT FRONTIER' — even while fighting the
        // final boss in Submerged (the unanimous "stale objective" report).
        if (this.bossDefeated?.tidewarden) {
            return this.currentRealmId === 'submerged'
                ? 'THE TIDE RESTS. SEEK THE LIRIEN STELE'
                : 'THE TIDE RESTS. ZEN\'KORAH BREATHES AGAIN';
        }
        if (this.currentRealmId === 'submerged') {
            return (this.tidewardenBoss && this.tidewardenBoss.state !== 'dead')
                ? 'DEFEAT THE TIDEWARDEN'
                : 'DESCEND TO THE WARDEN\'S HALL';
        }
        if (this.currentRealmId === 'frontier' && this.hasLevelUpAbility && this._allPillarsDestroyed()) {
            return 'ENTER THE TIDE GATE IN THE SUNKEN TROPICS';
        }
        if (this.currentRealmId === 'driftmere' && this.hasLevelUpAbility) {
            return 'THE TIDE GATE AWAITS BEYOND THE AMBERWAKE GATE';
        }
        const readyNpc = this._getReadyQuestNpc();
        if (readyNpc) return `SIDE QUEST READY: ${readyNpc.name.toUpperCase()}`;
        const activeNpc = this._getTrackedSideQuestNpc();
        if (activeNpc) {
            const progress = this._npcQuestProgress(activeNpc.effect || {});
            return `${activeNpc.name.toUpperCase()}: ${progress.text}`;
        }
        return 'EXPLORE THE SUNCLEFT FRONTIER';
    }

    _render() {
        const ctx = this.ctx;

        ctx.fillStyle = '#050814';
        ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);

        if (!this.started) {
            // Prevent rendering the game world on the canvas behind the title overlay.
            return;
        }

        // Opening title/focus alpha. Camera endpoints and authored zoom are
        // bounded, so the world itself always fills the frame at peak.
        const _revealAlpha = this._computeOpeningRevealAlpha();

        // Reduced Motion accessibility setting: damp camera shake to 25% of
        // its natural amplitude so the world still pulses with weight but
        // doesn't trigger motion sensitivity. We damp rather than zero out
        // because zero shake reads as "the hit didn't land."
        const motionScale = this.settings.motionSickness ? 0 : (this.settings.reducedMotion ? 0.25 : 1);
        // Noise-based shake (js/screenShake.js): coherent, weighty shake driven by
        // the existing screenShake magnitude + gameTime instead of raw per-frame
        // random jitter. Same accessibility damp (motionScale) as before.
        const _shake = computeShakeOffset(this.screenShake, this.gameTime, motionScale);
        let shakeX = _shake.x;
        let shakeY = _shake.y;

        // Looksmaxx (Agent 3, R12): directional camera kick — separate from
        // jittery shake. Decays exponentially. Triggered via
        // applyCameraKick(dx, dy, strength) on big events (crit, slain,
        // boss-emerge). Reads like the camera was punched in that direction.
        if (this._cameraKick && this._cameraKick.life > 0) {
            const k = this._cameraKick;
            const tt = k.life / k.maxLife;
            const offX = Math.round(k.dx * tt * motionScale);
            const offY = Math.round(k.dy * tt * motionScale);
            shakeX += offX;
            shakeY += offY;
        }

        const inWorldCinematic = !!(this.cinematic && this.cinematic.active);
        const inLandmarkReveal = !!(this.landmarkDiscovery
            && this.gameTime - this.landmarkDiscovery.startedAt < 3.4);
        this.camera.begin(ctx, shakeX, shakeY);
        if (this.deathState) {
            const d = this.deathState;
            const progress = Math.min(1, d.timer / DEATH_FADE_DURATION);
            ctx.filter = `grayscale(${Math.round(progress * 100)}%)`;
        }
        // R11-followup: at scale > 1 (cinematic zoom-out) the visible
        // region is bigger than NATIVE_WIDTH/HEIGHT. Pass scaled dims so
        // tile draw covers the whole view.
        const _viewW = NATIVE_WIDTH * this.camera.scale;
        const _viewH = NATIVE_HEIGHT * this.camera.scale;
        this.world.drawGround(ctx, this.camera.x, this.camera.y, _viewW, _viewH, this.gameTime);
        this.world.drawLandmarks(ctx, this.gameTime);

        // Compose the prop pass as a scene, not a flat atlas. Landmark site
        // dressing lives below wildlife/entities, while the selected focal
        // landmark also guides edge fades and secondary-prop hierarchy in the
        // y-sorted pass. The visible list is shared so both layers make the
        // exact same culling decision.
        const visibleSceneProps = this.world.getVisibleProps(
            this.camera.x, this.camera.y, _viewW, _viewH,
        );
        const sceneLandmark = this._selectSceneLandmark(visibleSceneProps);
        this._drawLandmarkSiteStaging(ctx, visibleSceneProps, sceneLandmark);

        const questFocus = (inWorldCinematic || inLandmarkReveal) ? null : this._currentQuestFocus();
        if (questFocus) {
            this._drawQuestBeacon(ctx, questFocus.x, questFocus.y);
        }

        // Ambient wildlife drifts beneath entities (props/player occlude them).
        if (this.wildlife) this.wildlife.draw(ctx);
        this._drawEntitiesSorted(ctx, visibleSceneProps, sceneLandmark);
        if (!inWorldCinematic && !inLandmarkReveal) this._drawNpcQuestMarkers(ctx);

        if (!inWorldCinematic && !inLandmarkReveal && this.elara && !this.hasTalkedToElara) this._drawElaraMarker(ctx);
        this._drawProjectiles(ctx);
        this._drawItemDrops(ctx);
        if (!inWorldCinematic && !inLandmarkReveal) {
            this._drawChatterBubbles(ctx);
            this._drawNpcActivity(ctx);
        }
        this._drawSwingFx(ctx);
        this._drawParticles(ctx);
        this._drawCritFlashes(ctx);
        this._drawPickupPulses(ctx);
        this._drawLevelUpRings(ctx);
        this._drawXpPopups(ctx);
        this._drawDamageNumbers(ctx);
        this._drawTombstoneRings(ctx);
        this.camera.end(ctx);
        ctx.filter = 'none';

        // Day/night color overlay sits above the world but BELOW the HUD so
        // HUD text stays unmuddied. The HUD has its own dark backings.
        // Attenuate in-world post-FX during the opening overview so the map
        // and title remain legible at the widest zoom. ctx.globalAlpha
        // multiplies the alpha of every subsequent fillStyle/drawImage,
        // including draws inside the function (the inner ctx.save() snapshots
        // the multiplier, so it carries through the function's own save/restore).
        const _postFxMul = 1 - _revealAlpha * 0.35;
        if (this.started && _postFxMul > 0.01) {
            if (_postFxMul < 0.999) {
                ctx.save();
                ctx.globalAlpha = _postFxMul;
                this._drawDayCycleOverlay(ctx);
                this._drawBiomeColorGrade(ctx);
                this._drawAmbientPulse(ctx);
                this._drawVignette(ctx);
                ctx.restore();
            } else {
                this._drawDayCycleOverlay(ctx);
                this._drawBiomeColorGrade(ctx);
                this._drawAmbientPulse(ctx);
                this._drawVignette(ctx);
            }
        }
        if (this.started) this._drawLowHealthVignette(ctx);
        if (this.started) this._drawWeather(ctx);
        // Front-facing blade effects get a final world-space pass after color
        // grading and weather. This preserves Shardfang's cyan identity in
        // warm salt/desert hours while keeping it below every HUD element.
        // UP swings remain behind the hero in Player.draw and never enter
        // this pass.
        if (this.started && this.player?.attackTimer > 0) {
            this.camera.begin(ctx, shakeX, shakeY);
            this.player.drawAttackOverlay?.(ctx);
            this.camera.end(ctx);
        }
        // Looksmaxx (Agent 3, R12): brief red wash when player just took
        // damage. Quickly decays; gated by motionSickness setting at the
        // setter (see justTookDamage handler).
        if (this.started && this._damageScreenFlash > 0) {
            const t = this._damageScreenFlash;
            ctx.save();
            const grad = ctx.createRadialGradient(
                NATIVE_WIDTH / 2, NATIVE_HEIGHT / 2,
                Math.min(NATIVE_WIDTH, NATIVE_HEIGHT) * 0.18,
                NATIVE_WIDTH / 2, NATIVE_HEIGHT / 2,
                Math.max(NATIVE_WIDTH, NATIVE_HEIGHT) * 0.55,
            );
            grad.addColorStop(0, `rgba(255, 60, 60, 0)`);
            grad.addColorStop(1, `rgba(255, 30, 30, ${0.45 * t})`);
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);
            ctx.restore();
        }
        // Ending pages own the entire presentation layer, even if a boss
        // camera cinematic was still active on the frame the Tidewarden
        // died. This must precede the generic cinematic return or page one
        // renders as a blank world shot until that camera sequence releases.
        if (this.endingState) {
            this._hideDialogOverlay();
            this._drawEndingSequence(ctx);
            this._drawFrame(ctx);
            return;
        }
        // Opening title + skip hint sits above the unobscured, bounded world
        // overview. Gated by cinematic id.
        if (this.cinematic && this.cinematic.active && this.cinematic.id === 'opening') {
            this._drawOpeningRevealOverlay(ctx);
        }
        // R11-followup: during ANY cinematic, skip all HUD / interact /
        // dialog / overlay UI so the camera reveal reads clean. The DOM
        // dialog overlay is also hidden via _hideDialogOverlay below.
        const inCinematic = !!(this.cinematic && this.cinematic.active);
        if (inCinematic) {
            this._hideDialogOverlay();
            this._drawFrame(ctx);
            return;
        }
        // Navigation is drawn once by _drawObjectiveArrow in the HUD pass.
        if (this.started) this._drawHUD(ctx);
        if (this.started && this.levelUpFlash > 0) {
            // Reduced motion: drop the bright full-screen flash intensity so
            // the level-up still reads but no longer overwhelms the eye.
            const flashIntensity = this.settings.reducedMotion ? 0.15 : 0.55;
            // Looksmaxx (Agent 3, R12): flash now has a radial bias from
            // center so it reads as 'energy bursting outward' rather than
            // a flat color shift. Center stays bright, edges fade soft.
            const cx = NATIVE_WIDTH / 2;
            const cy = NATIVE_HEIGHT / 2;
            const grad = ctx.createRadialGradient(
                cx, cy, 0,
                cx, cy, Math.max(NATIVE_WIDTH, NATIVE_HEIGHT) * 0.7,
            );
            const aBase = this.levelUpFlash * flashIntensity;
            grad.addColorStop(0, `rgba(255, 248, 200, ${aBase})`);
            grad.addColorStop(0.6, `rgba(255, 244, 184, ${aBase * 0.55})`);
            grad.addColorStop(1, `rgba(255, 220, 130, ${aBase * 0.2})`);
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);
        }
        if (this.started && this.levelUpAnim) this._drawLevelUpBanner(ctx);
        const nearbyNpc = this._getNearbyNpc();
        if (this.started && !this.dialog && !this.rewardPopup && !this.worldMapOpen && !this.deathState) {
            if (this._playerNearElara()) {
                this._drawInteractPrompt(ctx, 'E: TALK TO ELARA');
            } else if (this._playerNearTombstone()) {
                this._drawInteractPrompt(ctx, 'E: SAVE, RESTORE HP');
            } else if (this._playerNearBoatman()) {
                const label = this.bossDefeated.sandworm
                    ? 'E: TALK TO BOATMAN'
                    : 'E: TALK, DEFEAT SANDWORM FIRST';
                this._drawInteractPrompt(ctx, label);
            } else if (nearbyNpc) {
                this._drawInteractPrompt(ctx, this._npcInteractLabel(nearbyNpc));
            } else if (this.ridingBoat) {
                this._drawInteractPrompt(ctx, 'E: STEP ASHORE');
            } else if (this._playerNearBoat()) {
                this._drawInteractPrompt(ctx, 'E: BOARD ROWBOAT');
            }
        }
        if (
            this.started &&
            !this.dialog &&
            !this.rewardPopup &&
            !this.worldMapOpen &&
            !this.deathState &&
            !this._playerNearElara() &&
            !this._playerNearTombstone() &&
            !nearbyNpc &&
            this._playerNearTreasureChest() &&
            !this.hasLevelUpAbility
        ) {
            this._drawInteractPrompt(ctx, this.treasureChest?.prompt || 'E: OPEN TREASURE');
        }

        // Round 5 — weapon chest prompt. Suppressed when the relic-chest
        // prompt is showing so the two never stack.
        if (
            this.started &&
            !this.dialog &&
            !this.rewardPopup &&
            !this.worldMapOpen &&
            !this.deathState &&
            !this._playerNearElara() &&
            !this._playerNearTombstone() &&
            !nearbyNpc &&
            !(this._playerNearTreasureChest() && !this.hasLevelUpAbility)
        ) {
            const wChest = this._nearbyWeaponChest();
            if (wChest) this._drawInteractPrompt(ctx, wChest.prompt || 'E: TAKE WEAPON');
        }

        if (
            this.started &&
            !this.dialog &&
            !this.rewardPopup &&
            !this.worldMapOpen &&
            !this.deathState &&
            !this._playerNearElara() &&
            !this._playerNearTombstone() &&
            !nearbyNpc &&
            !this._playerNearTreasureChest() &&
            !this._nearbyWeaponChest()
        ) {
            const shrine = this._getNearbyShrine();
            const nearFont = this._getNearbyAetherFont();
            if (shrine) {
                const label = shrine.ready ? shrine.prompt : `${shrine.label}, ${Math.ceil(shrine.cooldown)}S`;
                this._drawInteractPrompt(ctx, label);
            } else if (nearFont) {
                const label = nearFont.ready
                    ? nearFont.prompt
                    : `AETHER FONT, ${Math.ceil(nearFont.cooldown)}S`;
                this._drawInteractPrompt(ctx, label);
            } else {
                const altar = this._getNearbyMnemoforge();
                if (altar) {
                    const label = altar.used ? 'E: RE-TEMPER, COSTS A FIFTH OF NEXT XP' : altar.prompt;
                    this._drawInteractPrompt(ctx, label);
                } else {
                    const stone = this._getNearbyLoreStone();
                    if (stone) this._drawInteractPrompt(ctx, stone.read ? 'E: RE-READ MARKER' : stone.prompt);
                }
            }
        }
        if (
            this.started &&
            !this.dialog &&
            !this.rewardPopup &&
            !this.worldMapOpen &&
            !this.deathState &&
            !this._playerNearElara() &&
            !this._playerNearTombstone() &&
            !nearbyNpc &&
            !this._playerNearTreasureChest()
        ) {
            const portal = this._getNearbyPortal();
            if (portal) {
                this._drawInteractPrompt(ctx, portal.prompt);
                // Also float a smaller "E: ENTER" banner directly above the
                // portal so the player sees the prompt connect to the gate
                // they're standing in front of -- the bottom-of-screen prompt
                // alone wasn't drawing the eye for first-time players.
                // Source: P0-4 from 2026-04-26 playtest meta-analysis.
                this._drawPortalProximityBadge(ctx, portal);
            }
        }
        if (this.dialog && !this.rewardPopup) {
            this._drawDialog(ctx);
        } else {
            this._hideDialogOverlay();
        }
        if (this.rewardPopup) this._drawRewardPopup(ctx);
        if (this.worldMapOpen) this._drawWorldMap(ctx);
        if (this.constellationOpen) this._drawConstellation(ctx);
        if (this.skillTreeOpen) this._drawSkillTree(ctx);
        if (this.inventoryOpen) this._drawInventory(ctx);
        if (this.deathState) this._drawDeathScreen(ctx);
        // PAUSED indicator on the canvas itself, drawn behind the DOM
        // pause-overlay (which sits at z-index 6 and dims the page).
        // Without this, the canvas just freezes silently and players think
        // the game has hung. Source: P0-1 from 2026-04-26 playtest meta.
        if (this.paused && this.started) this._drawPausedIndicator(ctx);
        // R11 cinematic-redo: save-confirm flash. Drawn ABOVE HUD, BELOW
        // realm fade so the flash is hidden behind the fade if both fire
        // at the same time (a tombstone save + immediate portal entry).
        if (this.saveFlashTimer > 0 && !this.inventoryOpen) this._drawSaveFlash(ctx);
        // R11 cinematic-redo: realm transition fade. Drawn ABOVE
        // everything so the swap is hidden behind full black at peak.
        if (this.realmFade) this._drawRealmFade(ctx);
        this._drawFrame(ctx);
    }

    // R11 cinematic-redo: save-confirm flash. Tiny icon + label in the
    // top-right HUD corner that fades out over ~1.5s. Tells the player a
    // save actually landed instead of forcing them to guess. The icon
    // comes from Codex's save_flash_icon_strip (16×16, 2 frames — the
    // first is the active flash, the second is unused here).
    _drawSaveFlash(ctx) {
        if (this.saveFlashTimer <= 0) return;
        // The opening already has location and movement teaching beats. A
        // background autosave must not become a fourth simultaneous UI layer.
        if (this.gameTime < 10) return;
        const t = this.saveFlashTimer; // 1.0 → 0
        // Pop in fast, decay slow. Peak alpha 1 at t=0.625 and above.
        const alpha = Math.min(1, t * 1.6);
        const strip = this.assets?.saveFlashIconStrip;
        const font = this.assets?.pixelFont;
        // Bottom-right corner — clear of the HUD info panels (top) and
        // the interact prompt (bottom-center) and the SPACE SKIP hint
        // (bottom-left). Total flash width ~36 px (icon + "SAVED" text).
        const label = 'SAVED';
        const labelW = font ? font.measure(label, 1) : 30;
        const totalW = 16 + 2 + labelW; // icon + gap + text
        const x = NATIVE_WIDTH - totalW - 4;
        // The bottom strip is contested (directive banner, boss bars, the
        // nearby-enemy panel) — playtest screenshots showed SAVED printed on
        // top of all three. Yield upward past whatever drew there this frame.
        let y = NATIVE_HEIGHT - 14;
        const bossBarVisible = (this.bossState === 'fighting' && this.sandwormBoss)
            || (this.tidewardenBoss && this.tidewardenBoss.state !== 'dead');
        if (bossBarVisible) y = Math.min(y, NATIVE_HEIGHT - 22 - 12 - 14);
        if (this._directiveBannerTopY != null) y = Math.min(y, this._directiveBannerTopY - 14);
        if (this._nearbyPanelTopY != null) y = Math.min(y, this._nearbyPanelTopY - 14);
        y = Math.max(110, y);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (strip && typeof strip.drawFrame === 'function') {
            // SpriteSheet.drawFrame(ctx, col, row, x, y, options). The
            // save_flash_icon_strip is 2×1 frames; col 0 is the active
            // flash (col 1 is the resting state we don't need here).
            try { strip.drawFrame(ctx, 0, 0, x, y - 1); } catch (_) { /* defensive */ }
        } else {
            // Fallback: a tiny gold pixel block if the strip didn't load.
            // Lighthouse: never silently drop a feedback cue.
            ctx.fillStyle = '#ffe9a8';
            ctx.fillRect(x + 6, y + 5, 4, 4);
        }
        if (font) {
            font.draw(ctx, label, x + 18, y + 3, { color: '#ffe9a8', scale: 1 });
        }
        ctx.restore();
    }

    _drawPausedIndicator(ctx) {
        // The DOM Tideworn menu owns pause hierarchy and progress copy. Keep
        // the frozen world legible beneath it; the former giant PAUSED label,
        // lore line and run-stat line ghosted through the panel as three more
        // competing text layers.
        ctx.fillStyle = 'rgba(4, 7, 16, 0.14)';
        ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);
    }

    _landmarkSceneProfile(prop) {
        if (!prop) return null;
        const authored = LANDMARK_SCENE_PROFILES[prop.key];
        if (authored) return authored;
        if (!prop.discovery) return null;
        return {
            site: prop.aquatic ? 'water' : 'sanctuary',
            footprintScale: 1.18,
            focusY: 0.46,
        };
    }

    _selectSceneLandmark(visibleProps) {
        const candidates = (visibleProps || []).filter((prop) => {
            const profile = this._landmarkSceneProfile(prop);
            return !!profile && profile.focal !== false;
        });
        if (!candidates.length) return null;
        const viewCx = this.camera.x + (NATIVE_WIDTH * this.camera.scale) / 2;
        const viewCy = this.camera.y + (NATIVE_HEIGHT * this.camera.scale) / 2;
        const opening = this.cinematic?.active && this.cinematic.id === 'opening';
        let best = null;
        let bestScore = Number.POSITIVE_INFINITY;
        for (const prop of candidates) {
            const profile = this._landmarkSceneProfile(prop);
            const subjectY = prop.baseY - prop.h * (profile?.focusY ?? 0.46);
            const cameraDist = Math.hypot(prop.baseX - viewCx, subjectY - viewCy);
            const playerDist = this.player
                ? Math.hypot(prop.baseX - this.player.cx, prop.baseY - this.player.cy)
                : cameraDist;
            // Cinematics are composed around the lens; normal play is composed
            // around the hero, with a small camera-centre tie-breaker.
            const score = opening ? cameraDist : playerDist * 0.78 + cameraDist * 0.22;
            if (score < bestScore) {
                best = prop;
                bestScore = score;
            }
        }
        // Do not manufacture a focal attraction in ordinary traversal when
        // the player is only seeing the distant edge of a landmark screen.
        if (!opening && best && this.player) {
            const dx = best.baseX - this.player.cx;
            const dy = best.baseY - this.player.cy;
            if (dx * dx + dy * dy > 190 * 190) return null;
        }
        return best;
    }

    _propPresentation(prop, focalProp, camX, camY, viewW, viewH) {
        const left = Math.max(prop.x, camX);
        const top = Math.max(prop.y, camY);
        const right = Math.min(prop.x + prop.w, camX + viewW);
        const bottom = Math.min(prop.y + prop.h, camY + viewH);
        const visibleArea = Math.max(0, right - left) * Math.max(0, bottom - top);
        const fullArea = Math.max(1, prop.w * prop.h);
        const visibleRatio = Math.max(0, Math.min(1, visibleArea / fullArea));
        const footprintW = Math.max(4, prop.colliderW || prop.footprintW || Math.round(prop.w * 0.2));
        const footprintH = Math.max(3, prop.colliderH || prop.footprintH || Math.round(prop.h * 0.1));
        const footprintVisible = prop.baseX + footprintW / 2 >= camX
            && prop.baseX - footprintW / 2 <= camX + viewW
            && prop.baseY >= camY
            && prop.baseY - footprintH <= camY + viewH;
        const authoredSceneProp = typeof this._landmarkSceneProfile === 'function'
            ? !!this._landmarkSceneProfile(prop)
            : !!prop.discovery;
        // Smoothly attenuate cropped art instead of letting a one-pixel sliver
        // of an unrelated monument become an accidental foreground subject.
        const edgeT = Math.max(0, Math.min(1, (visibleRatio - 0.10) / 0.80));
        const edgeSmooth = edgeT * edgeT * (3 - 2 * edgeT);
        let alpha = visibleRatio >= 0.90 ? 1 : 0.26 + edgeSmooth * 0.74;

        let hierarchy = 'support';
        if (focalProp && prop === focalProp) {
            hierarchy = 'focus';
        } else if (prop.discovery) {
            hierarchy = 'secondary-landmark';
            if (focalProp) {
                const separation = Math.hypot(
                    prop.baseX - focalProp.baseX,
                    prop.baseY - focalProp.baseY,
                );
                if (separation > 68) alpha *= 0.56;
            }
        } else if (focalProp) {
            const separation = Math.hypot(
                prop.baseX - focalProp.baseX,
                prop.baseY - focalProp.baseY,
            );
            // Low-priority scatter beyond the active place recedes slightly;
            // close supports still belong to the landmark vignette.
            if (separation > 142 && prop.w * prop.h < 5200) alpha *= 0.82;

            // A support silhouette may frame the focal place, but cannot sit
            // at full strength directly across its hero art. Preserve the
            // foreground read at half tone; the existing player/enemy fade is
            // applied later if an actor is also underneath it.
            const overlapLeft = Math.max(prop.x, focalProp.x);
            const overlapTop = Math.max(prop.y, focalProp.y);
            const overlapRight = Math.min(prop.x + prop.w, focalProp.x + focalProp.w);
            const overlapBottom = Math.min(prop.y + prop.h, focalProp.y + focalProp.h);
            const overlapArea = Math.max(0, overlapRight - overlapLeft)
                * Math.max(0, overlapBottom - overlapTop);
            const smallerArea = Math.max(1, Math.min(prop.w * prop.h, focalProp.w * focalProp.h));
            if (overlapArea / smallerArea > 0.08 && prop.sortY >= focalProp.sortY - 3) {
                alpha *= 0.80;
                hierarchy = 'landmark-frame';
            }
        }

        // A solid collision must always keep a readable visual explanation.
        // Nonblocking decorative edge slivers may fully disappear.
        if (authoredSceneProp && !footprintVisible && visibleRatio < 0.80) alpha = 0;
        else if (prop.blocking && footprintVisible) alpha = Math.max(visibleRatio > 0.04 ? 0.46 : 0, alpha);
        else if (!footprintVisible && visibleRatio < 0.12) alpha = 0;
        else if (!footprintVisible && visibleRatio < 0.34) alpha *= 0.30;
        else if (visibleRatio < 0.075) alpha = 0;

        return {
            alpha: Math.max(0, Math.min(1, alpha)),
            visibleRatio,
            footprintVisible,
            hierarchy,
        };
    }

    _landmarkGroundingMetrics(prop, profile = this._landmarkSceneProfile(prop)) {
        if (!prop || !profile) return null;
        const colliderW = Math.max(
            4,
            Math.round(prop.colliderW || prop.footprintW || prop.w * 0.20),
        );
        const colliderH = Math.max(
            3,
            Math.round(prop.colliderH || prop.footprintH || prop.h * 0.10),
        );
        const authoredFootprintW = Math.max(colliderW, Math.round(prop.footprintW || colliderW));
        const authoredFootprintH = Math.max(colliderH, Math.round(prop.footprintH || colliderH));
        const foundationW = Math.min(128, Math.max(
            colliderW + 8,
            Math.round(Math.max(authoredFootprintW, prop.w * 0.54) * profile.footprintScale),
        ));
        const foundationH = Math.min(22, Math.max(
            colliderH + 3,
            Math.round(Math.max(authoredFootprintH, prop.h * 0.10) * 0.92),
        ));
        const contactW = Math.max(
            colliderW + 4,
            Math.min(foundationW - 6, Math.round(Math.max(colliderW, prop.w * 0.34))),
        );
        const contactH = Math.max(3, Math.min(7, colliderH));
        return {
            colliderW,
            colliderH,
            foundationW,
            foundationH,
            contactW,
            contactH,
            collisionHonest: foundationW >= colliderW + 4 && foundationH >= colliderH + 2,
        };
    }

    _landmarkSitePalette(prop) {
        const biome = this.world?.getBiomeInfoAtWorld?.(prop.baseX, prop.baseY);
        return LANDMARK_SITE_PALETTES[biome?.key] || LANDMARK_SITE_PALETTES.driftmere;
    }

    _drawSteppedGroundOval(ctx, cx, baseY, width, height, color, alpha, inset = 0.28) {
        const safeHeight = Math.max(1, Math.round(height));
        for (let row = 0; row < safeHeight; row++) {
            const normalized = Math.abs((row + 0.5) / safeHeight - 0.5) * 2;
            const rowW = Math.max(4, Math.round(width * (1 - normalized * inset)));
            ctx.globalAlpha = alpha * (0.76 + (1 - normalized) * 0.24);
            ctx.fillStyle = color;
            ctx.fillRect(
                Math.round(cx - rowW / 2),
                Math.round(baseY - safeHeight + row),
                rowW,
                1,
            );
        }
    }

    _drawLandmarkContact(ctx, prop, presentation, phase = 'under') {
        const profile = this._landmarkSceneProfile(prop);
        const grounding = this._landmarkGroundingMetrics(prop, profile);
        if (!profile || !grounding || presentation?.alpha <= 0.01) return;
        const palette = this._landmarkSitePalette(prop);
        const cx = Math.round(prop.baseX);
        const baseY = Math.round(prop.baseY + 1);
        const alpha = (presentation?.alpha ?? 1) * (prop.alpha ?? 1);
        const aquatic = profile.site === 'water' || !!prop.aquatic;

        ctx.save();
        if (phase === 'under') {
            // The contact mark is driven by the real collider, not the image
            // rectangle.  A player therefore never meets an invisible wall
            // outside the dark, visibly load-bearing base.
            this._drawSteppedGroundOval(
                ctx,
                cx,
                baseY + 1,
                grounding.contactW,
                aquatic ? 3 : grounding.contactH,
                palette.dark,
                alpha * (aquatic ? 0.34 : 0.56),
                0.62,
            );
        } else {
            // A broken foreground lip overlaps the final art row.  This tiny
            // occlusion is what makes roots, plinths, ruins, and machinery
            // emerge from the terrain instead of ending as pasted cut-outs.
            const half = Math.floor(grounding.contactW / 2);
            const gap = Math.max(3, Math.floor(grounding.colliderW * 0.12));
            ctx.globalAlpha = alpha * (aquatic ? 0.62 : 0.76);
            ctx.fillStyle = aquatic ? palette.accent : palette.dark;
            ctx.fillRect(cx - half, baseY - 1, Math.max(3, half - gap), 1);
            ctx.fillRect(cx + gap, baseY - 1, Math.max(3, half - gap), 1);
            ctx.globalAlpha = alpha * 0.48;
            ctx.fillStyle = aquatic ? palette.light : palette.mid;
            ctx.fillRect(cx - Math.floor(half * 0.72), baseY - 2, Math.max(3, Math.floor(half * 0.42)), 1);
        }
        ctx.restore();
    }

    _drawLandmarkSiteStaging(ctx, visibleProps, focalProp) {
        if (!visibleProps?.length) return;
        const camX = this.camera.x;
        const camY = this.camera.y;
        const viewW = NATIVE_WIDTH * this.camera.scale;
        const viewH = NATIVE_HEIGHT * this.camera.scale;
        for (const prop of visibleProps) {
            const profile = this._landmarkSceneProfile(prop);
            if (!profile) continue;
            const presentation = this._propPresentation(prop, focalProp, camX, camY, viewW, viewH);
            if (presentation.alpha <= 0.05 || presentation.visibleRatio < 0.12) continue;

            const palette = this._landmarkSitePalette(prop);
            const grounding = this._landmarkGroundingMetrics(prop, profile);
            const width = grounding.foundationW;
            const height = grounding.foundationH;
            const cx = Math.round(prop.baseX);
            const baseY = Math.round(prop.baseY + 1);
            const focusStrength = prop === focalProp ? 1 : 0.64;
            const stageAlpha = presentation.alpha * focusStrength;
            let seed = 2166136261;
            for (const char of String(prop.key || 'landmark')) {
                seed ^= char.charCodeAt(0);
                seed = Math.imul(seed, 16777619) >>> 0;
            }

            ctx.save();
            // A restrained, pixel-stepped pool lets an emissive landmark
            // colour the ground immediately around its source.  It is local
            // (never a screen-space bloom), stays under actors, and retains
            // the hard world pixel grid.
            if (prop.glow) {
                for (let ring = 3; ring >= 1; ring--) {
                    const ringW = Math.round(width * (0.62 + ring * 0.11));
                    const ringH = Math.max(3, Math.round(height * (0.62 + ring * 0.12)));
                    this._drawSteppedGroundOval(
                        ctx,
                        cx - Math.round(width * 0.05),
                        baseY,
                        ringW,
                        ringH,
                        palette.accent,
                        stageAlpha * (0.025 + (4 - ring) * 0.018),
                        0.58,
                    );
                }
            }

            if (profile.site === 'water' || prop.aquatic) {
                // Broken, asymmetric water lines read as displacement around a
                // submerged footprint; full ellipses looked like UI target rings.
                this._drawSteppedGroundOval(
                    ctx, cx, baseY + 1, width, Math.max(4, height - 2),
                    palette.dark, stageAlpha * 0.22, 0.68,
                );
                for (let row = 0; row < 4; row++) {
                    const rippleW = Math.max(13, width - row * 12);
                    const y = baseY + row * 3;
                    ctx.fillStyle = row === 0 ? palette.dark : palette.accent;
                    ctx.globalAlpha = stageAlpha * (row === 0 ? 0.48 : 0.26 - row * 0.035);
                    ctx.fillRect(cx - Math.floor(rippleW / 2), y, Math.floor(rippleW * 0.34), 1);
                    ctx.fillRect(cx + Math.floor(rippleW * 0.09), y, Math.floor(rippleW * 0.29), 1);
                    if (row === 1) ctx.fillRect(cx - 2, y + 1, 4, 1);
                }
                ctx.restore();
                continue;
            }

            // A shallow stepped footprint shares the local biome palette and
            // sits below all actors. Its tapered rows avoid the square-card
            // bases that made generated sprites feel pasted onto the terrain.
            this._drawSteppedGroundOval(
                ctx, cx, baseY + 1, width, height, palette.dark,
                stageAlpha * 0.30, 0.68,
            );
            this._drawSteppedGroundOval(
                ctx, cx - 1, baseY - 1, Math.max(10, width - 8), Math.max(3, height - 4),
                palette.mid, stageAlpha * 0.30, 0.56,
            );

            // North-west light direction: the near/top-left foundation rim is
            // always light, while the south-east edge stays ink-dark.  This
            // gives generated art and native terrain one shared light source.
            ctx.globalAlpha = stageAlpha * 0.52;
            ctx.fillStyle = palette.light;
            ctx.fillRect(cx - Math.round(width * 0.34), baseY - height + 1, Math.max(6, Math.round(width * 0.38)), 1);
            ctx.fillRect(cx - Math.round(width * 0.43), baseY - height + 3, 1, Math.max(2, Math.round(height * 0.34)));
            ctx.globalAlpha = stageAlpha * 0.54;
            ctx.fillStyle = palette.dark;
            ctx.fillRect(cx + Math.round(width * 0.08), baseY, Math.max(7, Math.round(width * 0.32)), 1);

            // Sparse, deterministic material seams break the base into native
            // terrain-sized clusters without bringing painterly noise back.
            for (let i = 0; i < 6; i++) {
                const hash = (seed + Math.imul(i + 1, 2654435761)) >>> 0;
                const x = cx - Math.round(width * 0.36) + (hash % Math.max(8, Math.round(width * 0.72)));
                const y = baseY - 3 - ((hash >>> 8) % Math.max(2, height - 5));
                ctx.globalAlpha = stageAlpha * (i < 2 ? 0.42 : 0.30);
                ctx.fillStyle = i < 2 ? palette.light : palette.dark;
                ctx.fillRect(x, y, 2 + ((hash >>> 16) & 1), 1);
            }

            // Site-specific low silhouettes turn a prop into a place without
            // introducing new blockers or hiding the approach lane.
            ctx.globalAlpha = stageAlpha * 0.58;
            if (profile.site === 'threshold') {
                ctx.fillStyle = palette.light;
                for (const side of [-1, 1]) {
                    const x = cx + side * Math.round(width * 0.42);
                    ctx.fillRect(x - 2, baseY - 3, 5, 2);
                    ctx.fillRect(x - 1, baseY - 5, 3, 2);
                    ctx.fillStyle = palette.dark;
                    ctx.fillRect(x + side * 4, baseY - 1, 3, 1);
                    ctx.fillStyle = palette.light;
                }
            } else if (profile.site === 'grove') {
                for (let i = 0; i < 6; i++) {
                    const side = i % 2 ? 1 : -1;
                    const x = cx + side * (Math.round(width * 0.32) + (i % 3) * 4);
                    const y = baseY - 2 - (i % 3);
                    ctx.fillStyle = i % 3 === 0 ? palette.accent : palette.light;
                    ctx.fillRect(x, y, 1, 3);
                    ctx.fillRect(x + side, y + 1, 1, 2);
                }
            } else if (profile.site === 'hearth') {
                ctx.fillStyle = palette.dark;
                ctx.fillRect(cx - Math.round(width * 0.34), baseY - 4, Math.round(width * 0.20), 2);
                ctx.fillRect(cx + Math.round(width * 0.15), baseY - 3, Math.round(width * 0.17), 2);
                ctx.fillStyle = '#c66a2b';
                ctx.fillRect(cx - 1, baseY - 5, 2, 1);
            } else if (profile.site === 'ruin') {
                // Broken masonry shares the same NW-lit, SE-inked treatment as
                // the foundation and visually continues large ruin colliders.
                for (const side of [-1, 1]) {
                    const x = cx + side * Math.round(width * 0.39);
                    ctx.fillStyle = palette.dark;
                    ctx.fillRect(x - 4, baseY - 4, 8, 3);
                    ctx.fillStyle = palette.light;
                    ctx.fillRect(x - 3, baseY - 4, 4, 1);
                    ctx.fillStyle = palette.mid;
                    ctx.fillRect(x + side * 3, baseY - 6, 3, 2);
                }
            } else {
                // Broken cardinal/circuit ticks are a recurring Zendoria
                // signature. They imply a larger sacred footprint while the
                // open arcs keep the landmark accessible and uncluttered.
                const rx = Math.round(width * 0.48);
                const ry = Math.max(4, Math.round(height * 0.58));
                ctx.fillStyle = profile.site === 'orrery' ? palette.accent : palette.light;
                ctx.fillRect(cx - rx, baseY - ry, 7, 1);
                ctx.fillRect(cx + rx - 6, baseY - ry, 7, 1);
                ctx.fillRect(cx - Math.round(rx * 0.62), baseY + 1, 5, 1);
                ctx.fillRect(cx + Math.round(rx * 0.62) - 4, baseY + 1, 5, 1);
                ctx.fillRect(cx - 1, baseY - height - 2, 3, 1);
            }
            ctx.restore();
        }
    }

    _drawEntitiesSorted(ctx, visibleProps = null, focalProp = null) {
        const camX = this.camera.x;
        const camY = this.camera.y;
        // R11-followup: scale view to honor cinematic zoom-out so props
        // that fall outside the native viewport (but inside the zoomed
        // view) still draw during the world reveal.
        const viewW = NATIVE_WIDTH * this.camera.scale;
        const viewH = NATIVE_HEIGHT * this.camera.scale;

        const drawables = [];

        const props = visibleProps || this.world.getVisibleProps(camX, camY, viewW, viewH);
        const presentationStats = [];
        for (const prop of props) {
            // Tall foreground foliage/architecture may legitimately sort in
            // front of the player, but it must never erase the avatar. Fade
            // only the overlapping foreground silhouette; distant props keep
            // full opacity and depth sorting still works normally.
            const hidesPlayer = prop.w >= 28 && prop.h >= 34
                && prop.baseY >= this.player.cy - 2
                && prop.baseY - this.player.cy <= 30
                && this.player.cx >= prop.x + 3
                && this.player.cx <= prop.x + prop.w - 3
                && this.player.cy >= prop.y + 4;
            const hidesNearbyEnemy = !hidesPlayer && prop.w >= 28 && prop.h >= 34
                && this.enemies.some((enemy) => {
                    if (!enemy.isAlive?.()) return false;
                    const pdx = enemy.cx - this.player.cx;
                    const pdy = enemy.cy - this.player.cy;
                    if (pdx * pdx + pdy * pdy > 104 * 104) return false;
                    const enemySortY = enemy.y + enemy.h;
                    return prop.sortY >= enemySortY - 2
                        && prop.sortY - enemySortY <= 30
                        && enemy.cx >= prop.x + 3
                        && enemy.cx <= prop.x + prop.w - 3
                        && enemy.cy >= prop.y + 4;
                });
            const presentation = this._propPresentation(prop, focalProp, camX, camY, viewW, viewH);
            const grounding = this._landmarkGroundingMetrics(prop);
            presentationStats.push({
                key: prop.key,
                alpha: presentation.alpha,
                visibleRatio: presentation.visibleRatio,
                footprintVisible: presentation.footprintVisible,
                hierarchy: presentation.hierarchy,
                blocking: !!prop.blocking,
                grounded: grounding?.collisionHonest
                    || !!prop.aquatic
                    || (prop.footprintW || 0) > 0,
                foundationW: grounding?.foundationW || 0,
                foundationH: grounding?.foundationH || 0,
                colliderW: grounding?.colliderW || prop.colliderW || 0,
                colliderH: grounding?.colliderH || prop.colliderH || 0,
                collisionHonest: grounding?.collisionHonest ?? !prop.blocking,
            });
            if (presentation.alpha <= 0.01) continue;
            const actorOcclusionAlpha = hidesPlayer ? 0.38 : (hidesNearbyEnemy ? 0.48 : 1);
            const propDrawAlpha = presentation.alpha * actorOcclusionAlpha;
            drawables.push({
                // A support that geometrically crosses the focal landmark is
                // treated as its background frame. This preserves an opaque,
                // honest collider and clean pixel edges without letting a
                // random palm/trunk erase the authored hero silhouette.
                sortY: presentation.hierarchy === 'landmark-frame' && focalProp
                    ? Math.min(prop.sortY, focalProp.sortY - 1)
                    : prop.sortY,
                draw: () => {
                    this._drawLandmarkContact(ctx, prop, { ...presentation, alpha: propDrawAlpha }, 'under');
                    this.world.drawProp(ctx, prop, { alphaMultiplier: propDrawAlpha });
                    this._drawLandmarkContact(ctx, prop, { ...presentation, alpha: propDrawAlpha }, 'over');
                },
            });
        }
        // Exposed only as deterministic visual-QA telemetry; gameplay never
        // reads it. The regression harness uses this to guard invisible solid
        // blockers and full-strength clipped sprites.
        this._lastPropPresentationStats = presentationStats;

        for (const structure of this.world.getVisibleStructures(camX, camY, viewW, viewH)) {
            drawables.push({
                sortY: structure.sortY,
                draw: () => this.world.drawStructure(ctx, structure, this.gameTime),
            });
        }

        for (const enemy of this.enemies) {
            if (enemy.state === 'dead') continue;
            drawables.push({
                sortY: enemy.y + enemy.h,
                draw: () => enemy.draw(ctx),
            });
        }

        if (this.elara) {
            drawables.push({
                sortY: this.elara.y + this.elara.h,
                draw: () => this.elara.draw(ctx, this.gameTime),
            });
        }

        if (this.boatman) {
            drawables.push({
                sortY: this.boatman.sortY,
                draw: () => this.boatman.draw(ctx),
            });
        }

        for (const npc of (this.npcs || [])) {
            drawables.push({
                sortY: npc.sortY,
                draw: () => {
                    // Torch halo first so it sits behind the NPC sprite on
                    // the ground. drawTorchHalo is a no-op for non-torch NPCs.
                    if (typeof npc.drawTorchHalo === 'function') {
                        npc.drawTorchHalo(ctx, this._currentDayPalette().nightFactor);
                    }
                    npc.draw(ctx);
                },
            });
        }

        if (this.boat) {
            drawables.push({
                sortY: this.boat.sortY,
                draw: () => this.boat.draw(ctx),
            });
        }

        if (this.tombstone) {
            drawables.push({
                sortY: this.tombstone.sortY,
                draw: () => this.tombstone.draw(ctx),
            });
        }

        if (this.treasureChest) {
            drawables.push({
                sortY: this.treasureChest.sortY,
                draw: () => this.treasureChest.draw(ctx),
            });
        }

        for (const chest of (this.weaponChests || [])) {
            drawables.push({ sortY: chest.sortY, draw: () => chest.draw(ctx) });
        }

        for (const pillar of this.pillars) {
            drawables.push({
                sortY: pillar.sortY,
                draw: () => pillar.draw(ctx),
            });
        }

        // Round 8 — Pit Turn 4. Shroud-hidden stones only render during
        // shroud hour. Other read stones gain a faint night-glow drawn
        // beneath the stone itself so the world reads as the constellation
        // made physical.
        const isShroud = this._isShroudHour();
        const nightFactor = this._currentDayPalette().nightFactor;
        for (const stone of this.loreStones) {
            if (stone.shroudHidden && !isShroud) continue;
            // Round 8 — Lighthouse Turn 5. Don't draw gated stones until
            // their prerequisite is read.
            if (stone.requiresStoneRead) {
                const prereq = this.loreStones.find((p) => p.id === stone.requiresStoneRead);
                if (!prereq || !prereq.read) continue;
            }
            const wantsGlow = stone.read && nightFactor > 0.15;
            drawables.push({
                sortY: stone.sortY,
                draw: () => {
                    if (wantsGlow) this._drawNightStoneGlow(ctx, stone, nightFactor);
                    stone.draw(ctx);
                },
            });
        }
        // Round 8 — Lighthouse listening tiles. Draw flat on the floor;
        // sort just above the floor so the player sprite still y-sorts
        // over them when standing.
        for (const tile of this.listeningTiles) {
            const playerNearby = this._isPlayerNearListeningTile(tile, 28);
            const playerOnTile = this._isPlayerNearListeningTile(tile, 12);
            drawables.push({
                sortY: tile.sortY - 6,
                draw: () => tile.draw(ctx, playerNearby, playerOnTile),
            });
        }
        // Round 8 — Tidewarden recognition telegraphs. Draw at the player's
        // feet sortY so they sit just under the player sprite. Soft cyan
        // halo, brief life. Only present when game.tidewardenEcho is true.
        for (const tel of (this.tidewardenTelegraphs || [])) {
            drawables.push({
                sortY: tel.y - 2,
                draw: () => this._drawRecognitionTelegraph(ctx, tel),
            });
        }
        for (const shrine of this.shrines) {
            drawables.push({ sortY: shrine.sortY, draw: () => shrine.draw(ctx) });
        }
        for (const font of (this.aetherFonts || [])) {
            drawables.push({ sortY: font.sortY, draw: () => font.draw(ctx) });
        }
        for (const altar of (this.mnemoforges || [])) {
            drawables.push({ sortY: altar.sortY, draw: () => altar.draw(ctx) });
        }
        for (const shard of (this.boneglassShards || [])) {
            drawables.push({ sortY: shard.y, draw: () => this._drawBoneglassShard(ctx, shard) });
        }
        for (const crystal of this.crystals) {
            drawables.push({ sortY: crystal.sortY, draw: () => crystal.draw(ctx, nightFactor) });
        }

        for (const portal of this.portals) {
            drawables.push({
                sortY: portal.sortY,
                draw: () => portal.draw(ctx),
            });
        }

        if (!this.ridingBoat) {
            drawables.push({
                sortY: this.player.y + this.player.h,
                draw: () => {
                    // Looksmaxx (Agent 3, R12): i-frame ground halo —
                    // when player is invulnerable, draw a sweeping
                    // additive ring at their feet so the i-frames are
                    // legibly visible (the existing sprite blink is
                    // easy to miss in a hectic moment).
                    if (this.player.invulnTimer > 0) {
                        const t = Math.min(1, this.player.invulnTimer / 1.0);
                        const r = 14 + Math.sin(this.gameTime * 14) * 2;
                        ctx.save();
                        ctx.globalCompositeOperation = 'lighter';
                        ctx.strokeStyle = `rgba(180, 240, 255, ${t * 0.7})`;
                        ctx.lineWidth = 1.5;
                        ctx.beginPath();
                        ctx.ellipse(this.player.cx, this.player.y + this.player.h - 2,
                            r, r * 0.35, 0, 0, Math.PI * 2);
                        ctx.stroke();
                        ctx.strokeStyle = `rgba(255, 255, 255, ${t * 0.4})`;
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.ellipse(this.player.cx, this.player.y + this.player.h - 2,
                            r - 3, (r - 3) * 0.35, 0, 0, Math.PI * 2);
                        ctx.stroke();
                        ctx.restore();
                    }
                    // Looksmaxx (Agent 3, R12): WARD buff ground halo —
                    // gentle pale-blue ellipse around the feet when buff
                    // is active. Tells the player "you're warded".
                    if (this.player.buffWardTimer > 0) {
                        const pulse = Math.sin(this.gameTime * 3.5) * 0.5 + 0.5;
                        const r = 12 + pulse * 2;
                        ctx.save();
                        ctx.globalCompositeOperation = 'lighter';
                        ctx.strokeStyle = `rgba(223, 246, 255, ${0.32 + pulse * 0.18})`;
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.ellipse(this.player.cx, this.player.y + this.player.h - 2,
                            r, r * 0.32, 0, 0, Math.PI * 2);
                        ctx.stroke();
                        ctx.restore();
                    }
                    // Looksmaxx (Agent 3, R12): MIGHT ground halo — warm
                    // orange ellipse during might buff. Distinct color from
                    // ward so the player reads which buff is up at a glance.
                    if (this.player.buffMightTimer > 0) {
                        const pulse = Math.sin(this.gameTime * 4) * 0.5 + 0.5;
                        const r = 12 + pulse * 2;
                        ctx.save();
                        ctx.globalCompositeOperation = 'lighter';
                        ctx.strokeStyle = `rgba(255, 154, 112, ${0.32 + pulse * 0.18})`;
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.ellipse(this.player.cx, this.player.y + this.player.h - 2,
                            r, r * 0.32, 0, 0, Math.PI * 2);
                        ctx.stroke();
                        ctx.restore();
                    }
                    // Looksmaxx (Agent 3, R12): AMBER ECHO killHaste halo —
                    // warm orange ellipse + occasional spark when the
                    // 1.25x speed buff is ticking after a recent kill.
                    if (this.player.killHasteTimer > 0) {
                        const t = Math.min(1, this.player.killHasteTimer / 2.5);
                        const pulse = Math.sin(this.gameTime * 8) * 0.5 + 0.5;
                        ctx.save();
                        ctx.globalCompositeOperation = 'lighter';
                        ctx.strokeStyle = `rgba(255, 200, 130, ${t * (0.4 + pulse * 0.3)})`;
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.ellipse(this.player.cx, this.player.y + this.player.h - 2,
                            10, 10 * 0.32, 0, 0, Math.PI * 2);
                        ctx.stroke();
                        // Tiny amber sparks behind the player.
                        if (Math.random() < 0.4 * t) {
                            this._spawnParticles(this.player.cx, this.player.cy + 4, {
                                count: 1,
                                angle: Math.random() * Math.PI * 2,
                                spread: Math.PI * 0.3,
                                minSpeed: 8,
                                maxSpeed: 20,
                                friction: 0.92,
                                gravity: -8,
                                life: 0.35,
                                colors: ['rgba(255, 200, 100, 0.85)', 'rgba(255, 240, 180, 0.7)'],
                                size: 1,
                                shrink: true,
                            });
                        }
                        ctx.restore();
                    }
                    // Looksmaxx (Agent 3, R12): SWIFT ground halo — mint
                    // green ellipse during swift buff.
                    if (this.player.buffSwiftTimer > 0) {
                        const pulse = Math.sin(this.gameTime * 5) * 0.5 + 0.5;
                        const r = 12 + pulse * 2;
                        ctx.save();
                        ctx.globalCompositeOperation = 'lighter';
                        ctx.strokeStyle = `rgba(142, 255, 236, ${0.32 + pulse * 0.18})`;
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.ellipse(this.player.cx, this.player.y + this.player.h - 2,
                            r, r * 0.32, 0, 0, Math.PI * 2);
                        ctx.stroke();
                        ctx.restore();
                    }
                    this.player.draw(ctx, nightFactor);
                },
            });
        }

        drawables.sort((a, b) => a.sortY - b.sortY);
        for (const entry of drawables) entry.draw();

        this._drawNpcNameplates(ctx);
    }

    _drawNpcNameplates(ctx) {
        if (!this.player) return;
        if (this.cinematic && this.cinematic.active) return;
        if (this.landmarkDiscovery && this.gameTime - this.landmarkDiscovery.startedAt < 3.4) return;
        if (this._hudBiomeArrivedAt != null && this.gameTime - this._hudBiomeArrivedAt < 3.2) return;
        // Once the explicit interaction prompt owns the screen, it already
        // names the target. Suppress the world-space plate so the two labels
        // cannot stack across the player/NPC silhouettes.
        if (this._getNearbyNpc() || this._playerNearElara() || this._playerNearBoatman()) return;
        // Boss-intro banner gets the stage to itself — nameplates printed
        // through 'THE TIDEWARDEN AWAKENS' in playtest screenshots.
        if (this.importantToastTimer > 0 && this.importantToast) return;
        const font = this.assets.pixelFont;
        if (!font) return;

        const drawNameplate = (npc, name, fallbackAccent = '#ffe78a') => {
            if (!npc.nameplateAlpha || npc.nameplateAlpha <= 0) return;
            ctx.save();
            ctx.globalAlpha = npc.nameplateAlpha;

            const label = name.toUpperCase();
            const textW = font.measure(label, 1);
            const panelW = textW + 10;
            const accent = npc.accent || fallbackAccent;
            const accentRgb = this._hexToRgb(accent);
            const viewX = this.camera?.x || 0;
            const viewY = this.camera?.y || 0;
            const screenCx = npc.cx - viewX;
            const screenY = npc.y - viewY;

            if (
                screenCx < -12 ||
                screenCx > NATIVE_WIDTH + 12 ||
                screenY < -18 ||
                screenY > NATIVE_HEIGHT + 24
            ) {
                ctx.restore();
                return;
            }
            
            // Position above the NPC's head, clamped so labels don't clip
            // into the screen edge or the top HUD band.
            const x = Math.max(viewX + 3, Math.min(viewX + NATIVE_WIDTH - panelW - 3, Math.round(npc.cx - panelW / 2)));
            const y = Math.max(viewY + 28, Math.min(viewY + NATIVE_HEIGHT - 18, Math.round(npc.y - 12)));
            
            // Draw a compact accent-backed plate with a small pointer notch.
            ctx.fillStyle = `rgba(${accentRgb}, 0.16)`;
            ctx.fillRect(x - 1, y - 3, panelW + 2, 12);
            ctx.fillStyle = 'rgba(7, 11, 19, 0.84)';
            ctx.fillRect(x, y - 2, panelW, 10);
            ctx.strokeStyle = `rgba(${accentRgb}, 0.72)`;
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 0.5, y - 1.5, panelW - 1, 9);

            const notchX = Math.max(x + 3, Math.min(x + panelW - 4, Math.round(npc.cx)));
            ctx.fillStyle = accent;
            ctx.fillRect(notchX - 1, y + 8, 3, 1);
            ctx.fillRect(notchX, y + 9, 1, 1);
            
            font.draw(ctx, label, x + 5, y, { color: accent });
            
            ctx.restore();
        };

        const candidates = [];
        // Before the first conversation Elara owns the persistent quest
        // marker, so a second proximity nameplate would duplicate her name.
        if (this.elara && this.hasTalkedToElara) {
            candidates.push({ npc: this.elara, name: 'ELARA', accent: '#ffd88a' });
        }
        if (this.boatman) candidates.push({ npc: this.boatman, name: 'BOATMAN', accent: '#8effec' });
        for (const npc of (this.npcs || [])) {
            candidates.push({ npc, name: npc.name || 'NPC', accent: '#ffe78a' });
        }
        candidates.sort((a, b) => {
            const adx = a.npc.cx - this.player.cx;
            const ady = a.npc.cy - this.player.cy;
            const bdx = b.npc.cx - this.player.cx;
            const bdy = b.npc.cy - this.player.cy;
            return adx * adx + ady * ady - (bdx * bdx + bdy * bdy);
        });
        const nearest = candidates.find(({ npc }) => npc.nameplateAlpha > 0);
        if (nearest) drawNameplate(nearest.npc, nearest.name, nearest.accent);
    }

    _drawInteractPrompt(ctx, label = 'E: INTERACT') {
        const font = this.assets.pixelFont;
        const w = font.measure(label, 1) + 10;
        const x = Math.round((NATIVE_WIDTH - w) / 2);
        const baseY = NATIVE_HEIGHT - 40;
        const pulse = Math.sin(this.gameTime * 6) * 0.5 + 0.5;

        // Looksmaxx (Agent 3, R12): per-prompt appearance bounce — when the
        // prompt text changes, smooth-step rise from below + alpha fade-in.
        if (this._lastInteractPrompt !== label) {
            this._lastInteractPrompt = label;
            this._interactPromptAge = 0;
        }
        this._interactPromptAge = (this._interactPromptAge || 0) + (this.dtLastFrame || 0.016);
        const apT = Math.min(1, this._interactPromptAge / 0.22);
        const apEase = apT * apT * (3 - 2 * apT);
        const yOffset = Math.round((1 - apEase) * 8);
        const y = baseY + yOffset;
        const alpha = apEase;

        ctx.save();
        ctx.globalAlpha = alpha;
        // Soft outer mint glow.
        ctx.fillStyle = `rgba(142, 255, 236, ${0.10 + pulse * 0.05})`;
        ctx.fillRect(x - 4, y - 2, w + 8, 16);
        ctx.fillStyle = `rgba(7, 11, 19, ${0.82 + pulse * 0.10})`;
        ctx.fillRect(x, y, w, 12);
        ctx.strokeStyle = `rgba(142, 255, 236, ${0.5 + pulse * 0.4})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, w - 1, 11);
        // Pulsing chevron indicator on the right edge (>).
        const chevAlpha = 0.5 + pulse * 0.5;
        ctx.fillStyle = `rgba(142, 255, 236, ${chevAlpha})`;
        ctx.fillRect(x + w - 4, y + 4, 1, 1);
        ctx.fillRect(x + w - 3, y + 5, 1, 1);
        ctx.fillRect(x + w - 4, y + 6, 1, 1);

        font.draw(ctx, label, x + 5, y + 3, { color: '#8effec' });
        ctx.restore();
    }

    _drawDialog(ctx) {
        const d = this.dialog;
        if (!d) return;
        const img = this._getCurrentDialogImage();
        if (!img) return;

        // dim backdrop
        ctx.fillStyle = 'rgba(4, 6, 14, 0.55)';
        ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);

        // Looksmaxx (Agent 3, R12): subtle center vignette on dialog so
        // attention focuses on the speech panel (DOM overlay) without
        // blocking out the world entirely.
        const cx = NATIVE_WIDTH / 2;
        const cy = NATIVE_HEIGHT / 2;
        const vig = ctx.createRadialGradient(
            cx, cy, Math.min(NATIVE_WIDTH, NATIVE_HEIGHT) * 0.18,
            cx, cy, Math.max(NATIVE_WIDTH, NATIVE_HEIGHT) * 0.6,
        );
        vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vig.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);

        this._syncDialogOverlay(img);
    }

    _syncDialogOverlay(img) {
        if (!this.dialogOverlay || !this.dialogCanvas || !this.dialogCanvasCtx || !img) return;

        this.dialogOverlay.classList.remove('hidden');

        if (this.dialogCanvas.width !== img.width || this.dialogCanvas.height !== img.height) {
            this.dialogCanvas.width = img.width;
            this.dialogCanvas.height = img.height;
            this.dialogCanvasCtx.imageSmoothingEnabled = false;
            this.dialogCanvasImage = null;
        }

        if (this.dialogCanvasImage !== img) {
            this.dialogCanvasCtx.clearRect(0, 0, this.dialogCanvas.width, this.dialogCanvas.height);
            this.dialogCanvasCtx.drawImage(img, 0, 0);
            this.dialogCanvasImage = img;
        }

        if (this.dialogContinue) {
            this.dialogContinue.classList.toggle('hidden', Math.floor(this.gameTime * 3) % 2 === 0);
        }
    }

    _hideDialogOverlay() {
        if (this.dialogOverlay) this.dialogOverlay.classList.add('hidden');
        if (this.dialogContinue) this.dialogContinue.classList.add('hidden');
        this.dialogCanvasImage = null;
    }

    _drawRewardPopup(ctx) {
        const reward = this.rewardPopup;
        if (!reward) return;

        const font = this.assets.pixelFont;
        const panelX = 16;
        const panelY = 14;
        const panelW = NATIVE_WIDTH - 32;
        const panelH = NATIVE_HEIGHT - 28;

        // dim background
        ctx.fillStyle = 'rgba(4, 6, 14, 0.78)';
        ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);

        const foot = 'PRESS SPACE TO CLOSE';
        const titleLines = this._wrapPixelText(reward.title || 'NEW ITEM', panelW - 18);
        const bodyLines = (reward.body || [])
            .flatMap((line) => this._wrapPixelText(line, panelW - 24));
        const titleBlockH = titleLines.length * 10;
        const footerY = panelY + panelH - 14;
        const bodyLineH = 9;
        const bodyBlockH = bodyLines.length > 0 ? (bodyLines.length * bodyLineH + 8) : 0;
        const bodyBoxY = bodyLines.length > 0 ? footerY - bodyBlockH - 6 : 0;
        const imageTop = panelY + 10 + titleBlockH + 4;
        const imageBottom = bodyLines.length > 0 ? bodyBoxY - 6 : footerY - 6;

        ctx.fillStyle = 'rgba(9, 10, 19, 0.92)';
        ctx.fillRect(panelX - 4, panelY - 4, panelW + 8, panelH + 8);
        ctx.fillStyle = '#2a1d18';
        ctx.fillRect(panelX - 3, panelY - 3, panelW + 6, panelH + 6);
        ctx.fillStyle = '#d8a84e';
        ctx.fillRect(panelX - 2, panelY - 2, panelW + 4, panelH + 4);
        ctx.fillStyle = '#4b3523';
        ctx.fillRect(panelX - 1, panelY - 1, panelW + 2, panelH + 2);

        const atmosphere = this.assets?.rewardAtmosphereImage;
        if (atmosphere) {
            const imgAspect = atmosphere.width / atmosphere.height;
            const panelAspect = panelW / panelH;
            let sx = 0;
            let sy = 0;
            let sw = atmosphere.width;
            let sh = atmosphere.height;
            if (imgAspect > panelAspect) {
                sw = Math.round(atmosphere.height * panelAspect);
                sx = Math.round((atmosphere.width - sw) / 2);
            } else {
                sh = Math.round(atmosphere.width / panelAspect);
                sy = Math.round((atmosphere.height - sh) / 2);
            }
            const previousSmoothing = ctx.imageSmoothingEnabled;
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(atmosphere, sx, sy, sw, sh, panelX, panelY, panelW, panelH);
            ctx.imageSmoothingEnabled = previousSmoothing;
            const veil = ctx.createRadialGradient(
                panelX + panelW / 2,
                panelY + panelH * 0.47,
                12,
                panelX + panelW / 2,
                panelY + panelH * 0.47,
                panelW * 0.62,
            );
            veil.addColorStop(0, 'rgba(2, 5, 12, 0.10)');
            veil.addColorStop(0.54, 'rgba(4, 7, 15, 0.42)');
            veil.addColorStop(1, 'rgba(3, 5, 12, 0.72)');
            ctx.fillStyle = veil;
            ctx.fillRect(panelX, panelY, panelW, panelH);
        } else {
            ctx.fillStyle = 'rgba(7, 11, 19, 0.92)';
            ctx.fillRect(panelX, panelY, panelW, panelH);
        }

        const pulse = this.settings.reducedMotion ? 0.5 : (Math.sin(this.gameTime * 4.2) + 1) * 0.5;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(255, 224, 126, ${0.10 + pulse * 0.08})`;
        ctx.fillRect(panelX + 12, panelY + 5, panelW - 24, 1);
        ctx.fillRect(panelX + 12, panelY + panelH - 6, panelW - 24, 1);
        ctx.fillStyle = `rgba(111, 216, 255, ${0.08 + pulse * 0.06})`;
        ctx.fillRect(panelX + 6, panelY + 12, 1, panelH - 24);
        ctx.fillRect(panelX + panelW - 7, panelY + 12, 1, panelH - 24);
        for (let i = 0; i < 18; i++) {
            const side = i % 2;
            const phase = this.settings.reducedMotion ? 0 : Math.floor(this.gameTime * (8 + (i % 3) * 2));
            const x = side ? panelX + panelW - 31 - ((i * 7) % 28) : panelX + 20 + ((i * 11) % 34);
            const y = panelY + 20 + ((i * 19 + phase) % Math.max(24, panelH - 44));
            const a = 0.12 + ((i * 13) % 9) / 100;
            ctx.fillStyle = i % 3 === 0 ? `rgba(124, 230, 255, ${a})` : `rgba(255, 221, 122, ${a})`;
            ctx.fillRect(x, y, 1, 1);
            if (i % 5 === 0) ctx.fillRect(x - 1, y, 3, 1);
        }
        ctx.restore();

        ctx.fillStyle = 'rgba(255, 226, 142, 0.78)';
        ctx.fillRect(panelX + 2, panelY + 2, 9, 1);
        ctx.fillRect(panelX + 2, panelY + 2, 1, 9);
        ctx.fillRect(panelX + panelW - 11, panelY + 2, 9, 1);
        ctx.fillRect(panelX + panelW - 3, panelY + 2, 1, 9);
        ctx.fillRect(panelX + 2, panelY + panelH - 3, 9, 1);
        ctx.fillRect(panelX + 2, panelY + panelH - 11, 1, 9);
        ctx.fillRect(panelX + panelW - 11, panelY + panelH - 3, 9, 1);
        ctx.fillRect(panelX + panelW - 3, panelY + panelH - 11, 1, 9);

        for (let i = 0; i < titleLines.length; i++) {
            font.draw(ctx, titleLines[i], panelX + Math.round(panelW / 2), panelY + 8 + i * 10, {
                color: '#ffe78a',
                align: 'center',
            });
        }

        const img = reward.image;
        if (img) {
            const maxW = panelW - 28;
            const maxH = Math.max(44, imageBottom - imageTop);
            const ratio = Math.min(maxW / img.width, maxH / img.height);
            const drawW = Math.max(1, Math.round(img.width * ratio));
            const drawH = Math.max(1, Math.round(img.height * ratio));
            const drawX = panelX + Math.round((panelW - drawW) / 2);
            const drawY = imageTop + Math.max(0, Math.round((maxH - drawH) / 2));
            const cx = drawX + drawW / 2;
            const cy = drawY + drawH / 2;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const itemGlow = ctx.createRadialGradient(cx, cy, 2, cx, cy, Math.max(drawW, drawH) * 0.92);
            itemGlow.addColorStop(0, `rgba(255, 232, 145, ${0.34 + pulse * 0.10})`);
            itemGlow.addColorStop(0.45, 'rgba(118, 224, 255, 0.12)');
            itemGlow.addColorStop(1, 'rgba(255, 189, 81, 0)');
            ctx.fillStyle = itemGlow;
            ctx.fillRect(panelX + 22, imageTop - 6, panelW - 44, maxH + 12);
            ctx.fillStyle = `rgba(255, 235, 172, ${0.18 + pulse * 0.10})`;
            ctx.fillRect(Math.round(cx) - Math.round(drawW * 0.62), Math.round(cy), Math.round(drawW * 1.24), 1);
            ctx.fillRect(Math.round(cx), Math.round(cy) - Math.round(drawH * 0.62), 1, Math.round(drawH * 1.24));
            ctx.restore();
            ctx.drawImage(img, drawX, drawY, drawW, drawH);
        }

        if (bodyLines.length > 0) {
            const bodyGrad = ctx.createLinearGradient(panelX, bodyBoxY, panelX, bodyBoxY + bodyBlockH);
            bodyGrad.addColorStop(0, 'rgba(12, 18, 31, 0.88)');
            bodyGrad.addColorStop(1, 'rgba(5, 10, 20, 0.9)');
            ctx.fillStyle = bodyGrad;
            ctx.fillRect(panelX + 10, bodyBoxY, panelW - 20, bodyBlockH);
            ctx.strokeStyle = 'rgba(255, 231, 138, 0.45)';
            ctx.lineWidth = 1;
            ctx.strokeRect(panelX + 10.5, bodyBoxY + 0.5, panelW - 21, bodyBlockH - 1);
            for (let i = 0; i < bodyLines.length; i++) {
                font.draw(ctx, bodyLines[i], panelX + Math.round(panelW / 2), bodyBoxY + 4 + i * bodyLineH, {
                    color: i === bodyLines.length - 1 ? '#a6ffcb' : '#eef6ff',
                    align: 'center',
                });
            }
        }

        if (Math.floor(this.gameTime * 3) % 2) {
            const fw = font.measure(foot, 1);
            font.draw(ctx, foot, panelX + Math.round((panelW - fw) / 2), footerY, { color: '#ffe78a' });
        }
    }

    _skillsByColumn(columnKey) {
        return SKILLS
            .filter((s) => s.column === columnKey)
            .sort((a, b) => a.row - b.row);
    }

    _clampSkillSelection() {
        const col = Math.max(0, Math.min(SKILL_COLUMNS.length - 1, this.skillTreeSelection.column));
        const colSkills = this._skillsByColumn(SKILL_COLUMNS[col]);
        const rows = Math.max(1, colSkills.length);
        const row = Math.max(0, Math.min(rows - 1, this.skillTreeSelection.row));
        this.skillTreeSelection = { column: col, row };
    }

    _currentSkillDef() {
        this._clampSkillSelection();
        const col = SKILL_COLUMNS[this.skillTreeSelection.column];
        const colSkills = this._skillsByColumn(col);
        return colSkills[this.skillTreeSelection.row] || null;
    }

    _openSkillTree() {
        if (this.skillTreeOpen) return;
        this.skillTreeOpen = true;
        this.skillTreeIntro = 0;
        this._clampSkillSelection();
        this._playBeep(720, 0.08, 'triangle', 0.14);
        this._playBeep(940, 0.12, 'sine', 0.1);
        // Looksmaxx (Agent 3, R12): pop a celebratory pulse on the player
        // (where the panel is conceptually opening from). Small enough not
        // to distract from the panel itself once it fades in.
        if (this.player) {
            this.spawnPickupPulse(this.player.cx, this.player.cy - 6, {
                life: 0.45,
                r0: 6,
                r1: 28,
                color: 'rgba(168, 245, 200, 0.95)',
                secondary: 'rgba(255, 255, 220, 0.65)',
                thickness: 1.8,
            });
            this._spawnParticles(this.player.cx, this.player.cy - 6, {
                count: 12,
                spread: Math.PI * 2,
                minSpeed: 26,
                maxSpeed: 90,
                friction: 0.88,
                gravity: -15,
                life: 0.7,
                colors: ['#a8f5c8', '#dffaff', '#ffffff'],
                size: 1,
                shrink: true,
            });
        }
    }

    _closeSkillTree() {
        if (!this.skillTreeOpen) return;
        this.skillTreeOpen = false;
        this._playBeep(520, 0.06, 'square', 0.1);
        this._saveGame();
    }

    _updateSkillTree(dt) {
        this.skillTreeIntro = Math.min(1, this.skillTreeIntro + dt * 4.8);

        if (
            this.input.wasPressed('KeyK') ||
            this.input.wasPressed('Escape') ||
            this.input.wasPressed('Backspace')
        ) {
            this._closeSkillTree();
            return;
        }

        let moved = false;
        if (this.input.wasPressed('ArrowLeft') || this.input.wasPressed('KeyA')) {
            this.skillTreeSelection.column =
                (this.skillTreeSelection.column + SKILL_COLUMNS.length - 1) % SKILL_COLUMNS.length;
            moved = true;
        } else if (this.input.wasPressed('ArrowRight') || this.input.wasPressed('KeyD')) {
            this.skillTreeSelection.column =
                (this.skillTreeSelection.column + 1) % SKILL_COLUMNS.length;
            moved = true;
        }

        const colSkills = this._skillsByColumn(SKILL_COLUMNS[this.skillTreeSelection.column]);
        const rowCount = Math.max(1, colSkills.length);

        if (this.input.wasPressed('ArrowUp') || this.input.wasPressed('KeyW')) {
            this.skillTreeSelection.row = (this.skillTreeSelection.row + rowCount - 1) % rowCount;
            moved = true;
        } else if (this.input.wasPressed('ArrowDown') || this.input.wasPressed('KeyS')) {
            this.skillTreeSelection.row = (this.skillTreeSelection.row + 1) % rowCount;
            moved = true;
        }

        this._clampSkillSelection();

        if (moved) this._playBeep(640, 0.04, 'square', 0.09);

        if (this.input.wasPressed('Space') || this.input.wasPressed('Enter')) {
            const def = this._currentSkillDef();
            if (def && this.player.canSpend(def.id, this.bossDefeated)) {
                if (this.player.spendSkillPoint(def.id, this.bossDefeated)) {
                    this.skillSpendFlash = 1;
                    this.skillUpgradeShines[def.id] = 1;
                    this.skillHintPulse = 0;
                    this._playBeep(880, 0.09, 'triangle', 0.16);
                    this._playBeep(1320, 0.14, 'sine', 0.1);
                }
            } else {
                this._playBeep(220, 0.08, 'square', 0.08);
            }
        }
    }

    _drawSkillTree(ctx) {
        const font = this.assets.pixelFont;
        const intro = this.skillTreeIntro;
        const ease = 1 - (1 - intro) * (1 - intro);

        ctx.fillStyle = 'rgba(2, 4, 10, 0.94)';
        ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);
        const bg = ctx.createRadialGradient(
            NATIVE_WIDTH / 2, NATIVE_HEIGHT * 0.38, 10,
            NATIVE_WIDTH / 2, NATIVE_HEIGHT * 0.38, NATIVE_WIDTH * 0.72,
        );
        bg.addColorStop(0, `rgba(90, 188, 255, ${0.12 + ease * 0.08})`);
        bg.addColorStop(0.48, 'rgba(76, 40, 120, 0.12)');
        bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);

        // starfield backdrop
        const t = this.gameTime;
        for (let i = 0; i < 40; i++) {
            const sx = ((i * 53) % NATIVE_WIDTH);
            const sy = ((i * 37 + Math.floor(t * 4)) % NATIVE_HEIGHT);
            const twinkle = (Math.sin(t * 2 + i) + 1) / 2;
            ctx.fillStyle = `rgba(180, 220, 255, ${0.08 + twinkle * 0.12})`;
            ctx.fillRect(sx, sy, 1, 1);
        }
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 16; i++) {
            const sx = (31 + i * 47 + Math.floor(t * (i % 3 + 1) * 3)) % NATIVE_WIDTH;
            const sy = 18 + ((i * 23 + Math.floor(t * 5)) % 126);
            const spark = Math.sin(t * 3 + i * 1.7) * 0.5 + 0.5;
            ctx.fillStyle = `rgba(255, 231, 138, ${0.08 + spark * 0.12})`;
            ctx.fillRect(sx, sy, 1, 1);
            if (i % 4 === 0) ctx.fillRect(Math.max(0, sx - 1), sy, 3, 1);
        }
        ctx.restore();

        // outer frame
        const frameX = 6;
        const frameY = 6;
        const frameW = NATIVE_WIDTH - 12;
        const frameH = NATIVE_HEIGHT - 12;
        ctx.fillStyle = 'rgba(12, 18, 32, 0.92)';
        ctx.fillRect(frameX, frameY, frameW, frameH);
        ctx.strokeStyle = `rgba(168, 227, 255, ${0.35 + ease * 0.35})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(frameX + 0.5, frameY + 0.5, frameW - 1, frameH - 1);

        // corner gilding
        ctx.fillStyle = '#a8e3ff';
        for (const [cx, cy] of [
            [frameX, frameY],
            [frameX + frameW - 3, frameY],
            [frameX, frameY + frameH - 3],
            [frameX + frameW - 3, frameY + frameH - 3],
        ]) {
            ctx.fillRect(cx, cy, 3, 3);
        }

        // title
        const title = 'SKILL TREE';
        const titleW = font.measure(title, 2);
        const pulse = Math.sin(this.gameTime * 3.4) * 0.5 + 0.5;
        const introY = Math.round((1 - ease) * -8);
        font.draw(ctx, title, Math.round((NATIVE_WIDTH - titleW) / 2), 12 + introY, {
            color: '#ffe78a',
            scale: 2,
        });

        // subtitle: level / points
        const atCap = this.player.level >= MAX_PLAYER_LEVEL;
        const lvText = atCap
            ? 'MAX LEVEL'
            : `LEVEL ${this.player.level}  /  ${this.player.xp}/${this.player.xpToNext} XP`;
        const ptsText = `POINTS ${this.player.skillPoints}`;
        const subW = font.measure(lvText, 1) + 10 + font.measure(ptsText, 1);
        const subStartX = Math.round((NATIVE_WIDTH - subW) / 2);
        font.draw(ctx, lvText, subStartX, 30, { color: '#d6e9ff' });
        const pointsColor = this.player.skillPoints > 0
            ? (Math.floor(this.gameTime * 4) % 2 ? '#fff1b5' : '#ffd27b')
            : '#6a7a94';
        font.draw(ctx, ptsText, subStartX + font.measure(lvText, 1) + 10, 30, { color: pointsColor });

        // columns
        const columnWidth = 80;
        const columnGap = 2;
        const totalColsW = columnWidth * SKILL_COLUMNS.length + columnGap * (SKILL_COLUMNS.length - 1);
        const colsStartX = Math.round((NATIVE_WIDTH - totalColsW) / 2);
        const colsY = 40;
        const colsH = 126;

        for (let c = 0; c < SKILL_COLUMNS.length; c++) {
            const columnKey = SKILL_COLUMNS[c];
            const x = colsStartX + c * (columnWidth + columnGap);
            this._drawSkillColumn(ctx, columnKey, x, colsY, columnWidth, colsH);
        }

        // description panel
        const def = this._currentSkillDef();
        const panelX = frameX + 4;
        const panelY = colsY + colsH + 4;
        const panelW = frameW - 8;
        const panelH = 38;
        ctx.fillStyle = 'rgba(6, 10, 20, 0.88)';
        ctx.fillRect(panelX, panelY, panelW, panelH);
        ctx.strokeStyle = `rgba(168, 227, 255, ${0.4 + pulse * 0.25})`;
        ctx.strokeRect(panelX + 0.5, panelY + 0.5, panelW - 1, panelH - 1);

        if (def) {
            const rank = this.player.getSkillRank(def.id);
            const atMax = rank >= def.maxRank;
            const headline = atMax
                ? `${def.name}  -  MAX`
                : `${def.name}  -  RANK ${rank}/${def.maxRank}`;
            font.draw(ctx, headline, panelX + 6, panelY + 3, {
                color: atMax ? '#ffe78a' : '#a6ffcb',
            });
            const descLines = this._wrapPixelText(def.desc, panelW - 12, 1).slice(0, 2);
            for (let i = 0; i < descLines.length; i++) {
                font.draw(ctx, descLines[i], panelX + 6, panelY + 12 + i * 8, { color: '#d6e9ff' });
            }
            const nextText = atMax
                ? 'NO MORE RANKS - SKILL MASTERED'
                : `NEXT: ${def.effectText(rank + 1)}`;
            font.draw(ctx, nextText, panelX + 6, panelY + 29, {
                color: atMax ? '#a8e3ff' : '#ffd27b',
            });
        }

        // footer hints
        const footY = NATIVE_HEIGHT - 14;
        const hintLeft = 'ARROWS MOVE';
        const hintMid = this.player.skillPoints > 0 ? 'SPACE SPENDS' : 'NO POINTS YET';
        const hintRight = 'K CLOSES';
        font.draw(ctx, hintLeft, frameX + 6, footY, { color: '#8fffe1' });
        const midW = font.measure(hintMid, 1);
        font.draw(ctx, hintMid, Math.round((NATIVE_WIDTH - midW) / 2), footY, {
            color: this.player.skillPoints > 0 ? '#ffe78a' : '#6a7a94',
        });
        const rightW = font.measure(hintRight, 1);
        font.draw(ctx, hintRight, NATIVE_WIDTH - frameX - 6 - rightW, footY, { color: '#8fffe1' });

        // spend flash
        const spendFlashVisible =
            this.skillSpendFlash > 0 && Math.floor((1 - this.skillSpendFlash) * 6) % 2 === 0;
        if (spendFlashVisible) {
            ctx.fillStyle = 'rgba(255, 244, 184, 0.24)';
            ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);
        }
    }

    _skillColumnTheme(columnKey) {
        switch (columnKey) {
            case 'body':
                return { label: 'BODY', accent: '#ff9e9e', glow: 'rgba(255, 110, 110, 0.28)' };
            case 'blade':
                return { label: 'BLADE', accent: '#ffd27b', glow: 'rgba(255, 188, 90, 0.28)' };
            case 'spirit':
                return { label: 'SPIRIT', accent: '#a8e3ff', glow: 'rgba(120, 200, 255, 0.28)' };
            default:
                return { label: columnKey.toUpperCase(), accent: '#d6e9ff', glow: 'rgba(180, 200, 240, 0.2)' };
        }
    }

    _drawSkillColumn(ctx, columnKey, x, y, w, h) {
        const font = this.assets.pixelFont;
        const theme = this._skillColumnTheme(columnKey);
        const pulse = Math.sin(this.gameTime * 2.6) * 0.5 + 0.5;

        // panel
        ctx.fillStyle = 'rgba(8, 14, 26, 0.86)';
        ctx.fillRect(x, y, w, h);

        // top accent strip
        ctx.fillStyle = theme.glow;
        ctx.fillRect(x, y, w, 12);
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

        const headerW = font.measure(theme.label, 1);
        font.draw(ctx, theme.label, x + Math.round((w - headerW) / 2), y + 2, {
            color: theme.accent,
        });

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.10 + pulse * 0.08;
        ctx.strokeStyle = theme.accent;
        ctx.lineWidth = 1;
        const sigilX = x + Math.round(w / 2);
        const sigilY = y + 40;
        if (columnKey === 'body') {
            ctx.strokeRect(sigilX - 8.5, sigilY - 7.5, 17, 13);
            ctx.fillStyle = theme.accent;
            ctx.fillRect(sigilX - 4, sigilY - 2, 9, 1);
            ctx.fillRect(sigilX, sigilY - 6, 1, 9);
        } else if (columnKey === 'blade') {
            ctx.beginPath();
            ctx.moveTo(sigilX - 12, sigilY + 9);
            ctx.lineTo(sigilX + 11, sigilY - 10);
            ctx.moveTo(sigilX - 6, sigilY + 10);
            ctx.lineTo(sigilX + 12, sigilY - 5);
            ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.arc(sigilX, sigilY, 11, 0, Math.PI * 2);
            ctx.moveTo(sigilX - 14, sigilY);
            ctx.lineTo(sigilX + 14, sigilY);
            ctx.moveTo(sigilX, sigilY - 14);
            ctx.lineTo(sigilX, sigilY + 14);
            ctx.stroke();
        }
        ctx.restore();

        const skills = this._skillsByColumn(columnKey);
        if (!skills.length) {
            const empty = 'SOON';
            const ew = font.measure(empty, 1);
            font.draw(ctx, empty, x + Math.round((w - ew) / 2), y + 40, { color: '#5a6c84' });
            return;
        }

        const cellTop = y + 14;
        const cellH = Math.floor((h - 14) / skills.length);

        if (skills.length > 1) {
            const railX = x + 17;
            const firstY = cellTop + Math.round((cellH - 3) / 2);
            const lastY = cellTop + (skills.length - 1) * cellH + Math.round((cellH - 3) / 2);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = theme.glow;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(railX, firstY);
            ctx.lineTo(railX, lastY);
            ctx.stroke();
            for (let i = 0; i < skills.length; i++) {
                const def = skills[i];
                const rank = this.player.getSkillRank(def.id);
                const canSpend = this.player.canSpend(def.id, this.bossDefeated);
                const cy = cellTop + i * cellH + Math.round((cellH - 3) / 2);
                ctx.fillStyle = rank > 0
                    ? theme.accent
                    : (canSpend ? '#ffe78a' : 'rgba(120, 150, 180, 0.45)');
                ctx.globalAlpha = canSpend ? 0.88 + pulse * 0.12 : 0.72;
                ctx.fillRect(railX - 1, cy - 2, 3, 5);
                ctx.fillRect(railX - 2, cy - 1, 5, 3);
            }
            ctx.restore();
        }

        for (let i = 0; i < skills.length; i++) {
            const def = skills[i];
            const selected =
                SKILL_COLUMNS[this.skillTreeSelection.column] === columnKey &&
                this.skillTreeSelection.row === i;
            this._drawSkillCell(ctx, def, theme, x + 4, cellTop + i * cellH, w - 8, cellH - 3, selected, pulse);
        }
    }

    _drawSkillCell(ctx, def, theme, x, y, w, h, selected, pulse) {
        const font = this.assets.pixelFont;
        const rank = this.player.getSkillRank(def.id);
        const canSpend = this.player.canSpend(def.id, this.bossDefeated);
        const lockedByBoss = !!(def.requires && !(this.bossDefeated && this.bossDefeated[def.requires]));
        const atMax = rank >= def.maxRank;
        const upgradeShine = this.skillUpgradeShines[def.id] || 0;
        const upgradeFlashVisible =
            upgradeShine > 0 && Math.floor((1 - upgradeShine) * 6) % 2 === 0;

        // selection glow
        if (selected) {
            const glow = 0.35 + pulse * 0.35;
            ctx.fillStyle = `rgba(255, 244, 184, ${glow * 0.18})`;
            ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = `rgba(255, 244, 184, ${0.22 + pulse * 0.36})`;
            ctx.lineWidth = 1;
            ctx.strokeRect(x - 3.5, y - 3.5, w + 7, h + 7);
            ctx.restore();
        }

        if (upgradeFlashVisible) {
            ctx.fillStyle = 'rgba(255, 231, 138, 0.22)';
            ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
        }

        ctx.fillStyle = rank > 0 ? 'rgba(16, 26, 48, 0.95)' : 'rgba(10, 16, 30, 0.92)';
        ctx.fillRect(x, y, w, h);

        if (upgradeFlashVisible) {
            ctx.fillStyle = 'rgba(255, 244, 184, 0.14)';
            ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
        }

        ctx.strokeStyle = upgradeFlashVisible
            ? 'rgba(255, 240, 170, 0.78)'
            : (selected
                ? `rgba(255, 244, 184, ${0.6 + pulse * 0.35})`
                : (atMax ? theme.accent : 'rgba(168, 227, 255, 0.28)'));
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

        if (selected || canSpend || atMax) {
            const sparkColor = canSpend ? '#ffe78a' : (atMax ? theme.accent : '#dff6ff');
            const sparkPhase = this.settings.reducedMotion ? 0 : Math.floor((this.gameTime * 8 + x + y) % 4);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = sparkColor;
            ctx.globalAlpha = canSpend ? 0.75 : 0.38;
            ctx.fillRect(x + 2 + sparkPhase, y + 1, 1, 1);
            ctx.fillRect(x + w - 5 - sparkPhase, y + h - 2, 1, 1);
            if (canSpend) {
                ctx.fillRect(x + w - 8, y + 2 + sparkPhase, 1, 1);
                ctx.fillRect(x + 6, y + h - 3 - sparkPhase, 1, 1);
            }
            ctx.restore();
        }

        // inner accent for ranks
        if (rank > 0) {
            const accentRgb = upgradeFlashVisible
                ? '255, 231, 138'
                : (atMax ? '255, 231, 138' : '166, 255, 203');
            const accentAlpha = upgradeFlashVisible ? 0.16 : 0.1;
            ctx.fillStyle = `rgba(${accentRgb}, ${accentAlpha})`;
            ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
        }

        // icon (compact horizontal cell: icon on left, name+pips on right)
        const iconSize = 12;
        const iconX = x + 3;
        const iconY = y + Math.round((h - iconSize) / 2);
        const iconColor = upgradeFlashVisible ? '#ffe78a' : theme.accent;
        this._drawSkillIcon(ctx, def.icon, iconX, iconY, iconSize, iconColor, rank > 0);

        // name (right of icon)
        const textX = iconX + iconSize + 3;
        const nameColor = upgradeFlashVisible
            ? '#fff4bf'
            : (canSpend
                ? '#fff1b5'
                : (lockedByBoss
                    ? '#6a7a94'
                    : (atMax ? theme.accent : (rank > 0 ? '#d6e9ff' : '#97a8c4'))));
        const displayName = lockedByBoss ? '???' : def.name;
        font.draw(ctx, displayName, textX, y + 3, { color: nameColor });

        // rank pips (compact row under name, right side)
        const pipSize = 3;
        const pipGap = 1;
        const pipsX = textX;
        const pipsY = y + h - 5;
        for (let i = 0; i < def.maxRank; i++) {
            const px = pipsX + i * (pipSize + pipGap);
            if (i < rank) {
                ctx.fillStyle = upgradeFlashVisible ? '#ffe78a' : theme.accent;
                ctx.fillRect(px, pipsY, pipSize, pipSize);
                ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
                ctx.fillRect(px, pipsY, pipSize, 1);
            } else {
                ctx.fillStyle = 'rgba(12, 18, 34, 0.95)';
                ctx.fillRect(px, pipsY, pipSize, pipSize);
                ctx.strokeStyle = 'rgba(168, 227, 255, 0.45)';
                ctx.lineWidth = 1;
                ctx.strokeRect(px + 0.5, pipsY + 0.5, pipSize - 1, pipSize - 1);
            }
        }

        // "NEW" / "MAX" / LOCK badge (right side, vertically centered)
        if (canSpend) {
            const flicker = Math.floor(this.gameTime * 5) % 2;
            if (flicker) {
                const tag = '!';
                const tw = font.measure(tag, 1);
                const bY = y + Math.round((h - 9) / 2);
                ctx.fillStyle = 'rgba(255, 231, 138, 0.95)';
                ctx.fillRect(x + w - tw - 4, bY, tw + 3, 9);
                font.draw(ctx, tag, x + w - tw - 3, bY + 1, { color: '#2a1d06' });
            }
        } else if (atMax) {
            const tag = 'M';
            const tw = font.measure(tag, 1);
            const bY = y + Math.round((h - 9) / 2);
            ctx.fillStyle = theme.accent;
            ctx.fillRect(x + w - tw - 4, bY, tw + 3, 9);
            font.draw(ctx, tag, x + w - tw - 3, bY + 1, { color: '#0a1020' });
        } else if (lockedByBoss) {
            const bY = y + Math.round((h - 7) / 2);
            ctx.fillStyle = 'rgba(106, 122, 148, 0.6)';
            ctx.fillRect(x + w - 8, bY, 5, 7);
            ctx.fillStyle = 'rgba(12, 18, 34, 0.9)';
            ctx.fillRect(x + w - 7, bY + 3, 3, 3);
        }
    }

    _drawSkillIcon(ctx, kind, x, y, size, accent, owned) {
        // 16x16 pixel-art icons drawn procedurally so no new assets are needed.
        ctx.save();
        const dim = owned ? accent : 'rgba(168, 180, 210, 0.65)';
        const glow = owned ? accent : 'rgba(168, 180, 210, 0.35)';
        ctx.fillStyle = 'rgba(6, 10, 20, 0.7)';
        ctx.fillRect(x, y, size, size);

        const put = (px, py, color = dim) => {
            ctx.fillStyle = color;
            ctx.fillRect(x + px, y + py, 1, 1);
        };
        const rect = (px, py, w, h, color = dim) => {
            ctx.fillStyle = color;
            ctx.fillRect(x + px, y + py, w, h);
        };

        switch (kind) {
            case 'heart': {
                // classic pixel heart
                const hcolor = owned ? '#ff8d8d' : '#7c8ba6';
                const hglow = owned ? '#ffd5d5' : '#aab2c2';
                rect(4, 5, 2, 2, hcolor);
                rect(10, 5, 2, 2, hcolor);
                rect(3, 6, 4, 3, hcolor);
                rect(9, 6, 4, 3, hcolor);
                rect(3, 8, 10, 3, hcolor);
                rect(4, 11, 8, 1, hcolor);
                rect(5, 12, 6, 1, hcolor);
                rect(6, 13, 4, 1, hcolor);
                rect(7, 14, 2, 1, hcolor);
                put(5, 6, hglow);
                put(4, 7, hglow);
                break;
            }
            case 'regen': {
                const leaf = owned ? '#a6ffcb' : '#7a8e9c';
                const stem = owned ? '#5bd28a' : '#5c6f7c';
                rect(7, 3, 2, 10, stem);
                rect(4, 5, 3, 3, leaf);
                rect(9, 5, 3, 3, leaf);
                rect(3, 6, 2, 2, leaf);
                rect(11, 6, 2, 2, leaf);
                rect(5, 8, 2, 2, leaf);
                rect(9, 8, 2, 2, leaf);
                put(8, 4, '#eaffea');
                // cross sparkle
                const sparkle = owned ? '#fff5c8' : '#b0c4d8';
                rect(12, 11, 3, 1, sparkle);
                rect(13, 10, 1, 3, sparkle);
                break;
            }
            case 'edge': {
                const blade = owned ? '#d6e9ff' : '#8391a8';
                const hilt = owned ? '#ffd27b' : '#8a7e5a';
                rect(7, 2, 2, 9, blade);
                rect(6, 3, 1, 7, blade);
                rect(9, 3, 1, 7, blade);
                rect(8, 11, 0, 0, blade);
                rect(5, 11, 6, 1, hilt);
                rect(7, 12, 2, 3, hilt);
                put(8, 3, '#ffffff');
                break;
            }
            case 'bolt': {
                const bolt = owned ? '#fff1b5' : '#8b8a6f';
                rect(9, 2, 2, 4, bolt);
                rect(7, 4, 3, 2, bolt);
                rect(5, 6, 5, 2, bolt);
                rect(7, 8, 4, 2, bolt);
                rect(5, 10, 4, 2, bolt);
                rect(4, 12, 3, 2, bolt);
                put(8, 3, '#ffffff');
                break;
            }
            case 'link': {
                const ring = owned ? '#a8e3ff' : '#7d8ea6';
                const core = owned ? '#dff6ff' : '#9eaec8';
                rect(5, 5, 5, 1, ring);
                rect(5, 9, 5, 1, ring);
                rect(4, 6, 1, 3, ring);
                rect(10, 6, 1, 3, ring);
                rect(6, 6, 3, 3, core);
                rect(9, 8, 5, 1, ring);
                rect(9, 12, 5, 1, ring);
                rect(8, 9, 1, 3, ring);
                rect(14, 9, 1, 3, ring);
                rect(10, 9, 3, 3, core);
                break;
            }
            case 'wing': {
                const feather = owned ? '#a8e3ff' : '#7d8ea6';
                const accent2 = owned ? '#dff6ff' : '#a3b2c9';
                rect(4, 8, 10, 1, feather);
                rect(5, 7, 8, 1, feather);
                rect(6, 6, 6, 1, feather);
                rect(7, 5, 4, 1, feather);
                rect(8, 4, 2, 1, feather);
                rect(3, 9, 12, 1, accent2);
                rect(5, 10, 8, 1, feather);
                rect(7, 11, 4, 1, feather);
                break;
            }
            default: {
                rect(4, 4, 8, 8, dim);
                rect(6, 6, 4, 4, glow);
            }
        }

        ctx.restore();
    }

    _drawExpBar(ctx, x, y, w) {
        const player = this.player;
        const atCap = player.level >= MAX_PLAYER_LEVEL;
        const ratio = atCap ? 1 : Math.max(0, Math.min(1, player.xp / player.xpToNext));
        const pulse = Math.sin(this.gameTime * 4.2) * 0.5 + 0.5;
        const surge = this.expBarPulse;

        ctx.fillStyle = '#0f2433';
        ctx.fillRect(x, y, w, 5);

        ctx.fillStyle = '#19435c';
        ctx.fillRect(x, y, w, 1);

        const fillW = Math.max(0, Math.round((w - 2) * ratio));
        if (fillW > 0) {
            ctx.fillStyle = atCap ? '#ffe083' : '#6df4c8';
            ctx.fillRect(x + 1, y + 1, fillW, 3);
            ctx.fillStyle = atCap
                ? `rgba(255, 255, 210, ${0.35 + pulse * 0.35 + surge * 0.3})`
                : `rgba(214, 255, 240, ${0.25 + pulse * 0.18 + surge * 0.55})`;
            ctx.fillRect(x + 1, y + 1, fillW, 1);

            // Looksmaxx (Agent 3, R12): on XP gain, animate a sweeping
            // bright tip moving along the bar fill — reads as "energy
            // rushed in". Driven by expBarPulse (already set to 1 on
            // _awardXp). The tip slides from 0 to fillW over the surge.
            if (surge > 0) {
                const sweepX = Math.round((1 - surge) * fillW);
                const tipColor = atCap ? '#ffffff' : '#dffaff';
                const tipAlpha = Math.min(1, surge * 1.4);
                ctx.fillStyle = `rgba(255, 255, 255, ${tipAlpha})`;
                ctx.fillRect(x + 1 + sweepX, y + 1, 2, 3);
                // Soft trailing glow behind the tip.
                ctx.fillStyle = `rgba(${atCap ? '255, 240, 180' : '178, 250, 230'}, ${tipAlpha * 0.5})`;
                ctx.fillRect(x + 1 + sweepX - 4, y + 1, 4, 3);
                // Bright top-edge bleed forward of tip for a 2px ahead spark.
                ctx.fillStyle = tipColor;
                ctx.fillRect(x + 1 + sweepX + 2, y + 1, 1, 1);
            }
        }

        if (surge > 0) {
            // Looksmaxx (Agent 3, R12): boosted outer glow + a thin
            // horizontal scanline above + below for extra energy.
            ctx.fillStyle = `rgba(255, 255, 210, ${surge * 0.55})`;
            ctx.fillRect(x - 1, y - 1, w + 2, 7);
            ctx.fillStyle = `rgba(255, 255, 255, ${surge * 0.85})`;
            ctx.fillRect(x, y - 1, w, 1);
            ctx.fillRect(x, y + 5, w, 1);
        }

        // Round 6 — the inline 'MAX' / `LV${level}` label used to sit at
        // y - 2 above the XP bar, but after the R5 mana bar pushed the HUD
        // panel taller it began clipping the MP row at the right edge.
        // The XP bar color (gold = max, cyan = leveling) already signals
        // state, and the skill tree (K) shows the literal level number, so
        // the inline label is redundant. Removed for layout clarity.
    }

    _drawComboMeter(ctx) {
        const font = this.assets.pixelFont;
        const p = this.player;
        const combo = p.comboCount;
        const tier = p.comboTier;
        const tierNames = ['', 'GOOD!', 'GREAT!', 'LEGEND!'];
        const tierColors = ['#ffe78a', '#ffd27b', '#ff9e5a', '#ff6ec7'];
        const tierGlows = ['rgba(255,231,138,', 'rgba(255,180,90,', 'rgba(255,110,90,', 'rgba(255,110,199,'];
        const color = tierColors[Math.min(tier + 1, tierColors.length - 1)];
        const glow = tierGlows[Math.min(tier + 1, tierGlows.length - 1)];

        // Hit pulse gives the number a scale bump + brightness flash.
        const pulse = p.comboPulse || 0;
        const tierPulse = p.comboTierPulse || 0;
        const scale = tier >= 1 ? 2 : 1;

        // Layout block: sits below the top-left HUD panel so it doesn't cover cooldown pips.
        const hudPanelBottom = this.hasLevelUpAbility ? 60 : 50;
        const centerX = 58;
        const baseY = hudPanelBottom + 6;

        // Backing glow plate — thicker as tier rises, pulses on each hit.
        const plateW = 96;
        const plateH = tier >= 1 ? 22 : 16;
        const plateX = centerX - plateW / 2;
        const plateY = baseY - 4;
        const plateAlpha = 0.62 + pulse * 0.2;
        ctx.fillStyle = `rgba(7, 11, 19, ${plateAlpha})`;
        ctx.fillRect(plateX, plateY, plateW, plateH);
        ctx.fillStyle = `${glow}${0.25 + pulse * 0.35 + tierPulse * 0.3})`;
        ctx.fillRect(plateX, plateY, plateW, plateH);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.strokeRect(plateX + 0.5, plateY + 0.5, plateW - 1, plateH - 1);

        // Radial ring flash when a new tier is reached.
        if (tierPulse > 0) {
            const rings = 3;
            for (let i = 0; i < rings; i++) {
                const t = Math.max(0, tierPulse - i * 0.12);
                if (t <= 0) continue;
                const r = (1 - t) * 26 + 8;
                ctx.strokeStyle = `${glow}${t * 0.6})`;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(centerX, baseY + 6, r, 0, Math.PI * 2);
                ctx.stroke();
            }
        }

        // Big combo number — scale 2 once a real tier is hit.
        const numText = `x${combo}`;
        const numScale = scale + (pulse > 0 ? Math.min(0.6, pulse * 0.6) : 0);
        // font.measure only supports int scale; measure at base scale and extrapolate.
        const baseW = font.measure(numText, scale);
        const drawX = Math.round(centerX - baseW / 2);
        const drawY = tier >= 1 ? baseY - 1 : baseY;
        // Shadow for legibility over bright tier colors.
        font.draw(ctx, numText, drawX + 1, drawY + 1, { color: 'rgba(0,0,0,0.55)', scale });
        font.draw(ctx, numText, drawX, drawY, { color, scale });

        // Tier label beneath number.
        if (tier >= 1) {
            const label = tierNames[tier];
            const labelW = font.measure(label, 1);
            const labelY = drawY + 9 * scale + 1;
            const labelColor = tierPulse > 0.1
                ? (Math.floor(this.gameTime * 16) % 2 ? '#fff4bf' : color)
                : color;
            font.draw(ctx, label, centerX - labelW / 2 + 1, labelY + 1, { color: 'rgba(0,0,0,0.5)' });
            font.draw(ctx, label, centerX - labelW / 2, labelY, { color: labelColor });
        }

        // Decay ticker — thin bar at the bottom of the plate shrinks as combo ages.
        const decay = Math.max(0, Math.min(1, p.comboTimer / 2.5));
        const decayY = plateY + plateH - 2;
        const decayW = Math.round((plateW - 4) * decay);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.fillRect(plateX + 2, decayY, plateW - 4, 1);
        ctx.fillStyle = color;
        ctx.fillRect(plateX + 2, decayY, decayW, 1);

        // Edge glow at SAVAGE+ (tier 2+) — subtle vignette around the whole screen.
        if (tier >= 2) {
            const edgeAlpha = 0.05 + tierPulse * 0.08 + Math.sin(this.gameTime * 6) * 0.01;
            ctx.fillStyle = `${glow}${edgeAlpha})`;
            ctx.fillRect(0, 0, NATIVE_WIDTH, 4);
            ctx.fillRect(0, NATIVE_HEIGHT - 4, NATIVE_WIDTH, 4);
            ctx.fillRect(0, 0, 4, NATIVE_HEIGHT);
            ctx.fillRect(NATIVE_WIDTH - 4, 0, 4, NATIVE_HEIGHT);
        }

        // Active combo HUD sparkles stream
        if (combo >= 3) {
            const spawnChance = 0.06 + tier * 0.05 + pulse * 0.20;
            if (Math.random() < spawnChance) {
                if (!this.hudParticles) this.hudParticles = [];
                this.hudParticles.push({
                    x: plateX + 2 + Math.random() * (plateW - 4),
                    y: plateY + plateH - 2,
                    vx: (Math.random() * 2 - 1) * 0.4,
                    vy: -0.3 - Math.random() * 0.6,
                    life: 0.6 + Math.random() * 0.5,
                    color,
                    size: Math.random() < 0.3 ? 2 : 1,
                });
            }
        }
    }

    _updateLoreReadout() {
        const r = this.activeLoreReadout;
        if (!r) return;
        // Decay via frame delta; the HUD is called once per render so use gameTime delta tracking.
        const now = this.gameTime;
        if (r._last === undefined) r._last = now;
        const dt = Math.max(0, now - r._last);
        r._last = now;
        r.timer = Math.max(0, r.timer - dt);
        if (r.timer <= 0) this.activeLoreReadout = null;
    }

    _drawLoreReadout(ctx) {
        const r = this.activeLoreReadout;
        if (!r) return;
        // Suppress while a dialog is open so the lore body doesn't bleed
        // through the dialog panel. Repro: listen to a memory tile, then
        // open an NPC dialog within the 7s readout timer — visible in
        // R9.5 harness screenshot 17 (Vess dialog had MEMORY OF SONG
        // text ghosting behind it).
        if (this.dialog) return;
        // Also yield to the important-toast banner ('THE TIDEWARDEN AWAKENS')
        // — the two center-screen panels printed on top of each other during
        // the boss intro (text-over-text, both unreadable). The readout timer
        // keeps ticking; the lore reappears once the banner clears.
        if (this.importantToastTimer > 0 && this.importantToast) return;
        const font = this.assets.pixelFont;
        const maxW = NATIVE_WIDTH - 40;
        const bodyLines = this._wrapPixelText(r.body, maxW - 10, 1);
        const titleW = font.measure(r.title, 1);
        const bodyLineWidths = bodyLines.map((l) => font.measure(l, 1));
        const contentW = Math.max(titleW + 12, ...bodyLineWidths, 120) + 12;
        const panelW = Math.min(NATIVE_WIDTH - 20, contentW);
        const panelH = 8 + bodyLines.length * 8 + 4;
        const panelX = Math.round((NATIVE_WIDTH - panelW) / 2);
        const panelY = NATIVE_HEIGHT - panelH - 60;

        const duration = Number.isFinite(r.duration) ? r.duration : 5;
        const elapsed = Math.max(0, duration - r.timer);
        const fadeIn = elapsed < 0.3 ? elapsed / 0.3 : 1;
        const fadeOut = r.timer < 0.5 ? r.timer / 0.5 : 1;
        const alpha = Math.max(0, Math.min(1, Math.min(fadeIn, fadeOut)));

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = 'rgba(7, 11, 19, 0.92)';
        ctx.fillRect(panelX, panelY, panelW, panelH);
        ctx.strokeStyle = 'rgba(169, 240, 255, 0.6)';
        ctx.lineWidth = 1;
        ctx.strokeRect(panelX + 0.5, panelY + 0.5, panelW - 1, panelH - 1);

        const titleX = panelX + Math.round((panelW - titleW) / 2);
        font.draw(ctx, r.title, titleX + 1, panelY + 3, { color: 'rgba(0,0,0,0.7)' });
        font.draw(ctx, r.title, titleX, panelY + 2, { color: '#ffd88a' });
        bodyLines.forEach((line, i) => {
            const lw = bodyLineWidths[i];
            const lx = panelX + Math.round((panelW - lw) / 2);
            font.draw(ctx, line, lx, panelY + 12 + i * 8, { color: '#e8f4ff' });
        });
        ctx.restore();
    }

    _drawShrineBuffs(ctx) {
        const p = this.player;
        const active = [];
        if (p.buffMightTimer > 0) active.push({ label: 'MIGHT', color: '#ff9a70', t: p.buffMightTimer });
        if (p.buffSwiftTimer > 0) active.push({ label: 'SWIFT', color: '#8effec', t: p.buffSwiftTimer });
        if (p.buffWardTimer > 0)  active.push({ label: 'WARD',  color: '#dff6ff', t: p.buffWardTimer });
        if (!active.length) return;

        const font = this.assets.pixelFont;
        // Stack buff pills vertically along the right edge, below the OBJECTIVE panel,
        // so they never overlap the player or the bottom hint / prompt row.
        const pillW = 52;
        const pillH = 10;
        const gap = 3;
        const rightEdge = NATIVE_WIDTH - 6;
        const baseY = this.bossState === 'fighting' ? 46 : 68;

        active.forEach((buff, i) => {
            const x = rightEdge - pillW;
            const y = baseY + i * (pillH + gap);
            const frac = Math.max(0, Math.min(1, buff.t / 25));
            // Looksmaxx (Agent 3, R12): buff pill polish — pulsing background,
            // additive outer glow at high time-left, and a fading-color warning
            // when the timer is in its last 5s. Adds a subtle blink at 2s.
            const lowTime = buff.t < 5;
            const blink = lowTime && Math.floor(this.gameTime * (buff.t < 2 ? 8 : 4)) % 2 === 0;
            const pulse = Math.sin(this.gameTime * 5 + i * 0.5) * 0.5 + 0.5;

            // Additive outer glow.
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const glowRgb = this._hexToRgb(buff.color);
            ctx.fillStyle = `rgba(${glowRgb}, ${0.10 + pulse * 0.08})`;
            ctx.fillRect(x - 3, y - 2, pillW + 6, pillH + 4);
            ctx.restore();

            ctx.fillStyle = lowTime
                ? (blink ? 'rgba(40, 8, 8, 0.92)' : 'rgba(7, 11, 19, 0.82)')
                : 'rgba(7, 11, 19, 0.82)';
            ctx.fillRect(x, y, pillW, pillH);
            ctx.strokeStyle = buff.color;
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 0.5, y + 0.5, pillW - 1, pillH - 1);

            const label = `${buff.label} ${Math.ceil(buff.t)}S`;
            const lw = font.measure(label, 1);
            const textColor = lowTime && blink ? '#ffffff' : buff.color;
            font.draw(ctx, label, x + Math.round((pillW - lw) / 2), y + 2, { color: textColor });

            ctx.fillStyle = buff.color;
            ctx.fillRect(x + 1, y + pillH - 1, Math.round((pillW - 2) * frac), 1);
        });
    }

    _hexToRgb(hex) {
        const h = (hex || '#ffffff').replace('#', '');
        const r = parseInt(h.substring(0, 2), 16);
        const g = parseInt(h.substring(2, 4), 16);
        const b = parseInt(h.substring(4, 6), 16);
        return `${r}, ${g}, ${b}`;
    }

    _drawBossHpBar(ctx) {
        const boss = this.sandwormBoss;
        if (!boss) return;
        const font = this.assets.pixelFont;
        const ratio = Math.max(0, Math.min(1, boss.health / boss.maxHealth));
        const barW = 180;
        const barH = 10;
        const x = Math.round((NATIVE_WIDTH - barW) / 2);
        const y = NATIVE_HEIGHT - 22;
        const pulse = Math.sin(this.gameTime * 6) * 0.5 + 0.5;

        // Looksmaxx (Agent 3, R12): low-HP warning — when boss is below 25%
        // HP, escalate the frame to a hotter red + pulse faster + add a
        // glow underlay so the player feels the kill window.
        const lowHp = ratio < 0.25;
        const dangerPulse = lowHp ? (Math.sin(this.gameTime * 12) * 0.5 + 0.5) : 0;

        // Backdrop frame
        ctx.fillStyle = 'rgba(7, 11, 19, 0.92)';
        ctx.fillRect(x - 3, y - 12, barW + 6, barH + 16);
        // Danger glow underlay (only when low HP).
        if (lowHp) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const dg = ctx.createRadialGradient(
                x + barW / 2, y + barH / 2, 4,
                x + barW / 2, y + barH / 2, barW * 0.7,
            );
            dg.addColorStop(0, `rgba(255, 100, 80, ${0.18 + dangerPulse * 0.20})`);
            dg.addColorStop(1, 'rgba(255, 80, 60, 0)');
            ctx.fillStyle = dg;
            ctx.fillRect(x - 60, y - 30, barW + 120, barH + 60);
            ctx.restore();
        }
        ctx.strokeStyle = lowHp
            ? `rgba(255, 80, 80, ${0.8 + dangerPulse * 0.2})`
            : `rgba(255, 120, 120, ${0.5 + pulse * 0.3})`;
        ctx.lineWidth = lowHp ? 1.4 : 1;
        ctx.strokeRect(x - 2.5, y - 11.5, barW + 5, barH + 15);

        // Label
        font.draw(ctx, 'SAND WORM', x, y - 10, { color: '#ffd2d2' });

        // Bar interior
        ctx.fillStyle = '#1a0e0e';
        ctx.fillRect(x, y, barW, barH);
        const visualRatio = this._visualSandwormHp ?? ratio;
        if (visualRatio > ratio) {
            ctx.fillStyle = '#6e0f0f';
            ctx.fillRect(x + 1, y + 1, Math.max(0, Math.round((barW - 2) * visualRatio)), barH - 2);
        }
        const fillW = Math.max(0, Math.round((barW - 2) * ratio));
        if (fillW > 0) {
            // Red gradient with hot streak
            const grad = ctx.createLinearGradient(x, y, x + fillW, y);
            grad.addColorStop(0, '#7a1010');
            grad.addColorStop(0.6, '#e23c3c');
            grad.addColorStop(1, '#ffb07a');
            ctx.fillStyle = grad;
            ctx.fillRect(x + 1, y + 1, fillW, barH - 2);
            ctx.fillStyle = `rgba(255, 230, 200, ${0.18 + pulse * 0.22})`;
            ctx.fillRect(x + 1, y + 1, fillW, 2);
            if (this.bossHpFlash > 0) {
                ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.65, this.bossHpFlash * 2.2)})`;
                ctx.fillRect(x + 1, y + 1, fillW, barH - 2);
            }
        }

        // Pips every 25% for visual cadence
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        for (let p = 1; p < 4; p++) {
            ctx.fillRect(x + Math.round((barW * p) / 4), y, 1, barH);
        }
    }

    _drawTidewardenHpBar(ctx) {
        const boss = this.tidewardenBoss;
        if (!boss) return;
        const font = this.assets.pixelFont;
        const ratio = Math.max(0, Math.min(1, boss.health / boss.maxHealth));
        const barW = 180;
        const barH = 10;
        const x = Math.round((NATIVE_WIDTH - barW) / 2);
        const y = NATIVE_HEIGHT - 22;
        const pulse = Math.sin(this.gameTime * 5.4) * 0.5 + 0.5;
        const phase2 = boss.phase >= 2;

        // Looksmaxx (Agent 3, R12): low-HP warning for Tidewarden phase 2.
        // Cyan-tinted (not red, to keep it aetheric) but with the same
        // escalation pattern as the sandworm bar.
        const lowHp = phase2 && ratio < 0.25;
        const dangerPulse = lowHp ? (Math.sin(this.gameTime * 11) * 0.5 + 0.5) : 0;

        // Backdrop frame — teal stroke when phase 2 so the player feels the shift.
        ctx.fillStyle = 'rgba(7, 14, 22, 0.92)';
        ctx.fillRect(x - 3, y - 12, barW + 6, barH + 16);
        if (lowHp) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const dg = ctx.createRadialGradient(
                x + barW / 2, y + barH / 2, 4,
                x + barW / 2, y + barH / 2, barW * 0.7,
            );
            dg.addColorStop(0, `rgba(127, 229, 255, ${0.20 + dangerPulse * 0.20})`);
            dg.addColorStop(1, 'rgba(127, 229, 255, 0)');
            ctx.fillStyle = dg;
            ctx.fillRect(x - 60, y - 30, barW + 120, barH + 60);
            ctx.restore();
        }
        ctx.strokeStyle = lowHp
            ? `rgba(190, 245, 255, ${0.85 + dangerPulse * 0.15})`
            : (phase2
                ? `rgba(127, 229, 255, ${0.55 + pulse * 0.3})`
                : `rgba(127, 200, 220, ${0.45 + pulse * 0.25})`);
        ctx.lineWidth = lowHp ? 1.4 : 1;
        ctx.strokeRect(x - 2.5, y - 11.5, barW + 5, barH + 15);

        const label = phase2 ? 'TIDEWARDEN: ORACLE' : 'TIDEWARDEN';
        font.draw(ctx, label, x, y - 10, { color: phase2 ? '#dffaff' : '#bde9ff' });

        ctx.fillStyle = '#0a141c';
        ctx.fillRect(x, y, barW, barH);
        const visualRatio = this._visualTidewardenHp ?? ratio;
        if (visualRatio > ratio) {
            ctx.fillStyle = phase2 ? '#15323c' : '#0a232f';
            ctx.fillRect(x + 1, y + 1, Math.max(0, Math.round((barW - 2) * visualRatio)), barH - 2);
        }
        const fillW = Math.max(0, Math.round((barW - 2) * ratio));
        if (fillW > 0) {
            const grad = ctx.createLinearGradient(x, y, x + fillW, y);
            grad.addColorStop(0, phase2 ? '#1a3a4a' : '#0d2a3a');
            grad.addColorStop(0.6, phase2 ? '#3aa4c0' : '#2c7a8a');
            grad.addColorStop(1, '#7fe5ff');
            ctx.fillStyle = grad;
            ctx.fillRect(x + 1, y + 1, fillW, barH - 2);
            ctx.fillStyle = `rgba(220, 250, 255, ${0.18 + pulse * 0.22})`;
            ctx.fillRect(x + 1, y + 1, fillW, 2);
        }

        // Phase-line marker at 50% so the player can read the transition.
        const midX = x + Math.round((barW - 2) * 0.5) + 1;
        ctx.fillStyle = phase2 ? 'rgba(127, 229, 255, 0.55)' : 'rgba(220, 250, 255, 0.6)';
        ctx.fillRect(midX, y - 2, 1, barH + 4);

        // Quarter pips
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        for (let p = 1; p < 4; p++) {
            if (p === 2) continue;
            ctx.fillRect(x + Math.round((barW * p) / 4), y, 1, barH);
        }

        // Phase-transition shield burst echo on the HP bar itself.
        if (boss.phaseTransitioning) {
            const t = 1 - (boss.phaseTransitionTimer / (boss.config.phaseTransitionDuration || 1.2));
            ctx.fillStyle = `rgba(127, 229, 255, ${0.5 - t * 0.4})`;
            ctx.fillRect(x, y, barW, barH);
        }
    }

    _drawSkillPointBeacon(ctx) {
        const font = this.assets.pixelFont;
        const pts = this.player.skillPoints;
        const pulse = Math.sin(this.gameTime * 5.2) * 0.5 + 0.5;
        // Round 6 — text was `K  /${pts} POINTS` which read visually as
        // "K slash 35 POINTS". Replaced the slash separator with a centered
        // dot so it reads "K, 35 POINTS" (still keeps K as the hotkey hint).
        // R9.5 — singular form was "K  NEW SKILL POINT" (18 chars wide),
        // which made the beacon end at native x=132 and overlap the right
        // HUD panel starting at x=116. The first 1-2 letters of the right
        // panel's "ESC MENU" + "M MAP" rows were covered, producing "FSC"
        // and "MAP" misreads. Shortened to "K  SKILL POINT" (14 chars).
        const text = pts > 1 ? `K  ${pts} POINTS` : 'K  SKILL POINT';
        const textW = font.measure(text, 1);
        const w = textW + 12;
        const h = 12;
        const x = 12;
        // Round 6 — y was hardcoded 54 from before the Aether Staff mana bar
        // pushed the HUD panel taller. Slide the beacon down 6 px when the
        // staff is unlocked so it sits beneath the panel instead of clipping
        // through the cooldown pips row.
        const hasStaff = this.player.hasWeapon && this.player.hasWeapon('aetherStaff');
        const y = (hasStaff ? 60 : 54);

        // Looksmaxx (Agent 3, R12): outer additive glow + a slow drifting
        // "available" sparkle behind the beacon — pull the eye toward the
        // skill point without being intrusive.
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(255, 222, 138, ${0.06 + pulse * 0.08})`;
        ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
        // Three slow-moving sparkles inside the beacon backing.
        for (let i = 0; i < 3; i++) {
            const phase = (this.gameTime * 0.35 + i * 0.34) % 1;
            const sx = x + 2 + phase * (w - 4);
            const sy = y + 2 + Math.sin(this.gameTime * 4 + i) * 1.5;
            ctx.fillStyle = `rgba(255, 250, 200, ${0.35 + pulse * 0.45})`;
            ctx.fillRect(Math.round(sx), Math.round(sy), 1, 1);
        }
        ctx.restore();

        ctx.fillStyle = `rgba(41, 25, 10, ${0.75 + pulse * 0.15})`;
        ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
        ctx.fillStyle = `rgba(255, 231, 138, ${0.35 + pulse * 0.45})`;
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = 'rgba(7, 11, 19, 0.85)';
        ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
        ctx.strokeStyle = `rgba(255, 231, 138, ${0.7 + pulse * 0.3})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
        font.draw(ctx, text, x + 6, y + 2, { color: '#ffe78a' });
    }

    _drawCooldownPip(ctx, x, y, label, fill, color) {
        const w = 38;
        const h = 6;
        const f = Math.max(0, Math.min(1, fill));
        const ready = f >= 1;
        const font = this.assets.pixelFont;

        // Looksmaxx (Agent 3, R12): track the just-finished moment so we can
        // play a brief "READY!" flash without modifying state outside this
        // call. Keyed by label so ATK and DSH track independently.
        if (!this._pipReadyFlash) this._pipReadyFlash = {};
        const prevReady = this._pipReadyFlashPrev?.[label];
        if (!this._pipReadyFlashPrev) this._pipReadyFlashPrev = {};
        if (ready && !prevReady) {
            this._pipReadyFlash[label] = 0.55;
        }
        this._pipReadyFlashPrev[label] = ready;
        if (this._pipReadyFlash[label] > 0) {
            this._pipReadyFlash[label] = Math.max(0, this._pipReadyFlash[label] - (this.dtLastFrame || 0.016) * 2.5);
        }
        const flash = this._pipReadyFlash[label] || 0;

        font.draw(ctx, label, x, y - 7, { color: ready ? color : '#75809a' });
        ctx.fillStyle = '#0c0f17';
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = ready ? color : '#3a3142';
        ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * f), h - 2);

        // Ready-flash: brief expanding outline + bright wash when freshly ready.
        if (flash > 0) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const ringPad = (1 - flash) * 4;
            ctx.strokeStyle = `rgba(255, 255, 255, ${flash * 0.9})`;
            ctx.lineWidth = 1;
            ctx.strokeRect(x - ringPad - 0.5, y - ringPad - 0.5, w + ringPad * 2 + 1, h + ringPad * 2 + 1);
            // Inner bright fill.
            ctx.fillStyle = `rgba(255, 255, 255, ${flash * 0.45})`;
            ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
            ctx.restore();
        }

        if (ready) {
            const pulse = 0.4 + 0.6 * (Math.sin(this.gameTime * 7) * 0.5 + 0.5);
            ctx.strokeStyle = color;
            ctx.globalAlpha = 0.35 + pulse * 0.4;
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
            ctx.globalAlpha = 1;
        } else {
            ctx.strokeStyle = '#1d2230';
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
        }
    }

    _drawLevelUpRings(ctx) {
        if (!this.levelUpRings || !this.levelUpRings.length) return;
        // Looksmaxx (Agent 3, R12): rings now layer THREE strokes (outer
        // soft + main gold + inner white) and use additive blend so they
        // pop against any background. Plus they push slightly outward as
        // they expand (radial bias) for a "blast" feel.
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const ring of this.levelUpRings) {
            if (ring.t < 0) continue;
            const u = Math.max(0, Math.min(1, ring.t / ring.maxT));
            const r = 6 + u * 64;
            const alpha = (1 - u) * 0.85;
            // Outer soft halo wider than main ring.
            ctx.strokeStyle = `rgba(255, 200, 90, ${alpha * 0.45})`;
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(ring.x, ring.y, r + 2, 0, Math.PI * 2);
            ctx.stroke();
            // Main gold body.
            ctx.strokeStyle = `rgba(255, 231, 138, ${alpha})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(ring.x, ring.y, r, 0, Math.PI * 2);
            ctx.stroke();
            // Inner white-hot crisp ring.
            ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.75})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(ring.x, ring.y, r - 2, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();
    }

    _drawXpPopups(ctx) {
        if (!this.xpPopups || this.xpPopups.length === 0) return;
        const font = this.assets.pixelFont;
        for (const p of this.xpPopups) {
            const t = 1 - Math.max(0, p.timer / p.maxTimer);
            const alpha = p.timer > 0.25 ? 1 : Math.max(0, p.timer / 0.25);
            const scale = p.isCombo ? 2 : 1;
            const yOff = Math.round(p.y - t * (p.isCombo ? 8 : 4));
            const xOff = Math.round(p.x - font.measure(p.text, scale) / 2);
            const color = p.isCombo ? '#ffd27b' : '#a6ffcb';
            // Looksmaxx (Agent 3, R12): combo XP popups get a brighter
            // ghost glow behind them since they're rarer + more impactful.
            if (p.isCombo && alpha > 0.5) {
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                font.draw(ctx, p.text, xOff - 1, yOff, { color: '#fff0a0', alpha: alpha * 0.4, scale });
                font.draw(ctx, p.text, xOff + 1, yOff, { color: '#fff0a0', alpha: alpha * 0.4, scale });
                font.draw(ctx, p.text, xOff, yOff - 1, { color: '#fff0a0', alpha: alpha * 0.4, scale });
                ctx.restore();
            }
            font.draw(ctx, p.text, xOff + 1, yOff + 1, { color: 'rgba(5, 10, 20, 0.75)', alpha, scale });
            font.draw(ctx, p.text, xOff, yOff, { color, alpha, scale });
        }
    }

    _drawLevelUpBanner(ctx) {
        const anim = this.levelUpAnim;
        if (!anim) return;
        const font = this.assets.pixelFont;

        const life = 1 - anim.timer / anim.maxTimer;
        const intro = Math.min(1, life / 0.18);
        const outro = anim.timer < 0.45 ? anim.timer / 0.45 : 1;
        const alpha = Math.max(0, Math.min(1, intro * outro));
        const pulse = Math.sin(this.gameTime * 9) * 0.5 + 0.5;

        const title = `LEVEL ${anim.level}!`;
        const bonus = anim.bonusText;
        const titleW = font.measure(title, 2);
        const bonusW = font.measure(bonus, 1);
        const boxW = Math.max(titleW, bonusW) + 28;
        const boxH = 38;
        const boxX = Math.round((NATIVE_WIDTH - boxW) / 2);
        const yOffset = Math.round((1 - intro) * -10);
        const boxY = Math.round(NATIVE_HEIGHT / 2 - boxH / 2 - 10) + yOffset;

        // continuous HUD sparkles rising from Level Up banner
        if (alpha > 0.2 && Math.random() < 0.18) {
            if (!this.hudParticles) this.hudParticles = [];
            this.hudParticles.push({
                x: boxX + Math.random() * boxW,
                y: boxY + boxH - 2,
                vx: (Math.random() * 2 - 1) * 0.35,
                vy: -0.3 - Math.random() * 0.5,
                life: 0.8 + Math.random() * 0.6,
                color: '#ffe78a',
                size: Math.random() < 0.35 ? 2 : 1,
            });
        }

        // aura glow behind banner
        const auraAlpha = alpha * (0.3 + pulse * 0.2);
        const grad = ctx.createRadialGradient(
            boxX + boxW / 2,
            boxY + boxH / 2,
            4,
            boxX + boxW / 2,
            boxY + boxH / 2,
            Math.max(boxW, boxH),
        );
        grad.addColorStop(0, `rgba(255, 236, 164, ${auraAlpha})`);
        grad.addColorStop(1, 'rgba(255, 236, 164, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, boxY - 24, NATIVE_WIDTH, boxH + 48);

        ctx.fillStyle = `rgba(7, 11, 19, ${0.82 * alpha})`;
        ctx.fillRect(boxX, boxY, boxW, boxH);
        ctx.strokeStyle = `rgba(255, 231, 138, ${(0.6 + pulse * 0.4) * alpha})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(boxX + 0.5, boxY + 0.5, boxW - 1, boxH - 1);

        font.draw(ctx, title, boxX + Math.round((boxW - titleW) / 2), boxY + 6, {
            color: '#ffe78a',
            scale: 2,
            alpha,
        });
        font.draw(ctx, bonus, boxX + Math.round((boxW - bonusW) / 2), boxY + 26, {
            color: '#a6ffcb',
            alpha,
        });

        if (anim.chainCount > 1) {
            const chainText = `x${anim.chainCount}`;
            const cw = font.measure(chainText, 1);
            font.draw(ctx, chainText, boxX + boxW - cw - 4, boxY + 4, {
                color: '#ffd1a4',
                alpha,
            });
        }
    }

    _drawQuestBeacon(ctx, x, y) {
        const pulse = Math.sin(this.gameTime * 4) * 0.5 + 0.5;
        ctx.fillStyle = `rgba(152, 255, 226, ${0.14 + pulse * 0.16})`;
        ctx.fillRect(x - 10, y - 28, 20, 20);
        ctx.fillStyle = '#f7f4b2';
        ctx.fillRect(x - 1, y - 24, 2, 10);
        ctx.fillRect(x - 4, y - 21, 8, 2);
    }

    _drawNpcQuestMarkers(ctx) {
        if (!this.npcs || !this.npcs.length) return;
        if (this._hudBiomeArrivedAt != null && this.gameTime - this._hudBiomeArrivedAt < 3.2) return;
        const font = this.assets.pixelFont;
        const pulse = Math.sin(this.gameTime * 5) * 0.5 + 0.5;
        for (const npc of this.npcs) {
            const state = this._npcQuestState(npc);
            if (!state || state === 'complete') continue;
            const label = state === 'ready' ? '!' : '?';
            const color = state === 'ready' ? '#ffe78a' : npc.accent;
            const x = Math.round(npc.cx - 4);
            const y = Math.round(npc.y - 13 - pulse * 2);
            ctx.fillStyle = `rgba(7, 11, 19, ${0.72 + pulse * 0.12})`;
            ctx.fillRect(x, y, 8, 9);
            ctx.strokeStyle = color;
            ctx.lineWidth = 1;
            ctx.strokeRect(x + 0.5, y + 0.5, 7, 8);
            font.draw(ctx, label, x + 2, y + 2, { color });
        }
    }

    _drawElaraMarker(ctx) {
        if (this._hudBiomeArrivedAt != null && this.gameTime - this._hudBiomeArrivedAt < 3.2) return;
        const font = this.assets.pixelFont;
        const label = 'ELARA';
        const textW = font.measure(label, 1);
        const boxW = textW + 10;
        const boxX = Math.round(this.elara.cx - boxW / 2);
        let boxY = Math.round(this.elara.y - 16);
        // Don't render the marker into the HUD band — when Elara is near the
        // top of the camera viewport, the world-space marker would otherwise
        // clip behind the LOCATION / OBJECTIVE panels. Drop the marker by a
        // safe amount in world coords; if she sits above the visible area
        // we already suppress via the camera bounds elsewhere.
        const screenY = boxY - this.camera.y;
        if (screenY < 64) {
            boxY = this.camera.y + 64;
        }
        const pulse = Math.sin(this.gameTime * 5.5) * 0.5 + 0.5;

        ctx.fillStyle = `rgba(7, 11, 19, ${0.72 + pulse * 0.08})`;
        ctx.fillRect(boxX, boxY, boxW, 10);
        ctx.strokeStyle = `rgba(255, 231, 138, ${0.4 + pulse * 0.35})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(boxX + 0.5, boxY + 0.5, boxW - 1, 9);
        font.draw(ctx, label, boxX + 5, boxY + 2, { color: '#ffe78a' });
    }

    _waypointLabel() {
        // Label that goes next to the off-screen arrow so the player knows
        // *what* it's pointing at, not just a direction. Synced with the
        // current quest focus — including the realm we're in. Elara lives
        // in Driftmere, so when we're elsewhere the label should point at
        // the way home (the return portal), not at Elara directly.
        if (!this.hasTalkedToElara) {
            return this.currentRealmId === 'driftmere' ? 'ELARA' : 'DRIFTMERE';
        }
        if (this.bossDefeated?.sandworm && !this.hasBoat) {
            return this.currentRealmId === 'driftmere' ? 'BOATMAN' : 'DRIFTMERE';
        }
        if (this.currentRealmId !== 'frontier') return 'GATE';
        if (!this.hasReachedCanyons) return 'CANYONS';
        if (!this.hasReachedSaltFlats) return 'SALT FLATS';
        if (!this.hasReachedTropics) return 'TROPICS';
        if (!this.hasLevelUpAbility) return 'RELIC';
        const sideQuestNpc = this._getTrackedSideQuestNpc();
        if (sideQuestNpc) return (sideQuestNpc.name || 'QUEST').toUpperCase();
        return '';
    }

    _drawOffscreenWaypointArrow(ctx) {
        // When the current quest focus is OUTSIDE the camera viewport, draw
        // a clear waypoint marker at the screen edge that points toward it.
        // Reads as "THE arrow" -- a deliberate UI chevron with a label,
        // soft glow, and steady pulse -- not a glitch.
        // Source: 2026-04-28 playtest, 5/6 humans confirmed 'where do I go'
        // as the top issue. Quality refined in same-day follow-up.
        const focus = this._currentQuestFocus();
        if (!focus) return;
        // Suppress while menus / dialogs / death are up so it doesn't clash.
        if (this.dialog || this.rewardPopup || this.worldMapOpen
            || this.deathState || this.skillTreeOpen || this.paused) return;
        // Suppress when Elara's in-world ELARA marker is already drawing —
        // _currentQuestFocus offsets her position by -6, which can flip the
        // off-screen test true while the marker is still visible, so both
        // would draw and produce a "double ELARA" near the screen edge.
        if (this.elara && !this.hasTalkedToElara) {
            const elaraSx = this.elara.cx - this.camera.x;
            const elaraSy = this.elara.y - this.camera.y;
            if (elaraSx >= -8 && elaraSx <= NATIVE_WIDTH + 8
                && elaraSy >= -8 && elaraSy <= NATIVE_HEIGHT + 8) return;
        }

        const sx = focus.x - this.camera.x;
        const sy = focus.y - this.camera.y;
        const margin = 18;
        const onScreen = sx >= margin && sx <= NATIVE_WIDTH - margin
            && sy >= margin && sy <= NATIVE_HEIGHT - margin;
        if (onScreen) return;

        const cx = NATIVE_WIDTH / 2;
        const cy = NATIVE_HEIGHT / 2;
        const dx = sx - cx;
        const dy = sy - cy;
        const angle = Math.atan2(dy, dx);

        // Project to the screen edge inset by `margin`. Use the smaller of
        // horizontal vs vertical scale so the arrow lands on the nearer edge.
        const halfW = NATIVE_WIDTH / 2 - margin;
        const halfH = NATIVE_HEIGHT / 2 - margin;
        const scale = Math.min(
            halfW / Math.max(0.0001, Math.abs(dx)),
            halfH / Math.max(0.0001, Math.abs(dy)),
        );
        const ax = Math.round(cx + dx * scale);
        const ay = Math.round(cy + dy * scale);

        const pulse = Math.sin(this.gameTime * 4.4) * 0.5 + 0.5;
        // Subtle bob along the pointing axis so the arrow feels alive.
        const bob = Math.sin(this.gameTime * 3.6) * 1.2;
        const bobX = Math.cos(angle) * bob;
        const bobY = Math.sin(angle) * bob;

        const accent = '#ffe78a';
        const accentDeep = '#ffb84a';

        // Soft amber glow under the arrow so it reads against any biome.
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const glow = ctx.createRadialGradient(ax + bobX, ay + bobY, 1, ax + bobX, ay + bobY, 18);
        glow.addColorStop(0, `rgba(255, 220, 140, ${(0.40 + pulse * 0.30).toFixed(3)})`);
        glow.addColorStop(0.55, `rgba(255, 180, 90, ${(0.18 + pulse * 0.12).toFixed(3)})`);
        glow.addColorStop(1, 'rgba(255, 180, 90, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(ax - 18, ay - 18, 36, 36);
        ctx.restore();

        // Pixel-art chevron: dark outline backing + bright fill + highlight.
        // Built as a stem + arrowhead so it reads clearly as a directional
        // pointer, not just a triangle.
        ctx.save();
        ctx.translate(ax + bobX, ay + bobY);
        ctx.rotate(angle);

        // Outline / shadow shape (slightly larger, darker)
        ctx.fillStyle = `rgba(7, 11, 19, ${(0.85 + pulse * 0.10).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(9, 0);            // tip
        ctx.lineTo(2, -6);
        ctx.lineTo(2, -3);
        ctx.lineTo(-7, -3);           // stem upper
        ctx.lineTo(-7, 3);            // stem lower
        ctx.lineTo(2, 3);
        ctx.lineTo(2, 6);
        ctx.closePath();
        ctx.fill();

        // Bright body
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(2, -5);
        ctx.lineTo(2, -2);
        ctx.lineTo(-6, -2);
        ctx.lineTo(-6, 2);
        ctx.lineTo(2, 2);
        ctx.lineTo(2, 5);
        ctx.closePath();
        ctx.fill();

        // Inner highlight along the spine for crisper pixel-art feel
        ctx.fillStyle = '#fff6d3';
        ctx.fillRect(-5, -1, 6, 1);
        ctx.fillStyle = accentDeep;
        ctx.fillRect(-5, 1, 6, 1);

        ctx.restore();

        // Target label next to the arrow so the player knows what it
        // points at. Position it perpendicular to the pointing direction,
        // biased toward screen center, so it sits BESIDE the arrow rather
        // than along its pointing axis (which would put text on top of
        // the chevron). Also shifted further from the arrow so the visual
        // gap reads as deliberate.
        const label = this._waypointLabel();
        if (label) {
            const font = this.assets?.pixelFont;
            if (font) {
                const labelW = font.measure(label, 1);
                const boxW = labelW + 6;
                const boxH = 9;
                // Determine which screen edge the arrow is closest to and
                // place the label inside the screen on the perpendicular
                // axis. Top edge -> label below; bottom -> above; left ->
                // right; right -> left. This avoids the arrow body
                // entirely and keeps the label fully on-screen.
                let lx;
                let ly;
                const distTop = ay - margin;
                const distBottom = (NATIVE_HEIGHT - margin) - ay;
                const distLeft = ax - margin;
                const distRight = (NATIVE_WIDTH - margin) - ax;
                const minDist = Math.min(distTop, distBottom, distLeft, distRight);
                const gap = 14;
                if (minDist === distTop) {
                    // arrow on top edge -> label below
                    lx = Math.round(ax - boxW / 2);
                    ly = Math.round(ay + gap);
                } else if (minDist === distBottom) {
                    // arrow on bottom edge -> label above
                    lx = Math.round(ax - boxW / 2);
                    ly = Math.round(ay - gap - boxH);
                } else if (minDist === distLeft) {
                    // arrow on left edge -> label to the right
                    lx = Math.round(ax + gap);
                    ly = Math.round(ay - boxH / 2);
                } else {
                    // arrow on right edge -> label to the left
                    lx = Math.round(ax - gap - boxW);
                    ly = Math.round(ay - boxH / 2);
                }
                // Clamp inside the screen edges so we never spill off — and
                // push below the HUD panel band (top ~60 px) so the label
                // never clashes with the LOCATION / OBJECTIVE columns.
                const HUD_BAND = 64;
                const clampedX = Math.max(2, Math.min(NATIVE_WIDTH - boxW - 2, lx));
                let clampedY = Math.max(2, Math.min(NATIVE_HEIGHT - boxH - 2, ly));
                if (clampedY < HUD_BAND) clampedY = HUD_BAND;
                ctx.fillStyle = `rgba(7, 11, 19, ${(0.82 + pulse * 0.10).toFixed(3)})`;
                ctx.fillRect(clampedX, clampedY, boxW, boxH);
                ctx.strokeStyle = `rgba(255, 222, 138, ${(0.50 + pulse * 0.30).toFixed(3)})`;
                ctx.lineWidth = 1;
                ctx.strokeRect(clampedX + 0.5, clampedY + 0.5, boxW - 1, boxH - 1);
                font.draw(ctx, label, clampedX + 3, clampedY + 2, { color: accent });
            }
        }
    }

    _drawPortalProximityBadge(ctx, portal) {
        const font = this.assets?.pixelFont;
        if (!font || !portal) return;
        const locked = !!portal.lockedReason;
        const label = locked ? 'SEALED' : 'E: ENTER';
        const textW = font.measure(label, 1);
        const boxW = textW + 10;
        // Drawn in screen space (no camera transform here -- the caller has
        // already ended the camera). Convert portal.cx/y to screen coords.
        const screenX = Math.round(portal.cx - this.camera.x - boxW / 2);
        const screenY = Math.round(portal.y - this.camera.y - 14);
        const pulse = Math.sin(this.gameTime * 5.5) * 0.5 + 0.5;

        ctx.fillStyle = `rgba(7, 11, 19, ${0.72 + pulse * 0.08})`;
        ctx.fillRect(screenX, screenY, boxW, 10);
        ctx.strokeStyle = locked
            ? `rgba(255, 126, 126, ${0.42 + pulse * 0.36})`
            : `rgba(142, 255, 236, ${0.4 + pulse * 0.4})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(screenX + 0.5, screenY + 0.5, boxW - 1, 9);
        font.draw(ctx, label, screenX + 5, screenY + 2, { color: locked ? '#ffb6a8' : '#8effec' });
    }

    // Tiny pixel weather glyph (cloud + drops, plus a bolt for storms) drawn
    // at HUD scale beside the region name. Pure canvas so no new asset.
    _drawWeatherGlyph(ctx, x, y, state) {
        const pulse = Math.sin(this.gameTime * 3) * 0.5 + 0.5;
        ctx.save();
        // Cloud: two stacked grey lozenges.
        ctx.fillStyle = 'rgba(150, 170, 196, 0.9)';
        ctx.fillRect(x + 1, y + 1, 7, 2);
        ctx.fillRect(x, y + 2, 9, 2);
        // Falling drops, animated by gameTime so they shimmer.
        const dropPhase = Math.floor(this.gameTime * 6) % 3;
        ctx.fillStyle = state === 'storm'
            ? `rgba(150, 210, 255, ${0.7 + pulse * 0.3})`
            : `rgba(120, 190, 255, ${0.55 + pulse * 0.25})`;
        for (let i = 0; i < 3; i++) {
            const dx = x + 1 + i * 3;
            const dy = y + 5 + ((i + dropPhase) % 3);
            ctx.fillRect(dx, dy, 1, 2);
        }
        // Storm: a small lightning bolt overlay.
        if (state === 'storm') {
            ctx.fillStyle = `rgba(255, 236, 150, ${0.6 + pulse * 0.4})`;
            ctx.fillRect(x + 4, y + 4, 1, 2);
            ctx.fillRect(x + 3, y + 6, 1, 1);
            ctx.fillRect(x + 4, y + 6, 1, 2);
        }
        ctx.restore();
    }

    _isInStillRoom() {
        if (this.currentRealmId !== 'submerged' || !this.player) return false;
        const col = Math.floor(this.player.cx / 16);
        const row = Math.floor(this.player.cy / 16);
        return (col >= 8 && col <= 16) && (row >= 48 && row <= 50);
    }

    _drawTidewornHud(ctx, font, biomeInfo) {
        const accent = biomeInfo.accent || '#7fe8f2';
        const weapon = this.player.currentWeapon
            ? this.player.currentWeapon()
            : { name: 'SHARDFANG', id: 'shardfang' };
        const hasStaff = this.player.hasWeapon && this.player.hasWeapon('aetherStaff');

        const drawFrame = (x, y, w, h, frameAccent = accent) => {
            const panel = ctx.createLinearGradient(x, y, x, y + h);
            panel.addColorStop(0, 'rgba(7, 18, 27, 0.94)');
            panel.addColorStop(1, 'rgba(4, 10, 18, 0.88)');
            ctx.fillStyle = panel;
            ctx.fillRect(x, y, w, h);
            ctx.strokeStyle = 'rgba(216, 255, 245, 0.20)';
            ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
            ctx.fillStyle = frameAccent;
            ctx.fillRect(x, y, 2, h);
            // Echo Compass corners: the north-east tick is intentionally
            // absent, the recurring visual signature of Zendoria's UI.
            ctx.fillRect(x + 5, y + 3, 4, 1);
            ctx.fillRect(x + 4, y + 4, 1, 4);
            ctx.fillRect(x + w - 9, y + h - 4, 4, 1);
            ctx.fillRect(x + w - 5, y + h - 8, 1, 4);
        };

        const leftX = 6;
        const leftY = 6;
        // Keep only fight-state information permanently visible. The weapon
        // name is already established by equip/loot feedback; repeating it as
        // the largest HUD word cost a quarter of the viewport in every frame.
        const leftW = 72;
        const leftH = 17;
        drawFrame(leftX, leftY, leftW, leftH);

        const weaponIcon = this.assets.weaponIcons?.[weapon.id] || this.assets.swordIcon;
        if (weaponIcon) ctx.drawImage(weaponIcon, leftX + 5, leftY + 3, 10, 10);

        const barX = leftX + 18;
        const barY = leftY + 3;
        const barW = 34;
        const hpPct = this.player.maxHealth > 0
            ? Math.max(0, Math.min(1, this.player.health / this.player.maxHealth))
            : 1;
        ctx.fillStyle = '#1c1720';
        ctx.fillRect(barX, barY, barW, 5);
        ctx.fillStyle = hpPct < 0.3 ? '#e86a8d' : '#c66a2b';
        ctx.fillRect(barX + 1, barY + 1, Math.round((barW - 2) * hpPct), 3);
        ctx.fillStyle = 'rgba(255, 238, 194, 0.48)';
        ctx.fillRect(barX + 1, barY + 1, Math.round((barW - 2) * hpPct), 1);
        font.draw(ctx, `${this.player.health}/${this.player.maxHealth}`, leftX + 55, leftY + 2, {
            color: hpPct < 0.3 ? '#ffd2dc' : '#f4c66a',
        });

        const attackReady = 1 - (this.player.attackCooldownTimer / Math.max(0.0001, this.player.attackCooldown));
        const dashReady = 1 - (this.player.dashCooldownTimer / Math.max(0.0001, this.player.dashCooldown));
        const pipY = leftY + 12;
        ctx.fillStyle = '#17242c';
        ctx.fillRect(leftX + 18, pipY, 14, 2);
        ctx.fillRect(leftX + 35, pipY, 14, 2);
        ctx.fillStyle = '#f4c66a';
        ctx.fillRect(leftX + 18, pipY, Math.round(14 * Math.max(0, Math.min(1, attackReady))), 1);
        ctx.fillStyle = '#66d7c4';
        ctx.fillRect(leftX + 35, pipY, Math.round(14 * Math.max(0, Math.min(1, dashReady))), 1);

        if (hasStaff) {
            const manaPct = this.player.maxMana > 0
                ? Math.max(0, Math.min(1, this.player.mana / this.player.maxMana))
                : 0;
            ctx.fillStyle = '#101a2a';
            ctx.fillRect(leftX + 52, pipY, 14, 2);
            ctx.fillStyle = '#7fe8f2';
            ctx.fillRect(leftX + 52, pipY, Math.round(14 * manaPct), 1);
        } else if (this.hasLevelUpAbility) {
            const xpPct = this.player.xpToNext > 0
                ? Math.max(0, Math.min(1, this.player.xp / this.player.xpToNext))
                : 0;
            ctx.fillStyle = '#182126';
            ctx.fillRect(leftX + 52, pipY, 14, 2);
            ctx.fillStyle = '#9b67d8';
            ctx.fillRect(leftX + 52, pipY, Math.round(14 * xpPct), 1);
        }

        if (!this.settings.quietUi && !this._isInStillRoom()) {
            const objectiveText = this._currentObjectiveText();
            if (this.lastObjectiveText !== null && this.lastObjectiveText !== objectiveText) {
                this.objectivePulseTimer = 2.5;
            }
            this.lastObjectiveText = objectiveText;
            const pulse = Math.max(0, Math.min(1, this.objectivePulseTimer / 2.5));
            // The quest thread is a toast when it changes, not a permanent
            // second title bar. Navigation already has a world-space beacon.
            if (pulse > 0) {
                const objectiveW = Math.min(188, NATIVE_WIDTH - leftW - 38);
                const objectiveH = 18;
                const objectiveX = NATIVE_WIDTH - objectiveW - 6;
                drawFrame(objectiveX, 6, objectiveW, objectiveH, '#f4c66a');
                const line = this._clampPixelText(`THREAD: ${objectiveText}`, objectiveW - 16);
                font.draw(ctx, line, objectiveX + 8, 11, { color: '#eefcf7' });
            }
        }

        // Region arrival card is transient; location identity comes from the
        // world itself after this beat instead of occupying the HUD forever.
        if (this._hudBiomeKey !== biomeInfo.key) {
            this._hudBiomeKey = biomeInfo.key;
            this._hudBiomeArrivedAt = this.gameTime;
        }
        const arrivalAge = this.gameTime - (this._hudBiomeArrivedAt ?? -99);
        const arrivalActive = !this.settings.quietUi && arrivalAge >= 0 && arrivalAge < 1.9;
        if (arrivalActive) {
            const descriptors = {
                driftmere: 'SEA-GLASS HAVEN',
                desert: 'THE AMBERWAKE',
                canyon: 'WIND-CUT REDSTONE',
                salt: 'GLASSREACH EXPANSE',
                tropics: 'MOON-LOTUS WETLAND',
                burnt: 'EMBER-SCARRED EAST',
                steppe: 'THE LAST WILD ROAD',
                ruins: 'DROWNED ASTRAL SANCTUM',
            };
            const alphaIn = Math.min(1, arrivalAge / 0.25);
            const alphaOut = Math.min(1, (1.9 - arrivalAge) / 0.48);
            const alpha = Math.max(0, Math.min(alphaIn, alphaOut));
            const title = biomeInfo.label || biomeInfo.hudLabel || 'ZENDORIA';
            const subtitle = descriptors[biomeInfo.key] || 'TIDEWORN FRONTIER';
            const cardW = Math.min(126, Math.max(font.measure(title, 1), font.measure(subtitle, 1)) + 12);
            // Keep location identity in a HUD-safe corner. A centered card
            // obscured the player, nearby threats, and the authored opening
            // composition on the first controllable seconds of every biome.
            const cardX = NATIVE_WIDTH - cardW - 6;
            const cardY = 27;
            ctx.save();
            ctx.globalAlpha = alpha;
            drawFrame(cardX, cardY, cardW, 18, accent);
            font.draw(ctx, title, cardX + Math.round((cardW - font.measure(title, 1)) / 2), cardY + 2, { color: '#d8fff5' });
            const subtitleLine = this._clampPixelText(subtitle, cardW - 12);
            font.draw(ctx, subtitleLine, cardX + Math.round((cardW - font.measure(subtitleLine, 1)) / 2), cardY + 9, { color: accent });
            ctx.restore();
        }
        this.lastTidewornHudPresentation = Object.freeze({
            persistent: Object.freeze({ x: leftX, y: leftY, w: leftW, h: leftH }),
            viewportShare: (leftW * leftH) / (NATIVE_WIDTH * NATIVE_HEIGHT),
            weaponNameRendered: false,
            arrivalActive,
            arrivalAge,
        });
    }

    _drawLandmarkDiscovery(ctx, font) {
        const discovery = this.landmarkDiscovery;
        if (!discovery) return;
        const age = this.gameTime - discovery.startedAt;
        if (age >= 3.4) {
            this.landmarkDiscovery = null;
            return;
        }
        const inAlpha = Math.min(1, age / 0.22);
        const outAlpha = Math.min(1, (3.4 - age) / 0.55);
        const alpha = Math.max(0, Math.min(inAlpha, outAlpha));
        const title = 'LANDMARK';
        const progress = discovery.milestone
            ? `SKILL AWAKENED  ${discovery.count}/${discovery.total}`
            : `ECHO ${discovery.count}/${discovery.total}`;
        const eyebrow = `${title}  ·  ${progress}`;
        const w = Math.min(
            NATIVE_WIDTH - 32,
            Math.max(font.measure(eyebrow, 1), font.measure(discovery.name, 1)) + 14,
        );
        const h = 18;
        // Place the compact card opposite the newly revealed subject. The old
        // centre-screen modal hid the very landmark it was celebrating.
        const focusScreenX = (Number.isFinite(discovery.focusX)
            ? (discovery.focusX - this.camera.x) / Math.max(0.001, this.camera.scale)
            : NATIVE_WIDTH / 2);
        const focusScreenY = (Number.isFinite(discovery.focusY)
            ? (discovery.focusY - this.camera.y) / Math.max(0.001, this.camera.scale)
            : NATIVE_HEIGHT / 2);
        const x = focusScreenX > NATIVE_WIDTH / 2 ? 6 : NATIVE_WIDTH - w - 6;
        const y = focusScreenY < NATIVE_HEIGHT / 2 ? NATIVE_HEIGHT - h - 18 : 44;
        ctx.save();
        ctx.globalAlpha = alpha;
        const panel = ctx.createLinearGradient(x, y, x, y + h);
        panel.addColorStop(0, 'rgba(7, 18, 27, 0.97)');
        panel.addColorStop(1, 'rgba(8, 16, 24, 0.92)');
        ctx.fillStyle = panel;
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = discovery.milestone ? '#f4c66a' : '#66d7c4';
        ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
        ctx.fillStyle = discovery.milestone ? '#f4c66a' : '#66d7c4';
        ctx.fillRect(x, y, 2, h);
        font.draw(ctx, eyebrow, x + Math.round((w - font.measure(eyebrow, 1)) / 2), y + 1, {
            color: discovery.milestone ? '#f4c66a' : '#78a96b',
        });
        font.draw(ctx, discovery.name, x + Math.round((w - font.measure(discovery.name, 1)) / 2), y + 9, { color: '#d8fff5' });
        ctx.restore();
    }

    _drawHUD(ctx) {
        const font = this.assets.pixelFont;
        const biomeInfo = this.world.getBiomeInfoAtWorld(this.player.cx, this.player.cy);
        const regionLabel = biomeInfo.hudLabel || this.world.realmLabel;

        // Dialogue and modal map states own the whole presentation layer.
        if (this.dialog || this.worldMapOpen || this.inventoryOpen || this.deathState) return;
        this._drawTidewornHud(ctx, font, biomeInfo);
        this._drawLandmarkDiscovery(ctx, font);

        // Legacy full-width panels are retained behind a dead branch for one
        // release while save/test fixtures migrate to the compact layout.
        if (false) {

        // Round 5 — HUD weapon strip is dynamic. Mana bar only appears once
        // the Aether Staff has been unlocked. Panel height grows accordingly.
        const weapon = this.player.currentWeapon ? this.player.currentWeapon() : { name: 'SHARDFANG', id: 'shardfang' };
        const hasStaff = this.player.hasWeapon && this.player.hasWeapon('aetherStaff');
        const panelH = (this.hasLevelUpAbility ? 54 : 44) + (hasStaff ? 6 : 0);
        const gradLeft = ctx.createLinearGradient(6, 6, 110, 6);
        gradLeft.addColorStop(0, 'rgba(10, 16, 28, 0.9)');
        gradLeft.addColorStop(0.7, 'rgba(8, 12, 22, 0.85)');
        gradLeft.addColorStop(1, 'rgba(6, 9, 16, 0.75)');
        ctx.fillStyle = gradLeft;
        ctx.fillRect(6, 6, 104, panelH);
        font.draw(ctx, regionLabel, 12, 10, { color: biomeInfo.accent || '#98ffe0' });
        // Weather glyph next to the region name — only when it's actually
        // raining/storming, so the living-world weather sim is PERCEIVED
        // (clear weather draws nothing, keeping the HUD clean). Suppressed
        // under quiet-UI.
        if (this.ecosystem && !this.settings.quietUi) {
            const wState = this.ecosystem.weather.state;
            if (wState === 'rain' || wState === 'storm') {
                this._drawWeatherGlyph(ctx, 12 + font.measure(regionLabel, 1) + 5, 8, wState);
            }
        }
        font.draw(ctx, weapon.name || 'SHARDFANG', 12, 20, { color: '#d6e9ff' });
        
        const weaponIcon = (this.assets.weaponIcons && this.assets.weaponIcons[weapon.id]) || this.assets.swordIcon;
        if (weaponIcon) {
            const pulse = this.weaponIconPulse || 0;
            // Looksmaxx (Agent 3, R12): bigger pop curve + 4-bolt starburst
            // behind the icon at peak pulse. Reads as 'weapon energized'
            // for the first ~0.25s after swap.
            const scale = 1.0 + pulse * 0.55;
            // Looksmaxx (Agent 3, R12): idle weapon bob — subtle ±1px sin
            // wobble so the icon never sits perfectly still. Makes the
            // HUD feel alive at all times.
            const idleBob = Math.round(Math.sin(this.gameTime * 2.4) * 0.8);
            ctx.save();
            ctx.translate(90 + 8, 10 + 8 + idleBob);
            // Starburst behind the icon — only at high pulse.
            if (pulse > 0.4) {
                const burstAlpha = (pulse - 0.4) * 1.6;
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                ctx.strokeStyle = `rgba(255, 240, 200, ${burstAlpha})`;
                ctx.lineWidth = 1;
                for (let b = 0; b < 4; b++) {
                    const ang = (b / 4) * Math.PI * 2 + Math.PI / 4;
                    const r0 = 6;
                    const r1 = 13;
                    ctx.beginPath();
                    ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
                    ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
                    ctx.stroke();
                }
                ctx.restore();
            }
            ctx.scale(scale, scale);
            if (pulse > 0) {
                // Stronger halo + outline ring at peak.
                ctx.fillStyle = `rgba(141, 255, 226, ${0.45 * pulse})`;
                ctx.beginPath();
                ctx.arc(0, 0, 11, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = `rgba(255, 255, 255, ${0.7 * pulse})`;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(0, 0, 9, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.drawImage(weaponIcon, -8, -8, 16, 16);
            ctx.restore();
        }

        const barX = 12;
        const barY = 31;
        const barW = 78;
        const hpPct = this.player.maxHealth > 0 ? this.player.health / this.player.maxHealth : 1;
        ctx.fillStyle = '#211923';
        ctx.fillRect(barX, barY, barW, 5);
        
        const hpFlash = this.hpDamageFlash || 0;
        const hpFull = hpPct >= 0.99;
        const hpLow = hpPct < 0.3;
        const hpPulse = (hpLow || hpFull) ? Math.sin(this.gameTime * (hpLow ? 8 : 3)) * 0.5 + 0.5 : 0;
        const hpColor = hpFlash > 0
            ? (Math.floor(this.gameTime * 24) % 2 === 0 ? '#ffffff' : '#ff4d4d')
            : (hpFull ? '#ff9b78' : '#ef7d57');
        if (this._visualPlayerHp !== undefined && this._visualPlayerHp > hpPct) {
            ctx.fillStyle = '#b13e34';
            ctx.fillRect(barX + 1, barY + 1, Math.max(0, (barW - 2) * this._visualPlayerHp), 3);
        }
        ctx.fillStyle = hpColor;
        ctx.fillRect(barX + 1, barY + 1, Math.max(0, (barW - 2) * hpPct), 3);
        // Looksmaxx (Agent 3, R12): full-HP gentle pale top-edge highlight
        // (signals 'you're at max') + low-HP escalating shimmer.
        if (hpFull) {
            ctx.fillStyle = `rgba(255, 220, 180, ${0.35 + hpPulse * 0.25})`;
            ctx.fillRect(barX + 1, barY + 1, barW - 2, 1);
        } else if (hpLow) {
            ctx.fillStyle = `rgba(255, 80, 60, ${0.4 + hpPulse * 0.4})`;
            ctx.fillRect(barX + 1, barY + 1, Math.max(0, (barW - 2) * hpPct), 1);
        }
        // Looksmaxx (Agent 3, R12): damage flash now also draws a brief
        // expanding red outline around the HP bar + a softer red wash
        // above and below the bar so the hit feedback isn't lost when
        // glance-scanning the HUD during combat.
        if (hpFlash > 0) {
            const t = hpFlash; // 1 -> 0
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = `rgba(255, 80, 80, ${0.8 * t})`;
            ctx.lineWidth = 1;
            ctx.strokeRect(barX - 1, barY - 1, barW + 2, 7);
            ctx.fillStyle = `rgba(255, 80, 80, ${0.35 * t})`;
            ctx.fillRect(barX - 2, barY - 2, barW + 4, 1);
            ctx.fillRect(barX - 2, barY + 6, barW + 4, 1);
            ctx.restore();
        }
        font.draw(ctx, 'HP', 93, 29, { color: '#fff6d3' });

        // Mana bar — only when Aether Staff is unlocked, drawn directly below HP.
        let nextBarY = barY + 8;
        if (hasStaff) {
            const mY = barY + 7;
            ctx.fillStyle = '#10182a';
            ctx.fillRect(barX, mY, barW, 5);
            const manaPct = this.player.maxMana > 0 ? (this.visualMana || this.player.mana) / this.player.maxMana : 0;
            // Looksmaxx (Agent 3, R12): mana low warning — color shifts to
            // dim+desat blue when below 25% (can't cast), brighter cyan
            // when full, and pulses subtly when right at the threshold.
            const isLow = manaPct < 0.25;
            const isFull = manaPct >= 0.99;
            const manaPulse = Math.sin(this.gameTime * 5) * 0.5 + 0.5;
            let manaColor = '#5dbcff';
            if (isLow) {
                manaColor = `rgb(${Math.round(70 + manaPulse * 30)}, ${Math.round(110 + manaPulse * 40)}, ${Math.round(160 + manaPulse * 40)})`;
            } else if (isFull) {
                manaColor = '#a4ddff';
            }
            ctx.fillStyle = manaColor;
            ctx.fillRect(barX + 1, mY + 1, Math.max(0, (barW - 2) * Math.min(1, manaPct)), 3);
            // Top-edge bright stripe (matches HP bar style).
            ctx.fillStyle = isFull
                ? `rgba(255, 255, 255, ${0.5 + manaPulse * 0.3})`
                : `rgba(200, 230, 255, ${0.3 + manaPulse * 0.15})`;
            ctx.fillRect(barX + 1, mY + 1, Math.max(0, (barW - 2) * Math.min(1, manaPct)), 1);
            // FULL halo: when mana hits cap, brief outline pop.
            if (isFull) {
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                ctx.strokeStyle = `rgba(164, 221, 255, ${0.55 + manaPulse * 0.30})`;
                ctx.lineWidth = 1;
                ctx.strokeRect(barX - 0.5, mY - 0.5, barW + 1, 6);
                ctx.restore();
            }
            font.draw(ctx, 'MP', 93, mY - 2, { color: '#a4ddff' });
            nextBarY = mY + 8;
        }

        if (this.hasLevelUpAbility) this._drawExpBar(ctx, barX, nextBarY, barW);

        // Combo meter is now drawn as a big centered widget — see _drawComboMeter.

        // Cooldown pips: attack on the left, dash on the right.
        const pipY = 6 + panelH - 9;
        this._drawCooldownPip(ctx, 12, pipY, 'ATK',
            1 - (this.player.attackCooldownTimer / Math.max(0.0001, this.player.attackCooldown)),
            '#ffd773');
        this._drawCooldownPip(ctx, 56, pipY, 'DSH',
            1 - (this.player.dashCooldownTimer / Math.max(0.0001, this.player.dashCooldown)),
            '#8effec');

        const objectiveText = this._currentObjectiveText();
        // Detect objective change so the panel can flash to draw the player's
        // eye. Three humans (Mom, Victor, Cheese) reported losing track of
        // 'where to go next' at transitions. P0-3 from round 3 playtest.
        if (this.lastObjectiveText !== null && this.lastObjectiveText !== objectiveText) {
            this.objectivePulseTimer = 2.5;
        }
        this.lastObjectiveText = objectiveText;
        const objectiveLines = this._wrapPixelText(objectiveText, 122);
        // 'ESC MENU' reminder is only useful before the player has opened the
        // menu once. After they've used Esc, they know it's there, and the HUD
        // gets cleaner without the redundant prompt. Source: P1-6 from the
        // 2026-04-26 playtest meta-analysis (hardcore-sim HUD critique).
        const actionRows = this.hasOpenedPauseMenu ? [] : ['ESC MENU'];
        const unlockedRows = [];
        if (this.hasMap) unlockedRows.push('M MAP');
        if (this.hasLevelUpAbility) unlockedRows.push('K SKILLS');
        if (unlockedRows.length) actionRows.push(unlockedRows.join(' / '));
        const objectiveStartY = 19;
        const objectiveLineH = 9;
        const actionStartY = objectiveStartY + objectiveLines.length * objectiveLineH + 1;
        const actionLineH = 8;
        const rightPanelH = Math.max(34, actionStartY - 6 + actionRows.length * actionLineH + 4);

        // Pulse: bright glow border + bright text while objectivePulseTimer > 0.
        const pulseStrength = Math.max(0, Math.min(1, this.objectivePulseTimer / 2.5));
        const pulseFlash = pulseStrength > 0
            ? Math.sin(this.gameTime * 8) * 0.5 + 0.5
            : 0;
        if (!this._isInStillRoom()) {
            const gradRight = ctx.createLinearGradient(116, 6, 250, 6);
            gradRight.addColorStop(0, 'rgba(10, 16, 28, 0.9)');
            gradRight.addColorStop(0.7, 'rgba(8, 12, 22, 0.85)');
            gradRight.addColorStop(1, 'rgba(6, 9, 16, 0.75)');
            ctx.fillStyle = gradRight;
            ctx.fillRect(116, 6, 134, rightPanelH);
            if (pulseStrength > 0) {
                // Looksmaxx (Agent 3, R12): expanded objective-pulse glow.
                // The existing 1px stroke stays as the base, but we now layer
                // an outer additive wash and a soft corner-flare so the
                // change-of-objective event reads at a glance even if the
                // player wasn't looking at the panel.
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                ctx.fillStyle = `rgba(255, 222, 138, ${0.06 + pulseFlash * 0.10 * pulseStrength})`;
                ctx.fillRect(114, 4, 138, rightPanelH + 4);
                ctx.restore();
                ctx.strokeStyle = `rgba(255, 222, 138, ${0.45 + pulseFlash * 0.55 * pulseStrength})`;
                ctx.lineWidth = 1;
                ctx.strokeRect(116.5, 6.5, 133, rightPanelH - 1);
                // Corner flare ticks (top-left + top-right) for a small
                // "ATTENTION" marker. Faded by pulseStrength so they only
                // appear during active change-flash window.
                const tickAlpha = (0.5 + pulseFlash * 0.5) * pulseStrength;
                ctx.fillStyle = `rgba(255, 240, 180, ${tickAlpha})`;
                ctx.fillRect(116, 6, 3, 1);
                ctx.fillRect(116, 6, 1, 3);
                ctx.fillRect(247, 6, 3, 1);
                ctx.fillRect(249, 6, 1, 3);
            }
            const headerColor = pulseStrength > 0
                ? (pulseFlash > 0.5 ? '#ffe78a' : '#fff1b5')
                : '#fff1b5';
            font.draw(ctx, 'OBJECTIVE', 122, 10, { color: headerColor });
            const bodyColor = pulseStrength > 0
                ? (pulseFlash > 0.5 ? '#fff6d3' : '#f1f5ff')
                : '#f1f5ff';
            objectiveLines.forEach((line, index) => {
                font.draw(ctx, line, 122, objectiveStartY + index * objectiveLineH, { color: bodyColor });
            });
            actionRows.forEach((line, index) => {
                font.draw(ctx, line, 122, actionStartY + index * actionLineH, {
                    color: index === actionRows.length - 1 && unlockedRows.length ? '#8effec' : '#97b6cf',
                });
            });
        }

        }

        if (this.hasLevelUpAbility && this.player.skillPoints > 0) {
            this._drawSkillPointBeacon(ctx);
        }

        if (this.bossState === 'fighting' && this.sandwormBoss) {
            this._drawBossHpBar(ctx);
        }
        if (this.tidewardenBoss && this.tidewardenBoss.isAlive() && !this.tidewardenBoss.lurking) {
            this._drawTidewardenHpBar(ctx);
        }

        if (this.player.comboCount >= 3) this._drawComboMeter(ctx);

        this._drawShrineBuffs(ctx);
        // Looksmaxx (Agent 3, R12): quest beacon arrow. Drawn during normal
        // HUD pass — points at the current objective target whether it's
        // on-screen (floating chevron above) or off-screen (edge arrow).
        // Skip while dialog / reward / map / dying / boss-intro banner (its
        // destination label bled above 'THE TIDEWARDEN AWAKENS').
        if (!this.dialog && !this.rewardPopup && !this.worldMapOpen && !this.deathState
            && !(this.cinematic && this.cinematic.active)
            && !(this.importantToastTimer > 0 && this.importantToast)) {
            this._drawObjectiveArrow(ctx);
        }
        this._updateLoreReadout();
        this._drawLoreReadout(ctx);

        // Hide the bottom hint when any other bottom-of-screen element could overlap it:
        // the enemy nameplate (bottom-right) or an interact prompt (y = NATIVE_HEIGHT - 40).
        const enemyNearby = this.enemies.some((enemy) => {
            if (!enemy.isAlive()) return false;
            const dx = enemy.cx - this.player.cx;
            const dy = enemy.cy - this.player.cy;
            return dx * dx + dy * dy <= 88 * 88;
        });
        // Once any enemy has come within range of the player, latch the
        // hasSeenEnemy flag so the combat-coaching line stays appropriate
        // even after the enemy moves out of range or dies.
        if (enemyNearby) this.hasSeenEnemy = true;
        const interactPromptActive = !this.dialog && !this.rewardPopup && !this.worldMapOpen && !this.deathState && (
            this._playerNearElara() ||
            this._playerNearTombstone() ||
            this._playerNearBoatman() ||
            this._playerNearBoat() ||
            this.ridingBoat ||
            (this._playerNearTreasureChest() && !this.hasLevelUpAbility) ||
            this._getNearbyShrine() ||
            this._getNearbyAetherFont() ||
            this._getNearbyMnemoforge() ||
            this._getNearbyLoreStone() ||
            this._getNearbyNpc() ||
            this._getNearbyPortal() ||
            this.activeLoreReadout
        );
        const bossActive = this.bossState === 'preparing' || this.bossState === 'fighting';
        // Banner visibility logic, updated 2026-04-28 round 4 follow-up:
        //   - Pre-Elara: directive banner says FIND ELARA. Persists.
        //   - Post-Elara, still in driftmere: directive banner switches to
        //     ENTER THE AMBERWAKE GATE. Persists. (Mom's playtest got stuck
        //     at the portal trying to figure out how to use it; the arrow
        //     + banner together close that gap.)
        //   - Once the player crosses the portal (currentRealmId='frontier'):
        //     fall back to the short-fade movement/combat hints so the HUD
        //     stops shouting once the player is clearly oriented.
        this._directiveBannerTopY = null;
        const inDriftmerePreFrontier = this.currentRealmId === 'driftmere';
        const directivePhase = !this.hasTalkedToElara
            ? 'find-elara'
            : (inDriftmerePreFrontier ? 'enter-portal' : null);
        // Let the region arrival card finish before onboarding speaks. This
        // keeps the first controllable frame from stacking three UI panels.
        const onboardingArrival = this._hudBiomeArrivedAt ?? this.biomeArrivalTime ?? -999;
        const onboardingClear = this.gameTime - onboardingArrival >= 3.2;
        const showPersistentDirective = onboardingClear && directivePhase !== null && this.gameTime < 8;
        const showShortHint = onboardingClear && !showPersistentDirective && this.gameTime < 10;
        // Also yield the bottom directive strip to the boss-intro banner, for
        // consistency with the nameplate/arrow/lore suppression (M2). Rare in
        // practice — the directive strip only shows in the early tutorial — but
        // keeps the boss banner uncontested everywhere.
        const importantBannerUp = this.importantToastTimer > 0 && this.importantToast;
        if (this.settings.showHints && !enemyNearby && !interactPromptActive && !bossActive
            && !importantBannerUp
            && (showPersistentDirective || showShortHint)) {
            if (showPersistentDirective) {
                // Modern UI banner: dark gradient panel + slim amber accent
                // stripe on the left edge + subtle pulse on the border.
                // Sized dynamically to whichever line is longer so future
                // copy changes don't need width tuning.
                const pulse = Math.sin(this.gameTime * 4) * 0.5 + 0.5;
                const alpha = 0.92;
                const headlineByPhase = {
                    // Mirrors _currentObjectiveText wording exactly — testers
                    // read 'FIND ELARA' below and 'TALK TO ELARA' above as two
                    // different instructions.
                    'find-elara':  'OBJECTIVE: TALK TO ELARA',
                    'enter-portal': 'OBJECTIVE: ENTER AMBERWAKE GATE',
                };
                const subByPhase = {
                    'find-elara':  'MOVE WITH WASD. FOLLOW THE ARROW.',
                    'enter-portal': 'FOLLOW ARROW. PRESS E TO ENTER.',
                };
                const head = headlineByPhase[directivePhase];
                const sub = subByPhase[directivePhase];
                const headW = font.measure(head, 1);
                const subW = font.measure(sub, 1);
                const innerW = Math.max(headW, subW);
                // Padding: 8 px content padding + 3 px accent stripe on
                // the left = 11 px chrome on left, 8 px on right -> 19 px
                // chrome total. Cap to NATIVE_WIDTH - 24 so the box
                // never touches the screen edges.
                const boxW = Math.min(NATIVE_WIDTH - 24, innerW + 19);
                const boxH = 22;
                const boxX = Math.round((NATIVE_WIDTH - boxW) / 2);
                const boxY = NATIVE_HEIGHT - boxH - 6;
                this._directiveBannerTopY = boxY;

                // Gradient panel for a more "modern" surface than flat fill.
                const panel = ctx.createLinearGradient(boxX, boxY, boxX, boxY + boxH);
                panel.addColorStop(0, 'rgba(12, 18, 32, 0.94)');
                panel.addColorStop(1, 'rgba(6, 9, 18, 0.96)');
                ctx.fillStyle = panel;
                ctx.fillRect(boxX, boxY, boxW, boxH);

                // Slim amber accent stripe on the left edge -- a single
                // graphic detail that immediately reads as deliberate UI.
                const stripe = ctx.createLinearGradient(boxX, boxY, boxX, boxY + boxH);
                stripe.addColorStop(0, '#ffd258');
                stripe.addColorStop(1, '#c97f1e');
                ctx.fillStyle = stripe;
                ctx.fillRect(boxX, boxY, 3, boxH);

                // Subtle outer border, gently pulsing.
                ctx.strokeStyle = `rgba(255, 222, 138, ${(0.32 + pulse * 0.22).toFixed(3)})`;
                ctx.lineWidth = 1;
                ctx.strokeRect(boxX + 0.5, boxY + 0.5, boxW - 1, boxH - 1);

                // Text: headline in amber, sub in cool white. Both centered
                // within the content area (right of the accent stripe).
                const contentX = boxX + 3;
                const contentW = boxW - 3;
                const headX = contentX + Math.round((contentW - headW) / 2);
                const subX = contentX + Math.round((contentW - subW) / 2);
                font.draw(ctx, head, headX, boxY + 4, { color: '#ffe78a', alpha });
                font.draw(ctx, sub, subX, boxY + 13, { color: '#cfe8ff', alpha: 0.88 });
            } else {
                const alpha = this.gameTime < 7 ? 1 : 1 - (this.gameTime - 7) / 3;
                // Show the combat hint only after the player has actually been
                // near an enemy. Pre-encounter, combat coaching is noise.
                const showCombatLine = this.hasSeenEnemy;
                const bannerH = showCombatLine ? 18 : 10;
                ctx.fillStyle = `rgba(7, 11, 19, ${0.78 * alpha})`;
                ctx.fillRect(42, NATIVE_HEIGHT - (showCombatLine ? 24 : 16), 174, bannerH);
                font.draw(ctx, 'MOVE WITH WASD OR ARROWS.', 48, NATIVE_HEIGHT - (showCombatLine ? 21 : 13), { color: '#eef6ff', alpha });
                if (showCombatLine) {
                    font.draw(ctx, 'STEP IN, STRIKE, BACK OFF.', 48, NATIVE_HEIGHT - 12, { color: '#97b6cf', alpha });
                }
            }
        }

        if (this.toastTimer > 0 && this.toast) {
            // Large Text accessibility: render the standard toast at 2x scale.
            // This is the most reactive HUD channel; bumping it lets players
            // who can't comfortably read 1x pixel font still parse feedback
            // without forcing a HUD redesign for the rest of the layout.
            const toastScale = this.settings.largeText ? 2 : 1;
            const lineH = toastScale === 2 ? 16 : 8;
            const maxToastW = NATIVE_WIDTH - 20;
            const lines = this._wrapPixelText(this.toast, maxToastW - 12, toastScale);
            const lineWidths = lines.map((l) => font.measure(l, toastScale));
            const toastWidth = Math.max(90, Math.max(...lineWidths) + 12);
            const toastH = 4 + lines.length * lineH;
            const toastX = Math.round((NATIVE_WIDTH - toastWidth) / 2);
            const beaconActive = this.hasLevelUpAbility && this.player.skillPoints > 0;
            const hudBottom = 68;
            const toastBaseY = beaconActive ? Math.max(hudBottom + 8, 78) : (this.hasLevelUpAbility ? Math.max(hudBottom, 64) : hudBottom);

            // Looksmaxx (Agent 3, R12): slide-in + alpha curve. Toast rises
            // 8px on appearance and fades out smoothly in the last 0.32s
            // of its life rather than vanishing on a flag flip. Total life
            // is whatever was set (toastTimer), so longer toasts spend more
            // time at full visibility.
            // We don't know maxTimer here (one number), so derive: appear
            // animates over first 0.18s, vanish over last 0.32s.
            const remain = this.toastTimer;
            const appearProgress = Math.min(1, (1.0 - Math.min(1, remain / 1.0)) / 0.18); // bogus; we want different
            // Compute appear progress: if toastTimer >= (full - 0.18), still appearing.
            // Heuristic: any toast appearing in last 1.4s + remain > 1.2 → still appearing.
            // Simpler: use saturate(1 - remain - 0.6) for fade OUT, saturate((life - remain) / 0.18) for fade IN.
            // We don't have life, so use a fade-in via "first 0.18s after spawn" cached on this.toast.
            if (this._toastShown !== this.toast) {
                this._toastShown = this.toast;
                this._toastAge = 0;
            }
            this._toastAge = (this._toastAge || 0) + (this.dtLastFrame || 0.016);
            const appearT = Math.min(1, this._toastAge / 0.18);
            const appearEase = appearT * appearT * (3 - 2 * appearT);
            const fadeOut = Math.min(1, remain / 0.32);
            const fadeEase = fadeOut * fadeOut * (3 - 2 * fadeOut);
            const alpha = appearEase * fadeEase;
            const slideY = Math.round((1 - appearEase) * 8); // start 8px lower, slide up
            const toastY = toastBaseY + slideY;

            ctx.save();
            ctx.globalAlpha = alpha;
            // Soft outer glow behind the toast.
            ctx.fillStyle = 'rgba(141, 247, 210, 0.10)';
            ctx.fillRect(toastX - 4, toastY - 2, toastWidth + 8, toastH + 4);
            ctx.fillStyle = 'rgba(7, 11, 19, 0.82)';
            ctx.fillRect(toastX, toastY, toastWidth, toastH);
            // Thin accent rule on the left edge for a HUD chip read.
            ctx.fillStyle = 'rgba(141, 247, 210, 0.85)';
            ctx.fillRect(toastX, toastY, 1, toastH);
            lines.forEach((line, i) => {
                const lw = lineWidths[i];
                font.draw(ctx, line, toastX + Math.round((toastWidth - lw) / 2), toastY + 2 + i * lineH, { color: '#8df7d2', scale: toastScale, alpha });
            });
            ctx.restore();
        } else if (this._toastShown && this.toastTimer <= 0) {
            this._toastShown = null;
            this._toastAge = 0;
        }

        // Important toast: center-screen, 2x scale, drop shadow, high-contrast
        // background. Used for must-read prompts (e.g. boatman gating). Source:
        // P0-5 from 2026-04-26 playtest meta-analysis.
        if (this.importantToastTimer > 0 && this.importantToast) {
            const scale = 2;
            const maxW = NATIVE_WIDTH - 24;
            const lines = this._wrapPixelText(this.importantToast, maxW - 24, scale);
            const lineWidths = lines.map((l) => font.measure(l, scale));
            const widest = Math.max(...lineWidths);
            const boxW = Math.max(140, widest + 24);
            const lineH = 18;
            const boxH = 12 + lines.length * lineH;
            const boxX = Math.round((NATIVE_WIDTH - boxW) / 2);
            const boxY = Math.round((NATIVE_HEIGHT - boxH) / 2 - 8);

            // Looksmaxx (Agent 3, R12): importantToast banner now slides in
            // from the top, holds at center, and has a warm halo behind it.
            // The 'THE TIDEWARDEN AWAKENS' moment finally lands like a
            // Souls-style boss intro card.
            if (this._importantToastShown !== this.importantToast) {
                this._importantToastShown = this.importantToast;
                this._importantToastAge = 0;
            }
            this._importantToastAge = (this._importantToastAge || 0) + (this.dtLastFrame || 0.016);
            const introT = Math.min(1, this._importantToastAge / 0.4);
            const introEase = introT * introT * (3 - 2 * introT);
            const slideY = Math.round((1 - introEase) * -20);
            const drawY = boxY + slideY;
            const fadeOut = Math.min(1, this.importantToastTimer / 0.5);
            const fadeEase = fadeOut * fadeOut * (3 - 2 * fadeOut);
            const alpha = introEase * fadeEase;
            const pulse = Math.sin(this.gameTime * 4) * 0.5 + 0.5;

            ctx.save();
            ctx.globalAlpha = alpha;
            // Halo behind banner.
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const halo = ctx.createRadialGradient(
                NATIVE_WIDTH / 2, drawY + boxH / 2, 8,
                NATIVE_WIDTH / 2, drawY + boxH / 2, boxW * 0.8,
            );
            halo.addColorStop(0, `rgba(255, 180, 100, ${0.32 + pulse * 0.10})`);
            halo.addColorStop(1, 'rgba(255, 180, 100, 0)');
            ctx.fillStyle = halo;
            ctx.fillRect(0, drawY - 20, NATIVE_WIDTH, boxH + 40);
            ctx.restore();
            // Solid backing for legibility against any biome background.
            ctx.fillStyle = 'rgba(2, 4, 10, 0.92)';
            ctx.fillRect(boxX - 2, drawY - 2, boxW + 4, boxH + 4);
            ctx.fillStyle = '#3a1410';
            ctx.fillRect(boxX, drawY, boxW, boxH);
            ctx.strokeStyle = `rgba(255, 184, 102, ${0.7 + pulse * 0.3})`;
            ctx.lineWidth = 1;
            ctx.strokeRect(boxX + 0.5, drawY + 0.5, boxW - 1, boxH - 1);
            // Corner accent ticks (Souls-style).
            ctx.fillStyle = `rgba(255, 220, 130, ${0.85 + pulse * 0.15})`;
            ctx.fillRect(boxX, drawY, 4, 1);
            ctx.fillRect(boxX, drawY, 1, 4);
            ctx.fillRect(boxX + boxW - 4, drawY, 4, 1);
            ctx.fillRect(boxX + boxW - 1, drawY, 1, 4);
            ctx.fillRect(boxX, drawY + boxH - 1, 4, 1);
            ctx.fillRect(boxX, drawY + boxH - 4, 1, 4);
            ctx.fillRect(boxX + boxW - 4, drawY + boxH - 1, 4, 1);
            ctx.fillRect(boxX + boxW - 1, drawY + boxH - 4, 1, 4);
            lines.forEach((line, i) => {
                const lw = lineWidths[i];
                const lineX = boxX + Math.round((boxW - lw) / 2);
                const lineY = drawY + 6 + i * lineH;
                font.draw(ctx, line, lineX + 1, lineY + 1, { color: 'rgba(0, 0, 0, 0.7)', scale });
                font.draw(ctx, line, lineX, lineY, { color: '#ffe78a', scale });
            });
            ctx.restore();
        } else if (this._importantToastShown && this.importantToastTimer <= 0) {
            this._importantToastShown = null;
            this._importantToastAge = 0;
        }

        this._nearbyPanelTopY = null;
        const panelEnemies = [...this.enemies].sort((a, b) => {
            const locked = this._hudTargetEnemy;
            if (a === locked && b !== locked) return -1;
            if (b === locked && a !== locked) return 1;
            const adx = a.cx - this.player.cx;
            const ady = a.cy - this.player.cy;
            const bdx = b.cx - this.player.cx;
            const bdy = b.cy - this.player.cy;
            return adx * adx + ady * ady - (bdx * bdx + bdy * bdy);
        });
        for (const enemy of panelEnemies) {
            if (!enemy.isAlive()) continue;
            // Bosses have their own center-screen bar — the nearby panel
            // double-displayed the Tidewarden and collided with its bar.
            if (enemy === this.sandwormBoss || enemy === this.tidewardenBoss) continue;
            const dx = enemy.cx - this.player.cx;
            const dy = enemy.cy - this.player.cy;
            const lockGrace = enemy === this._hudTargetEnemy
                && this.gameTime < (this._hudTargetLockUntil || 0);
            if (!lockGrace && dx * dx + dy * dy > 88 * 88) continue;
            // Discovery and travel should not summon a full combat panel just
            // because an idle creature happens to be nearby (or hidden behind
            // a tall foreground prop).  Panels belong to an actual exchange:
            // a locked target, an alert/attack state, or a wounded enemy.
            const engaged = lockGrace
                || enemy.health < enemy.maxHealth
                || ['attack', 'windup', 'stunned', 'hurt'].includes(enemy.state)
                || enemy.attackTimer > 0
                || enemy.stunTimer > 0
                || enemy.hitFlashTimer > 0
                || enemy.flashTimer > 0;
            if (!engaged) continue;
            const enemyScreenX = enemy.cx - (this.camera?.x || 0);
            const enemyScreenY = enemy.cy - (this.camera?.y || 0);
            if (enemyScreenX < -16 || enemyScreenX > NATIVE_WIDTH + 16
                || enemyScreenY < 20 || enemyScreenY > NATIVE_HEIGHT + 16) continue;

            const label = enemy.hudLabel || 'ENEMY';
            const panelW = Math.max(112, font.measure(label, 1) + 27);
            const panelX = NATIVE_WIDTH - panelW - 6;
            const barW = panelW - 24;
            const hpFrac = enemy.health / Math.max(1, enemy.maxHealth);
            // Yield upward when a boss bar occupies the bottom-center strip
            // (boss bars span y = H-34..H-6; the panel previously overlapped).
            const bossBarVisible = (this.bossState === 'fighting' && this.sandwormBoss)
                || (this.tidewardenBoss && this.tidewardenBoss.state !== 'dead');
            const panelTop = bossBarVisible ? NATIVE_HEIGHT - 26 - 30 : NATIVE_HEIGHT - 26;
            this._nearbyPanelTopY = panelTop;

            // Looksmaxx (Agent 3, R12): enemy panel low-HP pulse + golden
            // accent for amber-rare enemies. Reads as 'this one is worth
            // the kill' or 'it's about to die'.
            const lowHp = hpFrac < 0.3;
            const isGolden = enemy.isGolden;
            const pulse = lowHp ? (Math.sin(this.gameTime * 12) * 0.5 + 0.5) : 0;
            const borderAlpha = lowHp
                ? `rgba(255, 80, 80, ${0.55 + pulse * 0.35})`
                : (isGolden ? 'rgba(255, 200, 90, 0.65)' : 'rgba(141, 247, 210, 0.4)');

            ctx.fillStyle = 'rgba(7, 11, 19, 0.88)';
            ctx.fillRect(panelX, panelTop, panelW, 18);
            ctx.strokeStyle = borderAlpha;
            ctx.lineWidth = 1;
            ctx.strokeRect(panelX + 0.5, panelTop + 0.5, panelW - 1, 17);
            const labelColor = isGolden ? '#ffe78a' : '#a6ffcb';
            font.draw(ctx, label, panelX + 6, panelTop + 2, { color: labelColor });
            ctx.fillStyle = '#2b1a24';
            ctx.fillRect(panelX + 6, panelTop + 14, barW, 5);
            const barColor = lowHp ? (pulse > 0.5 ? '#ffffff' : '#ff6b6b') : '#79ff9b';
            ctx.fillStyle = barColor;
            ctx.fillRect(panelX + 7, panelTop + 15, Math.max(0, (barW - 2) * hpFrac), 3);
            break;
        }

        if (this.hudParticles && this.hudParticles.length > 0) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (let i = this.hudParticles.length - 1; i >= 0; i--) {
                const p = this.hudParticles[i];
                p.x += p.vx;
                p.y += p.vy;
                p.life -= this.dtLastFrame || 0.016;
                if (p.life <= 0) {
                    this.hudParticles.splice(i, 1);
                    continue;
                }
                const alpha = Math.min(1, p.life / 0.3);
                ctx.fillStyle = p.color;
                ctx.globalAlpha = alpha;
                ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
            }
            ctx.restore();
        }
    }

    _getMapMarkers() {
        const markers = this.world.getMapMarkers()
            .filter((marker) => marker.type !== 'relic' || !this.hasLevelUpAbility)
            .map((marker) => ({ ...marker }));
        if (this.tombstone) {
            markers.push({
                type: 'tombstone',
                x: this.tombstone.cx,
                y: this.tombstone.cy,
            });
        }
        if (this.hasMap) {
            for (const npc of (this.npcs || [])) {
                const questState = this._npcQuestState(npc);
                markers.push({
                    type: questState === 'ready' ? 'npcReady' : questState === 'complete' ? 'npcComplete' : 'npc',
                    x: npc.cx,
                    y: npc.cy,
                    label: npc.name,
                });
            }
        }
        // Round 5 (CC-12) — Tovin's tide-road waypoints render ONLY
        // when his quest is complete (Tovin sets `.used = true` on his
        // NPC state). Round 4's dialog rewrite stopped promising these;
        // R5 actually ships them. They show with a distinctive lantern
        // hue to read as "the cartographer's chart, not the world's".
        const tovinNpc = (this.npcs || []).find((n) => n.id === 'tovin-tide-cartographer');
        const tovinDone = !!(tovinNpc && tovinNpc.used);
        const tovinWaypoints = this.world.tovinRouteWaypoints || [];
        if (tovinDone && tovinWaypoints.length) {
            for (const wp of tovinWaypoints) {
                markers.push({
                    type: 'lighthouse', // reuse lighthouse hue (#fff2a0)
                    x: wp.x,
                    y: wp.y,
                    label: wp.label,
                });
            }
        }
        return markers;
    }

    _markerRevealed(marker) {
        if (!this.fogMask || !this.world) return true;
        // Always reveal the player's current location markers (camp/portal) — they're
        // navigational anchors and the player can't exist in an unseen tile anyway.
        // For everything else, show only once the pin's tile has been explored.
        if (marker.type === 'camp' || marker.type === 'portal') return true;
        const TILE_SZ = 16;
        const col = Math.max(0, Math.min(this.world.cols - 1, Math.floor(marker.x / TILE_SZ)));
        const row = Math.max(0, Math.min(this.world.rows - 1, Math.floor(marker.y / TILE_SZ)));
        return !!this.fogMask[row * this.world.cols + col];
    }

    _drawMinimap(ctx, x, y, w, h) {
        // Parchment-style thumbnail + interior crescents hinting at both islands.
        ctx.fillStyle = 'rgba(7, 11, 19, 0.82)';
        ctx.fillRect(x, y, w, h);

        ctx.fillStyle = '#3b5a74';
        ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
        // water
        ctx.fillStyle = '#12476a';
        ctx.fillRect(x + 1, y + 1, w - 2, h - 2);

        const worldW = this.world.pixelW;
        const worldH = this.world.pixelH;
        const innerW = w - 4;
        const innerH = h - 4;

        // Sample the terrain map into the minimap for a real silhouette.
        const colsPerPx = this.world.cols / innerW;
        const rowsPerPx = this.world.rows / innerH;
        for (let py = 0; py < innerH; py++) {
            const row = Math.min(this.world.rows - 1, Math.floor(py * rowsPerPx));
            for (let px = 0; px < innerW; px++) {
                const col = Math.min(this.world.cols - 1, Math.floor(px * colsPerPx));
                const tile = this.world.map[row][col];
                if (tile === 0 || tile === 1) continue;
                const biomeKey = this.world.getBiomeKeyAt(col, row);
                if (biomeKey === 'canyon') {
                    ctx.fillStyle = tile === 2
                        ? '#e88f66'
                        : tile === 5
                            ? '#c86f4c'
                            : (tile === 4 ? '#5d2e38' : '#9f523e');
                } else if (biomeKey === 'driftmere') {
                    ctx.fillStyle = tile === 2
                        ? '#6cb483'
                        : tile === 5
                            ? '#9b8764'
                            : (tile === 4 ? '#315845' : '#4c8d63');
                } else if (biomeKey === 'salt') {
                    ctx.fillStyle = tile === 2
                        ? '#f3fbff'
                        : tile === 5
                            ? '#b9dfff'
                            : (tile === 4 ? '#d9c39d' : '#dce8f3');
                } else if (biomeKey === 'tropics') {
                    ctx.fillStyle = tile === 2
                        ? '#53bf73'
                        : tile === 5
                            ? '#7cb484'
                            : (tile === 4 ? '#1f6941' : '#319160');
                } else {
                    ctx.fillStyle = tile === 2
                        ? '#d9c28a'
                        : tile === 5
                            ? '#b08a62'
                            : (tile === 4 ? '#9f7846' : '#c99d5a');
                }
                ctx.fillRect(x + 2 + px, y + 2 + py, 1, 1);
            }
        }

        // Fog veil over unseen tiles (sample per minimap pixel).
        if (this.fogMask) {
            for (let py = 0; py < innerH; py++) {
                const row = Math.min(this.world.rows - 1, Math.floor(py * rowsPerPx));
                for (let px = 0; px < innerW; px++) {
                    const col = Math.min(this.world.cols - 1, Math.floor(px * colsPerPx));
                    if (this.fogMask[row * this.world.cols + col]) continue;
                    ctx.fillStyle = 'rgba(8, 6, 14, 0.88)';
                    ctx.fillRect(x + 2 + px, y + 2 + py, 1, 1);
                }
            }
        }

        for (const marker of this._getMapMarkers()) {
            if (!this._markerRevealed(marker)) continue;
            const tx = x + 2 + Math.round((marker.x / worldW) * innerW);
            const ty = y + 2 + Math.round((marker.y / worldH) * innerH);
            ctx.fillStyle = marker.type === 'camp'
                ? '#ffe29b'
                : marker.type === 'portal'
                    ? '#8fe0ff'
                : marker.type === 'canyon'
                    ? '#ff9b75'
                    : marker.type === 'salt'
                        ? '#d9f6ff'
                        : marker.type === 'tropics'
                            ? '#6fffd5'
                            : marker.type === 'npcReady'
                                ? '#ffe78a'
                                : marker.type === 'npcComplete'
                                    ? '#7b8b94'
                                    : marker.type === 'npc'
                                        ? '#f6a7ff'
                            : '#f6a7ff';
            ctx.fillRect(tx - 1, ty - 1, 3, 3);
            ctx.fillStyle = '#101726';
            ctx.fillRect(tx, ty, 1, 1);
        }

        // Player marker (pulses)
        const pulse = Math.sin(this.gameTime * 5) * 0.5 + 0.5;
        const mx = x + 2 + Math.round((this.player.cx / worldW) * innerW);
        const my = y + 2 + Math.round((this.player.cy / worldH) * innerH);
        ctx.fillStyle = `rgba(255, 255, 140, ${0.55 + pulse * 0.45})`;
        ctx.fillRect(mx - 1, my - 1, 3, 3);
        ctx.fillStyle = '#ffffd5';
        ctx.fillRect(mx, my, 1, 1);

        ctx.strokeStyle = 'rgba(255, 224, 156, 0.65)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

        // "MAP / M" label strip at the bottom so the player learns the hotkey.
        const font = this.assets.pixelFont;
        const label = 'M';
        const lw = font.measure(label, 1);
        ctx.fillStyle = 'rgba(7, 11, 19, 0.72)';
        ctx.fillRect(x + w - lw - 4, y + h - 9, lw + 3, 8);
        font.draw(ctx, label, x + w - lw - 2, y + h - 8, { color: '#ffe78a' });
    }

    _getWorldMapCache() {
        if (this.worldMapCache) return this.worldMapCache;
        const canvas = document.createElement('canvas');
        canvas.width = this.world.pixelW;
        canvas.height = this.world.pixelH;
        const offCtx = canvas.getContext('2d');
        offCtx.imageSmoothingEnabled = false;
        // Render the whole world at native resolution so it reads exactly
        // like the outside view — just bigger, since the map shows the
        // entire island instead of a camera slice.
        this.world.drawGround(offCtx, 0, 0, this.world.pixelW, this.world.pixelH, 0);
        for (const prop of this.world.decorProps) {
            this.world.drawProp(offCtx, prop);
        }
        for (const structure of this.world.structures) {
            this.world.drawStructure(offCtx, structure, 0);
        }
        this.world.drawLandmarks(offCtx, 0);
        this.worldMapCache = canvas;
        return canvas;
    }

    _worldMapMarkerStyle(type) {
        const styles = {
            camp: { color: '#8fffe1', dark: '#072d36', halo: 'rgba(143, 255, 225, 0.38)', shape: 'camp', speed: 4.2 },
            portal: { color: '#8fe0ff', dark: '#061b38', halo: 'rgba(104, 222, 255, 0.42)', shape: 'portal', speed: 5.8 },
            canyon: { color: '#ff9a70', dark: '#402015', halo: 'rgba(255, 154, 112, 0.24)', shape: 'flag', speed: 3.6 },
            salt: { color: '#dff6ff', dark: '#233447', halo: 'rgba(223, 246, 255, 0.22)', shape: 'flag', speed: 3.6 },
            tropics: { color: '#6fffd5', dark: '#103926', halo: 'rgba(111, 255, 213, 0.25)', shape: 'flag', speed: 3.6 },
            relic: { color: '#ffe78a', dark: '#443412', halo: 'rgba(255, 231, 138, 0.36)', shape: 'relic', speed: 5.2 },
            tombstone: { color: '#d8e2ff', dark: '#26314a', halo: 'rgba(216, 226, 255, 0.30)', shape: 'tombstone', speed: 2.6 },
            lighthouse: { color: '#fff2a0', dark: '#443712', halo: 'rgba(255, 242, 160, 0.34)', shape: 'lighthouse', speed: 4.6 },
            wreck: { color: '#c4a078', dark: '#382817', halo: 'rgba(196, 160, 120, 0.22)', shape: 'wreck', speed: 2.8 },
            watchtower: { color: '#c8ffb0', dark: '#203c1c', halo: 'rgba(200, 255, 176, 0.28)', shape: 'watchtower', speed: 4.0 },
            stones: { color: '#bba67a', dark: '#342c1b', halo: 'rgba(187, 166, 122, 0.20)', shape: 'stones', speed: 2.4 },
            desert: { color: '#ffd27b', dark: '#493218', halo: 'rgba(255, 210, 123, 0.24)', shape: 'flag', speed: 3.2 },
            ruins: { color: '#f6a7ff', dark: '#3a1d46', halo: 'rgba(246, 167, 255, 0.30)', shape: 'ruins', speed: 4.8 },
            burnt: { color: '#ff7a4a', dark: '#40160d', halo: 'rgba(255, 122, 74, 0.26)', shape: 'flag', speed: 4.4 },
            steppe: { color: '#c8b06a', dark: '#363019', halo: 'rgba(200, 176, 106, 0.22)', shape: 'flag', speed: 3.2 },
            npc: { color: '#f6a7ff', dark: '#351943', halo: 'rgba(246, 167, 255, 0.24)', shape: 'npc', speed: 3.8 },
            npcReady: { color: '#ffe78a', dark: '#483615', halo: 'rgba(255, 231, 138, 0.45)', shape: 'questReady', speed: 6.2 },
            npcComplete: { color: '#7b8b94', dark: '#1c252d', halo: 'rgba(170, 196, 205, 0.16)', shape: 'questDone', speed: 2.2 },
        };
        return styles[type] || { color: '#eaf2ff', dark: '#1a2230', halo: 'rgba(234, 242, 255, 0.22)', shape: 'diamond', speed: 3.4 };
    }

    _drawWorldMapMarker(ctx, marker, tx, ty, worldMode) {
        const style = this._worldMapMarkerStyle(marker.type);
        const seed = marker.x * 0.031 + marker.y * 0.047;
        const pulse = Math.sin(this.gameTime * style.speed + seed) * 0.5 + 0.5;
        const sizeBoost = worldMode ? 0 : 1;
        const glowSize = 4 + sizeBoost + Math.round(pulse * 2);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.25 + pulse * 0.28;
        ctx.fillStyle = style.halo;
        ctx.fillRect(tx - glowSize, ty - 1, glowSize * 2 + 1, 3);
        ctx.fillRect(tx - 1, ty - glowSize, 3, glowSize * 2 + 1);
        ctx.globalAlpha = 1;
        ctx.restore();

        ctx.fillStyle = 'rgba(4, 7, 14, 0.82)';
        ctx.fillRect(tx - 4 - sizeBoost, ty - 4 - sizeBoost, 9 + sizeBoost * 2, 9 + sizeBoost * 2);

        switch (style.shape) {
            case 'portal':
                ctx.fillStyle = style.color;
                ctx.fillRect(tx - 3, ty - 3, 7, 1);
                ctx.fillRect(tx - 3, ty + 3, 7, 1);
                ctx.fillRect(tx - 3, ty - 2, 1, 5);
                ctx.fillRect(tx + 3, ty - 2, 1, 5);
                ctx.fillStyle = style.dark;
                ctx.fillRect(tx - 1, ty - 1, 3, 3);
                ctx.fillStyle = pulse > 0.55 ? '#ffffff' : '#baf3ff';
                ctx.fillRect(tx, ty - 3, 1, 1);
                ctx.fillRect(tx + 3, ty, 1, 1);
                ctx.fillRect(tx, ty + 3, 1, 1);
                ctx.fillRect(tx - 3, ty, 1, 1);
                break;
            case 'camp':
                ctx.fillStyle = style.color;
                ctx.fillRect(tx - 1, ty - 4, 3, 1);
                ctx.fillRect(tx - 2, ty - 3, 5, 1);
                ctx.fillRect(tx - 3, ty - 2, 7, 4);
                ctx.fillStyle = style.dark;
                ctx.fillRect(tx - 1, ty - 1, 3, 3);
                ctx.fillStyle = '#ffe78a';
                ctx.fillRect(tx + 3, ty + 2, 1, 1);
                break;
            case 'flag':
                ctx.fillStyle = style.color;
                ctx.fillRect(tx - 3, ty - 4, 1, 8);
                ctx.fillRect(tx - 2, ty - 4, 5, 1);
                ctx.fillRect(tx - 2, ty - 3, 4, 2);
                ctx.fillStyle = style.dark;
                ctx.fillRect(tx - 1, ty - 2, 2, 1);
                break;
            case 'relic':
                ctx.fillStyle = style.color;
                ctx.fillRect(tx, ty - 4, 1, 1);
                ctx.fillRect(tx - 2, ty - 3, 5, 1);
                ctx.fillRect(tx - 3, ty - 2, 7, 3);
                ctx.fillRect(tx - 2, ty + 1, 5, 1);
                ctx.fillRect(tx, ty + 2, 1, 2);
                ctx.fillStyle = '#fffef0';
                ctx.fillRect(tx, ty - 1, 1, 1);
                break;
            case 'tombstone':
                ctx.fillStyle = style.color;
                ctx.fillRect(tx - 2, ty - 4, 5, 1);
                ctx.fillRect(tx - 3, ty - 3, 7, 6);
                ctx.fillRect(tx - 2, ty + 3, 5, 1);
                ctx.fillStyle = style.dark;
                ctx.fillRect(tx - 1, ty - 1, 3, 1);
                ctx.fillRect(tx, ty, 1, 2);
                break;
            case 'lighthouse':
                ctx.fillStyle = style.color;
                ctx.fillRect(tx - 1, ty - 4, 3, 8);
                ctx.fillRect(tx - 3, ty - 2, 7, 1);
                ctx.fillRect(tx - 2, ty + 3, 5, 1);
                ctx.fillStyle = pulse > 0.45 ? '#ffffff' : '#ffe78a';
                ctx.fillRect(tx - 3, ty - 4, 7, 1);
                break;
            case 'wreck':
                ctx.fillStyle = style.color;
                ctx.fillRect(tx - 4, ty - 1, 7, 3);
                ctx.fillRect(tx - 2, ty - 3, 2, 2);
                ctx.fillStyle = style.dark;
                ctx.fillRect(tx + 1, ty, 2, 1);
                break;
            case 'watchtower':
                ctx.fillStyle = style.color;
                ctx.fillRect(tx - 3, ty - 4, 7, 2);
                ctx.fillRect(tx - 2, ty - 1, 1, 5);
                ctx.fillRect(tx + 2, ty - 1, 1, 5);
                ctx.fillRect(tx - 3, ty + 3, 7, 1);
                break;
            case 'stones':
                ctx.fillStyle = style.color;
                ctx.fillRect(tx - 4, ty, 3, 4);
                ctx.fillRect(tx - 1, ty - 3, 3, 7);
                ctx.fillRect(tx + 2, ty - 1, 3, 5);
                break;
            case 'ruins':
                ctx.fillStyle = style.color;
                ctx.fillRect(tx - 3, ty - 3, 7, 2);
                ctx.fillRect(tx - 3, ty, 2, 4);
                ctx.fillRect(tx + 2, ty, 2, 4);
                ctx.fillStyle = style.dark;
                ctx.fillRect(tx, ty, 1, 4);
                break;
            case 'questReady':
                ctx.fillStyle = style.color;
                ctx.fillRect(tx - 1, ty - 4, 3, 6);
                ctx.fillRect(tx - 2, ty + 3, 5, 1);
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(tx, ty - 3, 1, 3);
                ctx.fillRect(tx, ty + 2, 1, 1);
                break;
            case 'questDone':
                ctx.fillStyle = style.color;
                ctx.fillRect(tx - 3, ty - 3, 7, 7);
                ctx.fillStyle = '#dff6ff';
                ctx.fillRect(tx - 2, ty, 2, 1);
                ctx.fillRect(tx, ty + 1, 1, 1);
                ctx.fillRect(tx + 1, ty - 1, 2, 1);
                break;
            case 'npc':
                ctx.fillStyle = style.color;
                ctx.fillRect(tx - 2, ty - 4, 5, 5);
                ctx.fillRect(tx - 3, ty + 1, 7, 3);
                ctx.fillStyle = style.dark;
                ctx.fillRect(tx - 1, ty - 2, 1, 1);
                ctx.fillRect(tx + 1, ty - 2, 1, 1);
                break;
            default:
                ctx.fillStyle = style.color;
                ctx.fillRect(tx, ty - 4, 1, 1);
                ctx.fillRect(tx - 2, ty - 3, 5, 1);
                ctx.fillRect(tx - 3, ty - 2, 7, 5);
                ctx.fillRect(tx - 2, ty + 3, 5, 1);
                ctx.fillStyle = style.dark;
                ctx.fillRect(tx - 1, ty - 1, 3, 3);
                break;
        }
    }

    _drawWorldMap(ctx) {
        const font = this.assets.pixelFont;
        const biomeInfo = this.world.getBiomeInfoAtWorld(this.player.cx, this.player.cy);

        ctx.fillStyle = 'rgba(3, 5, 10, 0.92)';
        ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);

        const padX = 10;
        const topPad = 20;
        const bottomPad = 18;
        const frameX = padX;
        const frameY = topPad;
        const frameW = NATIVE_WIDTH - padX * 2;
        const frameH = NATIVE_HEIGHT - topPad - bottomPad;

        // Parchment frame.
        ctx.fillStyle = '#1d1624';
        ctx.fillRect(frameX - 3, frameY - 3, frameW + 6, frameH + 6);
        ctx.fillStyle = '#3e2d1c';
        ctx.fillRect(frameX - 2, frameY - 2, frameW + 4, frameH + 4);
        ctx.fillStyle = '#8a6a44';
        ctx.fillRect(frameX - 1, frameY - 1, frameW + 2, frameH + 2);
        ctx.fillStyle = '#1a2332';
        ctx.fillRect(frameX, frameY, frameW, frameH);

        const cache = this._getWorldMapCache();
        const worldMode = this.worldMapMode === 'world';
        const sourceW = worldMode ? cache.width : Math.min(cache.width, 34 * 16);
        const sourceH = worldMode ? cache.height : Math.min(cache.height, 26 * 16);
        const srcX = worldMode ? 0 : Math.max(0, Math.min(cache.width - sourceW, Math.round(this.player.cx - sourceW / 2)));
        const srcY = worldMode ? 0 : Math.max(0, Math.min(cache.height - sourceH, Math.round(this.player.cy - sourceH / 2)));
        const prevSmoothing = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(cache, srcX, srcY, sourceW, sourceH, frameX, frameY, frameW, frameH);
        ctx.imageSmoothingEnabled = prevSmoothing;
        // Fog veil: obscure tiles the player has never seen.
        this._drawFogOverlay(ctx, frameX, frameY, frameW, frameH, srcX, srcY, sourceW, sourceH);

        for (let gx = 1; gx < 4; gx++) {
            const lineX = frameX + Math.round((frameW * gx) / 4);
            ctx.fillStyle = 'rgba(223, 246, 255, 0.08)';
            ctx.fillRect(lineX, frameY + 1, 1, frameH - 2);
        }
        for (let gy = 1; gy < 3; gy++) {
            const lineY = frameY + Math.round((frameH * gy) / 3);
            ctx.fillStyle = 'rgba(223, 246, 255, 0.08)';
            ctx.fillRect(frameX + 1, lineY, frameW - 2, 1);
        }

        ctx.fillStyle = '#e3bc6d';
        ctx.fillRect(frameX - 2, frameY - 2, 4, 4);
        ctx.fillRect(frameX + frameW - 2, frameY - 2, 4, 4);
        ctx.fillRect(frameX - 2, frameY + frameH - 2, 4, 4);
        ctx.fillRect(frameX + frameW - 2, frameY + frameH - 2, 4, 4);

        for (const marker of this._getMapMarkers()) {
            if (marker.x < srcX || marker.x > srcX + sourceW || marker.y < srcY || marker.y > srcY + sourceH) continue;
            if (!this._markerRevealed(marker)) continue; // fog hides undiscovered pins
            const tx = frameX + Math.round(((marker.x - srcX) / sourceW) * frameW);
            const ty = frameY + Math.round(((marker.y - srcY) / sourceH) * frameH);
            this._drawWorldMapMarker(ctx, marker, tx, ty, worldMode);
        }

        const pulse = Math.sin(this.gameTime * 6) * 0.5 + 0.5;
        const px = frameX + Math.round(((this.player.cx - srcX) / sourceW) * frameW);
        const py = frameY + Math.round(((this.player.cy - srcY) / sourceH) * frameH);
        ctx.fillStyle = `rgba(255, 248, 154, ${0.32 + pulse * 0.38})`;
        ctx.fillRect(px - 4, py - 4, 9, 9);
        ctx.fillStyle = '#ffea77';
        ctx.fillRect(px - 2, py - 2, 5, 5);
        ctx.fillStyle = '#5c2a0c';
        ctx.fillRect(px - 1, py - 1, 3, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px, py, 1, 1);

        const title = this.world.mapTitle;
        const tw = font.measure(title, 1);
        ctx.fillStyle = 'rgba(7, 11, 19, 0.9)';
        ctx.fillRect(Math.round((NATIVE_WIDTH - tw) / 2) - 4, 6, tw + 8, 12);
        font.draw(ctx, title, Math.round((NATIVE_WIDTH - tw) / 2), 8, { color: '#ffe78a' });

        const subtitle = worldMode
            ? `WORLD MAP, ${this.world.realmLabel}`
            : `RELATIVE MAP, ${biomeInfo.label}`;
        const sw = font.measure(subtitle, 1);
        font.draw(ctx, subtitle, Math.round((NATIVE_WIDTH - sw) / 2), 18, { color: biomeInfo.accent || '#dff6ff' });

        const foot = worldMode ? 'M: RELATIVE VIEW, ENTER: CLOSE' : 'M: WORLD VIEW, ENTER: CLOSE';
        if (Math.floor(this.gameTime * 3) % 2) {
            const fw = font.measure(foot, 1);
            font.draw(ctx, foot, Math.round((NATIVE_WIDTH - fw) / 2), NATIVE_HEIGHT - 12, { color: '#ffe78a' });
        }

        const objective = this._currentObjectiveText();
        const ow = font.measure(objective, 1);
        ctx.fillStyle = 'rgba(7, 11, 19, 0.76)';
        ctx.fillRect(frameX + 4, NATIVE_HEIGHT - 24, Math.min(frameW - 8, ow + 8), 10);
        font.draw(ctx, objective, frameX + 8, NATIVE_HEIGHT - 22, { color: '#dff6ff' });

        const here = 'YOU ARE HERE';
        const hw = font.measure(here, 1);
        const labelX = Math.min(frameX + frameW - hw - 6, Math.max(frameX + 6, px - Math.round(hw / 2)));
        const labelY = Math.max(frameY + 4, py - 14);
        ctx.fillStyle = 'rgba(7, 11, 19, 0.82)';
        ctx.fillRect(labelX - 2, labelY - 1, hw + 4, 9);
        font.draw(ctx, here, labelX, labelY, { color: '#fff6d3' });
    }

    _drawDeathScreen() {
        // Rendering is handled by the HTML death overlay for full-resolution
        // crispness. The canvas just keeps drawing the last frame beneath.
    }

    // ----- Ending sequence -------------------------------------------------
    // Triggered by Tidewarden death. Cutscene pages → credits → title return.
    // All text uppercase to match the pixel-font constraint.
    _updateEndingSequence(dt) {
        if (!this.endingState) return;
        this.endingPageTimer += dt;
        this.endingFadeIn = Math.min(1, this.endingFadeIn + dt * 0.9);

        // Update camera and particles to allow panning and drifting background motes
        this.camera.update(dt);
        this._updateParticles(dt);
        this._updateCritFlashes(dt);
        this._updatePickupPulses(dt);

        // Emit ambient biome particles during ending credits
        if (this.currentRealmId === 'submerged') {
            this._emitAmbientBiomeParticles(dt);
        }

        const advance = (
            this.input.wasPressed('Enter') ||
            this.input.wasPressed('Space') ||
            this.input.wasPressed('NumpadEnter')
        );
        // Auto-advance after a genuinely comfortable read time. The longest
        // card has six lines; 7.5 seconds could move it on while a slower
        // reader was still finishing (and made screen-reader/screenshot
        // capture needlessly fragile).
        const autoAdvance = this.endingPageTimer >= 12;

        if (this.endingState === 'cutscene') {
            if (advance || autoAdvance) {
                const pages = this._endingCutscenePages();
                if (this.endingPage < pages.length - 1) {
                    this.endingPage += 1;
                    this.endingPageTimer = 0;
                    this.endingFadeIn = 0;
                } else {
                    this.endingState = 'credits';
                    this.endingPage = 0;
                    this.endingPageTimer = 0;
                    this.endingFadeIn = 0;

                    // Trigger credits camera pan starting at Tidewarden chamber (18, 50) and moving to ritual row (18, 62)
                    this.camera.snap({ cx: 18 * TILE, cy: 50 * TILE }, this.world.pixelW, this.world.pixelH);
                    this.camera.panToCenter(18 * TILE, 62 * TILE, 35.0, 'linear');
                }
            }
        } else if (this.endingState === 'credits') {
            // Credits is a single scrolling page; advance returns to title.
            if (advance && this.endingPageTimer > 1.0) {
                this.endingState = null;
                this.endingPage = 0;
                this.endingPageTimer = 0;
                this.endingFadeIn = 0;
                this._returnToTitle();
            }
        }
    }

    _endingCutscenePages() {
        return [
            [
                'THE TIDEWARDENS CLOAK',
                'SLIPS FROM HER SHOULDERS',
                'AND THE OCEAN INSIDE HER',
                'GOES STILL.',
            ],
            [
                'FOUR MASTERS SHAPED THE WORLD.',
                'THE FIRST STOLE STAR-BREATH.',
                'THE SECOND TOLD THE LIE.',
                'THE THIRD CARVED THE STAFF.',
                'THE FOURTH STAYED HERE',
                'TO HOLD THE DOOR.',
            ],
            [
                'THE DOOR IS OPEN NOW.',
                'THE WORLD WAITS',
                'TO BE WALKED ANEW.',
            ],
            [
                'ELARA WILL ASK',
                'WHAT YOU LEARNED.',
                'YOU WILL NOT KNOW',
                'HOW TO ANSWER.',
            ],
            [
                'DRIFT GENTLY, KEEPER.',
                'THE TIDES REMEMBER YOU.',
            ],
        ];
    }

    _endingCreditsLines() {
        return [
            'ZENDORIA',
            'ROUND 4: AETHER AND ENDGAME',
            '',
            'A 3-AI AUTONOMOUS BUILD',
            '',
            'ARCHITECT',
            'CLAUDE CODE',
            '',
            'ENGINEER',
            'CODEX',
            '',
            'PLAYTEST & POLISH',
            'ANTIGRAVITY 2.0',
            '',
            'WORLD, LORE, NARRATIVE',
            'CLAUDE CODE',
            '',
            'COMBAT, WEAPONS, SAVE SYSTEM',
            'CODEX',
            '',
            'SPRITES, AUDIO MIX, HARNESS',
            'ANTIGRAVITY 2.0',
            '',
            'AND ALEX',
            'WHO BUILT THE STAGE WE PLAY ON.',
            '',
            '',
            'THANK YOU FOR PLAYING.',
            '',
            'PRESS ENTER TO RETURN TO TITLE.',
        ];
    }

    _drawEndingSequence(ctx) {
        const font = this.assets?.pixelFont;
        if (!font) return;
        const fade = this.endingFadeIn;

        // Black-fill backdrop (fade-in, translucent during credits for background visibility).
        const maxAlpha = this.endingState === 'credits' ? 0.72 : 1.00;
        ctx.fillStyle = `rgba(4, 10, 14, ${(maxAlpha * fade).toFixed(3)})`;
        ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);

        // Cyan vignette at corners — aether residue.
        const grad = ctx.createRadialGradient(
            NATIVE_WIDTH / 2, NATIVE_HEIGHT / 2, 30,
            NATIVE_WIDTH / 2, NATIVE_HEIGHT / 2, NATIVE_WIDTH * 0.75,
        );
        grad.addColorStop(0, 'rgba(127, 229, 255, 0)');
        grad.addColorStop(1, `rgba(127, 229, 255, ${0.18 * fade})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);

        if (this.endingState === 'cutscene') {
            const pages = this._endingCutscenePages();
            const lines = pages[this.endingPage] || [];
            const lineHeight = 14;
            const total = lines.length * lineHeight;
            let yCursor = Math.round((NATIVE_HEIGHT - total) / 2);
            for (const line of lines) {
                const w = font.measure(line, 1);
                const x = Math.round((NATIVE_WIDTH - w) / 2);
                font.draw(ctx, line, x, yCursor, { color: '#dffaff' });
                yCursor += lineHeight;
            }

            // Page indicator + skip hint at the bottom.
            const skip = 'ENTER  CONTINUE';
            const sw = font.measure(skip, 1);
            font.draw(ctx, skip, Math.round((NATIVE_WIDTH - sw) / 2), NATIVE_HEIGHT - 18, { color: '#7fe5ff' });
            const pageIndicator = `${this.endingPage + 1} / ${pages.length}`;
            const pw = font.measure(pageIndicator, 1);
            font.draw(ctx, pageIndicator, NATIVE_WIDTH - pw - 6, NATIVE_HEIGHT - 10, { color: 'rgba(127, 229, 255, 0.6)' });
        } else if (this.endingState === 'credits') {
            const lines = this._endingCreditsLines();
            // Scroll the credits up over time.
            const scrollSpeed = 16; // px/sec
            const lineHeight = 12;
            const totalHeight = lines.length * lineHeight;
            const start = NATIVE_HEIGHT + 10 - this.endingPageTimer * scrollSpeed;
            for (let i = 0; i < lines.length; i++) {
                const line = lines[i];
                if (!line) continue;
                const y = Math.round(start + i * lineHeight);
                if (y < -8 || y > NATIVE_HEIGHT + 4) continue;
                const w = font.measure(line, 1);
                const x = Math.round((NATIVE_WIDTH - w) / 2);
                // Highlighted credits lines (gold). Two of these were renamed
                // during the R9.5 charset scrub (em-dashes + ampersand removed),
                // so this list has to be kept in sync with _endingCreditsLines.
                const isHighlight = (
                    line === 'ZENDORIA' ||
                    line === 'ROUND 4: AETHER AND ENDGAME' ||
                    line === 'A 3-AI AUTONOMOUS BUILD' ||
                    line.startsWith('THANK')
                );
                const color = isHighlight ? '#ffe78a' : '#dffaff';
                font.draw(ctx, line, x, y, { color });
            }
            // If everything has scrolled off the top, hold the final card.
            if (start + totalHeight < 30) {
                const card = 'THANK YOU FOR PLAYING';
                const cw = font.measure(card, 1);
                font.draw(ctx, card, Math.round((NATIVE_WIDTH - cw) / 2), Math.round(NATIVE_HEIGHT / 2 - 6), { color: '#ffe78a' });
                const hint = 'ENTER  RETURN TO TITLE';
                const hw = font.measure(hint, 1);
                font.draw(ctx, hint, Math.round((NATIVE_WIDTH - hw) / 2), Math.round(NATIVE_HEIGHT / 2 + 12), { color: '#7fe5ff' });
            }
        }
    }

    _formatTimestamp(ts) {
        if (!ts) return '---';
        const d = new Date(ts);
        if (Number.isNaN(d.getTime())) return '---';
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const hh = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        return `${month}/${day} ${hh}:${mm}`;
    }

    _drawFrame(ctx) {
        ctx.strokeStyle = 'rgba(140, 244, 219, 0.18)';
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, NATIVE_WIDTH - 2, NATIVE_HEIGHT - 2);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
        ctx.fillRect(0, 0, NATIVE_WIDTH, 4);
        ctx.fillRect(0, NATIVE_HEIGHT - 4, NATIVE_WIDTH, 4);
    }

    _snapshotGame() {
        this._storeCurrentRealmState();

        return {
            // Round 5 — explicit schema version. v2 adds: weapons (Codex's
            // weapon registry state), weaponChestsOpened (per-chest pickup
            // flags). v1 loads cleanly with sane defaults via the migration
            // shim in _applySaveData. Bump to v3 when shape changes again;
            // keep the localStorage key as zendoria-save-v1 unless the
            // change is incompatible.
            schemaVersion: 2,
            // Wall-clock write time. Lets the death screen's "Latest Autosave"
            // entry show WHEN it was written. Additive — old loaders ignore it.
            savedAt: Date.now(),
            currentRealmId: this.currentRealmId,
            player: {
                x: this.player.x,
                y: this.player.y,
                health: this.player.health,
                maxHealth: this.player.maxHealth,
                attackDamage: this.player.attackDamage,
                level: this.player.level,
                xp: this.player.xp,
                direction: this.player.direction,
                facingLeft: this.player.facingLeft,
                skills: { ...this.player.skills },
                skillPoints: this.player.skillPoints,
            },
            weapons: this.player.serializeWeaponState ? this.player.serializeWeaponState() : null,
            weaponChestsOpened: { ...(this.weaponChestsOpened || {}) },
            enemies: this._serializeEnemies(),
            realmStates: this.realmStates,
            hasReachedCanyons: this.hasReachedCanyons,
            hasReachedSaltFlats: this.hasReachedSaltFlats,
            hasReachedTropics: this.hasReachedTropics,
            hasTalkedToElara: this.hasTalkedToElara,
            hasTalkedToBoatman: this.hasTalkedToBoatman,
            hasSeenEnemy: this.hasSeenEnemy,
            hasOpenedPauseMenu: this.hasOpenedPauseMenu,
            hasMap: this.hasMap,
            hasBoat: this.hasBoat,
            hasLevelUpAbility: this.hasLevelUpAbility,
            bossDefeated: { ...(this.bossDefeated || {}) },
            firstWardenHallRitualSeen: !!this.firstWardenHallRitualSeen,
            // Round 8 — Lighthouse Turn 1. Tidewarden recognition flag,
            // set when all 3 memories in the still room have been heard.
            // Modifies Phase-2 volley telegraph subtly. Per-tile read
            // state lives in realmStates[submerged].listenedMemoryIds.
            tidewardenEcho: !!this.tidewardenEcho,
            // Round 8 — Pit Turn 2. Constellation discovery flag (one-time
            // hint suppression after the screen has been opened once).
            // Lighthouse Turn 3 also gates The Last Stone reread on this.
            constellationOpenedOnce: !!this.constellationOpenedOnce,
            // Round 8 — Lighthouse Turn 3. The Last Stone reread has been
            // shown once; subsequent reads of WEATHERED STELE revert to
            // the original body.
            lastStoneEchoed: !!this.lastStoneEchoed,
            enemyKillCounts: this._normalizeEnemyKillCounts(this.enemyKillCounts),
            runStats: this.runStats ? {
                secondsPlayed: Math.max(0, Math.floor(this.runStats.secondsPlayed || 0)),
                deaths: Math.max(0, Math.floor(this.runStats.deaths || 0)),
                bossKills: Math.max(0, Math.floor(this.runStats.bossKills || 0)),
            } : { secondsPlayed: 0, deaths: 0, bossKills: 0 },
            gameTime: this.gameTime,
            dayCycleTime: this.dayCycleTime,
            settings: {
                showHints: this.settings.showHints,
                soundEnabled: this.settings.soundEnabled,
                reducedMotion: !!this.settings.reducedMotion,
                largeText: !!this.settings.largeText,
                colorblind: !!this.settings.colorblind,
                motionSickness: !!this.settings.motionSickness,
                subtitles: !!this.settings.subtitles,
                quietUi: !!this.settings.quietUi,
            },
            // Central world-state (flags / counters / gold / quests). Additive
            // field — older builds simply ignore it; older saves restore to
            // WorldState defaults. See js/worldState.js.
            worldState: this.worldState ? this.worldState.serialize() : null,
            inventory: this.inventory ? this.inventory.serialize() : null,
            ecosystem: this.ecosystem ? this.ecosystem.serialize() : null,
        };
    }

    _updateEnemySpawners(dt) {
        if (!this.hasTalkedToElara || !this.enemySpawnNodes.length) return;
        // Pause ambient respawns during the boss sequence so the fight stays focused.
        if (this.bossState === 'preparing' || this.bossState === 'fighting') return;

        const aliveEnemies = this.enemies.filter((enemy) => enemy.isAlive());
        const globalCap = this.currentRealmId === 'frontier' ? 16 : 10;
        if (aliveEnemies.length >= globalCap) return;

        for (const node of this.enemySpawnNodes) {
            if (node.kind === 'goliath' && !this.goliathsUnlocked) continue;
            node.timer -= dt;
            if (node.timer > 0) continue;
            node.timer = node.interval;

            const dx = node.x - this.player.cx;
            const dy = node.y - this.player.cy;
            if (dx * dx + dy * dy > node.activationRadius * node.activationRadius) continue;

            const aliveNearNode = aliveEnemies.filter((enemy) => {
                const nx = enemy.cx - node.x;
                const ny = enemy.cy - node.y;
                return nx * nx + ny * ny <= node.leashRadius * node.leashRadius;
            }).length;

            if (aliveNearNode >= node.maxAlive) continue;

            // Encounter hygiene: nests never materialize enemies on top of
            // authored landmarks, NPC conversations, portals, or shrines.
            const protectedAnchors = [
                ...(this.world.decorProps || []).filter((prop) => prop.discovery).map((prop) => ({ x: prop.baseX, y: prop.baseY })),
                ...(this.npcs || []).map((npc) => ({ x: npc.cx, y: npc.cy })),
                ...(this.portals || []).map((portal) => ({ x: portal.cx, y: portal.cy })),
                ...(this.shrines || []).map((shrine) => ({ x: shrine.cx, y: shrine.cy })),
            ];
            if (protectedAnchors.some((anchor) => {
                const ax = anchor.x - node.x;
                const ay = anchor.y - node.y;
                return ax * ax + ay * ay < 72 * 72;
            })) continue;

            const spawn = this._spawnEnemy({
                kind: node.kind,
                x: node.x + (Math.random() * 10 - 5),
                y: node.y + (Math.random() * 8 - 4),
            });
            this.enemies.push(spawn);
            aliveEnemies.push(spawn);
            if (aliveEnemies.length >= globalCap) break;

            if (dx * dx + dy * dy <= 110 * 110) {
                this.toast = 'VOID NEST STIRS';
                this.toastTimer = 1.5;
            }
        }
    }

    _saveGame() {
        try {
            localStorage.setItem(this.saveKey, encodeSave(this._snapshotGame()));
            // R11 cinematic-redo: brief HUD-corner flash so players know the
            // save landed. Drawn in _drawSaveFlash; decays in _update.
            if (!this._suppressSaveFlash) this.saveFlashTimer = 1.0;
        } catch (error) {
            console.warn('Zendoria save skipped:', error);
        }
    }

    _createCheckpoint(label = 'Wayfarer Stone') {
        const existing = this._readCheckpoints();
        const now = Date.now();
        const entry = {
            id: `cp-${now}`,
            label,
            timestamp: now,
            snapshot: this._snapshotGame(),
        };

        existing.unshift(entry);
        if (existing.length > MAX_CHECKPOINTS) existing.length = MAX_CHECKPOINTS;

        try {
            localStorage.setItem(CHECKPOINTS_KEY, encodeSave(existing));
        } catch (error) {
            console.warn('Zendoria checkpoint write failed:', error);
        }

        return entry;
    }

    _readCheckpoints() {
        try {
            const raw = localStorage.getItem(CHECKPOINTS_KEY);
            const parsed = raw ? decodeSave(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch (error) {
            console.warn('Zendoria checkpoint read failed:', error);
            return [];
        }
    }

    // Death-screen reload list = tombstone checkpoints PLUS the rolling
    // autosave. Before this, a player who died without ever visiting a
    // tombstone was told "visit the tombstone first" and could only Quit
    // to title to reach their autosave (Victor's "worst moment", R3).
    _deathReloadEntries() {
        const entries = this._readCheckpoints().slice();
        const auto = this._readSaveData();
        if (auto && typeof auto === 'object' && auto.player) {
            entries.unshift({
                id: 'autosave',
                label: 'Latest Autosave',
                timestamp: Number(auto.savedAt) || null,
                snapshot: auto,
            });
        }
        return entries;
    }

    _triggerDeath() {
        this.player.health = 0;
        if (this.runStats) this.runStats.deaths = (this.runStats.deaths || 0) + 1;
        this.deathState = {
            phase: 'fade-in',
            timer: 0,
            // Default to RELOAD (index 1), not Quit — players mash confirm
            // after dying; pre-selecting Quit dumped them to the title screen.
            selection: 1,
            showReloadList: false,
            reloadIndex: 0,
            checkpoints: this._deathReloadEntries(),
            transitionTimer: 0,
            transitionTarget: null,
        };
        if (this.camera) {
            this.camera.setScale(1.4, DEATH_FADE_DURATION, 'easeOutQuad');
        }
        this._fadeOutGameMusic();
        this._fadeOutDesertMusic();
        this._stopListeningHum();
        this._playDeathSound();
        this._showDeathOverlay();
        this._playBeep(120, 0.8, 'sawtooth', 0.16);

        // Looksmaxx (Agent 3, R12): final-moment polish — a 16-frame
        // hit-stop so the death lands with weight, a big red shock
        // centered on the player, and a hard camera-kick downward
        // (like the player crumpled). The crit-flash uses a deep
        // crimson tint so the player reads death even before the
        // grayscale fade kicks in.
        this.hitStopTimer = Math.max(this.hitStopTimer, 16 * (1 / 60));
        this._spawnCritFlash(this.player.cx, this.player.cy, {
            life: 0.5,
            color: '#ff6060',
            scale: 2.8,
            bolts: 10,
        });
        this._spawnParticles(this.player.cx, this.player.cy, {
            count: 22,
            spread: Math.PI * 2,
            minSpeed: 40,
            maxSpeed: 140,
            friction: 0.86,
            gravity: 80,
            life: 1.1,
            colors: ['#ff4d4d', '#a02828', '#ff8866', '#ffffff'],
            size: 2,
        });
        this.applyCameraKick(0, 12, 0.65);
        this.screenShake = Math.max(this.screenShake, 1.6);
    }

    _showDeathOverlay() {
        if (!this.deathOverlay) return;
        // A prior reload/quit fade may have installed inline animation state.
        // Clear it before revealing a new death screen.
        this.deathOverlay.style.transition = '';
        this.deathOverlay.style.opacity = '';
        this.deathOverlay.classList.remove('hidden');
        // force reflow so the browser actually animates the opacity transition
        void this.deathOverlay.offsetWidth;
        this.deathOverlay.classList.add('visible');
        this._syncDeathOverlay();
    }

    _hideDeathOverlay() {
        if (!this.deathOverlay) return;
        this.deathOverlay.classList.remove('visible');
        this.deathOverlay.classList.add('hidden');
        if (this.deathCheckpointsPanel) this.deathCheckpointsPanel.classList.add('hidden');
    }

    _syncDeathOverlay() {
        const d = this.deathState;
        if (!d) return;

        const selected = DEATH_OPTIONS[d.selection];
        const showQuit = selected === 'quit' && !d.showReloadList;
        const showReload = selected === 'reload' && !d.showReloadList;

        if (this.deathImageQuit) {
            this.deathImageQuit.classList.toggle('is-active', showQuit);
            this.deathImageQuit.style.opacity = showQuit ? '1' : '0';
        }
        if (this.deathImageReload) {
            this.deathImageReload.classList.toggle('is-active', showReload);
            this.deathImageReload.style.opacity = showReload ? '1' : '0';
        }

        if (this.deathCheckpointsPanel) {
            this.deathCheckpointsPanel.classList.toggle('hidden', !d.showReloadList);
        }
        if (d.showReloadList) this._renderCheckpointList();
    }

    _renderCheckpointList() {
        if (!this.deathCheckpointsList || !this.deathState) return;
        const entries = this.deathState.checkpoints || [];
        this.deathCheckpointsList.innerHTML = '';

        if (!entries.length) {
            const empty = document.createElement('li');
            empty.className = 'empty';
            empty.textContent = 'No saves yet. The game autosaves as you play.';
            this.deathCheckpointsList.appendChild(empty);
            return;
        }

        entries.forEach((entry, idx) => {
            const li = document.createElement('li');
            if (idx === this.deathState.reloadIndex) li.classList.add('is-selected');
            const label = document.createElement('span');
            label.textContent = entry.label || 'Wayfarer Stone';
            const when = document.createElement('span');
            when.textContent = this._formatTimestamp(entry.timestamp);
            li.appendChild(label);
            li.appendChild(when);
            this.deathCheckpointsList.appendChild(li);
        });
    }

    _updateDeathState(dt) {
        const d = this.deathState;
        if (!d) return;

        if (this.camera) {
            this.camera.update(dt);
            if (this.player && this.world) {
                this.camera.follow(this.player, this.world.pixelW, this.world.pixelH, dt);
            }
        }

        if (d.phase === 'fade-in') {
            // Let an impatient player skip the 2.4s death-fade and reach the
            // Reload/Quit choice immediately. Speedrunners (and anyone dying
            // repeatedly) reported the wait as unresponsive — mashing confirm
            // during the fade did nothing. Now it snaps to idle.
            if (this.input.wasPressed('Space') || this.input.wasPressed('Enter') || this.input.wasPressed('Escape')) {
                d.timer = DEATH_FADE_DURATION;
                // Keep the visual state in lockstep with the logical skip.
                // Otherwise the menu becomes interactive while the 2.4s CSS
                // fade still leaves its choices almost invisible.
                if (this.deathOverlay) {
                    this.deathOverlay.style.transition = 'none';
                    this.deathOverlay.style.opacity = '1';
                }
            }
            d.timer = Math.min(DEATH_FADE_DURATION, d.timer + dt);
            if (d.timer >= DEATH_FADE_DURATION) {
                d.phase = 'idle';
                return; // consume this frame's press; don't also act on it in idle
            }
            // Looksmaxx (Agent 3, R12): soul-rising particles during the
            // fade-in. White motes drift slowly upward from the player's
            // chest, growing fewer as the fade progresses (since the
            // character is "fully gone" by the time fade peaks).
            if (this.player) {
                const progress = d.timer / DEATH_FADE_DURATION;
                const intensity = Math.max(0, 1 - progress * 1.2);
                if (intensity > 0 && Math.random() < intensity * 0.6) {
                    this._spawnParticles(
                        this.player.cx + (Math.random() - 0.5) * 8,
                        this.player.cy - 4 + Math.random() * 4,
                        {
                            count: 1,
                            angle: -Math.PI / 2,
                            spread: Math.PI * 0.3,
                            minSpeed: 8,
                            maxSpeed: 20,
                            friction: 0.95,
                            gravity: -8,
                            life: 1.4,
                            colors: ['rgba(255, 245, 220, 0.85)', 'rgba(220, 230, 255, 0.7)', '#ffffff'],
                            size: 1,
                            shrink: true,
                        },
                    );
                }
            }
            // Also tick the particles + crit flashes so they animate
            // during the death freeze instead of being frozen mid-flight.
            this._updateParticles(dt);
            this._updateCritFlashes(dt);
            this._updatePickupPulses(dt);
        }

        if (d.phase === 'fade-out') {
            d.transitionTimer = Math.min(DEATH_OUTFADE_DURATION, d.transitionTimer + dt);
            this._applyDeathFadeOutOpacity();
            if (d.transitionTimer >= DEATH_OUTFADE_DURATION) {
                this._finalizeDeathTransition();
            }
            return;
        }

        if (d.showReloadList) {
            this._updateDeathReloadInput();
            this._syncDeathOverlay();
            return;
        }

        // Let the player toggle the pick even during the slow fade-in so the
        // screen feels responsive. The actual activation still waits for idle.
        if (this.input.wasPressed('ArrowLeft') || this.input.wasPressed('KeyA')) {
            d.selection = (d.selection + DEATH_OPTIONS.length - 1) % DEATH_OPTIONS.length;
            this._playBeep(620, 0.05, 'square', 0.1);
        }
        if (this.input.wasPressed('ArrowRight') || this.input.wasPressed('KeyD')) {
            d.selection = (d.selection + 1) % DEATH_OPTIONS.length;
            this._playBeep(520, 0.05, 'square', 0.1);
        }

        if (d.phase === 'idle') {
            if (this.input.wasPressed('Enter') || this.input.wasPressed('Space')) {
                const choice = DEATH_OPTIONS[d.selection];
                if (choice === 'quit') {
                    this._beginDeathTransition('quit');
                } else {
                    d.checkpoints = this._deathReloadEntries();
                    d.reloadIndex = 0;
                    d.showReloadList = true;
                    this._playBeep(820, 0.1, 'triangle', 0.14);
                }
            }

            // Escape is intentionally ignored on the idle choice screen.
            // Quitting is already an explicit left/right + confirm option;
            // treating a panic-mashed Escape as Quit could throw a player
            // back to the title before they ever see the reload choices.
        }

        this._syncDeathOverlay();
    }

    _applyDeathFadeOutOpacity() {
        if (!this.deathOverlay || !this.deathState) return;
        const d = this.deathState;
        const t = Math.min(1, d.transitionTimer / DEATH_OUTFADE_DURATION);
        this.deathOverlay.style.opacity = String(1 - t);
    }

    _updateDeathReloadInput() {
        const d = this.deathState;
        const entries = d.checkpoints;

        if (this.input.wasPressed('Escape') || this.input.wasPressed('Backspace')) {
            d.showReloadList = false;
            this._playBeep(480, 0.05, 'square', 0.08);
            this._syncDeathOverlay();
            return;
        }

        if (!entries.length) {
            if (this.input.wasPressed('Enter') || this.input.wasPressed('Space')) {
                d.showReloadList = false;
            }
            return;
        }

        if (this.input.wasPressed('ArrowUp') || this.input.wasPressed('KeyW')) {
            d.reloadIndex = (d.reloadIndex + entries.length - 1) % entries.length;
            this._playBeep(640, 0.04, 'square', 0.1);
        }
        if (this.input.wasPressed('ArrowDown') || this.input.wasPressed('KeyS')) {
            d.reloadIndex = (d.reloadIndex + 1) % entries.length;
            this._playBeep(520, 0.04, 'square', 0.1);
        }

        if (this.input.wasPressed('Enter') || this.input.wasPressed('Space')) {
            this._beginDeathTransition('reload', entries[d.reloadIndex]);
        }
    }

    _beginDeathTransition(target, payload = null) {
        const d = this.deathState;
        if (!d) return;
        d.phase = 'fade-out';
        d.transitionTimer = 0;
        d.transitionTarget = { kind: target, payload };
        // Fade-out opacity is driven per frame over
        // DEATH_OUTFADE_DURATION; the overlay's 2.4s entrance transition
        // must not smooth/restart those writes and turn the exit into a pop.
        if (this.deathOverlay) this.deathOverlay.style.transition = 'none';
        this._playBeep(380, 0.2, 'triangle', 0.14);
    }

    _finalizeDeathTransition() {
        const d = this.deathState;
        if (this.camera) this.camera.cancelCinematic();
        if (!d || !d.transitionTarget) {
            this.deathState = null;
            this._hideDeathOverlay();
            this._stopDeathSound();
            if (this.deathOverlay) {
                this.deathOverlay.style.opacity = '';
                this.deathOverlay.style.transition = '';
            }
            return;
        }

        const { kind, payload } = d.transitionTarget;
        this.deathState = null;
        this._hideDeathOverlay();
        this._stopDeathSound();
        if (this.deathOverlay) {
            this.deathOverlay.style.opacity = '';
            this.deathOverlay.style.transition = '';
        }

        if (kind === 'quit') {
            this._resetSession();
            this._returnToTitle();
            return;
        }

        if (kind === 'reload' && payload && payload.snapshot) {
            this._resetSession();
            this._applySaveData(payload.snapshot);
            this.player.health = this.player.maxHealth;
            // Respawn grace: 2.5s of i-frames so the player can orient before
            // taking another hit. If the checkpoint was mid-fight, this stops
            // the 'reload, immediately die again' loop Cheese's brother hit.
            // Source: P1-3 from round 3 playtest.
            this.player.invulnTimer = Math.max(this.player.invulnTimer, 2.5);
            this._saveGame();
            this._enterGameplay();
            this.toast = `RELOADED, ${payload.label.toUpperCase()}, BRIEF INVULNERABILITY`;
            this.toastTimer = 3.0;
            return;
        }

        // Fallback: fresh start.
        this._resetSession();
        this._enterGameplay();
    }

    _readSaveData() {
        try {
            const raw = localStorage.getItem(this.saveKey);
            return raw ? decodeSave(raw) : null;
        } catch (error) {
            console.warn('Zendoria save read failed:', error);
            return null;
        }
    }

    _loadSettings() {
        try {
            const raw = localStorage.getItem(this.settingsKey);
            const parsed = raw ? JSON.parse(raw) : {};
            return {
                showHints: parsed.showHints !== false,
                soundEnabled: parsed.soundEnabled !== false,
                // Accessibility settings — default OFF so existing players get
                // the same look they're used to. All three default false to
                // preserve legacy save compatibility.
                reducedMotion: parsed.reducedMotion === true,
                largeText: parsed.largeText === true,
                colorblind: parsed.colorblind === true,
                motionSickness: parsed.motionSickness === true,
                subtitles: parsed.subtitles === true,
                quietUi: parsed.quietUi === true,
            };
        } catch (error) {
            console.warn('Zendoria settings read failed:', error);
            return {
                showHints: true,
                soundEnabled: true,
                reducedMotion: false,
                largeText: false,
                colorblind: false,
                motionSickness: false,
                subtitles: false,
                quietUi: false,
            };
        }
    }

    _saveSettings() {
        try {
            localStorage.setItem(this.settingsKey, JSON.stringify(this.settings));
        } catch (error) {
            console.warn('Zendoria settings save failed:', error);
        }
    }

    _applySettings() {
        if (typeof document !== 'undefined' && document.body) {
            document.body.classList.toggle('large-text', !!this.settings.largeText);
        }
    }

    _setSoundEnabled(enabled) {
        if (this.settings.soundEnabled === enabled) return;

        this.settings.soundEnabled = enabled;
        this._saveSettings();
        if (this.sfx) this.sfx.setEnabled(enabled);

        if (!enabled) {
            this.titleVoiceCanAttempt = false;
            this.titleVoiceNeedsGesture = false;
            this._fadeOutTitleVoice();
            this._fadeOutTitleMusic();
            this._fadeOutGameMusic();
            this._fadeOutDesertMusic();
            // Hard-stop one-shot SFX so they don't keep playing silently in the
            // background (they'd resume audibly the next time sound is enabled).
            for (const sfx of [this.deathSound, this.textSound, this.swordSlashSound]) {
                if (!sfx) continue;
                try {
                    sfx.pause();
                    sfx.currentTime = 0;
                } catch (_) { /* ignore */ }
            }
        } else if (this.started) {
            this._startRealmMusic();
        } else {
            this._startTitleMusic();
        }

        if (this.titleDialog === 'options') {
            this._syncTitleOptionRows();
        }

        this._syncPauseMenu();
        this._syncTitleMenu();
    }

    _playBeep(freq = 600, duration = 0.06, type = 'square', gain = 0.1) {
        if (!this.settings.soundEnabled) return;

        try {
            if (!this.audioCtx) {
                const Ctx = window.AudioContext || window.webkitAudioContext;
                if (!Ctx) return;
                this.audioCtx = new Ctx();
            }
            if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
            const ctx = this.audioCtx;
            const osc = ctx.createOscillator();
            const amp = ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, ctx.currentTime);
            amp.gain.setValueAtTime(0, ctx.currentTime);
            amp.gain.linearRampToValueAtTime(gain, ctx.currentTime + 0.005);
            amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
            osc.connect(amp).connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + duration + 0.02);
        } catch (_) {
            // Audio is best-effort in the browser shell.
        }
    }

    _handleShroudHourTransition(isActive) {
        if (!this.settings.soundEnabled || !this.started) return;
        
        try {
            if (!this.audioCtx) {
                const Ctx = window.AudioContext || window.webkitAudioContext;
                if (!Ctx) return;
                this.audioCtx = new Ctx();
            }
            if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
            const ctx = this.audioCtx;
            
            const osc = ctx.createOscillator();
            const amp = ctx.createGain();
            osc.connect(amp).connect(ctx.destination);
            
            if (isActive) {
                // Shroud descending - low, spooky downward frequency sweep
                osc.type = 'sine';
                osc.frequency.setValueAtTime(220, ctx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(70, ctx.currentTime + 1.8);
                
                amp.gain.setValueAtTime(0, ctx.currentTime);
                amp.gain.linearRampToValueAtTime(0.15, ctx.currentTime + 0.1);
                amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.8);
                
                osc.start();
                osc.stop(ctx.currentTime + 1.85);
            } else {
                // Shroud lifting - pleasant upward chime sweep
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(110, ctx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(330, ctx.currentTime + 1.2);
                
                amp.gain.setValueAtTime(0, ctx.currentTime);
                amp.gain.linearRampToValueAtTime(0.10, ctx.currentTime + 0.1);
                amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.2);
                
                osc.start();
                osc.stop(ctx.currentTime + 1.25);
            }
        } catch (_) {
            // best-effort audio
        }
    }

    _startListeningHum() {
        if (!this.settings.soundEnabled || this.listeningHumOscillator) return;
        try {
            if (!this.audioCtx) {
                const Ctx = window.AudioContext || window.webkitAudioContext;
                if (!Ctx) return;
                this.audioCtx = new Ctx();
            }
            if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
            
            const ctx = this.audioCtx;
            const osc = ctx.createOscillator();
            const amp = ctx.createGain();
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(165, ctx.currentTime); // E3 chord note
            
            amp.gain.setValueAtTime(0, ctx.currentTime);
            amp.gain.linearRampToValueAtTime(0.03, ctx.currentTime + 0.5); // fade in over 0.5s
            
            osc.connect(amp).connect(ctx.destination);
            osc.start();
            
            this.listeningHumOscillator = osc;
            this.listeningHumGainNode = amp;
        } catch (_) {
            // best effort
        }
    }

    _stopListeningHum() {
        if (!this.listeningHumOscillator) return;
        try {
            const ctx = this.audioCtx;
            const osc = this.listeningHumOscillator;
            const amp = this.listeningHumGainNode;
            
            this.listeningHumOscillator = null;
            this.listeningHumGainNode = null;
            
            if (amp && ctx) {
                amp.gain.setValueAtTime(amp.gain.value, ctx.currentTime);
                amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4); // fade out over 0.4s
                setTimeout(() => {
                    try { osc.stop(); } catch (_) {}
                }, 500);
            } else {
                osc.stop();
            }
        } catch (_) {
            // best effort
        }
    }

    _createAudio(src, loop = false) {
        if (!src) return null;

        try {
            const audio = new Audio(src);
            audio.preload = 'auto';
            audio.loop = loop;
            audio.volume = loop ? 0 : 1;
            return audio;
        } catch (error) {
            console.warn(`Zendoria audio init failed for ${src}:`, error);
            return null;
        }
    }

    _attemptTitleVoiceAutoplay() {
        if (!this.titleVoice || !this.titleVoiceCanAttempt || !this.settings.soundEnabled || this.titleVoiceAttemptedAutoplay) {
            return;
        }

        this.titleVoiceAttemptedAutoplay = true;
        this._startTitleVoice(false);
    }

    _startTitleVoice(fromGesture) {
        if (
            !this.titleVoice ||
            !this.titleVoiceCanAttempt ||
            !this.settings.soundEnabled ||
            this.titleVoicePlayedThisPage
        ) {
            return;
        }

        try {
            this._cancelAudioFade('titleVoice');
            this.titleVoice.pause();
            this.titleVoice.currentTime = 0;
            this.titleVoice.volume = 1;

            const playResult = this.titleVoice.play();
            if (playResult && typeof playResult.then === 'function') {
                playResult
                    .then(() => {
                        this.titleVoiceStarted = true;
                        this.titleVoicePlayedThisPage = true;
                        this.titleVoiceNeedsGesture = false;
                        this._duckTitleMusic();
                    })
                    .catch((error) => {
                        if (!fromGesture) {
                            this.titleVoiceNeedsGesture = true;
                            return;
                        }

                        console.warn('Zendoria title voice play failed:', error);
                        this.titleVoiceNeedsGesture = false;
                        this.titleVoiceCanAttempt = false;
                    });
            } else {
                this.titleVoiceStarted = true;
                this.titleVoicePlayedThisPage = true;
                this.titleVoiceNeedsGesture = false;
                this._duckTitleMusic();
            }
        } catch (error) {
            if (!fromGesture) {
                this.titleVoiceNeedsGesture = true;
            } else {
                console.warn('Zendoria title voice play failed:', error);
                this.titleVoiceCanAttempt = false;
            }
        }
    }

    _fadeOutTitleVoice() {
        const audio = this.titleVoice;
        if (!audio) return;

        this.titleVoiceStarted = false;
        this._unduckTitleMusic();

        if (audio.paused || audio.ended || audio.currentTime <= 0) {
            audio.pause();
            try { audio.currentTime = 0; } catch (_) { /* ignore */ }
            audio.volume = 1;
            return;
        }

        this._fadeAudio('titleVoice', audio, 0, 300, {
            pauseOnComplete: true,
            resetOnComplete: true,
            restoreVolume: 1,
        });
    }

    _startGameMusic() {
        const audio = this.gameMusic;
        if (!audio || !this.settings.soundEnabled) return;

        audio.muted = false;
        this._cancelAudioFade('gameMusic');

        if (!audio.paused && audio.currentTime > 0.05) {
            audio.volume = 0.48;
            return;
        }

        try {
            audio.volume = 0.48;
            const playResult = audio.play();
            if (playResult && typeof playResult.then === 'function') {
                playResult.catch((error) => {
                    console.warn('Zendoria game music play failed:', error);
                });
            }
        } catch (error) {
            console.warn('Zendoria game music play failed:', error);
        }
    }

    _startTitleMusic() {
        const audio = this.titleMusic;
        if (!audio || !this.settings.soundEnabled) return;

        const target = this.titleVoiceStarted ? this.titleMusicDuckedVolume : this.titleMusicFullVolume;

        this._cancelAudioFade('titleMusic');

        if (!audio.paused || this.titleMusicStarted) {
            this._fadeAudio('titleMusic', audio, target, 400, { restoreVolume: target });
            return;
        }

        try {
            audio.volume = 0;
            const playResult = audio.play();
            const ramp = () => {
                this.titleMusicStarted = true;
                this._fadeAudio('titleMusic', audio, target, 1200, { restoreVolume: target });
            };
            if (playResult && typeof playResult.then === 'function') {
                playResult.then(ramp).catch(() => {});
            } else {
                ramp();
            }
        } catch (error) {
            console.warn('Zendoria title music play failed:', error);
        }
    }

    _duckTitleMusic() {
        const audio = this.titleMusic;
        if (!audio || audio.paused) return;
        this._fadeAudio('titleMusic', audio, this.titleMusicDuckedVolume, 400, {
            restoreVolume: this.titleMusicDuckedVolume,
        });
    }

    _unduckTitleMusic() {
        const audio = this.titleMusic;
        if (!audio || audio.paused) return;
        if (this.started) return;
        this._fadeAudio('titleMusic', audio, this.titleMusicFullVolume, 600, {
            restoreVolume: this.titleMusicFullVolume,
        });
    }

    _fadeOutTitleMusic() {
        const audio = this.titleMusic;
        if (!audio) return;

        if (audio.paused) {
            audio.volume = 0;
            return;
        }

        this._fadeAudio('titleMusic', audio, 0, 500, {
            pauseOnComplete: true,
            resetOnComplete: true,
            restoreVolume: 0,
        });
        this.titleMusicStarted = false;
    }

    _fadeOutGameMusic() {
        const audio = this.gameMusic;
        if (!audio) return;

        if (audio.paused || audio.currentTime <= 0) {
            audio.pause();
            try { audio.currentTime = 0; } catch (_) { /* ignore */ }
            audio.volume = 0;
            return;
        }

        this._fadeAudio('gameMusic', audio, 0, 500, {
            pauseOnComplete: true,
            resetOnComplete: true,
            restoreVolume: 0,
        });
    }

    _startRealmMusic() {
        if (this.currentRealmId === 'frontier') {
            this._fadeOutGameMusic();
            this._startDesertMusic();
        } else {
            this._fadeOutDesertMusic();
            this._startGameMusic();
        }
    }

    _startDesertMusic() {
        const audio = this.desertMusic;
        if (!audio || !this.settings.soundEnabled) return;

        audio.muted = false;
        this._cancelAudioFade('desertMusic');

        if (!audio.paused && audio.currentTime > 0.05) {
            audio.volume = 0.48;
            return;
        }

        try {
            audio.volume = 0.48;
            const playResult = audio.play();
            if (playResult && typeof playResult.then === 'function') {
                playResult.catch((error) => {
                    console.warn('Zendoria desert music play failed:', error);
                });
            }
        } catch (error) {
            console.warn('Zendoria desert music play failed:', error);
        }
    }

    _fadeOutDesertMusic() {
        const audio = this.desertMusic;
        if (!audio) return;

        if (audio.paused || audio.currentTime <= 0) {
            audio.pause();
            try { audio.currentTime = 0; } catch (_) { /* ignore */ }
            audio.volume = 0;
            return;
        }

        this._fadeAudio('desertMusic', audio, 0, 500, {
            pauseOnComplete: true,
            resetOnComplete: true,
            restoreVolume: 0,
        });
    }

    _playDeathSound() {
        const audio = this.deathSound;
        if (!audio || !this.settings.soundEnabled) return;

        this._cancelAudioFade('deathSound');
        try {
            audio.pause();
            audio.currentTime = 0;
            audio.volume = 1;
            const playResult = audio.play();
            if (playResult && typeof playResult.then === 'function') {
                playResult.catch((error) => {
                    console.warn('Zendoria death sound play failed:', error);
                });
            }
        } catch (error) {
            console.warn('Zendoria death sound play failed:', error);
        }
        this._synthesizePlayerDeathChord();
    }

    _stopDeathSound() {
        const audio = this.deathSound;
        if (!audio) return;
        this._cancelAudioFade('deathSound');
        try {
            audio.pause();
            audio.currentTime = 0;
        } catch (_) { /* ignore */ }
    }

    _fadeAudio(key, audio, target, duration, options = {}) {
        this._cancelAudioFade(key);

        const clampVolume = (value) => Math.max(0, Math.min(1, Number(value) || 0));
        const startVolume = clampVolume(audio.volume);
        const targetVolume = clampVolume(target);
        const startTime = performance.now();

        const finish = () => {
            audio.volume = targetVolume;
            if (options.pauseOnComplete) audio.pause();
            if (options.resetOnComplete) {
                try { audio.currentTime = 0; } catch (_) { /* ignore */ }
            }
            if (typeof options.restoreVolume === 'number') {
                audio.volume = clampVolume(options.restoreVolume);
            }
            this.audioFadeHandles[key] = 0;
        };

        if (duration <= 0 || Math.abs(startVolume - targetVolume) < 0.001) {
            finish();
            return;
        }

        const tick = (now) => {
            const t = Math.min(1, (now - startTime) / duration);
            audio.volume = clampVolume(startVolume + (targetVolume - startVolume) * t);

            if (t >= 1) {
                finish();
                return;
            }

            this.audioFadeHandles[key] = requestAnimationFrame(tick);
        };

        this.audioFadeHandles[key] = requestAnimationFrame(tick);
    }

    _cancelAudioFade(key) {
        if (this.audioFadeHandles[key]) {
            cancelAnimationFrame(this.audioFadeHandles[key]);
            this.audioFadeHandles[key] = 0;
        }
    }

    _ensureAudioCtx() {
        if (!this.audioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            this.audioCtx = new Ctx();
        }
        if (this.audioCtx.state === 'suspended') {
            this.audioCtx.resume().catch(() => {});
        }
    }

    _playCinematicSwell(duration = 2.0) {
        if (!this.settings.soundEnabled || this.settings.quietUi) return;
        try {
            this._ensureAudioCtx();
            const ctx = this.audioCtx;
            if (!ctx) return;
            const now = ctx.currentTime;
            
            // Shimmering minor/major ambient chord swell (A major/minor)
            const freqs = [220, 275, 330, 440]; // A3, C#4, E4, A4
            const masterAmp = ctx.createGain();
            masterAmp.gain.setValueAtTime(0, now);
            masterAmp.gain.linearRampToValueAtTime(0.12, now + duration * 0.7);
            masterAmp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
            
            masterAmp.connect(ctx.destination);
            
            freqs.forEach((f, idx) => {
                const osc = ctx.createOscillator();
                osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
                osc.frequency.setValueAtTime(f, now);
                // Pitch swell upward
                osc.frequency.exponentialRampToValueAtTime(f * 1.33, now + duration);
                
                const amp = ctx.createGain();
                amp.gain.setValueAtTime(0.02, now);
                
                osc.connect(amp).connect(masterAmp);
                osc.start(now);
                osc.stop(now + duration + 0.1);
            });
        } catch (_) {}
    }

    _playBossAwakeningCrescendo() {
        if (!this.settings.soundEnabled || this.settings.quietUi) return;
        try {
            this._ensureAudioCtx();
            const ctx = this.audioCtx;
            if (!ctx) return;
            const now = ctx.currentTime;
            const duration = 2.8;

            const osc1 = ctx.createOscillator();
            const osc2 = ctx.createOscillator();
            const amp = ctx.createGain();

            osc1.type = 'sawtooth';
            osc1.frequency.setValueAtTime(55, now); // A1
            osc1.frequency.exponentialRampToValueAtTime(330, now + duration); // E4

            osc2.type = 'square';
            osc2.frequency.setValueAtTime(55.5, now);
            osc2.frequency.exponentialRampToValueAtTime(330.5, now + duration);

            amp.gain.setValueAtTime(0.001, now);
            amp.gain.linearRampToValueAtTime(0.18, now + duration * 0.85);
            amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

            const filter = ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(120, now);
            filter.frequency.exponentialRampToValueAtTime(1800, now + duration);

            osc1.connect(filter);
            osc2.connect(filter);
            filter.connect(amp).connect(ctx.destination);

            osc1.start(now);
            osc2.start(now);
            osc1.stop(now + duration + 0.1);
            osc2.stop(now + duration + 0.1);
        } catch (_) {}
    }

    _synthesizePlayerDeathChord() {
        if (!this.settings.soundEnabled || this.settings.quietUi) return;
        try {
            this._ensureAudioCtx();
            const ctx = this.audioCtx;
            if (!ctx) return;
            const now = ctx.currentTime;
            const duration = 1.8;
            
            const rootFreqs = [220.00, 261.63, 329.63, 440.00]; // A3, C4, E4, A4 (A minor chord)
            
            const masterAmp = ctx.createGain();
            masterAmp.gain.setValueAtTime(0.12, now);
            masterAmp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
            masterAmp.connect(ctx.destination);
            
            rootFreqs.forEach((freq, idx) => {
                const osc = ctx.createOscillator();
                osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
                osc.frequency.setValueAtTime(freq, now);
                osc.frequency.exponentialRampToValueAtTime(freq * 0.4, now + duration);
                
                const filter = ctx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(800, now);
                filter.frequency.exponentialRampToValueAtTime(120, now + duration);
                
                osc.connect(filter).connect(masterAmp);
                osc.start(now);
                osc.stop(now + duration + 0.1);
            });
        } catch (_) {}
    }

    _initAmbientSynth() {
        if (!this.settings.soundEnabled || this.ambientSynth) return;
        try {
            this._ensureAudioCtx();
            const ctx = this.audioCtx;
            if (!ctx) return;

            const oscA = ctx.createOscillator();
            const oscB = ctx.createOscillator();
            const gainA = ctx.createGain();
            const gainB = ctx.createGain();

            oscA.type = 'sine';
            oscB.type = 'triangle';

            gainA.gain.setValueAtTime(0, ctx.currentTime);
            gainB.gain.setValueAtTime(0, ctx.currentTime);

            oscA.connect(gainA).connect(ctx.destination);
            oscB.connect(gainB).connect(ctx.destination);

            oscA.start();
            oscB.start();

            this.ambientSynth = {
                oscA,
                oscB,
                gainA,
                gainB,
                lastBiomeKey: null
            };
        } catch (_) {}
    }

    _stopAmbientSynth() {
        if (!this.ambientSynth) return;
        try {
            const synth = this.ambientSynth;
            this.ambientSynth = null;
            
            const ctx = this.audioCtx;
            if (ctx) {
                synth.gainA.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
                synth.gainB.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
                setTimeout(() => {
                    try { synth.oscA.stop(); } catch (_) {}
                    try { synth.oscB.stop(); } catch (_) {}
                }, 500);
            } else {
                try { synth.oscA.stop(); } catch (_) {}
                try { synth.oscB.stop(); } catch (_) {}
            }
        } catch (_) {}
    }

    _updateAmbientSynth(dt) {
        if (!this.settings.soundEnabled || this.settings.quietUi) {
            if (this.ambientSynth) this._stopAmbientSynth();
            return;
        }

        if (!this.ambientSynth) {
            this._initAmbientSynth();
        }

        if (!this.ambientSynth || !this.player || !this.world) return;

        try {
            const ctx = this.audioCtx;
            const synth = this.ambientSynth;
            
            const biome = this.world.getBiomeInfoAtWorld(this.player.cx, this.player.cy);
            const key = biome.key || 'driftmere';

            let baseFreqA = 80;
            let baseFreqB = 120;
            let targetGainA = 0;
            let targetGainB = 0;

            const masterMultiplier = this.settings.quietUi ? 0 : 0.45;

            if (key === 'driftmere') {
                baseFreqA = 75 + Math.sin(this.gameTime * 0.4) * 3;
                baseFreqB = 115 + Math.cos(this.gameTime * 0.25) * 4;
                targetGainA = (0.012 + Math.sin(this.gameTime * 0.3) * 0.004) * masterMultiplier;
                targetGainB = (0.008 + Math.cos(this.gameTime * 0.2) * 0.002) * masterMultiplier;
            } else if (key === 'desert' || key === 'canyon' || key === 'steppe') {
                baseFreqA = 170 + Math.sin(this.gameTime * 1.1) * 15;
                baseFreqB = 280 + Math.cos(this.gameTime * 0.75) * 25;
                targetGainA = (0.007 + Math.sin(this.gameTime * 0.6) * 0.003) * masterMultiplier;
                targetGainB = (0.005 + Math.cos(this.gameTime * 0.8) * 0.002) * masterMultiplier;
            } else if (key === 'tropics') {
                baseFreqA = 60 + Math.sin(this.gameTime * 0.15) * 1.5;
                baseFreqB = 90 + Math.cos(this.gameTime * 0.2) * 2;
                targetGainA = (0.014 + Math.sin(this.gameTime * 0.1) * 0.002) * masterMultiplier;
                targetGainB = 0.007 * masterMultiplier;
                
                if (Math.random() < dt * 0.28) {
                    this._playBeep(440 + Math.random() * 440, 0.15, 'sine', 0.005);
                }
            } else if (key === 'ruins') {
                baseFreqA = 50;
                baseFreqB = 100 + Math.sin(this.gameTime * 0.08) * 1;
                targetGainA = (0.016 + Math.sin(this.gameTime * 0.12) * 0.003) * masterMultiplier;
                targetGainB = (0.008 + Math.cos(this.gameTime * 0.1) * 0.002) * masterMultiplier;
            } else {
                baseFreqA = 80;
                baseFreqB = 120;
                targetGainA = 0.005 * masterMultiplier;
                targetGainB = 0.003 * masterMultiplier;
            }

            synth.oscA.frequency.setValueAtTime(baseFreqA, ctx.currentTime);
            synth.oscB.frequency.setValueAtTime(baseFreqB, ctx.currentTime);

            synth.gainA.gain.setTargetAtTime(targetGainA, ctx.currentTime, 0.3);
            synth.gainB.gain.setTargetAtTime(targetGainB, ctx.currentTime, 0.3);

        } catch (_) {}
    }

    _startOpeningCinematic() {
        // A concise landmark-led opening. It never exposes the atlas: every
        // composition is a finished, player-scale location and the entire
        // sequence resolves in under seven seconds.
        const playerSpawnCx = this.player?.cx ?? 24 * TILE;
        const playerSpawnCy = this.player?.cy ?? 38 * TILE;
        const openingComposition = (key, fallbackX, fallbackY) => {
            const prop = this.world?.decorProps?.find((candidate) => candidate.key === key);
            if (!prop) return { cx: fallbackX, cy: fallbackY };
            const profile = this._landmarkSceneProfile(prop) || {};
            return {
                // Horizontal bias deliberately places the subject on a third,
                // leaving its approach/path as the second half of the image.
                cx: prop.baseX + (profile.openingBiasX || 0),
                cy: prop.baseY - prop.h * (profile.focusY ?? 0.46)
                    + (profile.openingBiasY || 0),
            };
        };
        const shrineShot = openingComposition('starfallCrystalShrine', 28 * TILE, 29 * TILE);
        const archShot = openingComposition('driftwoodLanternArch', 42 * TILE, 34 * TILE);

        this.openingOverlayAlpha = 0;
        // The direct title-menu keydown handler and Input receive the same
        // activation event. Consume that edge exactly once here so it cannot
        // dismiss the opening on its first frame; a new press is immediately
        // eligible to skip, with no arbitrary grace-period dead zone.
        if (this.input) this.input.pressed = {};
        // Begin on the exact first composition.  The old cut started 160 px
        // west and immediately slid under the title, which made the first
        // seconds look like a broken camera seek rather than an intentional
        // establishing shot.
        this.camera.cutToCenter(shrineShot.cx, shrineShot.cy, 1);

        this.cinematic.play({
            id: 'opening',
            shots: [
                {
                    cx: shrineShot.cx, cy: shrineShot.cy,
                    duration: 0.32, hold: 0.92,
                    easing: 'easeOutQuad',
                    scale: 1,
                },
                {
                    cx: archShot.cx, cy: archShot.cy,
                    duration: 1.0, hold: 0.32,
                    easing: 'easeInOutCubic',
                    scale: 1,
                    onStart: () => { this._playCinematicSwell(3.6); },
                },
                {
                    // Hero begins on the left third, looking into the road and
                    // next objective instead of posing dead-centre in a prop
                    // catalogue. The final release returns to true follow.
                    cx: playerSpawnCx + 38, cy: playerSpawnCy + 4,
                    duration: 0.88, hold: 0.82,
                    easing: 'easeOutQuad',
                    scale: 1,
                },
            ],
            skippable: true,
            releaseTarget: this.player,
            releaseBlend: 0.35,
            onComplete: () => {
                this.openingOverlayAlpha = 0;
                this._crossfadeTitleToGameMusic(2200);
            }
        });
    }

    // Title/focus alpha for the landmark-led opening.
    _computeOpeningRevealAlpha() {
        const cin = this.cinematic;
        if (!cin || !cin.active || cin.id !== 'opening') return 0;
        const shotIdx = cin.currentShot;
        const shot = cin.shots[shotIdx];
        if (!shot) return 0;
        const total = (shot.duration || 0) + (shot.hold || 0);
        // One clean title beat only. Subsequent landmark and hero shots are
        // deliberately unobstructed, preventing stacked translucent graphics
        // from competing with the world/player reveal.
        if (shotIdx === 0) {
            // Fast legible arrival, a proper hold, then a short dissolve.  A
            // full-shot sine made the title dim at both the regression frame
            // and the moment most players first looked at the scene.
            const fadeIn = Math.min(1, cin.shotElapsed / 0.16);
            const fadeOut = Math.min(1, Math.max(0, total - cin.shotElapsed) / 0.24);
            return Math.max(0, Math.min(fadeIn, fadeOut));
        }
        return 0;
    }

    // Minimal title + skip hint overlay for the bounded landmark opening.
    // A quiet letterbox and translucent title glass keep typography readable
    // over trees and rain without hiding the authored world beneath it.
    _drawOpeningRevealOverlay(ctx) {
        const cin = this.cinematic;
        if (!cin || !cin.active || cin.id !== 'opening') return;
        const alpha = this._computeOpeningRevealAlpha();
        this.openingOverlayAlpha = alpha;

        const font = this.assets?.pixelFont;
        if (!font) return;

        ctx.save();

        const barAlpha = 0.34 + alpha * 0.14;
        const topBar = ctx.createLinearGradient(0, 0, 0, 24);
        topBar.addColorStop(0, `rgba(3, 10, 18, ${barAlpha})`);
        topBar.addColorStop(1, 'rgba(3, 10, 18, 0)');
        ctx.fillStyle = topBar;
        ctx.fillRect(0, 0, NATIVE_WIDTH, 24);
        const bottomBar = ctx.createLinearGradient(0, NATIVE_HEIGHT - 16, 0, NATIVE_HEIGHT);
        bottomBar.addColorStop(0, 'rgba(3, 10, 18, 0)');
        bottomBar.addColorStop(1, 'rgba(3, 10, 18, 0.64)');
        ctx.fillStyle = bottomBar;
        ctx.fillRect(0, NATIVE_HEIGHT - 16, NATIVE_WIDTH, 16);

        // Every beat owns a screen-space focal pool. This binds the three
        // camera cuts into one cinematic language and gives landmarks/hero a
        // deliberate value hierarchy without blurring the native pixel art.
        const focusByShot = [
            { x: 146, y: 111, tint: '102, 215, 196' },
            { x: 224, y: 112, tint: '244, 198, 106' },
            { x: 190, y: 116, tint: '127, 232, 242' },
        ];
        const focus = focusByShot[cin.currentShot] || focusByShot[0];
        const focusPool = ctx.createRadialGradient(focus.x, focus.y, 28, focus.x, focus.y, 230);
        focusPool.addColorStop(0, `rgba(${focus.tint}, 0.045)`);
        focusPool.addColorStop(0.42, 'rgba(7, 18, 27, 0)');
        focusPool.addColorStop(0.72, 'rgba(7, 18, 27, 0.08)');
        focusPool.addColorStop(1, 'rgba(3, 9, 16, 0.42)');
        ctx.fillStyle = focusPool;
        ctx.fillRect(0, 0, NATIVE_WIDTH, NATIVE_HEIGHT);

        // Treat captions as small editorial slugs, not title strips. The title
        // menu has already named the game; these identify the subject of each
        // composition and leave the majority of the frame to the world.
        const shot = cin.shots[cin.currentShot];
        const shotTotal = (shot?.duration || 0) + (shot?.hold || 0);
        const captionAlpha = Math.min(
            cin.currentShot === 0 ? Math.max(0, alpha) : 0.82,
            cin.shotElapsed / 0.16,
            Math.max(0, shotTotal - cin.shotElapsed) / 0.24,
        );
        const captions = [
            ['ECHO I', 'STARFALL SHRINE'],
            ['ECHO II', 'THE OLD ROAD'],
            ['ECHO III', 'DRIFTWALKER'],
        ];
        const [eyebrow, subject] = captions[cin.currentShot] || captions[0];
        if (captionAlpha > 0.01) {
            const plaqueW = Math.max(font.measure(eyebrow, 1), font.measure(subject, 1)) + 12;
            const plaqueX = cin.currentShot === 1 ? NATIVE_WIDTH - plaqueW - 7 : 7;
            const plaqueY = 5;
            ctx.globalAlpha = captionAlpha;
            ctx.fillStyle = 'rgba(5, 17, 25, 0.70)';
            ctx.fillRect(plaqueX, plaqueY, plaqueW, 18);
            ctx.fillStyle = cin.currentShot === 1 ? '#f4c66a' : '#66d7c4';
            ctx.fillRect(plaqueX, plaqueY, 2, 18);
            ctx.fillRect(plaqueX + 4, plaqueY + 3, 3, 1);
            font.draw(ctx, eyebrow, plaqueX + 8, plaqueY + 2, { color: '#9ecdc6', scale: 1 });
            font.draw(ctx, subject, plaqueX + 8, plaqueY + 9, { color: '#d8fff5', scale: 1 });
        }

        // Skip hint stays in the bottom-left across all three beats.
        ctx.globalAlpha = 0.48;
        // Leave two native pixels above the CSS canvas border. At the former
        // y=NATIVE_HEIGHT-10 position the glyph descenders touched the border
        // and were visibly clipped after integer upscaling.
        font.draw(ctx, 'SPACE  SKIP', 7, NATIVE_HEIGHT - 11, { color: '#9fc7df', scale: 1 });

        ctx.globalAlpha = 1;
        ctx.restore();
    }

    _startWardenHallRitualCinematic() {
        this._fadeOutGameMusic();
        this._playWardenHallMusicSwell();

        // Coordinates:
        // BONE MASK STONE: x = 14*TILE, y = 62*TILE (232, 1006)
        // memorial shrine: x = 18*TILE, y = 62*TILE (296, 1006)
        // LIRIEN STELE: x = 24*TILE, y = 62*TILE (392, 1006)
        // chest: x = 28*TILE, y = 62*TILE (456, 1006)
        this.cinematic.play({
            id: 'warden-hall-ritual',
            shots: [
                { cx: 14 * TILE + 8, cy: 62 * TILE + 8, duration: 1.5, hold: 0.5 },
                { cx: 18 * TILE + 8, cy: 62 * TILE + 8, duration: 1.5, hold: 0.5 },
                { cx: 24 * TILE + 8, cy: 62 * TILE + 8, duration: 1.5, hold: 0.5 },
                { cx: 28 * TILE + 8, cy: 62 * TILE + 8, duration: 1.5, hold: 0.5 }
            ],
            skippable: true,
            releaseTarget: this.player,
            releaseBlend: 0.8,
            onComplete: () => {
                this._stopWardenHallMusicSwell();
                this._startRealmMusic();
            }
        });
    }

    _setupAudioSourceNode(audio) {
        this._ensureAudioCtx();
        const ctx = this.audioCtx;
        if (!ctx) return;
        
        if (!audio._sourceNode) {
            audio._sourceNode = ctx.createMediaElementSource(audio);
            audio._gainNode = ctx.createGain();
            audio._gainNode.gain.value = 1.0;
            
            audio._filterNode = ctx.createBiquadFilter();
            audio._filterNode.type = 'lowpass';
            audio._filterNode.frequency.value = 20000;
            
            audio._sourceNode.connect(audio._filterNode).connect(audio._gainNode).connect(ctx.destination);
        }
    }

    _playWardenHallMusicSwell() {
        if (!this.settings.soundEnabled) return;
        
        try {
            const audio = this.titleMusic;
            if (!audio) return;

            this._setupAudioSourceNode(audio);
            
            audio.playbackRate = 0.55;
            audio.loop = true;
            audio.currentTime = 0;
            audio.muted = false;
            
            const ctx = this.audioCtx;
            if (ctx && audio._filterNode && audio._gainNode) {
                const now = ctx.currentTime;
                
                audio._filterNode.frequency.setValueAtTime(150, now);
                audio._filterNode.frequency.exponentialRampToValueAtTime(1000, now + 5.0);
                
                audio._gainNode.gain.setValueAtTime(0.01, now);
                audio._gainNode.gain.linearRampToValueAtTime(0.35, now + 5.0);
            } else {
                audio.volume = 0.35;
            }
            
            audio.play().catch(() => {});
        } catch (_) {}
    }

    _stopWardenHallMusicSwell() {
        try {
            const audio = this.titleMusic;
            if (!audio) return;
            
            const ctx = this.audioCtx;
            if (ctx && audio._gainNode) {
                audio._gainNode.gain.setTargetAtTime(0, ctx.currentTime, 0.5);
                setTimeout(() => {
                    try {
                        audio.pause();
                        audio.playbackRate = 1.0;
                        if (audio._filterNode) audio._filterNode.frequency.value = 20000;
                        if (audio._gainNode) audio._gainNode.gain.value = 1.0;
                    } catch (_) {}
                }, 1000);
            } else {
                audio.pause();
                audio.playbackRate = 1.0;
            }
        } catch (_) {}
    }

    _crossfadeTitleToGameMusic(duration = 2000) {
        if (!this.settings.soundEnabled) return;
        
        const titleAudio = this.titleMusic;
        if (titleAudio && !titleAudio.paused) {
            this._fadeAudio('titleMusic', titleAudio, 0, duration, {
                pauseOnComplete: true,
                resetOnComplete: true,
                restoreVolume: 0,
            });
            this.titleMusicStarted = false;
        }

        const gameAudio = this.gameMusic;
        if (gameAudio) {
            gameAudio.muted = false;
            this._cancelAudioFade('gameMusic');
            gameAudio.volume = 0;
            try {
                gameAudio.play().then(() => {
                    this._fadeAudio('gameMusic', gameAudio, 0.48, duration, { restoreVolume: 0.48 });
                }).catch(() => {});
            } catch (_) {}
        }
    }
}
