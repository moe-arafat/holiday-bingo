export const CHEER_EMOJI = ["🎉", "❤️", "🔥"] as const;

export type CheerEmoji = (typeof CHEER_EMOJI)[number];

export function isCheerEmoji(value: unknown): value is CheerEmoji {
  return typeof value === "string" && (CHEER_EMOJI as readonly string[]).includes(value);
}

/** Tapping a friend's square steps through the cheers, then clears it. */
export function nextCheer(current: string | null | undefined): CheerEmoji | null {
  const index = current ? (CHEER_EMOJI as readonly string[]).indexOf(current) : -1;
  return CHEER_EMOJI[index + 1] ?? null;
}
