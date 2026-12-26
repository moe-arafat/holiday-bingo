import type { Ref } from "react";
import { isThemeId, type ThemeId } from "@/lib/theme";

export type CatPose = "walk" | "play" | "sleep" | "sit";

type Anchor = {
  w: number;
  h: number;
  hatX: number;
  hatY: number;
  neckX: number;
  neckY: number;
  bodyX: number;
  bodyY: number;
  bodyW: number;
  bodyH: number;
  eyeX: number;
  eyeY: number;
  eyeSpan: number;
};

const HAT_PAD = 12;
const PLAY_SHIFT = [0, 0, 0, -1, -1, 0, -1, 0] as const;
const PLAY_HAT_Y = [7, 7, 7, 7, 7, 6, 7, 7] as const;

export function CatOutfit({ ref }: { ref?: Ref<SVGSVGElement> }) {
  return (
    <svg
      ref={ref}
      className="pixel-cat-outfit"
      aria-hidden="true"
      shapeRendering="crispEdges"
    />
  );
}

export function syncCatOutfit(
  svg: SVGSVGElement,
  pose: CatPose,
  frame: number,
) {
  const theme = readTheme();
  const key = `${theme}:${pose}:${frame}`;
  if (svg.dataset.key === key && svg.childNodes.length > 0) return;
  const anchor = anchorFor(pose, frame);
  svg.dataset.key = key;
  svg.setAttribute("viewBox", `0 ${-HAT_PAD} ${anchor.w} ${anchor.h + HAT_PAD}`);
  svg.setAttribute("width", String(anchor.w * 2));
  svg.setAttribute("height", String((anchor.h + HAT_PAD) * 2));
  svg.style.marginTop = `${-HAT_PAD * 2}px`;
  svg.innerHTML = outfitMarkup(theme, anchor, pose);
}

function readTheme(): ThemeId {
  const value = document.documentElement.getAttribute("data-theme");
  return isThemeId(value) ? value : "christmas";
}

function anchorFor(pose: CatPose, frame: number): Anchor {
  if (pose === "walk") {
    return {
      w: 55,
      h: 48,
      hatX: 5,
      hatY: 7,
      neckX: 10,
      neckY: 21,
      bodyX: 15,
      bodyY: 23,
      bodyW: 26,
      bodyH: 12,
      eyeX: 12,
      eyeY: 17,
      eyeSpan: 10,
    };
  }
  if (pose === "play") {
    const shift = PLAY_SHIFT[frame] ?? 0;
    return {
      w: 48,
      h: 48,
      hatX: 4 + shift,
      hatY: PLAY_HAT_Y[frame] ?? 7,
      neckX: 8 + shift,
      neckY: 21,
      bodyX: 8 + shift,
      bodyY: 23,
      bodyW: 28,
      bodyH: 11,
      eyeX: 7 + shift,
      eyeY: 18,
      eyeSpan: 15,
    };
  }
  if (pose === "sit") {
    return {
      w: 36,
      h: 51,
      hatX: 4,
      hatY: 5,
      neckX: 8,
      neckY: 21,
      bodyX: 6,
      bodyY: 24,
      bodyW: 22,
      bodyH: 16,
      eyeX: 7,
      eyeY: 13,
      eyeSpan: 18,
    };
  }
  // Sleeping sprite faces left: the crown is the low ridge on the left, not the curled back.
  return {
    w: 46,
    h: 34,
    hatX: 0,
    hatY: 5,
    neckX: 4,
    neckY: 20,
    bodyX: 16,
    bodyY: 10,
    bodyW: 24,
    bodyH: 16,
    eyeX: 5,
    eyeY: 18,
    eyeSpan: 12,
  };
}

function outfitMarkup(theme: ThemeId, anchor: Anchor, pose: CatPose): string {
  switch (theme) {
    case "christmas":
      return santaHat(anchor) + scarf(anchor, pose, "#d7263d", "#8e1224", "#f2c14e", "#f7fbff");
    case "winter":
      return beanie(anchor) + scarf(anchor, pose, "#d7e6f5", "#3d7a96", "#f4f9ff", "#8eb4cc");
    case "spring":
      return flowerCrown(anchor);
    case "summer":
      return sunHat(anchor) + sunglasses(anchor);
    case "fall":
      return (
        beret(anchor) +
        sweater(anchor, pose) +
        scarf(anchor, pose, "#d7263d", "#8e1224", "#f2c14e", "#f7d0a0")
      );
    case "halloween":
      return witchHat(anchor) + cape(anchor, pose);
    case "valentines":
      return heartBow(anchor) + neckerchief(anchor, pose);
    case "new-year":
      return partyHat(anchor) + bowtie(anchor, pose);
  }
}

