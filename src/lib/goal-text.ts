export type GoalTextFit = "normal" | "compact" | "tight";

/**
 * Choose a modest font step from the longest space-separated token.
 * Display only: stored goal text is unchanged.
 */
export function goalTextFit(text: string): GoalTextFit {
  const longest = longestGoalToken(text);
  const length = [...text].length;
  if (longest >= 12 || length >= 52) return "tight";
  if (longest >= 9 || length >= 32) return "compact";
  return "normal";
}

export function longestGoalToken(text: string): number {
  return text
    .split(/\s+/)
    .reduce((longest, token) => Math.max(longest, [...token].length), 0);
}
