import { NextResponse } from "next/server";
import { describeError, GameError } from "@/lib/errors";
import { loadGame } from "@/lib/game";
import { refreshSessionCookie } from "@/lib/session";

/**
 * A JSON copy of both cards (goals, marks and finish times), downloaded as a
 * file. Signed-in players only. Nothing is stored anywhere else.
 */
export async function GET() {
  const session = await refreshSessionCookie();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  try {
    const game = await loadGame(session.userId);
    const exportedAt = new Date().toISOString();
    const day = exportedAt.slice(0, 10);
    const body = JSON.stringify(
      { exportedAt, exportedBy: game.me, cards: game.cards },
      null,
      2,
    );
    return new NextResponse(body, {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": `attachment; filename="bingo-backup-${day}.json"`,
        "cache-control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof GameError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("export failed", describeError(error));
    return NextResponse.json(
      { error: "Could not reach the database." },
      { status: 500 },
    );
  }
}
