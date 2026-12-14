"use client";

import { useEffect, useRef } from "react";

const GOLD = "#f2c14e";
const HIGHLIGHT = "#ffe9a8";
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
    { x0: width * 0.22, y0: height * 0.22, x1: width * 0.78, y1: height * 0.78 },
    { x0: width * 0.78, y0: height * 0.22, x1: width * 0.22, y1: height * 0.78 },
  ];
  const dots: { x: number; y: number; size: number; color: string }[] = [];
  for (const line of lines) {
    for (let step = 0; step <= 1; step += 0.07) {
      const x = line.x0 + (line.x1 - line.x0) * step;
      const y = line.y0 + (line.y1 - line.y0) * step;
      const jitter = () => (random() - 0.5) * 2.2;
      dots.push({
        x: x + jitter(),
        y: y + jitter(),
        size: 2,
        color: OUTLINE,
      });
      dots.push({
        x: x + 1 + jitter() * 0.4,
        y: y + 1,
        size: 2,
        color: random() > 0.72 ? HIGHLIGHT : GOLD,
      });
    }
  }

  const sparkles = Array.from({ length: 8 }, (_, index) => {
    const angle = (Math.PI * 2 * index) / 8 + random() * 0.4;
    const distance = Math.min(width, height) * (0.28 + random() * 0.18);
    return {
      x: width / 2 + Math.cos(angle) * distance,
      y: height / 2 + Math.sin(angle) * distance,
      color: SPARKLE[index % SPARKLE.length] ?? HIGHLIGHT,
    };
  });

  const visible = Math.floor(dots.length * Math.min(1, progress / 0.55));
  for (let index = 0; index < visible; index += 1) {
    const dot = dots[index];
    if (!dot) continue;
    context.fillStyle = dot.color;
    context.fillRect(Math.round(dot.x), Math.round(dot.y), dot.size, dot.size);
  }

  if (!reduce && progress > 0.08 && progress < 0.96) {
    const burst = Math.min(1, (progress - 0.08) / 0.7);
    const twinkle = Math.sin(burst * Math.PI);
    context.globalAlpha = twinkle;
    for (const spark of sparkles) {
      const x = width / 2 + (spark.x - width / 2) * burst;
      const y = height / 2 + (spark.y - height / 2) * burst;
      drawStar(context, Math.round(x), Math.round(y), spark.color);
    }
    context.globalAlpha = 1;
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
