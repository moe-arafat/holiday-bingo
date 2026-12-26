import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  parseThemePreference,
  resolveActiveTheme,
  resolveAutoTheme,
  resolveThemeForDate,
  torontoDate,
  type ThemeId,
  type TorontoDate,
} from "./theme";

function ymd(year: number, month: number, day: number): TorontoDate {
  return { year, month, day };
}

function themeOn(year: number, month: number, day: number): ThemeId {
  return resolveThemeForDate(ymd(year, month, day));
}

describe("torontoDate", () => {
  it("reads the America/Toronto calendar date, including the UTC offset", () => {
    assert.deepEqual(torontoDate(new Date("2026-12-26T17:00:00.000Z")), {
      year: 2026,
      month: 12,
      day: 26,
    });
    // 04:30 UTC on Jan 1 is still Dec 31 evening in Toronto (EST, UTC-5).
    assert.deepEqual(torontoDate(new Date("2027-01-01T04:30:00.000Z")), {
      year: 2026,
      month: 12,
      day: 31,
    });
    assert.deepEqual(torontoDate(new Date("2027-01-01T05:00:00.000Z")), {
      year: 2027,
      month: 1,
      day: 1,
    });
  });
});

describe("seasonal themes", () => {
  it("uses winter for December through February outside holiday windows", () => {
    assert.equal(themeOn(2026, 12, 1), "winter");
    assert.equal(themeOn(2026, 12, 14), "winter");
    assert.equal(themeOn(2026, 12, 27), "winter");
    assert.equal(themeOn(2026, 12, 30), "winter");
    assert.equal(themeOn(2027, 1, 3), "winter");
    assert.equal(themeOn(2027, 1, 31), "winter");
    assert.equal(themeOn(2027, 2, 1), "winter");
    assert.equal(themeOn(2027, 2, 12), "winter");
    assert.equal(themeOn(2027, 2, 16), "winter");
    assert.equal(themeOn(2027, 2, 28), "winter");
  });

  it("uses spring for March through May", () => {
    assert.equal(themeOn(2027, 3, 1), "spring");
    assert.equal(themeOn(2027, 4, 15), "spring");
    assert.equal(themeOn(2027, 5, 31), "spring");
  });

  it("uses summer for June through August", () => {
    assert.equal(themeOn(2027, 6, 1), "summer");
    assert.equal(themeOn(2027, 7, 4), "summer");
    assert.equal(themeOn(2027, 8, 31), "summer");
  });

  it("uses fall for September through November outside Halloween", () => {
    assert.equal(themeOn(2027, 9, 1), "fall");
    assert.equal(themeOn(2027, 10, 1), "fall");
    assert.equal(themeOn(2027, 10, 24), "fall");
    assert.equal(themeOn(2027, 11, 1), "fall");
    assert.equal(themeOn(2027, 11, 30), "fall");
  });
});

describe("holiday override themes", () => {
  it("overrides with New Year's from Dec 31 through Jan 2", () => {
    assert.equal(themeOn(2026, 12, 30), "winter");
    assert.equal(themeOn(2026, 12, 31), "new-year");
    assert.equal(themeOn(2027, 1, 1), "new-year");
    assert.equal(themeOn(2027, 1, 2), "new-year");
    assert.equal(themeOn(2027, 1, 3), "winter");
  });

  it("overrides with Valentine's from Feb 13 through Feb 15", () => {
    assert.equal(themeOn(2027, 2, 12), "winter");
    assert.equal(themeOn(2027, 2, 13), "valentines");
    assert.equal(themeOn(2027, 2, 14), "valentines");
    assert.equal(themeOn(2027, 2, 15), "valentines");
    assert.equal(themeOn(2027, 2, 16), "winter");
  });

  it("overrides with Halloween from Oct 25 through Oct 31", () => {
    assert.equal(themeOn(2027, 10, 24), "fall");
    assert.equal(themeOn(2027, 10, 25), "halloween");
    assert.equal(themeOn(2027, 10, 26), "halloween");
    assert.equal(themeOn(2027, 10, 30), "halloween");
    assert.equal(themeOn(2027, 10, 31), "halloween");
    assert.equal(themeOn(2027, 11, 1), "fall");
  });

  it("overrides with Christmas from Dec 15 through Dec 26", () => {
    assert.equal(themeOn(2026, 12, 14), "winter");
    assert.equal(themeOn(2026, 12, 15), "christmas");
    assert.equal(themeOn(2026, 12, 25), "christmas");
    assert.equal(themeOn(2026, 12, 26), "christmas");
    assert.equal(themeOn(2026, 12, 27), "winter");
  });
});

describe("resolveAutoTheme", () => {
  it("uses the America/Toronto date rather than the UTC date", () => {
    assert.equal(resolveAutoTheme(new Date("2026-12-26T17:00:00.000Z")), "christmas");
    assert.equal(resolveAutoTheme(new Date("2026-12-27T04:30:00.000Z")), "christmas");
    assert.equal(resolveAutoTheme(new Date("2026-12-27T05:00:00.000Z")), "winter");
    assert.equal(resolveAutoTheme(new Date("2027-01-01T04:30:00.000Z")), "new-year");
    assert.equal(resolveAutoTheme(new Date("2027-01-03T04:30:00.000Z")), "new-year");
    assert.equal(resolveAutoTheme(new Date("2027-01-03T05:00:00.000Z")), "winter");
    assert.equal(resolveAutoTheme(new Date("2027-02-13T05:00:00.000Z")), "valentines");
    assert.equal(resolveAutoTheme(new Date("2027-10-31T16:00:00.000Z")), "halloween");
  });
});

describe("theme preference", () => {
  it("defaults unknown stored values to auto", () => {
    assert.equal(parseThemePreference(null), "auto");
    assert.equal(parseThemePreference("nope"), "auto");
    assert.equal(parseThemePreference("halloween"), "halloween");
    assert.equal(parseThemePreference("auto"), "auto");
  });

  it("lets a manual pick override the calendar theme", () => {
    const christmasDay = new Date("2026-12-26T17:00:00.000Z");
    assert.equal(resolveActiveTheme("auto", christmasDay), "christmas");
    assert.equal(resolveActiveTheme("summer", christmasDay), "summer");
  });
});