function rect(x: number, y: number, w: number, h: number, fill: string): string {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
}

function santaHat(a: Anchor): string {
  const x = a.hatX;
  const y = a.hatY;
  return [
    rect(x + 14, y - 11, 3, 3, "#1b1420"),
    rect(x + 15, y - 10, 2, 2, "#f7fbff"),
    rect(x + 11, y - 9, 6, 2, "#8e1224"),
    rect(x + 12, y - 9, 4, 1, "#d7263d"),
    rect(x + 9, y - 7, 8, 2, "#d7263d"),
    rect(x + 7, y - 5, 10, 2, "#f04a5c"),
    rect(x + 4, y - 3, 13, 2, "#d7263d"),
    rect(x + 2, y - 1, 16, 2, "#8e1224"),
    rect(x - 1, y, 22, 4, "#1b1420"),
    rect(x, y, 20, 3, "#fff6d8"),
    rect(x + 1, y + 2, 18, 1, "#f3e2b0"),
  ].join("");
}

function beanie(a: Anchor): string {
  const x = a.hatX;
  const y = a.hatY;
  return [
    rect(x + 8, y - 9, 4, 3, "#1b2a3a"),
    rect(x + 9, y - 8, 2, 2, "#eef6ff"),
    rect(x + 4, y - 6, 12, 2, "#1b2a3a"),
    rect(x + 5, y - 6, 10, 1, "#3d7a96"),
    rect(x + 2, y - 4, 16, 3, "#3d7a96"),
    rect(x + 3, y - 3, 2, 2, "#8eb4cc"),
    rect(x + 8, y - 4, 2, 2, "#8eb4cc"),
    rect(x + 13, y - 3, 2, 2, "#8eb4cc"),
    rect(x + 1, y - 1, 18, 2, "#1b2a3a"),
    rect(x - 1, y, 22, 4, "#1b2a3a"),
    rect(x, y, 20, 3, "#eef6ff"),
    rect(x + 1, y + 2, 18, 1, "#c5d8ea"),
  ].join("");
}

function flowerCrown(a: Anchor): string {
  const x = a.hatX;
  const y = a.hatY;
  return [
    rect(x + 1, y - 1, 4, 3, "#8e1224"),
    rect(x + 2, y - 1, 2, 2, "#f4b8c8"),
    rect(x + 2, y, 1, 1, "#fff4f7"),
    rect(x + 6, y - 2, 4, 3, "#8a6412"),
    rect(x + 7, y - 2, 2, 2, "#ffe08a"),
    rect(x + 7, y - 1, 1, 1, "#fff6cc"),
    rect(x + 11, y - 1, 4, 3, "#8e6a7a"),
    rect(x + 12, y - 1, 2, 2, "#f7fbff"),
    rect(x + 12, y, 1, 1, "#f4b8c8"),
    rect(x + 16, y, 4, 3, "#8e1224"),
    rect(x + 17, y, 2, 2, "#e89aaf"),
    rect(x + 17, y + 1, 1, 1, "#fff4f7"),
    rect(x + 1, y + 2, 19, 2, "#1f6b3a"),
    rect(x + 4, y + 1, 2, 1, "#3d8a5a"),
    rect(x + 13, y + 1, 2, 1, "#3d8a5a"),
  ].join("");
}

function sunHat(a: Anchor): string {
  const x = a.hatX;
  const y = a.hatY;
  return [
    rect(x + 5, y - 6, 10, 2, "#8a6412"),
    rect(x + 6, y - 6, 8, 1, "#ffe27a"),
    rect(x + 3, y - 4, 14, 3, "#f2c14e"),
    rect(x + 4, y - 3, 12, 1, "#fff3bf"),
    rect(x + 2, y - 1, 16, 2, "#8a6412"),
    rect(x - 2, y, 24, 3, "#8a6412"),
    rect(x - 1, y, 22, 2, "#e0a020"),
    rect(x, y + 2, 20, 1, "#c98412"),
  ].join("");
}

