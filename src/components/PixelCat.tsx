"use client";

import { useEffect, useRef } from "react";

const WIDTH = 26;
const HEIGHT = 18;

const PALETTE: Record<string, string> = {
  o: "#2c333c",
  g: "#7d8590",
  d: "#626b76",
  c: "#e8b48a",
  w: "#f7fbff",
  f: "#d7e6f5",
  n: "#e7a0b4",
  e: "#e2c15a",
  p: "#2a3038",
};

type Mode = "walk" | "play" | "sleep" | "sit";

const TORSO = [
  "..............o...........",
  ".............ogg..........",
  "............ogggg.........",
  "...........ogeeego........",
  "...........ogwppwo........",
  "............ownnwo........",
  ".........ooogwwwwg........",
  ".......ooggggggggg........",
  "..oo..oggggggggggg........",
  ".occ..occcgggwwggg........",
  ".occ..occcgggwwggg........",
  "..ogooogggggggggg.........",
  "...oooooggggggo...........",
  "....o..ogggggo............",
];

const WALK_LEGS = [
  ["......offf....offf......", "......offf....offf......", "......offf....offf......", ".......oo......oo......."],
  [".......offf.offf........", ".......offf.offf........", ".......offf.offf........", "........oo...oo........."],
  ["....offf........offf....", "....offf........offf....", "....offf........offf....", ".....oo..........oo....."],
  [".........offf.offf......", ".........offf.offf......", ".........offf.offf......", "..........oo...oo......."],
];

const SIT = [
  [
    "..............o...........",
    ".............ogg..........",
    "............ogggg.........",
    "...........ogeeego........",
    "...........ogwppwo........",
    "............ownnwo........",
    "....oo...ooogwwwwg........",
    "...ogg.ooggggggggg........",
    "..occg.occcgggwwgg........",
    "..occg.occcgggwwgg........",
    "...oggogggggggggg.........",
    "....oggggggggggo..........",
    ".....owwwwwwww............",
    "......oooooooo............",
    "..........................",
    "..........................",
    "..........................",
    "..........................",
  ],
  [
    "..............o...........",
    ".............ogg..........",
    "............ogggg.........",
    "...........ogeeego........",
    "...........ogwppwo........",
    "............ownnwo........",
    ".........ooogwwwwg........",
    "..oo..oogggggggggg........",
    ".occ.oocccgggwwggg........",
    ".ocg.oocccgggwwggg........",
    "..ogooogggggggggg.........",
    "...o.ogggggggggo..........",
    ".....owwwwwwww............",
    "......oooooooo............",
    "..........................",
    "..........................",
    "..........................",
    "..........................",
  ],
];

const SLEEP = [
  "..........................",
  "..........................",
  ".........oooooo...........",
  "........oggggggo..........",
  ".......ogwwwwggo..........",
  "......ogwooowggo..........",
  ".....oooggggggggo.........",
  "....occcggggggccc.........",
  "...occccggggggcccco.......",
  "...oggggggggggggggo.......",
  "....oggggggggggggo........",
  ".....oooooooooooo.........",
  "..........................",
  "..........................",
  "..........................",
  "..........................",
  "..........................",
  "..........................",
];

const PLAY = [
  "..............o...........",
  ".............ogg..........",
  "............ogggg.........",
  "...........ogeeego........",
  "...........ogwppwo........",
  "............ownnwo.oo.....",
  ".........ooogwwwwgoww.....",
  ".......oogggggggggoww.....",
  "..oo..ogggggggggggg.......",
  ".occ..occcgggwwggg........",
  ".occ..occcgggwwggg........",
  "..ogooogggggggggg.........",
  "...o.o.oggggggo...........",
  "....o...owwoww............",
  "........oww.oww...........",
  "........oo...oo...........",
  "..........................",
  "..........................",
];

function pad(rows: readonly string[]): string[] {
  return rows.map((line) => line.padEnd(WIDTH, ".").slice(0, WIDTH));
}

const WALK = WALK_LEGS.map((legs) => pad([...TORSO, ...legs]));
const SIT_FRAMES = SIT.map((frame) => pad(frame));
const SLEEP_FRAME = pad(SLEEP);
const PLAY_FRAME = pad(PLAY);

