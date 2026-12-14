"use client";

import { useEffect, useRef } from "react";

type Flake = {
  x: number;
  y: number;
  size: number;
  speed: number;
  drift: number;
  tick: number;
  stride: number;
  alpha: number;
};

const MAX_FLAKES = 140;

export function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let flakes: Flake[] = [];
    let frame = 0;
    let stopped = false;

    const resize = () => {
      const ratio = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.floor(window.innerWidth * ratio);
      canvas.height = Math.floor(window.innerHeight * ratio);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const area = window.innerWidth * window.innerHeight;
      const count = Math.min(MAX_FLAKES, Math.max(48, Math.floor(area / 11000)));
      flakes = Array.from({ length: count }, (_, index) =>
        makeFlake(window.innerWidth, window.innerHeight, index % 3, true),
      );
      if (motion.matches || document.hidden) paint(false);
    };

    const paint = (animate: boolean) => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      context.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        if (animate) {
          flake.y += flake.speed;
          flake.tick += 1;
          if (flake.tick % flake.stride === 0) flake.x += flake.drift;
          if (flake.y > height + 6) {
            flake.y = -6;
            flake.x = Math.random() * width;
          }
          if (flake.x > width + 6) flake.x = -6;
          if (flake.x < -6) flake.x = width + 6;
        }
        context.globalAlpha = flake.alpha;
        context.fillStyle = "#f7fbff";
        context.fillRect(Math.round(flake.x), Math.round(flake.y), flake.size, flake.size);
      }
      context.globalAlpha = 1;
    };

    const draw = () => {
      if (stopped || document.hidden) return;
      const reduce = motion.matches;
      paint(!reduce);
      if (!reduce) frame = requestAnimationFrame(draw);
    };

    const onVisibility = () => {
      if (!document.hidden && !motion.matches) {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(draw);
      }
    };

    const onMotion = () => {
      cancelAnimationFrame(frame);
      if (!motion.matches && !document.hidden) {
        frame = requestAnimationFrame(draw);
      } else {
        paint(false);
      }
    };

    resize();
    draw();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    motion.addEventListener("change", onMotion);
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", onMotion);
    };
  }, []);

  return <canvas ref={ref} className="snow" aria-hidden="true" />;
}

function makeFlake(width: number, height: number, layer: number, anywhere: boolean): Flake {
  const depth = layer % 3;
  const speed = depth === 0 ? 0.28 : depth === 1 ? 0.62 : 1.15;
  const size = depth === 0 ? 2 : depth === 1 ? 2 : 3;
  const alpha = depth === 0 ? 0.4 : depth === 1 ? 0.72 : 1;
  return {
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : -6,
    size,
    speed,
    drift: Math.random() > 0.5 ? 1 : -1,
    tick: Math.floor(Math.random() * 8),
    stride: depth === 2 ? 4 : depth === 1 ? 6 : 9,
    alpha,
  };
}
