import { NextResponse } from "next/server";
import { GameError } from "@/lib/errors";
import { loadGame } from "@/lib/game";
import { refreshSessionCookie } from "@/lib/session";

export async function GET() {
  const session = await refreshSessionCookie();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  try {
    return NextResponse.json(await loadGame(session.userId));
  } catch (error) {
    if (error instanceof GameError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("game load failed", error instanceof Error ? error.name : "unknown");
    return NextResponse.json(
      { error: "Could not reach the database." },
      { status: 500 },
    );
  }
}
