"use client";

import { useEffect, useRef } from "react";
import {
  CAT_PALETTE,
  PLAY,
  SIT,
  SLEEP,
  SPRITE_H,
  SPRITE_W,
  WALK,
} from "./cat-sprites";

type Mode = "walk" | "play" | "sleep" | "sit";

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
    let x = 80;
    let dir: 1 | -1 = 1;
    let stepCarry = 0;
    const yarn: "red" | "green" = Math.random() > 0.5 ? "red" : "green";
    const tour: Mode[] = ["walk", "play", "sleep", "sit"];
    let tourIndex = 0;

    const setMode = (next: Mode, now: number) => {
      mode = next;
      modeStarted = now;
      canvas.dataset.catState = next;
    };

    const resize = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === 0 || height === 0) return;
      canvas.width = width;
      canvas.height = height;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.imageSmoothingEnabled = false;
    };

    const draw = (now: number) => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === 0 || height === 0) return;
      const scale = width < 900 ? 3 : 4;
      const spriteW = SPRITE_W * scale;
      const spriteH = SPRITE_H * scale;
      context.clearRect(0, 0, width, height);
      const reduce = motion.matches;
      const pose: Mode = reduce ? "sleep" : mode;
      const phase = reduce ? 0 : Math.min(1, (now - modeStarted) / durationFor(mode));
      const rows = frameFor(pose, now, phase);
      const breath = pose === "sleep" && !reduce && Math.floor(now / 1000) % 2 === 0 ? scale : 0;
      const top = height - 2 - spriteH - breath;
      const originX = Math.round(x);
      if (pose === "play") {
        const roll = phase < 0.55 ? 0 : Math.min(1, (phase - 0.55) / 0.4);
        drawYarn(
          context,
          originX + dir * (spriteW + 2 * scale + Math.round(roll * 28)),
          top + spriteH - 6 * scale,
          scale,
          yarn,
          dir,
        );
      }
      blit(context, rows, originX, top, scale, dir);
      if (pose === "sleep" && !reduce) {
        const rise = ((now - modeStarted) % 2000) / 2000;
        drawZed(context, originX + spriteW - 8, top - Math.round(rise * 28), scale, 1 - rise);
        drawZed(context, originX + spriteW + 10, top - 12 - Math.round(rise * 22), scale, Math.max(0, 0.8 - rise));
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
      const scale = canvas.clientWidth < 900 ? 3 : 4;
      const spriteW = SPRITE_W * scale;
      if (mode === "walk") {
        stepCarry += dt;
        while (stepCarry >= 28) {
          stepCarry -= 28;
          x += dir;
        }
        if (x < 4) {
          x = 4;
          dir = 1;
        }
        if (x > canvas.clientWidth - spriteW - 4) {
          x = canvas.clientWidth - spriteW - 4;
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

function frameFor(mode: Mode, now: number, phase: number): readonly string[] {
  if (mode === "sleep") return SLEEP;
  if (mode === "sit") return SIT[Math.floor(now / 280) % SIT.length] ?? SIT[0]!;
  if (mode === "play") {
    const index = Math.min(PLAY.length - 1, Math.floor(phase * PLAY.length));
    return PLAY[index] ?? PLAY[0]!;
  }
  return WALK[Math.floor(now / 140) % WALK.length] ?? WALK[0]!;
}

function blit(
  context: CanvasRenderingContext2D,
  rows: readonly string[],
  originX: number,
  originY: number,
  scale: number,
  dir: 1 | -1,
) {
  const pixelW = SPRITE_W * scale;
  const x = Math.round(originX);
  const y = Math.round(originY);
  context.save();
  context.imageSmoothingEnabled = false;
  if (dir < 0) {
    context.translate(x + pixelW, y);
    context.scale(-1, 1);
  } else {
    context.translate(x, y);
  }
  for (let row = 0; row < rows.length; row += 1) {
    const line = rows[row] ?? "";
    for (let col = 0; col < line.length; col += 1) {
      const color = CAT_PALETTE[line[col] ?? "."];
      if (!color) continue;
      context.fillStyle = color;
      context.fillRect(col * scale, row * scale, scale, scale);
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
  dir: 1 | -1,
) {
  const fill = color === "red" ? "#d7263d" : "#1f6b3a";
  const strand = color === "red" ? "#8e1a2b" : "#0e3d22";
  const left = Math.round(x);
  const top = Math.round(y);
  const mask = ["011110", "111111", "111111", "111111", "111111", "011110"];
  const dark = ["000000", "001000", "010010", "001010", "000100", "000000"];
  for (let row = 0; row < 6; row += 1) {
    for (let col = 0; col < 6; col += 1) {
      if (mask[row]?.[col] !== "1") continue;
      context.fillStyle = dark[row]?.[col] === "1" ? strand : fill;
      context.fillRect(left + col * scale, top + row * scale, scale, scale);
    }
  }
  const thread = dir > 0 ? [6, 7, 7] : [-1, -2, -2];
  const threadY = [2, 3, 4];
  context.fillStyle = strand;
  for (let index = 0; index < thread.length; index += 1) {
    context.fillRect(left + thread[index]! * scale, top + threadY[index]! * scale, scale, scale);
  }
}

function drawZed(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  alpha: number,
) {
  if (y < 0) return;
  context.save();
  context.globalAlpha = Math.max(0, Math.min(1, alpha));
  context.fillStyle = "#1f6b3a";
  const left = Math.round(x);
  const top = Math.round(y);
  context.fillRect(left, top, scale * 4, scale);
  context.fillRect(left + scale * 2, top + scale, scale, scale);
  context.fillRect(left + scale, top + scale * 2, scale, scale);
  context.fillRect(left, top + scale * 3, scale * 4, scale);
  context.restore();
}
