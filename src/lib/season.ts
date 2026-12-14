/** Play continues through December 31, 2027 (UTC), then the cards lock. */
export const SEASON_ENDS_AT = "2028-01-01T00:00:00.000Z";

export function isSeasonOver(now = Date.now()): boolean {
  return now >= Date.parse(SEASON_ENDS_AT);
}
