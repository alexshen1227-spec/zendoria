// Listening tile — Lighthouse Turn 1 (R8). A still-room interactable used in
// "The Hour Between," the small bay between the Aether Vault and the Warden
// Hall. The player holds E for ~1.5s while standing on the tile to "listen"
// to a memory; the read state persists across saves via the standard lore-stone
// merge path. Visuals are intentionally subtle — two concentric circles drawn
// every frame, a fill arc during the hold. Pure Canvas 2D primitives, no new
// art assets.

const HOLD_DURATION = 1.5;          // seconds of held E to complete a listen
const TILE_RADIUS_OUTER = 14;       // px
const TILE_RADIUS_INNER = 10;       // px
const ARC_STROKE_WIDTH = 1;         // px, while filling
const CANCEL_FADE_HOLD = 0.3;       // freeze the arc this long after cancel
const CANCEL_FADE_OUT = 0.4;        // then fade to zero over this long

const COLOR_BLUE = '142, 220, 236'; // rgb triple matching existing lore aura
const COLOR_ARC = '#ffd88a';        // warm-gold gather color
const COLOR_INNER_DOT = '#8effec';

export class ListeningTile {
    constructor(definition, assets = null) {
        this.id = definition.id;
        this.memoryTitle = (definition.title || 'MEMORY').toUpperCase();
        this.memoryBody = (definition.body || '').toUpperCase();
        // Place by tile-pixel coords like LoreStone does.
        this.cx = Math.round(definition.x);
        this.cy = Math.round(definition.y);
        this.glyphImage = assets?.environmentProps?.listeningTileGlyph || null;
        this.read = false;
        this.glowTimer = Math.random() * Math.PI * 2;

        // Hold state — driven by Game._updateListeningTiles when player is on tile.
        this.holdProgress = 0;       // 0..1
        this.cancelTimer = 0;        // counts down from CANCEL_FADE_HOLD+CANCEL_FADE_OUT
        this.cancelFromProgress = 0; // snapshot of progress at cancel start
    }

    get sortY() { return this.cy + 8; }
    get holdDuration() { return HOLD_DURATION; }

    update(dt) {
        this.glowTimer += dt;
        if (this.cancelTimer > 0) this.cancelTimer = Math.max(0, this.cancelTimer - dt);
        if (this._completeFlash > 0) this._completeFlash = Math.max(0, this._completeFlash - dt * 1.2);
    }

    // 14 px ring around the center.
    getInteractRect() {
        return { x: this.cx - 14, y: this.cy - 14, w: 28, h: 28 };
    }

    // Tile is not a collider — the player walks across it freely.
    getCollider() { return null; }

    setRead(read = true) { this.read = !!read; }

    // Called by Game each frame while player is standing on this tile AND
    // holding E. Returns true if this frame completes the listen.
    advanceHold(dt) {
        if (this.read) return false;
        this.cancelTimer = 0;
        this.holdProgress = Math.min(1, this.holdProgress + dt / HOLD_DURATION);
        return this.holdProgress >= 1;
    }

    // Called when the player walks off or releases E mid-hold.
    cancelHold() {
        if (this.holdProgress <= 0 || this.read) {
            this.holdProgress = 0;
            this.cancelTimer = 0;
            return;
        }
        this.cancelFromProgress = this.holdProgress;
        this.holdProgress = 0;
        this.cancelTimer = CANCEL_FADE_HOLD + CANCEL_FADE_OUT;
    }

    // After a memory finishes playing.
    completeListen() {
        this.holdProgress = 0;
        this.cancelTimer = 0;
        this.read = true;
        // Looksmaxx (Agent 3, R12): brief celebratory pulse so the listen
        // completion lands as an event rather than a silent state flip.
        this._completeFlash = 0.85;
    }

