import type { PlayerId } from "./players";

export type Goal = {
  ordinal: number;
  position: number | null;
  text: string;
  done: boolean;
  inProgress: boolean;
  doneAt: string | null;
};

export type Cheer = {
  position: number;
  emoji: string;
  at: string;
};

export type CardView = {
  userId: PlayerId;
  displayName: string;
  shuffled: boolean;
  goals: Goal[];
  bingoCount: number;
  blackout: boolean;
  markedCount: number;
  inProgressCount: number;
  lineCells: number[];
  /** Cheers the other player left on this card's squares. */
  cheers?: Cheer[];
};

export type GamePayload = {
  me: PlayerId;
  seasonEndsAt: string;
  seasonOver: boolean;
  cards: Record<PlayerId, CardView>;
};

export type Flourish = {
  kind: "bingo" | "blackout";
  title: string;
  detail: string;
};
