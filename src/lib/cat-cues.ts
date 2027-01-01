/**
 * The cat lives in the root layout, outside the game screen, so the game
 * tells it what happened with a window event.
 */
export const CAT_CUE_EVENT = "bingo-cat-cue";

export type CatCue = "bingo" | "friend-done";

export function cueCat(cue: CatCue): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<CatCue>(CAT_CUE_EVENT, { detail: cue }));
}

export function isCatCue(value: unknown): value is CatCue {
  return value === "bingo" || value === "friend-done";
}

const torontoHour = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Toronto",
  hour: "numeric",
  hourCycle: "h23",
});

/** 10 PM to 7 AM in Toronto: the cat naps more. */
export function isCatNightTime(now = new Date()): boolean {
  const hour = Number(torontoHour.format(now));
  return hour >= 22 || hour < 7;
}

/**
 * Whether a tap at this element should reach the cat. Taps on anything the
 * page uses (buttons, links, fields, squares, dialogs) never do.
 */
export function isCatTapTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return true;
  return !target.closest(
    "button, a, input, textarea, select, label, summary, dialog, [role='button'], [role='tab'], .grid, .panel",
  );
}
