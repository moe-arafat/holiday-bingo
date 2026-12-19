import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { withCycled } from "./bingo";
import {
  cycleFlags,
  nextStatus,
  progressCountLabel,
  statusFromFlags,
} from "./status";
import type { GamePayload, Goal } from "./types";

describe("goal status cycle", () => {
  it("maps existing done flags onto the three states", () => {
    assert.equal(statusFromFlags(false, false), "unmarked");
    assert.equal(statusFromFlags(false, true), "in_progress");
    assert.equal(statusFromFlags(true, false), "done");
    assert.equal(statusFromFlags(true, true), "done");
  });

  it("cycles unmarked to in progress to done and back", () => {
    assert.equal(nextStatus("unmarked"), "in_progress");
    assert.equal(nextStatus("in_progress"), "done");
    assert.equal(nextStatus("done"), "unmarked");
    assert.deepEqual(cycleFlags(false, false), {
      done: false,
      inProgress: true,
    });
    assert.deepEqual(cycleFlags(false, true), {
      done: true,
      inProgress: false,
    });
    assert.deepEqual(cycleFlags(true, false), {
      done: false,
      inProgress: false,
    });
  });

  it("shows a compact in-progress count beside X/16", () => {
    assert.equal(progressCountLabel(3, 0), "3/16");
    assert.equal(progressCountLabel(3, 2), "3/16 · 2 in progress");
  });

  it("optimistically cycles a square without scoring in-progress as done", () => {
    const start = fakeGame([
      goal(0, 0, false, false),
      goal(1, 1, false, false),
      goal(2, 2, false, false),
      goal(3, 3, false, false),
    ]);
    const started = withCycled(start, 0);
    assert.equal(started.cards.moe.goals[0]?.inProgress, true);
    assert.equal(started.cards.moe.goals[0]?.done, false);
    assert.equal(started.cards.moe.markedCount, 0);
    assert.equal(started.cards.moe.inProgressCount, 1);
    assert.equal(started.cards.moe.bingoCount, 0);

    const finished = withCycled(started, 0);
    assert.equal(finished.cards.moe.goals[0]?.done, true);
    assert.equal(finished.cards.moe.goals[0]?.inProgress, false);
    assert.equal(finished.cards.moe.markedCount, 1);
    assert.equal(finished.cards.moe.inProgressCount, 0);

    const cleared = withCycled(finished, 0);
    assert.equal(cleared.cards.moe.goals[0]?.done, false);
    assert.equal(cleared.cards.moe.goals[0]?.inProgress, false);
    assert.equal(cleared.cards.moe.markedCount, 0);
  });
});

function goal(
  ordinal: number,
  position: number,
  done: boolean,
  inProgress: boolean,
): Goal {
  return {
    ordinal,
    position,
    text: `Goal ${ordinal + 1}`,
    done,
    inProgress,
    doneAt: done ? "2026-12-19T00:00:00.000Z" : null,
  };
}

function fakeGame(goals: Goal[]): GamePayload {
  const card = {
    userId: "moe" as const,
    displayName: "Moe",
    shuffled: true,
    goals,
    bingoCount: 0,
    blackout: false,
    markedCount: 0,
    inProgressCount: 0,
    lineCells: [],
  };
  return {
    me: "moe",
    seasonEndsAt: "2028-01-01T00:00:00.000Z",
    seasonOver: false,
    cards: {
      moe: card,
      hyeiin: {
        ...card,
        userId: "hyeiin",
        displayName: "Hyeiin",
        goals: [],
      },
    },
  };
}