    draw(ctx, playerNearby = false, playerOnTile = false) {
        // Ground shadow — very faint disc.
        ctx.fillStyle = 'rgba(0, 0, 0, 0.20)';
        ctx.beginPath();
        ctx.ellipse(this.cx, this.cy + 2, 10, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        const isCb = typeof window !== 'undefined' && window.zendoriaColorblind;
        const colorBlue = isCb ? '255, 165, 0' : COLOR_BLUE;
        const colorInnerDot = isCb ? '#ffff00' : COLOR_INNER_DOT;
        const colorArc = isCb ? '#ffff00' : COLOR_ARC;

        if (isCb && !this.read) {
            // Draw a high-contrast circular backdrop/halo behind the glyph
            ctx.fillStyle = 'rgba(255, 165, 0, 0.24)'; // high-contrast orange halo
            ctx.beginPath();
            ctx.arc(this.cx, this.cy, 9, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.strokeStyle = 'rgba(255, 165, 0, 0.65)'; // high-contrast orange border
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(this.cx, this.cy, 9, 0, Math.PI * 2);
            ctx.stroke();
        }

        if (this.glyphImage) {
            ctx.save();
            ctx.globalAlpha *= this.read ? 0.35 : 0.72;
            ctx.drawImage(this.glyphImage, this.cx - 7, this.cy - 7);
            ctx.restore();
        }

        const pulse = Math.sin(this.glowTimer * 1.6) * 0.5 + 0.5;

        // After-read state: a single quiet dot, no rings, no pulse.
        if (this.read) {
            ctx.fillStyle = `rgba(${colorBlue}, 0.10)`;
            ctx.beginPath();
            ctx.arc(this.cx, this.cy, 2, 0, Math.PI * 2);
            ctx.fill();
            // Looksmaxx (Agent 3, R12): completion flash — expanding
            // gold ring + bright center pop, decays over ~0.7s. Drawn
            // additive so it stacks with anything underneath.
            if (this._completeFlash > 0) {
                const t = this._completeFlash;
                const exp = 1 - t;
                const r = 4 + exp * 22;
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                ctx.strokeStyle = `rgba(255, 230, 150, ${t * 0.85})`;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(this.cx, this.cy, r, 0, Math.PI * 2);
                ctx.stroke();
                // Inner brighter ring.
                ctx.strokeStyle = `rgba(255, 255, 220, ${t * 0.6})`;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(this.cx, this.cy, Math.max(2, r - 5), 0, Math.PI * 2);
                ctx.stroke();
                // Hot core dot.
                ctx.fillStyle = `rgba(255, 255, 230, ${t})`;
                ctx.beginPath();
                ctx.arc(this.cx, this.cy, Math.max(0.8, 2 * t), 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
            return;
        }

        // Outer ring — breath alpha varies with proximity per Ephren's spec.
        let outerAlpha;
        if (playerOnTile)        outerAlpha = 0.35;
        else if (playerNearby)   outerAlpha = pulse * 0.10 + 0.15;
        else                     outerAlpha = 0.15;

        ctx.strokeStyle = `rgba(${colorBlue}, ${outerAlpha.toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(this.cx, this.cy, TILE_RADIUS_OUTER, 0, Math.PI * 2);
        ctx.stroke();

        // Inner ring — same color, half the outer alpha (steadier).
        ctx.strokeStyle = `rgba(${colorBlue}, ${(outerAlpha * 0.55).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(this.cx, this.cy, TILE_RADIUS_INNER, 0, Math.PI * 2);
        ctx.stroke();

        // Center dot only when the player is standing on the tile.
        if (playerOnTile) {
            ctx.fillStyle = colorInnerDot;
            ctx.beginPath();
            ctx.arc(this.cx, this.cy, 1.5, 0, Math.PI * 2);
            ctx.fill();
        }

        // Hold-to-fill arc — clockwise from 12 o'clock as the player holds E.
        const arcFrac = this.holdProgress > 0
            ? this.holdProgress
            : (this.cancelTimer > CANCEL_FADE_OUT
                ? this.cancelFromProgress
                : (this.cancelTimer / CANCEL_FADE_OUT) * this.cancelFromProgress);
        if (arcFrac > 0.001) {
            const startAngle = -Math.PI / 2;
            const endAngle = startAngle + Math.PI * 2 * arcFrac;
            const arcAlpha = this.holdProgress > 0
                ? 0.95
                : (this.cancelTimer > CANCEL_FADE_OUT
                    ? 0.7
                    : 0.7 * (this.cancelTimer / CANCEL_FADE_OUT));
            ctx.strokeStyle = colorArc;
            ctx.globalAlpha = arcAlpha;
            ctx.lineWidth = ARC_STROKE_WIDTH;
            ctx.beginPath();
            ctx.arc(this.cx, this.cy, TILE_RADIUS_INNER, startAngle, endAngle);
            ctx.stroke();
            ctx.globalAlpha = 1;
        }
    }
}
