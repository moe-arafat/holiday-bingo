"use client";

import { useEffect, useRef } from "react";
import {
  CAT_CUE_EVENT,
  isCatCue,
  isCatNightTime,
  isCatTapTarget,
  type CatCue,
} from "@/lib/cat-cues";
import { CatOutfit, syncCatOutfit, type CatPose } from "./CatOutfit";

type Mode = CatPose;

const TOUR: Mode[] = ["walk", "play", "sleep", "sit"];
const STILLS: Mode[] = ["sleep", "sit"];
const WALK_FRAME = { w: 54, h: 48, n: 8 };
const PLAY_FRAME = { w: 48, h: 48, n: 8 };
// One walk frame per 2 screen px (1 sprite px at 2x) of travel. The sheet
// slides each planted paw back 1 sprite px per frame, so tying the frame to
// distance keeps the paws still on the ground instead of skating.
const WALK_PX_PER_FRAME = 2;
const WALK_STEP_MS = 48;
const PLAY_BEATS = [340, 340, 130, 110, 130, 150, 130, 170];
const PLAY_LOOP = PLAY_BEATS.reduce((sum, beat) => sum + beat, 0);
const YARN_KICK = [0, 0, 2, 12, 26, 16, 28, 4];
const YARN_SPIN = [0, 0, -8, 18, 36, 20, 42, 6];
const CHASE_STEP_MS = 12;
const HOP_MS = 1400;

type Bubble = "heart" | "sparkle" | "alert";
type Override = { mode: Mode; until: number; bubble: Bubble | null; hop: boolean; started: number };

const BUBBLE_TEXT: Record<Bubble, string> = { heart: "♥", sparkle: "✦", alert: "!" };

