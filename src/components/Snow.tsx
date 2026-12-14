"use client";

import { useEffect, useRef } from "react";

type Flake = {
  x: number;
  y: number;
  size: number;
  speed: number;
  dir: number;
  tick: number;
};

export function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let flakes: Flake[] = [];
    let frame = 0;
    let stopped = false;

    const resize = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(window.innerWidth * ratio);
      canvas.height = Math.floor(window.innerHeight * ratio);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.max(28, Math.floor((window.innerWidth * window.innerHeight) / 14000));
      flakes = Array.from({ length: count }, () => makeFlake(window.innerWidth, window.innerHeight, true));
    };

    const draw = () => {
      if (stopped || document.hidden) return;
      const width = window.innerWidth;
      const height = window.innerHeight;
      context.clearRect(0, 0, width, height);
      context.fillStyle = "#f7fbff";
      for (const flake of flakes) {
        if (!reduce) {
          flake.y += flake.speed;
          flake.tick += 1;
          if (flake.tick % 5 === 0) flake.x += flake.dir;
          if (flake.y > height + 4) {
            flake.y = -4;
            flake.x = Math.random() * width;
          }
          if (flake.x > width + 4) flake.x = -4;
          if (flake.x < -4) flake.x = width + 4;
        }
        context.fillRect(Math.round(flake.x), Math.round(flake.y), flake.size, flake.size);
      }
      if (!reduce) frame = requestAnimationFrame(draw);
    };

    const onVisibility = () => {
      if (!document.hidden && !reduce) {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(draw);
      }
    };

    resize();
    draw();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <canvas ref={ref} className="snow" aria-hidden="true" />;
}

function makeFlake(width: number, height: number, anywhere: boolean): Flake {
  return {
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : -4,
    size: Math.random() > 0.82 ? 3 : 2,
    speed: 0.45 + Math.random() * 0.85,
    dir: Math.random() > 0.5 ? 1 : -1,
    tick: 0,
  };
}
