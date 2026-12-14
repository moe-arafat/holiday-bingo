"use client";

import { useEffect, useRef } from "react";

const NATIVE_W = 48;
const NATIVE_H = 40;

const INK = "o";
const GREY = "g";
const SADDLE = "d";
const PEACH = "c";
const WHITE = "w";
const PAW = "f";
const NOSE = "n";
const EAR = "i";
const EYE = "e";
const PUPIL = "p";

const PALETTE: Record<string, string> = {
  [INK]: "#2b2f3a",
  [GREY]: "#7d8590",
  [SADDLE]: "#626b76",
  [PEACH]: "#e8b48a",
  [WHITE]: "#f7fbff",
  [PAW]: "#d7e6f5",
  [NOSE]: "#e7a0b4",
  [EAR]: "#f0b0c0",
  [EYE]: "#e2c15a",
  [PUPIL]: "#2a3038",
};

type Mode = "walk" | "play" | "sleep" | "sit";
type Grid = string[][];

export function PixelCat() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let stopped = false;
    let last = performance.now();
    let mode: Mode = "walk";
    let modeStarted = last;
    let x = 120;
    let dir: 1 | -1 = 1;
    const yarn: "red" | "green" = Math.random() > 0.5 ? "red" : "green";
    const tour: Mode[] = ["walk", "play", "sleep", "sit"];
    let tourIndex = 0;

    const setMode = (next: Mode, now: number) => {
      mode = next;
      modeStarted = now;
      canvas.dataset.catState = next;
    };

    const resize = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const width = window.innerWidth;
      const height = canvas.clientHeight || 168;
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const draw = (now: number) => {
      const width = window.innerWidth;
      const height = canvas.clientHeight || 168;
      const scale = width < 900 ? 2 : 3;
      const spriteW = NATIVE_W * scale;
      const spriteH = NATIVE_H * scale;
      context.clearRect(0, 0, width, height);
      const reduce = motion.matches;
      const pose = reduce ? "sleep" : mode;
      const phase = reduce ? 0 : Math.min(1, (now - modeStarted) / durationFor(mode));
      const frame = Math.floor(now / 110) % 8;
      const footPad = 4;
      const top = Math.max(18, height - footPad - spriteH);
      const grid = renderCat(pose, frame, phase, now);
      if (pose === "play") {
        const roll = phase < 0.45 ? 0 : Math.min(1, (phase - 0.45) / 0.4);
        const ballX = x + dir * (spriteW * 0.72 + roll * 46);
        const ballY = top + spriteH - 8 * scale;
        drawYarn(context, ballX, ballY, scale, yarn);
      }
      blit(context, grid, x, top, scale, dir);
      if (pose === "sleep" && !reduce) {
        const rise = ((now - modeStarted) % 1600) / 1600;
        drawZed(context, x + spriteW * 0.62, top - 6 - rise * 22, scale, 1 - rise * 0.85);
        drawZed(context, x + spriteW * 0.82, top - 18 - rise * 18, Math.max(2, scale - 1), Math.max(0, 0.75 - rise));
      }
    };

    const tick = (now: number) => {
      if (stopped || document.hidden) return;
      const dt = Math.min(32, now - last);
      last = now;
      if (motion.matches) {
        canvas.dataset.catState = "sleep";
        draw(now);
        return;
      }
      const width = window.innerWidth;
      const scale = width < 900 ? 2 : 3;
      const spriteW = NATIVE_W * scale;
      if (mode === "walk") {
        x += dir * 0.07 * dt;
        if (x < 8) {
          x = 8;
          dir = 1;
        }
        if (x > width - spriteW - 8) {
          x = width - spriteW - 8;
          dir = -1;
        }
      }
      if (now - modeStarted > durationFor(mode)) {
        tourIndex += 1;
        setMode(tour[tourIndex] ?? nextMode(mode), now);
      }
      draw(now);
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      last = performance.now();
      resize();
      if (motion.matches) {
        canvas.dataset.catState = "sleep";
        draw(last);
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    const onResize = () => {
      resize();
      if (motion.matches || document.hidden) draw(performance.now());
    };
    const onVisibility = () => {
      if (!document.hidden) start();
    };
    resize();
    start();
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    motion.addEventListener("change", start);
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", start);
    };
  }, []);

  return <canvas ref={ref} className="pixel-cat" data-cat-state="walk" aria-hidden="true" />;
}

function durationFor(mode: Mode): number {
  if (mode === "walk") return 3200;
  if (mode === "play") return 3000;
  if (mode === "sleep") return 3800;
  return 2400;
}

function nextMode(current: Mode): Mode {
  const options = (["walk", "play", "sleep", "sit"] as const).filter((item) => item !== current);
  return options[Math.floor(Math.random() * options.length)] ?? "walk";
}

