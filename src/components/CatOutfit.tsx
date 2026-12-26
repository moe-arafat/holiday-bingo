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
  eyeX: number;
  eyeY: number;
  eyeSpan: number;
};

const HAT_PAD = 12;
// Previous walk sheet is 55px wide; the head sits 1px left of the later rebuild.
const WALK_BOB = [0, -1, -1, 0, 0, -1, -1, 0] as const;
const PLAY_SHIFT = [0, 0, 0, -1, -1, 0, -1, 0] as const;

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
    const bob = WALK_BOB[frame] ?? 0;
    return {
      w: 55,
      h: 48,
      hatX: 6,
      hatY: 3 + bob,
      neckX: 6,
      neckY: 26 + bob,
      eyeX: 7,
      eyeY: 17 + bob,
      eyeSpan: 12,
    };
  }
  if (pose === "play") {
    const shift = PLAY_SHIFT[frame] ?? 0;
    return {
      w: 48,
      h: 48,
      hatX: 5 + shift,
      hatY: 2,
      neckX: 8 + shift,
      neckY: 27,
      eyeX: 7 + shift,
      eyeY: 17,
      eyeSpan: 16,
    };
  }
  if (pose === "sit") {
    return {
      w: 36,
      h: 51,
      hatX: 3,
      hatY: 0,
      neckX: 7,
      neckY: 23,
      eyeX: 7,
      eyeY: 13,
      eyeSpan: 18,
    };
  }
  return {
    w: 46,
    h: 34,
    hatX: 5,
    hatY: 2,
    neckX: 8,
    neckY: 24,
    eyeX: 8,
    eyeY: 17,
    eyeSpan: 13,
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
      return beret(anchor) + scarf(anchor, pose, "#c98412", "#8a3d24", "#f2c14e", "#e8a04a");
    case "halloween":
      return witchHat(anchor) + cape(anchor, pose);
    case "valentines":
      return heartBow(anchor) + neckerchief(anchor);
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
    rect(x + 1, y - 1, 17, 1, "#8e1224"),
    rect(x - 1, y, 21, 3, "#1b1420"),
    rect(x, y, 19, 2, "#fff6d8"),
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
    rect(x + 1, y - 1, 18, 1, "#1b2a3a"),
    rect(x - 1, y, 22, 3, "#1b2a3a"),
    rect(x, y, 20, 2, "#eef6ff"),
  ].join("");
}

function flowerCrown(a: Anchor): string {
  const x = a.hatX;
  const y = a.hatY + 1;
  return [
    rect(x + 1, y, 4, 3, "#8e1224"),
    rect(x + 2, y, 2, 2, "#f4b8c8"),
    rect(x + 2, y + 1, 1, 1, "#fff4f7"),
    rect(x + 6, y - 1, 4, 3, "#8a6412"),
    rect(x + 7, y - 1, 2, 2, "#ffe08a"),
    rect(x + 7, y, 1, 1, "#fff6cc"),
    rect(x + 11, y, 4, 3, "#8e6a7a"),
    rect(x + 12, y, 2, 2, "#f7fbff"),
    rect(x + 12, y + 1, 1, 1, "#f4b8c8"),
    rect(x + 16, y + 1, 4, 3, "#8e1224"),
    rect(x + 17, y + 1, 2, 2, "#e89aaf"),
    rect(x + 17, y + 2, 1, 1, "#fff4f7"),
    rect(x + 3, y + 3, 16, 1, "#1f6b3a"),
    rect(x + 5, y + 2, 2, 1, "#3d8a5a"),
    rect(x + 13, y + 2, 2, 1, "#3d8a5a"),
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
    rect(x - 1, y - 1, 22, 2, "#8a6412"),
    rect(x, y - 1, 20, 1, "#e0a020"),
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
    rect(x, y, 20, 2, "#8a3d24"),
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
    rect(x + 4, y - 2, 13, 1, "#e07a2f"),
    rect(x - 1, y - 1, 22, 2, "#1b1420"),
    rect(x, y - 1, 20, 1, "#5a2d82"),
  ].join("");
}

function cape(a: Anchor, pose: CatPose): string {
  const y = a.neckY;
  const drop = pose === "sleep" ? 3 : 5;
  const drapeX = pose === "sleep" ? a.neckX + 9 : a.neckX + 10;
  return [
    rect(a.neckX, y, 12, 2, "#1b1420"),
    rect(a.neckX + 1, y, 10, 1, "#5a2d82"),
    rect(drapeX, y + 1, 6, drop, "#3a2458"),
    rect(drapeX + 1, y + 2, 4, Math.max(2, drop - 2), "#5a2d82"),
    rect(a.neckX + 3, y + 1, 2, 2, "#e07a2f"),
  ].join("");
}

function heartBow(a: Anchor): string {
  const x = a.hatX + 5;
  const y = a.hatY - 1;
  return [
    rect(x, y, 4, 3, "#8e1224"),
    rect(x + 1, y, 2, 2, "#d7263d"),
    rect(x + 6, y, 4, 3, "#8e1224"),
    rect(x + 7, y, 2, 2, "#d7263d"),
    rect(x + 3, y + 1, 4, 3, "#8e1224"),
    rect(x + 4, y + 2, 2, 1, "#f4b8c8"),
    rect(x + 2, y + 4, 3, 3, "#d7263d"),
    rect(x + 6, y + 4, 3, 3, "#d7263d"),
    rect(x + 3, y + 5, 1, 1, "#fff4f0"),
    rect(x + 7, y + 5, 1, 1, "#fff4f0"),
  ].join("");
}

function neckerchief(a: Anchor): string {
  const x = a.neckX;
  const y = a.neckY;
  return [
    rect(x, y, 13, 2, "#8e1224"),
    rect(x + 1, y, 11, 1, "#f4b8c8"),
    rect(x + 1, y + 2, 11, 2, "#e89aaf"),
    rect(x + 5, y + 4, 4, 3, "#d7263d"),
    rect(x + 6, y + 5, 2, 1, "#fff4f0"),
    rect(x + 6, y + 7, 2, 2, "#8e1224"),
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
    rect(x - 1, y, 15, 2, "#8a6412"),
    rect(x, y, 13, 1, "#fff3bf"),
  ].join("");
}

function bowtie(a: Anchor): string {
  const x = a.neckX + 1;
  const y = a.neckY;
  return [
    rect(x, y, 4, 4, "#8a6412"),
    rect(x + 1, y + 1, 2, 2, "#f2c14e"),
    rect(x + 7, y, 4, 4, "#8a6412"),
    rect(x + 8, y + 1, 2, 2, "#f2c14e"),
    rect(x + 4, y + 1, 3, 2, "#fff3bf"),
    rect(x + 5, y + 1, 1, 2, "#8a6412"),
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
  const hang = pose === "sleep" ? 3 : 6;
  return [
    rect(x, y, 14, 2, dark),
    rect(x + 1, y, 12, 1, main),
    rect(x + 1, y + 2, 12, 2, main),
    rect(x + 2, y + 2, 10, 1, highlight),
    rect(x + 9, y + 4, 4, hang, dark),
    rect(x + 10, y + 4, 2, Math.max(2, hang - 1), main),
    rect(x + 10, y + 4 + Math.max(1, hang - 2), 2, 1, accent),
  ].join("");
}
