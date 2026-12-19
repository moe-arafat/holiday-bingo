import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { goalWrapParts, isWrapDelimiter } from "./goal-text";

describe("goal wrap parts", () => {
  it("keeps ordinary words intact and offers breaks after punctuation", () => {
    const parts = goalWrapParts("Drink soda(max 1 glass/month)");
    assert.deepEqual(parts, [
      "Drink soda",
      "(",
      "max 1 glass",
      "/",
      "month",
      ")",
    ]);
    assert.equal(parts.join(""), "Drink soda(max 1 glass/month)");
    assert.equal(isWrapDelimiter("("), true);
    assert.equal(isWrapDelimiter("month"), false);
  });

  it("does not split a plain word", () => {
    assert.deepEqual(goalWrapParts("movie genre"), ["movie genre"]);
  });
});
