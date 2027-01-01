import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { describeError } from "./errors";

describe("describeError", () => {
  it("keeps the name, code and message", () => {
    const error = Object.assign(new Error("terminating connection"), {
      name: "NeonDbError",
      code: "57P01",
    });
    assert.equal(describeError(error), "NeonDbError 57P01: terminating connection");
  });

  it("hides connection strings", () => {
    const error = new Error("failed for postgresql://user:secret@host/db now");
    assert.equal(describeError(error).includes("secret"), false);
  });

  it("handles things that are not errors", () => {
    assert.equal(describeError("nope"), "unknown");
  });
});
