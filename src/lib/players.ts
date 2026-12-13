export const PLAYER_IDS = ["moe", "hyeiin"] as const;

export type PlayerId = (typeof PLAYER_IDS)[number];

export function isPlayerId(value: string): value is PlayerId {
  return value === "moe" || value === "hyeiin";
}

export function displayName(userId: PlayerId): string {
  return userId === "moe" ? "Moe" : "Hyeiin";
}

export function otherPlayer(userId: PlayerId): PlayerId {
  return userId === "moe" ? "hyeiin" : "moe";
}
