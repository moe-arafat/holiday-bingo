import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isCatCue, isCatNightTime } from "./cat-cues";

describe("cat cues", () => {
  it("naps more from 10 PM to 7 AM Toronto time", () => {
    // Jan 1 2027: Toronto is UTC-5.
    assert.equal(isCatNightTime(new Date("2027-01-02T03:30:00Z")), true); // 10:30 PM
    assert.equal(isCatNightTime(new Date("2027-01-01T11:59:00Z")), true); // 6:59 AM
    assert.equal(isCatNightTime(new Date("2027-01-01T12:00:00Z")), false); // 7:00 AM
    assert.equal(isCatNightTime(new Date("2027-01-01T20:00:00Z")), false); // 3 PM
    // July: Toronto is UTC-4.
    assert.equal(isCatNightTime(new Date("2027-07-02T02:30:00Z")), true); // 10:30 PM
  });

  it("only accepts known cues", () => {
    assert.equal(isCatCue("bingo"), true);
    assert.equal(isCatCue("friend-done"), true);
    assert.equal(isCatCue("nope"), false);
  });
});