function sunglasses(a: Anchor): string {
  const x = a.eyeX;
  const y = a.eyeY;
  const span = a.eyeSpan;
  const lens = Math.max(4, Math.floor((span - 3) / 2));
  return [
    rect(x, y, lens, 3, "#1b1420"),
    rect(x + lens + 1, y, lens, 3, "#1b1420"),
    rect(x + lens, y + 1, 1, 1, "#1b1420"),
    rect(x + 1, y + 1, Math.max(2, lens - 2), 1, "#6ec4f0"),
    rect(x + lens + 2, y + 1, Math.max(2, lens - 2), 1, "#6ec4f0"),
    rect(x - 1, y + 1, 1, 1, "#1b1420"),
    rect(x + span - 1, y + 1, 2, 1, "#1b1420"),
  ].join("");
}

function beret(a: Anchor): string {
  const x = a.hatX;
  const y = a.hatY;
  return [
    rect(x + 10, y - 7, 3, 2, "#5a2414"),
    rect(x + 11, y - 7, 1, 1, "#8a3d24"),
    rect(x + 4, y - 5, 13, 2, "#8a3d24"),
    rect(x + 5, y - 5, 11, 1, "#d7263d"),
    rect(x + 2, y - 3, 16, 3, "#c98412"),
    rect(x + 3, y - 2, 14, 1, "#e8a04a"),
    rect(x + 1, y - 1, 18, 2, "#5a2414"),
    rect(x - 1, y, 22, 3, "#5a2414"),
    rect(x, y, 20, 2, "#8a3d24"),
    rect(x + 1, y + 2, 18, 1, "#6a2c18"),
  ].join("");
}

function witchHat(a: Anchor): string {
  const x = a.hatX;
  const y = a.hatY;
  return [
    rect(x + 9, y - 12, 3, 2, "#1b1420"),
    rect(x + 10, y - 12, 1, 1, "#5a2d82"),
    rect(x + 8, y - 10, 5, 2, "#5a2d82"),
    rect(x + 7, y - 8, 7, 2, "#3a2458"),
    rect(x + 6, y - 6, 9, 2, "#5a2d82"),
    rect(x + 5, y - 4, 11, 2, "#3a2458"),
    rect(x + 4, y - 2, 13, 2, "#5a2d82"),
    rect(x + 3, y - 1, 15, 1, "#e07a2f"),
    rect(x - 2, y, 24, 3, "#1b1420"),
    rect(x - 1, y, 22, 2, "#5a2d82"),
    rect(x, y + 2, 20, 1, "#3a2458"),
  ].join("");
}

function row(x: number, y: number, w: number, fill: string, edge: string): string {
  if (w <= 2) return rect(x, y, Math.max(1, w), 1, edge);
  return rect(x, y, w, 1, edge) + rect(x + 1, y, w - 2, 1, fill);
}

function garment(
  spans: ReadonlyArray<readonly [number, number, number]>,
  fill: string,
  edge: string,
  shade: string,
  shift = 0,
): string {
  return spans
    .map(([y, x, w], index) => {
      const tone = index === 0 || index >= spans.length - 2 ? shade : fill;
      return row(x + shift, y, w, tone, edge);
    })
    .join("");
}

const SWEATER_SPANS: Record<CatPose, ReadonlyArray<readonly [number, number, number]>> = {
  walk: [
    [23, 11, 20], [24, 10, 28], [25, 10, 32], [26, 11, 33], [27, 12, 32],
    [28, 8, 36], [29, 8, 36], [30, 8, 36], [31, 9, 35], [32, 9, 35],
    [33, 12, 32], [34, 13, 30], [35, 15, 26], [36, 18, 20], [37, 21, 14],
  ],
  sit: [
    [23, 8, 16], [24, 8, 16], [25, 7, 18], [26, 7, 19], [27, 6, 21],
    [28, 6, 21], [29, 6, 22], [30, 6, 23], [31, 6, 23], [32, 6, 24],
    [33, 6, 24], [34, 6, 25], [35, 5, 27], [36, 5, 27], [37, 5, 26],
    [38, 6, 24], [39, 8, 20], [40, 10, 16],
  ],
  play: [
    [23, 13, 18], [24, 12, 22], [25, 11, 25], [26, 12, 25], [27, 13, 24],
    [28, 14, 24], [29, 16, 23], [30, 17, 22], [31, 18, 21], [32, 18, 21],
    [33, 19, 20], [34, 20, 18], [35, 21, 16],
  ],
  sleep: [
    [10, 22, 16], [11, 20, 20], [12, 18, 23], [13, 17, 25], [14, 16, 27],
    [15, 16, 27], [16, 16, 27], [17, 16, 27], [18, 16, 27], [19, 16, 27],
    [20, 17, 26], [21, 18, 24], [22, 19, 22], [23, 20, 20], [24, 22, 16],
    [25, 24, 12],
  ],
};