function renderCat(mode: Mode, frame: number, phase: number, now: number): Grid {
  const grid = blank();
  if (mode === "sleep") {
    drawSleep(grid, Math.sin(now / 420) > 0 ? 0 : 1);
    return outline(grid);
  }
  if (mode === "sit") {
    drawSit(grid, Math.floor(now / 260) % 3);
    return outline(grid);
  }
  if (mode === "play") {
    drawPlay(grid, phase, frame);
    return outline(grid);
  }
  const bob = frame % 2 === 0 ? 0 : 1;
  const tail = [0, 1, 2, 1, 0, -1, -2, -1][frame] ?? 0;
  const stride = [0, 1, 2, 1, 0, -1, -2, -1][frame] ?? 0;
  drawTail(grid, 10 + tail, 18 - bob);
  drawBody(grid, 0, bob);
  drawLegs(grid, stride, bob);
  drawHead(grid, 0, bob);
  return outline(grid);
}

function drawBody(grid: Grid, shiftX: number, bob: number) {
  disc(grid, 22 + shiftX, 24 + bob, 12, 7, GREY);
  disc(grid, 22 + shiftX, 21 + bob, 8, 3, SADDLE);
  disc(grid, 16 + shiftX, 26 + bob, 5, 4, PEACH);
  disc(grid, 12 + shiftX, 23 + bob, 3, 3, PEACH);
  disc(grid, 28 + shiftX, 26 + bob, 4, 4, WHITE);
}

function drawHead(grid: Grid, shiftX: number, bob: number) {
  const hx = 34 + shiftX;
  const hy = 14 + bob;
  ear(grid, hx - 6, hy - 10, false);
  ear(grid, hx + 5, hy - 11, true);
  disc(grid, hx, hy, 8, 7, GREY);
  disc(grid, hx, hy + 4, 4, 3, WHITE);
  for (let y = hy - 4; y <= hy + 5; y += 1) {
    set(grid, hx, y, WHITE);
    set(grid, hx + 1, y, WHITE);
  }
  eye(grid, hx - 4, hy);
  eye(grid, hx + 3, hy);
  set(grid, hx, hy + 4, NOSE);
  set(grid, hx + 1, hy + 4, NOSE);
  set(grid, hx, hy + 5, NOSE);
}

function drawTail(grid: Grid, originX: number, originY: number) {
  const points = [
    [originX + 2, originY + 4],
    [originX, originY + 1],
    [originX - 1, originY - 3],
    [originX + 1, originY - 7],
    [originX + 4, originY - 9],
  ];
  points.forEach(([x, y], index) => {
    disc(grid, x ?? 0, y ?? 0, index === 4 ? 2 : 3, index === 4 ? 2 : 3, index === 2 ? PEACH : GREY);
  });
}

function drawLegs(grid: Grid, stride: number, bob: number) {
  leg(grid, 16 - stride, 28 + bob, 10, stride > 0);
  leg(grid, 21 + stride, 28 + bob, 10, stride < 0);
  leg(grid, 28 + stride, 29 + bob, 9, stride < 0);
  leg(grid, 33 - stride, 29 + bob, 9, stride > 0);
}

function drawPlay(grid: Grid, phase: number, frame: number) {
  const crouch = phase < 0.22 ? 3 : phase < 0.55 ? 1 : 0;
  const wiggle = phase >= 0.18 && phase < 0.4 ? (frame % 2 === 0 ? -2 : 2) : 0;
  const pounce = phase >= 0.4 && phase < 0.62 ? 4 : 0;
  drawTail(grid, 8 + wiggle, 16 + crouch);
  drawBody(grid, wiggle + pounce, crouch);
  drawLegs(grid, phase < 0.4 ? 1 : -2, crouch + 1);
  drawHead(grid, wiggle + pounce, crouch + (phase < 0.22 ? 1 : 0));
  if (phase >= 0.5 && phase < 0.85) {
    const reach = 34 + pounce + Math.floor((phase - 0.5) * 16);
    leg(grid, reach, 26 + crouch, 6, false);
    disc(grid, reach + 2, 32 + crouch, 2, 2, PAW);
  }
}

function drawSit(grid: Grid, swish: number) {
  drawTail(grid, 6 + swish * 2, 12 + (swish === 1 ? -2 : 0));
  disc(grid, 22, 26, 11, 8, GREY);
  disc(grid, 16, 27, 4, 3, PEACH);
  disc(grid, 26, 28, 4, 4, WHITE);
  disc(grid, 22, 22, 7, 3, SADDLE);
  drawHead(grid, 0, 2);
  disc(grid, 18, 33, 3, 2, PAW);
  disc(grid, 26, 33, 3, 2, PAW);
}

