#!/usr/bin/env python3
"""Build native-resolution Zendoria landmark sprites from generated source art.

The source PNGs intentionally stay in the repository as editable masters. This
script removes generator-key artifacts, trims transparent padding, scales once
to the game's pixel density, and writes compact deterministic runtime assets.
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path

from PIL import Image, ImageFilter


ROOT = Path(__file__).resolve().parents[1]
SOURCE_DIR = ROOT / "assets" / "sprites" / "premium"
OUTPUT_DIR = SOURCE_DIR / "runtime"

# Shared Tideworn Astralism gamut. Generated masters arrive with hundreds of
# subtly different painterly colours; forcing every runtime prop through the
# same compact palette gives terrain, landmarks, UI accents, and characters a
# common material language instead of looking pasted together.
TIDEWORN_PALETTE = (
    "#07121b", "#0d2633", "#13262e", "#18323b", "#2e4851", "#355b62",
    "#3e7c72", "#66d7c4", "#7fe8f2", "#d8fff5",
    "#193a2e", "#285342", "#3f6d4d", "#557a4e", "#78a96b", "#92d69f",
    "#3c2520", "#5d372d", "#8c4f3d", "#c66a2b", "#e79a52", "#f4c66a",
    "#d8c7a2", "#f3e8c8", "#e86a8d", "#9b67d8", "#57427b",
    "#10233f", "#1c4f72", "#2f7ea2", "#68777c", "#9eaaa9",
)

# The 384x216 game canvas is the source of truth.  Characters resolve joints,
# eyes, blades and silhouette turns at one native pixel, so landmarks must not
# impose a second 2px texel grid (which became 6px blocks after presentation
# scaling).  Broad material fields still favour two-pixel clusters, while
# outlines, highlights and small readable mechanisms use the native grid.
RUNTIME_PIXEL_UNIT = 1
RUNTIME_MACRO_CLUSTER = 2
RUNTIME_OUTLINE_WIDTH = 1
RUNTIME_LIGHT_DIRECTION = "north-west"
RUNTIME_OUTLINE_COLOR = "#07121b"
RUNTIME_PROJECTION = "three-quarter"
RUNTIME_MAX_MATERIAL_COLORS = 14
RUNTIME_CONTACT_ANCHOR = "bottom-center"

RUNTIME_SIZE_CLASSES = {
    "actor": {"minWidth": 20, "maxWidth": 32, "minHeight": 32, "maxHeight": 39},
    "support": {"minWidth": 22, "maxWidth": 46, "minHeight": 20, "maxHeight": 46},
    "feature": {"minWidth": 46, "maxWidth": 82, "minHeight": 38, "maxHeight": 80},
    "sanctuary": {"minWidth": 84, "maxWidth": 108, "minHeight": 72, "maxHeight": 94},
}


@dataclass(frozen=True)
class Landmark:
    name: str
    cell: tuple[int, int] | None
    max_size: tuple[int, int]
    size_class: str = "feature"
    anchor: str = "bottom-center"
    collider: tuple[int, int] = (24, 10)


DRIFTMERE = (
    Landmark("starfall_crystal_shrine", (0, 0), (72, 72), collider=(34, 12)),
    Landmark("driftwood_lantern_arch", (1, 0), (80, 62), collider=(54, 10)),
    Landmark("mossy_tide_obelisk", (2, 0), (54, 72), collider=(28, 12)),
    Landmark("sea_stone_gazebo", (3, 0), (82, 72), collider=(52, 14)),
    Landmark("sea_glass_cluster", (0, 1), (64, 58), collider=(40, 12)),
    Landmark("lantern_waystone", (1, 1), (58, 66), collider=(30, 12)),
    Landmark("crescent_tidepool_shrine", (2, 1), (74, 62), collider=(42, 12)),
    Landmark("tidebreak_fisher_rack", (3, 1), (76, 58), collider=(54, 10)),
    Landmark("keeper_statue", (0, 2), (56, 72), collider=(28, 13)),
    Landmark("aethercap_grove", (1, 2), (72, 64), collider=(44, 11)),
    Landmark("lantern_camp", (2, 2), (80, 62), collider=(50, 10)),
    Landmark("coral_tide_gate", (3, 2), (64, 72), collider=(38, 12)),
)


SUNKEN_TROPICS = (
    Landmark("sunken_mangrove_root_clump", (0, 0), (72, 72), collider=(40, 12)),
    Landmark("sunken_moon_lotus_cluster", (1, 0), (58, 52), collider=(34, 8)),
    Landmark("sunken_glow_reeds", (2, 0), (50, 64), collider=(28, 8)),
    Landmark("sunken_column_fragment", (3, 0), (64, 60), collider=(36, 12)),
    Landmark("sunken_driftwood_lantern_post", (0, 1), (56, 68), collider=(30, 10)),
    Landmark("sunken_aethercap_mushrooms", (1, 1), (60, 58), collider=(34, 10)),
    Landmark("sunken_mossy_stepping_stone", (2, 1), (52, 34), collider=(38, 8)),
    Landmark("sunken_water_star_flowers", (3, 1), (50, 46), collider=(28, 8)),
    Landmark("sunken_broken_compass_plinth", (0, 2), (66, 60), collider=(40, 12)),
    Landmark("sunken_coral_gate_fragment", (1, 2), (68, 66), collider=(42, 12)),
    Landmark("sunken_hanging_vine_clump", (2, 2), (60, 66), collider=(32, 8)),
    Landmark("sunken_relic_urn", (3, 2), (56, 60), collider=(34, 10)),
)


DRIFTMERE_SUPPORT = (
    Landmark("driftmere_rope_fence", (0, 0), (38, 26), "support", collider=(32, 7)),
    Landmark("driftmere_wildflower_verge", (1, 0), (34, 26), "support", collider=(26, 5)),
    Landmark("driftmere_seaglass_waylamp", (2, 0), (28, 40), "support", collider=(16, 7)),
    Landmark("driftmere_rain_puddle", (3, 0), (40, 24), "support", collider=(0, 0)),
    Landmark("driftmere_fisher_crates", (0, 1), (38, 34), "support", collider=(30, 9)),
    Landmark("driftmere_driftwood_shells", (1, 1), (38, 28), "support", collider=(28, 6)),
    Landmark("driftmere_star_marker", (2, 1), (26, 34), "support", collider=(18, 8)),
    Landmark("driftmere_meadow_tufts", (3, 1), (32, 28), "support", collider=(0, 0)),
    Landmark("driftmere_skiff_ribs", (0, 2), (42, 32), "support", collider=(34, 8)),
    Landmark("driftmere_memorial_stake", (1, 2), (24, 38), "support", collider=(14, 7)),
    Landmark("driftmere_rope_bait_pot", (2, 2), (32, 28), "support", collider=(24, 7)),
    Landmark("driftmere_stone_edging", (3, 2), (40, 20), "support", collider=(32, 6)),
)


FRONTIER_SUPPORT = (
    Landmark("frontier_drygrass", (0, 0), (32, 26), "support", collider=(0, 0)),
    Landmark("frontier_seven_spoke_cairn", (1, 0), (34, 28), "support", collider=(26, 7)),
    Landmark("frontier_windsock_mast", (2, 0), (26, 42), "support", collider=(14, 7)),
    Landmark("frontier_rib_fence", (3, 0), (38, 26), "support", collider=(30, 7)),
    Landmark("frontier_emberglass", (0, 1), (30, 34), "support", collider=(22, 8)),
    Landmark("frontier_saltstone_slabs", (1, 1), (36, 30), "support", collider=(28, 8)),
    Landmark("frontier_travel_pack", (2, 1), (32, 30), "support", collider=(22, 7)),
    Landmark("frontier_thornbrush", (3, 1), (32, 30), "support", collider=(22, 7)),
    Landmark("frontier_astrolabe_fragment", (0, 2), (34, 28), "support", collider=(26, 7)),
    Landmark("frontier_rock_shelf", (1, 2), (40, 28), "support", collider=(32, 7)),
    Landmark("frontier_shade_pennant", (2, 2), (30, 38), "support", collider=(16, 7)),
    Landmark("frontier_chime_tubes", (3, 2), (26, 40), "support", collider=(16, 7)),
)


def remove_key_artifacts(image: Image.Image) -> Image.Image:
    """Drop only near-pure red/green key pixels emitted around some cutouts."""
    rgba = image.convert("RGBA")
    pixels = rgba.load()
    for y in range(rgba.height):
        for x in range(rgba.width):
            r, g, b, a = pixels[x, y]
            keyed_red = r >= 245 and g <= 26 and b <= 26
            keyed_green = g >= 245 and r <= 26 and b <= 26
            keyed_blue = b >= 250 and r <= 18 and g <= 40
            if a and (keyed_red or keyed_green or keyed_blue):
                pixels[x, y] = (0, 0, 0, 0)
    return rgba


def trim_alpha(image: Image.Image, pad: int = 3) -> Image.Image:
    alpha = image.getchannel("A")
    bounds = alpha.getbbox()
    if bounds is None:
        raise ValueError("source image has no visible pixels")
    left, top, right, bottom = bounds
    left = max(0, left - pad)
    top = max(0, top - pad)
    right = min(image.width, right + pad)
    bottom = min(image.height, bottom + pad)
    return image.crop((left, top, right, bottom))


def _rgb(hex_color: str) -> tuple[int, int, int]:
    value = hex_color.removeprefix("#")
    return tuple(int(value[index:index + 2], 16) for index in (0, 2, 4))


TIDEWORN_RGB = tuple(_rgb(color) for color in TIDEWORN_PALETTE)
INK_RGB = _rgb(RUNTIME_OUTLINE_COLOR)
EMISSIVE_RGB = {
    _rgb("#66d7c4"), _rgb("#7fe8f2"), _rgb("#d8fff5"),
    _rgb("#f4c66a"), _rgb("#e86a8d"), _rgb("#9b67d8"),
}


def _distance(left: tuple[int, int, int], right: tuple[int, int, int]) -> int:
    return ((left[0] - right[0]) ** 2 * 3
            + (left[1] - right[1]) ** 2 * 4
            + (left[2] - right[2]) ** 2 * 2)


def _nearest(color: tuple[int, int, int], candidates: tuple[tuple[int, int, int], ...]) -> tuple[int, int, int]:
    return min(candidates, key=lambda candidate: _distance(color, candidate))


def _limit_material_palette(image: Image.Image) -> Image.Image:
    """Keep strong value groups and rare signature lights, not paint noise."""
    rgba = image.convert("RGBA")
    counts: dict[tuple[int, int, int], int] = {}
    for red, green, blue, alpha in rgba.get_flattened_data():
        color = (red, green, blue)
        if alpha and color != INK_RGB:
            counts[color] = counts.get(color, 0) + 1
    if len(counts) <= RUNTIME_MAX_MATERIAL_COLORS - 1:
        return rgba

    ranked = sorted(
        counts,
        key=lambda color: counts[color] * (4 if color in EMISSIVE_RGB else 1),
        reverse=True,
    )
    retained = tuple(ranked[:RUNTIME_MAX_MATERIAL_COLORS - 1])
    pixels = rgba.load()
    for y in range(rgba.height):
        for x in range(rgba.width):
            red, green, blue, alpha = pixels[x, y]
            color = (red, green, blue)
            if alpha == 0 or color == INK_RGB or color in retained:
                continue
            pixels[x, y] = (*_nearest(color, retained), alpha)
    return rgba


def _cohere_material_fields(image: Image.Image, passes: int = 2) -> Image.Image:
    """Remove isolated chroma freckles without rounding the alpha silhouette."""
    rgba = image.convert("RGBA")
    for _ in range(passes):
        source = rgba.copy()
        src = source.load()
        dst = rgba.load()
        for y in range(1, rgba.height - 1):
            for x in range(1, rgba.width - 1):
                red, green, blue, alpha = src[x, y]
                own = (red, green, blue)
                if alpha == 0 or own == INK_RGB:
                    continue
                neighbours: dict[tuple[int, int, int], int] = {}
                same = 0
                for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    nr, ng, nb, na = src[x + dx, y + dy]
                    if na == 0:
                        continue
                    color = (nr, ng, nb)
                    same += int(color == own)
                    neighbours[color] = neighbours.get(color, 0) + 1
                if same or not neighbours:
                    continue
                replacement, frequency = max(neighbours.items(), key=lambda item: item[1])
                if frequency >= 2:
                    dst[x, y] = (*replacement, alpha)
    return rgba


def _cohere_thin_native_details(image: Image.Image) -> Image.Image:
    """Bind one-pixel highlights on narrow props to an adjacent material.

    Rope, reeds and chimes legitimately use one-pixel geometry, but their
    color should still form readable clusters. Generated source speckles can
    otherwise leave every segment a different swatch after quantization.
    Alpha and the ink contour remain untouched.
    """
    rgba = image.convert("RGBA")
    source = rgba.copy()
    src = source.load()
    dst = rgba.load()
    for y in range(1, rgba.height - 1):
        for x in range(1, rgba.width - 1):
            red, green, blue, alpha = src[x, y]
            own = (red, green, blue)
            if alpha == 0 or own == INK_RGB:
                continue
            neighbours = [
                src[x + dx, y + dy]
                for dy in (-1, 0, 1)
                for dx in (-1, 0, 1)
                if dx or dy
            ]
            if any(pixel[3] and pixel[:3] == own for pixel in neighbours):
                continue
            candidates: dict[tuple[int, int, int], int] = {}
            for nr, ng, nb, na in neighbours:
                color = (nr, ng, nb)
                if na == 0 or color == INK_RGB:
                    continue
                candidates[color] = candidates.get(color, 0) + 1
            if not candidates:
                continue
            replacement = min(
                candidates,
                key=lambda color: (-candidates[color], _distance(own, color), color),
            )
            dst[x, y] = (*replacement, alpha)
    return rgba


def _enforce_north_west_light(image: Image.Image) -> Image.Image:
    """Give broad exterior turns a common NW key and SE weight."""
    rgba = image.convert("RGBA")
    source = rgba.copy()
    src = source.load()
    dst = rgba.load()
    for y in range(rgba.height):
        for x in range(rgba.width):
            red, green, blue, alpha = src[x, y]
            color = (red, green, blue)
            if alpha == 0 or color == INK_RGB:
                continue
            exposed_left = x == 0 or src[x - 1, y][3] == 0
            exposed_top = y == 0 or src[x, y - 1][3] == 0
            exposed_right = x == rgba.width - 1 or src[x + 1, y][3] == 0
            exposed_bottom = y == rgba.height - 1 or src[x, y + 1][3] == 0
            nw = int(exposed_left) + int(exposed_top)
            se = int(exposed_right) + int(exposed_bottom)
            if nw <= se and se == 0:
                continue
            factor = 1.20 if nw > se else 0.72 if se > nw else 1.0
            if factor == 1.0:
                continue
            shaded = tuple(max(0, min(255, round(channel * factor))) for channel in color)
            # Keep hue/material identity more important than the lighting
            # target, but always land on an authored Tideworn swatch.
            candidate = min(
                TIDEWORN_RGB[1:],
                key=lambda target: _distance(shaded, target) + _distance(color, target) // 3,
            )
            dst[x, y] = (*candidate, alpha)
    return rgba


def _contact_span(image: Image.Image) -> int:
    alpha = image.getchannel("A")
    pixels = alpha.load()
    bottom = alpha.getbbox()[3] if alpha.getbbox() else 0
    xs: list[int] = []
    for y in range(max(0, bottom - max(3, image.height // 8)), bottom):
        xs.extend(x for x in range(image.width) if pixels[x, y])
    return max(xs) - min(xs) + 1 if xs else 0


def _ensure_minimum_footprint_canvas(image: Image.Image, collider_width: int) -> Image.Image:
    """Keep a blocking cutout at least as wide as the footprint it claims.

    A tall source crop could previously shrink a stone edging or rope fence to
    less than its collider width, making the collision plane look larger than
    the art. Horizontal transparent guard pixels preserve the bottom-centre
    anchor while letting the shared grounding pass draw a truthful footing.
    """
    if collider_width <= 0 or image.width >= collider_width + 4:
        return image
    target_width = collider_width + 4
    padded = Image.new("RGBA", (target_width, image.height), (0, 0, 0, 0))
    padded.alpha_composite(image, ((target_width - image.width) // 2, 0))
    return padded


def _ensure_contact_feet(image: Image.Image, collider_width: int) -> Image.Image:
    """Repaint small load-bearing feet when a cutout ends on a visual point."""
    if collider_width <= 0:
        return image
    rgba = image.convert("RGBA")
    target = min(collider_width, max(8, round(rgba.width * 0.60)))
    if _contact_span(rgba) >= target:
        return rgba
    bounds = rgba.getchannel("A").getbbox()
    if not bounds:
        return rgba
    bottom = min(rgba.height - 2, bounds[3] - 1)
    center = rgba.width // 2
    left = max(2, center - target // 2)
    right = min(rgba.width - 3, left + target - 1)
    # Three broken 3/4-projection footings make the collider readable without
    # baking a UI-like full shadow ellipse into the sprite. Runtime staging
    # supplies the connecting terrain shadow and foreground lip.
    pixels = rgba.load()
    for x in (left, center - 1, right - 2):
        for px in range(x, min(rgba.width - 2, x + 3)):
            pixels[px, bottom - 2] = (*INK_RGB, 255)
            pixels[px, bottom - 1] = (*INK_RGB, 255)
            pixels[px, bottom] = (*INK_RGB, 255)
        if x + 1 < rgba.width - 2:
            pixels[x + 1, bottom - 1] = (*_rgb("#2e4851"), 255)
    return rgba


def _runtime_pixel_metrics(image: Image.Image) -> dict[str, float]:
    """Publish measured density/outline/light facts, not declarations only."""
    rgba = image.convert("RGBA")
    pixels = rgba.load()
    bounds = rgba.getchannel("A").getbbox()
    if not bounds:
        return {"macroClusterRatio": 0.0, "inkRatio": 0.0, "northWestLightRatio": 0.0}
    left, top, right, bottom = bounds
    center_x = (left + right - 1) / 2
    center_y = (top + bottom - 1) / 2
    visible = 0
    ink = 0
    material = 0
    clustered = 0
    nw_luma: list[int] = []
    se_luma: list[int] = []
    for y in range(top, bottom):
        for x in range(left, right):
            red, green, blue, alpha = pixels[x, y]
            if not alpha:
                continue
            visible += 1
            color = (red, green, blue)
            if color == INK_RGB:
                ink += 1
                continue
            material += 1
            if any(
                0 <= x + dx < rgba.width
                and 0 <= y + dy < rgba.height
                and pixels[x + dx, y + dy][3]
                and pixels[x + dx, y + dy][:3] == color
                for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1))
            ):
                clustered += 1
            luma = red * 3 + green * 6 + blue
            if x <= center_x and y <= center_y:
                nw_luma.append(luma)
            if x >= center_x and y >= center_y:
                se_luma.append(luma)
    nw_mean = sum(nw_luma) / max(1, len(nw_luma))
    se_mean = sum(se_luma) / max(1, len(se_luma))
    return {
        "macroClusterRatio": round(clustered / max(1, material), 4),
        "inkRatio": round(ink / max(1, visible), 4),
        "northWestLightRatio": round(nw_mean / max(1, se_mean), 4),
    }


def native_sprite(image: Image.Image, max_size: tuple[int, int]) -> Image.Image:
    sprite = trim_alpha(remove_key_artifacts(image))
    scale = min(max_size[0] / sprite.width, max_size[1] / sprite.height)
    size = tuple(
        max(RUNTIME_PIXEL_UNIT, int(round(axis * scale)))
        for axis in (sprite.width, sprite.height)
    )
    sprite = sprite.resize(size, Image.Resampling.LANCZOS)

    # Hard alpha is intentional. LANCZOS fringe pixels and soft generated glow
    # halos read like miniature painted cut-outs against a 1px-native world.
    # World-space aura rendering supplies the soft light where appropriate.
    alpha = sprite.getchannel("A").point(lambda value: 255 if value >= 96 else 0)

    palette = Image.new("P", (1, 1))
    palette_data: list[int] = []
    for color in TIDEWORN_PALETTE:
        value = color.removeprefix("#")
        palette_data.extend(int(value[index:index + 2], 16) for index in (0, 2, 4))
    # Pillow treats all 256 palette slots as valid quantization targets. Pad
    # with the last authored colour instead of implicit black, otherwise near-
    # ink pixels can silently escape the shared palette through an unused slot.
    palette.putpalette(
        palette_data
        + palette_data[-3:] * ((768 - len(palette_data)) // 3)
    )

    rgb = sprite.convert("RGB").quantize(
        palette=palette,
        dither=Image.Dither.NONE,
    ).convert("RGB")
    rgb.putalpha(alpha)
    rgb = _limit_material_palette(rgb)
    rgb = _cohere_material_fields(rgb)
    rgb = _enforce_north_west_light(rgb)
    rgb = _limit_material_palette(rgb)
    rgb = _cohere_material_fields(rgb, passes=1)

    # One native-pixel ink contour is the shared silhouette contract.  It
    # removes bright cut-out rims, carries the same weight as character and
    # terrain outlines, and leaves a full transparent guard pixel around the
    # result so no asset can turn into a rectangular card.
    padded = Image.new("RGBA", (rgb.width + 4, rgb.height + 4), (0, 0, 0, 0))
    padded.alpha_composite(rgb, (2, 2))
    body_alpha = padded.getchannel("A")
    dilated = body_alpha.filter(ImageFilter.MaxFilter(RUNTIME_OUTLINE_WIDTH * 2 + 1))
    outlined = Image.new("RGBA", padded.size, RUNTIME_OUTLINE_COLOR)
    outlined.putalpha(dilated)
    outlined.alpha_composite(padded)
    return outlined


def save_runtime(image: Image.Image, landmark: Landmark, source_name: str) -> dict[str, object]:
    out_path = OUTPUT_DIR / f"{landmark.name}.png"
    runtime = native_sprite(image, landmark.max_size)
    runtime = _ensure_minimum_footprint_canvas(runtime, landmark.collider[0])
    runtime = _ensure_contact_feet(runtime, landmark.collider[0])
    if landmark.name in {"driftmere_rope_fence"}:
        runtime = _cohere_thin_native_details(runtime)
    runtime.save(out_path, optimize=True)
    visible_colors = {
        pixel[:3] for pixel in runtime.get_flattened_data()
        if pixel[3] and pixel[:3] != INK_RGB
    }
    metrics = _runtime_pixel_metrics(runtime)
    return {
        "id": landmark.name,
        "file": out_path.relative_to(ROOT).as_posix(),
        "source": source_name,
        "width": runtime.width,
        "height": runtime.height,
        "anchor": landmark.anchor,
        "sizeClass": landmark.size_class,
        "colliderWidth": landmark.collider[0],
        "colliderHeight": landmark.collider[1],
        "pixelUnit": RUNTIME_PIXEL_UNIT,
        "macroCluster": RUNTIME_MACRO_CLUSTER,
        "outlineWidth": RUNTIME_OUTLINE_WIDTH,
        "lightDirection": RUNTIME_LIGHT_DIRECTION,
        "projection": RUNTIME_PROJECTION,
        "contactAnchor": RUNTIME_CONTACT_ANCHOR,
        "materialColorCount": len(visible_colors),
        "contactSpan": _contact_span(runtime),
        **metrics,
    }


def build() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    manifest: list[dict[str, object]] = []

    driftmere_name = "zendoria_driftmere_landmarks_v1.png"
    sheet = Image.open(SOURCE_DIR / driftmere_name).convert("RGBA")
    cell_w = sheet.width // 4
    cell_h = sheet.height // 3
    for landmark in DRIFTMERE:
        assert landmark.cell is not None
        col, row = landmark.cell
        cell = sheet.crop((
            col * cell_w,
            row * cell_h,
            (col + 1) * cell_w,
            (row + 1) * cell_h,
        ))
        manifest.append(save_runtime(cell, landmark, driftmere_name))

    sunken_tropics_name = "zendoria_sunken_tropics_props_v1.png"
    sheet = Image.open(SOURCE_DIR / sunken_tropics_name).convert("RGBA")
    cell_w = sheet.width // 4
    cell_h = sheet.height // 3
    for landmark in SUNKEN_TROPICS:
        assert landmark.cell is not None
        col, row = landmark.cell
        cell = sheet.crop((
            col * cell_w,
            row * cell_h,
            (col + 1) * cell_w,
            (row + 1) * cell_h,
        ))
        manifest.append(save_runtime(cell, landmark, sunken_tropics_name))

    support_name = "zendoria_driftmere_support_props_v1.png"
    sheet = Image.open(SOURCE_DIR / support_name).convert("RGBA")
    cell_w = sheet.width // 4
    cell_h = sheet.height // 3
    for landmark in DRIFTMERE_SUPPORT:
        assert landmark.cell is not None
        col, row = landmark.cell
        cell = sheet.crop((
            col * cell_w,
            row * cell_h,
            (col + 1) * cell_w,
            (row + 1) * cell_h,
        ))
        manifest.append(save_runtime(cell, landmark, support_name))

    frontier_support_name = "zendoria_frontier_support_props_v1.png"
    sheet = Image.open(SOURCE_DIR / frontier_support_name).convert("RGBA")
    cell_w = sheet.width // 4
    cell_h = sheet.height // 3
    for landmark in FRONTIER_SUPPORT:
        assert landmark.cell is not None
        col, row = landmark.cell
        cell = sheet.crop((
            col * cell_w,
            row * cell_h,
            (col + 1) * cell_w,
            (row + 1) * cell_h,
        ))
        manifest.append(save_runtime(cell, landmark, frontier_support_name))

    singles = (
        (
            "zendoria_frontier_wind_harp_sanctuary_v1.png",
            Landmark("wind_harp_sanctuary", None, (96, 76), "sanctuary", collider=(58, 16)),
        ),
        (
            "zendoria_tropics_moon_lotus_sanctuary_v1.png",
            Landmark("moon_lotus_sanctuary", None, (100, 86), "sanctuary", collider=(64, 16)),
        ),
        (
            "zendoria_submerged_tidelight_orrery_v1.png",
            Landmark("tidelight_orrery", None, (100, 82), "sanctuary", collider=(68, 18)),
        ),
    )
    for source_name, landmark in singles:
        source = Image.open(SOURCE_DIR / source_name).convert("RGBA")
        manifest.append(save_runtime(source, landmark, source_name))

    manifest_path = OUTPUT_DIR / "manifest.json"
    manifest_path.write_text(
        json.dumps({
            "version": 4,
            "renderStandard": {
                "palette": "tideworn-32",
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
            },
            "landmarks": manifest,
        }, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Built {len(manifest)} runtime landmarks in {OUTPUT_DIR}")


if __name__ == "__main__":
    build()
