import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { sinceLastVisit, sinceLastVisitText } from "./news";
import type { CardView, GamePayload, Goal } from "./types";

function card(userId: "moe" | "hyeiin", goals: Goal[], cheers: CardView["cheers"] = []): CardView {
  return {
    userId,
    displayName: userId === "moe" ? "Moe" : "Hyeiin",
    shuffled: true,
    goals,
    bingoCount: 0,
    blackout: false,
    markedCount: 0,
    inProgressCount: 0,
    lineCells: [],
    cheers,
  };
}

const goal = (position: number, doneAt: string | null): Goal => ({
  ordinal: position,
  position,
  text: `goal ${position}`,
  done: doneAt !== null,
  inProgress: false,
  doneAt,
});

const game: GamePayload = {
  me: "moe",
  seasonEndsAt: "2028-01-01T00:00:00.000Z",
  seasonOver: false,
  cards: {
    moe: card("moe", [], [{ position: 2, emoji: "🎉", at: "2027-02-02T10:00:00.000Z" }]),
    hyeiin: card("hyeiin", [goal(0, "2027-02-02T09:00:00.000Z"), goal(1, "2027-01-20T09:00:00.000Z")]),
  },
};

describe("since last visit", () => {
  it("counts what the friend did after the last visit", () => {
    const news = sinceLastVisit(game, "2027-02-01T00:00:00.000Z");
    assert.deepEqual(news, { finished: 1, cheered: 1 });
    assert.equal(
      news && sinceLastVisitText("Hyeiin", news),
      "Since you last looked, Hyeiin finished 1 goal and cheered one of your squares.",
    );
  });

  it("says nothing on a first visit or with no news", () => {
    assert.equal(sinceLastVisit(game, null), null);
    assert.equal(sinceLastVisit(game, "2027-03-01T00:00:00.000Z"), null);
  });
});
