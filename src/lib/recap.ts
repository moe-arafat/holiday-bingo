import { PLAYER_IDS, type PlayerId } from "./players";
import type { CardView } from "./types";

export type RecapEntry = {
  userId: PlayerId;
  displayName: string;
  text: string;
  doneAt: string;
};

export type RecapMonth = {
  key: string;
  label: string;
  entries: RecapEntry[];
  counts: Record<PlayerId, number>;
};

const TIME_ZONE = "America/Toronto";

const monthKey = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
});
const monthLabel = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "long",
});

/** Every finished goal from both cards, newest month first, newest first inside a month. */
export function buildRecap(cards: Record<PlayerId, CardView>): RecapMonth[] {
  const entries: RecapEntry[] = [];
  for (const userId of PLAYER_IDS) {
    const card = cards[userId];
    for (const goal of card.goals) {
      if (!goal.done || !goal.doneAt || goal.position === null) continue;
      entries.push({
        userId,
        displayName: card.displayName,
        text: goal.text,
        doneAt: goal.doneAt,
      });
    }
  }
  entries.sort((a, b) => Date.parse(b.doneAt) - Date.parse(a.doneAt));

  const months: RecapMonth[] = [];
  for (const entry of entries) {
    const date = new Date(entry.doneAt);
    const key = monthKey.format(date);
    let month = months.at(-1);
    if (!month || month.key !== key) {
      month = {
        key,
        label: monthLabel.format(date),
        entries: [],
        counts: { moe: 0, hyeiin: 0 },
      };
      months.push(month);
    }
    month.entries.push(entry);
    month.counts[entry.userId] += 1;
  }
  return months;
}

const dayLabel = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  month: "short",
  day: "numeric",
});

export function recapDay(doneAt: string): string {
  return dayLabel.format(new Date(doneAt));
}
