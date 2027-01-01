"use client";

import { useState } from "react";
import { goalTextFit } from "@/lib/goal-text";
import { clampGoalInput } from "@/lib/goals";
import {
  nextStatusHint,
  statusFromFlags,
  statusLabel,
  type GoalStatus,
} from "@/lib/status";
import { SprayMark, paintSeed } from "./SprayMark";

export function GoalSquare({
  userId,
  position,
  text,
  done,
  inProgress,
  inLine,
  readOnly,
  editing,
  fading,
  shaking,
  warming,
  onToggle,
  onEdit,
  cheer = null,
  onCheer,
}: {
  userId: string;
  position: number;
  text: string;
  done: boolean;
  inProgress: boolean;
  inLine: boolean;
  readOnly: boolean;
  editing: boolean;
  fading: boolean;
  shaking: boolean;
  warming: boolean;
  onToggle: () => void;
  onEdit: (text: string) => void;
  cheer?: string | null;
  onCheer?: () => void;
}) {
  const [value, setValue] = useState(text);
  const [focused, setFocused] = useState(false);
  if (!focused && value !== text) setValue(text);

  const status = statusFromFlags(done, inProgress);
  const className = [
    "square",
    status === "done" ? "done" : "",
    status === "in_progress" ? "in-progress" : "",
    inLine ? "in-line" : "",
    shaking ? "shaking" : "",
    warming ? "warming" : "",
    readOnly ? "read-only" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const paint = done || fading ? (
    <SprayMark seed={paintSeed(userId, position)} fading={fading && !done} />
  ) : null;
  const badge = status === "in_progress" ? <WipBadge /> : null;
  const stateText = statusLabel(status);
  const cheerBadge = cheer ? (
    <span className="cheer-badge" aria-hidden="true">
      {cheer}
    </span>
  ) : null;
  const cheerText = cheer ? ` Cheered ${cheer}.` : "";

  if (editing && !readOnly) {
    return (
      <label className={className}>
        <span className="sr-only">
          Edit square {position + 1}. {stateText}.
        </span>
        <textarea
          value={value}
          maxLength={80}
          rows={4}
          onChange={(event) => setValue(clampGoalInput(event.target.value))}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            const next = value.replace(/\s+/g, " ").trim();
            if (next && next !== text) onEdit(next);
            else setValue(text);
          }}
        />
        {badge}
      </label>
    );
  }

  if (readOnly && onCheer) {
    return (
      <button
        type="button"
        className={`${className} cheerable`}
        aria-label={`${squareLabel(position, text, status, true)}${cheerText} Tap to cheer.`}
        onClick={onCheer}
      >
        <GoalText text={text} />
        {badge}
        {paint}
        {cheerBadge}
      </button>
    );
  }

  if (readOnly) {
    return (
      <div className={className} aria-label={`${squareLabel(position, text, status, true)}${cheerText}`}>
        <GoalText text={text} />
        <span className="sr-only">{stateText}.</span>
        {badge}
        {paint}
        {cheerBadge}
      </div>
    );
  }

  return (
    <button
      type="button"
      className={className}
      aria-pressed={pressedState(status)}
      aria-label={`${squareLabel(position, text, status, false)}${cheerText}`}
      onClick={onToggle}
    >
      <GoalText text={text} />
      {badge}
      {paint}
      {cheerBadge}
    </button>
  );
}

function pressedState(status: GoalStatus): boolean | "mixed" {
  if (status === "done") return true;
  if (status === "in_progress") return "mixed";
  return false;
}

function squareLabel(
  position: number,
  text: string,
  status: GoalStatus,
  readOnly: boolean,
): string {
  const base = `Square ${position + 1}: ${text}. ${statusLabel(status)}.`;
  if (readOnly) return base;
  return `${base} Tap to mark ${nextStatusHint(status)}.`;
}

function GoalText({ text }: { text: string }) {
  return (
    <span className="square-text" data-fit={goalTextFit(text)}>
      {text}
    </span>
  );
}

function WipBadge() {
  return (
    <span className="wip-badge" aria-hidden="true">
      <svg
        className="wip-hourglass"
        viewBox="0 0 7 9"
        width="7"
        height="9"
        shapeRendering="crispEdges"
      >
        <rect x="0" y="0" width="7" height="1" fill="#8a6412" />
        <rect x="1" y="1" width="5" height="1" fill="#f2c14e" />
        <rect x="2" y="2" width="3" height="1" fill="#ffe9a8" />
        <rect x="3" y="3" width="1" height="1" fill="#f2c14e" />
        <rect x="2" y="4" width="3" height="1" fill="#ffe9a8" />
        <rect x="1" y="5" width="5" height="1" fill="#f2c14e" />
        <rect x="1" y="6" width="5" height="1" fill="#e0a020" />
        <rect x="0" y="7" width="7" height="1" fill="#8a6412" />
      </svg>
      WIP
    </span>
  );
}
