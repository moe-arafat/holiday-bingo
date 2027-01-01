import { Suspense } from "react";
import { BoardFallback } from "@/components/BoardFallback";
import { GameScreen } from "@/components/GameScreen";
import { LoginScreen } from "@/components/LoginScreen";
import { describeError } from "@/lib/errors";
import { loadGame } from "@/lib/game";
import { getSession } from "@/lib/session";
import type { GamePayload } from "@/lib/types";

export const instant = false;

export default function Page() {
  return (
    <Suspense fallback={<BoardFallback />}>
      <Home />
    </Suspense>
  );
}

async function Home() {
  const session = await getSession();
  if (!session) return <LoginScreen />;

  let game: GamePayload | null = null;
  let failed = false;
  try {
    game = await loadGame(session.userId);
  } catch (error) {
    failed = true;
    console.error("load game failed", describeError(error));
  }
  if (failed || !game) {
    return (
      <BoardFallback
        message="The card table is out of reach right now. Give it a moment and try again."
        retry
      />
    );
  }
  return <GameScreen initial={game} />;
}
