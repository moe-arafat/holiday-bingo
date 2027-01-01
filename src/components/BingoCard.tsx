"use client";

import { useEffect, useRef, useState } from "react";
import { clampGoalInput, GOAL_COUNT } from "@/lib/goals";
import type { CardView } from "@/lib/types";
import { GoalSquare } from "./GoalSquare";
import { ResetDialog } from "./ResetDialog";

function textsFrom(card: CardView): string[] {
  const texts = Array.from({ length: GOAL_COUNT }, () => "");
  for (const goal of card.goals) {
    if (goal.ordinal >= 0 && goal.ordinal < GOAL_COUNT) {
      texts[goal.ordinal] = goal.text;
    }
  }
  return texts;
}

export function BingoCard({
  card,
  mine,
  seasonOver,
  busy,
  fadingPosition,
  shakingPosition,
  warmingPosition,
  onSave,
  onShuffle,
  onEdit,
  onToggle,
  onReset,
  onCheer,
}: {
  card: CardView;
  mine: boolean;
  seasonOver: boolean;
  busy: boolean;
  fadingPosition: number | null;
  shakingPosition: number | null;
  warmingPosition: number | null;
  onSave: (texts: string[]) => Promise<boolean | void>;
  onShuffle: (texts: string[]) => Promise<boolean | void>;
  onEdit: (position: number, text: string) => void;
  onToggle: (position: number) => void;
  onReset: () => Promise<boolean | void>;
  onCheer?: (position: number) => void;
}) {
  const serverTexts = textsFrom(card);
  const serverEmpty = serverTexts.every((text) => text.length === 0);
  const textsRef = useRef(serverTexts);
  const [draft, setDraft] = useState<string[] | null>(null);
  const [wasEmpty, setWasEmpty] = useState(serverEmpty);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  if (serverEmpty && !wasEmpty) {
    setWasEmpty(true);
    setDraft(null);
    setEditing(false);
  } else if (!serverEmpty && wasEmpty) {
    setWasEmpty(false);
  }

  const texts = draft ?? serverTexts;

  useEffect(() => {
    if (draft === null) textsRef.current = serverTexts;
  }, [draft, serverTexts]);
  const filled = texts.filter((text) => text.trim().length > 0).length;
  const readOnly = !mine || seasonOver;
  const placed = card.shuffled
    ? Array.from({ length: GOAL_COUNT }, (_, position) =>
        card.goals.find((goal) => goal.position === position),
      )
    : [];

  const score = card.blackout
    ? "Blackout"
    : card.bingoCount === 1
      ? "1 bingo"
      : card.bingoCount > 1
        ? `${card.bingoCount} bingos`
        : "No bingo yet";

  return (
    <section className={`card ${mine ? "mine" : "friend"}`} aria-labelledby={`${card.userId}-title`}>
      <div className="card-heading">
        <h2 id={`${card.userId}-title`}>{mine ? "Your card" : card.displayName}</h2>
        <p className="card-meta">
          <span className="card-meta-score">{score}</span>
          <span className="card-meta-count">
            {" · "}
            {card.markedCount}/16
          </span>
          {card.inProgressCount > 0 ? (
            <span className="card-meta-wip">
              {" · "}
              {card.inProgressCount} in progress
            </span>
          ) : null}
        </p>
      </div>

      {!card.shuffled && !readOnly ? (
        <>
          <p className="hint">
            Write 16 goals, then shuffle once. After that the squares stay put.
            You can still change the words.
          </p>
          <ol className="goal-list">
            {texts.map((text, index) => (
              <li key={index} className="goal-field">
                <span>
                  Goal {index + 1}
                  <em>{[...text].length}/80</em>
                </span>
                <input
                  value={text}
                  maxLength={80}
                  aria-label={`Goal ${index + 1}`}
                  onChange={(event) => {
                    const next = textsRef.current.slice();
                    next[index] = clampGoalInput(event.target.value);
                    textsRef.current = next;
                    setDraft(next);
                  }}
                  onBlur={() => {
                    void onSave(textsRef.current);
                  }}
                />
              </li>
            ))}
          </ol>
          <div className="actions">
            <button
              type="button"
              className="pixel-btn gold"
              disabled={busy || filled !== GOAL_COUNT}
              onClick={() => void onShuffle(textsRef.current)}
            >
              {busy ? "Shuffling…" : `Shuffle ${filled}/16`}
            </button>
            {filled > 0 ? (
              <button
                type="button"
                className="pixel-btn red"
                disabled={busy}
                onClick={() => setConfirming(true)}
              >
                Reset card
              </button>
            ) : null}
          </div>
        </>
      ) : null}

      {!card.shuffled && readOnly ? (
        <p className="hint empty-card">
          {card.displayName} has not shuffled a card yet.
        </p>
      ) : null}

      {card.shuffled ? (
        <>
          {mine && !seasonOver ? (
            <p className="hint">
              Tap a square to cycle not started, in progress, then done.
            </p>
          ) : null}
          {!mine && !seasonOver && onCheer ? (
            <p className="hint">Tap a square to cheer it on.</p>
          ) : null}
          <div className="grid">
            {placed.map((goal, position) => (
              <GoalSquare
                key={position}
                userId={card.userId}
                position={position}
                text={goal?.text ?? ""}
                done={goal?.done ?? false}
                inProgress={goal?.inProgress ?? false}
                inLine={card.lineCells.includes(position)}
                readOnly={readOnly}
                editing={mine && editing && !seasonOver}
                fading={fadingPosition === position}
                shaking={shakingPosition === position}
                warming={warmingPosition === position}
                onToggle={() => onToggle(position)}
                onEdit={(text) => onEdit(position, text)}
                cheer={card.cheers?.find((item) => item.position === position)?.emoji ?? null}
                onCheer={
                  !mine && !seasonOver && goal && onCheer ? () => onCheer(position) : undefined
                }
              />
            ))}
          </div>
          {mine && !seasonOver ? (
            <div className="actions">
              <button
                type="button"
                className="pixel-btn green"
                onClick={() => setEditing((current) => !current)}
              >
                {editing ? "Done editing" : "Edit text"}
              </button>
              <button
                type="button"
                className="pixel-btn red"
                disabled={busy}
                onClick={() => setConfirming(true)}
              >
                Reset card
              </button>
            </div>
          ) : null}
        </>
      ) : null}

      {mine ? (
        <ResetDialog
          open={confirming}
          pending={busy}
          onCancel={() => setConfirming(false)}
          onConfirm={() => {
            void onReset().then((ok) => {
              if (ok !== false) setConfirming(false);
            });
          }}
        />
      ) : null}
    </section>
  );
}
