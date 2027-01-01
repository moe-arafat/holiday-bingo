"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  detectFlourish,
  withCheer,
  withCycled,
  withEdited,
  withStatus,
} from "@/lib/bingo";
import { cueCat } from "@/lib/cat-cues";
import { nextCheer } from "@/lib/cheers";
import { sinceLastVisit, sinceLastVisitText } from "@/lib/news";
import { otherPlayer } from "@/lib/players";
import {
  nextStatus,
  progressCountLabel,
  statusFromFlags,
  statusLabel,
  type GoalStatus,
} from "@/lib/status";
import type { Flourish, GamePayload } from "@/lib/types";
import { BingoCard } from "./BingoCard";
import { Countdown } from "./Countdown";
import { Flourish as FlourishOverlay } from "./Flourish";
import { NotifyButton } from "./NotifyButton";
import { SiteHeader } from "./SiteHeader";
import { YearRecap } from "./YearRecap";

type UndoOffer = {
  id: number;
  position: number;
  text: string;
  from: GoalStatus;
  to: GoalStatus;
  doneAt: string | null;
};

const UNDO_MS = 10_000;

export function GameScreen({ initial }: { initial: GamePayload }) {
  const router = useRouter();
  const gameRef = useRef(initial);
  const writing = useRef(0);
  const requestId = useRef(0);
  const [game, setGame] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [flourish, setFlourish] = useState<Flourish | null>(null);
  const [clockOver, setClockOver] = useState(false);
  const [tab, setTab] = useState<"mine" | "friend">("mine");
  const [fadingPosition, setFadingPosition] = useState<number | null>(null);
  const [shakingPosition, setShakingPosition] = useState<number | null>(null);
  const [warmingPosition, setWarmingPosition] = useState<number | null>(null);
  const [undo, setUndo] = useState<UndoOffer | null>(null);
  const [news, setNews] = useState<string | null>(null);
  const undoId = useRef(0);

  const publish = useCallback((next: GamePayload) => {
    const previous = gameRef.current;
    const nextFlourish = detectFlourish(previous, next);
    gameRef.current = next;
    setGame(next);
    const friendId = otherPlayer(next.me);
    if (nextFlourish) {
      cueCat("bingo");
    } else if (next.cards[friendId].markedCount > previous.cards[friendId].markedCount) {
      cueCat("friend-done");
    }
    if (!nextFlourish) return;
    setFlourish((current) => {
      if (!current) return nextFlourish;
      if (nextFlourish.kind === "blackout" && current.kind !== "blackout") {
        return nextFlourish;
      }
      return current;
    });
  }, []);

  const expire = useCallback(() => setClockOver(true), []);

  useEffect(() => {
    const key = `bingo-last-seen-${initial.me}`;
    let since: string | null = null;
    try {
      since = window.localStorage.getItem(key);
    } catch {
      // Private mode: no memory of the last visit.
    }
    const found = sinceLastVisit(initial, since);
    const friendName = initial.cards[otherPlayer(initial.me)].displayName;
    const show = window.setTimeout(() => {
      if (found) setNews(sinceLastVisitText(friendName, found));
    }, 0);
    const remember = () => {
      try {
        window.localStorage.setItem(key, new Date().toISOString());
      } catch {
        // Ignore.
      }
    };
    const onHide = () => {
      if (document.hidden) remember();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", remember);
    return () => {
      window.clearTimeout(show);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", remember);
      remember();
    };
  }, [initial]);

  useEffect(() => {
    if (!undo) return;
    const id = window.setTimeout(() => {
      setUndo((current) => (current?.id === undo.id ? null : current));
    }, UNDO_MS);
    return () => window.clearTimeout(id);
  }, [undo]);

  useEffect(() => {
    if (!flourish) return;
    const ms = flourish.kind === "blackout" ? 6400 : 4200;
    const id = window.setTimeout(() => setFlourish(null), ms);
    return () => window.clearTimeout(id);
  }, [flourish]);

  useEffect(() => {
    let stopped = false;
    const pull = async () => {
      if (stopped || document.hidden || writing.current > 0) return;
      if (gameRef.current.seasonOver) return;
      try {
        const response = await fetch("/api/game", { cache: "no-store" });
        if (response.status === 401) {
          router.refresh();
          return;
        }
        if (!response.ok) return;
        const next: unknown = await response.json();
        if (stopped || writing.current > 0 || !isGamePayload(next)) return;
        publish(next);
      } catch {
        // A missed poll keeps the last board.
      }
    };
    const id = window.setInterval(() => void pull(), 3000);
    const onVisibility = () => {
      if (!document.hidden) void pull();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stopped = true;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [publish, router]);

  async function mutate(body: unknown, optimistic?: GamePayload): Promise<boolean> {
    const snapshot = gameRef.current;
    const id = ++requestId.current;
    writing.current += 1;
    setBusy(true);
    if (optimistic) publish(optimistic);
    try {
      const next = await postJson("/api/card", body);
      if (id === requestId.current) {
        publish(next);
        setError(null);
      }
      return true;
    } catch (caught) {
      if (id === requestId.current) {
        publish(snapshot);
        if (caught instanceof Error && caught.message === "Sign in required.") {
          router.refresh();
          return false;
        }
        setError(caught instanceof Error ? caught.message : "Something went wrong.");
      }
      return false;
    } finally {
      writing.current -= 1;
      if (id === requestId.current) setBusy(false);
    }
  }

  const seasonOver = game.seasonOver || clockOver;
  const friend = otherPlayer(game.me);
  const lockedGame = seasonOver ? { ...game, seasonOver: true } : game;

  return (
    <div className="shell">
      <SiteHeader>
        <div className="who">
          <Countdown endsAt={game.seasonEndsAt} onExpire={expire} />
          <p className="player-name">{game.cards[game.me].displayName}</p>
          <button
            type="button"
            className="pixel-btn ghost"
            onClick={() => {
              void fetch("/api/logout", { method: "POST" }).finally(() => router.refresh());
            }}
          >
            Log out
          </button>
          <NotifyButton />
        </div>
      </SiteHeader>

      {seasonOver ? (
        <section className="panel final-score" aria-label="Final score">
          <h2>Final score</h2>
          <p>
            {game.cards.moe.displayName}: {scoreText(game.cards.moe.bingoCount, game.cards.moe.blackout)} · {progressCountLabel(game.cards.moe.markedCount, game.cards.moe.inProgressCount)}
          </p>
          <p>
            {game.cards.hyeiin.displayName}: {scoreText(game.cards.hyeiin.bingoCount, game.cards.hyeiin.blackout)} · {progressCountLabel(game.cards.hyeiin.markedCount, game.cards.hyeiin.inProgressCount)}
          </p>
        </section>
      ) : null}

      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}

      {news ? (
        <div className="news-bar" role="status">
          <p>{news}</p>
          <button type="button" className="pixel-btn ghost" onClick={() => setNews(null)}>
            Got it
          </button>
        </div>
      ) : null}

      {undo && !seasonOver ? (
        <div className="undo-bar" role="status">
          <p>
            <span className="undo-goal">{undo.text}</span> is now{" "}
            {statusLabel(undo.to).toLowerCase()}.
          </p>
          <button
            type="button"
            className="pixel-btn gold"
            onClick={() => {
              const offer = undo;
              setUndo(null);
              void mutate(
                {
                  action: "set",
                  position: offer.position,
                  status: offer.from,
                  doneAt: offer.doneAt,
                },
                withStatus(gameRef.current, offer.position, offer.from, offer.doneAt),
              );
            }}
          >
            Undo
          </button>
        </div>
      ) : null}

      <div className="tabs" role="tablist" aria-label="Cards">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "mine"}
          className={tab === "mine" ? "pixel-btn gold" : "pixel-btn ghost"}
          onClick={() => setTab("mine")}
        >
          My card
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "friend"}
          className={tab === "friend" ? "pixel-btn gold" : "pixel-btn ghost"}
          onClick={() => setTab("friend")}
        >
          {game.cards[friend].displayName}
        </button>
      </div>

      <div className="boards" data-tab={tab}>
        <BingoCard
          card={lockedGame.cards[game.me]}
          mine
          seasonOver={seasonOver}
          busy={busy}
          fadingPosition={fadingPosition}
          shakingPosition={shakingPosition}
          warmingPosition={warmingPosition}
          onSave={async (texts) => mutate({ action: "save", texts })}
          onShuffle={async (texts) => mutate({ action: "shuffle", texts })}
          onEdit={(position, text) => {
            void mutate(
              { action: "edit", position, text },
              withEdited(gameRef.current, position, text),
            );
          }}
          onToggle={(position) => {
            const goal = gameRef.current.cards[gameRef.current.me].goals.find(
              (item) => item.position === position,
            );
            const current = statusFromFlags(
              goal?.done ?? false,
              goal?.inProgress ?? false,
            );
            const upcoming = nextStatus(current);
            if (goal) {
              undoId.current += 1;
              setUndo({
                id: undoId.current,
                position,
                text: goal.text,
                from: current,
                to: upcoming,
                doneAt: goal.doneAt,
              });
            }
            if (upcoming === "in_progress") {
              setWarmingPosition(position);
              window.setTimeout(() => {
                setWarmingPosition((value) => (value === position ? null : value));
              }, 420);
            } else if (upcoming === "done") {
              setShakingPosition(position);
              window.setTimeout(() => {
                setShakingPosition((value) => (value === position ? null : value));
              }, 380);
            } else {
              setFadingPosition(position);
              window.setTimeout(() => {
                setFadingPosition((value) => (value === position ? null : value));
              }, 460);
            }
            void mutate(
              { action: "toggle", position },
              withCycled(gameRef.current, position),
            );
          }}
          onReset={() => mutate({ action: "reset" })}
        />
        <BingoCard
          card={lockedGame.cards[friend]}
          mine={false}
          seasonOver={seasonOver}
          busy={false}
          fadingPosition={null}
          shakingPosition={null}
          warmingPosition={null}
          onSave={async () => undefined}
          onShuffle={async () => undefined}
          onEdit={() => undefined}
          onToggle={() => undefined}
          onReset={async () => undefined}
          onCheer={(position) => {
            const friendCard = gameRef.current.cards[otherPlayer(gameRef.current.me)];
            const current = friendCard.cheers?.find((item) => item.position === position)?.emoji;
            const emoji = nextCheer(current);
            void mutate(
              { action: "cheer", position, emoji },
              withCheer(gameRef.current, position, emoji),
            );
          }}
        />
      </div>

      <YearRecap game={lockedGame} />

      {flourish ? (
        <FlourishOverlay flourish={flourish} onDismiss={() => setFlourish(null)} />
      ) : null}
    </div>
  );
}

function scoreText(bingoCount: number, blackout: boolean): string {
  if (blackout) return "blackout";
  if (bingoCount === 1) return "1 bingo";
  return `${bingoCount} bingos`;
}

async function postJson(url: string, body: unknown): Promise<GamePayload> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data: unknown = await response.json().catch(() => null);
  if (response.status === 401) {
    throw new Error("Sign in required.");
  }
  if (!response.ok || !isGamePayload(data)) {
    const message =
      isRecord(data) && typeof data.error === "string"
        ? data.error
        : "Something went wrong.";
    throw new Error(message);
  }
  return data;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isGamePayload(value: unknown): value is GamePayload {
  if (!isRecord(value)) return false;
  return value.me === "moe" || value.me === "hyeiin";
}
