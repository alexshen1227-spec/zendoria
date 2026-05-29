#!/usr/bin/env python3
"""Generate placeholder 32x32 item icons for Zendoria's item framework.

These are drop-in targets so the artist (or an AI art pass — see ITEM_PROMPTS.md)
can replace them one-for-one with real pixel art. The live game currently draws
PROCEDURAL icons (js/items.js drawItemIcon) so it works with or without these
files; these exist for the art pipeline and as a visual reference for intent.

Run:  python scripts/gen_item_placeholders.py
Out:  assets/items/<id>.png  (32x32, nearest-neighbor pixel art)
"""
import os
from PIL import Image, ImageDraw

OUT_DIR = os.path.join(os.path.dirname(__file__), '..', 'assets', 'items')

RARITY = {
    'common':    ('#b8c0c8', '#6b7480'),
    'uncommon':  ('#6fcf6f', '#2f7a32'),
    'rare':      ('#5aa9ff', '#2b5fa8'),
    'epic':      ('#c77dff', '#7a3fb0'),
    'legendary': ('#ffb347', '#b06a1c'),
}

# (id, type, rarity) — must match ITEM_DEFS in js/items.js
ITEMS = [
    ('foamBread', 'consumable', 'common'),
    ('tideHerb', 'consumable', 'uncommon'),
    ('emberDraught', 'consumable', 'uncommon'),
    ('goldPouch', 'consumable', 'common'),
    ('saltCrystal', 'material', 'common'),
    ('rustScrap', 'material', 'common'),
    ('driftPearl', 'material', 'rare'),
    ('amberChunk', 'material', 'rare'),
    ('wardenSigil', 'key', 'epic'),
    ('echoFragment', 'relic', 'legendary'),
]

S = 32  # icon size


def draw_glyph(d, kind, color):
    cx = cy = S / 2
    u = S / 8
    if kind == 'consumable':  # potion
        d.rectangle([cx - u, cy - 2.5 * u, cx + u, cy - 1.5 * u], fill=color)  # neck
        d.rectangle([cx - 2 * u, cy - 0.5 * u, cx + 2 * u, cy + 3 * u], fill=color)  # flask
    elif kind == 'material':  # gem (diamond)
        d.polygon([(cx, cy - 3 * u), (cx + 2.6 * u, cy), (cx, cy + 3 * u), (cx - 2.6 * u, cy)], fill=color)
    elif kind == 'key':
        d.ellipse([cx - 2.6 * u, cy - 2.6 * u, cx + 0.2 * u, cy + 0.2 * u], outline=color, width=2)
        d.rectangle([cx - 0.4 * u, cy - 0.4 * u, cx + 2.8 * u, cy + 0.4 * u], fill=color)
        d.rectangle([cx + 1.8 * u, cy + 0.4 * u, cx + 2.6 * u, cy + 1.8 * u], fill=color)
    else:  # relic: 4-point star
        d.polygon([(cx, cy - 3.2 * u), (cx + u, cy - u), (cx + 3.2 * u, cy),
                   (cx + u, cy + u), (cx, cy + 3.2 * u), (cx - u, cy + u),
                   (cx - 3.2 * u, cy), (cx - u, cy - u)], fill=color)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    for item_id, kind, rarity in ITEMS:
        body, edge = RARITY[rarity]
        img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        d.rectangle([0, 0, S - 1, S - 1], fill=edge)          # border
        d.rectangle([2, 2, S - 3, S - 3], fill=body)          # body
        draw_glyph(d, kind, edge)
        img.save(os.path.join(OUT_DIR, f'{item_id}.png'))
    print(f'Wrote {len(ITEMS)} placeholder icons to assets/items/')


if __name__ == '__main__':
    main()
