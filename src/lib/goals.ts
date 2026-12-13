export const GOAL_COUNT = 16;
export const GOAL_MAX_LENGTH = 80;

export function parseGoalText(
  value: unknown,
): { ok: true; text: string } | { ok: false; error: string } {
  if (typeof value !== "string") {
    return { ok: false, error: "Each goal must be text." };
  }
  const text = value.replace(/\s+/g, " ").trim();
  if ([...text].length > GOAL_MAX_LENGTH) {
    return {
      ok: false,
      error: `Each goal can be at most ${GOAL_MAX_LENGTH} characters.`,
    };
  }
  return { ok: true, text };
}

export function clampGoalInput(value: string): string {
  const chars = [...value];
  return chars.length <= GOAL_MAX_LENGTH
    ? value
    : chars.slice(0, GOAL_MAX_LENGTH).join("");
}
