"use client";

import { useEffect, useRef } from "react";

const GOLD = "#f2c14e";
const HIGHLIGHT = "#ffe9a8";
const DARK_GOLD = "#b8862a";
const OUTLINE = "#1f6b3a";
const SPARKLE = ["#ffe9a8", "#f7fbff", "#f2c14e"] as const;

export function paintSeed(userId: string, position: number): number {
  let hash = 2166136261;
  const input = `${userId}:${position}`;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function SprayMark({
  seed,
  fading,
}: {
  seed: number;
  fading: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const parent = canvas?.parentElement;
    if (!canvas || !parent) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const started = performance.now();
    const duration = reduce ? 0 : 680;

    const draw = (now: number) => {
      const rect = parent.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      const context = canvas.getContext("2d");
      if (!context) return;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.imageSmoothingEnabled = false;
      const progress = duration === 0 ? 1 : Math.min(1, (now - started) / duration);
      paint(context, width, height, seed, progress, reduce);
      if (progress < 1) frame = requestAnimationFrame(draw);
    };

    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [seed]);

  return (
    <canvas
      ref={ref}
      className={fading ? "spray fading" : "spray"}
      aria-hidden="true"
    />
  );
}

function paint(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  seed: number,
  progress: number,
  reduce: boolean,
) {
  const random = mulberry32(seed);
  const lines = [
    { x0: width * 0.16, y0: height * 0.16, x1: width * 0.84, y1: height * 0.84 },
    { x0: width * 0.84, y0: height * 0.16, x1: width * 0.16, y1: height * 0.84 },
  ];
  const thickness = Math.max(7, Math.round(Math.min(width, height) * 0.1));
  for (const line of lines) {
    strokeSpray(context, line, thickness, random, progress);
  }

  const sparkles = Array.from({ length: 8 }, (_, index) => {
    const angle = (Math.PI * 2 * index) / 8 + random() * 0.35;
    const distance = Math.min(width, height) * (0.3 + random() * 0.16);
    return {
      x: width / 2 + Math.cos(angle) * distance,
      y: height / 2 + Math.sin(angle) * distance,
      color: SPARKLE[index % SPARKLE.length] ?? HIGHLIGHT,
    };
  });

  if (!reduce && progress > 0.08 && progress < 0.96) {
    const burst = Math.min(1, (progress - 0.08) / 0.7);
    context.globalAlpha = Math.sin(burst * Math.PI);
    for (const spark of sparkles) {
      const x = width / 2 + (spark.x - width / 2) * burst;
      const y = height / 2 + (spark.y - height / 2) * burst;
      drawStar(context, Math.round(x), Math.round(y), spark.color);
    }
    context.globalAlpha = 1;
  }
}

function strokeSpray(
  context: CanvasRenderingContext2D,
  line: { x0: number; y0: number; x1: number; y1: number },
  thickness: number,
  random: () => number,
  progress: number,
) {
  const dx = line.x1 - line.x0;
  const dy = line.y1 - line.y0;
  const length = Math.hypot(dx, dy) || 1;
  const nx = -dy / length;
  const ny = dx / length;
  const steps = Math.ceil(length);
  const reach = Math.min(1, progress / 0.72);
  for (let step = 0; step <= steps; step += 1) {
    const t = step / steps;
    if (t > reach) break;
    const x = line.x0 + dx * t;
    const y = line.y0 + dy * t;
    const rough = (random() - 0.5) * 1.6;
    for (let offset = -thickness / 2 - 1; offset <= thickness / 2 + 1; offset += 1) {
      const edge = Math.abs(offset) >= thickness / 2 - 0.5;
      if (edge && random() > 0.55) continue;
      const px = Math.round(x + nx * (offset + rough));
      const py = Math.round(y + ny * (offset + rough * 0.6));
      let color = GOLD;
      if (edge) color = random() > 0.45 ? OUTLINE : DARK_GOLD;
      else if (offset < -thickness * 0.22) color = HIGHLIGHT;
      else if (offset > thickness * 0.28) color = DARK_GOLD;
      context.fillStyle = color;
      context.fillRect(px, py, 2, 2);
    }
    if (random() > 0.62) {
      const side = (random() - 0.5) * thickness * 2.2;
      context.fillStyle = random() > 0.5 ? HIGHLIGHT : GOLD;
      context.fillRect(
        Math.round(x + nx * side),
        Math.round(y + ny * side),
        2,
        2,
      );
    }
  }
}

function drawStar(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
) {
  context.fillStyle = color;
  context.fillRect(x, y, 2, 2);
  context.fillRect(x - 2, y, 2, 2);
  context.fillRect(x + 2, y, 2, 2);
  context.fillRect(x, y - 2, 2, 2);
  context.fillRect(x, y + 2, 2, 2);
}

function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
