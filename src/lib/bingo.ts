import { GOAL_COUNT } from "./goals";
import { otherPlayer } from "./players";
import { cycleFlags, flagsFromStatus, type GoalStatus } from "./status";
import type { Flourish, GamePayload, Goal } from "./types";

export type Line = {
  id: string;
  cells: readonly number[];
};

export const LINES: readonly Line[] = [
  { id: "row-0", cells: [0, 1, 2, 3] },
  { id: "row-1", cells: [4, 5, 6, 7] },
  { id: "row-2", cells: [8, 9, 10, 11] },
  { id: "row-3", cells: [12, 13, 14, 15] },
  { id: "col-0", cells: [0, 4, 8, 12] },
  { id: "col-1", cells: [1, 5, 9, 13] },
  { id: "col-2", cells: [2, 6, 10, 14] },
  { id: "col-3", cells: [3, 7, 11, 15] },
  { id: "diag-main", cells: [0, 5, 10, 15] },
  { id: "diag-anti", cells: [3, 6, 9, 12] },
];

export function completedLines(marks: readonly boolean[]): Line[] {
  return LINES.filter((line) => line.cells.every((cell) => marks[cell] === true));
}

export function countBingos(marks: readonly boolean[]): number {
  return completedLines(marks).length;
}

export function isBlackout(marks: readonly boolean[]): boolean {
  return marks.length === GOAL_COUNT && marks.every((mark) => mark === true);
}

export type CardScore = {
  bingoCount: number;
  blackout: boolean;
  markedCount: number;
  inProgressCount: number;
  lineCells: number[];
};

export function scoreGoals(
  goals: readonly (Pick<Goal, "position" | "done"> &
    Partial<Pick<Goal, "inProgress">>)[],
): CardScore {
  const marks = Array.from({ length: GOAL_COUNT }, () => false);
  let markedCount = 0;
  let inProgressCount = 0;
  for (const goal of goals) {
    if (goal.position === null) continue;
    if (goal.position < 0 || goal.position >= GOAL_COUNT) continue;
    if (goal.done) {
      if (!marks[goal.position]) {
        marks[goal.position] = true;
        markedCount += 1;
      }
      continue;
    }
    if (goal.inProgress) inProgressCount += 1;
  }
  const lines = completedLines(marks);
  const cells = new Set<number>();
  for (const line of lines) {
    for (const cell of line.cells) cells.add(cell);
  }
  return {
    bingoCount: lines.length,
    blackout: isBlackout(marks),
    markedCount,
    inProgressCount,
    lineCells: [...cells],
  };
}

/**
 * Fisher-Yates. `rng` must return a number in [0, 1).
 * The result maps goal ordinal -> grid position.
 */
export function shufflePositions(rng: () => number = Math.random): number[] {
  const positions = Array.from({ length: GOAL_COUNT }, (_, index) => index);
  for (let index = positions.length - 1; index > 0; index -= 1) {
    const swap = Math.min(index, Math.floor(rng() * (index + 1)));
    const current = positions[index];
    const other = positions[swap];
    if (current === undefined || other === undefined) {
      throw new Error("Shuffle walked off the card.");
    }
    positions[index] = other;
    positions[swap] = current;
  }
  return positions;
}

export function withCycled(game: GamePayload, position: number): GamePayload {
  const card = game.cards[game.me];
  const goals = card.goals.map((goal) => {
    if (goal.position !== position) return goal;
    const next = cycleFlags(goal.done, goal.inProgress);
    return {
      ...goal,
      done: next.done,
      inProgress: next.inProgress,
      doneAt: next.done ? new Date().toISOString() : null,
    };
  });
  return {
    ...game,
    cards: {
      ...game.cards,
      [game.me]: { ...card, goals, ...scoreGoals(goals) },
    },
  };
}

export function withStatus(
  game: GamePayload,
  position: number,
  status: GoalStatus,
  doneAt: string | null,
): GamePayload {
  const card = game.cards[game.me];
  const flags = flagsFromStatus(status);
  const goals = card.goals.map((goal) => {
    if (goal.position !== position) return goal;
    return {
      ...goal,
      done: flags.done,
      inProgress: flags.inProgress,
      doneAt: flags.done ? (doneAt ?? new Date().toISOString()) : null,
    };
  });
  return {
    ...game,
    cards: {
      ...game.cards,
      [game.me]: { ...card, goals, ...scoreGoals(goals) },
    },
  };
}

/** The other player's card as it looks after I change my cheer on one square. */
export function withCheer(
  game: GamePayload,
  position: number,
  emoji: string | null,
): GamePayload {
  const friendId = otherPlayer(game.me);
  const card = game.cards[friendId];
  const rest = (card.cheers ?? []).filter((cheer) => cheer.position !== position);
  const cheers = emoji
    ? [...rest, { position, emoji, at: new Date().toISOString() }]
    : rest;
  return {
    ...game,
    cards: { ...game.cards, [friendId]: { ...card, cheers } },
  };
}

export function withEdited(
  game: GamePayload,
  position: number,
  text: string,
): GamePayload {
  const card = game.cards[game.me];
  const goals = card.goals.map((goal) =>
    goal.position === position ? { ...goal, text } : goal,
  );
  return {
    ...game,
    cards: {
      ...game.cards,
      [game.me]: { ...card, goals },
    },
  };
}

export function detectFlourish(
  previous: GamePayload,
  next: GamePayload,
): Flourish | null {
  if (next.seasonOver) return null;
  const minePrevious = previous.cards[previous.me];
  const mineNext = next.cards[next.me];
  const friendId = otherPlayer(next.me);
  const friendPrevious = previous.cards[friendId];
  const friendNext = next.cards[friendId];

  if (mineNext.blackout && !minePrevious.blackout) {
    return {
      kind: "blackout",
      title: "BLACKOUT!",
      detail: "Every square is painted.",
    };
  }
  if (mineNext.bingoCount > minePrevious.bingoCount) {
    const added = mineNext.bingoCount - minePrevious.bingoCount;
    return {
      kind: "bingo",
      title: "BINGO!",
      detail: added === 1 ? "A line just lit up." : `${added} lines just lit up.`,
    };
  }
  if (friendNext.blackout && !friendPrevious.blackout) {
    return {
      kind: "blackout",
      title: "BLACKOUT!",
      detail: `${friendNext.displayName} painted the whole card.`,
    };
  }
  if (friendNext.bingoCount > friendPrevious.bingoCount) {
    return {
      kind: "bingo",
      title: "BINGO!",
      detail: `${friendNext.displayName} got a bingo.`,
    };
  }
  return null;
}
