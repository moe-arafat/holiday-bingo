import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { goalTextFit, longestGoalToken } from "./goal-text";

describe("goal text fit", () => {
  it("measures the longest space-separated token without splitting punctuation", () => {
    assert.equal(longestGoalToken("Cut back on soda(max 1 glass/month)"), 12);
    assert.equal(longestGoalToken("Watch a movie/genre night"), 11);
    assert.equal(longestGoalToken("Read one chapter each month(12 books)"), 8);
  });

  it("uses a smaller size for long real-card goals", () => {
    assert.equal(goalTextFit("Save $40 per month for a spa day"), "compact");
    assert.equal(goalTextFit("Cut back on soda(max 1 glass/month)"), "tight");
    assert.equal(
      goalTextFit("Declutter unworn clothes/unused items and donate or sell"),
      "tight",
    );
    assert.equal(goalTextFit("Walk 8,000 steps"), "normal");
  });
});
