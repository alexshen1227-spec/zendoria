export class Boat {
    constructor(x, y, assets) {
        this.x = x;
        this.y = y;
        this.w = 28;
        this.h = 20;
        this.sprite = assets.rowboatSprite;
        this.bob = 0;
        this.ridden = false;
    }

    get cx() { return this.x + this.w / 2; }
    get cy() { return this.y + this.h / 2; }

    getInteractRect() {
        // Generous range so the player can mount from any approach side.
        return { x: this.x - 14, y: this.y - 12, w: this.w + 28, h: this.h + 26 };
    }

    getCollider() {
        return {
            x: Math.round(this.x + 4),
            y: Math.round(this.y + this.h - 6),
            w: this.w - 8,
            h: 4,
        };
    }

    get sortY() { return this.y + this.h; }

    update(dt) {
        this.bob += dt;
    }

    draw(ctx) {
        // Looksmaxx (Agent 3, R12): when the boat is moored (not ridden),
        // a faint water ripple ring expands and fades around its hull —
        // reads as gentle wake from the bob. Skipped while ridden to keep
        // the perf cost out of the active-rowing pipeline (the boat-wake
        // particle emitter in game.js handles that case).
        const bobOffset = this.ridden ? 0 : Math.round(Math.sin(this.bob * 1.8) * 0.6);
        const x = Math.round(this.x);
        const y = Math.round(this.y) + bobOffset;

        if (!this.ridden) {
            const rippleT = (this.bob * 0.55) % 1;
            const rippleR = 6 + rippleT * 12;
            const rippleA = (1 - rippleT) * 0.32;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = `rgba(200, 230, 255, ${rippleA})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(x + this.w / 2, y + this.h - 1, rippleR, rippleR * 0.35, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.fillRect(x + 2, y + this.h - 1, this.w - 4, 2);
        ctx.drawImage(this.sprite, x, y);
    }
}
