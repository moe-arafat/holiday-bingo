#!/usr/bin/env python3
"""Rebuild the calico walk sheet as an 8-frame feline walk cycle."""

from __future__ import annotations

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "scripts/cat-walk-source.png"
OUT = ROOT / "public/cat/walk-sheet.png"
PREVIEW = Path("/tmp/gait")

K = (39, 40, 46, 255)
G_MID = (109, 118, 132, 255)
G_FAR = (99, 109, 122, 255)
G_NEAR = (109, 118, 130, 255)
CREAM = (241, 230, 218, 255)
TAN = (175, 140, 115, 255)
ORANGE = (242, 182, 123, 255)
ORANGE_DARK = (220, 169, 143, 255)
CLEAR = (0, 0, 0, 0)

FW, FH = 56, 48
GROUND = 46

# Lateral sequence offsets: hind-left, front-left, hind-right, front-right.
LEG_PHASE = {"HL": 0, "FL": 2, "HR": 4, "FR": 6}
WALK_BOB = (0, 1, 0, 0, 0, 1, 0, 0)

# Tail centerline, base to tip. The curve flips through the cycle.
TAILS = (
    ((43, 24), (47, 20), (50, 16), (49, 12), (46, 9), (44, 8)),
    ((43, 24), (47, 21), (50, 17), (50, 13), (47, 10), (45, 9)),
    ((43, 24), (46, 21), (49, 18), (50, 14), (48, 11), (45, 10)),
    ((43, 24), (45, 20), (48, 16), (47, 12), (44, 10), (42, 9)),
    ((43, 24), (47, 19), (50, 15), (48, 11), (45, 8), (43, 7)),
    ((43, 24), (47, 21), (50, 18), (49, 14), (46, 11), (44, 10)),
    ((43, 24), (46, 22), (49, 19), (49, 15), (46, 12), (44, 11)),
    ((43, 24), (45, 20), (48, 16), (47, 12), (44, 9), (42, 8)),
)


def load_base() -> Image.Image:
    sheet = Image.open(SRC).convert("RGBA")
    if sheet.size[0] != 440:
        raise SystemExit(f"expected original 440px walk sheet, got {sheet.size}")
    return sheet.crop((0, 0, 55, 48))


def keep_pixel(x: int, y: int, pixel: tuple[int, int, int, int]) -> bool:
    if pixel[3] < 20:
        return False
    if x >= 42 and y <= 13:
        return False
    if y >= 34:
        r, g, b, _ = pixel
        cream_belly = r > 220 and g > 200 and b > 190 and x < 28
        return cream_belly
    return True


def stamp_base(dst: Image.Image, base: Image.Image, bob: int) -> None:
    src = base.load()
    out = dst.load()
    for y in range(48):
        for x in range(55):
            pixel = src[x, y]
            if not keep_pixel(x, y, pixel):
                continue
            ny = y + bob
            if 0 <= ny < FH:
                out[x + 1, ny] = pixel


def put(img: Image.Image, x: int, y: int, color: tuple[int, int, int, int]) -> None:
    if 0 <= x < img.size[0] and 0 <= y < img.size[1]:
        img.putpixel((x, y), color)


def plot_stroke(
    img: Image.Image,
    points: list[tuple[int, int]],
    fill: tuple[int, int, int, int],
    radius: int,
) -> None:
    cells: set[tuple[int, int]] = set()
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        steps = max(abs(x1 - x0), abs(y1 - y0), 1)
        for step in range(steps + 1):
            x = round(x0 + (x1 - x0) * step / steps)
            y = round(y0 + (y1 - y0) * step / steps)
            for oy in range(-radius, radius + 1):
                for ox in range(-radius, radius + 1):
                    if abs(ox) + abs(oy) <= radius + (1 if radius > 1 else 0):
                        cells.add((x + ox, y + oy))
    outline: set[tuple[int, int]] = set()
    for x, y in cells:
        for oy in (-1, 0, 1):
            for ox in (-1, 0, 1):
                if ox == 0 and oy == 0:
                    continue
                neighbor = (x + ox, y + oy)
                if neighbor not in cells:
                    outline.add(neighbor)
    for x, y in outline:
        put(img, x, y, K)
    for x, y in cells:
        put(img, x, y, fill)


