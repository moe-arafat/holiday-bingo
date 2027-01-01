import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  completedLines,
  countBingos,
  detectFlourish,
  isBlackout,
  LINES,
  scoreGoals,
  shufflePositions,
  withCycled,
  withStatus,
} from "./bingo";
import { parseGoalText } from "./goals";
import type { GamePayload } from "./types";

function marks(cells: readonly number[]): boolean[] {
  const board = Array.from({ length: 16 }, () => false);
  for (const cell of cells) board[cell] = true;
  return board;
}

describe("bingo lines", () => {
  it("finds no bingo on an empty card", () => {
    const board = marks([]);
    assert.equal(countBingos(board), 0);
    assert.equal(isBlackout(board), false);
    assert.deepEqual(completedLines(board), []);
  });

  it("counts each row, column, and both diagonals", () => {
    for (const line of LINES) {
      const found = completedLines(marks(line.cells));
      assert.deepEqual(
        found.map((item) => item.id),
        [line.id],
      );
    }
  });

  it("counts crossing lines separately", () => {
    const board = marks([0, 1, 2, 3, 4, 8, 12]);
    const ids = completedLines(board).map((line) => line.id);
    assert.deepEqual(ids, ["row-0", "col-0"]);
    assert.equal(countBingos(board), 2);
    assert.equal(isBlackout(board), false);
  });

  it("treats a full card as ten bingos and a blackout", () => {
    const board = marks(Array.from({ length: 16 }, (_, index) => index));
    assert.equal(countBingos(board), 10);
    assert.equal(isBlackout(board), true);
  });

  it("does not treat 15 marks as a blackout", () => {
    const board = marks(Array.from({ length: 15 }, (_, index) => index));
    assert.equal(isBlackout(board), false);
    assert.equal(countBingos(board), 7);
  });

  it("ignores goals that are not on the grid yet", () => {
    const score = scoreGoals([
      { position: null, done: true },
      { position: 0, done: true },
      { position: 1, done: true },
      { position: 2, done: true },
      { position: 3, done: false },
    ]);
    assert.equal(score.bingoCount, 0);
    assert.equal(score.markedCount, 3);
    assert.equal(score.inProgressCount, 0);
    assert.equal(score.blackout, false);
  });

  it("does not count in-progress squares toward bingo, blackout, or X/16", () => {
    const almostLine = scoreGoals([
      { position: 0, done: true, inProgress: false },
      { position: 1, done: true, inProgress: false },
      { position: 2, done: true, inProgress: false },
      { position: 3, done: false, inProgress: true },
    ]);
    assert.equal(almostLine.bingoCount, 0);
    assert.equal(almostLine.markedCount, 3);
    assert.equal(almostLine.inProgressCount, 1);
    assert.equal(almostLine.blackout, false);

    const almostBlackout = scoreGoals(
      Array.from({ length: 16 }, (_, position) => ({
        position,
        done: position < 15,
        inProgress: position === 15,
      })),
    );
    assert.equal(almostBlackout.markedCount, 15);
    assert.equal(almostBlackout.inProgressCount, 1);
    assert.equal(almostBlackout.blackout, false);
    assert.equal(almostBlackout.bingoCount, 7);
  });
});

describe("shuffle", () => {
  it("returns a permutation of the 16 squares", () => {
    const positions = shufflePositions(() => 0.42);
    assert.equal(positions.length, 16);
    assert.deepEqual([...positions].sort((a, b) => a - b), [
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
    ]);
  });

  it("is deterministic for the same rng", () => {
    const first = shufflePositions(() => 0.2);
    const second = shufflePositions(() => 0.2);
    assert.deepEqual(first, second);
    assert.notDeepEqual(first, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
  });

  it("swaps with the first cell when the rng stays at zero", () => {
    assert.deepEqual(
      shufflePositions(() => 0),
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0],
    );
  });
});

describe("goal text", () => {
  it("trims and rejects anything over 80 characters", () => {
    assert.deepEqual(parseGoalText("  sing carols  "), {
      ok: true,
      text: "sing carols",
    });
    const long = "a".repeat(81);
    assert.equal(parseGoalText(long).ok, false);
    assert.equal(parseGoalText("a".repeat(80)).ok, true);
  });
});

describe("flourish", () => {
  it("celebrates a new bingo and prefers a blackout", () => {
    const base = fakeGame(0, false);
    const bingo = fakeGame(1, false);
    assert.equal(detectFlourish(base, bingo)?.title, "BINGO!");
    const blackout = fakeGame(10, true);
    assert.equal(detectFlourish(bingo, blackout)?.kind, "blackout");
    assert.equal(detectFlourish(blackout, blackout), null);
  });
});

describe("undo", () => {
  it("puts a done square back with its original finish time", () => {
    const doneAt = "2027-03-04T05:06:07.000Z";
    const start = gameWithGoal({ done: true, inProgress: false, doneAt });
    const tapped = withCycled(start, 0);
    assert.equal(tapped.cards.moe.goals[0]?.done, false);
    assert.equal(tapped.cards.moe.goals[0]?.doneAt, null);

    const undone = withStatus(tapped, 0, "done", doneAt);
    assert.equal(undone.cards.moe.goals[0]?.done, true);
    assert.equal(undone.cards.moe.goals[0]?.doneAt, doneAt);
    assert.equal(undone.cards.moe.markedCount, 1);
  });

  it("clears the finish time when a square goes back to in progress", () => {
    const start = gameWithGoal({ done: true, inProgress: false, doneAt: "2027-03-04T05:06:07.000Z" });
    const back = withStatus(start, 0, "in_progress", null);
    assert.equal(back.cards.moe.goals[0]?.inProgress, true);
    assert.equal(back.cards.moe.goals[0]?.doneAt, null);
  });
});

function gameWithGoal(flags: { done: boolean; inProgress: boolean; doneAt: string | null }): GamePayload {
  const base = fakeGame(0, false);
  const goals = [{ ordinal: 0, position: 0, text: "run a 5k", ...flags }];
  return { ...base, cards: { ...base.cards, moe: { ...base.cards.moe, goals } } };
}

function fakeGame(bingoCount: number, blackout: boolean): GamePayload {
  const card = {
    userId: "moe" as const,
    displayName: "Moe",
    shuffled: true,
    goals: [],
    bingoCount,
    blackout,
    markedCount: blackout ? 16 : bingoCount,
    inProgressCount: 0,
    lineCells: [],
  };
  return {
    me: "moe",
    seasonEndsAt: "2028-01-01T00:00:00.000Z",
    seasonOver: false,
    cards: {
      moe: card,
      hyeiin: { ...card, userId: "hyeiin", displayName: "Hyeiin", bingoCount: 0, blackout: false, markedCount: 0, inProgressCount: 0 },
    },
  };
}