export function PixelCat() {
  const rootRef = useRef<HTMLDivElement>(null);
  const actorRef = useRef<HTMLDivElement>(null);
  const yarnRef = useRef<HTMLImageElement>(null);
  const z1Ref = useRef<HTMLSpanElement>(null);
  const z2Ref = useRef<HTMLSpanElement>(null);
  const outfitRef = useRef<SVGSVGElement>(null);
  const bubbleRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const actor = actorRef.current;
    const yarn = yarnRef.current;
    const z1 = z1Ref.current;
    const z2 = z2Ref.current;
    const outfit = outfitRef.current;
    const bubble = bubbleRef.current;
    if (!root || !actor || !yarn || !z1 || !z2 || !outfit || !bubble) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;
    let stopped = false;
    let last = performance.now();
    let mode: Mode = "walk";
    let modeStarted = last;
    let x = 80;
    let dir: 1 | -1 = 1;
    let stepCarry = 0;
    let tourIndex = 0;
    let walkPx = 0;
    let override: Override | null = null;
    let target: number | null = null;

    const act = (
      next: Mode,
      ms: number,
      extra: { bubble?: Bubble; hop?: boolean } = {},
    ) => {
      const now = performance.now();
      override = {
        mode: next,
        until: now + ms,
        bubble: extra.bubble ?? null,
        hop: extra.hop ?? false,
        started: now,
      };
      setMode(next, now);
    };

    const sizeSheet = (pose: "walk" | "play", frame: { w: number; h: number; n: number }) => {
      const sheet = actor.querySelector<HTMLElement>(`[data-pose="${pose}"]`);
      const img = sheet?.querySelector("img");
      if (!sheet || !img) return;
      const scale = 2;
      sheet.style.width = `${frame.w * scale}px`;
      sheet.style.height = `${frame.h * scale}px`;
      img.style.width = `${frame.w * frame.n * scale}px`;
      img.style.height = `${frame.h * scale}px`;
    };

    const applySizes = () => {
      const scale = 2;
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
      let lift = 0;
      if (!reduce && override?.hop) {
        const hopElapsed = now - override.started;
        if (hopElapsed < HOP_MS) {
          lift = Math.abs(Math.sin((hopElapsed / HOP_MS) * Math.PI * 3)) * 14;
        }
      }
      actor.style.transform = `translate3d(${Math.round(x)}px, ${-Math.round(lift)}px, 0) scaleX(${face}) rotate(${rot}deg) scaleY(${scaleY})`;

      const walkSheet = actor.querySelector<HTMLElement>('[data-pose="walk"]');
      const playSheet = actor.querySelector<HTMLElement>('[data-pose="play"]');
      const walkFrame = reduce ? 0 : Math.floor(walkPx / WALK_PX_PER_FRAME) % WALK_FRAME.n;
      const walkImg = walkSheet?.querySelector("img");
      if (walkImg) walkImg.style.transform = `translateX(${-walkFrame * WALK_FRAME.w * 2}px)`;
      const playFrame = !reduce && pose === "play" ? frameAt(elapsed, PLAY_BEATS) : 0;
      const playImg = playSheet?.querySelector("img");
      if (playImg) playImg.style.transform = `translateX(${-playFrame * PLAY_FRAME.w * 2}px)`;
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
      const shown = !reduce && override && override.bubble ? override.bubble : null;
      if (shown) {
        const age = (now - (override?.started ?? now)) / 1000;
        if (bubble.dataset.bubble !== shown) {
          bubble.dataset.bubble = shown;
          bubble.textContent = BUBBLE_TEXT[shown];
        }
        placeZed(bubble, 2, Math.min(18, age * 24) + lift, 1);
      } else {
        bubble.style.opacity = "0";
      }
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
      if (target !== null) {
        if (target > max) target = max;
        if (target < 4) target = 4;
        if (mode !== "walk") setMode("walk", now);
        dir = target >= x ? 1 : -1;
        stepCarry += dt;
        while (stepCarry >= CHASE_STEP_MS && target !== null) {
          stepCarry -= CHASE_STEP_MS;
          x += dir;
          walkPx += 1;
          if (Math.abs(target - x) < 1) {
            x = target;
            target = null;
            act("sit", 1800);
          }
        }
      } else if (mode === "walk") {
        stepCarry += dt;
        while (stepCarry >= WALK_STEP_MS) {
          stepCarry -= WALK_STEP_MS;
          x += dir;
          walkPx += 1;
        }
        if (x < 4) {
          x = 4;
          dir = 1;
        }
        if (x > max) {
          x = max;
          dir = -1;
        }
      }
      const active = override as Override | null;
      if (active) {
        if (now >= active.until) {
          override = null;
          setMode(active.mode === "sleep" ? "sit" : "walk", now);
        }
      } else if (target === null && now - modeStarted > durationFor(mode, isCatNightTime())) {
        tourIndex += 1;
        const night = isCatNightTime();
        const planned = TOUR[tourIndex] ?? nextMode(mode);
        setMode(night && planned !== "sleep" && Math.random() < 0.6 ? "sleep" : planned, now);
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

    const onCue = (event: Event) => {
      if (motion.matches) return;
      const cue: unknown = (event as CustomEvent<CatCue>).detail;
      if (!isCatCue(cue)) return;
      target = null;
      if (cue === "bingo") act("sit", 2600, { bubble: "sparkle", hop: true });
      else act("sit", 2200, { bubble: "alert" });
    };

    const onPointer = (event: PointerEvent) => {
      if (motion.matches || !event.isPrimary) return;
      const area = root.getBoundingClientRect();
      if (event.clientY < area.top || event.clientY > area.bottom) return;
      if (!isCatTapTarget(event.target)) return;
      const body = actor.getBoundingClientRect();
      const pad = 12;
      const onCat =
        event.clientX >= body.left - pad &&
        event.clientX <= body.right + pad &&
        event.clientY >= body.top - pad;
      if (onCat) {
        target = null;
        act("sit", 2400, { bubble: "heart" });
        return;
      }
      const box = poseBox("walk");
      const spriteW = box?.offsetWidth || 100;
      override = null;
      target = event.clientX - area.left - spriteW / 2;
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
    window.addEventListener(CAT_CUE_EVENT, onCue);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("visibilitychange", onVisibility);
    motion.addEventListener("change", start);
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", start);
      window.removeEventListener(CAT_CUE_EVENT, onCue);
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", start);
    };
  }, []);

  return (
    <div ref={rootRef} className="pixel-cat" data-cat-state="walk" aria-hidden="true">
      <span ref={z1Ref} className="pixel-cat-z" />
      <span ref={z2Ref} className="pixel-cat-z pixel-cat-z-small" />
      <span ref={bubbleRef} className="pixel-cat-bubble" />
      <div ref={actorRef} className="pixel-cat-actor">
        <div className="pixel-cat-sheet pose-walk" data-pose="walk">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/cat/walk-sheet.png" alt="" draggable={false} />
        </div>
        <div className="pixel-cat-sheet pose-play" data-pose="play">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/cat/play-sheet.png" alt="" draggable={false} />
        </div>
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

function durationFor(mode: Mode, night = false): number {
  if (mode === "walk") return 3200;
  if (mode === "play") return 3000;
  if (mode === "sleep") return night ? 12000 : 3800;
  return 2400;
}

function nextMode(current: Mode): Mode {
  const options = (["walk", "play", "sleep", "sit"] as const).filter((item) => item !== current);
  return options[Math.floor(Math.random() * options.length)] ?? "walk";
}
