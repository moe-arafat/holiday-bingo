import type { PlayerId } from "./players";

export type Goal = {
  ordinal: number;
  position: number | null;
  text: string;
  done: boolean;
  inProgress: boolean;
  doneAt: string | null;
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