export function PixelCat() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let stopped = false;
    let last = performance.now();
    let mode: Mode = "walk";
    let modeStarted = last;
    let modeDuration = 3000;
    let x = 96;
    let dir: 1 | -1 = 1;
    const yarn: "red" | "green" = Math.random() > 0.5 ? "red" : "green";
    const tour: Mode[] = ["walk", "play", "sleep", "sit"];
    let tourIndex = 0;
    let introduced = false;

    const setMode = (next: Mode, now: number) => {
      mode = next;
      modeStarted = now;
      modeDuration = durationFor(next);
      canvas.dataset.catState = next;
    };

    const resize = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const width = window.innerWidth;
      const height = canvas.clientHeight || 96;
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const draw = (now: number) => {
      const width = window.innerWidth;
      const height = canvas.clientHeight || 96;
      const scale = width < 900 ? 3 : 5;
      const spriteW = WIDTH * scale;
      const spriteH = HEIGHT * scale;
      context.clearRect(0, 0, width, height);
      const reduce = motion.matches;
      const pose = reduce ? "sleep" : mode;
      const feet = height - 8;
      const top = feet - spriteH;
      const frameIndex = Math.floor(now / 160) % 4;
      const phase = reduce ? 1 : Math.min(1, (now - modeStarted) / modeDuration);

      if (pose === "play") {
        const roll = phase < 0.35 ? 0 : Math.min(1, (phase - 0.35) / 0.45);
        const ballX = x + dir * (spriteW * 0.75 + roll * 36);
        const ballY = top + spriteH - 10 * scale;
        drawYarn(context, ballX, ballY, scale, yarn);
      }

      drawSprite(context, spriteFor(pose, frameIndex, now), x, top, scale, dir);

      if (pose === "sleep" && !reduce) {
        const rise = ((now - modeStarted) % 1400) / 1400;
        drawZed(context, x + spriteW * 0.55, top - 4 - rise * 18, scale, 1 - rise);
        drawZed(context, x + spriteW * 0.75, top - 14 - rise * 16, Math.max(1, scale - 1), Math.max(0, 0.7 - rise));
      }
    };

    const tick = (now: number) => {
      if (stopped) return;
      if (document.hidden) return;
      const dt = Math.min(32, now - last);
      last = now;
      if (motion.matches) {
        draw(now);
        return;
      }
      if (!introduced) {
        introduced = true;
        setMode("walk", now);
      }
      const width = window.innerWidth;
      const scale = width < 900 ? 3 : 5;
      const spriteW = WIDTH * scale;
      if (mode === "walk") {
        x += dir * 0.055 * dt;
        if (x < 4) {
          x = 4;
          dir = 1;
        }
        if (x > width - spriteW - 4) {
          x = width - spriteW - 4;
          dir = -1;
        }
      }
      if (now - modeStarted > modeDuration) {
        tourIndex += 1;
        const scripted = tour[tourIndex];
        setMode(scripted ?? nextMode(mode), now);
      }
      draw(now);
      frame = requestAnimationFrame(tick);
    };

    const start = () => {
      cancelAnimationFrame(frame);
      last = performance.now();
      if (motion.matches) {
        canvas.dataset.catState = "sleep";
        resize();
        draw(last);
        return;
      }
      frame = requestAnimationFrame(tick);
    };

    resize();
    start();
    const onResize = () => {
      resize();
      if (motion.matches) draw(performance.now());
    };
    const onVisibility = () => {
      if (!document.hidden) start();
    };
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    motion.addEventListener("change", start);
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", start);
    };
  }, []);

  return <canvas ref={ref} className="pixel-cat" data-cat-state="walk" aria-hidden="true" />;
}

function durationFor(mode: Mode): number {
  if (mode === "walk") return 3000;
  if (mode === "play") return 2800;
  if (mode === "sleep") return 3600;
  return 2200;
}

const MODES = ["walk", "play", "sleep", "sit"] as const;

function nextMode(current: Mode): Mode {
  const options = MODES.filter((item) => item !== current);
  return options[Math.floor(Math.random() * options.length)] ?? "walk";
}

function spriteFor(mode: Mode, frameIndex: number, now: number): string[] {
  if (mode === "sleep") return SLEEP_FRAME;
  if (mode === "play") return PLAY_FRAME;
  if (mode === "sit") return SIT_FRAMES[Math.floor(now / 280) % SIT_FRAMES.length] ?? SIT_FRAMES[0]!;
  return WALK[frameIndex] ?? WALK[0]!;
}

function drawSprite(
  context: CanvasRenderingContext2D,
  rows: readonly string[],
  originX: number,
  originY: number,
  scale: number,
  dir: 1 | -1,
) {
  const pixelW = WIDTH * scale;
  context.save();
  context.imageSmoothingEnabled = false;
  if (dir < 0) {
    context.translate(originX + pixelW, originY);
    context.scale(-1, 1);
  } else {
    context.translate(originX, originY);
  }
  rows.forEach((line, y) => {
    for (let x = 0; x < line.length; x += 1) {
      const color = PALETTE[line[x] ?? "."];
      if (!color) continue;
      context.fillStyle = color;
      context.fillRect(x * scale, y * scale, scale, scale);
    }
  });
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
  context.fillRect(x, y, scale * 4, scale * 4);
  context.fillStyle = band;
  context.fillRect(x + scale, y, scale * 2, scale);
  context.fillRect(x, y + scale * 2, scale * 4, scale);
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
  context.fillRect(x, y, scale * 4, scale);
  context.fillRect(x + scale * 2, y + scale, scale, scale);
  context.fillRect(x + scale, y + scale * 2, scale, scale);
  context.fillRect(x, y + scale * 3, scale * 4, scale);
  context.restore();
}
