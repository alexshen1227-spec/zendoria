"""Audit sprite assets for unremoved white or lagoon-colour backgrounds.

Detects PNGs whose corner pixels are predominantly white *and* opaque,
which is the signature of an unremoved matte that the runtime
`removeEdgeMatte` would normally strip. It also detects the blue-green matte
range found in old tropical composite renders. Known source sheets that are
deliberately extracted/cleaned at runtime are reported separately; any other
matte finding exits non-zero so this is useful in CI.

Usage:
    python scripts/audit_white_backgrounds.py [path...]

Each path can be a file or a directory.
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image


RUNTIME_WHITE_MATTE_SOURCES = {
    "ai_sheet_1.png",
    "rowboat_sheet.png",
}
UNUSED_MATTE_SOURCES = {
    # Retained as source material, but deliberately absent from loadGameAssets.
    "ai_sheet_2.png",
}
RUNTIME_LAGOON_MATTE_SOURCES = {
    "tropics_lily_cluster.png",
    "tropics_ruins.png",
    "tropics_ruin_wall.png",
}


def corner_samples(img: Image.Image, inset: int = 2) -> list[tuple[int, int, int, int]]:
    """Sample 5x5 patches at each of the four corners (inset by `inset` px)."""
    w, h = img.size
    pixels = img.load()
    samples = []
    coords = [
        (inset, inset),
        (w - 1 - inset, inset),
        (inset, h - 1 - inset),
        (w - 1 - inset, h - 1 - inset),
    ]
    for cx, cy in coords:
        rs = gs = bs = a_s = 0
        n = 0
        for dy in range(-2, 3):
            for dx in range(-2, 3):
                x = max(0, min(w - 1, cx + dx))
                y = max(0, min(h - 1, cy + dy))
                p = pixels[x, y]
                if len(p) == 4:
                    r, g, b, a = p
                else:
                    r, g, b = p
                    a = 255
                rs += r
                gs += g
                bs += b
                a_s += a
                n += 1
        samples.append((rs // n, gs // n, bs // n, a_s // n))
    return samples


def audit_image(path: Path) -> tuple[str, str]:
    img = Image.open(path).convert("RGBA")
    samples = corner_samples(img)

    lagoon_pixels = 0
    lagoon_long_run_rows = 0
    total = img.width * img.height
    pixels = img.load()
    for y in range(img.height):
        run = 0
        longest_run = 0
        for x in range(img.width):
            r, g, b, a = pixels[x, y]
            matches_lagoon = (
                a > 0
                and r <= 45
                and 70 <= g <= 190
                and 80 <= b <= 205
                and g > r * 1.8
                and b > r * 1.8
                and -55 <= b - g <= 80
            )
            if matches_lagoon:
                lagoon_pixels += 1
                run += 1
                longest_run = max(longest_run, run)
            else:
                run = 0
        if longest_run >= img.width * 0.55:
            lagoon_long_run_rows += 1
    lagoon_ratio = lagoon_pixels / total if total else 0.0
    lagoon_run_ratio = lagoon_long_run_rows / img.height if img.height else 0.0

    bright_opaque = 0
    transparent = 0
    total = len(samples)
    for r, g, b, a in samples:
        if a < 24:
            transparent += 1
        elif r > 230 and g > 230 and b > 230:
            bright_opaque += 1

    detail = ", ".join(
        f"({r:>3},{g:>3},{b:>3},a={a:>3})" for r, g, b, a in samples
    ) + (
        f"; lagoon-range={lagoon_ratio * 100:.1f}%"
        f", long-row={lagoon_run_ratio * 100:.1f}%"
    )

    # A large object can legitimately be teal (NPC clothing, a carnival
    # tent). A matte instead creates long near-horizontal colour runs across
    # much of the image for several rows, which is the rectangular-box glitch
    # players actually see when it is composited over the world.
    if lagoon_run_ratio >= 0.03:
        return "LAGOON-MATTE", detail

    if bright_opaque >= 3:
        return "WHITE-BG", detail
    if bright_opaque >= 2 and transparent <= 1:
        return "MOSTLY-WHITE", detail
    if transparent >= 3:
        return "CLEAN", detail
    return "MIXED", detail


def collect_targets(args: list[str]) -> list[Path]:
    targets = []
    for arg in args:
        path = Path(arg)
        if path.is_file():
            targets.append(path)
        elif path.is_dir():
            targets.extend(sorted(path.glob("*.png")))
        else:
            print(f"WARN: not found: {path}", file=sys.stderr)
    return targets


def main() -> int:
    args = sys.argv[1:]
    if not args:
        repo = Path(__file__).resolve().parents[1]
        args = [
            str(repo / "assets" / "sprites" / "biomes"),
            str(repo / "assets" / "sprites" / "environment"),
            str(repo / "assets" / "sprites" / "npcs" / "generated"),
        ]
    paths = collect_targets(args)
    if not paths:
        return 2

    print(f"# White-background audit\n")
    print(f"{'STATUS':<14} {'PATH'}")
    print("-" * 100)
    counts = {}
    unexpected = 0
    for p in paths:
        try:
            status, detail = audit_image(p)
        except Exception as exc:
            status = "ERROR"
            detail = str(exc)
        source_status = status
        if status in ("WHITE-BG", "MOSTLY-WHITE") and p.name in RUNTIME_WHITE_MATTE_SOURCES:
            status = "RUNTIME-CLEAN"
        elif status == "LAGOON-MATTE" and p.name in RUNTIME_LAGOON_MATTE_SOURCES:
            status = "RUNTIME-CLEAN"
        elif status in ("WHITE-BG", "MOSTLY-WHITE", "LAGOON-MATTE") and p.name in UNUSED_MATTE_SOURCES:
            status = "UNUSED-MATTE"
        elif status in ("WHITE-BG", "MOSTLY-WHITE", "LAGOON-MATTE", "ERROR"):
            unexpected += 1
        counts[status] = counts.get(status, 0) + 1
        print(f"{status:<14} {p}")
        if source_status in ("WHITE-BG", "MOSTLY-WHITE", "LAGOON-MATTE", "ERROR"):
            print(f"{'':<14}   corners: {detail}")

    print()
    print("Summary:", ", ".join(f"{k}={v}" for k, v in sorted(counts.items())))
    return 1 if unexpected else 0


if __name__ == "__main__":
    sys.exit(main())