def draw_paw(img: Image.Image, x: int, y: int, fill: tuple[int, int, int, int]) -> None:
    for ox in range(-2, 3):
        put(img, x + ox, y - 1, K)
        put(img, x + ox, y + 1, K)
    put(img, x - 2, y, K)
    put(img, x + 2, y, K)
    for ox in range(-1, 2):
        put(img, x + ox, y, fill)
        put(img, x + ox, y - 1, fill)


def leg_points(name: str, frame: int, bob: int) -> list[tuple[int, int]]:
    phase = (frame - LEG_PHASE[name]) % 8
    front = name in {"FL", "FR"}
    hip_x = {"FR": 18, "FL": 16, "HR": 36, "HL": 34}[name]
    hip_y = (28 if front else 27) + bob

    if phase == 0:
        paw_x, paw_y = hip_x - 4, GROUND
    elif phase == 1:
        paw_x, paw_y = hip_x - 2, GROUND
    elif phase == 2:
        paw_x, paw_y = hip_x, GROUND
    elif phase == 3:
        paw_x, paw_y = hip_x + 2, GROUND
    elif phase == 4:
        paw_x, paw_y = hip_x + 1, GROUND - 3
    elif phase == 5:
        paw_x, paw_y = hip_x - 1, GROUND - 5
    elif phase == 6:
        paw_x, paw_y = hip_x - 3, GROUND - 3
    else:
        paw_x, paw_y = hip_x - 4, GROUND - 1

    if front:
        elbow_x = hip_x + (2 if phase < 4 else 3)
        elbow_y = hip_y + (7 if phase < 4 else 5)
        return [(hip_x, hip_y), (elbow_x, elbow_y), (paw_x, paw_y - 1)]

    stifle = (hip_x + 3, hip_y + (5 if phase < 4 else 3))
    hock = (paw_x + 3, paw_y - (5 if phase < 4 else 3))
    return [(hip_x, hip_y), stifle, hock, (paw_x, paw_y - 1)]


def draw_tail(img: Image.Image, frame: int, bob: int) -> None:
    points = [(x, y + bob) for x, y in TAILS[frame]]
    plot_stroke(img, points[:3], G_MID, radius=1)
    plot_stroke(img, points[2:], ORANGE, radius=1)
    tip = points[-1]
    put(img, tip[0], tip[1], CREAM)
    put(img, tip[0], tip[1] - 1, ORANGE_DARK)


def draw_legs(img: Image.Image, frame: int, bob: int) -> None:
    for name in ("HL", "FL", "HR", "FR"):
        far = name in {"FL", "HL"}
        fill = G_FAR if far else G_NEAR
        paw_fill = TAN if far else CREAM
        points = leg_points(name, frame, bob)
        plot_stroke(img, points, fill, radius=2)
        paw_x, paw_y = points[-1]
        draw_paw(img, paw_x, min(GROUND, paw_y + 1), paw_fill)


def clear_strays(img: Image.Image, bob: int) -> None:
    px = img.load()
    for y in range(34 + bob, FH):
        for x in range(FW):
            r, g, b, a = px[x, y]
            if a < 20:
                continue
            cream = r > 220 and g > 200 and b > 190
            if cream and x < 30:
                continue
            # Drop leftover source paw pixels; the new legs are drawn after this.
            if y >= 36 + bob:
                px[x, y] = CLEAR


def render_frame(base: Image.Image, frame: int) -> Image.Image:
    img = Image.new("RGBA", (FW, FH), CLEAR)
    bob = WALK_BOB[frame]
    stamp_base(img, base, bob)
    clear_strays(img, bob)
    draw_tail(img, frame, bob)
    draw_legs(img, frame, bob)
    return img


def main() -> None:
    PREVIEW.mkdir(parents=True, exist_ok=True)
    base = load_base()
    frames = [render_frame(base, i) for i in range(8)]
    sheet = Image.new("RGBA", (FW * 8, FH), CLEAR)
    for i, frame in enumerate(frames):
        sheet.paste(frame, (i * FW, 0))
        frame.resize((FW * 8, FH * 8), Image.NEAREST).save(PREVIEW / f"walk-{i}.png")
    sheet.save(OUT)
    sheet.resize((sheet.size[0] * 3, sheet.size[1] * 3), Image.NEAREST).save(PREVIEW / "walk-sheet.png")
    print(f"wrote {OUT} {sheet.size}")


if __name__ == "__main__":
    main()
