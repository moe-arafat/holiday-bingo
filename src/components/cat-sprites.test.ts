import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CAT_FRAMES, SPRITE_H, SPRITE_W, assertCatSprites } from "./cat-sprites";

describe("cat sprites", () => {
  it("keeps every frame on a flat 32 by 24 grid", () => {
    assertCatSprites();
    assert.equal(SPRITE_W, 32);
    assert.equal(SPRITE_H, 24);
    assert.ok(CAT_FRAMES.length >= 10);
  });
});
