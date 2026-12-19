export type GoalStatus = "unmarked" | "in_progress" | "done";

/**
 * Existing `done = true` rows stay completed. `in_progress` only applies
 * when the square is not done, so older cards keep their marks.
 */
export function statusFromFlags(
  done: boolean,
  inProgress: boolean,
): GoalStatus {
  if (done) return "done";
  if (inProgress) return "in_progress";
  return "unmarked";
}

export function flagsFromStatus(status: GoalStatus): {
  done: boolean;
  inProgress: boolean;
} {
  return {
    done: status === "done",
    inProgress: status === "in_progress",
  };
}

export function nextStatus(status: GoalStatus): GoalStatus {
  if (status === "unmarked") return "in_progress";
  if (status === "in_progress") return "done";
  return "unmarked";
}

export function cycleFlags(
  done: boolean,
  inProgress: boolean,
): { done: boolean; inProgress: boolean } {
  return flagsFromStatus(nextStatus(statusFromFlags(done, inProgress)));
}

export function statusLabel(status: GoalStatus): string {
  if (status === "done") return "Done";
  if (status === "in_progress") return "In progress";
  return "Not started";
}

export function nextStatusHint(status: GoalStatus): string {
  const next = nextStatus(status);
  if (next === "in_progress") return "in progress";
  if (next === "done") return "done";
  return "not started";
}

export function progressCountLabel(
  markedCount: number,
  inProgressCount: number,
): string {
  if (inProgressCount > 0) {
    return `${markedCount}/16 · ${inProgressCount} in progress`;
  }
  return `${markedCount}/16`;
}
