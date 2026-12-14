"use client";

import { useEffect, useMemo, useState } from "react";
import type { Flourish as FlourishState } from "@/lib/types";

const COLORS = ["#d7263d", "#1f6b3a", "#f2c14e", "#f7fbff", "#7a0d18", "#2f8f4e"];

export function Flourish({
  flourish,
  onDismiss,
}: {
  flourish: FlourishState;
  onDismiss: () => void;
}) {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const pieces = useMemo(() => {
    if (reduced) return [];
    const count = flourish.kind === "blackout" ? 180 : 110;
    return Array.from({ length: count }, (_, index) => ({
      id: index,
      left: `${(index * 17) % 100}%`,
      delay: `${(index % 8) * 0.05}s`,
      duration: `${1.6 + (index % 5) * 0.28}s`,
      size: index % 3 === 0 ? 12 : 8,
      color: COLORS[index % COLORS.length] ?? COLORS[0],
      drift: `${((index % 11) - 5) * 14}px`,
    }));
  }, [flourish.kind, reduced]);

  return (
    <>
      {flourish.kind === "blackout" && !reduced ? <div className="blackout-flash" /> : null}
      <div className="flourish-backdrop" />
      <div className="confetti-layer" aria-hidden="true">
        {pieces.map((piece) => (
          <span
            key={piece.id}
            className="confetti"
            style={{
              left: piece.left,
              background: piece.color,
              width: piece.size,
              height: piece.size,
              animationDelay: piece.delay,
              animationDuration: piece.duration,
              ["--drift" as string]: piece.drift,
            }}
          />
        ))}
      </div>
      <div
        className={`flourish-banner ${flourish.kind}`}
        role="status"
      >
        <p className="flourish-title">{flourish.title}</p>
        <p className="flourish-detail">{flourish.detail}</p>
        <button type="button" className="pixel-btn gold" onClick={onDismiss}>
          Keep playing
        </button>
      </div>
    </>
  );
}
