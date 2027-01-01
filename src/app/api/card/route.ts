import { after, NextResponse } from "next/server";
import { describeError, GameError } from "@/lib/errors";
import { applyCardAction } from "@/lib/game";
import { rejectCrossOrigin } from "@/lib/http";
import { notifyPlayer } from "@/lib/push";
import { refreshSessionCookie } from "@/lib/session";

export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const session = await refreshSessionCookie();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }

  try {
    const game = await applyCardAction(session.userId, body, (to) => {
      after(() => notifyPlayer(to));
    });
    return NextResponse.json(game);
  } catch (error) {
    if (error instanceof GameError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("card action failed", describeError(error));
    return NextResponse.json(
      { error: "Could not reach the database." },
      { status: 500 },
    );
  }
}
