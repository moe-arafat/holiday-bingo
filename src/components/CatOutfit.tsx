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
  /** Vertical bob of the whole sprite on this frame, for the body garments. */
  dy: number;
  eyeX: number;
  eyeY: number;
  eyeSpan: number;
};

const HAT_PAD = 12;
// The whole walk sprite, head and back, rises 1px on these frames.
const WALK_BOB = [0, -1, -1, 0, 0, -1, -1, 0] as const;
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
  svg.innerHTML = outfitMarkup(theme, anchor, pose, frame);
}

function readTheme(): ThemeId {
  const value = document.documentElement.getAttribute("data-theme");
  return isThemeId(value) ? value : "christmas";
}

function anchorFor(pose: CatPose, frame: number): Anchor {
  if (pose === "walk") {
    const bob = WALK_BOB[frame] ?? 0;
    return {
      w: 55,
      h: 48,
      hatX: 5,
      hatY: 7 + bob,
      neckX: 8,
      neckY: 25 + bob,
      dy: bob,
      eyeX: 12,
      eyeY: 17 + bob,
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
      neckX: 9 + shift,
      neckY: 26,
      dy: 0,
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
      neckY: 22,
      dy: 0,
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
    neckX: 7,
    neckY: 24,
    dy: 0,
    eyeX: 5,
    eyeY: 18,
    eyeSpan: 12,
  };
}

function outfitMarkup(theme: ThemeId, anchor: Anchor, pose: CatPose, frame: number): string {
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
        sweater(anchor, pose, frame) +
        scarf(anchor, pose, "#d7263d", "#8e1224", "#f2c14e", "#f7d0a0")
      );
    case "halloween":
      return cape(anchor, pose, frame) + witchHat(anchor);
    case "valentines":
      return heartBow(anchor) + neckerchief(anchor, pose);
    case "new-year":
      return partyHat(anchor) + bowtie(anchor);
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

type Spans = ReadonlyArray<readonly [number, number, number]>;
type GarmentSpans = Record<"walk" | "sit" | "sleep", Spans>;

function spansFor(table: GarmentSpans, play: ReadonlyArray<Spans>, pose: CatPose, frame: number): Spans {
  return pose === "play" ? (play[frame] ?? play[0] ?? []) : table[pose];
}

// Outline rows top and bottom, a shaded row just inside them, and the ends of every row edged.
function garment(spans: Spans, dy: number, tone: (index: number) => string, edge: string, shade: string): string {
  const last = spans.length - 1;
  return spans
    .map(([y, x, w], index) => {
      if (index === 0 || index === last) return rect(x, y + dy, w, 1, edge);
      const fill = index === 1 || index === last - 1 ? shade : tone(index);
      if (w <= 2) return rect(x, y + dy, w, 1, edge);
      return rect(x, y + dy, 1, 1, edge) + rect(x + 1, y + dy, w - 2, 1, fill) + rect(x + w - 1, y + dy, 1, 1, edge);
    })
    .join("");
}

function sweater(a: Anchor, pose: CatPose, frame: number): string {
  const knit = "#b5522a";
  const rib = "#c96a34";
  const shade = "#7a3018";
  const edge = "#4a1c10";
  const spans = spansFor(SWEATER_SPANS, SWEATER_SPANS_PLAY, pose, frame);
  return garment(spans, a.dy, (index) => (index % 4 === 3 ? rib : knit), edge, shade);
}

function cape(a: Anchor, pose: CatPose, frame: number): string {
  const edge = "#1b1420";
  const cloth = "#5a2d82";
  const light = "#7a4aa8";
  const shade = "#3a2458";
  const clasp = "#e07a2f";
  const spans = spansFor(CAPE_SPANS, CAPE_SPANS_PLAY, pose, frame);
  const x = a.neckX;
  const y = a.neckY;
  return [
    garment(spans, a.dy, (index) => (index === 2 ? light : cloth), edge, shade),
    rect(x, y, 14, 3, edge),
    rect(x + 1, y + 1, 12, 1, cloth),
    rect(x + 5, y, 3, 3, clasp),
    rect(x + 6, y + 1, 1, 1, "#f2c14e"),
  ].join("");
}

// Generated from the sprite silhouettes: each span is [y, x, width] inside her outline.
const SWEATER_SPANS: GarmentSpans = {
  walk: [
    [20, 26, 16], [21, 25, 17], [22, 24, 18], [23, 23, 19], [24, 22, 20], [25, 21, 21],
    [26, 20, 22], [27, 10, 32], [28, 11, 31], [29, 11, 31], [30, 12, 30], [31, 12, 30],
    [32, 13, 29], [33, 13, 29], [34, 12, 30],
  ],
  sit: [
    [23, 7, 18], [24, 7, 18], [25, 6, 20], [26, 6, 21], [27, 5, 23], [28, 5, 23], [29, 5, 24],
    [30, 5, 24], [31, 5, 24], [32, 5, 24], [33, 5, 24], [34, 5, 24], [35, 4, 25], [36, 4, 19],
    [37, 4, 19], [38, 4, 19], [39, 4, 19], [40, 4, 19],
  ],
  sleep: [
    [2, 27, 4], [3, 27, 9], [4, 27, 10], [5, 26, 12], [6, 26, 14], [7, 26, 15], [8, 26, 16],
    [9, 25, 17], [10, 26, 16], [11, 26, 17], [12, 26, 18], [13, 26, 18], [14, 27, 18],
    [15, 27, 18], [16, 27, 18], [17, 27, 18], [18, 28, 17], [19, 28, 17], [20, 29, 17],
    [21, 29, 17], [22, 30, 16], [23, 30, 16], [24, 31, 15], [25, 31, 14],
  ],
};

const SWEATER_SPANS_PLAY: ReadonlyArray<Spans> = [
  // frame 0
  [
    [16, 24, 7], [17, 24, 7], [18, 24, 8], [19, 24, 8], [20, 24, 7], [21, 24, 10],
    [22, 24, 11], [23, 24, 12], [24, 24, 13], [25, 24, 14], [26, 24, 15], [27, 23, 16],
    [28, 22, 18], [29, 21, 19], [30, 19, 21], [31, 19, 21], [32, 18, 22], [33, 19, 21],
    [34, 21, 19], [35, 21, 19], [36, 17, 23], [37, 23, 17],
  ],
  // frame 1
  [
    [16, 24, 7], [17, 24, 7], [18, 24, 8], [19, 24, 8], [20, 24, 7], [21, 24, 10],
    [22, 24, 11], [23, 24, 12], [24, 24, 13], [25, 24, 14], [26, 24, 15], [27, 23, 16],
    [28, 22, 18], [29, 21, 19], [30, 19, 21], [31, 19, 21], [32, 18, 22], [33, 19, 21],
    [34, 21, 19], [35, 21, 19], [36, 17, 23], [37, 23, 17],
  ],
  // frame 2
  [
    [16, 24, 7], [17, 24, 7], [18, 24, 8], [19, 24, 8], [20, 24, 7], [21, 24, 10],
    [22, 24, 11], [23, 24, 12], [24, 24, 13], [25, 24, 14], [26, 24, 15], [27, 22, 17],
    [28, 22, 18], [29, 21, 19], [30, 19, 21], [31, 19, 21], [32, 18, 22], [33, 19, 21],
    [34, 21, 19], [35, 17, 23], [36, 17, 23], [37, 23, 17],
  ],
  // frame 3
  [
    [16, 23, 7], [17, 23, 7], [18, 23, 8], [19, 23, 8], [20, 23, 7], [21, 23, 10],
    [22, 23, 11], [23, 23, 12], [24, 23, 13], [25, 23, 14], [26, 23, 15], [27, 21, 17],
    [28, 21, 18], [29, 20, 19], [30, 18, 21], [31, 18, 21], [32, 17, 22], [33, 18, 21],
    [34, 20, 19], [35, 16, 23], [36, 16, 23], [37, 22, 17],
  ],
  // frame 4
  [
    [16, 23, 7], [17, 23, 7], [18, 23, 8], [19, 23, 8], [20, 23, 7], [21, 23, 10],
    [22, 23, 11], [23, 23, 12], [24, 23, 13], [25, 23, 14], [26, 23, 15], [27, 21, 17],
    [28, 21, 18], [29, 20, 19], [30, 18, 21], [31, 18, 21], [32, 17, 22], [33, 18, 21],
    [34, 20, 19], [35, 16, 23], [36, 16, 23], [37, 22, 17],
  ],
  // frame 5
  [
    [16, 24, 7], [17, 24, 8], [18, 24, 8], [19, 24, 7], [20, 24, 10], [21, 24, 11],
    [22, 24, 12], [23, 24, 13], [24, 24, 14], [25, 24, 15], [26, 24, 15], [27, 22, 18],
    [28, 21, 19], [29, 19, 21], [30, 19, 21], [31, 18, 22], [32, 19, 21], [33, 21, 19],
    [34, 17, 23], [35, 17, 23], [36, 23, 17], [37, 16, 24],
  ],
  // frame 6
  [
    [16, 23, 7], [17, 23, 7], [18, 23, 8], [19, 23, 8], [20, 23, 7], [21, 23, 10],
    [22, 23, 11], [23, 23, 12], [24, 23, 13], [25, 23, 14], [26, 23, 15], [27, 21, 17],
    [28, 21, 18], [29, 20, 19], [30, 18, 21], [31, 18, 21], [32, 17, 22], [33, 18, 21],
    [34, 20, 19], [35, 16, 23], [36, 16, 23], [37, 22, 17],
  ],
  // frame 7
  [
    [16, 24, 7], [17, 24, 7], [18, 24, 8], [19, 24, 8], [20, 24, 7], [21, 24, 10],
    [22, 24, 11], [23, 24, 12], [24, 24, 13], [25, 24, 14], [26, 24, 15], [27, 23, 16],
    [28, 22, 18], [29, 21, 19], [30, 19, 21], [31, 19, 21], [32, 18, 22], [33, 19, 21],
    [34, 21, 19], [35, 21, 19], [36, 17, 23], [37, 23, 17],
  ],
];

const CAPE_SPANS: GarmentSpans = {
  walk: [
    [18, 22, 6], [19, 31, 8], [20, 22, 23], [21, 22, 23], [22, 22, 23], [23, 22, 23],
    [24, 22, 23], [25, 24, 21], [26, 27, 18], [27, 29, 16], [28, 31, 14], [29, 34, 11],
    [30, 36, 9], [31, 39, 6], [32, 41, 4], [33, 43, 2],
  ],
  sit: [
    [23, 7, 18], [24, 7, 18], [25, 6, 20], [26, 6, 21], [27, 5, 5], [27, 22, 6], [28, 5, 5],
    [28, 22, 6], [29, 5, 5], [29, 22, 7], [30, 5, 5], [30, 22, 8], [31, 5, 5], [31, 22, 8],
    [32, 5, 5], [32, 22, 8], [33, 5, 5], [33, 22, 8], [34, 5, 5], [34, 22, 8], [35, 4, 6],
    [35, 22, 8], [36, 4, 6], [37, 3, 7], [38, 3, 7], [39, 3, 7], [40, 3, 7],
  ],
  sleep: [
    [1, 24, 3], [2, 24, 7], [3, 24, 12], [4, 24, 13], [5, 24, 14], [6, 24, 16], [7, 24, 17],
    [8, 24, 18], [9, 24, 18], [10, 24, 18], [11, 32, 11], [12, 34, 10], [13, 36, 8],
    [14, 38, 7], [15, 39, 6], [16, 41, 4], [17, 43, 2],
  ],
};

const CAPE_SPANS_PLAY: ReadonlyArray<Spans> = [
  // frame 0
  [
    [14, 24, 5], [15, 24, 6], [16, 24, 7], [17, 24, 7], [18, 24, 8], [19, 24, 8], [20, 24, 7],
    [21, 24, 10], [22, 24, 11], [23, 24, 12], [24, 24, 13], [25, 26, 12], [26, 28, 11],
    [27, 30, 9], [28, 33, 7], [29, 35, 6], [30, 37, 4], [31, 39, 2],
  ],
  // frame 1
  [
    [14, 24, 5], [15, 24, 6], [16, 24, 7], [17, 24, 7], [18, 24, 8], [19, 24, 8], [20, 24, 7],
    [21, 24, 10], [22, 24, 11], [23, 24, 12], [24, 24, 13], [25, 26, 12], [26, 28, 11],
    [27, 30, 9], [28, 33, 7], [29, 35, 6], [30, 37, 4], [31, 39, 2],
  ],
  // frame 2
  [
    [14, 24, 5], [15, 24, 6], [16, 24, 7], [17, 24, 7], [18, 24, 8], [19, 24, 8], [20, 24, 7],
    [21, 24, 10], [22, 24, 11], [23, 24, 12], [24, 24, 13], [25, 26, 12], [26, 28, 11],
    [27, 30, 9], [28, 33, 7], [29, 35, 6], [30, 37, 4], [31, 39, 2],
  ],
  // frame 3
  [
    [14, 23, 5], [15, 23, 6], [16, 23, 7], [17, 23, 7], [18, 23, 8], [19, 23, 8], [20, 23, 7],
    [21, 23, 10], [22, 23, 11], [23, 23, 12], [24, 23, 13], [25, 25, 12], [26, 27, 11],
    [27, 29, 9], [28, 32, 7], [29, 34, 6], [30, 36, 4], [31, 38, 2],
  ],
  // frame 4
  [
    [14, 23, 5], [15, 23, 6], [16, 23, 7], [17, 23, 7], [18, 23, 8], [19, 23, 8], [20, 23, 7],
    [21, 23, 10], [22, 23, 11], [23, 23, 12], [24, 23, 13], [25, 25, 12], [26, 27, 11],
    [27, 29, 9], [28, 32, 7], [29, 34, 6], [30, 36, 4], [31, 38, 2],
  ],
  // frame 5
  [
    [14, 24, 6], [15, 24, 7], [16, 24, 7], [17, 24, 8], [18, 24, 8], [19, 24, 7], [20, 24, 10],
    [21, 24, 11], [22, 24, 12], [23, 24, 13], [24, 24, 14], [25, 26, 13], [26, 28, 11],
    [27, 30, 10], [28, 33, 8], [29, 35, 6], [30, 37, 4], [31, 39, 2],
  ],
  // frame 6
  [
    [14, 23, 5], [15, 23, 6], [16, 23, 7], [17, 23, 7], [18, 23, 8], [19, 23, 8], [20, 23, 7],
    [21, 23, 10], [22, 23, 11], [23, 23, 12], [24, 23, 13], [25, 25, 12], [26, 27, 11],
    [27, 29, 9], [28, 32, 7], [29, 34, 6], [30, 36, 4], [31, 38, 2],
  ],
  // frame 7
  [
    [14, 24, 5], [15, 24, 6], [16, 24, 7], [17, 24, 7], [18, 24, 8], [19, 24, 8], [20, 24, 7],
    [21, 24, 10], [22, 24, 11], [23, 24, 12], [24, 24, 13], [25, 26, 12], [26, 28, 11],
    [27, 30, 9], [28, 33, 7], [29, 35, 6], [30, 37, 4], [31, 39, 2],
  ],
];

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

function bowtie(a: Anchor): string {
  const x = a.neckX;
  const y = a.neckY;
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
