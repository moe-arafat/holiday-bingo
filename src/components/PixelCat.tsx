"use client";

import { useEffect, useRef } from "react";
import { CatOutfit, syncCatOutfit, type CatPose } from "./CatOutfit";

type Mode = CatPose;

const TOUR: Mode[] = ["walk", "play", "sleep", "sit"];
const STILLS: Mode[] = ["sleep", "sit"];
const WALK_FRAME = { w: 56, h: 48, n: 8 };
const PLAY_FRAME = { w: 48, h: 48, n: 8 };
const WALK_FRAME_MS = 100;
const WALK_SCALE = 2;
// Planted paws slide back 2 native pixels each walk frame.
const WALK_STRIDE_PX = 2;
const WALK_CONTACT = new Set([0, 4]);
const PLAY_BEATS = [340, 340, 130, 110, 130, 150, 130, 170];
const PLAY_LOOP = PLAY_BEATS.reduce((sum, beat) => sum + beat, 0);
const YARN_KICK = [0, 0, 2, 12, 26, 16, 28, 4];
const YARN_SPIN = [0, 0, -8, 18, 36, 20, 42, 6];

export function PixelCat() {
  const rootRef = useRef<HTMLDivElement>(null);
  const actorRef = useRef<HTMLDivElement>(null);
  const yarnRef = useRef<HTMLImageElement>(null);
  const z1Ref = useRef<HTMLSpanElement>(null);
  const z2Ref = useRef<HTMLSpanElement>(null);
  const outfitRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const actor = actorRef.current;
    const yarn = yarnRef.current;
    const z1 = z1Ref.current;
    const z2 = z2Ref.current;
    const outfit = outfitRef.current;
    if (!root || !actor || !yarn || !z1 || !z2 || !outfit) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let stopped = false;
    let last = performance.now();
    let mode: Mode = "walk";
    let modeStarted = last;
    let x = 80;
    let dir: 1 | -1 = 1;
    let tourIndex = 0;
    let walkMs = 0;
    let pendingMode: Mode | null = null;

    const sizeSheet = (pose: "walk" | "play", frame: { w: number; h: number; n: number }) => {
      const sheet = actor.querySelector<HTMLElement>(`[data-pose="${pose}"]`);
      if (!sheet) return;
      const scale = 2;
      sheet.style.width = `${frame.w * scale}px`;
      sheet.style.height = `${frame.h * scale}px`;
      sheet.style.backgroundSize = `${frame.w * frame.n * scale}px ${frame.h * scale}px`;
      sheet.style.setProperty("--sheet", `${frame.w * frame.n * scale}px`);
    };

    const applySizes = () => {
      const scale = WALK_SCALE;
      sizeSheet("walk", WALK_FRAME);
      sizeSheet("play", PLAY_FRAME);
      for (const img of root.querySelectorAll<HTMLImageElement>("img[data-pose], img.pixel-cat-yarn")) {
        if (!img.naturalWidth) continue;
        img.style.width = `${img.naturalWidth * scale}px`;
        img.style.height = `${img.naturalHeight * scale}px`;
      }
    };

    const poseBox = (pose: Mode) => actor.querySelector<HTMLElement>(`[data-pose="${pose}"]`);

    const setMode = (next: Mode, now: number) => {
      mode = next;
      modeStarted = now;
      pendingMode = null;
      if (next === "walk") walkMs = 0;
      root.dataset.catState = next;
    };

    const draw = (now: number) => {
      const reduce = motion.matches;
      const pose: Mode = reduce ? "sleep" : mode;
      if (root.dataset.catState !== pose) root.dataset.catState = pose;
      const box = poseBox(pose);
      const spriteW = box?.offsetWidth || 100;
      const spriteH = box?.offsetHeight || 90;
      const elapsed = now - modeStarted;
      let rot = 0;
      let scaleY = 1;
      if (!reduce && pose === "sleep") {
        const breath = (Math.sin((elapsed / 2500) * Math.PI * 2) + 1) / 2;
        scaleY = 1 + breath * 0.03;
      } else if (!reduce && pose === "sit") {
        rot = Math.sin(elapsed / 700) * 0.6;
        if (Math.sin(elapsed / 1400) > 0.92) rot = 2;
      }
      const face = dir > 0 ? -1 : 1;
      actor.style.transform = `translate3d(${Math.round(x)}px, 0, 0) scaleX(${face}) rotate(${rot}deg) scaleY(${scaleY})`;

      const walkSheet = actor.querySelector<HTMLElement>('[data-pose="walk"]');
      const playSheet = actor.querySelector<HTMLElement>('[data-pose="play"]');
      const walkFrame = reduce ? 0 : Math.floor(walkMs / WALK_FRAME_MS) % WALK_FRAME.n;
      if (walkSheet) walkSheet.style.backgroundPosition = `${-walkFrame * WALK_FRAME.w * WALK_SCALE}px 0`;
      const playFrame = !reduce && pose === "play" ? frameAt(elapsed, PLAY_BEATS) : 0;
      if (playSheet) playSheet.style.backgroundPosition = `${-playFrame * PLAY_FRAME.w * 2}px 0`;
      const outfitFrame = pose === "walk" ? walkFrame : pose === "play" ? playFrame : 0;
      syncCatOutfit(outfit, pose, outfitFrame);

      if (pose === "play" && !reduce) {
        const kick = YARN_KICK[playFrame] ?? 0;
        const spin = YARN_SPIN[playFrame] ?? 0;
        const yarnW = yarn.offsetWidth || 40;
        const yarnX = face < 0 ? x + spriteW - yarnW - 8 + kick : x + 8 - kick;
        yarn.style.opacity = "1";
        yarn.style.transform = `translate3d(${Math.round(yarnX)}px, 0, 0) rotate(${spin * face}deg)`;
      } else {
        yarn.style.opacity = "0";
      }

      const placeZed = (el: HTMLSpanElement, dx: number, lift: number, alpha: number) => {
        const headX = face < 0 ? x + spriteW - 28 : x + 10;
        const rise = Math.min(root.clientHeight - spriteH - 18, lift);
        el.style.opacity = String(Math.max(0, Math.min(1, alpha)));
        el.style.left = `${Math.round(headX + dx)}px`;
        el.style.bottom = `${Math.round(spriteH + 8 + rise)}px`;
      };
      if (pose === "sleep" && !reduce) {
        const rise = (elapsed % 2500) / 2500;
        placeZed(z1, 0, rise * 22, 1 - rise);
        placeZed(z2, 14, 8 + rise * 18, Math.max(0, 0.8 - rise));
      } else {
        z1.style.opacity = "0";
        z2.style.opacity = "0";
      }
    };

    const tick = (now: number) => {
      if (stopped || document.hidden) return;
      const dt = Math.min(32, now - last);
      last = now;
      if (motion.matches) {
        root.dataset.catState = "sleep";
        draw(now);
        return;
      }
      const box = poseBox(mode);
      const spriteW = box?.offsetWidth || 100;
      const max = Math.max(4, root.clientWidth - spriteW - 4);
      if (x > max) x = max;
      if (mode === "walk") {
        walkMs += dt;
        // Match travel to the planted-paw slide so the feet stay put on the ground.
        x += dir * WALK_STRIDE_PX * WALK_SCALE * (dt / WALK_FRAME_MS);
        if (x < 4) {
          x = 4;
          dir = 1;
        }
        if (x > max) {
          x = max;
          dir = -1;
        }
      }
      const walkFrame = Math.floor(walkMs / WALK_FRAME_MS) % WALK_FRAME.n;
      if (pendingMode && (mode !== "walk" || WALK_CONTACT.has(walkFrame))) {
        tourIndex += 1;
        setMode(pendingMode, now);
      } else if (!pendingMode && now - modeStarted > durationFor(mode)) {
        const next = TOUR[tourIndex + 1] ?? nextMode(mode);
        if (mode === "walk" && !WALK_CONTACT.has(walkFrame)) pendingMode = next;
        else {
          tourIndex += 1;
          setMode(next, now);
        }
      }
      draw(now);
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      last = performance.now();
      applySizes();
      if (motion.matches) {
        root.dataset.catState = "sleep";
        draw(last);
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      root.classList.toggle("is-paused", document.hidden);
      if (!document.hidden) start();
    };
    for (const img of root.querySelectorAll("img")) {
      img.addEventListener("load", applySizes);
    }
    applySizes();
    start();
    window.addEventListener("resize", start);
    document.addEventListener("visibilitychange", onVisibility);
    motion.addEventListener("change", start);
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", start);
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", start);
    };
  }, []);

  return (
    <div ref={rootRef} className="pixel-cat" data-cat-state="walk" aria-hidden="true">
      <span ref={z1Ref} className="pixel-cat-z" />
      <span ref={z2Ref} className="pixel-cat-z pixel-cat-z-small" />
      <div ref={actorRef} className="pixel-cat-actor">
        <div
          className="pixel-cat-sheet pose-walk"
          data-pose="walk"
          style={{ backgroundImage: "url(/cat/walk-sheet.png)" }}
        />
        <div
          className="pixel-cat-sheet pose-play"
          data-pose="play"
          style={{ backgroundImage: "url(/cat/play-sheet.png)" }}
        />
        {STILLS.map((pose) => (
          // Plain img keeps nearest-neighbour pixels. next/image would resample them.
          // eslint-disable-next-line @next/next/no-img-element
          <img key={pose} data-pose={pose} src={`/cat/${pose}.png`} alt="" draggable={false} />
        ))}
        <CatOutfit ref={outfitRef} />
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={yarnRef} className="pixel-cat-yarn" src="/cat/yarn.png" alt="" draggable={false} />
    </div>
  );
}

function frameAt(elapsed: number, beats: number[]): number {
  let t = elapsed % PLAY_LOOP;
  for (let i = 0; i < beats.length; i += 1) {
    const beat = beats[i] ?? 0;
    if (t < beat) return i;
    t -= beat;
  }
  return 0;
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
