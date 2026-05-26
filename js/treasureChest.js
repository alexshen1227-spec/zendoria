export class TreasureChest {
    constructor(definition, images = {}, opened = false) {
        this.id = definition.id || 'desert-treasure-chest';
        this.prompt = definition.prompt || 'E: OPEN TREASURE';
        this.baseX = definition.x;
        this.baseY = definition.y;
        this.closedImage = images.closed || null;
        this.openImage = images.open || null;
        this.openStrip = images.openStrip || null;
        this.glowTimer = 0;
        this.activeTimer = 0;
        this.opened = !!opened;
        
        // Anim state:
        this.openAnimTime = opened ? 99 : 0;
        this.isOpening = false;

        this._syncBounds();
    }

    get cx() { return this.x + this.w / 2; }
    get cy() { return this.y + this.h / 2; }
    get sortY() { return this.y + this.h; }

    update(dt) {
        this.glowTimer += dt;
        this.activeTimer = Math.max(0, this.activeTimer - dt);
        if (this.isOpening) {
            this.openAnimTime += dt;
            if (this.openAnimTime >= 0.6) { // 4 frames * 0.15s per frame
                this.isOpening = false;
            }
        }
    }

    setOpened(opened = true) {
        const wasClosed = !this.opened;
        this.opened = !!opened;
        this.activeTimer = 1.35;
        if (opened && wasClosed) {
            this.isOpening = true;
            this.openAnimTime = 0;
        } else if (opened) {
            this.openAnimTime = 99;
        }
        this._syncBounds();
    }

    getCollider() {
        const footprintW = Math.max(18, Math.round(this.w * 0.46));
        const footprintH = 6;
        return {
            x: Math.round(this.cx - footprintW / 2),
            y: this.y + this.h - footprintH,
            w: footprintW,
            h: footprintH,
        };
    }

    getInteractRect() {
        return {
            x: this.x - 10,
            y: this.y - 8,
            w: this.w + 20,
            h: this.h + 16,
        };
    }

    draw(ctx) {
        const activeMix = this.activeTimer > 0 ? Math.min(1, this.activeTimer / 1.35) : 0;
        const pulse = Math.sin(this.glowTimer * 3.1) * 0.5 + 0.5;
        const glowAlpha = this.opened
            ? 0.08 + pulse * 0.05 + activeMix * 0.16
            : 0.12 + pulse * 0.09 + activeMix * 0.18;

        ctx.fillStyle = `rgba(0, 0, 0, ${0.22 + activeMix * 0.08})`;
        ctx.beginPath();
        ctx.ellipse(this.cx, this.y + this.h - 3, this.w * 0.36, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        const aura = ctx.createRadialGradient(
            this.cx,
            this.y + this.h * 0.44,
            1,
            this.cx,
            this.y + this.h * 0.44,
            this.w * (this.opened ? 0.72 : 0.82),
        );
        aura.addColorStop(0, `rgba(255, 224, 116, ${glowAlpha})`);
        aura.addColorStop(0.55, `rgba(255, 182, 82, ${glowAlpha * 0.55})`);
        aura.addColorStop(1, 'rgba(255, 182, 82, 0)');
        ctx.fillStyle = aura;
        ctx.fillRect(this.x - 14, this.y - 14, this.w + 28, this.h + 24);

        let drewChest = false;
        if (this.openStrip && this.openStrip.image) {
            let frameIdx = 0;
            if (this.opened) {
                if (this.isOpening) {
                    frameIdx = Math.min(3, Math.floor(this.openAnimTime / 0.15));
                } else {
                    frameIdx = 3;
                }
            }
            this.openStrip.drawFrame(ctx, frameIdx, 0, this.x, this.y);
            drewChest = true;
        }

        if (!drewChest) {
            const image = this._currentImage();
            if (image) {
                ctx.drawImage(image, this.x, this.y, this.w, this.h);
                drewChest = true;
            }
        }

        if (!drewChest) {
            ctx.fillStyle = '#5f442c';
            ctx.fillRect(this.x + 4, this.y + 14, this.w - 8, this.h - 16);
            ctx.fillStyle = '#8e6a43';
            ctx.fillRect(this.x + 8, this.y + 8, this.w - 16, 12);
        }

        // Floating reward item
        if (this.opened && this.activeTimer > 0 && this.itemImage) {
            const progress = 1 - (this.activeTimer / 1.35); // 0 -> 1
            const floatDist = progress * 24;
            const drawX = Math.round(this.cx - this.itemImage.width / 2);
            const drawY = Math.round(this.y - 12 - floatDist);
            const opacity = this.activeTimer / 1.35; // 1 -> 0

            ctx.save();
            ctx.globalAlpha = opacity;

            // Looksmaxx (Agent 3, R12): the reward item now subtly rotates
            // around its center (±10° via sin) AND has a starburst
            // expanding behind it through the first half of the animation.
            // Reads as a victorious presentation rather than a static
            // floating sprite.
            const rotPhase = this.glowTimer * 3.2;
            const rot = Math.sin(rotPhase) * 0.18;

            const glowR = 16 + Math.sin(this.glowTimer * 4) * 2;
            const glow = ctx.createRadialGradient(
                this.cx,
                drawY + this.itemImage.height / 2,
                1,
                this.cx,
                drawY + this.itemImage.height / 2,
                glowR
            );
            glow.addColorStop(0, 'rgba(255, 224, 116, 0.7)');
            glow.addColorStop(0.5, 'rgba(255, 182, 82, 0.35)');
            glow.addColorStop(1, 'rgba(255, 182, 82, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(this.cx, drawY + this.itemImage.height / 2, glowR, 0, Math.PI * 2);
            ctx.fill();

            // Starburst — 4 short lines radiating, only during opening burst.
            if (progress < 0.6) {
                const bAlpha = (1 - progress / 0.6) * 0.6;
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                ctx.strokeStyle = `rgba(255, 240, 200, ${bAlpha})`;
                ctx.lineWidth = 1;
                const bcx = this.cx;
                const bcy = drawY + this.itemImage.height / 2;
                for (let b = 0; b < 4; b++) {
                    const a = (b / 4) * Math.PI * 2 + Math.PI / 4 + rotPhase * 0.1;
                    const r0 = 8;
                    const r1 = 18;
                    ctx.beginPath();
                    ctx.moveTo(bcx + Math.cos(a) * r0, bcy + Math.sin(a) * r0);
                    ctx.lineTo(bcx + Math.cos(a) * r1, bcy + Math.sin(a) * r1);
                    ctx.stroke();
                }
                ctx.restore();
            }

            // Rotated sprite.
            ctx.translate(this.cx, drawY + this.itemImage.height / 2);
            ctx.rotate(rot);
            ctx.drawImage(
                this.itemImage,
                -this.itemImage.width / 2,
                -this.itemImage.height / 2,
            );
            ctx.restore();
        }
    }

    _currentImage() {
        return this.opened
            ? (this.openImage || this.closedImage)
            : (this.closedImage || this.openImage);
    }

    _syncBounds() {
        if (this.openStrip) {
            this.w = 48;
            this.h = 40;
        } else {
            const image = this._currentImage();
            if (image) {
                const maxW = 76;
                const maxH = 64;
                const scale = Math.min(maxW / image.width, maxH / image.height);
                this.w = Math.max(48, Math.round(image.width * scale));
                this.h = Math.max(36, Math.round(image.height * scale));
            } else {
                this.w = 62;
                this.h = 48;
            }
        }

        this.x = Math.round(this.baseX - this.w / 2);
        this.y = Math.round(this.baseY - this.h);
    }
}
