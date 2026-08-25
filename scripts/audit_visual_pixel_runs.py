#!/usr/bin/env python3
"""Detect isolated near-ink construction lines in visual focus captures.

Usage:
    python scripts/audit_visual_pixel_runs.py production/playtests/<run>

The browser scales Zendoria's 320x180 native canvas to the CSS viewport. This
audit first returns every focus image to native resolution, then finds dark,
low-chroma one-pixel runs whose neighboring rows/columns are mostly not ink.
That distinguishes the reported terrain rails from thick coast, shadow, and
water masses. It intentionally reports authored-sprite outlines too when they
extend beyond 12 native pixels; those candidates must be visually classified,
not silently hidden behind broad scene masks.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from PIL import Image


NATIVE_SIZE = (320, 180)
MAX_RUN = 12
INK_LUMA = 75.0
MAX_CHROMA = 65
MAX_ADJACENT_INK_RATIO = 0.35
FOCUS_GLOBS = (
    "10_*focus.png", "11_*focus.png", "12_*focus.png", "13_*focus.png",
    "14_*focus.png", "15_*focus.png", "16_*focus.png", "17_*focus.png",
    "17b_*focus.png",
)


def _is_ui_pixel(x: int, y: int) -> bool:
    return x < 92 and y < 22


def _ink(rgb: tuple[int, int, int], x: int, y: int) -> bool:
    if _is_ui_pixel(x, y):
        return False
    low = min(rgb)
    high = max(rgb)
    luma = rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722
    return luma < INK_LUMA and high - low < MAX_CHROMA


def _scan(image: Image.Image, orientation: str) -> list[dict[str, object]]:
    pixels = image.load()
    horizontal = orientation == "horizontal"
    outer_limit = image.height if horizontal else image.width
    inner_limit = image.width if horizontal else image.height
    candidates: list[dict[str, object]] = []

    def is_ink(outer: int, inner: int) -> bool:
        x, y = (inner, outer) if horizontal else (outer, inner)
        return _ink(pixels[x, y], x, y)

    for outer in range(1, outer_limit - 1):
        run_start: int | None = None
        for inner in range(1, inner_limit):
            active = inner < inner_limit - 1 and is_ink(outer, inner)
            if active and run_start is None:
                run_start = inner
            if not active and run_start is not None:
                length = inner - run_start
                if length > MAX_RUN:
                    adjacent = sum(
                        int(is_ink(outer - 1, sample)) + int(is_ink(outer + 1, sample))
                        for sample in range(run_start, inner)
                    )
                    adjacent_ratio = adjacent / (length * 2)
                    if adjacent_ratio < MAX_ADJACENT_INK_RATIO:
                        candidates.append({
                            "orientation": orientation,
                            "length": length,
                            "line": outer,
                            "start": run_start,
                            "end": inner - 1,
                            "adjacentInkRatio": round(adjacent_ratio, 3),
                        })
                run_start = None
    return candidates


def audit(run_dir: Path) -> dict[str, object]:
    files = sorted({path for pattern in FOCUS_GLOBS for path in run_dir.glob(pattern)})
    reports = []
    for path in files:
        with Image.open(path) as source:
            native = source.convert("RGB").resize(NATIVE_SIZE, Image.Resampling.NEAREST)
        candidates = _scan(native, "horizontal") + _scan(native, "vertical")
        candidates.sort(key=lambda item: int(item["length"]), reverse=True)
        reports.append({"file": path.name, "candidates": candidates})
    return {
        "run": str(run_dir),
        "nativeSize": NATIVE_SIZE,
        "threshold": MAX_RUN,
        "files": reports,
        "candidateCount": sum(len(report["candidates"]) for report in reports),
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("run_dir", type=Path)
    parser.add_argument("--json", action="store_true", dest="as_json")
    args = parser.parse_args()
    report = audit(args.run_dir)
    if args.as_json:
        print(json.dumps(report, indent=2))
    else:
        for file_report in report["files"]:
            candidates = file_report["candidates"]
            print(f"{file_report['file']}: {len(candidates)} candidate(s)")
            for candidate in candidates[:12]:
                print(
                    f"  {candidate['orientation']} {candidate['length']}px "
                    f"line={candidate['line']} span={candidate['start']}..{candidate['end']} "
                    f"adj={candidate['adjacentInkRatio']}"
                )
        print(f"TOTAL: {report['candidateCount']} candidate isolated run(s) > {MAX_RUN}px")
    return 1 if report["candidateCount"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
