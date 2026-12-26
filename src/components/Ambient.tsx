"use client";

import { useEffect, useRef } from "react";
import { isThemeId, type ThemeId } from "@/lib/theme";

type Particle = {
  x: number;
  y: number;
  size: number;
  speed: number;
  drift: number;
  tick: number;
  stride: number;
  alpha: number;
  color: string;
  kind: number;
  phase: number;
};

const MAX_PARTICLES = 140;

export function Ambient() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let particles: Particle[] = [];
    let frame = 0;
    let stopped = false;
    let theme = readTheme();

    const resize = () => {
      const ratio = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.floor(window.innerWidth * ratio);
      canvas.height = Math.floor(window.innerHeight * ratio);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      theme = readTheme();
      particles = makeParticles(theme, window.innerWidth, window.innerHeight);
      if (motion.matches || document.hidden) paint(false);
    };

    const paint = (animate: boolean) => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      context.clearRect(0, 0, width, height);
      for (const particle of particles) {
        if (animate) step(particle, theme, width, height);
        drawParticle(context, particle, theme);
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

    const onTheme = () => {
      const next = readTheme();
      if (next === theme) return;
      theme = next;
      particles = makeParticles(theme, window.innerWidth, window.innerHeight);
      paint(!motion.matches && !document.hidden);
    };

    const observer = new MutationObserver(onTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    resize();
    draw();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    motion.addEventListener("change", onMotion);
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", onMotion);
    };
  }, []);

  return <canvas ref={ref} className="snow ambient" aria-hidden="true" />;
}

function readTheme(): ThemeId {
  const value = document.documentElement.getAttribute("data-theme");
  return isThemeId(value) ? value : "christmas";
}

function makeParticles(theme: ThemeId, width: number, height: number): Particle[] {
  const area = width * height;
  const count = Math.min(MAX_PARTICLES, Math.max(36, Math.floor(area / 12000)));
  return Array.from({ length: count }, (_, index) =>
    makeParticle(theme, width, height, index, true),
  );
}

function makeParticle(
  theme: ThemeId,
  width: number,
  height: number,
  index: number,
  anywhere: boolean,
): Particle {
  const layer = index % 3;
  const palette = colorsFor(theme);
  const color = palette[index % palette.length] ?? palette[0] ?? "#f7fbff";
  const base: Particle = {
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : -8,
    size: layer === 2 ? 3 : 2,
    speed: layer === 0 ? 0.28 : layer === 1 ? 0.62 : 1.1,
    drift: Math.random() > 0.5 ? 1 : -1,
    tick: Math.floor(Math.random() * 8),
    stride: layer === 2 ? 4 : layer === 1 ? 6 : 9,
    alpha: layer === 0 ? 0.4 : layer === 1 ? 0.72 : 1,
    color,
    kind: index % 4,
    phase: Math.random() * Math.PI * 2,
  };

  if (theme === "summer") {
    base.speed = 0.12 + layer * 0.08;
    base.alpha = 0.35 + layer * 0.2;
    base.y = anywhere ? Math.random() * height : Math.random() * height;
  }
  if (theme === "valentines" || theme === "spring") {
    base.speed = 0.22 + layer * 0.18;
  }
  if (theme === "new-year") {
    base.speed = 0.4 + layer * 0.35;
  }
  if (theme === "halloween" && base.kind === 0) {
    base.size = 4;
    base.speed = 0.35 + layer * 0.2;
    base.y = anywhere ? 40 + Math.random() * (height * 0.45) : 40;
  }
  return base;
}

function colorsFor(theme: ThemeId): readonly string[] {
  switch (theme) {
    case "winter":
    case "christmas":
      return ["#f7fbff", "#d7e6f5", "#ffffff"];
    case "spring":
      return ["#f4b8c8", "#ffd0dc", "#fff4f7", "#e89aaf"];
    case "summer":
      return ["#ffe27a", "#fff3bf", "#f2c14e", "#d4f58a"];
    case "fall":
      return ["#d7263d", "#e07a2f", "#c98412", "#8e1224", "#f2c14e"];
    case "new-year":
      return ["#f2c14e", "#f7fbff", "#d7263d", "#3d7edb", "#ffe9a8"];
    case "valentines":
      return ["#d7263d", "#f4b8c8", "#8e1224", "#fff4f0"];
    case "halloween":
      return ["#1b1420", "#e07a2f", "#f2c14e", "#5a2d82"];
  }
}

function step(particle: Particle, theme: ThemeId, width: number, height: number) {
  particle.tick += 1;
  particle.phase += 0.04;
  if (theme === "summer") {
    particle.x += Math.sin(particle.phase) * 0.35;
    particle.y += Math.cos(particle.phase * 0.7) * 0.25;
    particle.alpha = 0.25 + (Math.sin(particle.phase * 2) + 1) * 0.35;
  } else if (theme === "halloween" && particle.kind === 0) {
    particle.x += particle.drift * 0.8;
    particle.y += Math.sin(particle.phase) * 0.4;
  } else if (theme === "new-year") {
    particle.y += particle.speed;
    if (particle.tick % particle.stride === 0) particle.x += particle.drift;
  } else {
    particle.y += particle.speed;
    if (particle.tick % particle.stride === 0) particle.x += particle.drift;
  }

  if (particle.y > height + 8) {
    particle.y = theme === "summer" ? Math.random() * height : -8;
    particle.x = Math.random() * width;
  }
  if (particle.y < -10) particle.y = height + 8;
  if (particle.x > width + 8) particle.x = -8;
  if (particle.x < -8) particle.x = width + 8;
}

function drawParticle(
  context: CanvasRenderingContext2D,
  particle: Particle,
  theme: ThemeId,
) {
  const x = Math.round(particle.x);
  const y = Math.round(particle.y);
  context.globalAlpha = particle.alpha;
  context.fillStyle = particle.color;

  if (theme === "valentines") {
    drawHeart(context, x, y, particle.color);
    return;
  }
  if (theme === "halloween" && particle.kind === 0) {
    drawBat(context, x, y);
    return;
  }
  if (theme === "spring") {
    context.fillRect(x, y, particle.size + 1, particle.size);
    context.fillRect(x + 1, y - 1, particle.size, particle.size);
    return;
  }
  if (theme === "fall") {
    context.fillRect(x, y, particle.size + 2, particle.size);
    context.fillRect(x + 1, y + particle.size, particle.size, 1);
    return;
  }
  if (theme === "new-year" && particle.kind === 0) {
    context.fillRect(x, y, 2, 2);
    context.fillRect(x - 2, y, 2, 2);
    context.fillRect(x + 2, y, 2, 2);
    context.fillRect(x, y - 2, 2, 2);
    context.fillRect(x, y + 2, 2, 2);
    return;
  }
  context.fillRect(x, y, particle.size, particle.size);
}

function drawHeart(context: CanvasRenderingContext2D, x: number, y: number, color: string) {
  context.fillStyle = color;
  context.fillRect(x + 1, y, 2, 2);
  context.fillRect(x + 4, y, 2, 2);
  context.fillRect(x, y + 2, 7, 2);
  context.fillRect(x + 1, y + 4, 5, 2);
  context.fillRect(x + 2, y + 6, 3, 2);
}

function drawBat(context: CanvasRenderingContext2D, x: number, y: number) {
  context.fillStyle = "#1b1420";
  context.fillRect(x + 3, y + 2, 3, 3);
  context.fillRect(x, y + 1, 3, 2);
  context.fillRect(x + 6, y + 1, 3, 2);
  context.fillRect(x + 1, y + 3, 2, 2);
  context.fillRect(x + 6, y + 3, 2, 2);
}
