"use client";

import { useEffect, useRef } from "react";

const COLORS = ["#9d1024", "#d7263d", "#7a0d18", "#e85d4c", "#5c0a14"];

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
    const duration = reduce ? 0 : 720;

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
      paint(context, width, height, seed, progress);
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
) {
  const random = mulberry32(seed);
  const lines = [
    { x0: width * 0.16, y0: height * 0.18, x1: width * 0.84, y1: height * 0.84 },
    { x0: width * 0.82, y0: height * 0.16, x1: width * 0.18, y1: height * 0.82 },
  ];
  const dots: { x: number; y: number; size: number; color: string }[] = [];
  for (const line of lines) {
    for (let step = 0; step <= 1; step += 0.04) {
      const x = line.x0 + (line.x1 - line.x0) * step;
      const y = line.y0 + (line.y1 - line.y0) * step;
      const spray = 3 + Math.floor(random() * 4);
      for (let dot = 0; dot < spray; dot += 1) {
        const angle = random() * Math.PI * 2;
        const distance = random() ** 0.55 * (2 + random() * 8);
        dots.push({
          x: x + Math.cos(angle) * distance,
          y: y + Math.sin(angle) * distance,
          size: random() > 0.8 ? 3 : 2,
          color: COLORS[Math.floor(random() * COLORS.length)] ?? COLORS[0],
        });
      }
    }
  }

  const drips = Array.from({ length: 6 }, () => ({
    x: width * (0.28 + random() * 0.46),
    y: height * (0.42 + random() * 0.28),
    length: 8 + random() * 24,
    color: COLORS[Math.floor(random() * COLORS.length)] ?? COLORS[0],
  }));

  const bursts = Array.from({ length: 16 }, () => {
    const angle = random() * Math.PI * 2;
    const distance = 8 + random() * Math.min(width, height) * 0.32;
    return {
      x: width / 2 + Math.cos(angle) * distance,
      y: height / 2 + Math.sin(angle) * distance,
      color: random() > 0.72 ? "#f2c14e" : (COLORS[Math.floor(random() * COLORS.length)] ?? COLORS[0]),
    };
  });

  const visible = Math.floor(dots.length * Math.min(1, progress / 0.62));
  for (let index = 0; index < visible; index += 1) {
    const dot = dots[index];
    if (!dot) continue;
    context.fillStyle = dot.color;
    context.fillRect(Math.round(dot.x), Math.round(dot.y), dot.size, dot.size);
  }

  const dripProgress = Math.max(0, (progress - 0.22) / 0.78);
  for (const drip of drips) {
    const length = drip.length * dripProgress;
    context.fillStyle = drip.color;
    for (let y = 0; y < length; y += 2) {
      context.fillRect(Math.round(drip.x), Math.round(drip.y + y), 2, 2);
    }
  }

  if (progress > 0.12) {
    const burst = Math.min(1, (progress - 0.12) / 0.55);
    for (const speck of bursts) {
      const x = width / 2 + (speck.x - width / 2) * burst;
      const y = height / 2 + (speck.y - height / 2) * burst;
      context.globalAlpha = 1 - burst * 0.25;
      context.fillStyle = speck.color;
      context.fillRect(Math.round(x), Math.round(y), 3, 3);
    }
    context.globalAlpha = 1;
  }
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
