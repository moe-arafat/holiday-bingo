import { otherPlayer } from "./players";
import type { GamePayload } from "./types";

export type SinceLastVisit = {
  finished: number;
  cheered: number;
};

/** What the other player did after `since` (an ISO time): goals finished and cheers left on my squares. */
export function sinceLastVisit(game: GamePayload, since: string | null): SinceLastVisit | null {
  if (!since) return null;
  const from = Date.parse(since);
  if (Number.isNaN(from)) return null;
  const friend = game.cards[otherPlayer(game.me)];
  const finished = friend.goals.filter(
    (goal) => goal.done && goal.doneAt !== null && Date.parse(goal.doneAt) > from,
  ).length;
  const cheered = (game.cards[game.me].cheers ?? []).filter((cheer) => Date.parse(cheer.at) > from).length;
  if (finished === 0 && cheered === 0) return null;
  return { finished, cheered };
}

export function sinceLastVisitText(name: string, news: SinceLastVisit): string {
  const parts: string[] = [];
  if (news.finished > 0) {
    parts.push(`finished ${news.finished} ${news.finished === 1 ? "goal" : "goals"}`);
  }
  if (news.cheered > 0) {
    parts.push(`cheered ${news.cheered === 1 ? "one of your squares" : `${news.cheered} of your squares`}`);
  }
  return `Since you last looked, ${name} ${parts.join(" and ")}.`;
}