const CAPE_SPANS: Record<CatPose, ReadonlyArray<readonly [number, number, number]>> = {
  walk: [
    [22, 13, 20], [23, 15, 24], [24, 17, 26], [25, 19, 25], [26, 20, 25],
    [27, 21, 24], [28, 22, 23], [29, 23, 22], [30, 24, 21], [31, 25, 20],
    [32, 26, 19], [33, 27, 18], [34, 28, 16], [35, 29, 15], [36, 31, 13],
    [37, 34, 10],
  ],
  sit: [
    [22, 6, 20], [23, 5, 22], [24, 4, 24], [25, 4, 24], [26, 4, 25],
    [27, 4, 25], [28, 5, 24], [29, 5, 24], [30, 5, 25], [31, 5, 25],
    [32, 5, 26], [33, 5, 26], [34, 6, 24], [35, 6, 24], [36, 7, 22],
    [37, 8, 20], [38, 10, 16],
  ],
  play: [
    [22, 14, 20], [23, 16, 24], [24, 18, 24], [25, 19, 24], [26, 20, 23],
    [27, 21, 22], [28, 22, 21], [29, 23, 20], [30, 24, 19], [31, 25, 17],
    [32, 27, 15], [33, 29, 12], [34, 31, 9],
  ],
  sleep: [
    [10, 18, 20], [11, 17, 24], [12, 16, 26], [13, 16, 27], [14, 16, 27],
    [15, 17, 26], [16, 18, 25], [17, 19, 23], [18, 21, 20], [19, 23, 17],
    [20, 25, 14], [21, 27, 11],
  ],
};

function cape(a: Anchor, pose: CatPose): string {
  const edge = "#1b1420";
  const cloth = "#5a2d82";
  const shade = "#3a2458";
  const light = "#7a4aa8";
  const clasp = "#e07a2f";
  const shift = pose === "play" ? a.bodyX - 8 : 0;
  const collar =
    pose === "sleep"
      ? [
          rect(a.neckX, a.neckY, 11, 3, edge),
          rect(a.neckX + 1, a.neckY + 1, 9, 2, cloth),
          rect(a.neckX + 4, a.neckY + 1, 3, 2, clasp),
          rect(12, 18, 8, 3, cloth),
        ]
      : [
          rect(a.neckX - 1, a.neckY, pose === "sit" ? 16 : 14, 3, edge),
          rect(a.neckX, a.neckY + 1, pose === "sit" ? 14 : 12, 2, cloth),
          rect(a.neckX + 5, a.neckY + 1, 3, 2, clasp),
          rect(a.neckX + 8, a.neckY + 2, 7, 3, cloth),
        ];
  const highlight =
    pose === "sleep"
      ? rect(20, 14, 10, 2, light)
      : pose === "sit"
        ? rect(12, 28, 10, 2, light)
        : rect(24 + shift, 27, 10, 2, light);
  return [...collar, garment(CAPE_SPANS[pose], cloth, edge, shade, shift), highlight].join("");
}

function sweater(a: Anchor, pose: CatPose): string {
  const knit = "#b5522a";
  const shade = "#7a3018";
  const light = "#e8a04a";
  const edge = "#4a1c10";
  const shift = pose === "play" ? a.bodyX - 8 : 0;
  const collar =
    pose === "sleep"
      ? [
          rect(a.neckX, a.neckY, 11, 3, edge),
          rect(a.neckX + 1, a.neckY + 1, 9, 2, knit),
          rect(11, 18, 8, 3, knit),
        ]
      : [
          rect(a.neckX, a.neckY, pose === "sit" ? 14 : 13, 3, edge),
          rect(a.neckX + 1, a.neckY + 1, pose === "sit" ? 12 : 11, 2, knit),
          rect(a.neckX + 2, a.neckY + 2, 12, 3, knit),
        ];
  const highlight =
    pose === "sleep"
      ? rect(20, 14, 10, 2, light)
      : pose === "sit"
        ? rect(11, 26, 10, 2, light)
        : rect(16 + shift, 25, 10, 2, light);
  return [...collar, garment(SWEATER_SPANS[pose], knit, edge, shade, shift), highlight].join("");
}

