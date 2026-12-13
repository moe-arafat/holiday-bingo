"use client";

import { useState } from "react";
import { clampGoalInput } from "@/lib/goals";
import { SprayMark, paintSeed } from "./SprayMark";

export function GoalSquare({
  userId,
  position,
  text,
  done,
  inLine,
  readOnly,
  editing,
  fading,
  shaking,
  onToggle,
  onEdit,
}: {
  userId: string;
  position: number;
  text: string;
  done: boolean;
  inLine: boolean;
  readOnly: boolean;
  editing: boolean;
  fading: boolean;
  shaking: boolean;
  onToggle: () => void;
  onEdit: (text: string) => void;
}) {
  const [value, setValue] = useState(text);
  const [focused, setFocused] = useState(false);
  if (!focused && value !== text) setValue(text);

  const className = [
    "square",
    done ? "done" : "",
    inLine ? "in-line" : "",
    shaking ? "shaking" : "",
    readOnly ? "read-only" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const paint = done || fading ? (
    <SprayMark seed={paintSeed(userId, position)} fading={fading && !done} />
  ) : null;

  if (editing && !readOnly) {
    return (
      <label className={className}>
        <span className="sr-only">Edit square {position + 1}</span>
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
      </label>
    );
  }

  if (readOnly) {
    return (
      <div className={className}>
        <span className="square-text">{text}</span>
        <span className="sr-only">{done ? "Marked." : "Open."}</span>
        {paint}
      </div>
    );
  }

  return (
    <button
      type="button"
      className={className}
      aria-pressed={done}
      onClick={onToggle}
    >
      <span className="square-text">{text}</span>
      {paint}
    </button>
  );
}
