import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isCheerEmoji, nextCheer } from "./cheers";

describe("cheers", () => {
  it("cycles through the cheers and back to none", () => {
    assert.equal(nextCheer(null), "🎉");
    assert.equal(nextCheer("🎉"), "❤️");
    assert.equal(nextCheer("❤️"), "🔥");
    assert.equal(nextCheer("🔥"), null);
    assert.equal(nextCheer("🦄"), "🎉");
  });

  it("accepts only the listed emoji", () => {
    assert.equal(isCheerEmoji("🔥"), true);
    assert.equal(isCheerEmoji("<b>"), false);
    assert.equal(isCheerEmoji(3), false);
  });
});