function heartBow(a: Anchor): string {
  const x = a.hatX + 6;
  const y = a.hatY;
  return [
    rect(x, y, 4, 3, "#8e1224"),
    rect(x + 1, y, 2, 2, "#d7263d"),
    rect(x + 6, y, 4, 3, "#8e1224"),
    rect(x + 7, y, 2, 2, "#d7263d"),
    rect(x + 3, y + 1, 4, 3, "#8e1224"),
    rect(x + 4, y + 2, 2, 1, "#f4b8c8"),
    rect(x + 2, y + 3, 3, 3, "#d7263d"),
    rect(x + 6, y + 3, 3, 3, "#d7263d"),
    rect(x + 3, y + 4, 1, 1, "#fff4f0"),
    rect(x + 7, y + 4, 1, 1, "#fff4f0"),
  ].join("");
}

function neckerchief(a: Anchor, pose: CatPose): string {
  const x = a.neckX;
  const y = a.neckY;
  const hang = pose === "sleep" ? 3 : 5;
  return [
    rect(x - 1, y, 16, 3, "#8e1224"),
    rect(x, y, 14, 2, "#f4b8c8"),
    rect(x, y + 2, 14, 3, "#e89aaf"),
    rect(x + 5, y + 4, 5, hang, "#d7263d"),
    rect(x + 6, y + 5, 3, 2, "#fff4f0"),
    rect(x + 6, y + 4 + hang, 3, 2, "#8e1224"),
  ].join("");
}

function partyHat(a: Anchor): string {
  const x = a.hatX + 4;
  const y = a.hatY;
  return [
    rect(x + 5, y - 12, 3, 2, "#8a6412"),
    rect(x + 6, y - 12, 1, 1, "#f7fbff"),
    rect(x + 4, y - 10, 5, 2, "#f2c14e"),
    rect(x + 3, y - 8, 7, 2, "#d7263d"),
    rect(x + 2, y - 6, 9, 2, "#f2c14e"),
    rect(x + 1, y - 4, 11, 2, "#3d7edb"),
    rect(x, y - 2, 13, 2, "#f2c14e"),
    rect(x - 1, y, 16, 3, "#8a6412"),
    rect(x, y, 14, 2, "#fff3bf"),
    rect(x + 1, y + 2, 12, 1, "#e0a020"),
  ].join("");
}

function bowtie(a: Anchor, pose: CatPose): string {
  const x = a.neckX;
  const y = pose === "sleep" ? a.neckY : a.neckY;
  return [
    rect(x - 1, y, 6, 5, "#8a6412"),
    rect(x, y + 1, 4, 3, "#f2c14e"),
    rect(x + 9, y, 6, 5, "#8a6412"),
    rect(x + 10, y + 1, 4, 3, "#f2c14e"),
    rect(x + 5, y + 1, 4, 3, "#fff3bf"),
    rect(x + 6, y + 1, 2, 3, "#8a6412"),
  ].join("");
}

function scarf(
  a: Anchor,
  pose: CatPose,
  main: string,
  dark: string,
  accent: string,
  highlight: string,
): string {
  const x = a.neckX;
  const y = a.neckY;
  const hang = pose === "sleep" ? 4 : pose === "sit" ? 7 : 6;
  const wide = pose === "sit" ? 16 : pose === "sleep" ? 13 : 16;
  return [
    rect(x - 1, y, wide + 2, 4, dark),
    rect(x, y, wide, 3, main),
    rect(x + 1, y + 1, wide - 2, 1, highlight),
    rect(x, y + 2, wide, 2, main),
    rect(x + 2, y + 3, wide - 4, 2, dark),
    rect(x + 3, y + 3, wide - 6, 1, main),
    rect(x + wide - 6, y + 4, 5, hang, dark),
    rect(x + wide - 5, y + 4, 3, Math.max(2, hang - 1), main),
    rect(x + wide - 5, y + 4 + Math.max(1, hang - 2), 3, 1, accent),
  ].join("");
}
