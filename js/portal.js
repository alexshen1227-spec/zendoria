export class Portal {
    constructor(definition, image) {
        this.id = definition.id;
        this.targetRealmId = definition.targetRealmId;
        this.arrivalKey = definition.arrivalKey;
        this.prompt = definition.prompt;
        this.image = image;
        this.baseX = definition.x;
        this.baseY = definition.y;
        this.markerType = definition.markerType || 'portal';
        // Round 4 — gating flags. game.js _activatePortal honors these to
        // block the player from entering a portal before the right unlocks.
        this.requiresRelic = !!definition.requiresRelic;
        this.requiresPillars = !!definition.requiresPillars;

        if (image) {
            const maxW = 82;
            const maxH = 88;
            const scale = Math.min(maxW / image.width, maxH / image.height);
            this.w = Math.max(44, Math.round(image.width * scale));
            this.h = Math.max(48, Math.round(image.height * scale));
        } else {
            this.w = 44;
            this.h = 36;
        }
        this.x = Math.round(this.baseX - this.w / 2);
        this.y = Math.round(this.baseY - this.h);
        this.pulseTimer = 0;
        this.lockedReason = '';
        this.lockPulse = 0;
    }

    get cx() { return this.x + this.w / 2; }
    get cy() { return this.y + this.h / 2; }
    get sortY() { return this.y + this.h; }

    update(dt) {
        this.pulseTimer += dt;
        if (this.lockPulse > 0) this.lockPulse = Math.max(0, this.lockPulse - dt * 2.4);
    }

    getInteractRect() {
        return {
            x: this.x + 4,
            y: this.y + Math.max(8, Math.round(this.h * 0.28)),
            w: this.w - 8,
            h: Math.max(48, Math.round(this.h * 0.9)),
        };
    }

    getCollider() {
        const colliderW = Math.max(12, Math.round(this.w * 0.42));
        const colliderH = 6;
        return {
            x: Math.round(this.cx - colliderW / 2),
            y: Math.round(this.y + this.h - colliderH - 2),
            w: colliderW,
            h: colliderH,
        };
    }

    draw(ctx) {
        const pulse = Math.sin(this.pulseTimer * 3.4) * 0.5 + 0.5;
        const locked = !!this.lockedReason;
        const lockPulse = this.lockPulse || 0;

        ctx.fillStyle = locked
            ? `rgba(12, 6, 10, ${0.32 + pulse * 0.08})`
            : `rgba(10, 14, 24, ${0.24 + pulse * 0.08})`;
        ctx.beginPath();
        ctx.ellipse(this.cx, this.y + this.h - 2, this.w * 0.32, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        const aura = ctx.createRadialGradient(
            this.cx,
            this.y + this.h * 0.5,
            2,
            this.cx,
            this.y + this.h * 0.5,
            this.w * 0.7,
        );
        if (locked) {
            aura.addColorStop(0, `rgba(255, 116, 142, ${0.08 + pulse * 0.07 + lockPulse * 0.14})`);
            aura.addColorStop(0.5, `rgba(255, 190, 110, ${0.04 + pulse * 0.05})`);
            aura.addColorStop(1, 'rgba(255, 116, 142, 0)');
        } else {
            aura.addColorStop(0, `rgba(155, 240, 255, ${0.1 + pulse * 0.1})`);
            aura.addColorStop(0.5, `rgba(117, 169, 255, ${0.07 + pulse * 0.08})`);
            aura.addColorStop(1, 'rgba(117, 169, 255, 0)');
        }
        ctx.fillStyle = aura;
        ctx.fillRect(this.x - 10, this.y - 6, this.w + 20, this.h + 12);

        if (this.image) {
            ctx.save();
            if (locked) ctx.globalAlpha = 0.58 + pulse * 0.12;
            ctx.drawImage(this.image, this.x, this.y, this.w, this.h);
            ctx.restore();
        } else {
            ctx.fillStyle = '#34294f';
            ctx.fillRect(this.x + 4, this.y + 2, this.w - 8, this.h - 2);
            ctx.fillStyle = '#78d7ff';
            ctx.fillRect(this.x + 8, this.y + 5, this.w - 16, this.h - 8);
        }

        if (locked) {
            const gateY = Math.round(this.y + this.h * 0.48);
            ctx.save();
            const bandAlpha = 0.62 + pulse * 0.22 + lockPulse * 0.16;
            ctx.fillStyle = `rgba(20, 4, 10, ${0.55 + lockPulse * 0.18})`;
            ctx.fillRect(
                Math.round(this.cx - this.w * 0.25),
                gateY - 11,
                Math.round(this.w * 0.5),
                24,
            );
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = `rgba(255, 88, 122, ${bandAlpha})`;
            ctx.lineWidth = 1;
            for (let rung = -1; rung <= 1; rung++) {
                const y = gateY + rung * 7;
                ctx.fillStyle = `rgba(255, 88, 122, ${bandAlpha})`;
                ctx.fillRect(Math.round(this.cx - this.w * 0.24), y - 1, Math.round(this.w * 0.48), 2);
                ctx.beginPath();
                ctx.moveTo(Math.round(this.cx - this.w * 0.23), y + 0.5);
                ctx.lineTo(Math.round(this.cx + this.w * 0.23), y + 0.5);
                ctx.stroke();
            }
            ctx.strokeStyle = `rgba(255, 216, 150, ${0.4 + pulse * 0.22})`;
            ctx.beginPath();
            ctx.moveTo(Math.round(this.cx - this.w * 0.2), gateY - 12.5);
            ctx.lineTo(Math.round(this.cx + this.w * 0.2), gateY + 12.5);
            ctx.moveTo(Math.round(this.cx + this.w * 0.2), gateY - 12.5);
            ctx.lineTo(Math.round(this.cx - this.w * 0.2), gateY + 12.5);
            ctx.stroke();
            ctx.fillStyle = `rgba(255, 226, 150, ${0.42 + pulse * 0.28})`;
            ctx.fillRect(Math.round(this.cx - 1), gateY - 1, 2, 2);
            ctx.restore();
            return;
        }

        // Looksmaxx (Agent 3, R12): portal sparkle motes drifting upward
        // through the portal mouth. Six motes with staggered phases so it
        // reads as continuous arcane traffic. Cheaper than particle system
        // since they re-position each frame (no allocations).
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let m = 0; m < 6; m++) {
            const phase = (this.pulseTimer * 0.45 + m * 0.17) % 1;
            const my = this.y + this.h - 6 - phase * (this.h - 12);
            const mx = this.cx + Math.sin(this.pulseTimer * 1.6 + m * 1.1) * (this.w * 0.18);
            const moteAlpha = (1 - Math.abs(phase - 0.5) * 1.6) * 0.85;
            if (moteAlpha <= 0) continue;
            // Color varies per mote — cyan + white + lavender mix.
            const color = m % 3 === 0
                ? `rgba(220, 240, 255, ${moteAlpha})`
                : m % 3 === 1
                    ? `rgba(160, 220, 255, ${moteAlpha})`
                    : `rgba(200, 200, 255, ${moteAlpha})`;
            ctx.fillStyle = color;
            ctx.fillRect(Math.round(mx - 1), Math.round(my - 1), 2, 2);
        }
        // Pulsing portal "lip" at the bottom of the doorway — the ground
        // contact point where the rift meets the world.
        const lipAlpha = 0.25 + pulse * 0.25;
        ctx.fillStyle = `rgba(180, 230, 255, ${lipAlpha})`;
        ctx.fillRect(
            Math.round(this.cx - this.w * 0.22),
            Math.round(this.y + this.h - 4),
            Math.round(this.w * 0.44),
            1,
        );
        ctx.restore();
    }
}
