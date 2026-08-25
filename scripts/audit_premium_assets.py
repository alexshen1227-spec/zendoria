#!/usr/bin/env python3
"""Fail fast on runtime landmark matte, palette, alpha, and manifest regressions."""

from __future__ import annotations

import json
from pathlib import Path

from PIL import Image

from build_premium_assets import (
    INK_RGB,
    OUTPUT_DIR,
    RUNTIME_CONTACT_ANCHOR,
    RUNTIME_LIGHT_DIRECTION,
    RUNTIME_MACRO_CLUSTER,
    RUNTIME_MAX_MATERIAL_COLORS,
    RUNTIME_OUTLINE_WIDTH,
    RUNTIME_PIXEL_UNIT,
    RUNTIME_PROJECTION,
    RUNTIME_SIZE_CLASSES,
    TIDEWORN_PALETTE,
    _runtime_pixel_metrics,
)


def rgb(hex_color: str) -> tuple[int, int, int]:
    value = hex_color.removeprefix("#")
    return tuple(int(value[index:index + 2], 16) for index in (0, 2, 4))


def main() -> None:
    manifest_path = OUTPUT_DIR / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    entries = manifest.get("landmarks", [])
    allowed = {rgb(color) for color in TIDEWORN_PALETTE}
    errors: list[str] = []

    standard = manifest.get("renderStandard", {})
    expected_standard = {
        "nativePixelUnit": RUNTIME_PIXEL_UNIT,
        "macroCluster": RUNTIME_MACRO_CLUSTER,
        "outlineWidth": RUNTIME_OUTLINE_WIDTH,
        "lightDirection": RUNTIME_LIGHT_DIRECTION,
        "projection": RUNTIME_PROJECTION,
        "contactAnchor": RUNTIME_CONTACT_ANCHOR,
        "maxMaterialColors": RUNTIME_MAX_MATERIAL_COLORS,
        "alpha": "hard",
        "outlineMode": "external-silhouette-plus-sparse-structural-ink",
        "sizeClasses": RUNTIME_SIZE_CLASSES,
    }
    for key, expected in expected_standard.items():
        if standard.get(key) != expected:
            errors.append(f"render standard {key}={standard.get(key)!r}, expected {expected!r}")

    if len(entries) != 51:
        errors.append(f"manifest contains {len(entries)} landmarks, expected 51")

    seen: set[str] = set()
    weighted_nw_light = 0.0
    weighted_nw_count = 0
    for entry in entries:
        asset_id = entry.get("id", "<missing-id>")
        if asset_id in seen:
            errors.append(f"duplicate landmark id: {asset_id}")
        seen.add(asset_id)

        path = OUTPUT_DIR / f"{asset_id}.png"
        if not path.exists():
            errors.append(f"{asset_id}: runtime file is missing")
            continue

        image = Image.open(path).convert("RGBA")
        if (image.width, image.height) != (entry.get("width"), entry.get("height")):
            errors.append(
                f"{asset_id}: manifest size {entry.get('width')}x{entry.get('height')} "
                f"does not match PNG {image.width}x{image.height}"
            )

        pixels = list(image.get_flattened_data())
        visible = [pixel for pixel in pixels if pixel[3] > 0]
        if not visible:
            errors.append(f"{asset_id}: sprite has no visible pixels")
            continue

        alpha_values = {pixel[3] for pixel in pixels}
        if not alpha_values.issubset({0, 255}):
            errors.append(f"{asset_id}: soft alpha fringe detected: {sorted(alpha_values - {0, 255})[:8]}")

        foreign = {pixel[:3] for pixel in visible if pixel[:3] not in allowed}
        if foreign:
            errors.append(f"{asset_id}: {len(foreign)} colors fall outside Tideworn palette")

        corners = (
            image.getpixel((0, 0))[3],
            image.getpixel((image.width - 1, 0))[3],
            image.getpixel((0, image.height - 1))[3],
            image.getpixel((image.width - 1, image.height - 1))[3],
        )
        if any(corners):
            errors.append(f"{asset_id}: opaque corner/matte detected: {corners}")

        alpha = image.getchannel("A")
        bounds = alpha.getbbox()
        if bounds is None:
            continue
        left, top, right, bottom = bounds
        bbox_area = max(1, (right - left) * (bottom - top))
        fill_ratio = len(visible) / bbox_area
        if fill_ratio > 0.94:
            errors.append(f"{asset_id}: silhouette fill {fill_ratio:.3f} resembles a rectangular card")

        material_colors = {pixel[:3] for pixel in visible if pixel[:3] != INK_RGB}
        if len(material_colors) > RUNTIME_MAX_MATERIAL_COLORS:
            errors.append(
                f"{asset_id}: {len(material_colors)} material colors exceed "
                f"the {RUNTIME_MAX_MATERIAL_COLORS}-color value-group limit"
            )
        if entry.get("materialColorCount") != len(material_colors):
            errors.append(
                f"{asset_id}: manifest materialColorCount={entry.get('materialColorCount')} "
                f"but PNG uses {len(material_colors)}"
            )

        size_class = entry.get("sizeClass")
        limits = RUNTIME_SIZE_CLASSES.get(str(size_class))
        if limits is None:
            errors.append(f"{asset_id}: unknown sizeClass={size_class!r}")
        elif not (
            limits["minWidth"] <= image.width <= limits["maxWidth"]
            and limits["minHeight"] <= image.height <= limits["maxHeight"]
        ):
            errors.append(
                f"{asset_id}: {image.width}x{image.height} falls outside "
                f"{size_class} limits {limits}"
            )

        measured = _runtime_pixel_metrics(image)
        for key in ("macroClusterRatio", "inkRatio", "northWestLightRatio"):
            if entry.get(key) != measured[key]:
                errors.append(
                    f"{asset_id}: manifest {key}={entry.get(key)!r}, "
                    f"measured {measured[key]!r}"
                )
        minimum_cluster_ratio = {
            "support": 0.82,
            "feature": 0.90,
            "sanctuary": 0.92,
        }.get(str(size_class), 1.0)
        if measured["macroClusterRatio"] < minimum_cluster_ratio:
            errors.append(
                f"{asset_id}: material cluster ratio {measured['macroClusterRatio']:.3f} "
                f"is too fine/noisy for {size_class} art"
            )
        ink_limits = {
            "support": (0.16, 0.60),
            "feature": (0.10, 0.42),
            "sanctuary": (0.10, 0.38),
        }.get(str(size_class), (1.0, 0.0))
        if not ink_limits[0] <= measured["inkRatio"] <= ink_limits[1]:
            errors.append(
                f"{asset_id}: ink ratio {measured['inkRatio']:.3f} falls outside "
                f"the {size_class} silhouette budget {ink_limits}"
            )
        weighted_nw_light += measured["northWestLightRatio"] * len(visible)
        weighted_nw_count += len(visible)

        for key, expected in (
            ("pixelUnit", RUNTIME_PIXEL_UNIT),
            ("macroCluster", RUNTIME_MACRO_CLUSTER),
            ("outlineWidth", RUNTIME_OUTLINE_WIDTH),
            ("lightDirection", RUNTIME_LIGHT_DIRECTION),
            ("projection", RUNTIME_PROJECTION),
            ("contactAnchor", RUNTIME_CONTACT_ANCHOR),
        ):
            if entry.get(key) != expected:
                errors.append(f"{asset_id}: {key}={entry.get(key)!r}, expected {expected!r}")

        # The exterior is a true one-pixel ink silhouette.  Any material pixel
        # directly touching transparency would recreate a bright cut-out rim.
        px = image.load()
        exposed_material = 0
        isolated_material = 0
        material_pixels = 0
        for y in range(1, image.height - 1):
            for x in range(1, image.width - 1):
                red, green, blue, alpha = px[x, y]
                color = (red, green, blue)
                if not alpha or color == INK_RGB:
                    continue
                material_pixels += 1
                cardinal = (px[x - 1, y], px[x + 1, y], px[x, y - 1], px[x, y + 1])
                neighbours = tuple(
                    px[x + dx, y + dy]
                    for dy in (-1, 0, 1)
                    for dx in (-1, 0, 1)
                    if dx or dy
                )
                if any(neighbour[3] == 0 for neighbour in cardinal):
                    exposed_material += 1
                if not any(neighbour[3] and neighbour[:3] == color for neighbour in neighbours):
                    isolated_material += 1
        if exposed_material:
            errors.append(f"{asset_id}: {exposed_material} material pixels bypass the ink contour")
        isolated_ratio = isolated_material / max(1, material_pixels)
        # Small rope/reed/chime props legitimately resolve as one-pixel native
        # features, but generated painterly noise will push this well above a
        # fifth of the material body.
        if isolated_ratio > 0.18:
            errors.append(f"{asset_id}: isolated material detail ratio {isolated_ratio:.3f} exceeds 0.180")

        # The collider remains the gameplay truth, but the art's lower eighth
        # and manifest must provide a visible bottom-centre contact span so the
        # runtime foundation can meet it without an unexplained gap.
        bottom_band = range(max(0, bottom - max(3, image.height // 8)), bottom)
        contact_x = [x for y in bottom_band for x in range(image.width) if px[x, y][3]]
        contact_span = max(contact_x) - min(contact_x) + 1 if contact_x else 0
        if entry.get("contactSpan") != contact_span:
            errors.append(
                f"{asset_id}: manifest contactSpan={entry.get('contactSpan')} but PNG span is {contact_span}"
            )
        collider_width = int(entry.get("colliderWidth") or 0)
        if collider_width and image.width < collider_width + 4:
            errors.append(
                f"{asset_id}: {image.width}px art is narrower than its "
                f"{collider_width}px collider plus contour guard"
            )
        if collider_width and contact_span < min(collider_width, max(8, round(image.width * 0.45))):
            errors.append(
                f"{asset_id}: contact span {contact_span}px cannot visually carry "
                f"its {collider_width}px collider"
            )

    aggregate_nw_light = weighted_nw_light / max(1, weighted_nw_count)
    if aggregate_nw_light < 1.03:
        errors.append(
            f"premium set north-west light ratio {aggregate_nw_light:.3f} "
            "does not read brighter than the south-east weight"
        )

    if errors:
        print("Premium asset audit FAILED")
        for error in errors:
            print(f"  - {error}")
        raise SystemExit(1)

    print(
        f"Premium asset audit PASSED: {len(entries)} assets, native grid, compact value groups, "
        "measured size classes, native density, ink contours, NW light, hard alpha, grounded contacts"
    )


if __name__ == "__main__":
    main()