function drawSleep(grid: Grid, breath: number) {
  const y = breath;
  disc(grid, 24, 26 + y, 14, 8, GREY);
  disc(grid, 16, 27 + y, 5, 4, PEACH);
  disc(grid, 30, 28 + y, 4, 3, WHITE);
  disc(grid, 22, 22 + y, 8, 3, SADDLE);
  disc(grid, 32, 20 + y, 6, 5, GREY);
  ear(grid, 28, 12 + y, false);
  ear(grid, 36, 12 + y, true);
  set(grid, 30, 20 + y, INK);
  set(grid, 31, 20 + y, INK);
  set(grid, 34, 20 + y, INK);
  set(grid, 35, 20 + y, INK);
  set(grid, 32, 23 + y, NOSE);
  set(grid, 33, 23 + y, NOSE);
  disc(grid, 10, 24 + y, 3, 3, GREY);
  disc(grid, 8, 20 + y, 2, 2, PEACH);
}

function ear(grid: Grid, cx: number, top: number, front: boolean) {
  for (let row = 0; row < 8; row += 1) {
    const half = Math.max(0, 3 - Math.floor(row / 2));
    for (let x = cx - half; x <= cx + half; x += 1) {
      set(grid, x, top + row, GREY);
    }
  }
  if (front) {
    for (let row = 2; row < 7; row += 1) {
      set(grid, cx, top + row, EAR);
      set(grid, cx + 1, top + row, EAR);
    }
  }
}

function eye(grid: Grid, x: number, y: number) {
  set(grid, x, y, EYE);
  set(grid, x + 1, y, EYE);
  set(grid, x, y + 1, EYE);
  set(grid, x + 1, y + 1, PUPIL);
}

function leg(grid: Grid, x: number, y: number, length: number, back: boolean) {
  const tone = back ? SADDLE : GREY;
  for (let step = 0; step < length; step += 1) {
    set(grid, x, y + step, tone);
    set(grid, x + 1, y + step, tone);
  }
  for (let paw = 0; paw < 3; paw += 1) {
    set(grid, x - 1 + paw, y + length, PAW);
    set(grid, x - 1 + paw, y + length + 1, PAW);
  }
}

function disc(grid: Grid, cx: number, cy: number, rx: number, ry: number, color: string) {
  for (let y = -ry; y <= ry; y += 1) {
    for (let x = -rx; x <= rx; x += 1) {
      if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) {
        set(grid, cx + x, cy + y, color);
      }
    }
  }
}

function set(grid: Grid, x: number, y: number, color: string) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (iy < 0 || ix < 0 || iy >= NATIVE_H || ix >= NATIVE_W) return;
  const row = grid[iy];
  if (!row) return;
  row[ix] = color;
}

function blank(): Grid {
  return Array.from({ length: NATIVE_H }, () => Array.from({ length: NATIVE_W }, () => "."));
}

function outline(grid: Grid): Grid {
  const copy = grid.map((row) => row.slice());
  for (let y = 0; y < NATIVE_H; y += 1) {
    for (let x = 0; x < NATIVE_W; x += 1) {
      if ((copy[y]?.[x] ?? ".") === ".") continue;
      for (const [nx, ny] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const tx = x + nx;
        const ty = y + ny;
        if (ty < 0 || tx < 0 || ty >= NATIVE_H || tx >= NATIVE_W) continue;
        if ((copy[ty]?.[tx] ?? ".") === "." && grid[ty]) {
          grid[ty]![tx] = INK;
        }
      }
    }
  }
  return grid;
}

function blit(
  context: CanvasRenderingContext2D,
  grid: Grid,
  originX: number,
  originY: number,
  scale: number,
  dir: 1 | -1,
) {
  context.save();
  context.imageSmoothingEnabled = false;
  if (dir < 0) {
    context.translate(originX + NATIVE_W * scale, originY);
    context.scale(-1, 1);
  } else {
    context.translate(originX, originY);
  }
  for (let y = 0; y < NATIVE_H; y += 1) {
    for (let x = 0; x < NATIVE_W; x += 1) {
      const color = PALETTE[grid[y]?.[x] ?? "."];
      if (!color) continue;
      context.fillStyle = color;
      context.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  context.restore();
}

function drawYarn(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  color: "red" | "green",
) {
  const fill = color === "red" ? "#d7263d" : "#1f6b3a";
  const band = color === "red" ? "#f2c14e" : "#f7fbff";
  context.fillStyle = fill;
  context.fillRect(x, y, scale * 5, scale * 5);
  context.fillStyle = band;
  context.fillRect(x + scale, y + scale, scale * 3, scale);
  context.fillRect(x, y + scale * 3, scale * 5, scale);
}

function drawZed(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  alpha: number,
) {
  context.save();
  context.globalAlpha = Math.max(0, alpha);
  context.fillStyle = "#1f6b3a";
  context.fillRect(x, y, scale * 5, scale);
  context.fillRect(x + scale * 3, y + scale, scale, scale);
  context.fillRect(x + scale * 2, y + scale * 2, scale, scale);
  context.fillRect(x + scale, y + scale * 3, scale, scale);
  context.fillRect(x, y + scale * 4, scale * 5, scale);
  context.restore();
}
