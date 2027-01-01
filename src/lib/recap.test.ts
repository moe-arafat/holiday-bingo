import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildRecap } from "./recap";
import type { CardView, Goal } from "./types";

function card(userId: "moe" | "hyeiin", goals: Goal[]): CardView {
  return {
    userId,
    displayName: userId === "moe" ? "Moe" : "Hyeiin",
    shuffled: true,
    goals,
    bingoCount: 0,
    blackout: false,
    markedCount: goals.filter((goal) => goal.done).length,
    inProgressCount: 0,
    lineCells: [],
  };
}

function goal(position: number, text: string, doneAt: string | null): Goal {
  return { ordinal: position, position, text, done: doneAt !== null, inProgress: false, doneAt };
}

describe("year recap", () => {
  it("groups finished goals by Toronto month, newest first", () => {
    const months = buildRecap({
      moe: card("moe", [
        goal(0, "run a 5k", "2027-03-04T15:00:00.000Z"),
        goal(1, "not yet", null),
        // 00:30 UTC on Apr 1 is still March 31 in Toronto.
        goal(2, "read a book", "2027-04-01T00:30:00.000Z"),
      ]),
      hyeiin: card("hyeiin", [goal(0, "learn a song", "2027-04-10T12:00:00.000Z")]),
    });
    assert.deepEqual(
      months.map((month) => month.key),
      ["2027-04", "2027-03"],
    );
    assert.deepEqual(
      months[1]?.entries.map((entry) => entry.text),
      ["read a book", "run a 5k"],
    );
    assert.deepEqual(months[1]?.counts, { moe: 2, hyeiin: 0 });
    assert.deepEqual(months[0]?.counts, { moe: 0, hyeiin: 1 });
  });

  it("is empty with nothing done", () => {
    assert.deepEqual(buildRecap({ moe: card("moe", []), hyeiin: card("hyeiin", []) }), []);
  });
});
